import despia from "despia-native";
import { supabase } from "@/integrations/supabase/client";
import { isDespia } from "./despia";
import { isDesktopWindow } from "./desktopMode";

// Store product codes must match App Store Connect / Google Play Console and the
// public.store_products table. The server decides what each code grants.
const ROLE_KEY: Record<string, string> = { stayhost: "host", serviceprovider: "service_provider" };
export const storeRole = (role: string) => ROLE_KEY[role] ?? role;

export function subscriptionProductId(role: string, tier: string) {
  return `ks_${storeRole(role)}_${tier.trim().toLowerCase()}_monthly`;
}
export function boostProductId(role: string, kind: "silver" | "gold" | "hotdeal") {
  return `ks_boost_${storeRole(role)}_${kind}`;
}

/** Google Play subscriptions are addressed as "subscriptionId:basePlanId". */
export function platformProductId(productId: string, kind: "subscription" | "boost", ua = navigator.userAgent.toLowerCase()) {
  return kind === "subscription" && ua.includes("android") ? `${productId}:monthly` : productId;
}

export const STORE_ONLY_NOTICE = "Plans and boosts can only be purchased in the KejaSure phone app through the App Store or Google Play.";
export const canBuyInStore = () => isDespia() && !isDesktopWindow();

declare global {
  interface Window { onRevenueCatPurchase?: () => void }
}

/** Opens the native Apple/Google purchase sheet. Resolves when the store reports success. */
export function launchStorePurchase(userId: string, productId: string, kind: "subscription" | "boost"): Promise<void> {
  if (!canBuyInStore()) return Promise.reject(new Error(STORE_ONLY_NOTICE));
  return new Promise((resolve) => {
    window.onRevenueCatPurchase = () => { window.onRevenueCatPurchase = undefined; resolve(); };
    despia(`revenuecat://purchase?external_id=${encodeURIComponent(userId)}&product=${encodeURIComponent(platformProductId(productId, kind))}`);
  });
}

export function openRestorePurchases() {
  if (isDespia()) despia("revenuecat://center");
}

/** Waits for the server (store webhook) to confirm. Never grants access on the client. */
export async function waitForServerConfirmation(check: () => Promise<boolean>, tries = 20, delayMs = 3000) {
  for (let i = 0; i < tries; i++) {
    if (await check()) return true;
    await new Promise((r) => setTimeout(r, delayMs));
  }
  return false;
}

export async function hasActiveStorePlan(userId: string, since: Date) {
  const { data } = await supabase.from("subscriptions").select("id")
    .eq("user_id", userId).eq("status", "active").not("store", "is", null)
    .gte("updated_at", since.toISOString()).limit(1);
  return !!data?.length;
}

export async function hasActiveBoost(listingId: string, since: Date) {
  const { data } = await supabase.from("boost_purchases").select("id")
    .eq("listing_id", listingId).not("store", "is", null).gte("created_at", since.toISOString()).limit(1);
  return !!data?.length;
}
