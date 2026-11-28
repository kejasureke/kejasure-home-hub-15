import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

// Blocking is enforced server-side for messages and requests; this module
// hides blocked people's listings from the blocker's own views.
const EVENT = "blocks-updated";
let hiddenListingIds: Set<string> = new Set();
let loaded = false;

export async function refreshBlocks() {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) { hiddenListingIds = new Set(); loaded = true; window.dispatchEvent(new Event(EVENT)); return; }
  const { data: blocks } = await supabase.from("user_blocks").select("blocked_id").eq("blocker_id", auth.user.id);
  const ids = (blocks ?? []).map((b) => b.blocked_id);
  let listingIds: string[] = [];
  if (ids.length) {
    const { data } = await supabase.from("listings").select("id").in("owner_id", ids);
    listingIds = (data ?? []).map((l) => l.id);
  }
  hiddenListingIds = new Set(listingIds);
  loaded = true;
  window.dispatchEvent(new Event(EVENT));
}

export async function blockOwnerOfListing(listingId: string): Promise<string | null> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return "Sign in to block users.";
  const { data: l } = await supabase.from("listings").select("owner_id").eq("id", listingId).maybeSingle();
  if (!l?.owner_id) return "This sample listing can't be blocked.";
  if (l.owner_id === auth.user.id) return "You can't block yourself.";
  const { error } = await supabase.from("user_blocks").upsert({ blocker_id: auth.user.id, blocked_id: l.owner_id });
  if (error) return "Couldn't block. Try again.";
  await refreshBlocks();
  return null;
}

export async function unblockUser(userId: string) {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return;
  await supabase.from("user_blocks").delete().eq("blocker_id", auth.user.id).eq("blocked_id", userId);
  await refreshBlocks();
}

export async function myBlocks() {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return [];
  const { data } = await supabase.from("user_blocks").select("blocked_id, created_at").eq("blocker_id", auth.user.id).order("created_at", { ascending: false });
  return data ?? [];
}

/** Listing ids owned by people the current user blocked. */
export function useHiddenListingIds() {
  const [ids, setIds] = useState(hiddenListingIds);
  useEffect(() => {
    const sync = () => setIds(new Set(hiddenListingIds));
    window.addEventListener(EVENT, sync);
    if (!loaded) void refreshBlocks();
    return () => window.removeEventListener(EVENT, sync);
  }, []);
  return ids;
}
