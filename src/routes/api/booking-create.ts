import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/booking-create")({
 server: { handlers: {
 POST: async ({ request }) => {
  const { handleRequest } = await import("@/lib/cloud-services/booking-create.server");
  return handleRequest(request);
 }
 } }
});
