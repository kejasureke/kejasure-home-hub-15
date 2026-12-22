// Price watching is kept on this phone, like saved homes: the price a home had when it was saved, and the drops seen since.
export interface Watched {
  id: string;
  price: number;
}

export interface PriceDrop {
  key: string;
  id: string;
  title: string;
  place: string;
  oldPrice: number;
  newPrice: number;
  unit: string;
  percent: number;
  at: string;
  seen: boolean;
}

interface Priced {
  id: string;
  title: string;
  estate: string;
  county: string;
  price: number;
  priceUnit: string;
}

/** Compares the homes someone watches with today's prices: a lower price is a drop, and the lower price becomes the new mark. */
export function detectDrops(watched: readonly Watched[], homes: readonly Priced[], now: string): { watched: Watched[]; drops: PriceDrop[] } {
  const byId = new Map(homes.map((home) => [home.id, home]));
  const drops: PriceDrop[] = [];
  const next = watched.map((mark) => {
    const home = byId.get(mark.id);
    if (!home || home.price <= 0 || home.price === mark.price) return mark;
    if (home.price < mark.price) {
      drops.push({
        key: `${mark.id}:${home.price}:${now}`,
        id: mark.id,
        title: home.title,
        place: [home.estate, home.county].filter(Boolean).join(", "),
        oldPrice: mark.price,
        newPrice: home.price,
        unit: home.priceUnit,
        percent: Math.round(((mark.price - home.price) / mark.price) * 100),
        at: now,
        seen: false,
      });
    }
    // A rise is not an alert, but later drops are measured from the newest price.
    return { id: mark.id, price: home.price };
  });
  return { watched: next, drops };
}

/** Keeps a mark for every saved home, and forgets homes that are no longer saved. */
export function syncWatched(watched: readonly Watched[], savedIds: readonly string[], homes: readonly Priced[]): Watched[] {
  const byId = new Map(homes.map((home) => [home.id, home]));
  const old = new Map(watched.map((mark) => [mark.id, mark]));
  return savedIds.flatMap((id) => {
    const kept = old.get(id);
    if (kept) return [kept];
    const home = byId.get(id);
    return home && home.price > 0 ? [{ id, price: home.price }] : [];
  });
}
