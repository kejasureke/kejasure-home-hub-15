import { describe, expect, test } from "bun:test";

import { parseLinkQr } from "./device-link";
import { categoriesFor, categoryLabel, disputeStatusLabel } from "./disputes";
import { moveInProgress, toggleDone } from "./move-in";
import { detectDrops, syncWatched } from "./price-drops";
import { isInKenya } from "./spot";
import { kindForMode, missingStep, statusLine, type Draft } from "./verification";
import { isEmptyNote, nextMark, noteSummary } from "./viewing-notes";

const home = (id: string, price: number) => ({ id, title: `Home ${id}`, estate: "Kilimani", county: "Nairobi", price, priceUnit: "/mo" });

describe("computer link code", () => {
  const id = "0b7c2f6e-3a51-4c8d-9e21-6f0a1b2c3d4e";
  test("reads the id and scan secret", () => {
    expect(parseLinkQr(`kejasure-link:${id}.abcdefabcdefabcdef`)).toEqual({ id, scan: "abcdefabcdefabcdef" });
  });
  test("refuses any other QR code", () => {
    expect(parseLinkQr("https://example.com")).toBeNull();
    expect(parseLinkQr(`kejasure-link:${id}`)).toBeNull();
    expect(parseLinkQr("kejasure-link:not-an-id.abcdefabcdefabcdef")).toBeNull();
  });
});

describe("price drops", () => {
  test("a lower price is a drop with its percentage", () => {
    const { drops, watched } = detectDrops([{ id: "a", price: 50000 }], [home("a", 45000)], "2026-12-22T10:00:00.000Z");
    expect(drops).toHaveLength(1);
    expect(drops[0]?.percent).toBe(10);
    expect(drops[0]?.oldPrice).toBe(50000);
    expect(watched).toEqual([{ id: "a", price: 45000 }]);
  });
  test("a rise or the same price is not a drop", () => {
    expect(detectDrops([{ id: "a", price: 50000 }], [home("a", 55000)], "now").drops).toHaveLength(0);
    expect(detectDrops([{ id: "a", price: 50000 }], [home("a", 50000)], "now").drops).toHaveLength(0);
  });
  test("only saved homes are watched, from the price they had when saved", () => {
    expect(syncWatched([{ id: "a", price: 60000 }, { id: "gone", price: 1 }], ["a", "b"], [home("a", 50000), home("b", 30000)])).toEqual([
      { id: "a", price: 60000 },
      { id: "b", price: 30000 },
    ]);
  });
});

describe("disputes", () => {
  test("tenants and providers get their own issues", () => {
    expect(categoriesFor("tenant").map((c) => c.id)).toContain("money-demand");
    expect(categoriesFor("landlord").map((c) => c.id)).toContain("tenant-no-show");
    expect(categoriesFor("tenant").map((c) => c.id)).not.toContain("billing");
  });
  test("labels", () => {
    expect(categoryLabel("safety")).toBe("Safety concern");
    expect(categoryLabel("something-new")).toBe("Other issue");
    expect(disputeStatusLabel("reviewing")).toBe("Reviewing");
  });
});

describe("move-in checklist", () => {
  test("six jobs, ticked one at a time", () => {
    const done = toggleDone(toggleDone([], "movers"), "locks");
    expect(moveInProgress(done)).toEqual({ completed: 2, total: 6, share: 2 / 6 });
    expect(toggleDone(done, "movers")).toEqual(["locks"]);
  });
});

describe("viewing notes", () => {
  test("marks cycle good, concern, not checked", () => {
    expect(nextMark(undefined)).toBe("good");
    expect(nextMark("good")).toBe("concern");
    expect(nextMark("concern")).toBe("unchecked");
  });
  test("summary and empty note", () => {
    expect(noteSummary({ checks: { water: "good", power: "good", noise: "concern" } })).toBe("2 good · 1 concern");
    expect(isEmptyNote({ checks: { water: "unchecked" }, notes: "  " })).toBe(true);
  });
});

describe("GPS pin", () => {
  test("Nairobi is in Kenya, London is not", () => {
    expect(isInKenya({ latitude: -1.2864, longitude: 36.8172 })).toBe(true);
    expect(isInKenya({ latitude: 51.5, longitude: -0.12 })).toBe(false);
  });
});

describe("verification", () => {
  const draft: Draft = { kind: "id", document: "national_id", firstName: "Amina", lastName: "Otieno", idNumber: "12345678", front: true, back: true, selfie: true };
  test("agencies verify as a business, everyone else with an ID", () => {
    expect(kindForMode("agency")).toBe("business");
    expect(kindForMode("landlord")).toBe("id");
  });
  test("a National ID needs its back, a passport does not", () => {
    expect(missingStep({ ...draft, back: false })).toBe("Take a photo of the back of your ID.");
    expect(missingStep({ ...draft, document: "passport", back: false })).toBeNull();
    expect(missingStep(draft)).toBeNull();
    expect(missingStep({ ...draft, selfie: false })).toBe("Take a selfie.");
  });
  test("sending documents never shows a badge before approval", () => {
    expect(statusLine("id", false, [{ tier: "id", status: "pending", reason: null }]).tone).toBe("waiting");
    expect(statusLine("id", true, []).text).toBe("ID Verified");
    expect(statusLine("business", false, [{ tier: "id", status: "pending", reason: null }]).tone).toBe("none");
  });
});
