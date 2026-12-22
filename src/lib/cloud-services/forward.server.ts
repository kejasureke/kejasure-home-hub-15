// Lets a phone operation reuse an existing service handler, so its rate limits and checks stay in one place.
export async function forwardToService(
  handler: (req: Request) => Promise<Response>,
  request: Request,
  body: unknown,
): Promise<{ status: number; payload: Record<string, unknown> }> {
  const headers = new Headers({ "Content-Type": "application/json" });
  for (const name of ["authorization", "x-forwarded-for", "cf-connecting-ip", "x-real-ip", "user-agent"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const response = await handler(new Request(request.url, { method: "POST", headers, body: JSON.stringify(body) }));
  const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  return { status: response.status, payload };
}

/** The handler's own plain-language reason, or a fallback when it sent a structured one. */
export function serviceMessage(payload: Record<string, unknown>, fallback: string): string {
  return typeof payload["error"] === "string" ? payload["error"] : fallback;
}
