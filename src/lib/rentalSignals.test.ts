import { describe, it, expect } from "vitest";
import { affordableRange, campusFor, campusesFor, confirmState, replyLabel, whatsappMessage } from "./rentalSignals";

const now = Date.parse("2026-11-30T12:00:00Z");
describe("still available check", () => {
  it("is fresh within 7 days and stale after", () => {
    expect(confirmState("2026-11-24T12:00:00Z", now)).toBe("fresh");
    expect(confirmState("2026-11-22T11:00:00Z", now)).toBe("stale");
    expect(confirmState(undefined, now)).toBe("unknown");
  });
});
describe("reply badge", () => {
  it("names real reply speed and hides slow responders", () => {
    expect(replyLabel(45)).toBe("Usually replies within an hour");
    expect(replyLabel(600)).toBe("Usually replies within a day");
    expect(replyLabel(5000)).toBeNull();
    expect(replyLabel(null)).toBeNull();
  });
});
describe("student mode", () => {
  it("uses the provider's tag first, then the estate", () => {
    expect(campusFor({ estate: "Juja", nearbyLandmarks: [] })).toBe("jkuat");
    expect(campusFor({ estate: "Juja", nearbyLandmarks: [], campus: "uon" })).toBe("uon");
    expect(campusFor({ estate: "Syokimau", nearbyLandmarks: [] })).toBeUndefined();
    expect(campusesFor({ estate: "Karen", nearbyLandmarks: [] })).toEqual(expect.arrayContaining(["cuea", "cuk"]));
  });
});
describe("affordability", () => {
  it("caps rent at 30% of pay and at money left after other costs", () => {
    expect(affordableRange(50000).max).toBe(15000);
    expect(affordableRange(50000, 40000).max).toBe(10000);
    expect(affordableRange(0).max).toBe(0);
  });
});
describe("whatsapp message", () => {
  it("includes price in KES, place and link", () => {
    const msg = whatsappMessage({ title: "Nice flat", estate: "Juja", county: "Kiambu", price: 12000, priceUnit: "/mo", type: "rental", bedrooms: 1, verified: true } as any, "https://x/l/1");
    expect(msg).toContain("KES 12,000 / month");
    expect(msg).toContain("Juja, Kiambu");
    expect(msg).toContain("https://x/l/1");
  });
});
