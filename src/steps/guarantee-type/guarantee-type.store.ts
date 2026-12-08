import { z } from "zod";
import type { StepMemory } from "../../types/step";
import { createStepState } from "../stepState";

const selectionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  documentsRequired: z.boolean().optional(),
});

const savedSelectionSchema = z.object({
  selection: selectionSchema.nullable(),
});

const guaranteeTypeValuesSchema = savedSelectionSchema.extend({
  path: z.array(z.string()),
});

export type GuaranteeSelection = z.infer<typeof selectionSchema>;
export type GuaranteeTypeValues = z.infer<typeof guaranteeTypeValuesSchema>;

export async function readGuaranteeSelection(read?: StepMemory["read"]): Promise<GuaranteeSelection | null> {
  const parsed = savedSelectionSchema.safeParse(await read?.());
  return parsed.success ? parsed.data.selection : null;
}

export const GuaranteeTypeStoreProvider = createStepState("guarantee-type", guaranteeTypeValuesSchema, {
  path: [],
  selection: null,
});
