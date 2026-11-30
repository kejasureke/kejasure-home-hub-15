import { afterEach, describe, expect, it, vi } from "vitest";
const { calls, responses } = vi.hoisted(() => ({ calls: [] as unknown[][], responses: [] as any[] }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  from: (table: string) => {
    calls.push(["from", table]);
    const chain: any = {};
    for (const method of ["select", "eq", "not", "lte", "gt", "gte", "limit", "maybeSingle"]) chain[method] = (...args: unknown[]) => { calls.push([method, ...args]); return chain; };
    chain.then = (resolve: (value: unknown) => void) => resolve(responses.shift() ?? { data: [], error: null });
    return chain;
  },
} }));
import { hasActiveStorePlan, hasActiveBoost } from "./storePurchases";
afterEach(() => { calls.length = 0; responses.length = 0; });
describe("selected store purchase confirmation", () => {
  it("matches the selected plan and requires an unexpired store subscription", async () => {
    responses.push({ data: { plan_id: "growth-plan" }, error: null }, { data: [{ id: "subscription" }], error: null });
    expect(await hasActiveStorePlan("user", new Date(), "ks_agency_growth_monthly")).toBe(true);
    expect(calls).toContainEqual(["eq", "plan_id", "growth-plan"]);
    expect(calls.some(call => call[0] === "gt" && call[1] === "ends_at")).toBe(true);
  });
  it("does not confirm an unknown product or failed query", async () => {
    responses.push({ data: null, error: null });
    expect(await hasActiveStorePlan("user", new Date(), "unknown")).toBe(false);
  });
  it("matches the selected boost and requires remaining access", async () => {
    responses.push({ data: [{ id: "boost" }], error: null });
    expect(await hasActiveBoost("listing", new Date(), "Gold Featured Slot")).toBe(true);
    expect(calls).toContainEqual(["eq", "package", "Gold Featured Slot"]);
    expect(calls.some(call => call[0] === "gt" && call[1] === "expires_at")).toBe(true);
  });
});