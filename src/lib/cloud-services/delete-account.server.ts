import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { removeAccountData } from "./cleanup";
export async function handleRequest(req: Request): Promise<Response> {
// Deletes the signed-in user's account and personal data (store requirement: in-app deletion).
const corsHeaders: Record<string,string> = {};

const Body = z.object({ confirm: z.literal("DELETE") });
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const handle = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const auth = req.headers.get("Authorization") ?? "";
    const url = process.env['SUPABASE_URL']!;
    const admin = createClient(url, process.env['SUPABASE_SERVICE_ROLE_KEY']!);
    const { data: { user } } = await admin.auth.getUser(auth.replace("Bearer ", ""));
    if (!user) return json({ error: "Not signed in" }, 401);
    const parsed = Body.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: parsed.error.flatten() }, 400);

    const uid = user.id;
    const { data: profile, error: profileError } = await admin.from("profiles").select("phone").eq("id", uid).maybeSingle();
    if (profileError) return json({ error: "Could not check account data" }, 500);
    await removeAccountData(admin, uid, profile?.phone ?? user.user_metadata?.["phone"] ?? user.phone);
    const { error } = await admin.auth.admin.deleteUser(uid);
    if (error) return json({ error: "Could not delete account" }, 500);
    return json({ ok: true });
  } catch (_e) {
    return json({ error: "Could not delete account" }, 500);
  }
};

return handle(req);
}
