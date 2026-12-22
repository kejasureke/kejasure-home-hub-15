import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/otp-verify")({
 server: { handlers: {
 POST: async ({ request }) => {
  const { handleRequest } = await import("@/lib/cloud-services/otp-verify.server");
  return handleRequest(request);
 }
 } }
});
