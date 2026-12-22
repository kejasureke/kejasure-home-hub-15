import { useDesktopMode, DESKTOP_BUILD } from "@/lib/desktopMode";
import { translate, useLanguage } from "@/lib/language";
import { User, Settings, ShieldCheck, Crown, ChevronRight, LogOut, HelpCircle, Bell, BarChart3, Building2, Home, Wrench, Shield, Scale, Search, Star, MapPin, Zap, Briefcase, Palmtree, RefreshCw, Calendar, ShieldAlert, BellRing } from "lucide-react";
import ScamCheckScreen from "./ScamCheckScreen";
import ListingAlertsScreen from "./ListingAlertsScreen";
import MyBookingsScreen from "./MyBookingsScreen";
import { useBookings } from "@/hooks/useBookings";
import VerificationBadge from "./VerificationBadge";
import { useKYCStatus } from "@/hooks/useKYCStatus";
import { useState } from "react";
import DashboardScreen from "./DashboardScreen";
import AgencyDashboard from "./AgencyDashboard";
import StayHostDashboard from "./StayHostDashboard";
import ServiceProviderDashboard from "./ServiceProviderDashboard";
import ProviderWorkspace from "./desktop/ProviderWorkspace";
import { Button } from "./ui/button";
import AdminPanel from "./AdminPanel";
import DisputeFlow from "./DisputeFlow";
import NotificationsScreen from "./NotificationsScreen";
import KYCVerificationFlow from "./KYCVerificationFlow";
import SettingsScreen from "./SettingsScreen";
import HelpSupportScreen from "./HelpSupportScreen";
import SavedSearchesScreen from "./SavedSearchesScreen";
import ReviewRatingFlow from "./ReviewRatingFlow";
import SubscriptionPlans from "./SubscriptionPlans";
import NeighborhoodSafety from "./NeighborhoodSafety";
import BoostListingFlow from "./BoostListingFlow";
import TrustLadder from "./TrustLadder";
import ReVerifyBanner from "./ReVerifyBanner";
import { getRegistrationType, getTrustState } from "@/lib/trust";

import { useInAppNotifications } from "@/hooks/useInAppNotifications";
import { useNotifications } from "@/hooks/useNotifications";
import { useUserRole } from "@/hooks/useUserRole";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useMyProfile } from "@/hooks/useMyProfile";
import { useEffect } from "react";
import type { UserRole } from "@/components/onboarding/RoleSelection";

const roleConfig: { id: UserRole; icon: any; label: string; short: string }[] = [
  { id: "tenant", icon: Home, label: "Tenant", short: "🏠" },
  { id: "landlord", icon: Building2, label: "Landlord", short: "🏢" },
  { id: "agency", icon: Briefcase, label: "Agency", short: "💼" },
  { id: "stayhost", icon: Palmtree, label: "Host", short: "🌴" },
  { id: "serviceprovider", icon: Wrench, label: "Service", short: "🔧" },
];

const ProfileScreen = () => {
  useLanguage();
  const [showDashboard, setShowDashboard] = useState(false);
  const [showAgency, setShowAgency] = useState(false);
  const [showStayHost, setShowStayHost] = useState(false);
  const [showServiceProvider, setShowServiceProvider] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [showDispute, setShowDispute] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showKYC, setShowKYC] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showSavedSearches, setShowSavedSearches] = useState(false);
  const [showReviews, setShowReviews] = useState(false);
  const [showSubscription, setShowSubscription] = useState(false);
  const noPaidOffers = useDesktopMode();
  const [showNeighborhood, setShowNeighborhood] = useState(false);
  const [showBoost, setShowBoost] = useState(false);
  const [showScamCheck, setShowScamCheck] = useState(false);
  const [showAlerts, setShowAlerts] = useState(false);
  const [showMyBookings, setShowMyBookings] = useState(() => {
    if (sessionStorage.getItem("kejasure_open_bookings")) {
      sessionStorage.removeItem("kejasure_open_bookings");
      return true;
    }
    return false;
  });
  useEffect(() => {
    const h = () => { sessionStorage.removeItem("kejasure_open_bookings"); setShowNotifications(false); setShowMyBookings(true); };
    window.addEventListener("open-my-bookings", h);
    return () => window.removeEventListener("open-my-bookings", h);
  }, []);
  const { alerts, unreadCount: liveUnread, soundEnabled, markAlertRead, markAllAlertsRead, toggleSound, dismissAlert, restoreAlert } = useInAppNotifications();
  const { unreadCount: storedUnread } = useNotifications();
  const { role, setRole, isTenant } = useUserRole();
  const { counts: bookingCounts } = useBookings();
  const me = useMyProfile();
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [savingName, setSavingName] = useState(false);

  const hasName = !!me.name;
  const displayName = me.name;
  const displayPhone = me.phone;
  const initials = me.initials || "?";

  const { isVerified: kycLocal } = useKYCStatus(role);
  const isVerified = kycLocal || me.idVerified;

  const openNameEdit = () => { setNameDraft(me.name); setEditingName(true); };
  const submitName = async () => {
    setSavingName(true);
    const ok = await me.saveName(nameDraft);
    setSavingName(false);
    if (ok) setEditingName(false);
  };

  if (showMyBookings) return <MyBookingsScreen onBack={() => setShowMyBookings(false)} />;

  if (noPaidOffers && (showDashboard || showAgency || showStayHost || showServiceProvider)) return <>
    <div className="px-5 pt-safe"><Button variant="ghost" onClick={() => { setShowDashboard(false); setShowAgency(false); setShowStayHost(false); setShowServiceProvider(false); }}>{translate("Back")}</Button></div>
    <ProviderWorkspace role={role} />
  </>;

  if (showDashboard) return <DashboardScreen onBack={() => setShowDashboard(false)} />;
  if (showAgency) return <AgencyDashboard onBack={() => setShowAgency(false)} />;
  if (showStayHost) return <StayHostDashboard onBack={() => setShowStayHost(false)} />;
  if (showServiceProvider) return <ServiceProviderDashboard onBack={() => setShowServiceProvider(false)} />;
  if (showAdmin) return <AdminPanel onBack={() => setShowAdmin(false)} />;
  if (showDispute) return <DisputeFlow onClose={() => setShowDispute(false)} role={role} />;
  if (!DESKTOP_BUILD && showKYC) return <KYCVerificationFlow onClose={() => setShowKYC(false)} activeRole={role} />;
  if (showSettings) return <SettingsScreen onBack={() => setShowSettings(false)} />;
  if (showHelp) return <HelpSupportScreen onBack={() => setShowHelp(false)} />;
  if (showSavedSearches) return (
    <SavedSearchesScreen
      onBack={() => setShowSavedSearches(false)}
      onRunSearch={(search) => {
        setShowSavedSearches(false);
        window.dispatchEvent(new CustomEvent("run-saved-search", { detail: search }));
      }}
    />
  );
  if (showReviews) return <ReviewRatingFlow onClose={() => setShowReviews(false)} writeOnly={isTenant} />;
  if (showSubscription && !(DESKTOP_BUILD || noPaidOffers)) return <SubscriptionPlans onBack={() => setShowSubscription(false)} currentRole={role} />;
  if (showNeighborhood) return <NeighborhoodSafety onBack={() => setShowNeighborhood(false)} />;
  if (showScamCheck) return <ScamCheckScreen onBack={() => setShowScamCheck(false)} />;
  if (showAlerts) return <ListingAlertsScreen onBack={() => setShowAlerts(false)} />;
  if (showBoost && !(DESKTOP_BUILD || noPaidOffers)) return <BoostListingFlow onBack={() => setShowBoost(false)} role={role} />;
  if (showNotifications) return (
    <NotificationsScreen
      onBack={() => setShowNotifications(false)}
      liveAlerts={alerts}
      onMarkAlertRead={markAlertRead}
      onMarkAllAlertsRead={markAllAlertsRead}
      onDismissAlert={dismissAlert}
      onRestoreAlert={restoreAlert}
      soundEnabled={soundEnabled}
      onToggleSound={toggleSound}
    />
  );

  // Build dashboard menu item based on role
  const getDashboardItem = () => {
    if (noPaidOffers) return { icon: Briefcase, label: "Workspace", subtitle: "Manage your listings", action: () => setShowDashboard(true) };
    switch (role) {
      case "agency":
        return { icon: Building2, label: "Agency Dashboard", subtitle: "Manage agents & listings", action: () => setShowAgency(true) };
      case "stayhost":
        return { icon: Home, label: "Stay Host Dashboard", subtitle: "Manage your stays", action: () => setShowStayHost(true) };
      case "serviceprovider":
        return { icon: Wrench, label: "Service Dashboard", subtitle: "Manage your services", action: () => setShowServiceProvider(true) };
      default:
        return { icon: BarChart3, label: "Landlord Dashboard", subtitle: "Manage your listings", action: () => setShowDashboard(true) };
    }
  };

  const dashboardItem = getDashboardItem();

  const bookingsActiveCount = bookingCounts.pending + bookingCounts.accepted;
  const menuItems = [
    {
      icon: Calendar,
      label: "My Bookings",
      subtitle: bookingsActiveCount > 0
        ? `${bookingCounts.pending} pending · ${bookingCounts.accepted} accepted`
        : "Track viewings and stays",
      action: () => setShowMyBookings(true),
    },
    ...(!isTenant ? [{ icon: dashboardItem.icon, label: dashboardItem.label, subtitle: dashboardItem.subtitle, action: dashboardItem.action }] : []),
    { icon: ShieldAlert, label: "Scam Check", subtitle: "Check a number or listing before you pay", action: () => setShowScamCheck(true) },
    { icon: BellRing, label: "New Listing Alerts", subtitle: "Know the minute a match is listed", action: () => setShowAlerts(true) },
    ...(!isTenant && !(DESKTOP_BUILD || noPaidOffers) ? [{ icon: Crown, label: "Subscription Plans", subtitle: "Manage your plan", action: () => setShowSubscription(true) }] : []),
    ...(!isTenant && !(DESKTOP_BUILD || noPaidOffers) ? [{ icon: Zap, label: "Boost Listings", subtitle: "Get more visibility", action: () => setShowBoost(true) }] : []),
    ...(!isTenant && !(DESKTOP_BUILD || noPaidOffers) ? [{ icon: ShieldCheck, label: "Verification", subtitle: isVerified ? "✓ ID verified" : "Verify your identity", action: () => setShowKYC(true) }] : []),
    { icon: MapPin, label: "Neighborhood Safety", subtitle: "Area scores & insights", action: () => setShowNeighborhood(true) },
    { icon: Scale, label: "Disputes & Safety", subtitle: isTenant ? "Report a viewing problem or unsafe home" : "Report tenant problems & track disputes", action: () => setShowDispute(true) },
    { icon: Search, label: "Saved Searches", subtitle: "Manage alerts & filters", action: () => setShowSavedSearches(true) },
    { icon: Star, label: isTenant ? "Write a Review" : "Reviews & Ratings", subtitle: isTenant ? "Rate a home or provider you've visited" : "View & write reviews", action: () => setShowReviews(true) },
    { icon: Bell, label: "Notifications", subtitle: "Manage alerts", action: () => setShowNotifications(true) },
    { icon: Settings, label: "Settings", subtitle: "Account preferences", action: () => setShowSettings(true) },
    { icon: HelpCircle, label: "Help & Support", subtitle: "FAQs and contact", action: () => setShowHelp(true) },
  ];


  return (
    <div className="pb-32 px-4 md:px-6 xl:px-8 pt-safe">
      {/* Profile header */}
      <div className="flex items-center gap-4 mb-6">
        {(() => {
          // Tenants only need phone verification; providers verify as an individual (ID) or a business (registration docs), never both.
          const tiers = isTenant
            ? [{ key: "phone", label: "Phone", done: me.phoneVerified }]
            : [
                { key: "phone", label: "Phone", done: me.phoneVerified },
                getRegistrationType(role) === "business"
                  ? { key: "biz", label: "Business", done: getTrustState(role).business }
                  : { key: "id", label: "ID", done: isVerified },
              ];
          const completed = tiers.filter(t => t.done).length;
          const pct = completed / tiers.length;
          const dash = 2 * Math.PI * 30; // radius 30
          return (
            <button
              onClick={() => !isTenant && !isVerified && !(DESKTOP_BUILD || noPaidOffers) && setShowKYC(true)}
              className="relative w-16 h-16 shrink-0"
              aria-label={`Verification: ${completed} of ${tiers.length} complete`}
            >
              <svg className="absolute inset-0 -rotate-90" viewBox="0 0 64 64">
                <circle cx="32" cy="32" r="30" fill="none" stroke="hsl(var(--muted))" strokeWidth="2.5" />
                <circle
                  cx="32" cy="32" r="30" fill="none"
                  stroke="hsl(var(--primary))" strokeWidth="2.5" strokeLinecap="round"
                  strokeDasharray={`${dash * pct} ${dash}`}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-1.5 rounded-2xl gradient-trust flex items-center justify-center">
                 {hasName
                   ? <span className="text-xl font-bold text-primary-foreground">{initials}</span>
                   : <User className="w-6 h-6 text-primary-foreground" />}
              </div>
              {(isTenant ? me.phoneVerified : isVerified) && (
                <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-primary flex items-center justify-center border-2 border-background">
                  <ShieldCheck className="w-3.5 h-3.5 text-primary-foreground" />
                </div>
              )}
              {!isTenant && (
                <div className="absolute -top-1 -left-1 px-1.5 py-0.5 rounded-full bg-card text-[9px] font-bold text-primary shadow-xs border border-border">
                  {completed}/{tiers.length}
                </div>
              )}
            </button>
          );
        })()}
        <div className="flex-1 min-w-0">
          {editingName && !hasName ? (
            <div className="flex items-center gap-2">
              <input
                autoFocus
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && submitName()}
                placeholder={translate("First and last name")}
                maxLength={60}
                className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-secondary text-sm font-semibold outline-hidden focus:ring-2 focus:ring-primary/30"
              />
              <button
                onClick={submitName}
                disabled={savingName || !nameDraft.trim() || nameDraft.trim().split(/\s+/).length < 2}
                className="px-3 py-2 rounded-xl gradient-trust text-primary-foreground text-xs font-bold disabled:opacity-50"
              >
                {savingName ? "…" : translate("Save")}
              </button>
            </div>
          ) : hasName ? (
            <div className="flex items-center gap-1.5 max-w-full">
              <h2 className="text-lg font-bold truncate">{displayName}</h2>
              {!isTenant && <VerificationBadge isVerified={isVerified} role={role} variant="dark" />}
            </div>
          ) : (
            <div>
              <button onClick={openNameEdit} className="text-lg font-bold text-primary underline underline-offset-4">
                {translate("Add your name")} </button>
              <p className="text-[10px] text-muted-foreground mt-0.5">{translate("Use your real first and last name — it can't be changed later.")}</p>
            </div>
          )}
          {displayPhone && <p className="text-sm text-muted-foreground">{displayPhone}</p>}
          <div className="flex flex-wrap items-center gap-1.5 mt-1">
            {me.phoneVerified && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-semibold">
                <ShieldCheck className="w-3 h-3" /> {translate("Phone verified")} </span>
            )}
            {isTenant || DESKTOP_BUILD || noPaidOffers ? null : me.activePlan ? (
              <span className="tier-badge-premium inline-block capitalize">{me.activePlan} {translate("plan")}</span>
            ) : (
              <button
                onClick={() => setShowSubscription(true)}
                className="px-2 py-0.5 rounded-full bg-secondary text-muted-foreground text-[10px] font-semibold"
              >
                {translate("Free plan")} </button>
            )}
          </div>
        </div>
        <button
          onClick={() => setShowNotifications(true)}
          className="relative w-10 h-10 rounded-full bg-secondary flex items-center justify-center"
        >
          <Bell className="w-5 h-5 text-primary" />
          {(storedUnread + liveUnread) > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] rounded-full bg-accent text-accent-foreground text-[10px] font-bold flex items-center justify-center px-1 border-2 border-background">
              {storedUnread + liveUnread > 99 ? "99+" : storedUnread + liveUnread}
            </span>
          )}
        </button>
      </div>

      {/* Liveness re-check + trust ladder only matter for people who list or offer services */}
      {!isTenant && !(DESKTOP_BUILD || noPaidOffers) && (
        <>
          <ReVerifyBanner role={role} onVerify={() => setShowKYC(true)} />
          <div className="mb-4">
            <TrustLadder role={role} onVerify={() => setShowKYC(true)} />
          </div>
        </>
      )}

      {/* Role Mode Switcher (phone only) */}
      {!(DESKTOP_BUILD || noPaidOffers) && <div className="mb-4 p-4 rounded-2xl bg-card card-shadow">
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-xs font-semibold text-foreground">{translate("Active Mode")}</p>
            <p className="text-[10px] text-muted-foreground">{translate("Switch how you use KejaSure")}</p>
          </div>
          <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-primary/10">
            <RefreshCw className="w-3 h-3 text-primary" />
            <span className="text-[10px] font-semibold text-primary">
              {roleConfig.find(r => r.id === role)?.label}
            </span>
          </div>
        </div>
        <div className="flex gap-1.5">
          {roleConfig.map((r) => {
            const isActive = role === r.id;
            const roleVerified = localStorage.getItem(`kejasure_kyc_verified_${r.id}`) === "true";
            return (
              <button
                key={r.id}
                onClick={() => setRole(r.id)}
                className={`flex-1 flex flex-col items-center gap-1 py-2.5 rounded-xl transition-all duration-200 relative ${
                  isActive
                    ? "gradient-trust text-primary-foreground"
                    : "bg-secondary text-muted-foreground hover:bg-primary/5"
                }`}
              >
                {roleVerified && (
                  <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-primary flex items-center justify-center border-2 border-background">
                    <ShieldCheck className="w-2.5 h-2.5 text-primary-foreground" />
                  </div>
                )}
                <r.icon className={`w-4 h-4 ${isActive ? "text-primary-foreground" : ""}`} />
                <span className="text-[9px] font-semibold leading-tight">{translate(r.label)}</span>
              </button>
            );
          })}
        </div>
      </div>}

      {/* Menu */}
      <div className="space-y-2">
        {menuItems.map((item) => (
          <button
            key={translate(item.label)}
            onClick={item.action}
            className="w-full flex items-center gap-3 p-4 rounded-2xl bg-card card-shadow active:scale-[0.98] transition-transform"
          >
            <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center">
              <item.icon className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1 text-left">
              <p className="text-sm font-semibold">{translate(item.label)}</p>
              <p className="text-xs text-muted-foreground">{translate(item.subtitle)}</p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </button>
        ))}
      </div>

      {/* Social Media */}
      <div className="mt-4 p-4 rounded-2xl bg-card card-shadow">
        <p className="text-xs font-semibold text-muted-foreground mb-3">{translate("Follow us")}</p>
        <div className="flex items-center justify-center gap-4">
          {[
            { label: "TikTok", href: "https://tiktok.com/@kejasureapp", icon: (
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.75a8.18 8.18 0 0 0 4.76 1.52V6.84a4.84 4.84 0 0 1-1-.15z"/></svg>
            )},
            { label: "Instagram", href: "https://instagram.com/kejasure", icon: (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
            )},
            { label: "Facebook", href: "https://facebook.com/kejasure", icon: (
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
            )},
            { label: "X", href: "https://x.com/kejasure", icon: (
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
            )},
          ].map((social) => (
            <a
              key={social.label}
              href={social.href}
              target="_blank"
              rel="noopener noreferrer"
              className="w-11 h-11 rounded-xl bg-secondary flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
              aria-label={social.label}
            >
              {social.icon}
            </a>
          ))}
        </div>
      </div>

      <button
        onClick={() => {
          if (window.confirm("Sign out of KejaSure? You'll need to log in again to access your account.")) {
            try {
              localStorage.removeItem("kejasure_onboarded");
              localStorage.removeItem("kejasure_onboarding_progress");
            } catch {}
            window.location.reload();
          }
        }}
        className="w-full flex items-center gap-3 p-4 rounded-2xl mt-4 active:scale-[0.98] transition-transform text-destructive hover:bg-destructive/5"
      >
        <LogOut className="w-5 h-5" />
        <span className="text-sm font-semibold">{translate("Sign Out")}</span>
      </button>
    </div>
  );
};

export default ProfileScreen;
