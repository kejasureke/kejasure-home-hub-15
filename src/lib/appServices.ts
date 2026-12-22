import { supabase } from "@/integrations/supabase/client";
export type AppService = "booking-create" | "chat-send" | "listings-list" | "delete-account" | "otp-send" | "otp-verify" | "smileid-submit";
export async function invokeAppService<T = Record<string, any>>(name: AppService, options: {body?: unknown; headers?: Record<string,string>} = {}): Promise<{data: T | null; error: (Error & {context?: Response}) | null}> {
 try {
  const {data: {session}} = await supabase.auth.getSession();
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  if(session?.access_token) headers.set("Authorization", `Bearer ${session.access_token}`);
  const response = await fetch(`/api/${name}`, {method: "POST", headers, body: JSON.stringify(options.body ?? {})});
  const payload = await response.clone().json().catch(() => null);
  if(!response.ok) {
   const error: Error & {context?: Response} = new Error(typeof payload?.error === "string" ? payload.error : `Request failed (${response.status})`);
   error.context = response;
   return {data: null, error};
  }
  return {data: payload as T, error: null};
 } catch(error) {return {data: null, error: error instanceof Error ? error : new Error("Service unavailable")};}
}
