// The website's chat rules: who is who, which chats a filter shows, and what counts as a warning sign.

export type ChatFilter = "all" | "unread" | "landlords" | "services";
export const chatFilters: { key: ChatFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "unread", label: "Unread" },
  { key: "landlords", label: "Landlords" },
  { key: "services", label: "Services" },
];

const roles: Record<string, string> = { landlord: "landlord", agency: "agent", host: "host", service_provider: "service", tenant: "tenant" };

/** The short role shown under a name; anything this build doesn't know reads "member". */
export function roleLabel(otherRole: string): string {
  return roles[otherRole] ?? "member";
}

export interface ChatSummary {
  id: string;
  otherName: string;
  otherRole: string;
  listingTitle: string | null;
  lastBody: string | null;
  unread: number;
}

export function filterChats<T extends ChatSummary>(chats: T[], opts: { filter: ChatFilter; search: string; archived: readonly string[]; markedUnread: readonly string[] }): T[] {
  const q = opts.search.trim().toLowerCase();
  return chats.filter((c) => {
    if (opts.archived.includes(c.id)) return false;
    if (q && !(c.otherName.toLowerCase().includes(q) || (c.lastBody ?? "").toLowerCase().includes(q) || (c.listingTitle ?? "").toLowerCase().includes(q))) return false;
    const role = roleLabel(c.otherRole);
    if (opts.filter === "unread") return c.unread > 0 || opts.markedUnread.includes(c.id);
    if (opts.filter === "landlords") return role === "landlord" || role === "agent" || role === "host";
    if (opts.filter === "services") return role === "service";
    return true;
  });
}

export function chatTime(iso: string | null, now = new Date()): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (date.toDateString() === now.toDateString()) return clock(iso);
  const days = (now.getTime() - date.getTime()) / 86400000;
  if (days < 2) return "Yesterday";
  if (days < 7) return date.toLocaleDateString("en-KE", { weekday: "short" });
  return date.toLocaleDateString("en-KE", { day: "numeric", month: "short" });
}

export function clock(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-KE", { hour: "numeric", minute: "2-digit", hour12: true });
}

export function dayLabel(iso: string, now = new Date()): string {
  const date = new Date(iso);
  if (date.toDateString() === now.toDateString()) return "Today";
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString("en-KE", { weekday: "short", day: "numeric", month: "short" });
}

export function quickChips(otherRole: string): string[] {
  const role = roleLabel(otherRole);
  if (role === "service") return ["📅 Schedule Service", "💰 Get Quote", "📍 Share Location", "✅ Confirm Booking"];
  if (role === "host") return ["📅 Confirm Dates", "🔑 Check-in Info", "📍 Share Location", "⭐ Rate Stay"];
  return ["📅 Confirm Viewing", "📍 Share Location", "💰 Discuss Price", "✅ Accept Booking", "📸 Request Photos", "🔑 Move-in Date"];
}

/** What a chip types into the message box: its words without the emoji. */
export function chipText(chip: string): string {
  return chip.replace(/^[^\s]+\s/, "");
}

export interface SafetySignal {
  kind: "off_platform" | "payment_request" | "contact_share" | "spam";
  label: string;
}

const patterns: (SafetySignal & { re: RegExp })[] = [
  {
    kind: "payment_request",
    label: "Asking for money before a viewing",
    // Only an actual demand for money, not ordinary talk about a deposit.
    re: /\b(pay(ment)?\s*(the\s*)?(deposit|booking fee|reservation fee)|(deposit|booking fee|reservation fee)\s*(first|kwanza|before|to\s*(confirm|secure|book|reserve))|send\s*(me\s*)?(the\s*)?(cash|money|ksh|kes|\d{3,})|paybill\s*\d|till\s*(no\.?|number)?\s*\d|lipa\s*na\s*m-?pesa|pesa\s*kwanza|m-?pesa\s*(me|the|\d))\b/i,
  },
  { kind: "contact_share", label: "Sharing a phone number in chat", re: /(\+?254|\b0)\s?7\d{2}\s?\d{3}\s?\d{3}\b/ },
  { kind: "off_platform", label: "Moving the chat off KejaSure", re: /\b(whats\s?app|whtsapp|telegram|facebook|instagram|dm me|inbox me|call me on)\b/i },
  { kind: "spam", label: "Repeated promotional text", re: /(.)\1{9,}|(http|www\.)\S{6,}/i },
];

/** Warning signs in the other person's last few messages, each kind once. */
export function safetySignals(messages: { body: string; mine: boolean }[]): SafetySignal[] {
  const found = new Map<string, SafetySignal>();
  for (const m of messages.slice(-8)) {
    if (m.mine || !m.body) continue;
    for (const p of patterns) if (p.re.test(m.body)) found.set(p.kind, { kind: p.kind, label: p.label });
  }
  return [...found.values()];
}

/** Where the "Unread messages" line goes: the first message from them after my last one, never at the very top. */
export function firstUnreadIndex(messages: { mine: boolean }[]): number {
  let lastMine = -1;
  messages.forEach((m, i) => {
    if (m.mine) lastMine = i;
  });
  const index = messages.findIndex((m, i) => !m.mine && i > lastMine);
  return index > 0 ? index : -1;
}

export const reportReasons = ["Asking for money or a deposit", "Harassment or abuse", "Threats", "Spam or fake offer", "Something else"];
