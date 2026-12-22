import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

import type { Segment } from "./home-state";

export interface SavedSearch {
  id: string;
  label: string;
  county: string;
  estate: string;
  segment: Segment;
  createdAt: number;
}

const KEY = "kejasure.saved-searches";
let searches: SavedSearch[] = [];
let loaded = false;
const listeners = new Set<() => void>();

function publish(next: SavedSearch[]) {
  searches = next;
  listeners.forEach((listener) => listener());
  void AsyncStorage.setItem(KEY, JSON.stringify(next));
}

function load() {
  if (loaded) return;
  loaded = true;
  AsyncStorage.getItem(KEY)
    .then((raw) => {
      const saved: unknown = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(saved)) return;
      searches = saved as SavedSearch[];
      listeners.forEach((listener) => listener());
    })
    .catch(() => undefined);
}

/** The places this person saved on this phone, newest first; the website keeps at most 20 too. */
export function useSavedSearches(): SavedSearch[] {
  return useSyncExternalStore(
    (listener) => {
      load();
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => searches,
    () => searches,
  );
}

export function searchLabel(county: string, estate: string): string {
  return [estate, county].filter(Boolean).join(", ") || "All Kenya";
}

export function saveSearch(place: { county: string; estate: string; segment: Segment }) {
  const now = Date.now();
  publish([{ ...place, id: String(now), label: searchLabel(place.county, place.estate), createdAt: now }, ...searches].slice(0, 20));
}

export function removeSearch(id: string) {
  publish(searches.filter((s) => s.id !== id));
}

export function restoreSearch(search: SavedSearch) {
  if (searches.some((s) => s.id === search.id)) return;
  publish([...searches, search].sort((a, b) => b.createdAt - a.createdAt));
}
