import { expect, test } from "bun:test";

import { hasFirstAndLast, isFullyVerified, isMode, ringProgress, verificationTiers } from "./profile";

const phoneOnly = { phone: true, id: false, business: false };

test("a tenant only needs a verified phone", () => {
  expect(verificationTiers("tenant", phoneOnly)).toEqual([{ label: "Phone", done: true }]);
  expect(isFullyVerified("tenant", phoneOnly)).toBe(true);
  expect(ringProgress(verificationTiers("tenant", phoneOnly))).toEqual({ completed: 1, total: 1, share: 1 });
});

test("a landlord, host or service provider also needs an ID check", () => {
  for (const mode of ["landlord", "stayhost", "serviceprovider"] as const) {
    expect(verificationTiers(mode, phoneOnly).map((tier) => tier.label)).toEqual(["Phone", "ID"]);
    expect(isFullyVerified(mode, phoneOnly)).toBe(false);
    expect(isFullyVerified(mode, { ...phoneOnly, id: true })).toBe(true);
  }
  expect(ringProgress(verificationTiers("landlord", phoneOnly))).toEqual({ completed: 1, total: 2, share: 0.5 });
});

test("an agency verifies as a business, and an ID check does not count for it", () => {
  expect(verificationTiers("agency", { ...phoneOnly, id: true }).map((tier) => tier.label)).toEqual(["Phone", "Business"]);
  expect(isFullyVerified("agency", { ...phoneOnly, id: true })).toBe(false);
  expect(isFullyVerified("agency", { ...phoneOnly, business: true })).toBe(true);
});

test("a name needs a first and a last part", () => {
  expect(hasFirstAndLast("Amina")).toBe(false);
  expect(hasFirstAndLast("  Amina   ")).toBe(false);
  expect(hasFirstAndLast("Amina Otieno")).toBe(true);
});

test("only the five modes are accepted from storage", () => {
  expect(isMode("stayhost")).toBe(true);
  expect(isMode("admin")).toBe(false);
  expect(isMode(null)).toBe(false);
});
