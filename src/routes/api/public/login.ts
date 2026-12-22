import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { forwardToService, serviceMessage } from "@/lib/cloud-services/forward.server";

// Open because it is the sign-in itself; the service locks a number after repeated wrong codes.
export const Route = createFileRoute("/api/public/login")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "verifyLoginCode",
        public: true,
        input: z.object({ phone: z.string().trim().regex(/^\+\d{8,15}$/), code: z.string().trim().regex(/^\d{4,8}$/) }),
        output: z.object({ accessToken: z.string(), refreshToken: z.string() }),
        handler: async ({ input, request }) => {
          const { handleRequest } = await import("@/lib/cloud-services/otp-verify.server");
          const { status, payload } = await forwardToService(handleRequest, request, { phone: input.phone, token: input.code });
          const session = payload["session"] as { access_token?: unknown; refresh_token?: unknown } | undefined;
          if (status !== 200 || typeof session?.access_token !== "string" || typeof session.refresh_token !== "string") {
            throw apiError(status === 200 ? 500 : status, serviceMessage(payload, "Could not sign you in. Try again."));
          }
          return { accessToken: session.access_token, refreshToken: session.refresh_token };
        },
      }),
    ),
  },
});
