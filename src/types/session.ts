export interface SessionUser {
  id: string;
}

export type LoadCurrentUser = (signal: AbortSignal) => Promise<SessionUser | null>;
