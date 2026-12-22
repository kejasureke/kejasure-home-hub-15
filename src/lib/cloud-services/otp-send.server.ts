import { createClient } from "@supabase/supabase-js";
import { sendSms, isAfricasTalkingConfigured } from "./africastalking.server";
import { gatePhone } from "../../../supabase/functions/_shared/phoneGate";
export async function handleRequest(req: Request): Promise<Response> {
// OTP send endpoint with server-verified rate limiting.
// - Per-phone:  max 1 send per 60s, max 5 per hour
// - Per-IP:     max 10 sends per hour (cross-phone abuse cap)
// - Returns precise retryAfter (seconds) so the client cooldown matches the server.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SUPABASE_URL = process.env['SUPABASE_URL']!;
const SERVICE_ROLE_KEY = process.env['SUPABASE_SERVICE_ROLE_KEY']!;
const OTP_EXPIRY_SECONDS = 5 * 60;

// Limits (tweak here)
const PHONE_COOLDOWN_SECONDS = 60;
const PHONE_HOURLY_LIMIT = 5;
const IP_HOURLY_LIMIT = 10;

// E.164-ish validator (basic)
const isValidPhone = (p: string) =>
  typeof p === "string" && /^\+\d{8,15}$/.test(p);

const getClientIp = (req: Request) => {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim();
  return req.headers.get("cf-connecting-ip") ?? req.headers.get("x-real-ip") ?? "unknown";
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const generateOtp = () => {
  // Cryptographically secure, unbiased 6-digit code (rejection sampling).
  const buf = new Uint32Array(1);
  const limit = Math.floor(0xffffffff / 900000) * 900000;
  do { crypto.getRandomValues(buf); } while (buf[0]! >= limit);
  return (100000 + (buf[0]! % 900000)).toString();
};

const handle = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  let body: { phone?: (string) | undefined };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const phone = body.phone?.trim() ?? "";
  if (!isValidPhone(phone)) {
    return json({ error: "Invalid phone format. Use E.164 (e.g. +254712345678)." }, 400);
  }

  // Only Kenyan mobile numbers may receive a code: this drops landlines,
  // worklines, toll-free and premium ranges, plus every foreign number the
  // throwaway-call apps hand out (TextNow, Dingtone, Hushed...).
  const gate = gatePhone(phone);
  if (!gate.ok) {
    return json({ error: gate.message, code: gate.code }, 400);
  }

  // App Store / Google Play reviewer account: fixed code, no SMS, no rate limit.
  const reviewerPhone = process.env['REVIEWER_PHONE'];
  const reviewerCode = process.env['REVIEWER_CODE'];
  if (reviewerPhone && reviewerCode && /^\d{6}$/.test(reviewerCode) && phone === reviewerPhone) {
    const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } });
    await admin.from("otp_codes").insert({
      phone,
      code: reviewerCode,
      expires_at: new Date(Date.now() + OTP_EXPIRY_SECONDS * 1000).toISOString(),
      delivery_status: "Reviewer",
    });
    return json({ ok: true, cooldownSeconds: PHONE_COOLDOWN_SECONDS, demo: false });
  }

  const ip = getClientIp(req);
  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  const nowMs = Date.now();
  const hourAgo = new Date(nowMs - 3600_000).toISOString();

  const { data: recent, error: recentErr } = await supabase
    .from("otp_attempts")
    .select("phone, ip, created_at")
    .gte("created_at", hourAgo);

  if (recentErr) {
    console.error("rate-limit lookup failed", recentErr);
  } else {
    const forPhone = recent.filter((r) => r.phone === phone);
    const lastForPhone = forPhone
      .map((r) => new Date(r.created_at).getTime())
      .sort((a, b) => b - a)[0];

    if (lastForPhone) {
      const elapsed = Math.floor((nowMs - lastForPhone) / 1000);
      if (elapsed < PHONE_COOLDOWN_SECONDS) {
        return json(
          { error: "Please wait before requesting another code.", retryAfter: PHONE_COOLDOWN_SECONDS - elapsed },
          429,
        );
      }
    }

    if (forPhone.length >= PHONE_HOURLY_LIMIT) {
      const oldest = Math.min(...forPhone.map((r) => new Date(r.created_at).getTime()));
      return json(
        { error: "Too many codes requested for this number. Try again later.", retryAfter: Math.max(60, Math.ceil((oldest + 3600_000 - nowMs) / 1000)) },
        429,
      );
    }

    const forIp = recent.filter((r) => r.ip === ip);
    if (ip !== "unknown" && forIp.length >= IP_HOURLY_LIMIT) {
      const oldest = Math.min(...forIp.map((r) => new Date(r.created_at).getTime()));
      return json(
        { error: "Too many requests from this network. Try again later.", retryAfter: Math.max(60, Math.ceil((oldest + 3600_000 - nowMs) / 1000)) },
        429,
      );
    }
  }

  if (!isAfricasTalkingConfigured()) {
    console.error("SMS provider not configured; refusing to issue OTP");
    return json({ error: "Verification is temporarily unavailable. Please try again later." }, 503);
  }
  const code = generateOtp();
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_SECONDS * 1000).toISOString();
  const { data: codeRow, error: codeInsertErr } = await supabase
    .from("otp_codes")
    .insert({ phone, code, expires_at: expiresAt })
    .select("id")
    .maybeSingle();
  if (codeInsertErr) {
    console.error("failed to record otp code", codeInsertErr);
  }

  let smsSent = false;
  let smsError: string | null = null;

  if (isAfricasTalkingConfigured()) {
    const sendResult = await sendSms(
      phone,
      `${code} is your KejaSure verification code. It expires in 5 minutes. Do not share it with anyone.\n\n@kejasureapp.lovable.app #${code}`,
    );
    smsSent = sendResult.ok;
    smsError = sendResult.ok ? null : sendResult.error;

    if (sendResult.ok && codeRow?.id) {
      const { error: updErr } = await supabase
        .from("otp_codes")
        .update({ message_id: sendResult.messageId, delivery_status: "Sent" })
        .eq("id", codeRow.id);
      if (updErr) console.error("failed to store message id", updErr);
    }
  }

  if (isAfricasTalkingConfigured() && !smsSent) {
    // Provider failure — don't burn the user's rate-limit budget on it.
    console.error("Africa's Talking SMS failed", smsError);
    if (codeRow?.id) {
      await supabase
        .from("otp_codes")
        .update({ delivery_status: "Failed" })
        .eq("id", codeRow.id);
    }
    return json({ error: "Failed to send SMS. Please try again later." }, 500);
  }

  const { error: insertErr } = await supabase
    .from("otp_attempts")
    .insert({ phone, ip });
  if (insertErr) {
    console.error("failed to record attempt", insertErr);
  }

  supabase.rpc("purge_old_otp_attempts").then(({ error }) => {
    if (error) console.error("purge failed", error);
  });


  return json({
    ok: true,
    cooldownSeconds: PHONE_COOLDOWN_SECONDS,
    demo: !smsSent,
  });
};

return handle(req);
}
