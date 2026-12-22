import { supabase } from "./client";

export type UpsertProfileArgs = {
  phone?: (string | null) | undefined;
  role?: (string | null) | undefined;
  first_name?: (string | null) | undefined;
  last_name?: (string | null) | undefined;
  display_name?: (string | null) | undefined;
  avatar?: (string | null) | undefined;
  agency_name?: (string | null) | undefined;
  service_category?: (string | null) | undefined;
  preferred_counties?: (string[] | null) | undefined;
  budget_range?: (string | null) | undefined;
  property_count?: (string | null) | undefined;
  stay_type?: (string | null) | undefined;
  bio?: (string | null) | undefined;
  plan_name?: (string | null) | undefined;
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
  if (fullName) update["full_name"] = fullName;
  if (args.preferred_counties?.length) update["county"] = args.preferred_counties[0];
  if (!Object.keys(update).length) return { data: null, error: null };
  const res = await supabase.from("profiles").update(update as never).eq("id", user.id);
  if (!res.error && fullName) {
    try { localStorage.setItem("kejasure_display_name", fullName); } catch {}
    window.dispatchEvent(new CustomEvent("profile-updated"));
  }
  return res;
};
