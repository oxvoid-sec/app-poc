import { z } from "zod";
import type { ApiRequest } from "../../helpers/ApiProvider";

export interface CatalogEntry {
  id: string;
  label: string;
  description?: string;
  documentsRequired?: boolean;
  children?: CatalogEntry[];
}

const entrySchema: z.ZodType<CatalogEntry> = z.lazy(() => z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  description: z.string().optional(),
  documentsRequired: z.boolean().optional(),
  children: z.array(entrySchema).optional(),
}));

const catalogSchema = z.array(z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  items: z.array(entrySchema),
}));

export type Catalog = z.infer<typeof catalogSchema>;

export async function fetchCatalog(request: ApiRequest, signal: AbortSignal): Promise<Catalog> {
  const response = await request("guarantee-types", {
    signal,
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error(`Catalogue indisponible (HTTP ${response.status})`);
  return catalogSchema.parse(await response.json());
}

function findLeaf(items: CatalogEntry[], id: string): CatalogEntry | undefined {
  for (const entry of items) {
    if (entry.children?.length) {
      const leaf = findLeaf(entry.children, id);
      if (leaf) return leaf;
    } else if (entry.id === id) {
      return entry;
    }
  }
}

export function findGuarantee(catalog: Catalog, id: string) {
  return findLeaf(catalog.flatMap(({ items }) => items), id);
}

export function getCatalogList(catalog: Catalog, [sectionId, ...groupIds]: string[]) {
  const section = catalog.find(({ id }) => id === sectionId);
  if (!section) return;

  let title = section.label;
  let items = section.items;
  const path = [section.id];

  for (const id of groupIds) {
    const group = items.find((entry) => entry.id === id);
    if (!group?.children?.length) break;
    title = group.label;
    items = group.children;
    path.push(id);
  }

  if (path.length > 1) return { title, items, path };
}
