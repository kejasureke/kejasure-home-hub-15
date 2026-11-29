import { isActiveSubscription, type SubscriptionWindow } from "./paidAccess";
import { saveDesktopFile } from "./desktopNative";

export type WorkspaceAccess = "free" | "paid" | "advanced";
export interface WorkspacePlan { id: string; role: string; tier: string; price_kes: number; sort_order: number }
export interface WorkspaceSubscription extends SubscriptionWindow { plan_id: string }

/** Display helper for tests/legacy consumers; desktop actions use server-verified RPCs. */
export function workspaceAccess(role: string, plans: WorkspacePlan[], subscriptions: WorkspaceSubscription[], now = Date.now()): WorkspaceAccess {
  const paid = plans.filter(p => p.role === role && p.price_kes > 0).sort((a, b) => a.sort_order - b.sort_order);
  const active = paid.filter(p => subscriptions.some(s => s.plan_id === p.id && isActiveSubscription(s, now)));
  if (active.some(p => p.id === paid[paid.length - 1]?.id) && paid.length > 1) return "advanced";
  return active.length ? "paid" : "free";
}

export function csvCell(value: unknown): string {
  const text = String(value ?? "");
  const safe = /^[\s]*[=+@-]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function downloadWorkspaceCsv(rows: unknown[][]) {
  const blob = new Blob(["\uFEFF", rows.map(row => row.map(csvCell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
  if (await saveDesktopFile("KejaSure-listing-performance.csv", blob)) return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "KejaSure-listing-performance.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}