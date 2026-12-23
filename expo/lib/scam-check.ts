// Scam Check: the website's wording and rules, free of anything the phone must draw, so they can be tested.

import { reportReasons } from "./notices";

/** A Kenyan mobile number as 2547XXXXXXXX or 2541XXXXXXXX, or null when it is not one. */
export function normalisePhone(typed: string): string | null {
  const d = typed.replace(/\D/g, "");
  const full = d.startsWith("254") && d.length === 12 ? d : d.startsWith("0") && d.length === 10 ? `254${d.slice(1)}` : d.length === 9 ? `254${d}` : "";
  return /^254[17]\d{8}$/.test(full) ? full : null;
}

/** The listing a pasted KejaSure link points at. */
export function listingIdFromLink(typed: string): string | null {
  return typed.match(/listing\/([\w-]+)/)?.[1] ?? null;
}

export type Lookup = { kind: "listing"; id: string } | { kind: "phone"; phone: string } | { kind: "unknown" };

export function readInput(typed: string): Lookup {
  const id = listingIdFromLink(typed);
  if (id) return { kind: "listing", id };
  const phone = normalisePhone(typed);
  return phone ? { kind: "phone", phone } : { kind: "unknown" };
}

export interface RiskInput {
  title: string;
  description: string;
  type: string;
  price: number;
  bedrooms: number;
  verified: boolean;
  amenities: string[];
  images: string[];
  rating?: number;
  reviewCount?: number;
}

export type RiskLevel = "low" | "medium" | "high";
export interface Risk {
  score: number;
  level: RiskLevel;
  label: string;
  flags: string[];
}

const expectedRent: Record<number, number> = { 1: 25000, 2: 45000, 3: 70000 };

/** The website's 0-100 score from what the listing itself shows, plus real reports from other people. */
export function listingRisk(l: RiskInput, reports = 0, removed = false): Risk {
  const flags: string[] = [];
  let score = 0;
  const add = (points: number, flag: string) => {
    score += points;
    flags.push(flag);
  };

  if (removed) add(100, "Taken down by KejaSure");
  if (reports > 0) add(Math.min(60, reports * 20), `Reported by ${reports} ${reports === 1 ? "person" : "people"}`);
  if (!l.verified) add(25, "Listing not verified by KejaSure");
  if (l.type === "rental" && l.price < (expectedRent[l.bedrooms] ?? 50000) * 0.4) add(30, "Price significantly below market average");
  if (l.rating !== undefined && l.rating < 3) add(10, "Poor rating history");
  if (l.amenities.length <= 2) add(10, "Very few amenities listed");
  if (l.images.length <= 1) add(15, "Only one photo provided");

  const text = `${l.title} ${l.description}`;
  if (/\b(whats\s?app|telegram|call me on|inbox me|dm me)\b/i.test(text)) add(20, "Pushes you to chat outside KejaSure");
  if (
    /\b(pay(ment)?\s*(the\s*)?(deposit|booking fee|reservation fee)|(deposit|booking fee|reservation fee)\s*(first|kwanza|before|to\s*(confirm|secure|book|reserve))|paybill\s*\d|till\s*(no\.?|number)?\s*\d|send\s*(the\s*)?(cash|money|ksh|kes|\d{3,})|lipa\s*na\s*m-?pesa)\b/i.test(
      text,
    )
  )
    add(25, "Asks for money before a viewing");
  if (/(\+?254|\b0)\s?7\d{2}\s?\d{3}\s?\d{3}\b/.test(text)) add(10, "Phone number hidden inside the listing text");
  if (/[A-Z]{12,}|!{3,}/.test(text)) add(5, "Spam-style wording");

  score = Math.min(score, 100);
  const level: RiskLevel = score >= 50 ? "high" : score >= 25 ? "medium" : "low";
  return { score, level, flags, label: level === "high" ? "High Risk" : level === "medium" ? "Moderate Risk" : "Low Risk" };
}

/** The report form's wording for a reason id; null for a reason this build does not know. */
export function reasonLabel(id: string | null): string | null {
  return reportReasons.find((r) => r.id === id)?.label ?? null;
}

export interface PhoneVerdict {
  flagged: boolean;
  title: string;
  detail: string;
}

export function phoneVerdict(reports: number, topReason: string | null, removed: boolean): PhoneVerdict {
  if (reports === 0 && !removed) {
    return { flagged: false, title: "No reports on this number", detail: "Nobody has reported this number on KejaSure yet. Still, only pay after a real viewing." };
  }
  const reason = reasonLabel(topReason);
  const title = reports > 0 ? `Flagged · ${reports} ${reports === 1 ? "report" : "reports"}` : "Flagged · listing taken down";
  const parts = [
    reason ? `Most common reason: ${reason}.` : null,
    removed ? "KejaSure has taken down a listing from this number." : null,
    "Don't send money to this number.",
  ];
  return { flagged: true, title, detail: parts.filter(Boolean).join(" ") };
}

export const notFound = {
  title: "Not in our records",
  detail: "We couldn't find this. That doesn't mean it's safe. Never pay before you've seen the house in person.",
} as const;

export const reminders = ["Never pay a deposit before a viewing.", "Keep chats on KejaSure so we can help if something goes wrong."] as const;
