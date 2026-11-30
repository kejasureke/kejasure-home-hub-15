import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "./useAuth";
import type { Database } from "@/integrations/supabase/types";
import { fetchWorkspaceSnapshot, type WorkspaceSnapshot } from "@/lib/desktopWorkspaceApi";
import { supabase } from "@/integrations/supabase/client";
import { desktopNative } from "@/lib/desktopNative";
import { captureLoadedPhoto, isPortfolioConnectionFailure, loadPortfolioCopy, savePortfolioCopy, type PortfolioPhoto } from "@/lib/desktopPortfolio";

export type WorkspaceListing = Database["public"]["Tables"]["listings"]["Row"];
export type WorkspaceRequest = Database["public"]["Functions"]["my_incoming_requests"]["Returns"][number];
export const workspaceRole = (role: string) => role === "stayhost" ? "host" : role === "serviceprovider" ? "service_provider" : role;

export function useDesktopWorkspace(role: string) {
  const { user } = useAuth();
  const [state, setState] = useState<(WorkspaceSnapshot & { owner: string; role: string }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [offline, setOffline] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [cacheError, setCacheError] = useState(false);
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [loadedPhotos, setLoadedPhotos] = useState<PortfolioPhoto[]>([]);
  const sequence = useRef(0);
  const accountRole = workspaceRole(role);
  const load = useCallback(async () => {
    const request = ++sequence.current;
    if (!user) { setState(null); setLoading(false); return; }
    const native = desktopNative();
    setLoading(true);
    setError(false);
    const controller = new AbortController();
    const timer = native ? setTimeout(() => controller.abort(), 12000) : undefined;
    try {
      if (native && !navigator.onLine) throw new TypeError("offline");
      const snapshot = await fetchWorkspaceSnapshot(accountRole, native ? controller.signal : undefined);
      if (request !== sequence.current) return;
      setState({ ...snapshot, owner: user.id, role: accountRole });
      setOffline(false); setSavedAt(null); setLoadedPhotos([]); setPhotos({});
      if (native && snapshot.listings.length) {
        const ids = snapshot.listings.filter(l => l.owner_id === user.id).map(l => l.id);
        if (ids.length) {
          const { data } = await supabase.from("listing_images").select("listing_id,url").in("listing_id", ids).order("sort_order").abortSignal(controller.signal);
          if (request !== sequence.current) return;
          const covers: Record<string, string> = {};
          for (const photo of data ?? []) { if (!covers[photo.listing_id]) covers[photo.listing_id] = photo.url; }
          setPhotos(covers);
        }
      }
    } catch (failure) {
      if (request !== sequence.current) return;
      if (native && isPortfolioConnectionFailure(failure)) {
        let saved = null;
        try { saved = await loadPortfolioCopy(user.id, accountRole); } catch { /* Missing/unreadable copy. */ }
        if (request !== sequence.current) return;
        setOffline(true); setSavedAt(saved?.savedAt ?? null);
        setState(saved ? { access: "free", listings: saved.listings, requests: saved.enquiries, owner: user.id, role: accountRole } : null);
        setPhotos(Object.fromEntries((saved?.photos ?? []).map(p => [p.listingId, p.dataUrl])));
      } else { setState(null); setError(true); setOffline(false); setPhotos({}); }
    }
    finally { clearTimeout(timer); if (request === sequence.current) setLoading(false); }
  }, [user?.id, accountRole]);
  useEffect(() => { void load(); return () => { sequence.current++; }; }, [load]);
  useEffect(() => {
    if (!desktopNative() || offline || loading || !state || state.owner !== user?.id || state.role !== accountRole) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      void savePortfolioCopy(state.owner, accountRole, state, loadedPhotos).then(date => {
        if (!cancelled) { setSavedAt(date); setCacheError(false); }
      }).catch(() => { if (!cancelled) setCacheError(true); });
    }, 400);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [state, loadedPhotos, loading, offline, user?.id, accountRole]);
  const photoLoaded = useCallback((image: HTMLImageElement, listingId: string) => {
    if (!desktopNative() || offline) return;
    const photo = captureLoadedPhoto(image, listingId);
    if (photo) setLoadedPhotos(previous => [...previous.filter(p => p.listingId !== listingId), photo]);
  }, [offline]);
  useEffect(() => {
    const refresh = () => { if (document.visibilityState === "visible") void load(); };
    const timer = setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    const connection = () => { if (desktopNative()) void load(); };
    window.addEventListener("online", connection); window.addEventListener("offline", connection);
    return () => { clearInterval(timer); window.removeEventListener("focus", refresh); window.removeEventListener("online", connection); window.removeEventListener("offline", connection); };
  }, [load]);
  const current = state?.owner === user?.id && state?.role === accountRole ? state : null;
  return { user, listings: current?.listings ?? [], requests: current?.requests ?? [], loading, error, refresh: load,
    access: current?.access ?? "free", accountRole, offline, savedAt, cacheError, photos: current ? photos : {}, photoLoaded };
}