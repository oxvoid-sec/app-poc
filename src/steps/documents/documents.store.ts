import { z } from "zod";
import { createStepState } from "../stepState";
import { documentSchema } from "./documents.api";

const documentsValuesSchema = z.object({
  documents: z.array(documentSchema),
});

export type DocumentsValues = z.infer<typeof documentsValuesSchema>;

export const DocumentsStoreProvider = createStepState("documents", documentsValuesSchema, {
  documents: [],
});
