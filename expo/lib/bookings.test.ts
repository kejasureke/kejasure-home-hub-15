import { expect, test } from "bun:test";

import {
  bookingsSubtitle,
  canRequestViewing,
  closeReasonLabel,
  dayStrip,
  homeRequestCopy,
  inTab,
  nightsBetween,
  pendingViewingCount,
  shortDay,
  stayEstimate,
  unlockLine,
} from "./bookings";

const b = (type: string, status: string) => ({ type, status });

test("a fourth viewing waits until one of three pending ones is answered or cancelled", () => {
  const three = [b("viewing", "requested"), b("viewing", "requested"), b("viewing", "requested")];
  expect(canRequestViewing(three.slice(0, 2))).toBe(true);
  expect(canRequestViewing(three)).toBe(false);
  expect(canRequestViewing([...three.slice(0, 2), b("viewing", "cancelled")])).toBe(true);
});

test("stays, services and answered viewings do not count toward the viewing limit", () => {
  const mixed = [b("short_stay", "requested"), b("service", "requested"), b("viewing", "accepted"), b("viewing", "requested")];
  expect(pendingViewingCount(mixed)).toBe(1);
});

test("tabs: Pending, Accepted, and Past holds completed, declined and cancelled", () => {
  expect(inTab("requested", "pending")).toBe(true);
  expect(inTab("accepted", "pending")).toBe(false);
  expect(inTab("accepted", "accepted")).toBe(true);
  for (const status of ["completed", "declined", "cancelled"]) expect(inTab(status, "past")).toBe(true);
  expect(inTab("requested", "past")).toBe(false);
  expect(inTab("something_new", "all")).toBe(true);
});

test("the Profile card counts open requests", () => {
  expect(bookingsSubtitle([])).toBe("Track viewings and stays");
  expect(bookingsSubtitle([b("viewing", "cancelled")])).toBe("Track viewings and stays");
  expect(bookingsSubtitle([b("viewing", "requested"), b("short_stay", "accepted"), b("viewing", "accepted")])).toBe("1 pending · 2 accepted");
});

test("request wording follows what is being requested", () => {
  expect(homeRequestCopy({ type: "shortstay" }).cta).toBe("Book Stay");
  expect(unlockLine(homeRequestCopy({ type: "shortstay" }))).toBe("Phone and chat unlock once the host accepts your stay booking.");
  expect(unlockLine(homeRequestCopy({ type: "rental" }))).toBe("Phone and chat unlock once the landlord accepts your viewing request.");
  expect(homeRequestCopy({ type: "commercial" }).who).toBe("the owner");
  expect(homeRequestCopy({ type: "rental", corporate: true }).who).toBe("the host");
});

test("a stay estimate is the nightly price times the nights", () => {
  expect(nightsBetween("2027-01-30", "2027-02-02")).toBe(3);
  expect(nightsBetween("2027-02-02", "2027-01-30")).toBe(0);
  expect(stayEstimate(4500, "2027-01-30", "2027-02-02")).toBe(13500);
});

test("day strips start today and run across a month end", () => {
  const strip = dayStrip(7, new Date(2027, 0, 29, 22, 30));
  expect(strip.map((d) => d.value)).toEqual(["2027-01-29", "2027-01-30", "2027-01-31", "2027-02-01", "2027-02-02", "2027-02-03", "2027-02-04"]);
  expect(strip.slice(0, 3).map((d) => d.label)).toEqual(["Today", "Tomorrow", "Sun"]);
  expect(strip[3]?.date).toBe("Feb 1");
  expect(shortDay("2027-02-01")).toBe("Feb 1");
  expect(shortDay("2027-02-01T00:00:00+00:00")).toBe("Feb 1");
});

test("closed requests say why", () => {
  expect(closeReasonLabel("expired")).toBe("Closed: no reply in time");
  expect(closeReasonLabel("dates_taken")).toBe("Closed: dates were booked");
  expect(closeReasonLabel(null)).toBeNull();
});
