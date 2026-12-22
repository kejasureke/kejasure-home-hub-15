import { describe, expect, test } from "bun:test";

import { describeAlert, noticeRoute, relTime, unreadLabel } from "./notices";

describe("notices", () => {
  const now = new Date("2026-12-22T09:00:00Z").getTime();
  test("times read as the website words them", () => {
    expect(relTime(new Date(now - 30_000).toISOString(), now)).toBe("Just now");
    expect(relTime(new Date(now - 5 * 60_000).toISOString(), now)).toBe("5 min ago");
    expect(relTime(new Date(now - 3_600_000).toISOString(), now)).toBe("1 hr ago");
    expect(relTime(new Date(now - 26 * 3_600_000).toISOString(), now)).toBe("Yesterday");
    expect(relTime(new Date(now - 3 * 86_400_000).toISOString(), now)).toBe("3 days ago");
  });
  test("a booking notice opens My Bookings for a tenant and the dashboard for a provider", () => {
    expect(noticeRoute("booking", false)).toBe("/my-bookings");
    expect(noticeRoute("booking", true)).toBe("/provider");
    expect(noticeRoute("listing", false)).toBe("/");
    expect(noticeRoute("payment", false)).toBeNull();
  });
  test("alerts and unread counts", () => {
    expect(describeAlert({ segment: "rental", county: "Nairobi", estate: "Kilimani", bedrooms: 2, maxPrice: 45000 })).toBe("2-bedroom under 45K in Kilimani");
    expect(describeAlert({ segment: "shortstay", county: "", estate: "", bedrooms: 0, maxPrice: 0 })).toBe("Short stay in anywhere");
    expect(unreadLabel(0)).toBe("You're all caught up");
    expect(unreadLabel(3)).toBe("3 unread");
  });
});
