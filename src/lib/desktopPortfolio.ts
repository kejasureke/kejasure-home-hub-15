import { desktopNative } from "./desktopNative";
import type { WorkspaceListing, WorkspaceRequest } from "@/hooks/useDesktopWorkspace";
import type { WorkspaceSnapshot } from "./desktopWorkspaceApi";

export const PORTFOLIO_MAX_BYTES = 12_000_000;
export interface PortfolioPhoto { listingId: string; dataUrl: string }
export interface SavedPortfolio {
  version: 1;
  accountId: string;
  role: string;
  savedAt: string;
  listings: WorkspaceListing[];
  enquiries: WorkspaceRequest[];
  photos: PortfolioPhoto[];
}
const listingFields = ["id", "owner_id", "title", "description", "price_kes", "price_unit", "status", "segment", "county", "estate", "subcounty", "ward", "landmark", "created_at", "updated_at", "bedrooms", "bathrooms", "sqft", "view_count", "verification", "busy_until", "taken_at", "job_capacity"] as const;
const requestFields = ["id", "listing_id", "listing_title", "listing_segment", "listing_status", "guest_name", "guests", "created_at", "status", "type", "slot_at", "check_in", "check_out", "close_reason"] as const;
const pick = (row: object, keys: readonly string[]): Record<string, unknown> => {
  const fields = row as Record<string, unknown>;
  return Object.fromEntries(keys.filter(key => key in fields).map(key => [key, fields[key]]));
};
const bytes = (value: string) => new TextEncoder().encode(value).byteLength;

/** Explicit allowlists, never sessions, raw RPC envelopes, payment data or signed URLs. */
export function serializePortfolio(accountId: string, role: string, snapshot: WorkspaceSnapshot, photos: PortfolioPhoto[], savedAt = new Date().toISOString()): string {
  const listings = snapshot.listings.filter(l => l.owner_id === accountId).map(l => pick(l, listingFields)) as WorkspaceListing[];
  const ids = new Set(listings.map(l => l.id));
  const portfolio: SavedPortfolio = {
    version: 1, accountId, role, savedAt, listings,
    enquiries: snapshot.requests.filter(r => ids.has(r.listing_id)).map(r => pick(r, requestFields)) as WorkspaceRequest[],
    photos: [],
  };
  let json = JSON.stringify(portfolio);
  if (bytes(json) >= PORTFOLIO_MAX_BYTES) throw new Error("portfolio_too_large");
  // Preserve original loaded pixels; omit a photo rather than downsample or exceed the cap.
  for (const photo of photos) {
    if (!ids.has(photo.listingId) || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(photo.dataUrl)) continue;
    portfolio.photos.push({ listingId: photo.listingId, dataUrl: photo.dataUrl });
    const candidate = JSON.stringify(portfolio);
    if (bytes(candidate) >= PORTFOLIO_MAX_BYTES) portfolio.photos.pop();
    else json = candidate;
  }
  return json;
}

export async function savePortfolioCopy(accountId: string, role: string, snapshot: WorkspaceSnapshot, photos: PortfolioPhoto[]): Promise<string | null> {
  const bridge = desktopNative();
  if (!bridge) return null;
  const json = serializePortfolio(accountId, role, snapshot, photos);
  await bridge.savePortfolio(accountId, json);
  return (JSON.parse(json) as SavedPortfolio).savedAt;
}

export async function loadPortfolioCopy(accountId: string, role: string): Promise<SavedPortfolio | null> {
  const bridge = desktopNative();
  if (!bridge) return null;
  const json = await bridge.loadPortfolio(accountId);
  if (!json || typeof json !== "string" || bytes(json) >= PORTFOLIO_MAX_BYTES) return null;
  try {
    const saved = JSON.parse(json) as SavedPortfolio;
    if (saved.version !== 1 || saved.accountId !== accountId || saved.role !== role || !Number.isFinite(Date.parse(saved.savedAt)) || !Array.isArray(saved.listings) || !Array.isArray(saved.enquiries) || !Array.isArray(saved.photos)) return null;
    if (saved.listings.some(l => l.owner_id !== accountId || typeof l.title !== "string" || typeof l.price_kes !== "number")) return null;
    // Reapply allowlists even when the stored file has been modified.
    const clean = serializePortfolio(accountId, role, { access: "free", listings: saved.listings, requests: saved.enquiries }, saved.photos, saved.savedAt);
    return JSON.parse(clean) as SavedPortfolio;
  } catch { return null; }
}

/** Called only after the Workspace image has loaded; does not download other photos. */
export function captureLoadedPhoto(image: HTMLImageElement, listingId: string): PortfolioPhoto | null {
  if (!image.complete || !image.naturalWidth || !image.naturalHeight) return null;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.drawImage(image, 0, 0);
    const dataUrl = canvas.toDataURL("image/png");
    return bytes(dataUrl) < PORTFOLIO_MAX_BYTES ? { listingId, dataUrl } : null;
  } catch { return null; }
}

export function isPortfolioConnectionFailure(error: unknown): boolean {
  if (!navigator.onLine) return true;
  if (error instanceof TypeError || (error instanceof DOMException && error.name === "AbortError")) return true;
  if (!error || typeof error !== "object") return false;
  const failure = error as { code?: string; message?: string; status?: number };
  if (["42501", "PGRST301", "PGRST302"].includes(failure.code ?? "")) return false;
  return (failure.status ?? 0) >= 500 || /fetch|network|abort|timeout|connection/i.test(failure.message ?? "");
}