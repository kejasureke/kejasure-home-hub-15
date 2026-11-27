import { useState, useCallback } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import SplashScreen from "@/components/SplashScreen";
import DesktopFrame from "@/components/desktop/DesktopFrame";
import { useDesktopMode } from "@/lib/desktopMode";
import OfflineBanner from "@/components/OfflineBanner";
import NativeGestures from "@/components/NativeGestures";
import LegalPage from "@/pages/LegalPage";
import type { LegalDocument } from "@/components/LegalContent";
import OnboardingFlow, { isOnboarded } from "@/components/onboarding/OnboardingFlow";
import Index from "./pages/Index.tsx";
import NotFound from "./pages/NotFound.tsx";

const queryClient = new QueryClient();

const App = () => {
  const [showSplash, setShowSplash] = useState(true);
  const [onboarded, setOnboarded] = useState(() => isOnboarded());
  const handleSplashComplete = useCallback(() => setShowSplash(false), []);
  const isDesktop = useDesktopMode();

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
        {!showSplash && !onboarded && (isDesktop ? (
          <div className="flex justify-center bg-muted/30">
            <DesktopFrame className="w-full max-w-xl bg-background border-x border-border">
              <OnboardingFlow onComplete={() => setOnboarded(true)} />
            </DesktopFrame>
          </div>
        ) : (
          <OnboardingFlow onComplete={() => setOnboarded(true)} />
        ))}
        {onboarded && (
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
