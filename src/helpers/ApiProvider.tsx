import { createContext, useContext, useMemo, type ReactNode } from "react";

export type ApiRequest = (resource: string, init?: RequestInit) => Promise<Response>;

const ApiContext = createContext<ApiRequest | null>(null);

export function ApiProvider({ apiPrefix, children }: { apiPrefix: string; children: ReactNode }) {
  const request = useMemo<ApiRequest>(() => {
    const base = apiPrefix.trim().replace(/\/+$/, "");
    return (resource, init) => fetch(base + "/" + resource, { credentials: "same-origin", ...init });
  }, [apiPrefix]);

  return <ApiContext.Provider value={request}>{children}</ApiContext.Provider>;
}

export function useApiRequest() {
  const request = useContext(ApiContext);
  if (!request) throw new Error("Accès API utilisé hors du parcours de garantie.");
  return request;
}
