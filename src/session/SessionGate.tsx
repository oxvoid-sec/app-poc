import { useEffect, useState, type ReactNode } from "react";
import { closeDraft } from "../app/draftLifecycle";
import { reserveActiveDraft, watchClosedDrafts } from "../app/draftStorage";
import { useApiRequest } from "../helpers/ApiProvider";
import { Alert, Button, StepHeading } from "../components";
import type { LoadCurrentUser } from "../types/session";
import { getCurrentUser } from "./session.api";

type SessionState = { status: "checking" | "unavailable" }
  | { status: "anonymous"; cleanupFailed: boolean }
  | { status: "authenticated"; userId: string };

export function SessionGate({ children, loadCurrentUser }: {
  children: (userId: string) => ReactNode;
  loadCurrentUser?: LoadCurrentUser;
}) {
  const [session, setSession] = useState<SessionState>({ status: "checking" });
  const [requestNumber, setRequestNumber] = useState(0);
  const request = useApiRequest();

  useEffect(() => {
    const controller = new AbortController();
    setSession({ status: "checking" });
    void reserveActiveDraft().catch(() => {});

    async function checkSession() {
      try {
        const user = await (loadCurrentUser
          ? loadCurrentUser(controller.signal)
          : getCurrentUser(request, controller.signal));
        if (controller.signal.aborted) return;
        const userId = user?.id.trim();
        if (userId) {
          setSession({ status: "authenticated", userId });
        } else {
          const cleanupFailed = await closeDraft().then(() => false, () => true);
          if (!controller.signal.aborted) setSession({ status: "anonymous", cleanupFailed });
        }
      } catch {
        if (!controller.signal.aborted) setSession({ status: "unavailable" });
      }
    }

    void checkSession();
    return () => controller.abort();
  }, [loadCurrentUser, request, requestNumber]);

  useEffect(() => {
    if (session.status === "authenticated") return watchClosedDrafts();
  }, [session.status]);

  if (session.status === "checking") return <p role="status">Vérification de la session…</p>;
  if (session.status === "authenticated") return children(session.userId);

  const anonymous = session.status === "anonymous";
  return (
    <section>
      <StepHeading>{anonymous ? "Connexion requise" : "Vérification de la session indisponible"}</StepHeading>
      <Alert>{anonymous
        ? "Reconnectez-vous au portail pour accéder à la demande de garantie."
        : "La session n’a pas pu être vérifiée pour le moment."}</Alert>
      {anonymous && session.cleanupFailed && <Alert>Le brouillon local n’a pas pu être supprimé.</Alert>}
      <Button type="button" onClick={() => {
        setSession({ status: "checking" });
        setRequestNumber((number) => number + 1);
      }}>Réessayer</Button>
    </section>
  );
}
