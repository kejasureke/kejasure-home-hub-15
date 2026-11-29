import { afterEach, describe, expect, it, vi } from "vitest";
const { rpc } = vi.hoisted(() => ({ rpc: vi.fn().mockResolvedValue({ data: "ok", error: null }) }));
vi.mock("./client", () => ({ supabase: { rpc } }));
import { createSubscription, recordPayment } from "./actions";

afterEach(() => { delete window.kejasureDesktop; vi.restoreAllMocks(); rpc.mockClear(); });
const subscription = { plan_name: "Growth", role: "agency", price: 1950, duration: "month" };
const payment = { amount: 1950, method: "M-Pesa" };
function device(width: number, ua = "Mozilla") {
  vi.spyOn(window, "innerWidth", "get").mockReturnValue(width);
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(ua);
}
describe("Desktop payment isolation", () => {
  it("never calls create_subscription at 769px outside Despia", async () => {
    device(769);
    expect((await createSubscription(subscription)).error).toBeInstanceOf(Error);
    expect(rpc).not.toHaveBeenCalled();
  });
  it("never calls create_payment in a wide desktop window", async () => {
    device(1920);
    expect((await recordPayment(payment)).error).toBeInstanceOf(Error);
    expect(rpc).not.toHaveBeenCalled();
  });
  it("blocks both purchases in a narrow native desktop window", async () => {
    device(600);
    window.kejasureDesktop = { notify: vi.fn(), setBadge: vi.fn(), pickFiles: vi.fn(), saveFile: vi.fn(), authenticate: vi.fn() };
    await createSubscription(subscription); await recordPayment(payment);
    expect(rpc).not.toHaveBeenCalled();
  });
  it("preserves phone subscription and payment calls at 768px", async () => {
    device(768);
    await createSubscription(subscription); await recordPayment(payment);
    expect(rpc).toHaveBeenNthCalledWith(1, "create_subscription", subscription);
    expect(rpc).toHaveBeenNthCalledWith(2, "create_payment", payment);
  });
  it("does not apply desktop restrictions to Despia at 1920px", async () => {
    device(1920, "Mozilla Despia/1.0");
    await createSubscription(subscription); await recordPayment(payment);
    expect(rpc).toHaveBeenNthCalledWith(1, "create_subscription", subscription);
    expect(rpc).toHaveBeenNthCalledWith(2, "create_payment", payment);
  });
});