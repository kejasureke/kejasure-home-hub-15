import { supabase } from "@/integrations/supabase/client";
import { desktopNative, notifyDesktop, setDesktopBadge } from "./desktopNative";
import { translate } from "./language";

/** Mounted once at the app root, not per chat pane or notification screen. */
export function subscribeDesktopInbox(userId: string, onUnread: (count: number) => void) {
  if (!desktopNative()) return () => {};
  let stopped = false;
  let version = 0;
  const refresh = async () => {
    const requestVersion = ++version;
    const { data, error } = await supabase.rpc("my_conversations");
    if (stopped || requestVersion !== version || error || !data) return;
    const count = data.reduce((sum, conversation) => sum + Math.max(0, Number(conversation.unread) || 0), 0);
    onUnread(count);
    setDesktopBadge(count);
  };
  const channel = supabase.channel(`desktop-inbox-${userId}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, async payload => {
      void refresh();
      if (payload.eventType !== "INSERT") return;
      const message = payload.new;
      if (message["sender_id"] === userId || message["hidden_at"] || !message["id"]) return;
      // Resolve membership with the existing private inbox RPC before notifying.
      const { data, error } = await supabase.rpc("my_conversations");
      if (stopped || error || !data?.some(c => c.id === message["conversation_id"])) return;
      notifyDesktop(`${userId}:message:${message["id"]}`, translate("New message"), translate("You have a new message in KejaSure."));
    })
    .on("postgres_changes", { event: "*", schema: "public", table: "bookings", filter: `host_id=eq.${userId}` }, async payload => {
      if (payload.eventType !== "INSERT" && !(payload.eventType === "UPDATE" && payload.new["status"] === "accepted" && payload.old["status"] !== "accepted")) return;
      const { data, error } = await supabase.rpc("my_incoming_requests");
      if (stopped || error) return;
      const request = data?.find(r => r.id === payload.new["id"]);
      if (!request) return;
      const booking = request.status === "accepted";
      notifyDesktop(`${userId}:${booking ? "booking" : "enquiry"}:${request.id}`, translate(booking ? "New booking" : "New enquiry"), request.listing_title);
    })
    .on("postgres_changes", { event: "*", schema: "public", table: "conversations" }, () => { void refresh(); })
    .subscribe(status => { if (status === "SUBSCRIBED") void refresh(); });
  void refresh();
  const onFocus = () => { void refresh(); };
  window.addEventListener("focus", onFocus);
  window.addEventListener("desktop-inbox-read", onFocus);
  const timer = setInterval(onFocus, 30000);
  return () => {
    stopped = true;
    clearInterval(timer);
    window.removeEventListener("focus", onFocus);
    window.removeEventListener("desktop-inbox-read", onFocus);
    void supabase.removeChannel(channel);
    setDesktopBadge(0);
  };
}