import type { MapPin } from "@/lib/map-pins";

/** A browser has neither Apple's nor Google's phone map, so the Map screen lists the same places. */
export const mapAvailable = false;

export function MapCanvas(_props: { pins: MapPin[]; onSelect: (id: string | null) => void }) {
  return null;
}
