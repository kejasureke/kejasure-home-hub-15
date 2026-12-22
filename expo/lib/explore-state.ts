import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

import type { ExplorePick } from "./explore";
import { segments, type Segment } from "./home-state";

/** What Explore, its results and its quick filters share; only the tab is remembered between launches, as on the website. */
export interface ExploreState extends ExplorePick {
  /** Set by Quick filters so Explore opens the results once it is back in front. */
  openResults: boolean;
}

const KEY = "kejasure.explore";
const noPick = { category: "", price: "", area: "", service: "", query: "" };
let state: ExploreState = { segment: "Rentals", ...noPick, openResults: false };
let loaded = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

function load() {
  if (loaded) return;
  loaded = true;
  AsyncStorage.getItem(KEY)
    .then((raw) => {
      if (!segments.includes(raw as Segment)) return;
      state = { ...state, segment: raw as Segment };
      emit();
    })
    .catch(() => undefined);
}

export function setExplore(patch: Partial<ExploreState>) {
  // Changing the tab starts the picks afresh.
  state = patch.segment && patch.segment !== state.segment ? { ...state, ...noPick, ...patch } : { ...state, ...patch };
  emit();
  if (patch.segment) void AsyncStorage.setItem(KEY, state.segment);
}

export function clearExplore() {
  setExplore({ ...noPick, openResults: false });
}

// A results screen that is still closing must not wipe the picks of the one opened after it.
let visits = 0;
export function beginVisit(): number {
  visits += 1;
  return visits;
}
export function currentVisit(): number {
  return visits;
}
export function endVisit(id: number) {
  if (id === visits) clearExplore();
}

export function getExplore(): ExploreState {
  return state;
}

export function useExplore(): ExploreState {
  return useSyncExternalStore(
    (listener) => {
      load();
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => state,
    () => state,
  );
}
