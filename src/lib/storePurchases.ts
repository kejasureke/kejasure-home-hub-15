import despia from "despia-native";
import { supabase } from "@/integrations/supabase/client";
import { isDespia } from "./despia";
import { isDesktopWindow } from "./desktopMode";

// Store product codes must match App Store Connect / Google Play Console and the
// public.store_products table. The server decides what each code grants.
const ROLE_KEY: Record<string, string> = { stayhost: "host", serviceprovider: "service_provider" };
export const storeRole = (role: string) => ROLE_KEY[role] ?? role;
export const isProviderRole = (role: string) => ["landlord", "agency", "stayhost", "serviceprovider"].includes(role);

export function subscriptionProductId(role: string, tier: string) {
  if (!isProviderRole(role)) throw new Error("Subscriptions are only available to providers.");
  return `ks_${storeRole(role)}_${tier.trim().toLowerCase()}_monthly`;
}
export function boostProductId(role: string, kind: "silver" | "gold" | "hotdeal") {
  if (!isProviderRole(role)) throw new Error("Boosts are only available to providers.");
  return `ks_boost_${storeRole(role)}_${kind}`;
}

/** Google Play subscriptions are addressed as "subscriptionId:basePlanId". */
export function platformProductId(productId: string, kind: "subscription" | "boost", ua = navigator.userAgent.toLowerCase()) {
  return kind === "subscription" && ua.includes("android") ? `${productId}:monthly` : productId;
}

export const STORE_ONLY_NOTICE = "Plans and boosts can only be purchased in the KejaSure phone app through the App Store or Google Play.";
export const canBuyInStore = () => isDespia() && !isDesktopWindow();

declare global {
  interface Window { onRevenueCatPurchase?: (() => void) | undefined }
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

export async function hasActiveStorePlan(userId: string, since: Date, productId?: string) {
  let query = supabase.from("subscriptions").select("id")
    .eq("user_id", userId).eq("status", "active").not("store", "is", null)
    .lte("starts_at", new Date().toISOString()).gt("ends_at", new Date().toISOString())
    .gte("updated_at", since.toISOString());
  if (productId) {
    const { data: product, error } = await supabase.from("store_products").select("plan_id").eq("product_id", productId).eq("active", true).maybeSingle();
    if (error || !product?.plan_id) return false;
    query = query.eq("plan_id", product.plan_id);
  }
  const { data, error } = await query.limit(1);
  if (error) return false;
  return !!data?.length;
}

export async function hasActiveBoost(listingId: string, since: Date, boostName?: string) {
  let query = supabase.from("boost_purchases").select("id")
    .eq("listing_id", listingId).not("store", "is", null).gt("expires_at", new Date().toISOString()).gte("created_at", since.toISOString());
  if (boostName) query = query.eq("package", boostName);
  const { data, error } = await query.limit(1);
  if (error) return false;
  return !!data?.length;
}
