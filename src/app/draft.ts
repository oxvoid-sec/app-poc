import { z } from "zod";

const draftMetaSchema = z.object({
  id: z.uuid(),
  userId: z.string().min(1).optional(),
  step: z.string().min(1),
  updatedAt: z.number(),
  revision: z.number().int().nonnegative(),
});

export type DraftMeta = z.infer<typeof draftMetaSchema>;

// The repository keeps the existing journal format. Each step decodes its own values.
export const draftWriteSchema = z.object({
  version: z.literal(1),
  meta: draftMetaSchema,
  sections: z.record(z.string(), z.unknown()),
});

export type DraftWrite = z.infer<typeof draftWriteSchema>;

export function newDraft(step: string, userId: string): DraftMeta {
  return {
    id: crypto.randomUUID(),
    userId,
    step,
    updatedAt: Date.now(),
    revision: 0,
  };
}
