import { useState, useCallback, useEffect, useLayoutEffect } from "react";
import type { ReactNode } from "react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import SplashScreen from "@/components/SplashScreen";
import { useDesktopMode } from "@/lib/desktopMode";
import OfflineBanner from "@/components/OfflineBanner";
import NativeGestures from "@/components/NativeGestures";


import OnboardingFlow, { isOnboarded } from "@/components/onboarding/OnboardingFlow";

import DesktopLinkScreen from "@/components/desktop/DesktopLinkScreen";
import { loadLink, deviceLink, unlinkThisComputer } from "@/lib/deviceLink";

import { SIGN_IN_EVENT } from "@/lib/guestGate";


const AppShell = ({ children }: { children: ReactNode }) => {
  const [showSplash, setShowSplash] = useState(true);
  const [onboarded, setOnboarded] = useState(() => isOnboarded());
  const handleSplashComplete = useCallback(() => setShowSplash(false), []);
  const isDesktop = useDesktopMode();
  useLayoutEffect(() => {
    document.documentElement.dataset["desktop"] = String(isDesktop);
    return () => { delete document.documentElement.dataset["desktop"]; };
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

  return (
    <>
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
          children
        )}
      </TooltipProvider>
    </>
  );
};

export default AppShell;
