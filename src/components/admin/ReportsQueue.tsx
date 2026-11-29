import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

interface Row { id: string; target_type: string; target_id: string; reason: string; notes: string | null; status: string; created_at: string }
interface Group { key: string; type: string; targetId: string; reports: Row[]; title: string; listingStatus?: string; oldest: number }

const SLA_MS = 24 * 3600 * 1000;
const ago = (t: number) => { const h = Math.floor((Date.now() - t) / 3600000); return h < 1 ? "just now" : h < 24 ? `${h}h ago` : `${Math.floor(h / 24)}d ago`; };

// Review queue: oldest first, grouped per reported listing or user.
const ReportsQueue = () => {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("reports").select("id,target_type,target_id,reason,notes,status,created_at")
      .in("status", ["open", "reviewing"]).order("created_at", { ascending: true }).limit(200);
    const rows = (data ?? []) as Row[];
    const map = new Map<string, Group>();
    for (const r of rows) {
      const key = `${r.target_type}:${r.target_id}`;
      const g = map.get(key) ?? { key, type: r.target_type, targetId: r.target_id, reports: [], title: r.target_type === "user" ? "User account" : r.target_type === "message" ? "Chat message" : "Listing", oldest: Date.parse(r.created_at) };
      g.reports.push(r); map.set(key, g);
    }
    const listingIds = [...map.values()].filter((g) => g.type === "listing").map((g) => g.targetId);
    if (listingIds.length) {
      const { data: ls } = await supabase.from("listings").select("id,title,status").in("id", listingIds);
      for (const l of ls ?? []) { const g = map.get(`listing:${l.id}`); if (g) { g.title = l.title; g.listingStatus = l.status; } }
    }
    const msgIds = [...map.values()].filter((g) => g.type === "message").map((g) => g.targetId);
    if (msgIds.length) {
      const { data: ms } = await supabase.from("messages").select("id,body,hidden_at").in("id", msgIds);
      for (const m of ms ?? []) { const g = map.get(`message:${m.id}`); if (g) { g.title = `Chat: “${(m.body ?? "attachment").slice(0, 80)}”`; g.listingStatus = m.hidden_at ? "archived" : "active"; } }
    }
    setGroups([...map.values()].sort((a, b) => b.reports.length - a.reports.length || a.oldest - b.oldest));
    setLoading(false);
  };
  useEffect(() => { void load(); }, []);

  const closeReports = async (g: Group, status: "resolved" | "dismissed") =>
    supabase.from("reports").update({ status }).in("id", g.reports.map((r) => r.id));

  const takeDown = async (g: Group) => {
    if (g.type === "message") {
      const { error } = await supabase.from("messages").update({ hidden_at: new Date().toISOString(), moderation_reason: "admin_removed" }).eq("id", g.targetId);
      if (error) { toast({ title: "Couldn't hide message", variant: "destructive" }); return; }
      await closeReports(g, "resolved"); toast({ title: "Message removed" }); void load(); return;
    }
    const q = supabase.from("listings").update({ status: "rejected" });
    const { error } = g.type === "user" ? await q.eq("owner_id", g.targetId).in("status", ["active", "archived"]) : await q.eq("id", g.targetId);
    if (error) { toast({ title: "Couldn't take down", variant: "destructive" }); return; }
    await closeReports(g, "resolved");
    toast({ title: "Taken down", description: "The owner has been notified." });
    void load();
  };
  const dismiss = async (g: Group) => {
    await closeReports(g, "dismissed");
    if (g.type === "message" && g.listingStatus === "archived") await supabase.from("messages").update({ hidden_at: null }).eq("id", g.targetId);
    else if (g.listingStatus === "archived") await supabase.from("listings").update({ status: "active" }).eq("id", g.targetId);
    toast({ title: "Reports dismissed" });
    void load();
  };
  const startReview = async (g: Group) => { await supabase.from("reports").update({ status: "reviewing" }).in("id", g.reports.map((r) => r.id)); void load(); };

  if (loading) return <p className="text-xs text-muted-foreground mb-5">Loading reports…</p>;
  if (!groups.length) return <p className="text-xs text-muted-foreground mb-5">No open reports. 🎉</p>;
  return (
    <div className="space-y-2 mb-5">
      <p className="text-[11px] text-muted-foreground">Review every report within 24 hours. 3 reports from different users hide a listing automatically.</p>
      {groups.map((g) => {
        const overdue = Date.now() - g.oldest > SLA_MS;
        const reasons = [...new Set(g.reports.map((r) => r.reason))].join(", ");
        return (
          <div key={g.key} className={`bg-card rounded-2xl card-shadow p-4 ${overdue ? "border-l-4 border-destructive" : g.reports.length >= 3 ? "border-l-4 border-accent" : ""}`}>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold truncate">{g.title}</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-destructive/10 text-destructive">{g.reports.length} report{g.reports.length > 1 ? "s" : ""}</span>
            </div>
            <p className="text-[11px] text-muted-foreground">Reasons: <span className="text-foreground">{reasons}</span></p>
            {g.reports.filter((r) => r.notes).slice(0, 2).map((r) => <p key={r.id} className="text-[11px] text-muted-foreground italic mt-1">“{r.notes}”</p>)}
            <p className="text-[10px] text-muted-foreground mt-1">
              First reported {ago(g.oldest)}{overdue ? " · OVERDUE" : ""}{g.listingStatus === "archived" ? " · hidden pending review" : ""}{g.reports[0].status === "reviewing" ? " · in review" : ""}
            </p>
            <div className="flex gap-2 mt-3">
              {g.reports[0].status === "open" && <button onClick={() => startReview(g)} className="flex-1 py-2 rounded-lg bg-primary text-primary-foreground text-[10px] font-semibold">Start review</button>}
              <button onClick={() => takeDown(g)} className="flex-1 py-2 rounded-lg bg-destructive/10 text-destructive text-[10px] font-semibold">{g.type === "user" ? "Take down all listings" : g.type === "message" ? "Remove message" : "Take down"}</button>
              <button onClick={() => dismiss(g)} className="flex-1 py-2 rounded-lg bg-secondary text-foreground text-[10px] font-semibold">Dismiss{g.listingStatus === "archived" ? " & restore" : ""}</button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
export default ReportsQueue;
