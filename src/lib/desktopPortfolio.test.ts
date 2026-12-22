import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import { PORTFOLIO_MAX_BYTES, serializePortfolio, savePortfolioCopy, loadPortfolioCopy, isPortfolioConnectionFailure } from "./desktopPortfolio";
import type { WorkspaceSnapshot } from "./desktopWorkspaceApi";

const fixture = () => ({ access: "advanced", access_token: "secret-access", listings: [
  { id: "own", owner_id: "account-a", title: "Own home", price_kes: 55000, view_count: 4, status: "active", created_at: "2026-11-30T08:00:00Z", password: "secret-password", rules: { payment_details: "secret-bank" }, boost_kind: "gold" },
  { id: "foreign", owner_id: "account-b", title: "Other home", price_kes: 30000 },
], requests: [
  { id: "request", listing_id: "own", listing_title: "Own home", guest_name: "Mary", status: "requested", refresh_token: "secret-refresh", payment_details: "secret-payment" },
  { id: "foreign-request", listing_id: "foreign" },
] }) as unknown as WorkspaceSnapshot;
const photo = { listingId: "own", dataUrl: "data:image/png;base64,AAH/" };
const bridge = { isDesktop: true, notify: vi.fn(), setBadge: vi.fn(), authenticate: vi.fn(), pickFiles: vi.fn(), saveFile: vi.fn(), savePortfolio: vi.fn().mockResolvedValue(undefined), loadPortfolio: vi.fn() };
beforeEach(() => { vi.clearAllMocks(); vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Windows"); window.kejasureDesktop = bridge; });
afterEach(() => { delete window.kejasureDesktop; vi.restoreAllMocks(); });

describe("Installed desktop portfolio", () => {
  it("saves only this account's listings and enquiries", () => {
    const saved = JSON.parse(serializePortfolio("account-a", "agency", fixture(), [photo]));
    expect(saved.listings.map((l: { id: string }) => l.id)).toEqual(["own"]);
    expect(saved.enquiries.map((r: { id: string }) => r.id)).toEqual(["request"]);
    expect(saved.photos).toEqual([photo]);
    expect(saved.listings[0].price_kes).toBe(55000);
  });
  it("never serializes access/refresh tokens, passwords, payment details or entitlements", () => {
    const json = serializePortfolio("account-a", "agency", fixture(), [{ listingId: "own", dataUrl: "https://example.test/?token=secret" }]);
    for (const secret of ["secret-access", "secret-refresh", "secret-password", "secret-payment", "secret-bank", "access_token", "refresh_token", "boost_kind", "advanced"]) expect(json).not.toContain(secret);
    expect(JSON.parse(json).photos).toEqual([]);
  });
  it("keeps UTF-8 JSON strictly below 12 MB without downsampling photos", () => {
    expect(PORTFOLIO_MAX_BYTES).toBe(12000000);
    const huge = { listingId: "own", dataUrl: `data:image/png;base64,${"A".repeat(PORTFOLIO_MAX_BYTES)}` };
    const json = serializePortfolio("account-a", "agency", fixture(), [photo, huge]);
    expect(new TextEncoder().encode(json).length).toBeLessThan(12000000);
    expect(JSON.parse(json).photos).toEqual([photo]);
  });
  it("fails without overwriting an existing copy if listing text alone exceeds the limit", async () => {
    const snapshot = fixture(); if (!snapshot.listings[0]) throw new Error("Expected fixture listing"); snapshot.listings[0].description = "🏠".repeat(3000000);
    await expect(savePortfolioCopy("account-a", "agency", snapshot, [])).rejects.toThrow("portfolio_too_large");
    expect(bridge.savePortfolio).not.toHaveBeenCalled();
  });
  it("round-trips through native methods with the account id and savedAt", async () => {
    const savedAt = await savePortfolioCopy("account-a", "agency", fixture(), [photo]);
    const call = bridge.savePortfolio.mock.calls[0];
    if (!call) throw new Error("Expected portfolio save");
    const [id, json] = call;
    expect(id).toBe("account-a");
    bridge.loadPortfolio.mockResolvedValue(json);
    const saved = await loadPortfolioCopy("account-a", "agency");
    expect(bridge.loadPortfolio).toHaveBeenCalledWith("account-a");
    expect(saved?.savedAt).toBe(savedAt);
    expect(saved?.photos).toEqual([photo]);
  });
  it("rejects another account or role, malformed cache and empty cache", async () => {
    bridge.loadPortfolio.mockResolvedValue(serializePortfolio("account-a", "agency", fixture(), []));
    expect(await loadPortfolioCopy("account-b", "agency")).toBeNull();
    expect(await loadPortfolioCopy("account-a", "landlord")).toBeNull();
    bridge.loadPortfolio.mockResolvedValue("not json"); expect(await loadPortfolioCopy("account-a", "agency")).toBeNull();
    bridge.loadPortfolio.mockResolvedValue(null); expect(await loadPortfolioCopy("account-a", "agency")).toBeNull();
  });
  it("does not save or load in Despia, phone browsers or without isDesktop=true", async () => {
    for (const ua of ["Despia Windows", "iPhone Mobile", "Windows"]) {
      vi.spyOn(navigator, "userAgent", "get").mockReturnValue(ua);
      window.kejasureDesktop = { ...bridge, isDesktop: ua !== "Windows" };
      expect(await savePortfolioCopy("account-a", "agency", fixture(), [])).toBeNull();
      expect(await loadPortfolioCopy("account-a", "agency")).toBeNull();
    }
    expect(bridge.savePortfolio).not.toHaveBeenCalled(); expect(bridge.loadPortfolio).not.toHaveBeenCalled();
  });
  it("does not treat an entitlement denial as a connection failure", () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
    expect(isPortfolioConnectionFailure({ code: "42501", message: "WORKSPACE_PLAN_REQUIRED" })).toBe(false);
    expect(isPortfolioConnectionFailure({ message: "Failed to fetch" })).toBe(true);
  });
});