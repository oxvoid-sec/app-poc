import { z } from "zod";
import type { ApiRequest } from "../helpers/ApiProvider";

const sessionSchema = z.object({
  user: z.object({ id: z.string().trim().min(1) }).nullish(),
}).nullable();

export async function getCurrentUser(request: ApiRequest, signal: AbortSignal) {
  const response = await request("session", {
    signal,
    cache: "no-store",
    headers: { Accept: "application/json" },
  });

  if (response.status === 401 || response.status === 403 || response.status === 204) return null;
  if (!response.ok) throw new Error(`Session indisponible (HTTP ${response.status})`);

  const session = sessionSchema.parse(await response.json());
  return session?.user ?? null;
}
