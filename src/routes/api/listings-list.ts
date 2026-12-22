import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/listings-list")({
 server: { handlers: {
 POST: async ({ request }) => {
  const { handleRequest } = await import("@/lib/cloud-services/listings-list.server");
  return handleRequest(request);
 }
 } }
});
