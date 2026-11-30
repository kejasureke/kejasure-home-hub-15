import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AgencyDashboard from "./AgencyDashboard";
import StayHostDashboard from "./StayHostDashboard";
import ServiceProviderDashboard from "./ServiceProviderDashboard";
import DashboardScreen from "./DashboardScreen";

const mocks = vi.hoisted(() => ({ purchase: vi.fn().mockResolvedValue(undefined) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: "provider-account" } } }) } } }));
vi.mock("@/lib/storePurchases", async (original) => ({
  ...await original<typeof import("@/lib/storePurchases")>(),
  canBuyInStore: () => true,
  launchStorePurchase: mocks.purchase,
  waitForServerConfirmation: vi.fn().mockResolvedValue(true),
}));
vi.mock("@/hooks/useMyProfile", () => ({ useMyProfile: () => ({ name: "Provider", initials: "P" }) }));
vi.mock("@/hooks/useKYCStatus", () => ({ useKYCStatus: () => ({ isVerified: false, markVerified: vi.fn() }) }));
vi.mock("./KYCPromptBanner", () => ({ default: () => null }));
vi.mock("./KYCSnoozeBanner", () => ({ default: () => null }));
vi.mock("./listing/LocalHomeManager", () => ({ default: () => null }));
vi.mock("./provider/IncomingRequests", () => ({ default: () => null }));
vi.mock("./provider/MyLiveListings", () => ({ default: () => null }));

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  Object.defineProperty(window, "innerWidth", { configurable: true, value: 393 });
});
afterEach(cleanup);

describe("provider upgrade shortcuts use the shared store purchase flow", () => {
  it.each([
    ["agency", AgencyDashboard, "ks_agency_growth_monthly"],
    ["stayhost", StayHostDashboard, "ks_host_pro_monthly"],
    ["serviceprovider", ServiceProviderDashboard, "ks_service_provider_pro_monthly"],
    ["landlord", DashboardScreen, "ks_landlord_pro_monthly"],
  ] as const)("buys the correct role-specific product from the %s dashboard", async (role, Dashboard, product) => {
    render(<Dashboard onBack={vi.fn()} />);
    if (role !== "landlord") fireEvent.click(screen.getByRole("button", { name: "Billing" }));
    const upgrade = screen.getAllByRole("button").find((button) => /renew now|renew subscription|premium subscription/i.test(button.textContent ?? ""));
    if (!upgrade) throw new Error("Dashboard has no upgrade entry point");
    fireEvent.click(upgrade);
    fireEvent.click(await screen.findByRole("button", { name: /^Subscribe —/ }));
    await waitFor(() => expect(mocks.purchase).toHaveBeenCalledWith("provider-account", product, "subscription"));
  });
});