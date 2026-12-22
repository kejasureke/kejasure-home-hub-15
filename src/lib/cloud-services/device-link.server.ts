// Calls the computer-linking service as the signed-in phone user, so its checks stay in one place.
export async function callDeviceLink(request: Request, body: Record<string, unknown>): Promise<{ status: number; payload: Record<string, unknown> }> {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  const authorization = request.headers.get("authorization");
  if (!url || !key || !authorization) return { status: 500, payload: {} };
  const response = await fetch(`${url}/functions/v1/device-link`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: key, Authorization: authorization },
    body: JSON.stringify(body),
  });
  const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  return { status: response.status, payload };
}
