import { supabase } from "@/integrations/supabase/client";

// Computer <-> phone linking (see supabase/functions/device-link).
export const LINK_PREFIX = "kejasure-link:";
const STORE_KEY = "kejasure_device_link";

export async function deviceLink<T = any>(body: Record<string, unknown>): Promise<{ data: T | null; error: string | null }> {
  const { data, error } = await supabase.functions.invoke("device-link", { body });
  if (!error) return { data: data as T, error: null };
  let msg = "Something went wrong. Try again.";
  try { msg = (await (error as any).context?.json?.())?.error ?? msg; } catch { /* ignore */ }
  return { data: null, error: msg };
}

export const encodeLinkQr = (id: string, scan: string) => `${LINK_PREFIX}${id}.${scan}`;
export function parseLinkQr(text: string): { id: string; scan: string } | null {
  if (!text.startsWith(LINK_PREFIX)) return null;
  const [id, scan] = text.slice(LINK_PREFIX.length).split(".");
  return id && scan ? { id, scan } : null;
}

export function deviceName(): string {
  const ua = navigator.userAgent;
  if (/Mac/i.test(ua)) return "Mac";
  if (/Windows/i.test(ua)) return "Windows PC";
  if (/Linux/i.test(ua)) return "Linux computer";
  return "Computer";
}

export const saveLink = (id: string, poll: string) => { try { localStorage.setItem(STORE_KEY, JSON.stringify({ id, poll })); } catch { /* */ } };
export const loadLink = (): { id: string; poll: string } | null => { try { return JSON.parse(localStorage.getItem(STORE_KEY) ?? "null"); } catch { return null; } };

export async function unlinkThisComputer() {
  try { localStorage.removeItem(STORE_KEY); localStorage.removeItem("kejasure_onboarded"); } catch { /* */ }
  // Local only: a global sign-out would also end the phone's session.
  await supabase.auth.signOut({ scope: "local" });
  window.location.reload();
}
