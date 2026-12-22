import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { serviceMessage } from "@/lib/cloud-services/forward.server";

const Computer = z.object({
  id: z.uuid(),
  name: z.string(),
  /** When it was last used, or when it was linked if it has not been used since. */
  lastActiveAt: z.string().nullable(),
});

export const Route = createFileRoute("/api/public/linked-computers")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listLinkedComputers",
        output: z.object({ computers: z.array(Computer) }),
        handler: async ({ request }) => {
          const { callDeviceLink } = await import("@/lib/cloud-services/device-link.server");
          const { status, payload } = await callDeviceLink(request, { action: "list" });
          if (status !== 200) throw apiError(status === 401 ? 401 : 502, "Your linked computers could not be loaded.");
          const devices = Array.isArray(payload["devices"]) ? (payload["devices"] as Record<string, unknown>[]) : [];
          return {
            computers: devices.flatMap((d) =>
              typeof d["id"] === "string"
                ? [
                    {
                      id: d["id"],
                      name: typeof d["device_name"] === "string" ? d["device_name"] : "Computer",
                      lastActiveAt: typeof d["last_seen_at"] === "string" ? d["last_seen_at"] : typeof d["approved_at"] === "string" ? d["approved_at"] : null,
                    },
                  ]
                : [],
            ),
          };
        },
      }),
      apiPost({
        name: "approveComputerLink",
        // The two parts of the code the computer shows; the computer keeps its own secret, so the code alone opens nothing.
        input: z.object({ id: z.uuid(), scan: z.string().min(16).max(128) }),
        output: z.object({ name: z.string() }),
        handler: async ({ input, request }) => {
          const { callDeviceLink } = await import("@/lib/cloud-services/device-link.server");
          const { status, payload } = await callDeviceLink(request, { action: "approve", id: input.id, scan: input.scan });
          if (status !== 200) throw apiError(status === 404 || status === 410 || status === 401 ? status : 502, serviceMessage(payload, "This computer could not be linked. Try again."));
          return { name: typeof payload["device_name"] === "string" ? payload["device_name"] : "Computer" };
        },
      }),
    ),
  },
});
