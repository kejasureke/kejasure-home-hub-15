import { createRootRouteWithContext, HeadContent, Outlet, Scripts, useRouter, useRouterState, type ErrorComponentProps } from "@tanstack/react-router";
import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import AppShell from "@/components/AppShell";
import NotFound from "@/pages/NotFound";
import { reportLovableError } from "@/lib/lovable-error-reporting";
import { redirectBrowserVisitors } from "@/lib/browserRedirect";
import { isDesktopWindow } from "@/lib/desktopMode";
import { isDespia, registerBiometricCallbacks, syncStatusBarWithTheme, requestPushPermission, linkPushUserId } from "@/lib/despia";
import { readLanguage, setAppLanguage } from "@/lib/language";
import appCss from "../styles.css?url";
function RootShell({ children }: { children: ReactNode }) {
 return <html lang="en" className="dark" suppressHydrationWarning><head><HeadContent /></head><body>{children}<Scripts /></body></html>;
}
function RootError({error, reset}: ErrorComponentProps) {
 const router = useRouter();
 useEffect(() => {console.error(error); reportLovableError(error, {boundary: "tanstack_root_error_component"});}, [error]);
 return <main className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center gap-4"><h1>This page didn't load</h1><button className="bg-primary text-primary-foreground rounded-lg px-4 py-2" onClick={() => {void router.invalidate(); reset();}}>Try again</button><a href="/">Go home</a></main>;
}
function RootComponent() {
 const { queryClient } = Route.useRouteContext();
 const pathname = useRouterState({select: s => s.location.pathname});
 const legal = ["/privacy", "/terms", "/delete-account"].includes(pathname.replace(/\/$/, ""));
 const [ready, setReady] = useState(false);
 useEffect(() => {
  if (redirectBrowserVisitors()) return;
  setAppLanguage(readLanguage());
  setReady(true);
 // ported from main.tsx
  // Initialize native runtime helpers on app launch.
  if (isDespia()) {
    document.documentElement.dataset["inApp"] = "true";
    registerBiometricCallbacks();
    const currentTheme = document.documentElement.classList.contains("dark") ? "dark" : "light";
    syncStatusBarWithTheme(currentTheme);

    // Prompt push permission once, then link the OneSignal player id to a stable
    // local user id so notifications can be targeted per account.
    try {
      const PUSH_KEY = "kejasure_push_prompted";
      const USER_ID_KEY = "kejasure_local_user_id";
      if (!localStorage.getItem(PUSH_KEY)) {
        requestPushPermission();
        localStorage.setItem(PUSH_KEY, "true");
      }
      let uid = localStorage.getItem(USER_ID_KEY);
      if (!uid) {
        uid = `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
        localStorage.setItem(USER_ID_KEY, uid);
      }
      linkPushUserId(uid);
    } catch {
      // best effort
    }
  }

  // Block save-image context menu / long-press menu on any photo in the app.
  const contextMenu = (e: MouseEvent) => {
    if (isDesktopWindow()) return;
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === "IMG" || target.closest("img"))) e.preventDefault();
  };
  document.addEventListener("contextmenu", contextMenu);
  return () => document.removeEventListener("contextmenu", contextMenu);


 }, []);
 return <QueryClientProvider client={queryClient}><TooltipProvider>{legal ? <Outlet /> : ready ? <AppShell><Outlet /></AppShell> : <main className="min-h-screen bg-background text-foreground flex items-center justify-center" aria-label="Loading KejaSure">KejaSure</main>}</TooltipProvider></QueryClientProvider>;
}
export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
 head: () => ({ meta: [{"charSet": "utf-8"}, {"name": "viewport", "content": "width=device-width, initial-scale=1.0, viewport-fit=cover"}, {"title": "KejaSure \u2014 Kenya's Trusted Rental Marketplace"}, {"name": "viewport", "content": "width=device-width, initial-scale=1.0, viewport-fit=cover"}, {"name": "description", "content": "Pata Keja, Be Sure. Find verified rentals, short stays & home services across all 47 counties in Kenya."}, {"name": "author", "content": "Lovable"}, {"property": "og:title", "content": "KejaSure \u2014 Kenya's Trusted Rental Marketplace"}, {"property": "og:description", "content": "Pata Keja, Be Sure. Find verified rentals, short stays & home services across all 47 counties in Kenya."}, {"property": "og:type", "content": "website"}, {"property": "og:image", "content": "https://lovable.dev/opengraph-image-p98pqg.png"}, {"name": "twitter:card", "content": "summary_large_image"}, {"name": "twitter:site", "content": "@Lovable"}, {"name": "twitter:image", "content": "https://lovable.dev/opengraph-image-p98pqg.png"}], links: [{"rel": "stylesheet", "href": appCss}, {"rel": "icon", "href": "/favicon.png", "type": "image/png"}, {"rel": "preconnect", "href": "https://ixkqyilppatikwjliqmh.supabase.co"}, {"rel": "dns-prefetch", "href": "https://ixkqyilppatikwjliqmh.supabase.co"}, {"rel": "stylesheet", "href": "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap"}], scripts: [{children: "(function(){var t=localStorage.getItem('kejasure_theme')||'dark';var d=t==='system'?window.matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light':t;document.documentElement.classList.toggle('dark',d==='dark')})();"}] }),
 shellComponent: RootShell, component: RootComponent, notFoundComponent: NotFound, errorComponent: RootError
});
