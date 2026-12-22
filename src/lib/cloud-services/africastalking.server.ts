// Africa's Talking SMS helper.
// Uses the sandbox host automatically when the username is "sandbox".
// Sender ID (short code / alphanumeric) is optional — AT falls back to a shared
// pool number when `from` is omitted, which is what you get before approval.

// Worker secrets are injected for the current request, never cache them during module evaluation.
const credentials = () => ({
 username: process.env['AFRICASTALKING_USERNAME'] ?? process.env['AT_USERNAME'] ?? "",
 apiKey: process.env['AFRICASTALKING_API_KEY'] ?? process.env['AT_API_KEY'] ?? "",
 senderId: process.env['AFRICASTALKING_SENDER_ID'] ?? process.env['AT_SENDER_ID'] ?? "",
});
export const isAfricasTalkingConfigured = () => {
 const {username, apiKey} = credentials();
 return Boolean(username && apiKey);
};
const baseUrl = (username: string) => username.toLowerCase() === "sandbox"
 ? "https://api.sandbox.africastalking.com/version1/messaging"
 : "https://api.africastalking.com/version1/messaging";

export type SmsResult =
  | { ok: true; messageId: string | null; cost: string | null }
  | { ok: false; error: string; status?: number };

export async function sendSms(to: string, message: string): Promise<SmsResult> {
  if (!isAfricasTalkingConfigured()) {
    return { ok: false, error: "Africa's Talking credentials are not configured." };
  }

  const {username, apiKey, senderId} = credentials();
  const params = new URLSearchParams({ username, to, message });
  if (senderId) params.set("from", senderId);

  let response: Response;
  try {
    response = await fetch(baseUrl(username), {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
        apiKey,
      },
      body: params.toString(),
    });
  } catch (err) {
    return { ok: false, error: `Network error contacting Africa's Talking: ${err}` };
  }

  const raw = await response.text();
  let payload: any = null;
  try {
    payload = JSON.parse(raw);
  } catch {
    // non-JSON body (usually an auth/HTML error page)
  }

  if (!response.ok) {
    return {
      ok: false,
      status: response.status,
      error:
        payload?.errorMessage ??
        payload?.message ??
        raw.slice(0, 200) ??
        "Africa's Talking request failed.",
    };
  }

  const recipient = payload?.SMSMessageData?.Recipients?.[0];
  if (!recipient) {
    return {
      ok: false,
      error:
        payload?.SMSMessageData?.Message ??
        "Africa's Talking accepted the request but returned no recipients.",
    };
  }

  // statusCode 100/101/102 = queued/sent/success. Anything else is a failure.
  const okCodes = [100, 101, 102];
  if (recipient.status !== "Success" && !okCodes.includes(Number(recipient.statusCode))) {
    return { ok: false, error: `${recipient.status} (code ${recipient.statusCode})` };
  }

  return {
    ok: true,
    messageId: recipient.messageId ?? null,
    cost: recipient.cost ?? null,
  };
}
