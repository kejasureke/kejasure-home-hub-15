import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

import { isMode, type Mode } from "./profile";

// How this person is using the app right now; chosen on this phone, as on the website.
const KEY = "kejasure.role";
let mode: Mode = "tenant";
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded) return;
  loaded = true;
  AsyncStorage.getItem(KEY)
    .then((saved) => {
      if (!isMode(saved)) return;
      mode = saved;
      listeners.forEach((listener) => listener());
    })
    .catch(() => undefined);
}

export function setMode(next: Mode) {
  mode = next;
  listeners.forEach((listener) => listener());
  void AsyncStorage.setItem(KEY, next);
}

export function useMode(): Mode {
  return useSyncExternalStore(
    (listener) => {
      load();
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => mode,
    () => mode,
  );
}
