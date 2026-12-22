import { useEffect, useState } from "react";
import { MessageCircle, RefreshCw, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import ChatScreen from "@/components/ChatScreen";
import type { ChatContact } from "@/components/ChatList";
import { Button } from "@/components/ui/button";
import { translate, useLanguage } from "@/lib/language";

export default function ProviderInbox() {
  useLanguage();
  const [contacts, setContacts] = useState<ChatContact[]>([]);
  const [selected, setSelected] = useState<ChatContact | null>(null);
  const [search, setSearch] = useState("");
  const [unread, setUnread] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const load = async () => {
    setLoading(true);
    try {
      const { data, error: failure } = await supabase.rpc("my_conversations");
      if (failure) throw failure;
      const rows = (data ?? []) as { id: string; other_name: string; last_body: string | null; last_at: string; unread: number; listing_title: string | null; other_verified: boolean }[];
      setContacts(rows.map(r => ({ id: r.id, name: r.other_name, lastMessage: r.last_body ?? "", time: r.last_at ? new Date(r.last_at).toLocaleDateString("en-KE") : "", unread: r.unread, property: r.listing_title ?? undefined, avatar: "", online: false, verified: r.other_verified, role: "tenant" })));
      setError(false);
    } catch { setError(true); }
    finally { setLoading(false); }
  };
  useEffect(() => { void load(); const timer = setInterval(() => void load(), 30000); return () => clearInterval(timer); }, []);
  const filtered = contacts.filter(c => (!unread || c.unread > 0) && `${c.name} ${c.property ?? ""}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="grid grid-cols-[minmax(210px,0.8fr)_minmax(0,2fr)] h-[calc(100dvh-12rem)] min-h-[360px] border border-border rounded-lg overflow-hidden">
    <section className="min-w-0 border-r border-border flex flex-col bg-card">
      <div className="p-3 border-b border-border space-y-3">
        <div className="flex items-center justify-between"><h2 className="font-semibold">{translate("Conversations")}</h2><Button variant="ghost" size="icon" title={translate("Refresh")} aria-label={translate("Refresh inbox")} onClick={() => void load()}><RefreshCw /></Button></div>
        <label className="flex items-center gap-2 bg-secondary rounded-md px-3"><Search className="w-4 h-4 shrink-0 text-muted-foreground" /><input aria-label={translate("Search conversations")} className="py-2 w-full min-w-0 bg-transparent text-sm outline-hidden" placeholder={translate("Search conversations")} value={search} onChange={e => setSearch(e.target.value)} /></label>
        <Button size="sm" variant={unread ? "default" : "outline"} aria-pressed={unread} onClick={() => setUnread(!unread)}>{translate("Unread")}</Button>
      </div>
      <div className="overflow-y-auto flex-1">
        {error ? <p role="alert" className="p-4 text-sm text-destructive">{translate("Could not load conversations. Try refreshing.")}</p> : loading && !contacts.length ? <p className="p-4 text-sm text-muted-foreground">{translate("Loading…")}</p> : !filtered.length ? <p className="p-4 text-sm text-muted-foreground">{translate("No conversations found")}</p> : filtered.map(c => <Button key={c.id} variant="ghost" onClick={() => { setSelected(c); setContacts(prev => prev.map(x => x.id === c.id ? { ...x, unread: 0 } : x)); }} className={`h-auto rounded-none w-full justify-start p-4 border-b border-border whitespace-normal ${selected?.id === c.id ? "bg-primary/10" : ""}`}>
          <div className="min-w-0 text-left w-full"><div className="flex justify-between gap-2"><span className="truncate font-semibold">{c.name}</span>{c.unread > 0 && <span className="text-primary">{c.unread}</span>}</div><p className="truncate text-xs text-primary mt-1">{c.property}</p><p className="truncate text-xs text-muted-foreground mt-1">{c.lastMessage}</p></div>
        </Button>)}
      </div>
    </section>
    <section className="relative min-w-0 h-full overflow-hidden [transform:translateZ(0)]">
      {selected ? <ChatScreen key={selected.id} conversationId={selected.id} contactName={selected.name} contactVerified={selected.verified} contactRole={selected.role} propertyContext={selected.property} onBack={() => setSelected(null)} /> : <div className="h-full flex flex-col items-center justify-center gap-3 text-muted-foreground"><MessageCircle className="w-10 h-10" /><p className="text-sm">{translate("Select a conversation")}</p></div>}
    </section>
  </div>;
}