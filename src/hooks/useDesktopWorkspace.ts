import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import type { Database } from "@/integrations/supabase/types";
import { workspaceAccess, type WorkspacePlan, type WorkspaceSubscription } from "@/lib/desktopWorkspace";

export type WorkspaceListing = Database["public"]["Tables"]["listings"]["Row"];
export type WorkspaceRequest = Database["public"]["Functions"]["my_incoming_requests"]["Returns"][number];
export const workspaceRole = (role: string) => role === "stayhost" ? "host" : role === "serviceprovider" ? "service_provider" : role;
const segments: Record<string, string[]> = { landlord: ["rental", "commercial", "corporate"], agency: ["rental", "commercial", "corporate"], host: ["short_stay"], service_provider: ["service"] };

export function useDesktopWorkspace(role: string) {
  const { user } = useAuth();
  const [state, setState] = useState<{ owner: string; role: string; listings: WorkspaceListing[]; requests: WorkspaceRequest[]; plans: WorkspacePlan[]; subscriptions: WorkspaceSubscription[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [now, setNow] = useState(Date.now());
  const accountRole = workspaceRole(role);
  const load = useCallback(async () => {
    if (!user) { setState(null); setLoading(false); return; }
    setLoading(true);
    setError(false);
    try {
      const [listings, requests, plans, subscriptions] = await Promise.all([
        supabase.from("listings").select("*").eq("owner_id", user.id).order("created_at", { ascending: false }),
        supabase.rpc("my_incoming_requests"),
        supabase.from("subscription_plans").select("id, role, tier, price_kes, sort_order").eq("active", true),
        supabase.from("subscriptions").select("plan_id, status, starts_at, ends_at").eq("user_id", user.id).eq("status", "active"),
      ]);
      if (listings.error || requests.error || plans.error || subscriptions.error) throw new Error("workspace_load");
      const own = (listings.data ?? []).filter(l => segments[accountRole]?.includes(l.segment));
      const ids = new Set(own.map(l => l.id));
      setState({ owner: user.id, role: accountRole, listings: own, requests: (requests.data ?? []).filter(r => ids.has(r.listing_id)), plans: plans.data ?? [], subscriptions: subscriptions.data ?? [] });
    } catch { setState(null); setError(true); }
    finally { setLoading(false); }
  }, [user?.id, accountRole]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const refresh = () => { if (document.visibilityState === "visible") void load(); };
    const timer = setInterval(() => { setNow(Date.now()); refresh(); }, 60000);
    window.addEventListener("focus", refresh);
    return () => { clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [load]);
  const current = state?.owner === user?.id && state?.role === accountRole ? state : null;
  return { user, listings: current?.listings ?? [], requests: current?.requests ?? [], loading, error, refresh: load,
    access: workspaceAccess(accountRole, current?.plans ?? [], current?.subscriptions ?? [], now) };
}