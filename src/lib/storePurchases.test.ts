import { describe, it, expect } from "vitest";
import { subscriptionProductId, boostProductId, platformProductId } from "./storePurchases";

describe("store product codes", () => {
  it("matches server catalog codes by role and tier", () => {
    expect(subscriptionProductId("agency", "Growth")).toBe("ks_agency_growth_monthly");
    expect(subscriptionProductId("stayhost", "Pro")).toBe("ks_host_pro_monthly");
    expect(boostProductId("serviceprovider", "hotdeal")).toBe("ks_boost_service_provider_hotdeal");
  });
  it("uses the base plan form for Android subscriptions only", () => {
    expect(platformProductId("ks_landlord_pro_monthly", "subscription", "despia android")).toBe("ks_landlord_pro_monthly:monthly");
    expect(platformProductId("ks_landlord_pro_monthly", "subscription", "despia iphone")).toBe("ks_landlord_pro_monthly");
    expect(platformProductId("ks_boost_landlord_gold", "boost", "despia android")).toBe("ks_boost_landlord_gold");
  });
});
