import { useCallback, useEffect, useState } from "react";
import { useAuth } from "./useAuth";
import type { Database } from "@/integrations/supabase/types";
import { fetchWorkspaceSnapshot, type WorkspaceSnapshot } from "@/lib/desktopWorkspaceApi";

export type WorkspaceListing = Database["public"]["Tables"]["listings"]["Row"];
export type WorkspaceRequest = Database["public"]["Functions"]["my_incoming_requests"]["Returns"][number];
export const workspaceRole = (role: string) => role === "stayhost" ? "host" : role === "serviceprovider" ? "service_provider" : role;

export function useDesktopWorkspace(role: string) {
  const { user } = useAuth();
  const [state, setState] = useState<(WorkspaceSnapshot & { owner: string; role: string }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const accountRole = workspaceRole(role);
  const load = useCallback(async () => {
    if (!user) { setState(null); setLoading(false); return; }
    setLoading(true);
    setError(false);
    try {
      const snapshot = await fetchWorkspaceSnapshot(accountRole);
      setState({ ...snapshot, owner: user.id, role: accountRole });
    } catch { setState(null); setError(true); }
    finally { setLoading(false); }
  }, [user?.id, accountRole]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const refresh = () => { if (document.visibilityState === "visible") void load(); };
    const timer = setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    return () => { clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [load]);
  const current = state?.owner === user?.id && state?.role === accountRole ? state : null;
  return { user, listings: current?.listings ?? [], requests: current?.requests ?? [], loading, error, refresh: load,
    access: current?.access ?? "free", accountRole };
}