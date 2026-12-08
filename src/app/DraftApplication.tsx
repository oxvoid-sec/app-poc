import { useEffect, useRef, useState } from "react";
import { Alert } from "../components";
import { onDraftClosed } from "./draftLifecycle";
import { openLocalDraft, type DraftSession } from "./draftStorage";
import { DraftWorkspace } from "./DraftWorkspace";
import { steps } from "./stepRegistry";

export default function DraftApplication({ userId }: { userId: string }) {
  const [draft, setDraft] = useState<DraftSession | "failed" | "closed">();
  const openingDraft = useRef<Promise<DraftSession> | undefined>(undefined);

  useEffect(() => {
    let active = true;
    const stopListening = onDraftClosed(() => {
      active = false;
      openingDraft.current = undefined;
      setDraft("closed");
    });
    openingDraft.current ??= openLocalDraft(steps[0].id, userId);
    void openingDraft.current.then(
      (restored) => { if (active) setDraft(restored); },
      () => { if (active) setDraft("failed"); },
    );
    return () => {
      active = false;
      stopListening();
    };
  }, [userId]);

  if (draft === "closed") return <p role="status">Demande fermée.</p>;
  if (draft === "failed") return <Alert>Impossible de restaurer le brouillon local.</Alert>;
  if (!draft) return <p role="status">Restauration du brouillon…</p>;
  return <DraftWorkspace draft={draft} />;
}
