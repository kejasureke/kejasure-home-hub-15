import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({supabase: {auth: {getSession: vi.fn(async () => ({data: {session: {access_token: "test-session"}}}))}}}));
import { invokeAppService } from "./appServices";
afterEach(() => vi.unstubAllGlobals());
describe("same-origin app service transport", () => {
 it("forwards the signed-in bearer and attestation without changing the payload", async () => {
  const mock = vi.fn(async () => new Response(JSON.stringify({data: {id: "request-id"}})));
  vi.stubGlobal("fetch", mock);
  const result = await invokeAppService("booking-create", {body: {listingId: "listing-id"}, headers: {"x-attestation-token": "test-attestation"}});
  expect(result.error).toBeNull();
  expect(result.data).toEqual({data: {id: "request-id"}});
  expect(mock).toHaveBeenCalledWith("/api/booking-create", expect.objectContaining({body: '{"listingId":"listing-id"}'}));
  const args = mock.mock.calls[0] as unknown as [string, RequestInit];
  expect(new Headers(args[1].headers).get("Authorization")).toBe("Bearer test-session");
  expect(new Headers(args[1].headers).get("x-attestation-token")).toBe("test-attestation");
 });
 it("preserves an error response so OTP cooldown details remain readable", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({error: "Please wait", retryAfter: 60}), {status: 429})));
  const result = await invokeAppService("otp-send", {body: {phone: "test-phone"}});
  expect(result.data).toBeNull();
  expect(result.error?.message).toBe("Please wait");
  expect(await result.error?.context?.json()).toEqual({error: "Please wait", retryAfter: 60});
 });
});
