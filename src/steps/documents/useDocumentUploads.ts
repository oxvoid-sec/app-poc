import { useEffect, useRef, useState } from "react";
import { useApiRequest } from "../../helpers/ApiProvider";
import type { StepState } from "../stepState";
import {
  DOCUMENT_TYPES,
  MAX_DOCUMENT_SIZE,
  isDocumentInScope,
  listDocuments,
  removeDocument,
  uploadDocument,
  type DocumentScope,
  type UploadedDocument,
} from "./documents.api";
import type { DocumentsValues } from "./documents.store";

interface UploadAttempt {
  id: string;
  file: File;
}

export function useDocumentUploads({ draftId, guaranteeTypeId }: DocumentScope, state: StepState<DocumentsValues>) {
  const request = useApiRequest();
  const { values, save } = state;
  const [listStatus, setListStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [listRequest, setListRequest] = useState(0);
  const [busy, setBusy] = useState(false);
  const [failedUploads, setFailedUploads] = useState<UploadAttempt[]>([]);
  const [fileErrors, setFileErrors] = useState<string[]>([]);
  const [removeError, setRemoveError] = useState("");
  const transfer = useRef<AbortController | null>(null);
  const scope = { draftId, guaranteeTypeId };
  const documents = values.documents.filter((document) => isDocumentInScope(document, scope));

  useEffect(() => {
    const controller = new AbortController();
    void listDocuments(request, { draftId, guaranteeTypeId }, controller.signal).then((restored) => {
      if (controller.signal.aborted) return;
      save({ documents: restored });
      setListStatus("ready");
    }, () => {
      if (!controller.signal.aborted) setListStatus("failed");
    });
    return () => controller.abort();
  }, [draftId, guaranteeTypeId, listRequest, request, save]);

  useEffect(() => () => transfer.current?.abort(), []);

  function retryList() {
    setListStatus("loading");
    setListRequest((request) => request + 1);
  }

  async function runTransfer(task: (signal: AbortSignal) => Promise<void>) {
    if (transfer.current || listStatus !== "ready") return;
    const controller = new AbortController();
    transfer.current = controller;
    setBusy(true);
    setRemoveError("");
    try {
      await task(controller.signal);
    } finally {
      transfer.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  function send(attempts: UploadAttempt[]) {
    void runTransfer(async (signal) => {
      const failures = failedUploads.filter(({ id }) => !attempts.some((attempt) => attempt.id === id));
      let accepted = documents;

      for (const { id, file } of attempts) {
        try {
          const document = await uploadDocument(request, scope, id, file, signal);
          if (signal.aborted) return;
          accepted = [...accepted.filter((entry) => entry.id !== id), document];
          save({ documents: accepted });
        } catch {
          if (signal.aborted) return;
          failures.push({ id, file });
        }
      }

      setFailedUploads(failures);
    });
  }

  function pickFiles(files: FileList | null) {
    if (transfer.current || listStatus !== "ready") return;
    const errors: string[] = [];
    const attempts: UploadAttempt[] = [];
    for (const file of Array.from(files ?? [])) {
      if (!DOCUMENT_TYPES.some((type) => type === file.type)) {
        errors.push(`« ${file.name} » : choisissez un fichier PDF, JPEG ou PNG.`);
      } else if (file.size === 0 || file.size > MAX_DOCUMENT_SIZE) {
        errors.push(`« ${file.name} » : le fichier doit être non vide et faire au maximum 10 Mo.`);
      } else {
        attempts.push({ id: crypto.randomUUID(), file });
      }
    }
    setFileErrors(errors);
    if (attempts.length) send(attempts);
  }

  function remove(document: UploadedDocument) {
    void runTransfer(async (signal) => {
      try {
        await removeDocument(request, document.id, signal);
        if (!signal.aborted) save({ documents: documents.filter(({ id }) => id !== document.id) });
      } catch {
        if (!signal.aborted) setRemoveError(`Impossible de retirer « ${document.name} ». Réessayez.`);
      }
    });
  }

  return {
    documents,
    busy,
    listStatus,
    fileErrors,
    removeError,
    failedUploads,
    retryList,
    pickFiles,
    remove,
    retryUpload(attempt: UploadAttempt) {
      send([attempt]);
    },
    dismissUpload(attemptId: string) {
      if (!transfer.current) setFailedUploads((uploads) => uploads.filter(({ id }) => id !== attemptId));
    },
    canContinue(required: boolean) {
      return !transfer.current && listStatus !== "loading"
        && (!required || (listStatus === "ready" && documents.length > 0));
    },
  };
}
