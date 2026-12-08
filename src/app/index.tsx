import { lazy, Suspense, useId } from "react";
import { ApiProvider } from "../helpers/ApiProvider";
import { SessionGate } from "../session/SessionGate";
import { Page, PageTitle } from "../styles/app";
import type { LoadCurrentUser } from "../types/session";

export type { LoadCurrentUser, SessionUser } from "../types/session";
export { closeDraft } from "./draftLifecycle";

const DraftApplication = lazy(() => import("./DraftApplication"));

export interface BankGuaranteesProps {
  apiPrefix: string;
  loadCurrentUser?: LoadCurrentUser;
}

export function BankGuarantees({ apiPrefix, loadCurrentUser }: BankGuaranteesProps) {
  const titleId = useId();

  return (
    <ApiProvider apiPrefix={apiPrefix}>
      <Page lang="fr" aria-labelledby={titleId}>
        <PageTitle id={titleId}>Demande de garantie</PageTitle>
        <SessionGate loadCurrentUser={loadCurrentUser}>
          {(userId) => (
            <Suspense fallback={<p role="status">Chargement du parcours…</p>}>
              <DraftApplication key={userId} userId={userId} />
            </Suspense>
          )}
        </SessionGate>
      </Page>
    </ApiProvider>
  );
}
