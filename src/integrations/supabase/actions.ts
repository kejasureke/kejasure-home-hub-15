import { supabase } from "./client";

export type UpsertProfileArgs = {
  phone?: string | null;
  role?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  display_name?: string | null;
  avatar?: string | null;
  agency_name?: string | null;
  service_category?: string | null;
  preferred_counties?: string[] | null;
  budget_range?: string | null;
  property_count?: string | null;
  stay_type?: string | null;
  bio?: string | null;
  plan_name?: string | null;
};

export const upsertProfile = async (args: UpsertProfileArgs) => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: null };
  const fullName =
    args.display_name?.trim() ||
    [args.first_name, args.last_name].filter(Boolean).join(" ").trim() ||
    args.agency_name?.trim() ||
    null;
  const update: Record<string, unknown> = {};
  if (fullName) update.full_name = fullName;
  if (args.preferred_counties?.length) update.county = args.preferred_counties[0];
  if (!Object.keys(update).length) return { data: null, error: null };
  const res = await supabase.from("profiles").update(update as never).eq("id", user.id);
  if (!res.error && fullName) {
    try { localStorage.setItem("kejasure_display_name", fullName); } catch {}
    window.dispatchEvent(new CustomEvent("profile-updated"));
  }
  return res;
};
