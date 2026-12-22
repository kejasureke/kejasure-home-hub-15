import { afterEach, describe, expect, it, vi } from "vitest";
import { isAfricasTalkingConfigured, sendSms } from "./africastalking.server";
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
describe("request-time SMS credentials", () => {
 it("uses credentials injected after the module was imported", async () => {
  vi.stubEnv("AFRICASTALKING_USERNAME", "sandbox");
  vi.stubEnv("AFRICASTALKING_API_KEY", "test-key");
  vi.stubEnv("AFRICASTALKING_SENDER_ID", "KejaSure");
  expect(isAfricasTalkingConfigured()).toBe(true);
  const fetchMock = vi.fn(async () => new Response(JSON.stringify({SMSMessageData: {Recipients: [{status: "Success", messageId: "test-message"}]}})));
  vi.stubGlobal("fetch", fetchMock);
  expect((await sendSms("test-recipient", "test message")).ok).toBe(true);
  const request = fetchMock.mock.calls[0];
  expect(request).toBeDefined();
  // Inspect only the mock request; no message leaves this test.
  expect(fetchMock).toHaveBeenCalledWith("https://api.sandbox.africastalking.com/version1/messaging", expect.objectContaining({headers: expect.objectContaining({apiKey: "test-key"})}));
 });
 it("retains the alternate AT credential names", () => {
  vi.stubEnv("AFRICASTALKING_USERNAME", undefined);
  vi.stubEnv("AFRICASTALKING_API_KEY", undefined);
  vi.stubEnv("AT_USERNAME", "test-user");
  vi.stubEnv("AT_API_KEY", "test-key");
  expect(isAfricasTalkingConfigured()).toBe(true);
 });
});
