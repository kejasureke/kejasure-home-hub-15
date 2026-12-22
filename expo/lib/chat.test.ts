import { expect, test } from "bun:test";

import { chipText, filterChats, firstUnreadIndex, quickChips, roleLabel, safetySignals, type ChatSummary } from "./chat";

const chat = (patch: Partial<ChatSummary>): ChatSummary => ({ id: "c", otherName: "Jane Wanjiku", otherRole: "landlord", listingTitle: null, lastBody: null, unread: 0, ...patch });
const chats = [
  chat({ id: "landlord", unread: 2, listingTitle: "2BR in Kilimani" }),
  chat({ id: "agent", otherRole: "agency" }),
  chat({ id: "fundi", otherRole: "service_provider", otherName: "PipeMaster" }),
  chat({ id: "tenant", otherRole: "tenant" }),
];
const none = { search: "", archived: [], markedUnread: [] };
const ids = (list: ChatSummary[]) => list.map((c) => c.id);

test("Landlords covers landlords, agents and hosts; Services covers providers", () => {
  expect(ids(filterChats(chats, { ...none, filter: "landlords" }))).toEqual(["landlord", "agent"]);
  expect(ids(filterChats(chats, { ...none, filter: "services" }))).toEqual(["fundi"]);
});

test("Unread shows chats with new messages and ones marked unread by hand", () => {
  expect(ids(filterChats(chats, { ...none, filter: "unread" }))).toEqual(["landlord"]);
  expect(ids(filterChats(chats, { ...none, filter: "unread", markedUnread: ["tenant"] }))).toEqual(["landlord", "tenant"]);
});

test("archived chats leave the list, and search reads names and properties", () => {
  expect(ids(filterChats(chats, { ...none, filter: "all", archived: ["agent"] }))).toEqual(["landlord", "fundi", "tenant"]);
  expect(ids(filterChats(chats, { ...none, filter: "all", search: "kilimani" }))).toEqual(["landlord"]);
  expect(ids(filterChats(chats, { ...none, filter: "all", search: "pipe" }))).toEqual(["fundi"]);
});

test("a role this build does not know reads as member", () => {
  expect(roleLabel("agency")).toBe("agent");
  expect(roleLabel("caretaker")).toBe("member");
});

test("a demand for money or a move off the app is a warning; talk about a deposit is not", () => {
  const theirs = (body: string) => [{ body, mine: false }];
  expect(safetySignals(theirs("How much is the deposit?"))).toEqual([]);
  expect(safetySignals(theirs("Pay the deposit first to secure it")).map((s) => s.kind)).toEqual(["payment_request"]);
  expect(safetySignals(theirs("WhatsApp me on 0712 345 678")).map((s) => s.kind).sort()).toEqual(["contact_share", "off_platform"]);
  expect(safetySignals([{ body: "send me the money", mine: true }])).toEqual([]);
});

test("the unread line sits before their first message after my last one", () => {
  expect(firstUnreadIndex([{ mine: false }, { mine: true }, { mine: false }, { mine: false }])).toBe(2);
  expect(firstUnreadIndex([{ mine: false }, { mine: true }])).toBe(-1);
  expect(firstUnreadIndex([{ mine: false }])).toBe(-1);
});

test("quick replies follow who you are talking to and type without the emoji", () => {
  expect(quickChips("service_provider")[0]).toBe("📅 Schedule Service");
  expect(quickChips("host")[1]).toBe("🔑 Check-in Info");
  expect(quickChips("landlord")).toHaveLength(6);
  expect(chipText("📅 Confirm Viewing")).toBe("Confirm Viewing");
});
