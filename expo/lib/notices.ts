// Notifications and listing alerts: wording and grouping, free of anything the phone must draw.

export function relTime(iso: string, now = Date.now()): string {
  const s = Math.floor((now - new Date(iso).getTime()) / 1000);
  if (s < 60) return "Just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hr${h > 1 ? "s" : ""} ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? "Yesterday" : `${d} days ago`;
}

export type NoticeKind = "listing" | "booking" | "price" | "verified" | "other";

export function noticeKind(type: string): NoticeKind {
  return type === "listing" || type === "booking" || type === "price" || type === "verified" ? type : "other";
}

/** Where a notification leads on the phone; null keeps the person on the list. */
export function noticeRoute(type: string, provider: boolean): "/my-bookings" | "/provider" | "/" | null {
  const kind = noticeKind(type);
  if (kind === "booking") return provider ? "/provider" : "/my-bookings";
  if (kind === "listing" || kind === "price") return "/";
  return null;
}

export function unreadLabel(count: number): string {
  return count === 0 ? "You're all caught up" : `${count} unread`;
}

export interface AlertLike {
  segment: string;
  county: string;
  estate: string;
  bedrooms: number;
  maxPrice: number;
}

const short = (n: number) => (n >= 1000 ? `${Math.round(n / 1000)}K` : String(n));

/** "2-bedroom under 45K in Kilimani", as the website words an alert. */
export function describeAlert(a: AlertLike): string {
  const beds = a.bedrooms ? `${a.bedrooms}-bedroom` : a.segment === "shortstay" ? "Short stay" : "Any home";
  const price = a.maxPrice ? ` under ${short(a.maxPrice)}` : "";
  return `${beds}${price} in ${a.estate || a.county || "anywhere"}`;
}

export const alertSegments = [
  { value: "rental", label: "Rentals" },
  { value: "shortstay", label: "Short stays" },
  { value: "commercial", label: "Business" },
  { value: "any", label: "Any" },
] as const;
export type AlertSegment = (typeof alertSegments)[number]["value"];

export const reportReasons = [
  { id: "fake", label: "Fake listing / photos", detail: "Photos don't match the actual property" },
  { id: "scam", label: "Scam / fraud attempt", detail: "Asking for payment outside the app" },
  { id: "wrong-location", label: "Wrong location", detail: "Location or address is incorrect" },
  { id: "wrong-price", label: "Misleading price", detail: "Price is different from advertised" },
  { id: "impersonation", label: "Impersonation", detail: "Pretending to be someone else" },
  { id: "other", label: "Other violation", detail: "Something else is wrong" },
] as const;
