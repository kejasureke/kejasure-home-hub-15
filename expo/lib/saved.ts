import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

// Saved homes live on this phone, so they open without a signal or an account.
const KEY = "kejasure.saved-homes";
let ids: readonly string[] = [];
let ready: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function load(): Promise<void> {
  ready ??= AsyncStorage.getItem(KEY)
    .then((raw) => {
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        ids = parsed.filter((value): value is string => typeof value === "string");
        emit();
      }
    })
    .catch(() => {
      // Unreadable storage starts the list empty; saving again rewrites it.
    });
  return ready;
}

/** The saved homes once the phone has read them: before that the list only looks empty. */
export function readSavedIds(): Promise<readonly string[]> {
  return load().then(() => ids);
}

function subscribe(listener: () => void) {
  void load();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function write(next: readonly string[]) {
  ids = next;
  emit();
  void AsyncStorage.setItem(KEY, JSON.stringify(next));
}

export function setSaved(id: string, saved: boolean) {
  const without = ids.filter((value) => value !== id);
  write(saved ? [id, ...without] : without);
}

export function useSavedIds(): readonly string[] {
  return useSyncExternalStore(subscribe, () => ids, () => ids);
}
