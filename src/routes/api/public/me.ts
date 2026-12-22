import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiGet, apiHandlers, apiPatch } from "@/lib/api-route";
import { forwardToService, serviceMessage } from "@/lib/cloud-services/forward.server";

const Profile = z.object({
  fullName: z.string().nullable(),
  phone: z.string().nullable(),
  // A link to the profile photo that works for an hour; null when there is none.
  avatarUrl: z.string().nullable(),
  phoneVerified: z.boolean(),
  idVerified: z.boolean(),
  businessVerified: z.boolean(),
  roles: z.array(z.string()),
});

export const Route = createFileRoute("/api/public/me")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMyProfile",
        output: Profile,
        handler: async ({ supabase, userId }) => {
          const [profile, roles] = await Promise.all([
            supabase.from("profiles").select("full_name, phone, avatar_url, phone_verified, id_verified, business_verified").eq("id", userId).maybeSingle(),
            supabase.from("user_roles").select("role").eq("user_id", userId),
          ]);
          if (profile.error) throw profile.error;
          if (roles.error) throw roles.error;
          const stored = profile.data?.avatar_url ?? null;
          let avatarUrl: string | null = null;
          if (stored && stored.startsWith(`${userId}/`)) {
            const signed = await supabase.storage.from("avatars").createSignedUrl(stored, 3600);
            avatarUrl = signed.data?.signedUrl ?? null;
          }
          return {
            avatarUrl,
            fullName: profile.data?.full_name ?? null,
            phone: profile.data?.phone ?? null,
            phoneVerified: profile.data?.phone_verified ?? false,
            idVerified: profile.data?.id_verified ?? false,
            businessVerified: profile.data?.business_verified ?? false,
            roles: (roles.data ?? []).map((row) => String(row.role)),
          };
        },
      }),
      apiPatch({
        name: "updateMyName",
        input: z.object({ fullName: z.string().trim().min(2).max(80) }),
        output: z.object({ fullName: z.string() }),
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("profiles")
            .update({ full_name: input.fullName })
            .eq("id", userId)
            .select("full_name")
            .single();
          if (error) throw error;
          return { fullName: data.full_name ?? input.fullName };
        },
      }),
      apiDelete({
        name: "deleteMyAccount",
        input: z.object({ confirm: z.literal("DELETE") }),
        output: z.object({ deleted: z.literal(true) }),
        handler: async ({ request }) => {
          const { handleRequest } = await import("@/lib/cloud-services/delete-account.server");
          const { status, payload } = await forwardToService(handleRequest, request, { confirm: "DELETE" });
          if (status !== 200 || payload["ok"] !== true) {
            throw apiError(status === 200 ? 500 : status, serviceMessage(payload, "Could not delete account"));
          }
          return { deleted: true as const };
        },
      }),
    ),
  },
});
