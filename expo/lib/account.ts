import { supabase } from "@/integrations/supabase/client";
import { ApiError } from "@/lib/api.gen";
import { BackendUnavailableError } from "@/lib/lovable-api";

export { signOut, useSession } from "@/lib/supabase-auth";

/** Accepts 0712 345 678, 712345678, 254712… or +254712… and returns +254712345678; null when it is not a full number. */
export function toKenyanNumber(typed: string): string | null {
  const digits = typed.replace(/[^\d+]/g, "");
  let national = digits;
  if (national.startsWith("+254")) national = national.slice(4);
  else if (national.startsWith("254")) national = national.slice(3);
  else if (national.startsWith("0")) national = national.slice(1);
  return /^[17]\d{8}$/.test(national) ? `+254${national}` : null;
}

/** +254 712 345 678 — the groups people say it in. */
export function formatPhone(phone: string): string {
  const match = /^\+254(\d{3})(\d{3})(\d{3})$/.exec(phone);
  return match ? `+254 ${match[1]} ${match[2]} ${match[3]}` : phone;
}

export async function startSession(tokens: { accessToken: string; refreshToken: string }): Promise<void> {
  const { error } = await supabase.auth.setSession({ access_token: tokens.accessToken, refresh_token: tokens.refreshToken });
  if (error) throw error;
}

/** The server's own plain-language reason for a refused request, or the fallback for anything else. */
export function reasonFor(error: unknown, fallback: string): string {
  if (error instanceof BackendUnavailableError) return "KejaSure can't be reached from here right now.";
  if (error instanceof ApiError && error.status < 500) {
    const body = error.body as { error?: unknown } | null;
    if (typeof body?.error === "string" && body.error !== "Invalid input") return body.error;
  }
  return fallback;
}

export function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .map((part) => part[0] ?? "")
      .join("")
      .slice(0, 2)
      .toUpperCase() || "K"
  );
}
