import { useState, useCallback, useEffect, useLayoutEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import SplashScreen from "@/components/SplashScreen";
import { useDesktopMode } from "@/lib/desktopMode";
import OfflineBanner from "@/components/OfflineBanner";
import NativeGestures from "@/components/NativeGestures";
import LegalPage from "@/pages/LegalPage";
import type { LegalDocument } from "@/components/LegalContent";
import OnboardingFlow, { isOnboarded } from "@/components/onboarding/OnboardingFlow";
import Index from "./pages/Index.tsx";
import DesktopLinkScreen from "@/components/desktop/DesktopLinkScreen";
import { loadLink, deviceLink, unlinkThisComputer } from "@/lib/deviceLink";
import NotFound from "./pages/NotFound.tsx";
import { SIGN_IN_EVENT } from "@/lib/guestGate";

const queryClient = new QueryClient();

const App = () => {
  const [showSplash, setShowSplash] = useState(true);
  const [onboarded, setOnboarded] = useState(() => isOnboarded());
  const handleSplashComplete = useCallback(() => setShowSplash(false), []);
  const isDesktop = useDesktopMode();
  useLayoutEffect(() => {
    document.documentElement.dataset.desktop = String(isDesktop);
    return () => { delete document.documentElement.dataset.desktop; };
  }, [isDesktop]);
  const [showSignIn, setShowSignIn] = useState(false);
  useEffect(() => {
    const open = () => setShowSignIn(true);
    window.addEventListener(SIGN_IN_EVENT, open);
    return () => window.removeEventListener(SIGN_IN_EVENT, open);
  }, []);

  // Do not resurrect a phone sign-in overlay after a desktop resize round trip.
  useEffect(() => {
    if (isDesktop) setShowSignIn(false);
  }, [isDesktop]);

  // A linked computer signs itself out once the phone unlinks it.
  useEffect(() => {
    if (!isDesktop || !onboarded) return;
    const check = async () => {
      const l = loadLink();
      if (!l) { void unlinkThisComputer(); return; }
      const { data } = await deviceLink<{ active: boolean }>({ action: "check", id: l.id, poll: l.poll });
      if (data && !data.active) void unlinkThisComputer();
    };
    void check();
    const t = setInterval(check, 5000);
    const onFocus = () => { void check(); };
    window.addEventListener("focus", onFocus);
    return () => { clearInterval(t); window.removeEventListener("focus", onFocus); };
  }, [isDesktop, onboarded]);

  // Policies must be accessible without signup, splash or a phone-sized browser.
  const publicDocuments: Record<string, LegalDocument> = {
    "/privacy": "privacy", "/terms": "terms", "/delete-account": "delete-account",
  };
  const publicDocument = publicDocuments[window.location.pathname.replace(/\/$/, "")];
  if (publicDocument) return <LegalPage document={publicDocument} />;

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <OfflineBanner />
        <NativeGestures />
        {showSplash && <SplashScreen onComplete={handleSplashComplete} />}
        {!showSplash && !onboarded && isDesktop && (
          <DesktopLinkScreen onLinked={() => setOnboarded(true)} />
        )}
        {!showSplash && !isDesktop && showSignIn && (
          <div className="fixed inset-0 z-[90] bg-background overflow-y-auto">
            <OnboardingFlow
              onComplete={() => { setOnboarded(true); setShowSignIn(false); }}
              onCancel={() => setShowSignIn(false)}
            />
          </div>
        )}
        {(onboarded || !isDesktop) && (
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/listing/:id" element={<Index />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        )}
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
