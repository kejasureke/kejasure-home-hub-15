import { useSyncExternalStore } from "react";

import { listNotifications } from "@/lib/api.gen";

// The unread notification count for the bell, shared by Home and Profile.
let unread = 0;
const listeners = new Set<() => void>();

export function setUnread(next: number) {
  if (next === unread) return;
  unread = next;
  listeners.forEach((listener) => listener());
}

/** Reads the count again; a failed read keeps the last known count. */
export function refreshUnread(signedIn: boolean): void {
  if (!signedIn) {
    setUnread(0);
    return;
  }
  listNotifications()
    .then((result) => setUnread(result.unread))
    .catch(() => undefined);
}

export function useUnread(): number {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => unread,
    () => unread,
  );
}
