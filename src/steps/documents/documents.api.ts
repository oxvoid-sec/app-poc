import { z } from "zod";
import type { ApiRequest } from "../../helpers/ApiProvider";

const endpoint = "guarantee-documents";
export const MAX_DOCUMENT_SIZE = 10_000_000;
export const DOCUMENT_TYPES = ["application/pdf", "image/jpeg", "image/png"] as const;

const scopeSchema = z.object({
  draftId: z.uuid(),
  guaranteeTypeId: z.string().min(1),
});

export const documentSchema = scopeSchema.extend({
  id: z.uuid(),
  name: z.string().min(1),
  file: z.object({
    filename: z.string().min(1),
    mimetype: z.enum(DOCUMENT_TYPES),
    size: z.number().int().positive().max(MAX_DOCUMENT_SIZE),
  }),
});

export type DocumentScope = z.infer<typeof scopeSchema>;
export type UploadedDocument = z.infer<typeof documentSchema>;

function documentUrl(id: string) {
  return endpoint + "/" + encodeURIComponent(id);
}

export function isDocumentInScope(document: UploadedDocument, scope: DocumentScope) {
  return document.draftId === scope.draftId && document.guaranteeTypeId === scope.guaranteeTypeId;
}

export async function listDocuments(request: ApiRequest, scope: DocumentScope, signal: AbortSignal) {
  const filters = new URLSearchParams({
    draftId_eq: scope.draftId,
    guaranteeTypeId_eq: scope.guaranteeTypeId,
  });
  const response = await request(endpoint + "?" + filters, { signal });
  if (!response.ok) throw new Error(`Liste des documents indisponible (HTTP ${response.status})`);
  const documents = z.array(documentSchema).parse(await response.json());
  return documents.filter((document) => isDocumentInScope(document, scope));
}

export async function uploadDocument(request: ApiRequest, scope: DocumentScope, id: string, file: File, signal: AbortSignal) {
  const body = new FormData();
  body.set("id", id);
  body.set("draftId", scope.draftId);
  body.set("guaranteeTypeId", scope.guaranteeTypeId);
  body.set("name", file.name);
  body.set("file", file);

  const result = await request(endpoint, { method: "POST", body, signal });
  // A retry can find the original upload if its response was lost.
  const response = result.status === 409 ? await request(documentUrl(id), { signal }) : result;
  if (!response.ok) throw new Error(`Envoi refusé (HTTP ${response.status})`);
  const document = documentSchema.parse(await response.json());
  if (document.id !== id || !isDocumentInScope(document, scope)) throw new Error("Document inattendu");
  return document;
}

export async function removeDocument(request: ApiRequest, id: string, signal: AbortSignal) {
  const response = await request(documentUrl(id), { method: "DELETE", signal });
  if (!response.ok && response.status !== 404) {
    throw new Error(`Suppression refusée (HTTP ${response.status})`);
  }
}
