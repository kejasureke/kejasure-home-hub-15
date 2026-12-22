import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { forwardToService } from "@/lib/cloud-services/forward.server";

// A photo shrunk on the phone; three of them must fit one request.
const photo = z.string().min(100).max(330_000);

const Check = z.object({
  /** id or business. */
  tier: z.string(),
  /** pending, approved or rejected. */
  status: z.string(),
  reason: z.string().nullable(),
  createdAt: z.iso.datetime({ offset: true }),
});

export const Route = createFileRoute("/api/public/verification")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMyVerification",
        output: z.object({ idVerified: z.boolean(), businessVerified: z.boolean(), checks: z.array(Check) }),
        handler: async ({ supabase, userId }) => {
          const [profile, checks] = await Promise.all([
            supabase.from("profiles").select("id_verified, business_verified").eq("id", userId).maybeSingle(),
            supabase
              .from("kyc_submissions")
              .select("tier, status, rejection_reason, created_at")
              .eq("user_id", userId)
              .order("created_at", { ascending: false })
              .limit(5),
          ]);
          if (profile.error) throw profile.error;
          if (checks.error) throw checks.error;
          return {
            idVerified: profile.data?.id_verified ?? false,
            businessVerified: profile.data?.business_verified ?? false,
            checks: checks.data.map((row) => ({
              tier: String(row.tier),
              status: String(row.status),
              reason: row.rejection_reason,
              createdAt: new Date(row.created_at).toISOString(),
            })),
          };
        },
      }),
      apiPost({
        name: "submitVerification",
        input: z.object({
          kind: z.enum(["id", "business"]),
          document: z.enum(["national_id", "passport", "business_cert", "cr12"]),
          idNumber: z.string().trim().min(4).max(40).optional(),
          firstName: z.string().trim().min(1).max(80),
          lastName: z.string().trim().min(1).max(80),
          selfie: photo,
          front: photo,
          back: photo.optional(),
        }),
        // approved, rejected or pending: a badge is only ever granted by the review, never by this answer.
        output: z.object({ status: z.string() }),
        handler: async ({ input, request }) => {
          const business = input.kind === "business";
          if (business !== (input.document === "business_cert" || input.document === "cr12")) throw apiError(400, "Pick a document that matches this check.");
          if (!business && !input.idNumber) throw apiError(400, "Enter the number on your ID.");
          if (input.document === "national_id" && !input.back) throw apiError(400, "Add a photo of the back of your ID.");
          const { handleRequest } = await import("@/lib/cloud-services/smileid-submit.server");
          const { status, payload } = await forwardToService(handleRequest, request, {
            check: business ? "doc_verification" : "biometric_kyc",
            id_type: business ? "BUSINESS_REGISTRATION" : input.document === "passport" ? "PASSPORT" : "NATIONAL_ID",
            ...(input.idNumber ? { id_number: input.idNumber } : {}),
            first_name: input.firstName,
            last_name: input.lastName,
            selfie: input.selfie,
            id_photo: input.front,
            ...(input.back ? { id_photo_back: input.back } : {}),
            ...(business ? { business_docs: [input.front] } : {}),
          });
          if (status === 429) throw apiError(429, typeof payload["error"] === "string" ? payload["error"] : "Too many tries today. Try again tomorrow.");
          if (status !== 200) throw apiError(status === 401 ? 401 : 502, "Your documents could not be sent. Try again.");
          const verdict = payload["status"];
          return { status: verdict === "approved" || verdict === "rejected" ? verdict : "pending" };
        },
      }),
    ),
  },
});
