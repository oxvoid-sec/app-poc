import { clearDraftStorage } from "./draftStorage";

export const draftHistoryKey = "bgfe-sp01";
const draftClosed = "bgfe-sp01:draft-closed";
let closing: Promise<void> | undefined;

export function closeDraft() {
  if (closing) return closing;

  const cleanup = clearDraftStorage();
  closing = cleanup.finally(() => { closing = undefined; });
  try {
    const state = window.history.state;
    if (state && typeof state === "object" && Object.hasOwn(state, draftHistoryKey)) {
      const portalState = { ...state };
      delete portalState[draftHistoryKey];
      window.history.replaceState(portalState, "");
    }
  } catch {
    // Older history entries are already tied to the discarded draft ID.
  } finally {
    window.dispatchEvent(new Event(draftClosed));
  }
  return closing;
}

export function onDraftClosed(listener: () => void) {
  window.addEventListener(draftClosed, listener);
  return () => window.removeEventListener(draftClosed, listener);
}
