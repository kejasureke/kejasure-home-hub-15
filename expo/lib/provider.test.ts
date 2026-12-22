import { describe, expect, test } from "bun:test";

import { acceptedAction, cleanPrice, closedLabel, confirmLine, draftProblem, listingStateLine, replyWithin, segmentsFor, sixPmOrNextHour } from "./provider";

const now = new Date("2026-12-22T09:00:00Z").getTime();

describe("provider", () => {
  test("each mode publishes only its own kinds of listing", () => {
    expect(segmentsFor("tenant")).toEqual([]);
    expect(segmentsFor("landlord")).toEqual(["rental", "commercial"]);
    expect(segmentsFor("stayhost")).toEqual(["short_stay"]);
    expect(segmentsFor("serviceprovider")).toEqual(["service"]);
  });

  test("services close after 2 hours, homes and stays after 24", () => {
    const sent = new Date(now - 90 * 60_000).toISOString();
    expect(replyWithin({ type: "service", createdAt: sent }, now)).toBe("Reply within 30m");
    expect(replyWithin({ type: "viewing", createdAt: sent }, now)).toBe("Reply within 22h 30m");
    expect(replyWithin({ type: "service", createdAt: new Date(now - 3 * 3_600_000).toISOString() }, now)).toBe("Closing — no reply in time");
  });

  test("an accepted home can be marked taken, a stay or job marked done, a viewing of a taken home nothing", () => {
    expect(acceptedAction({ type: "viewing", listingSegment: "rental", listingStatus: "active" })).toBe("taken");
    expect(acceptedAction({ type: "viewing", listingSegment: "rental", listingStatus: "rented" })).toBeNull();
    expect(acceptedAction({ type: "short_stay", listingSegment: "short_stay", listingStatus: "active" })).toBe("done");
    expect(acceptedAction({ type: "service", listingSegment: "service", listingStatus: "active" })).toBe("done");
  });

  test("closed requests say why", () => {
    expect(closedLabel({ status: "declined", closeReason: "expired" })).toBe("No reply in time");
    expect(closedLabel({ status: "cancelled", closeReason: null })).toBe("Cancelled by tenant");
    expect(closedLabel({ status: "completed", closeReason: null })).toBe("Completed");
  });

  test("a taken home shows for 3 days, then is hidden", () => {
    expect(listingStateLine({ status: "rented", takenAt: new Date(now - 2 * 86_400_000).toISOString() }, now)).toBe("Taken — visible to tenants for 3 days");
    expect(listingStateLine({ status: "rented", takenAt: new Date(now - 4 * 86_400_000).toISOString() }, now)).toBe("Taken — hidden from tenants");
    expect(listingStateLine({ status: "active", takenAt: null }, now)).toBe("Available");
  });

  test("availability goes stale after 7 days", () => {
    expect(confirmLine(new Date(now - 3_600_000).toISOString(), now)).toEqual({ text: "Confirmed today", stale: false });
    expect(confirmLine(new Date(now - 6 * 86_400_000).toISOString(), now).stale).toBe(false);
    expect(confirmLine(new Date(now - 7 * 86_400_000).toISOString(), now).stale).toBe(true);
    expect(confirmLine(null, now).stale).toBe(true);
  });

  test("a draft names the first thing missing and takes prices as people type them", () => {
    const draft = { segment: "rental" as const, title: "2BR in Kilimani", price: "KES 45,000", county: "Nairobi", estate: "Kilimani", subcategory: null };
    expect(cleanPrice("KES 45,000")).toBe("45000");
    expect(draftProblem(draft)).toBeNull();
    expect(draftProblem({ ...draft, title: "a" })).toBe("Give the listing a title.");
    expect(draftProblem({ ...draft, price: "free" })).toBe("Enter the price in KES.");
    expect(draftProblem({ ...draft, segment: "service" })).toBe("Pick what kind of service this is.");
    expect(draftProblem({ ...draft, county: "" })).toBe("Pick the county.");
  });

  test("busy till 6 PM falls back to one hour once 6 PM has passed", () => {
    const morning = new Date(2026, 11, 22, 9, 0);
    expect(sixPmOrNextHour(morning).getHours()).toBe(18);
    const evening = new Date(2026, 11, 22, 19, 0);
    expect(sixPmOrNextHour(evening).getTime() - evening.getTime()).toBe(3_600_000);
  });
});
