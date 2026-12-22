import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/linked-computers/$id")({
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "unlinkComputer",
        input: z.object({ id: z.uuid() }),
        output: z.object({ unlinked: z.literal(true) }),
        handler: async ({ input, request }) => {
          // The service only unlinks a computer that belongs to the caller.
          const { callDeviceLink } = await import("@/lib/cloud-services/device-link.server");
          const { status } = await callDeviceLink(request, { action: "revoke", id: input.id });
          if (status !== 200) throw apiError(status === 401 ? 401 : 502, "This computer could not be unlinked. Try again.");
          return { unlinked: true as const };
        },
      }),
    ),
  },
});
