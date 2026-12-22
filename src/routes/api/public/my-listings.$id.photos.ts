import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiHandlers, apiPost } from "@/lib/api-route";

const MAX_PHOTOS = 12;
// The phone shrinks each photo to fit: a request body is limited to 1 MB.
const MAX_BASE64 = 900_000;
const types: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export const Route = createFileRoute("/api/public/my-listings/$id/photos")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "addListingPhoto",
        input: z.object({ id: z.uuid(), base64: z.string().min(100).max(MAX_BASE64), contentType: z.enum(["image/jpeg", "image/png", "image/webp"]) }),
        output: z.object({ photoId: z.uuid(), count: z.number() }),
        handler: async ({ input, supabase, userId }) => {
          const { data: listing, error } = await supabase.from("listings").select("id, listing_images(sort_order)").eq("id", input.id).eq("owner_id", userId).maybeSingle();
          if (error) throw error;
          if (!listing) throw apiError(404, "Listing not found");
          const existing = listing.listing_images ?? [];
          if (existing.length >= MAX_PHOTOS) throw apiError(409, `A listing can have up to ${MAX_PHOTOS} photos.`);
          let bytes: Uint8Array;
          try {
            bytes = Uint8Array.from(atob(input.base64), (c) => c.charCodeAt(0));
          } catch {
            throw apiError(400, "That photo could not be read.");
          }
          const order = existing.reduce((max, image) => Math.max(max, image.sort_order), -1) + 1;
          const path = `${userId}/${input.id}/${Date.now()}_${order}.${types[input.contentType]}`;
          const upload = await supabase.storage.from("listing-media").upload(path, bytes, { contentType: input.contentType });
          if (upload.error) throw apiError(500, "That photo could not be saved. Try again.");
          const { data: row, error: insertError } = await supabase
            .from("listing_images")
            .insert({ listing_id: input.id, url: path, sort_order: order, is_cover: existing.length === 0 })
            .select("id")
            .single();
          if (insertError) {
            await supabase.storage.from("listing-media").remove([path]);
            throw insertError;
          }
          return { photoId: row.id, count: existing.length + 1 };
        },
      }),
      apiDelete({
        name: "removeListingPhoto",
        input: z.object({ id: z.uuid(), photoId: z.uuid() }),
        output: z.object({ removed: z.literal(true) }),
        handler: async ({ input, supabase, userId }) => {
          const { data: listing } = await supabase.from("listings").select("id").eq("id", input.id).eq("owner_id", userId).maybeSingle();
          if (!listing) throw apiError(404, "Listing not found");
          const { data: photo, error } = await supabase.from("listing_images").delete().eq("id", input.photoId).eq("listing_id", input.id).select("url").maybeSingle();
          if (error) throw error;
          if (!photo) throw apiError(404, "Photo not found");
          if (!/^https?:\/\//.test(photo.url)) await supabase.storage.from("listing-media").remove([photo.url]);
          return { removed: true as const };
        },
      }),
    ),
  },
});
