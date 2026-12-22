import { expect, test } from "bun:test";

import { exploreHomes, exploreLabel, exploreProviders, foundLine, type ExplorePick } from "./explore";
import type { Listing } from "./listings";
import type { ServiceProvider } from "./sample-services";

const home = (patch: Partial<Listing>): Listing => ({
  id: "x", title: "Home", type: "rental", county: "Nairobi", subcounty: "", estate: "Kilimani", price: 50000, priceUnit: "/mo",
  bedrooms: 2, bathrooms: 1, images: [], verified: false, featured: false, available: true, amenities: [], nearbyLandmarks: [], description: "",
  ...patch,
});
const pick = (patch: Partial<ExplorePick>): ExplorePick => ({ segment: "Rentals", category: "", price: "", area: "", service: "", query: "", ...patch });
const ids = (list: { id: string }[]) => list.map((x) => x.id);

const homes = [
  home({ id: "a", bedrooms: 1, price: 18000, estate: "Roysambu" }),
  home({ id: "b", bedrooms: 1, price: 35000, estate: "Kilimani", nearbyLandmarks: ["Yaya Centre"] }),
  home({ id: "c", bedrooms: 3, price: 300000, estate: "Gigiri", corporate: true }),
  home({ id: "d", type: "shortstay", bedrooms: 1, price: 4000 }),
];

test("a category, a price range and an area narrow the same list together", () => {
  expect(ids(exploreHomes(homes, pick({ category: "1 Bedroom" })))).toEqual(["a", "b"]);
  expect(ids(exploreHomes(homes, pick({ category: "1 Bedroom", price: "Under 20K" })))).toEqual(["a"]);
  expect(ids(exploreHomes(homes, pick({ area: "Kilimani" })))).toEqual(["b"]);
});

test("a price range ends just below its upper figure", () => {
  const edge = [home({ id: "low", price: 19999 }), home({ id: "at", price: 20000 })];
  expect(ids(exploreHomes(edge, pick({ price: "Under 20K" })))).toEqual(["low"]);
  expect(ids(exploreHomes(edge, pick({ price: "20K – 40K" })))).toEqual(["at"]);
});

test("corporate homes show only under Corporate Stay", () => {
  expect(ids(exploreHomes(homes, pick({})))).toEqual(["a", "b"]);
  expect(ids(exploreHomes(homes, pick({ segment: "Corporate Stay" })))).toEqual(["c"]);
});

test("search matches a name, an estate or a landmark", () => {
  expect(ids(exploreHomes(homes, pick({ query: "yaya" })))).toEqual(["b"]);
  expect(ids(exploreHomes(homes, pick({ query: "roysambu" })))).toEqual(["a"]);
});

test("providers are found by category and by the extra services they offer", () => {
  const provider = (patch: Partial<ServiceProvider>): ServiceProvider => ({
    id: "s", name: "Fundi", category: "Plumbers", rating: 4, reviews: 1, responseSpeed: "", areaServed: "Nairobi", tier: "Basic", boosted: false, avatar: "", description: "",
    ...patch,
  });
  const all = [provider({ id: "p" }), provider({ id: "o", category: "Other Services", subServices: ["Tailoring"] })];
  expect(ids(exploreProviders(all, { service: "Plumbers", query: "" }))).toEqual(["p"]);
  expect(ids(exploreProviders(all, { service: "", query: "tailor" }))).toEqual(["o"]);
});

test("the results title and count read as on the website", () => {
  expect(exploreLabel(pick({ price: "Under 20K", area: "Kilimani" }))).toBe("Under 20K");
  expect(exploreLabel(pick({ query: "yaya" }))).toBe("Search Results");
  expect(foundLine(1, false)).toBe("1 property found");
  expect(foundLine(3, true)).toBe("3 providers found");
});
