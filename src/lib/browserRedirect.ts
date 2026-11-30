const PUBLIC_APP_HOST = "kejasureapp.lovable.app";
export const KEJASURE_LANDING_PAGE = "https://kejasure.ke/";

// Store reviewers and former users must be able to open these without the app.
const PUBLIC_PATHS = new Set([
  "/privacy",
  "/terms",
  "/delete-account",
  "/~oauth",
  "/auth/callback",
]);

export interface BrowserVisit {
  hostname: string;
  pathname: string;
  userAgent: string;
  installedDesktop?: boolean;
  search?: string;
}

export function browserRedirectUrl({
  hostname,
  pathname,
  userAgent,
  installedDesktop = false,
  search = "",
}: BrowserVisit): string | null {
  // Development, preview and installed-screen origins keep their current behavior.
  if (hostname.toLowerCase() !== PUBLIC_APP_HOST) return null;
  if (installedDesktop || userAgent.toLowerCase().includes("despia")) return null;
  // The desktop wrapper asks for the app itself instead of the landing page.
  if (new URLSearchParams(search).get("desktop") === "1") return null;

  const normalizedPath = pathname.replace(/\/+$/, "") || "/";
  if (PUBLIC_PATHS.has(normalizedPath)) return null;
  return KEJASURE_LANDING_PAGE;
}

/** Runs before rendering or registering offline workers on the public website. */
export function redirectBrowserVisitors(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  const destination = browserRedirectUrl({
    hostname: window.location.hostname,
    pathname: window.location.pathname,
    userAgent: navigator.userAgent,
    installedDesktop: window.kejasureDesktop?.isDesktop === true,
    search: window.location.search,
  });
  if (!destination) return false;
  window.location.replace(destination);
  return true;
}
