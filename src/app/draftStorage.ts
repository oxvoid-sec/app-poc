import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import { draftWriteSchema, newDraft, type DraftMeta, type DraftWrite } from "./draft";
import { draftLockName, releaseDraft, reserveDraft } from "./draftLocks";
import type { StepMemory } from "../types/step";

type SectionRow = { draftId: string; step: string; values: unknown };

interface DraftDatabase extends DBSchema {
  drafts: {
    key: string;
    value: DraftMeta;
    indexes: { byUpdatedAt: number };
  };
  sections: {
    key: [string, string];
    value: SectionRow;
  };
}

const storageKey = "bgfe-sp01-demo";
const activeKey = storageKey + ":active";
const journalPrefix = storageKey + ":pending:";
let database: Promise<IDBPDatabase<DraftDatabase>> | undefined;
let generation = 0;

function getDatabase() {
  return database ??= openDB<DraftDatabase>(storageKey, 1, {
    upgrade(db) {
      const drafts = db.createObjectStore("drafts", { keyPath: "id" });
      drafts.createIndex("byUpdatedAt", "updatedAt");
      db.createObjectStore("sections", { keyPath: ["draftId", "step"] });
    },
  });
}

function readJournal(id: string): DraftWrite | undefined {
  const raw = sessionStorage.getItem(journalPrefix + id);
  if (raw === null) return;

  const write = draftWriteSchema.parse(JSON.parse(raw));
  if (write.meta.id !== id) throw new Error("Brouillon local incohérent");
  return write;
}

function assertOpen(openGeneration: number) {
  if (openGeneration !== generation) throw new Error("Le brouillon a été fermé.");
}

async function commit(write: DraftWrite, openGeneration: number) {
  const db = await getDatabase();
  assertOpen(openGeneration);
  const tx = db.transaction(["drafts", "sections"], "readwrite");
  const drafts = tx.objectStore("drafts");
  const sections = tx.objectStore("sections");
  const { id, revision } = write.meta;
  const current = await drafts.get(id);

  if (openGeneration === generation && (!current || revision > current.revision)) {
    await Promise.all([
      drafts.put(write.meta),
      ...Object.entries(write.sections).map(([step, values]) =>
        sections.put({ draftId: id, step, values }),
      ),
      tx.done,
    ]);
  } else {
    await tx.done;
  }

  if (openGeneration === generation && readJournal(id)?.meta.revision === revision) {
    sessionStorage.removeItem(journalPrefix + id);
  }
}

function saveDraft(meta: DraftMeta, sections: Record<string, unknown>, openGeneration: number) {
  const pending = readJournal(meta.id);
  const write: DraftWrite = {
    version: 1,
    meta,
    sections: { ...pending?.sections, ...sections },
  };

  // Keep the journal synchronous so a refresh can recover writes still pending in IndexedDB.
  sessionStorage.setItem(journalPrefix + meta.id, JSON.stringify(write));
  return commit(write, openGeneration);
}

async function deleteDraftRows(id: string) {
  const db = await getDatabase();
  const tx = db.transaction(["drafts", "sections"], "readwrite");
  const sectionKeys = IDBKeyRange.bound([id], [id, []]);
  await Promise.all([
    tx.objectStore("drafts").delete(id),
    tx.objectStore("sections").delete(sectionKeys),
    tx.done,
  ]);
}

// Hold the tab's draft while authentication is pending during a refresh.
export async function reserveActiveDraft() {
  const id = sessionStorage.getItem(activeKey);
  if (id) await reserveDraft(id);
}

export async function clearDraftStorage() {
  generation += 1;
  const active = sessionStorage.getItem(activeKey);
  const pending = Object.keys(sessionStorage).filter((key) => key.startsWith(journalPrefix));
  const ids = new Set(pending.map((key) => key.slice(journalPrefix.length)));
  if (active) ids.add(active);

  sessionStorage.removeItem(activeKey);
  for (const key of pending) sessionStorage.removeItem(key);

  await Promise.all([...ids].map(async (id) => {
    if (!await reserveDraft(id)) return;
    try {
      await deleteDraftRows(id);
    } finally {
      await releaseDraft(id);
    }
  }));
}

function draftSession(initial: DraftMeta, openGeneration: number) {
  let meta = initial;
  const { id } = initial;

  async function update(step: string, sections: Record<string, unknown> = {}) {
    assertOpen(openGeneration);
    const updated = { ...meta, step, updatedAt: Date.now(), revision: meta.revision + 1 };
    const saved = saveDraft(updated, sections, openGeneration);
    meta = updated;
    await saved;
  }

  return {
    id,
    get position() {
      return meta.step;
    },
    goTo(step: string) {
      return update(step);
    },
    memory(step: string): StepMemory {
      return {
        async read() {
          assertOpen(openGeneration);
          const pending = readJournal(id);
          if (pending && Object.hasOwn(pending.sections, step)) return pending.sections[step];
          const db = await getDatabase();
          const section = await db.get("sections", [id, step]);
          assertOpen(openGeneration);
          return section?.values;
        },
        write(values) {
          return update(meta.step, { [step]: values });
        },
      };
    },
  };
}

export type DraftSession = ReturnType<typeof draftSession>;

export async function openLocalDraft(firstStep: string, userId: string) {
  const openGeneration = generation;
  const active = sessionStorage.getItem(activeKey);
  if (active) {
    if (await reserveDraft(active)) {
      const db = await getDatabase();
      const saved = await db.get("drafts", active);
      assertOpen(openGeneration);
      const pending = readJournal(active);
      const latest = pending && (!saved || pending.meta.revision >= saved.revision) ? pending.meta : saved;
      const owner = latest?.userId ?? saved?.userId;
      if (latest && (!owner || owner === userId)) {
        if (pending) await commit(pending, openGeneration);
        const draft = draftSession({ ...latest, userId }, openGeneration);
        await draft.goTo(draft.position);
        assertOpen(openGeneration);
        return draft;
      }

      try {
        await deleteDraftRows(active);
      } finally {
        await releaseDraft(active);
      }
    }
    assertOpen(openGeneration);
    sessionStorage.removeItem(journalPrefix + active);
  }

  const meta = newDraft(firstStep, userId);
  sessionStorage.setItem(activeKey, meta.id);
  if (!await reserveDraft(meta.id)) throw new Error("Brouillon déjà ouvert.");
  assertOpen(openGeneration);
  await saveDraft(meta, {}, openGeneration);
  assertOpen(openGeneration);
  return draftSession(meta, openGeneration);
}

const orphanGracePeriod = 15_000;

export function watchClosedDrafts() {
  if (!navigator.locks) return;
  const locks = navigator.locks;
  const candidates = new Map<string, { firstSeen: number; revision: number }>();
  let stopped = false;
  let timer: number | undefined;

  async function sweep() {
    try {
      const db = await getDatabase();
      const drafts = await db.getAll("drafts");
      const observed = new Set<string>();
      for (const { id } of drafts) {
        if (stopped) return;
        if (sessionStorage.getItem(activeKey) === id) continue;
        await locks.request(draftLockName(id), { ifAvailable: true }, async (lock) => {
          if (stopped || !lock || sessionStorage.getItem(activeKey) === id) return;
          const current = await db.get("drafts", id);
          if (stopped || !current) return;

          observed.add(id);
          const candidate = candidates.get(id);
          const now = Date.now();
          if (!candidate || candidate.revision !== current.revision) {
            candidates.set(id, { firstSeen: now, revision: current.revision });
          } else if (now - candidate.firstSeen >= orphanGracePeriod) {
            await deleteDraftRows(id);
            candidates.delete(id);
          }
        });
      }
      for (const id of candidates.keys()) {
        if (!observed.has(id)) candidates.delete(id);
      }
    } catch {
      // A transient storage or lock error can be retried on the next pass.
    } finally {
      if (!stopped) timer = window.setTimeout(() => void sweep(), orphanGracePeriod);
    }
  }

  void sweep();
  return () => {
    stopped = true;
    window.clearTimeout(timer);
  };
}
