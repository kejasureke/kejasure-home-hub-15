import { useEffect, useSyncExternalStore } from "react";

import { listLiveServices, type ListLiveServicesOutput } from "./api.gen";
import { formatKes } from "./money";
import { sampleServices, type ServiceProvider } from "./sample-services";

type LiveService = ListLiveServicesOutput["services"][number];

/** A provider who published from an account; ratings stay empty until real reviews exist. */
export function fromLiveService(service: LiveService): ServiceProvider {
  const boostKind = service.boostKind === "silver" || service.boostKind === "gold" || service.boostKind === "hotdeal" ? service.boostKind : undefined;
  return {
    id: service.id,
    name: service.name,
    category: service.category,
    rating: 0,
    reviews: 0,
    responseSpeed: "",
    areaServed: service.areaServed,
    tier: "Basic",
    boosted: boostKind !== undefined,
    ...(boostKind ? { boostKind } : {}),
    ...(service.subServices.length > 0 ? { subServices: service.subServices } : {}),
    busyNow: service.busyNow,
    avatar: "🛠️",
    description: service.description,
    ...(service.priceKes > 0 ? { price: `From ${formatKes(service.priceKes)}` } : {}),
    ...(service.lat !== null && service.lng !== null ? { lat: service.lat, lng: service.lng } : {}),
    jobCapacity: service.jobCapacity,
  };
}

// Live providers come first, then the website's examples, as with homes.
let all: ServiceProvider[] = sampleServices;
let asked = false;
const listeners = new Set<() => void>();

export function refreshLiveServices(): Promise<void> {
  return listLiveServices()
    .then(({ services }) => {
      all = [...services.map(fromLiveService), ...sampleServices];
      listeners.forEach((listener) => listener());
    })
    .catch(() => undefined);
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const read = () => all;

/** Every provider the app can show: published ones first, then the examples. */
export function useServices(): ServiceProvider[] {
  useEffect(() => {
    if (asked) return;
    asked = true;
    void refreshLiveServices();
  }, []);
  return useSyncExternalStore(subscribe, read, read);
}
