import { supabase } from "@/integrations/supabase/client";
import type { Property } from "@/data/mockData";

/** A listing counts as recently confirmed for this many days after the owner taps "Still available". */
export const CONFIRM_FRESH_DAYS = 7;
const DAY = 86_400_000;

export type ConfirmState = "fresh" | "stale" | "unknown";

/** Sample homes have no confirmation time ("unknown"); published homes always have one. */
export function confirmState(confirmedAt?: string | null, now = Date.now()): ConfirmState {
  if (!confirmedAt) return "unknown";
  const at = Date.parse(confirmedAt);
  if (!Number.isFinite(at)) return "unknown";
  return now - at <= CONFIRM_FRESH_DAYS * DAY ? "fresh" : "stale";
}

/** Whole days since the last confirmation (0 = today). */
export function daysSinceConfirmed(confirmedAt?: string | null, now = Date.now()) {
  if (!confirmedAt) return null;
  const at = Date.parse(confirmedAt);
  return Number.isFinite(at) ? Math.max(0, Math.floor((now - at) / DAY)) : null;
}

/** Badge text from the real median first-reply time; null when too slow to advertise or not enough data. */
export function replyLabel(medianMinutes?: number | null): string | null {
  if (medianMinutes == null || medianMinutes < 0) return null;
  if (medianMinutes <= 60) return "Usually replies within an hour";
  if (medianMinutes <= 24 * 60) return "Usually replies within a day";
  if (medianMinutes <= 3 * 24 * 60) return "Usually replies within 3 days";
  return null;
}

export function replySpeed(medianMinutes?: number | null): "fast" | "moderate" | "slow" {
  if (medianMinutes == null) return "moderate";
  return medianMinutes <= 60 ? "fast" : medianMinutes <= 24 * 60 ? "moderate" : "slow";
}

export interface ReplyStats { answered: number; medianMinutes: number }

/** Reply stats per owner, only for owners with at least 3 answered requests in 90 days. */
export async function fetchReplyStats(ownerIds: string[]): Promise<Record<string, ReplyStats>> {
  const ids = [...new Set(ownerIds.filter(Boolean))].slice(0, 200);
  if (!ids.length) return {};
  const { data, error } = await supabase.rpc("provider_response_stats", { _owner_ids: ids });
  if (error || !data) return {};
  const out: Record<string, ReplyStats> = {};
  (data as { owner_id: string; answered: number; median_minutes: number }[]).forEach((r) => {
    out[r.owner_id] = { answered: r.answered, medianMinutes: r.median_minutes };
  });
  return out;
}

/** Universities and colleges with the estates students usually rent in. */
export const CAMPUSES: { id: string; name: string; estates: string[] }[] = [
  { id: "uon", name: "University of Nairobi", estates: ["Ngara", "Parklands", "Westlands", "Kileleshwa", "Kilimani", "Upper Hill", "Pangani", "Lower Kabete"] },
  { id: "ku", name: "Kenyatta University", estates: ["Kahawa Wendani", "Kahawa Sukari", "Kahawa", "Githurai", "Githurai 44", "Githurai 45", "Ruiru", "Kenyatta Road"] },
  { id: "jkuat", name: "JKUAT", estates: ["Juja", "Gate C", "Highpoint", "Juja Farm", "Kalimoni"] },
  { id: "strathmore", name: "Strathmore University", estates: ["Madaraka", "South C", "Nairobi West", "Langata", "Ole Sereni"] },
  { id: "usiu", name: "USIU-Africa", estates: ["Roysambu", "Kasarani", "Zimmerman", "Thome", "Garden Estate", "Mirema"] },
  { id: "tuk", name: "Technical University of Kenya", estates: ["Ngara", "South B", "Pangani", "CBD", "Nairobi CBD"] },
  { id: "moi", name: "Moi University", estates: ["Kesses", "Eldoret", "Kapsoya", "Elgon View"] },
  { id: "egerton", name: "Egerton University", estates: ["Njoro", "Nakuru", "Milimani"] },
  { id: "maseno", name: "Maseno University", estates: ["Maseno", "Kisumu", "Milimani"] },
  { id: "mku", name: "Mount Kenya University", estates: ["Thika", "Makongeni", "Section 9"] },
];

/** Campus a provider tagged, otherwise the campus whose student estates include this home's estate. */
export function campusFor(p: Pick<Property, "estate" | "nearbyLandmarks"> & { campus?: string }): string | undefined {
  if (p.campus && CAMPUSES.some((c) => c.id === p.campus)) return p.campus;
  const estate = (p.estate || "").toLowerCase();
  const marks = (p.nearbyLandmarks || []).join(" ").toLowerCase();
  return CAMPUSES.find((c) => c.estates.some((e) => e.toLowerCase() === estate) || marks.includes(c.name.toLowerCase()))?.id;
}

export const campusName = (id?: string) => CAMPUSES.find((c) => c.id === id)?.name;

/** Kenyan rule of thumb: keep rent to about a third of take-home pay. */
export const AFFORDABLE_SHARE = 0.3;
export function affordableRange(monthlyPay: number, otherCosts = 0) {
  const pay = Math.max(0, Number(monthlyPay) || 0);
  const free = Math.max(0, pay - Math.max(0, Number(otherCosts) || 0));
  const max = Math.floor((Math.min(pay * AFFORDABLE_SHARE, free) || 0) / 500) * 500;
  return { min: Math.floor(max * 0.6 / 500) * 500, max };
}

/** Rent plus upfront move-in money people usually need (deposit + first month). */
export function moveInEstimate(rent: number, depositMonths = 1) {
  return Math.round(rent * (1 + depositMonths));
}

const kes = (n: number) => `KES ${new Intl.NumberFormat("en-KE").format(n)}`;

/** Short, emoji-led message that reads well in a WhatsApp chat bubble. */
export function whatsappMessage(p: Property & { sharedRoom?: boolean }, url: string) {
  const unit = p.priceUnit === "/night" ? "night" : p.type === "commercial" ? "month" : "month";
  const rooms = p.type === "commercial" ? (p.sizeSqft ? `${p.sizeSqft} sq ft` : "Business space")
    : p.bedrooms === 0 ? "Bedsitter / studio" : `${p.bedrooms} bedroom${p.bedrooms === 1 ? "" : "s"}`;
  const lines = [
    `🏠 *${p.title}*`,
    `📍 ${[p.estate, p.county].filter(Boolean).join(", ")}`,
    `💰 ${kes(p.price)} / ${unit}`,
    `🛏 ${rooms}${p.sharedRoom ? " · shared" : ""}`,
    p.verified ? "✅ Verified on KejaSure" : null,
    "",
    `See photos and request a viewing: ${url}`,
    "_KejaSure — Pata Keja, Be Sure._",
  ];
  return lines.filter((l) => l !== null).join("\n");
}
