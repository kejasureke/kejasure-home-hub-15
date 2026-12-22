// Rules and wording for requests and My Bookings, as on the website; nothing here draws, so it can be tested.

export const MAX_PENDING_VIEWINGS = 3;

export type BookingKind = "viewing" | "stay" | "service" | "other";
export type BookingState = "pending" | "accepted" | "declined" | "cancelled" | "completed" | "other";

export interface BookingLike {
  type: string;
  status: string;
}

export function bookingKind(type: string): BookingKind {
  return type === "viewing" ? "viewing" : type === "short_stay" ? "stay" : type === "service" ? "service" : "other";
}

export function bookingState(status: string): BookingState {
  if (status === "requested") return "pending";
  return status === "accepted" || status === "declined" || status === "cancelled" || status === "completed" ? status : "other";
}

export const kindLabel: Record<BookingKind, string> = { viewing: "Viewing", stay: "Stay", service: "Service", other: "Request" };
export const stateLabel: Record<BookingState, string> = {
  pending: "Pending",
  accepted: "Accepted",
  declined: "Declined",
  cancelled: "Cancelled",
  completed: "Completed",
  other: "Other",
};

export function pendingViewingCount(bookings: readonly BookingLike[]): number {
  return bookings.filter((b) => bookingKind(b.type) === "viewing" && bookingState(b.status) === "pending").length;
}

/** At most three viewings can wait for a reply at once; the server enforces the same limit. */
export function canRequestViewing(bookings: readonly BookingLike[]): boolean {
  return pendingViewingCount(bookings) < MAX_PENDING_VIEWINGS;
}

export const bookingTabs = [
  { value: "pending", label: "Pending" },
  { value: "accepted", label: "Accepted" },
  { value: "past", label: "Past" },
  { value: "all", label: "All" },
] as const;
export type BookingTab = (typeof bookingTabs)[number]["value"];

export function inTab(status: string, tab: BookingTab): boolean {
  const state = bookingState(status);
  if (tab === "all") return true;
  if (tab === "pending") return state === "pending";
  if (tab === "accepted") return state === "accepted";
  return state === "completed" || state === "declined" || state === "cancelled";
}

export const emptyTitle: Record<BookingTab, string> = {
  pending: "No pending requests",
  accepted: "No accepted bookings yet",
  past: "No past bookings",
  all: "No bookings yet",
};

/** "1 pending · 2 accepted" for the Profile card, or the plain line when nothing is open. */
export function bookingsSubtitle(bookings: readonly BookingLike[]): string {
  const pending = bookings.filter((b) => bookingState(b.status) === "pending").length;
  const accepted = bookings.filter((b) => bookingState(b.status) === "accepted").length;
  return pending + accepted > 0 ? `${pending} pending · ${accepted} accepted` : "Track viewings and stays";
}

export function closeReasonLabel(reason: string | null | undefined): string | null {
  switch (reason) {
    case "expired":
      return "Closed: no reply in time";
    case "taken":
      return "Closed: home was taken";
    case "dates_taken":
      return "Closed: dates were booked";
    case "slot_full":
      return "Closed: time slot filled";
    case "unavailable":
      return "Closed: listing no longer available";
    default:
      return null;
  }
}

export interface HomeRequestCopy {
  /** The button on the listing. */
  cta: string;
  /** The title of the request screen. */
  title: string;
  noun: string;
  who: string;
}

export function homeRequestCopy(home: { type: string; corporate?: boolean }): HomeRequestCopy {
  if (home.type === "shortstay") return { cta: "Book Stay", title: "Book Your Stay", noun: "stay booking", who: "the host" };
  const who = home.corporate ? "the host" : home.type === "commercial" ? "the owner" : "the landlord";
  return { cta: "Request Viewing", title: "Request a Viewing", noun: "viewing request", who };
}

export function unlockLine(copy: Pick<HomeRequestCopy, "who" | "noun">): string {
  return `Phone and chat unlock once ${copy.who} accepts your ${copy.noun}.`;
}

export const viewingTimes = ["9:00 AM", "10:00 AM", "11:00 AM", "2:00 PM", "3:00 PM", "4:00 PM"];

const pad = (n: number) => String(n).padStart(2, "0");

/** The calendar day as the phone shows it, YYYY-MM-DD. */
export function dayKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** The next days to pick from: 7 for a viewing, 14 for a stay. */
export function dayStrip(count: number, from = new Date()): { value: string; label: string; date: string }[] {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
    return { value: dayKey(d), label: i === 0 ? "Today" : i === 1 ? "Tomorrow" : (weekdays[d.getDay()] ?? ""), date: `${months[d.getMonth()]} ${d.getDate()}` };
  });
}

/** "Mar 14" from YYYY-MM-DD (or a full timestamp), without shifting the day across time zones. */
export function shortDay(value: string | null | undefined): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? "");
  if (!match) return "";
  return `${months[Number(match[2]) - 1] ?? ""} ${Number(match[3])}`;
}

export function nightsBetween(checkIn: string, checkOut: string): number {
  const nights = Math.round((Date.parse(`${checkOut.slice(0, 10)}T00:00:00Z`) - Date.parse(`${checkIn.slice(0, 10)}T00:00:00Z`)) / 86_400_000);
  return Number.isFinite(nights) ? Math.max(0, nights) : 0;
}

/** An estimate only: nightly price times nights. KejaSure never collects it. */
export function stayEstimate(nightly: number, checkIn: string, checkOut: string): number {
  return nightly * nightsBetween(checkIn, checkOut);
}
