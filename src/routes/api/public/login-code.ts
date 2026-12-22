import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { forwardToService, serviceMessage } from "@/lib/cloud-services/forward.server";

// Sign-in has no account yet, so this is open; the service itself limits sends per phone number and per network.
export const Route = createFileRoute("/api/public/login-code")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "requestLoginCode",
        public: true,
        input: z.object({ phone: z.string().trim().regex(/^\+\d{8,15}$/) }),
        output: z.object({ cooldownSeconds: z.number() }),
        handler: async ({ input, request }) => {
          const { handleRequest } = await import("@/lib/cloud-services/otp-send.server");
          const { status, payload } = await forwardToService(handleRequest, request, { phone: input.phone });
          if (status !== 200) throw apiError(status, serviceMessage(payload, "Could not send the code. Try again."));
          return { cooldownSeconds: typeof payload["cooldownSeconds"] === "number" ? payload["cooldownSeconds"] : 60 };
        },
      }),
    ),
  },
});
