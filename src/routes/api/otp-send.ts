import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/otp-send")({
 server: { handlers: {
 POST: async ({ request }) => {
  const { handleRequest } = await import("@/lib/cloud-services/otp-send.server");
  return handleRequest(request);
 }
 } }
});
