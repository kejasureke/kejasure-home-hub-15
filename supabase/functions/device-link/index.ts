// Links a desktop app to a signed-in phone by QR code (WhatsApp Web style).
// The computer holds a private poll secret that never appears in the QR, so a
// photo of the QR alone cannot receive the session.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const URL_ = Deno.env.get("SUPABASE_URL")!;
const SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const OTP_SECRET = Deno.env.get("OTP_PASSWORD_SECRET")!;
const db = createClient(URL_, SRK);
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

const hex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
const sha = async (s: string) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const randomSecret = () => hex(crypto.getRandomValues(new Uint8Array(24)).buffer);
const derivePassword = async (phone: string) => (await sha(`${phone}:${OTP_SECRET}`)).slice(0, 32);
const emailForPhone = (phone: string) => `${phone.replace(/^\+/, "")}@phone.kejasure.app`;

const callerId = async (req: Request) => {
  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data } = await db.auth.getUser(token);
  return data.user?.id ?? null;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  let body: any = {};
  try { body = await req.json(); } catch { return json({ error: "Bad request" }, 400); }
  const { action } = body;

  if (action === "create") {
    const scan = randomSecret(), poll = randomSecret();
    const name = String(body.device_name ?? "Computer").slice(0, 60);
    const { data, error } = await db.from("device_links")
      .insert({ scan_hash: await sha(scan), poll_hash: await sha(poll), device_name: name })
      .select("id, expires_at").single();
    if (error) return json({ error: "Could not start linking" }, 500);
    return json({ id: data.id, scan, poll, expires_at: data.expires_at });
  }

  if (action === "poll" || action === "check") {
    const { data: row } = await db.from("device_links").select("*").eq("id", body.id).maybeSingle();
    if (!row || row.poll_hash !== await sha(String(body.poll ?? ""))) return json({ status: "invalid" }, 404);
    if (action === "check") {
      if (row.status !== "delivered") return json({ active: false });
      await db.from("device_links").update({ last_seen_at: new Date().toISOString() }).eq("id", row.id);
      return json({ active: true });
    }
    if (row.status === "pending") {
      return json({ status: new Date(row.expires_at) < new Date() ? "expired" : "pending" });
    }
    if (row.status !== "approved") return json({ status: "used" });
    // One delivery only.
    const { data: claimed } = await db.from("device_links")
      .update({ status: "delivered", last_seen_at: new Date().toISOString() })
      .eq("id", row.id).eq("status", "approved").select("id").maybeSingle();
    if (!claimed) return json({ status: "used" });
    const { data: u } = await db.auth.admin.getUserById(row.user_id);
    const phone = u.user?.phone ? (u.user.phone.startsWith("+") ? u.user.phone : `+${u.user.phone}`) : null;
    if (!phone) return json({ status: "failed" }, 500);
    const res = await fetch(`${URL_}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: { apikey: SRK, "Content-Type": "application/json" },
      body: JSON.stringify({ email: emailForPhone(phone), password: await derivePassword(phone) }),
    });
    const session = await res.json().catch(() => null);
    if (!res.ok || !session?.access_token) return json({ status: "failed" }, 500);
    const { data: prof } = await db.from("profiles").select("role, first_name, display_name").eq("id", row.user_id).maybeSingle();
    return json({ status: "linked", session, role: prof?.role ?? null, name: prof?.display_name ?? prof?.first_name ?? null, phone });
  }

  const uid = await callerId(req);
  if (!uid) return json({ error: "Sign in on your phone first" }, 401);

  if (action === "approve") {
    const { data: row } = await db.from("device_links").select("*").eq("id", body.id).maybeSingle();
    if (!row || row.scan_hash !== await sha(String(body.scan ?? ""))) return json({ error: "This code isn't valid." }, 404);
    if (row.status !== "pending" || new Date(row.expires_at) < new Date()) return json({ error: "This code has expired. Refresh it on the computer." }, 410);
    await db.from("device_links").update({ status: "approved", user_id: uid, approved_at: new Date().toISOString() })
      .eq("id", row.id).eq("status", "pending");
    return json({ ok: true, device_name: row.device_name });
  }
  if (action === "list") {
    const { data } = await db.from("device_links").select("id, device_name, approved_at, last_seen_at")
      .eq("user_id", uid).eq("status", "delivered").order("approved_at", { ascending: false });
    return json({ devices: data ?? [] });
  }
  if (action === "revoke") {
    await db.from("device_links").update({ status: "revoked" }).eq("id", body.id).eq("user_id", uid);
    return json({ ok: true });
  }
  return json({ error: "Unknown action" }, 400);
});
