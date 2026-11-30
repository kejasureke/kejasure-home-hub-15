import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ rpc: vi.fn(), removeChannel: vi.fn(), notify: vi.fn(), setBadge: vi.fn(), handlers: new Map<string, (p: any) => Promise<void> | void>() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  rpc: mocks.rpc, removeChannel: mocks.removeChannel,
  channel: () => {
    const channel = { on: (_: string, filter: { table: string }, handler: (p: any) => void) => { mocks.handlers.set(filter.table, handler); return channel; }, subscribe: () => channel };
    return channel;
  },
} }));
import { subscribeDesktopInbox } from "./desktopInbox";
let dispose: (() => void) | undefined;
beforeEach(() => {
  vi.clearAllMocks(); mocks.handlers.clear();
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Windows Desktop");
  vi.spyOn(document, "hasFocus").mockReturnValue(false);
  window.kejasureDesktop = { isDesktop: true, savePortfolio: vi.fn(), loadPortfolio: vi.fn(), notify: mocks.notify, setBadge: mocks.setBadge, pickFiles: vi.fn(), saveFile: vi.fn(), authenticate: vi.fn() };
  mocks.rpc.mockResolvedValue({ data: [{ id: "conversation", unread: 3 }], error: null });
});
afterEach(() => { dispose?.(); dispose = undefined; delete window.kejasureDesktop; vi.restoreAllMocks(); });
describe("Native desktop inbox lifecycle", () => {
  it("uses server unread counts and sends zero after the inbox is read", async () => {
    const count = vi.fn();
    dispose = subscribeDesktopInbox("owner", count);
    await vi.waitFor(() => expect(count).toHaveBeenCalledWith(3));
    mocks.rpc.mockResolvedValue({ data: [{ id: "conversation", unread: 0 }], error: null });
    window.dispatchEvent(new Event("desktop-inbox-read"));
    await vi.waitFor(() => expect(mocks.setBadge).toHaveBeenLastCalledWith(0));
    expect(count).toHaveBeenLastCalledWith(0);
  });
  it("notifies on incoming messages only after resolving account membership", async () => {
    dispose = subscribeDesktopInbox("owner", vi.fn());
    await mocks.handlers.get("messages")?.({ eventType: "INSERT", new: { id: "native-incoming", sender_id: "other", conversation_id: "conversation" } });
    expect(mocks.notify).toHaveBeenCalledTimes(1);
    await mocks.handlers.get("messages")?.({ eventType: "INSERT", new: { id: "native-self", sender_id: "owner", conversation_id: "conversation" } });
    await mocks.handlers.get("messages")?.({ eventType: "INSERT", new: { id: "native-foreign", sender_id: "other", conversation_id: "foreign" } });
    await mocks.handlers.get("messages")?.({ eventType: "INSERT", new: { id: "native-hidden", sender_id: "other", conversation_id: "conversation", hidden_at: "now" } });
    expect(mocks.notify).toHaveBeenCalledTimes(1);
  });
  it("notifies on new enquiries resolved through the owner-scoped request RPC", async () => {
    mocks.rpc.mockImplementation((name: string) => Promise.resolve({ data: name === "my_incoming_requests" ? [{ id: "request", listing_title: "KES 55,000 home" }] : [], error: null }));
    dispose = subscribeDesktopInbox("owner", vi.fn());
    await mocks.handlers.get("bookings")?.({ eventType: "INSERT", new: { id: "request" } });
    expect(mocks.notify).toHaveBeenCalledWith("New enquiry", "KES 55,000 home");
    await mocks.handlers.get("bookings")?.({ eventType: "INSERT", new: { id: "foreign" } });
    expect(mocks.notify).toHaveBeenCalledTimes(1);
  });
  it("does not replay historical messages as arrival notifications", async () => {
    dispose = subscribeDesktopInbox("owner", vi.fn());
    await vi.waitFor(() => expect(mocks.setBadge).toHaveBeenCalledWith(3));
    expect(mocks.notify).not.toHaveBeenCalled();
  });
  it("notifies on a newly accepted booking but not unrelated updates", async () => {
    mocks.rpc.mockResolvedValue({ data: [{ id: "accepted-request", status: "accepted", listing_title: "Office viewing" }], error: null });
    dispose = subscribeDesktopInbox("owner", vi.fn());
    await mocks.handlers.get("bookings")?.({ eventType: "UPDATE", old: { status: "requested" }, new: { id: "accepted-request", status: "accepted" } });
    expect(mocks.notify).toHaveBeenCalledWith("New booking", "Office viewing");
    await mocks.handlers.get("bookings")?.({ eventType: "UPDATE", old: { status: "accepted" }, new: { id: "accepted-request", status: "accepted" } });
    expect(mocks.notify).toHaveBeenCalledTimes(1);
  });
  it("does not subscribe or call desktop controls in Despia or ordinary browsers", () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Despia");
    subscribeDesktopInbox("owner", vi.fn())();
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(mocks.setBadge).not.toHaveBeenCalled();
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Windows Desktop");
    delete window.kejasureDesktop;
    subscribeDesktopInbox("owner", vi.fn())();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("removes listeners and clears the badge on sign-out", async () => {
    dispose = subscribeDesktopInbox("owner", vi.fn());
    await vi.waitFor(() => expect(mocks.setBadge).toHaveBeenCalledWith(3));
    dispose(); dispose = undefined;
    mocks.rpc.mockClear();
    window.dispatchEvent(new Event("desktop-inbox-read"));
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(mocks.removeChannel).toHaveBeenCalledTimes(1);
    expect(mocks.setBadge).toHaveBeenLastCalledWith(0);
  });
});