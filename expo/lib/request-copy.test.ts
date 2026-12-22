import { expect, test } from "bun:test";

import { serviceRequestCopy, slotIsPast, unlockLine } from "./request-copy";

test("the button names what the provider offers", () => {
  expect(serviceRequestCopy({ name: "A", category: "Movers" }).cta).toBe("Request a move");
  expect(serviceRequestCopy({ name: "A", category: "Cleaners" }).cta).toBe("Book cleaning");
  expect(serviceRequestCopy({ name: "A", category: "Other Services", subServices: ["Gas Delivery", "Water Delivery"] }).cta).toBe("Request delivery");
  expect(serviceRequestCopy({ name: "A", category: "Other Services", subServices: ["Garbage Collection"] }).cta).toBe("Request pick-up");
  expect(serviceRequestCopy({ name: "A", category: "Plumbers" }).cta).toBe("Request service");
});

test("contacts unlock only when the provider accepts", () => {
  expect(unlockLine(serviceRequestCopy({ name: "SwiftMovers KE", category: "Movers" }))).toBe(
    "Phone and chat unlock once SwiftMovers KE accepts your move request.",
  );
});

test("a time less than 30 minutes away cannot be picked", () => {
  const day = new Date(2026, 0, 5);
  const at = (h: number, m: number) => new Date(2026, 0, 5, h, m).getTime();
  expect(slotIsPast(day, "2:00 PM", at(13, 45))).toBe(true);
  expect(slotIsPast(day, "2:00 PM", at(13, 20))).toBe(false);
  expect(slotIsPast(day, "12:00 PM", at(11, 0))).toBe(false);
});
