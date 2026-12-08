import { useSyncExternalStore } from "react";

function subscribe(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getSnapshot() {
  // Client-only snapshot (SSR uses getServerSnapshot): a missing onLine
  // (non-browser runtimes) is treated as online rather than blocking forms.
  return navigator.onLine !== false;
}

function getServerSnapshot() {
  return true;
}

/** Reactive connectivity flag; SSR-safe (assumes online on the server). */
export function useOnline() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
