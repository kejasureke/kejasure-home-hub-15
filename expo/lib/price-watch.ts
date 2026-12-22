import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

import { readSavedIds } from "./saved";
import { detectDrops, syncWatched, type PriceDrop, type Watched } from "./price-drops";

export type { PriceDrop } from "./price-drops";

interface Priced {
  id: string;
  title: string;
  estate: string;
  county: string;
  price: number;
  priceUnit: string;
}

const KEY = "kejasure.price-watch";
const MAX_DROPS = 50;
let state: { watched: Watched[]; drops: PriceDrop[] } = { watched: [], drops: [] };
let loaded: Promise<void> | null = null;
const listeners = new Set<() => void>();

function load(): Promise<void> {
  loaded ??= AsyncStorage.getItem(KEY)
    .then((raw) => {
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<typeof state>;
      state = { watched: Array.isArray(parsed.watched) ? parsed.watched : [], drops: Array.isArray(parsed.drops) ? parsed.drops : [] };
      listeners.forEach((listener) => listener());
    })
    .catch(() => undefined);
  return loaded;
}

function write(next: typeof state) {
  state = next;
  listeners.forEach((listener) => listener());
  void AsyncStorage.setItem(KEY, JSON.stringify(next));
}

/** Run whenever the saved homes or the listed prices change. */
export async function checkPrices(homes: readonly Priced[]): Promise<void> {
  await load();
  // Read after loading: an unread list looks empty, and would forget every watched price.
  const savedIds = await readSavedIds();
  const synced = syncWatched(state.watched, savedIds, homes);
  const { watched, drops } = detectDrops(synced, homes, new Date().toISOString());
  if (drops.length === 0 && JSON.stringify(watched) === JSON.stringify(state.watched)) return;
  write({ watched, drops: [...drops, ...state.drops].slice(0, MAX_DROPS) });
}

export function markDropsSeen() {
  if (state.drops.every((drop) => drop.seen)) return;
  write({ ...state, drops: state.drops.map((drop) => ({ ...drop, seen: true })) });
}

export function clearDrops() {
  write({ ...state, drops: [] });
}

export function usePriceDrops(): readonly PriceDrop[] {
  return useSyncExternalStore(
    (listener) => {
      void load();
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => state.drops,
    () => state.drops,
  );
}
