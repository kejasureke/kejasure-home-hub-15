import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/smileid-submit")({
 server: { handlers: {
 POST: async ({ request }) => {
  const { handleRequest } = await import("@/lib/cloud-services/smileid-submit.server");
  return handleRequest(request);
 }
 } }
});
