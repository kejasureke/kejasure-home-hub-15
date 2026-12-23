import { expect, test } from "bun:test";

import { listingRisk, normalisePhone, phoneVerdict, readInput } from "./scam-check";

const home = { title: "2BR in Kilimani", description: "Bright and quiet.", type: "rental", price: 45000, bedrooms: 2, verified: true, amenities: ["Water", "Parking", "Security"], images: ["a", "b"] };

test("Kenyan mobile numbers are read in every common way of writing them", () => {
  expect(normalisePhone("0712 345 678")).toBe("254712345678");
  expect(normalisePhone("+254 712 345678")).toBe("254712345678");
  expect(normalisePhone("112345678")).toBe("254112345678");
  expect(normalisePhone("020 1234567")).toBeNull();
  expect(normalisePhone("hello")).toBeNull();
});

test("a pasted listing link is checked as a listing, a number as a number", () => {
  expect(readInput("https://kejasureapp.lovable.app/listing/abc-123")).toEqual({ kind: "listing", id: "abc-123" });
  expect(readInput("0712345678")).toEqual({ kind: "phone", phone: "254712345678" });
  expect(readInput("who is this")).toEqual({ kind: "unknown" });
});

test("a verified, complete listing with no reports is low risk", () => {
  expect(listingRisk(home)).toEqual({ score: 0, level: "low", label: "Low Risk", flags: [] });
});

test("asking for money before a viewing on an unverified listing is high risk", () => {
  const risk = listingRisk({ ...home, verified: false, description: "Pay deposit first to secure." });
  expect(risk.level).toBe("high");
  expect(risk.flags).toContain("Asks for money before a viewing");
});

test("real reports raise the risk and a takedown is always high risk", () => {
  expect(listingRisk(home, 1).level).toBe("low");
  expect(listingRisk(home, 2).level).toBe("medium");
  expect(listingRisk(home, 3).flags).toContain("Reported by 3 people");
  expect(listingRisk(home, 3).level).toBe("high");
  expect(listingRisk(home, 0, true).level).toBe("high");
});

test("a number is flagged only by real reports or a takedown", () => {
  expect(phoneVerdict(0, null, false).flagged).toBe(false);
  expect(phoneVerdict(2, "scam", false)).toMatchObject({ flagged: true, title: "Flagged · 2 reports" });
  expect(phoneVerdict(2, "scam", false).detail).toContain("Scam / fraud attempt");
  expect(phoneVerdict(0, null, true).title).toBe("Flagged · listing taken down");
});
