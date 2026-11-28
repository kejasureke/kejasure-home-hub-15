// Deletes the signed-in user's account and personal data (store requirement: in-app deletion).
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";

const Body = z.object({ confirm: z.literal("DELETE") });
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const auth = req.headers.get("Authorization") ?? "";
    const url = Deno.env.get("SUPABASE_URL")!;
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: { user } } = await admin.auth.getUser(auth.replace("Bearer ", ""));
    if (!user) return json({ error: "Not signed in" }, 401);
    const parsed = Body.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: parsed.error.flatten() }, 400);

    const uid = user.id;
    // Best effort: remove the person's own content; tables that don't exist are skipped.
    const steps: [string, string][] = [
      ["listings", "owner_id"], ["bookings", "tenant_id"], ["user_blocks", "blocker_id"],
      ["user_blocks", "blocked_id"], ["device_links", "user_id"], ["notifications", "user_id"],
      ["kyc_submissions", "user_id"], ["user_roles", "user_id"],
    ];
    for (const [t, c] of steps) await admin.from(t).delete().eq(c, uid);
    await admin.from("profiles").delete().eq("id", uid);
    const { error } = await admin.auth.admin.deleteUser(uid);
    if (error) return json({ error: "Could not delete account" }, 500);
    return json({ ok: true });
  } catch (_e) {
    return json({ error: "Could not delete account" }, 500);
  }
});
