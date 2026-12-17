import { afterEach, describe, it, expect, vi } from "vitest";
const { native } = vi.hoisted(() => ({ native: vi.fn() }));
vi.mock("despia-native", () => ({ default: native }));
import { subscriptionProductId, boostProductId, platformProductId, launchStorePurchase, canBuyInStore } from "./storePurchases";

afterEach(() => {
  vi.restoreAllMocks();
  native.mockClear();
  delete window.onRevenueCatPurchase;
  delete window.kejasureDesktop;
});

describe("store-only purchase routing", () => {
  it.each([393, 768, 769, 1920])("never launches checkout in a browser at %ipx", async (width) => {
    vi.spyOn(window, "innerWidth", "get").mockReturnValue(width);
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0");
    expect(canBuyInStore()).toBe(false);
    await expect(launchStorePurchase("user", "ks_agency_growth_monthly", "subscription")).rejects.toThrow("App Store or Google Play");
    expect(native).not.toHaveBeenCalled();
    expect(window.onRevenueCatPurchase).toBeUndefined();
  });
  it("launches Apple/Google store checkout only in Despia, including wide Despia windows", async () => {
    vi.spyOn(window, "innerWidth", "get").mockReturnValue(1920);
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("despia android");
    expect(canBuyInStore()).toBe(true);
    const purchase = launchStorePurchase("user", "ks_agency_growth_monthly", "subscription");
    expect(native).toHaveBeenCalledWith("revenuecat://purchase?external_id=user&product=ks_agency_growth_monthly%3Amonthly");
    window.onRevenueCatPurchase?.();
    await purchase;
  });
  it("never launches checkout from a narrow native desktop window", async () => {
    vi.spyOn(window, "innerWidth", "get").mockReturnValue(600);
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0");
    window.kejasureDesktop = { isDesktop: true, savePortfolio: vi.fn(), loadPortfolio: vi.fn(), notify: vi.fn(), setBadge: vi.fn(), pickFiles: vi.fn(), saveFile: vi.fn(), authenticate: vi.fn() };
    await expect(launchStorePurchase("user", "ks_boost_agency_gold", "boost")).rejects.toThrow();
    expect(native).not.toHaveBeenCalled();
  });
});

describe("store product codes", () => {
  it("matches server catalog codes by role and tier", () => {
    expect(subscriptionProductId("agency", "Growth")).toBe("ks_agency_growth_monthly");
    expect(subscriptionProductId("stayhost", "Pro")).toBe("ks_host_pro_monthly");
    expect(boostProductId("serviceprovider", "hotdeal")).toBe("ks_boost_service_provider_hotdeal");
  });
  it("never creates tenant subscription or boost products", () => {
    expect(() => subscriptionProductId("tenant", "anything")).toThrow("only available to providers");
    expect(() => boostProductId("tenant", "gold")).toThrow("only available to providers");
  });
  it("uses the base plan form for Android subscriptions only", () => {
    expect(platformProductId("ks_landlord_pro_monthly", "subscription", "despia android")).toBe("ks_landlord_pro_monthly:monthly");
    expect(platformProductId("ks_landlord_pro_monthly", "subscription", "despia iphone")).toBe("ks_landlord_pro_monthly");
    expect(platformProductId("ks_boost_landlord_gold", "boost", "despia android")).toBe("ks_boost_landlord_gold");
  });
});
