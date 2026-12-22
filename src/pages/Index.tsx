import { useAuth } from "@/hooks/useAuth";
import { openSignIn } from "@/lib/guestGate";
import { isOnboarded } from "@/components/onboarding/OnboardingFlow";
import { translate, useLanguage } from "@/lib/language";
import { useState, useEffect, useRef, lazy, Suspense, type ReactNode } from "react";
import BottomNav from "@/components/BottomNav";
import DesktopShell from "@/components/desktop/DesktopShell";
import { useDesktopMode } from "@/lib/desktopMode";
import HomeFeed from "@/components/HomeFeed";
import ChatList, { fetchConversations } from "@/components/ChatList";
import { useParams } from "@/lib/router-compat";
import type { ChatContact } from "@/components/ChatList";
import NotificationToast from "@/components/NotificationToast";
import { PropertyCardSkeleton } from "@/components/Skeleton";

// Heavy screens load on demand, then get prefetched while the phone is idle.
const loaders = {
  chat: () => import("@/components/ChatScreen"),
  profile: () => import("@/components/ProfileScreen"),
  landlord: () => import("@/components/DashboardScreen"),
  stayhost: () => import("@/components/StayHostDashboard"),
  agency: () => import("@/components/AgencyDashboard"),
  service: () => import("@/components/ServiceProviderDashboard"),
  explore: () => import("@/components/ExploreScreen"),
  detail: () => import("@/components/ListingDetail"),
  workspace: () => import("@/components/desktop/ProviderWorkspace"),
};
const ChatScreen = lazy(loaders.chat);
const ProfileScreen = lazy(loaders.profile);
const DashboardScreen = lazy(loaders.landlord);
const StayHostDashboard = lazy(loaders.stayhost);
const AgencyDashboard = lazy(loaders.agency);
const ServiceProviderDashboard = lazy(loaders.service);
const ExploreScreen = lazy(loaders.explore);
const ListingDetail = lazy(loaders.detail);
const ProviderWorkspace = lazy(loaders.workspace);

const ScreenFallback = () => (
  <div className="px-4 pt-6 pb-32 space-y-4">
    <PropertyCardSkeleton />
    <PropertyCardSkeleton />
  </div>
);
import type { Property } from "@/data/mockData";
import { Heart } from "lucide-react";
import { cacheImages } from "@/lib/offlineSaved";
import EmptyIllustration from "@/components/EmptyIllustration";
import { useFavorites } from "@/hooks/useFavorites";
import { useNotifications } from "@/hooks/useNotifications";
import { useInAppNotifications } from "@/hooks/useInAppNotifications";
import { useUserRole } from "@/hooks/useUserRole";
import { properties } from "@/data/mockData";
import PropertyCard from "@/components/PropertyCard";
import SwipeablePropertyCard from "@/components/SwipeablePropertyCard";
import { useHardwareBack } from "@/hooks/useHardwareBack";
import { setAppBadgeCount } from "@/lib/despia";
import { desktopNative } from "@/lib/desktopNative";
import { subscribeDesktopInbox } from "@/lib/desktopInbox";
import { isWorkspaceTab, workspaceSection, workspaceTab } from "@/lib/workspaceNavigation";

const Index = () => {
  useLanguage();
  const [activeTab, setActiveTab] = useState("home");
  const isDesktop = useDesktopMode();
  const [showChat, setShowChat] = useState(false);
  const [chatContact, setChatContact] = useState<ChatContact | null>(null);
  const { favoriteIds, toggleFavorite, isFavorite } = useFavorites();
  const { unreadCount: storedUnread } = useNotifications();
  const { role, isTenant } = useUserRole();
  const [showKYCFromNotification, setShowKYCFromNotification] = useState(false);
  const [exploreSearchQuery, setExploreSearchQuery] = useState("");
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const {
    alerts,
    toast,
    unreadCount: liveUnread,
    soundEnabled,
    markAlertRead,
    markAllAlertsRead,
    dismissToast,
    toggleSound,
  } = useInAppNotifications();

  const favoriteProperties = properties.filter((p) => favoriteIds.includes(p.id));
  useEffect(() => {
    cacheImages(favoriteProperties.flatMap((p) => p.images));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [favoriteIds.join(",")]);

  // Listen for service chat open events
  useEffect(() => {
    const handler = (e: Event) => {
      const { name, avatar } = (e as CustomEvent).detail;
      setChatContact({
        id: `service-${name}`,
        name,
        role: "service",
        lastMessage: "",
        time: "Now",
        unread: 0,
        online: true,
        verified: false,
        avatar: avatar || "🔧",
      });
      setShowChat(true);
    };
    window.addEventListener("open-service-chat", handler);
    return () => window.removeEventListener("open-service-chat", handler);
  }, []);

  // Deep links (kejasure://listing/ID, https://…/listing/ID, ?open=chat&id=…)
  // and notification taps all land here and open the exact screen.
  const { id: routeListingId } = useParams();
  useEffect(() => {
    const open = (type?: string | null, id?: string | null) => {
      if (type === "listing") {
        const p = id ? properties.find((x) => x.id === id) : null;
        if (p) { setShowChat(false); setSelectedProperty(p); window.scrollTo(0, 0); }
        else setActiveTab("search");
      } else if (type === "chat") {
        setSelectedProperty(null);
        setActiveTab("chats");
        if (id) fetchConversations().then((list) => {
          const c = list.find((x) => x.id === id);
          if (c) { setChatContact(c); setShowChat(true); }
        });
      } else if (type === "booking") {
        setSelectedProperty(null);
        setShowChat(false);
        sessionStorage.setItem("kejasure_open_bookings", "1");
        setActiveTab("profile");
        setTimeout(() => window.dispatchEvent(new Event("open-my-bookings")), 50);
      }
    };
    const q = new URLSearchParams(window.location.search);
    if (routeListingId) open("listing", routeListingId);
    else if (q.get("open")) open(q.get("open"), q.get("id"));
    else if (q.get("listing")) open("listing", q.get("listing"));
    if (routeListingId || q.get("open") || q.get("listing")) window.history.replaceState(null, "", "/");
    const h = (e: Event) => { const d = (e as CustomEvent).detail || {}; open(d.type, d.id); };
    window.addEventListener("kejasure-open", h);
    return () => window.removeEventListener("kejasure-open", h);
  }, [routeListingId]);

  // Listen for saved search navigation
  useEffect(() => {
    const handler = (e: Event) => {
      const search = (e as CustomEvent).detail;
      const query = search.label || search.estate || search.county || "";
      setExploreSearchQuery(query);
      setActiveTab("search");
    };
    window.addEventListener("run-saved-search", handler);
    return () => window.removeEventListener("run-saved-search", handler);
  }, []);

  // Badge counts
  const [desktopUnread, setDesktopUnread] = useState(0);
  const chatBadge = desktopNative() ? desktopUnread : 2;
  const profileBadge = storedUnread + liveUnread;

  // Sync native/PWA app icon badge with total unread (chats + notifications).
  useEffect(() => {
    // Desktop's real inbox listener owns its badge; leave Despia totals intact.
    if (desktopNative()) return;
    setAppBadgeCount(chatBadge + profileBadge);
  }, [chatBadge, profileBadge]);

  // Prefetch heavy screens once the phone is idle so taps feel instant.
  useEffect(() => {
    const run = () => Object.values(loaders).forEach((l) => l().catch(() => {}));
    const w = window as Window & { requestIdleCallback?: ((cb: () => void) => number) | undefined };
    if (w.requestIdleCallback) w.requestIdleCallback(run);
    else setTimeout(run, 1500);
  }, []);

  // Scroll restoration: remember where you were on each tab.
  const scrollPos = useRef<Record<string, number>>({});
  const { user: authUser, loading: authLoading } = useAuth();
  const desktopStarted = useRef(false);
  useEffect(() => {
    if (!isDesktop && activeTab.startsWith("workspace-")) setActiveTab("dashboard");
  }, [isDesktop, activeTab]);
  useEffect(() => {
    if (isDesktop && authUser && !isTenant && !desktopStarted.current) {
      desktopStarted.current = true;
      setActiveTab("dashboard");
    }
  }, [isDesktop, authUser?.id, isTenant]);
  useEffect(() => {
    setDesktopUnread(0);
    if (!authUser) return;
    return subscribeDesktopInbox(authUser.id, setDesktopUnread);
  }, [authUser?.id]);
  const changeTab = (tab: string) => {
    scrollPos.current[activeTab] = window.scrollY;
    setActiveTab(tab);
  };
  const overlayOpen = !!selectedProperty || showChat;
  useEffect(() => {
    if (overlayOpen) return;
    const y = scrollPos.current[activeTab] ?? 0;
    requestAnimationFrame(() => window.scrollTo(0, y));
  }, [activeTab, overlayOpen]);
  const openProperty = (p: Property) => {
    if (!selectedProperty) scrollPos.current[activeTab] = window.scrollY;
    setSelectedProperty(p);
    window.scrollTo(0, 0);
  };
  const openChat = () => {
    scrollPos.current[activeTab] = window.scrollY;
    setShowChat(true);
  };

  // Hardware back — pop screens in reverse order of depth.
  useHardwareBack(!!selectedProperty, () => setSelectedProperty(null));
  useHardwareBack(showChat, () => setShowChat(false));
  useHardwareBack(!selectedProperty && !showChat && activeTab !== "home", () => changeTab("home"));

  const wrapDesktop = (content: ReactNode) =>
    isDesktop ? (
      <DesktopShell
        activeTab={activeTab}
        chatBadge={chatBadge}
        profileBadge={profileBadge}
        showDashboard={!isTenant}
        onTabChange={(tab) => { setSelectedProperty(null); setShowChat(false); changeTab(tab); }}
      >
        {content}
      </DesktopShell>
    ) : content;

  if (selectedProperty) {
    return wrapDesktop(
      <Suspense fallback={<ScreenFallback />}>
        <ListingDetail
          property={selectedProperty}
          onBack={() => setSelectedProperty(null)}
          liked={isFavorite(selectedProperty.id)}
          onToggleLike={() => toggleFavorite(selectedProperty.id)}
          onSelectProperty={openProperty}
        />
      </Suspense>
    );
  }

  if (showChat && chatContact) {
    return wrapDesktop(
      <Suspense fallback={<ScreenFallback />}>
        <ChatScreen
          onBack={() => setShowChat(false)}
          contactName={chatContact.name}
          contactRole={chatContact.role}
          contactOnline={chatContact.online}
          contactVerified={chatContact.verified}
          propertyContext={chatContact.property}
          conversationId={chatContact.id}
        />
      </Suspense>
    );
  }

  const renderDashboard = () => {
    if (isDesktop && !isTenant) return <ProviderWorkspace role={role} section={workspaceSection(activeTab)} onSectionChange={section => changeTab(workspaceTab(section))} />;
    const goHome = () => setActiveTab("home");
    const kycProps = {
      autoOpenKYC: showKYCFromNotification,
      onKYCOpened: () => setShowKYCFromNotification(false),
    };
    switch (role) {
      case "landlord":
        return <DashboardScreen onBack={goHome} {...kycProps} />;
      case "stayhost":
        return <StayHostDashboard onBack={goHome} {...kycProps} />;
      case "agency":
        return <AgencyDashboard onBack={goHome} {...kycProps} />;
      case "serviceprovider":
        return <ServiceProviderDashboard onBack={goHome} />;
      default:
        return null;
    }
  };

  return wrapDesktop(
    <div className={`${isDesktop ? "min-h-full" : "min-h-dvh"} w-full bg-background relative`}>
      {/* In-app notification toast */}
      {toast && (
        <NotificationToast
          alert={toast}
          onDismiss={dismissToast}
          onTap={() => {
            const action = toast.action;
            dismissToast();
            if (action?.startsWith("open-kyc-")) {
              setActiveTab("dashboard");
              setShowKYCFromNotification(true);
            } else if (action === "open-chats") {
              setActiveTab("chats");
            } else if (action === "open-dashboard") {
              setActiveTab("dashboard");
            } else if (action === "open-home") {
              setActiveTab("home");
            } else if (action === "open-favorites") {
              setActiveTab("favorites");
            } else {
              setActiveTab("profile");
            }
          }}
        />
      )}

      <div key={isDesktop && isWorkspaceTab(activeTab) ? "desktop-workspace" : activeTab} className="animate-fade-in">
      <Suspense fallback={<ScreenFallback />}>
        {activeTab === "home" && <HomeFeed />}

        {(activeTab === "dashboard" || (isDesktop && isWorkspaceTab(activeTab))) && renderDashboard()}

        {activeTab === "search" && <ExploreScreen initialSearch={exploreSearchQuery} key={exploreSearchQuery} />}

      {activeTab === "favorites" && (
        <div className="px-4 md:px-6 xl:px-8 pt-6 pb-32">
          <h1 className="text-xl font-bold mb-1">{translate("Saved Properties")}</h1>
          {favoriteProperties.length > 0 && (
            <p className="text-[11px] text-muted-foreground mb-4">
              {navigator.onLine ? translate("Saved on your phone — opens even without data.") : translate("You're offline. Showing your saved homes.")}
            </p>
          )}
          {favoriteProperties.length > 0 ? (
            <div className="listing-grid">
              {favoriteProperties.map((p) => (
                <SwipeablePropertyCard
                  key={p.id}
                  property={p}
                  onPress={() => openProperty(p)}
                  onRemove={toggleFavorite}
                  onToggleLike={toggleFavorite}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16">
              <EmptyIllustration variant="favorites" className="w-28 h-28 mb-3" />
              <p className="text-sm font-semibold text-foreground mb-1">Keja Safi, Keja Sure.</p>
              <p className="text-xs text-muted-foreground text-center px-8">
                {translate("Tap the heart on any listing to save it here for later.")} </p>
            </div>
          )}
        </div>
      )}

      {activeTab === "chats" && (
        <ChatList
          onOpenChat={(contact) => {
            setChatContact(contact);
            openChat();
          }}
        />
      )}

      {activeTab === "profile" && <ProfileScreen />}
      </Suspense>
      </div>

      {!isDesktop && <BottomNav
        activeTab={activeTab}
        chatBadge={chatBadge}
        profileBadge={profileBadge}
        showDashboard={!isTenant}
        onTabChange={(tab) => {
          if ((tab === "chats" || tab === "profile") && !authUser && !authLoading && !isOnboarded()) { openSignIn(); return; }
          changeTab(tab);
        }}
      />}
    </div>
  );
};

export default Index;
