import { supabase } from "@/integrations/supabase/client";
import type { WorkspaceListing, WorkspaceRequest } from "@/hooks/useDesktopWorkspace";
import type { WorkspaceAccess } from "./desktopWorkspace";

export interface WorkspaceSnapshot {
  access: WorkspaceAccess;
  listings: WorkspaceListing[];
  requests: WorkspaceRequest[];
}
export interface WorkspaceReportRow {
  listing: Pick<WorkspaceListing, "id" | "title" | "view_count">;
  requests: number;
  accepted: number;
}

export async function fetchWorkspaceSnapshot(role: string, signal?: AbortSignal): Promise<WorkspaceSnapshot> {
  const query = supabase.rpc("desktop_workspace_snapshot", { _role: role });
  const { data, error } = await (signal ? query.abortSignal(signal) : query);
  if (error || !data) throw error ?? new Error("workspace_load");
  const snapshot = data as unknown as WorkspaceSnapshot;
  if (!["free", "paid", "advanced"].includes(snapshot.access) || !Array.isArray(snapshot.listings) || !Array.isArray(snapshot.requests)) throw new Error("workspace_load");
  return snapshot;
}

export async function fetchWorkspaceCalendar(role: string): Promise<WorkspaceRequest[]> {
  const { data, error } = await supabase.rpc("desktop_workspace_calendar", { _role: role });
  if (error || !Array.isArray(data)) throw error ?? new Error("workspace_calendar");
  return data as unknown as WorkspaceRequest[];
}

export async function fetchWorkspaceReport(role: string, period: string, ids?: string[], exporting = false): Promise<WorkspaceReportRow[]> {
  const { data, error } = await supabase.rpc("desktop_workspace_report", { _role: role, _period: period, ... (ids ? { _ids: ids } : {}), _export: exporting });
  if (error || !Array.isArray(data)) throw error ?? new Error("workspace_report");
  return data as unknown as WorkspaceReportRow[];
}

export async function editWorkspaceListings(role: string, ids: string[], patch: { price_kes?: number; description?: string }): Promise<void> {
  const { data, error } = await supabase.rpc("desktop_workspace_edit", { _role: role, _ids: ids, _patch: patch });
  if (error || !Array.isArray(data) || data.length !== ids.length) throw error ?? new Error("workspace_save");
}

export function isWorkspacePlanDenied(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "42501";
}