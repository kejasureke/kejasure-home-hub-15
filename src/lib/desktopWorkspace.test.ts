import { describe, expect, it } from "vitest";
import { csvCell, workspaceAccess } from "./desktopWorkspace";

const now = Date.parse("2026-11-29T12:00:00Z");
const plans = [
  { id: "free", role: "agency", tier: "Free", price_kes: 0, sort_order: 0 },
  { id: "growth", role: "agency", tier: "Growth", price_kes: 1950, sort_order: 1 },
  { id: "enterprise", role: "agency", tier: "Enterprise", price_kes: 4950, sort_order: 2 },
  { id: "other", role: "landlord", tier: "Premium", price_kes: 1450, sort_order: 2 },
];
const active = (plan_id: string) => ({ plan_id, status: "active", starts_at: "2026-11-01T00:00:00Z", ends_at: "2026-12-01T00:00:00Z" });
describe("Desktop workspace plan display", () => {
  it("keeps basic desktop access free without a subscription", () => expect(workspaceAccess("agency", plans, [], now)).toBe("free"));
  it("uses Agency Growth for paid workspace tools", () => expect(workspaceAccess("agency", plans, [active("growth")], now)).toBe("paid"));
  it("uses Agency Enterprise for advanced workspace tools", () => expect(workspaceAccess("agency", plans, [active("enterprise")], now)).toBe("advanced"));
  it("does not use a different provider role's subscription", () => expect(workspaceAccess("agency", plans, [active("other")], now)).toBe("free"));
  it("locks paid display when the phone subscription expires", () => expect(workspaceAccess("agency", plans, [{ ...active("enterprise"), ends_at: "2026-11-29T12:00:00Z" }], now)).toBe("free"));
  it("does not treat pending purchases as active", () => expect(workspaceAccess("agency", plans, [{ ...active("enterprise"), status: "pending" }], now)).toBe("free"));
  it("does not unlock a future subscription", () => expect(workspaceAccess("agency", plans, [{ ...active("enterprise"), starts_at: "2026-12-01T00:00:00Z" }], now)).toBe("free"));
});
describe("Desktop report cells", () => {
  it("escapes spreadsheet formulas in user-authored listing titles", () => expect(csvCell("=HYPERLINK(\"bad\")")).toBe('"\'=HYPERLINK(""bad"")"'));
  it("retains actual numeric activity counts", () => expect(csvCell(42)).toBe('"42"'));
});