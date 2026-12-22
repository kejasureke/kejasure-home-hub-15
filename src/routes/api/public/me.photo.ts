import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiHandlers, apiPut } from "@/lib/api-route";

// A profile photo is shown small, so the phone sends it already cropped and shrunk.
const MAX_BASE64 = 400_000;

/** A stored photo that is this person's own file in the avatars bucket; older web values are full links. */
const ownPath = (value: string | null | undefined, userId: string) =>
  value && !/^https?:\/\//.test(value) && value.startsWith(`${userId}/`) ? value : null;

export const Route = createFileRoute("/api/public/me/photo")({
  server: {
    handlers: apiHandlers(
      apiPut({
        name: "setMyPhoto",
        input: z.object({ base64: z.string().min(100).max(MAX_BASE64), contentType: z.literal("image/jpeg") }),
        output: z.object({ avatarUrl: z.string().nullable() }),
        handler: async ({ input, supabase, userId }) => {
          let bytes: Uint8Array;
          try {
            bytes = Uint8Array.from(atob(input.base64), (c) => c.charCodeAt(0));
          } catch {
            throw apiError(400, "That photo could not be read.");
          }
          if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) throw apiError(400, "That photo could not be read.");
          const { data: before, error: readError } = await supabase.from("profiles").select("avatar_url").eq("id", userId).maybeSingle();
          if (readError) throw readError;
          const path = `${userId}/photo_${Date.now()}.jpg`;
          const upload = await supabase.storage.from("avatars").upload(path, bytes, { contentType: "image/jpeg" });
          if (upload.error) throw apiError(500, "That photo could not be saved. Try again.");
          const { data: saved, error } = await supabase.from("profiles").update({ avatar_url: path }).eq("id", userId).select("id").maybeSingle();
          if (error || !saved) {
            await supabase.storage.from("avatars").remove([path]);
            throw error ?? apiError(404, "Profile not found");
          }
          const old = ownPath(before?.avatar_url, userId);
          if (old) await supabase.storage.from("avatars").remove([old]);
          const signed = await supabase.storage.from("avatars").createSignedUrl(path, 3600);
          return { avatarUrl: signed.data?.signedUrl ?? null };
        },
      }),
      apiDelete({
        name: "removeMyPhoto",
        output: z.object({ removed: z.literal(true) }),
        handler: async ({ supabase, userId }) => {
          const { data: before, error: readError } = await supabase.from("profiles").select("avatar_url").eq("id", userId).maybeSingle();
          if (readError) throw readError;
          const { error } = await supabase.from("profiles").update({ avatar_url: null }).eq("id", userId);
          if (error) throw error;
          const old = ownPath(before?.avatar_url, userId);
          if (old) await supabase.storage.from("avatars").remove([old]);
          return { removed: true as const };
        },
      }),
    ),
  },
});
