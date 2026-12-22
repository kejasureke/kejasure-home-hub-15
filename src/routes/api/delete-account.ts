import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/delete-account")({
 server: { handlers: {
 POST: async ({ request }) => {
  const { handleRequest } = await import("@/lib/cloud-services/delete-account.server");
  return handleRequest(request);
 }
 } }
});
