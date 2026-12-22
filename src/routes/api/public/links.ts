import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";

// The phone opens these pages in a browser; installed builds must not bake a host in.
export const Route = createFileRoute("/api/public/links")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getAppLinks",
        public: true,
        output: z.object({ privacy: z.string(), terms: z.string(), deleteAccount: z.string(), site: z.string() }),
        handler: ({ request }) => {
          const site = (process.env["LOVABLE_SITE_URL"] ?? new URL(request.url).origin).replace(/\/$/, "");
          return { site, privacy: `${site}/privacy`, terms: `${site}/terms`, deleteAccount: `${site}/delete-account` };
        },
      }),
    ),
  },
});
