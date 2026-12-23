// The website's Profile wording and rules, free of anything the phone must draw, so they can be tested.

export const modes = [
  { id: "tenant", label: "Tenant" },
  { id: "landlord", label: "Landlord" },
  { id: "agency", label: "Agency" },
  { id: "stayhost", label: "Host" },
  { id: "serviceprovider", label: "Service" },
] as const;

export type Mode = (typeof modes)[number]["id"];

export function isMode(value: unknown): value is Mode {
  return modes.some((mode) => mode.id === value);
}

export function modeLabel(mode: Mode): string {
  return modes.find((m) => m.id === mode)?.label ?? "Tenant";
}

export interface Verified {
  phone: boolean;
  id: boolean;
  business: boolean;
}

/** Tenants only verify their phone; an agency verifies as a business, every other provider with an ID. */
export function verificationTiers(mode: Mode, verified: Verified): { label: string; done: boolean }[] {
  const phone = { label: "Phone", done: verified.phone };
  if (mode === "tenant") return [phone];
  return [phone, mode === "agency" ? { label: "Business", done: verified.business } : { label: "ID", done: verified.id }];
}

export function ringProgress(tiers: { done: boolean }[]): { completed: number; total: number; share: number } {
  const completed = tiers.filter((tier) => tier.done).length;
  return { completed, total: tiers.length, share: tiers.length ? completed / tiers.length : 0 };
}

/** The shield on the avatar: a tenant's phone, a provider's ID or business check. */
export function isFullyVerified(mode: Mode, verified: Verified): boolean {
  return verificationTiers(mode, verified).every((tier) => tier.done);
}

/** A real first and last name, as the website asks for. */
export function hasFirstAndLast(name: string): boolean {
  return name.trim().split(/\s+/).filter(Boolean).length >= 2;
}

export const menu = [
  { key: "bookings", label: "My Bookings", subtitle: "Track viewings and stays", href: "/my-bookings" },
  { key: "notifications", label: "Notifications", subtitle: "Replies, alerts and updates", href: "/notifications" },
  { key: "alerts", label: "New Listing Alerts", subtitle: "Get told when a home that fits is listed", href: "/listing-alerts" },
  { key: "prices", label: "Price Drop Alerts", subtitle: "Saved homes that got cheaper", href: "/price-alerts" },
  { key: "scam", label: "Scam Check", subtitle: "Check a number or listing before you pay", href: "/scam-check" },
  { key: "disputes", label: "Disputes & Safety", subtitle: "Report an issue with a booking", href: "/disputes" },
  { key: "neighborhood", label: "Neighborhood Safety", subtitle: "Area scores & insights", href: "/area-intel" },
  { key: "searches", label: "Saved Searches", subtitle: "Manage alerts & filters", href: "/saved-searches" },
  { key: "settings", label: "Settings", subtitle: "Account preferences", href: "/settings" },
  { key: "help", label: "Help & Support", subtitle: "FAQs and contact", href: "/help" },
] as const;

/** The first card for a provider mode: their requests and listings. */
export const dashboardRow = { key: "dashboard", label: "Dashboard", subtitle: "Requests and your listings", href: "/provider" } as const;

/** For provider modes: the ID or business check that earns the badge. */
export const verificationRow = { key: "verification", label: "Verification", subtitle: "Get your verified badge", href: "/verification" } as const;

export type MenuKey = (typeof menu)[number]["key"] | typeof dashboardRow.key | typeof verificationRow.key;

export const socials = [
  { label: "TikTok", href: "https://tiktok.com/@kejasureapp" },
  { label: "Instagram", href: "https://instagram.com/kejasure" },
  { label: "Facebook", href: "https://facebook.com/kejasure" },
  { label: "X", href: "https://x.com/kejasure" },
] as const;

export type Social = (typeof socials)[number]["label"];

export const shareText = "Pata Keja, Be Sure 🇰🇪 — I'm using KejaSure to find verified rentals across Kenya. Try it: https://kejasureapp.lovable.app";
