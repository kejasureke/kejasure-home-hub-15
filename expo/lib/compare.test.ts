import { expect, test } from "bun:test";

import { compareHomes, compareRows } from "./compare";
import type { Listing } from "./listings";

const home = (patch: Partial<Listing>): Listing => ({
  id: "x", title: "Home", type: "rental", county: "Nairobi", subcounty: "", estate: "Kilimani", price: 50000, priceUnit: "/mo",
  bedrooms: 2, bathrooms: 1, images: [], verified: false, featured: false, available: true, amenities: [], nearbyLandmarks: [], description: "",
  ...patch,
});

test("the cheaper home wins the price row, and more bedrooms win theirs", () => {
  const a = home({ id: "a", price: 40000, bedrooms: 1 });
  const b = home({ id: "b", price: 60000, bedrooms: 3 });
  const row = (label: string) => compareRows.find((r) => r.label === label)!.compare!(a, b);
  expect(row("Price")).toBe("better");
  expect(row("Bedrooms")).toBe("worse");
});

test("the winner has more winning rows plus amenities the other lacks", () => {
  const a = home({ id: "a", price: 40000, verified: true, amenities: ["Parking", "Gym"] });
  const b = home({ id: "b", price: 60000, amenities: ["Parking"] });
  const result = compareHomes(a, b);
  expect(result.scoreA).toBe(3);
  expect(result.scoreB).toBe(0);
  expect(result.winner?.id).toBe("a");
});

test("equal homes tie, and a missing deposit never decides a row", () => {
  const result = compareHomes(home({ id: "a", deposit: 50000 }), home({ id: "b" }));
  expect(result.winner).toBeUndefined();
  expect(result.scoreA).toBe(0);
});
