import type { ServiceProvider } from "./sample-services";

/** Wording for request buttons and locked-contact notes, by what the provider offers. Tenants never pay. */
export interface RequestCopy {
  /** Button label, e.g. "Request delivery". */
  cta: string;
  /** What is sent, e.g. "delivery request". */
  noun: string;
  /** Who accepts it. */
  who: string;
}

const DELIVERIES = ["Gas Delivery", "Water Delivery", "Food Delivery", "Grocery Delivery"];

export function serviceRequestCopy(p: Pick<ServiceProvider, "category" | "subServices" | "name">): RequestCopy {
  const who = p.name;
  if (p.category === "Other Services") {
    const subs = p.subServices ?? [];
    if (subs.length && subs.every((s) => DELIVERIES.includes(s))) return { cta: "Request delivery", noun: "delivery request", who };
    if (subs.length === 1 && subs[0] === "Garbage Collection") return { cta: "Request pick-up", noun: "pick-up request", who };
    if (subs.length === 1 && subs[0] === "Parcels & Errands") return { cta: "Request errand", noun: "errand request", who };
    return { cta: "Request service", noun: "service request", who };
  }
  if (p.category === "Movers") return { cta: "Request a move", noun: "move request", who };
  if (p.category === "Cleaners" || p.category === "Cleaning") return { cta: "Book cleaning", noun: "cleaning request", who };
  return { cta: "Request service", noun: "service request", who };
}

export function unlockLine(copy: RequestCopy): string {
  return `Phone and chat unlock once ${copy.who} accepts your ${copy.noun}.`;
}

export const timeSlots = ["8:00 AM", "9:00 AM", "10:00 AM", "11:00 AM", "12:00 PM", "2:00 PM", "3:00 PM", "4:00 PM", "5:00 PM"];

/** A slot's moment on the chosen day; slots less than 30 minutes away can no longer be picked. */
export function slotTime(day: Date, slot: string): number {
  const match = /^(\d+):(\d+) (AM|PM)$/.exec(slot);
  if (!match) return NaN;
  const hour = (Number(match[1]) % 12) + (match[3] === "PM" ? 12 : 0);
  const at = new Date(day);
  at.setHours(hour, Number(match[2]), 0, 0);
  return at.getTime();
}

export function slotIsPast(day: Date, slot: string, now = Date.now()): boolean {
  return slotTime(day, slot) < now + 30 * 60 * 1000;
}
