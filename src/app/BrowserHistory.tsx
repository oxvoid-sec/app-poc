import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert } from "../components";
import { draftHistoryKey } from "./draftLifecycle";
import type { DraftSession } from "./draftStorage";
import { steps } from "./stepRegistry";

interface RouteEntry {
  pathname: string;
  resumeStep: boolean;
  previousPathname?: string;
}

interface NavigationOptions {
  replace?: boolean;
  resumeStep?: boolean;
  back?: boolean;
}

type NavigateInDraft = (pathname: string, options?: NavigationOptions) => void;
const NavigationContext = createContext<NavigateInDraft | null>(null);

function stepForPath(pathname: string) {
  return steps.find(({ id, hasSubRoutes }) =>
    pathname === "/" + id || (hasSubRoutes && pathname.startsWith("/" + id + "/")),
  );
}

function readEntry(state: unknown, draftId: string): RouteEntry | undefined {
  if (!state || typeof state !== "object" || !(draftHistoryKey in state)) return;
  const entry = state[draftHistoryKey];
  if (!entry || typeof entry !== "object") return;
  if (!("draftId" in entry) || entry.draftId !== draftId) return;
  if (!("pathname" in entry) || typeof entry.pathname !== "string" || !stepForPath(entry.pathname)) return;
  if (!("resumeStep" in entry) || typeof entry.resumeStep !== "boolean") return;
  const previousPathname = "previousPathname" in entry && typeof entry.previousPathname === "string"
    ? entry.previousPathname
    : undefined;
  return { pathname: entry.pathname, resumeStep: entry.resumeStep, previousPathname };
}

export function getInitialRoute(draft: DraftSession): RouteEntry {
  const entry = readEntry(window.history.state, draft.id);
  if (entry) return entry;
  const step = steps.find(({ id }) => id === draft.position) ?? steps[0];
  return { pathname: "/" + step.id, resumeStep: Boolean(step.hasSubRoutes) };
}

export function BrowserHistory({ draft, initialRoute, children }: {
  draft: DraftSession;
  initialRoute: RouteEntry;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const [historyFailed, setHistoryFailed] = useState(false);
  const [positionFailed, setPositionFailed] = useState(false);
  const backPending = useRef(false);

  const syncPosition = useCallback((pathname: string) => {
    const step = stepForPath(pathname);
    if (step && step.id !== draft.position) {
      setPositionFailed(false);
      void draft.goTo(step.id).catch(() => setPositionFailed(true));
    }
  }, [draft]);

  const writeEntry = useCallback((entry: RouteEntry, replace: boolean) => {
    try {
      const current = readEntry(window.history.state, draft.id);
      const previousPathname = replace ? current?.previousPathname : current?.pathname;
      const state = {
        ...window.history.state,
        [draftHistoryKey]: { draftId: draft.id, ...entry, previousPathname },
      };
      // Omit the URL so the portal keeps ownership of the address bar.
      if (replace) window.history.replaceState(state, "");
      else window.history.pushState(state, "");
      setHistoryFailed(false);
    } catch {
      setHistoryFailed(true);
    }
  }, [draft.id]);

  useLayoutEffect(() => {
    writeEntry(initialRoute, true);
    syncPosition(initialRoute.pathname);
  }, [initialRoute, syncPosition, writeEntry]);

  const openRoute = useCallback((entry: RouteEntry) => {
    syncPosition(entry.pathname);
    void navigate(entry.pathname, { replace: true, state: { resumeStep: entry.resumeStep } });
  }, [navigate, syncPosition]);

  useLayoutEffect(() => {
    function onPopState(event: PopStateEvent) {
      backPending.current = false;
      const entry = readEntry(event.state, draft.id);
      if (entry) openRoute(entry);
    }

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [draft.id, openRoute]);

  const goTo: NavigateInDraft = useCallback((pathname, { replace = false, resumeStep = false, back = false } = {}) => {
    if (backPending.current) return;
    const entry = { pathname, resumeStep };
    const current = readEntry(window.history.state, draft.id);
    if (current?.pathname === pathname && current.resumeStep === resumeStep) return;

    const previousPath = current?.previousPathname;
    if (back && previousPath && (previousPath === pathname
      || (resumeStep && stepForPath(previousPath) === stepForPath(pathname)))) {
      backPending.current = true;
      window.history.back();
      return;
    }

    writeEntry(entry, replace);
    openRoute(entry);
  }, [draft.id, openRoute, writeEntry]);

  return (
    <NavigationContext.Provider value={goTo}>
      {historyFailed && <Alert>Impossible de synchroniser l’historique du navigateur.</Alert>}
      {positionFailed && <Alert>La dernière position du brouillon n’a pas pu être enregistrée.</Alert>}
      {children}
    </NavigationContext.Provider>
  );
}

export function useDraftNavigation() {
  const navigate = useContext(NavigationContext);
  if (!navigate) throw new Error("Navigation utilisée hors du parcours de garantie.");
  return navigate;
}

export function useResumeStep() {
  return useLocation().state?.resumeStep === true;
}

export function DraftRedirect({ to }: { to: string }) {
  const navigate = useDraftNavigation();

  useEffect(() => {
    navigate(to, { replace: true });
  }, [navigate, to]);

  return null;
}
