// The provider side's wording and rules (requests inbox, own listings, the listing form), free of anything the phone must draw.
import type { Mode } from "./profile";

export type Segment = "rental" | "short_stay" | "commercial" | "corporate" | "service";

export const segmentLabel: Record<Segment, string> = {
  rental: "Rental",
  short_stay: "Short stay",
  commercial: "Business space",
  corporate: "Corporate stay",
  service: "Service",
};

/** What each provider mode may publish, as on the website's listing form. */
export function segmentsFor(mode: Mode): Segment[] {
  switch (mode) {
    case "landlord":
      return ["rental", "commercial"];
    case "agency":
      return ["rental", "short_stay", "commercial", "corporate"];
    case "stayhost":
      return ["short_stay"];
    case "serviceprovider":
      return ["service"];
    default:
      return [];
  }
}

/** A kind of listing this version of the app knows; a newer server can send others. */
export function isSegment(value: string): value is Segment {
  return value in segmentLabel;
}

export const segmentName = (value: string): string => (isSegment(value) ? segmentLabel[value] : "Other");

export const isProvider = (mode: Mode) => mode !== "tenant";

export const dashboardTitle: Record<Mode, string> = {
  tenant: "Dashboard",
  landlord: "Landlord Dashboard",
  agency: "Agency Dashboard",
  stayhost: "Host Dashboard",
  serviceprovider: "Service Dashboard",
};

export function priceLabel(segment: Segment): string {
  return segment === "short_stay" ? "Price per night (KES)" : segment === "service" ? "Starting price per job (KES)" : "Rent per month (KES)";
}

export const serviceCategories = [
  "Movers", "Cleaners", "Electricians", "Plumbers", "Internet Installers", "Security", "Painters", "Carpenters",
  "Landscapers", "Pest Control", "Interior Design", "Fumigation", "Other Services",
];

const rentalAmenities = [
  "WiFi (Safaricom)", "WiFi (Airtel/Faiba)", "Fiber Internet", "Starlink", "24hr Security Guard", "CCTV", "Electric Fence",
  "Perimeter Wall", "Intercom", "Alarm System", "Borehole", "Water Tank", "Backup Generator", "Solar Panels", "Prepaid Meter",
  "Parking", "Swimming Pool", "Gym", "Elevator", "Rooftop Terrace", "Garden", "Playground", "Laundry Room", "BBQ Area",
  "Servant Quarter", "Balcony", "AC", "Hot Shower", "Bathtub", "Walk-in Closet", "Smart Home", "Tiled Floors", "Wooden Floors",
  "DSQ", "Store Room", "Pet Area", "Wheelchair Access", "Garbage Collection",
];
const stayAmenities = [
  "WiFi (Safaricom)", "WiFi (Airtel/Faiba)", "Starlink", "Smart TV", "Netflix/DSTV", "Kitchen", "Workspace", "Parking",
  "Swimming Pool", "AC", "Washing Machine", "BBQ Area", "Ocean View", "City View", "Mountain View", "Jacuzzi", "Concierge",
  "Beach Access", "Gym", "Self Check-in", "Hot Shower", "Iron & Board", "Coffee Machine", "Balcony", "24hr Security Guard",
  "CCTV", "Backup Generator",
];
const commercialAmenities = [
  "Fiber Internet", "WiFi (Safaricom)", "WiFi (Airtel/Faiba)", "24hr Security Guard", "CCTV", "Alarm System", "Electric Fence",
  "Backup Generator", "Solar Panels", "Borehole", "Water Tank", "3-Phase Power", "Parking", "Loading Bay", "Elevator/Goods Lift",
  "Warehouse Space", "Reception Area", "Meeting Room", "Kitchen/Pantry", "Washrooms", "Street Frontage", "High Foot Traffic",
  "Ground Floor", "Corner Unit", "Signage Space", "AC/HVAC", "Fire Safety System", "Wheelchair Access",
];

export function amenitiesFor(segment: Segment): string[] {
  if (segment === "service") return [];
  if (segment === "commercial") return commercialAmenities;
  return segment === "short_stay" ? stayAmenities : rentalAmenities;
}

export interface DraftCheck {
  segment: Segment;
  title: string;
  price: string;
  county: string;
  estate: string;
  subcategory: string | null;
}

/** The first thing still missing before a listing can be published, in the provider's words; null when ready. */
export function draftProblem(d: DraftCheck): string | null {
  if (d.title.trim().length < 3) return "Give the listing a title.";
  if (d.segment === "service" && !d.subcategory) return "Pick what kind of service this is.";
  if (!/^\d+$/.test(cleanPrice(d.price)) || Number(cleanPrice(d.price)) <= 0) return "Enter the price in KES.";
  if (!d.county.trim()) return "Pick the county.";
  if (!d.estate.trim()) return d.segment === "service" ? "Enter the area you serve." : "Enter the estate or area.";
  return null;
}

/** People type "45,000", "45 000" or "KES 45000". */
export function cleanPrice(typed: string): string {
  return typed.replace(/kes|ksh/gi, "").replace(/[\s,]/g, "");
}

// ---- Requests inbox ----

export interface RequestLike {
  type: string;
  status: string;
  createdAt: string;
  checkIn: string | null;
  checkOut: string | null;
  slotAt: string | null;
  closeReason: string | null;
  listingSegment: string;
  listingStatus: string;
}

/** Services close after 2 hours without a reply, homes and stays after 24. */
export const waitLimitMs = (type: string) => (type === "service" ? 2 : 24) * 3_600_000;

export function replyWithin(r: Pick<RequestLike, "type" | "createdAt">, now = Date.now()): string {
  const left = waitLimitMs(r.type) - (now - new Date(r.createdAt).getTime());
  if (left <= 0) return "Closing — no reply in time";
  const h = Math.floor(left / 3_600_000);
  const m = Math.floor((left % 3_600_000) / 60_000);
  return `Reply within ${h > 0 ? `${h}h ` : ""}${m}m`;
}

export const isOpenRequest = (status: string) => status === "requested" || status === "accepted";

const day = (iso: string | null) =>
  iso ? new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString("en-KE", { weekday: "short", day: "numeric", month: "short" }) : "";
const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-KE", { hour: "numeric", minute: "2-digit" });

export function requestWhen(r: Pick<RequestLike, "type" | "checkIn" | "checkOut" | "slotAt">): string {
  if (r.type === "short_stay") return `${day(r.checkIn)} → ${day(r.checkOut)}`;
  if (r.slotAt) return `${day(r.slotAt)} · ${clock(r.slotAt)}`;
  return day(r.checkIn);
}

/** What a provider can do next with an accepted request. */
export function acceptedAction(r: Pick<RequestLike, "type" | "listingSegment" | "listingStatus">): "taken" | "done" | null {
  const home = ["rental", "commercial", "corporate"].includes(r.listingSegment);
  if (home) return r.listingStatus === "active" ? "taken" : null;
  return r.type === "viewing" ? null : "done";
}

export function closedLabel(r: Pick<RequestLike, "status" | "closeReason">): string {
  switch (r.closeReason) {
    case "expired":
      return "No reply in time";
    case "taken":
      return "Home was taken";
    case "dates_taken":
      return "Dates were booked";
    case "slot_full":
      return "Time slot filled";
    case "unavailable":
      return "Listing no longer available";
    default:
      return r.status === "completed" ? "Completed" : r.status === "cancelled" ? "Cancelled by tenant" : "Declined";
  }
}

export function answeredToast(status: "accepted" | "declined" | "completed"): string {
  return status === "accepted" ? "Accepted — contacts are now shared" : status === "declined" ? "Request declined" : "Marked as done";
}

// ---- Own listings ----

export const CONFIRM_FRESH_DAYS = 7;
const TAKEN_VISIBLE_MS = 3 * 24 * 3_600_000;

export function listingStateLine(l: { status: string; takenAt: string | null }, now = Date.now()): string {
  if (l.status === "rented") {
    const recent = !!l.takenAt && now - new Date(l.takenAt).getTime() < TAKEN_VISIBLE_MS;
    return recent ? "Taken — visible to tenants for 3 days" : "Taken — hidden from tenants";
  }
  if (l.status === "rejected") return "Removed by KejaSure after review";
  if (l.status === "draft") return "Draft — not visible to tenants";
  return "Available";
}

export function confirmLine(confirmedAt: string | null, now = Date.now()): { text: string; stale: boolean } {
  if (!confirmedAt) return { text: "Not confirmed recently — tenants see this", stale: true };
  const days = Math.floor((now - new Date(confirmedAt).getTime()) / (24 * 3_600_000));
  if (days >= CONFIRM_FRESH_DAYS) return { text: "Not confirmed recently — tenants see this", stale: true };
  return { text: days <= 0 ? "Confirmed today" : `Confirmed ${days}d ago`, stale: false };
}

/** Today at 6 PM, or an hour from now once that has passed. */
export function sixPmOrNextHour(now = new Date()): Date {
  const d = new Date(now);
  d.setHours(18, 0, 0, 0);
  return d.getTime() > now.getTime() ? d : new Date(now.getTime() + 3_600_000);
}
