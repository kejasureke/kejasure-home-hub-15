import type { Listing } from "./listings";
import { formatKesShort } from "./listings";
import type { ServiceProvider } from "./sample-services";

export const mapFilters = ["All", "Rentals", "Short Stays", "Services"] as const;
export type MapFilter = (typeof mapFilters)[number];

export interface MapPin {
  id: string;
  kind: "rental" | "shortstay" | "service";
  latitude: number;
  longitude: number;
  /** What the pin says: the short price for a home, the name for a provider. */
  title: string;
  home?: Listing;
  provider?: ServiceProvider;
}

/** Nairobi's centre: where the map opens. */
export const mapCentre = { latitude: -1.2864, longitude: 36.8172 };

/** Homes and providers that have a position, narrowed by the map's own filter. Business premises are not on the map, as on the website. */
export function mapPins(homes: Listing[], providers: ServiceProvider[], filter: MapFilter): MapPin[] {
  const pins: MapPin[] = [];
  for (const home of homes) {
    if (home.lat == null || home.lng == null || home.type === "commercial") continue;
    const kind = home.type === "shortstay" ? "shortstay" : "rental";
    if (filter === "Services" || (filter === "Rentals" && kind !== "rental") || (filter === "Short Stays" && kind !== "shortstay")) continue;
    pins.push({ id: `home-${home.id}`, kind, latitude: home.lat, longitude: home.lng, title: formatKesShort(home.price), home });
  }
  if (filter === "All" || filter === "Services") {
    for (const provider of providers) {
      if (provider.lat == null || provider.lng == null) continue;
      pins.push({ id: `service-${provider.id}`, kind: "service", latitude: provider.lat, longitude: provider.lng, title: provider.name, provider });
    }
  }
  return pins;
}
