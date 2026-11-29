import { useMemo, useState } from "react";
import { Building2, CalendarDays, Download, Edit3, Eye, List, Loader2, Lock, MessageCircle, Plus, RefreshCw, Search, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useDesktopWorkspace, type WorkspaceListing } from "@/hooks/useDesktopWorkspace";
import { downloadWorkspaceCsv } from "@/lib/desktopWorkspace";
import { translate, useLanguage } from "@/lib/language";
import ListingCRUD from "@/components/ListingCRUD";
import IncomingRequests from "@/components/provider/IncomingRequests";
import ProviderInbox from "./ProviderInbox";
import ProviderCalendar from "./ProviderCalendar";

type Tab = "listings" | "inbox" | "calendar" | "performance";
const tabs = [{ id: "listings", label: "Listings", icon: List }, { id: "inbox", label: "Inbox", icon: MessageCircle }, { id: "calendar", label: "Calendar", icon: CalendarDays }, { id: "performance", label: "Performance", icon: TrendingUp }] as const;
const statusLabel: Record<string, string> = { active: "Available", rented: "Taken", draft: "Draft", archived: "Archived", rejected: "Removed" };
const kes = (amount: number) => `KES ${amount.toLocaleString("en-KE")}`;

export default function ProviderWorkspace({ role }: { role: string }) {
  useLanguage();
  const { user, listings, requests, loading, error, refresh, access } = useDesktopWorkspace(role);
  const [tab, setTab] = useState<Tab>("listings");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("newest");
  const [selection, setSelection] = useState<string[]>([]);
  const [editing, setEditing] = useState<string[] | null>(null);
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [create, setCreate] = useState(false);
  const [period, setPeriod] = useState("30");
  const [compare, setCompare] = useState(false);
  const paid = access !== "free", advanced = access === "advanced";
  const filtered = useMemo(() => listings.filter(l => (status === "all" || l.status === status) && `${l.title} ${l.county ?? ""} ${l.estate ?? ""}`.toLowerCase().includes(search.toLowerCase())).sort((a, b) => sort === "price" ? a.price_kes - b.price_kes : sort === "title" ? a.title.localeCompare(b.title) : Date.parse(b.created_at) - Date.parse(a.created_at)), [listings, status, search, sort]);
  const selected = listings.filter(l => selection.includes(l.id));
  const beginEdit = (rows: WorkspaceListing[]) => {
    setEditing(rows.map(l => l.id)); setPrice(rows.length === 1 ? String(rows[0]?.price_kes ?? "") : ""); setDescription(rows.length === 1 ? rows[0]?.description ?? "" : ""); setConfirm(false);
  };
  const validPrice = price.trim() !== "" && Number.isFinite(Number(price)) && Number(price) >= 0;
  const valid = editing?.length === 1 ? validPrice : validPrice || (!price.trim() && description.trim().length > 0);
  const save = async () => {
    if (!user || !editing?.length || !valid || (editing.length > 1 && !advanced)) return;
    const allowed = listings.filter(l => editing.includes(l.id) && l.status !== "rejected");
    if (allowed.length !== editing.length) { toast.error(translate("Refresh listings before editing.")); return; }
    setSaving(true);
    const patch = { ...(validPrice ? { price_kes: Number(price) } : {}), ...(description.trim() || editing.length === 1 ? { description: description.trim() } : {}) };
    try {
      const { data, error: failure } = await supabase.from("listings").update(patch).eq("owner_id", user.id).in("id", editing).select("id");
      if (failure || data?.length !== editing.length) throw new Error("save_failed");
      setEditing(null); setSelection([]); toast.success(translate("Listing changes saved")); await refresh();
    } catch { toast.error(translate("Could not save all changes. Refresh and check your listings before retrying.")); }
    finally { setSaving(false); }
  };
  const cutoff = period === "all" ? 0 : Date.now() - Number(period) * 86400000;
  const activity = requests.filter(r => Date.parse(r.created_at) >= cutoff);
  const performance = listings.filter(l => !compare || selection.includes(l.id)).map(l => {
    const rows = activity.filter(r => r.listing_id === l.id);
    return { listing: l, requests: rows.length, accepted: rows.filter(r => ["accepted", "completed"].includes(r.status)).length };
  }).sort((a, b) => b.requests - a.requests);
  const lock = (advancedOnly = false) => <div className="py-16 flex flex-col items-center text-center gap-3"><Lock className="w-8 h-8 text-accent" /><h2 className="text-lg font-semibold">{translate(advancedOnly ? "Top-tier workspace" : "Paid-plan workspace")}</h2><p className="text-sm text-muted-foreground max-w-md">{translate("Manage your provider subscription in the KejaSure phone app. Your linked computer uses the same plan.")}</p></div>;

  return <div className="px-5 xl:px-8 pt-safe pb-32 min-w-0">
    <header className="flex flex-wrap justify-between items-center gap-4 mb-6"><div><p className="text-xs text-primary font-semibold mb-1">{translate("KejaSure Business")}</p><h1 className="text-2xl font-bold">{translate("Workspace")}</h1></div><div className="flex items-center gap-2"><span className="text-xs font-semibold text-muted-foreground mr-2">{translate(advanced ? "Top tier" : paid ? "Paid plan" : "Free plan")}</span><Button variant="outline" size="icon" title={translate("Refresh")} aria-label={translate("Refresh workspace")} disabled={loading} onClick={() => void refresh()}><RefreshCw className={loading ? "animate-spin" : ""} /></Button><Button disabled={!user} onClick={() => setCreate(true)}><Plus />{translate("New listing")}</Button></div></header>
    <nav aria-label={translate("Workspace sections")} className="flex flex-wrap gap-2 border-b border-border pb-3 mb-6">{tabs.map(t => <Button key={t.id} variant={tab === t.id ? "default" : "ghost"} aria-current={tab === t.id ? "page" : undefined} onClick={() => { setTab(t.id); setCompare(false); }}><t.icon />{translate(t.label)}</Button>)}</nav>
    {loading && !listings.length ? <div role="status" className="py-16 flex justify-center"><Loader2 className="animate-spin text-primary" /></div> : error ? <div role="alert" className="py-12"><h2 className="font-semibold">{translate("Could not load your workspace")}</h2><Button variant="outline" className="mt-3" onClick={() => void refresh()}>{translate("Try again")}</Button></div> : !user ? <p className="text-muted-foreground">{translate("Link your computer from your signed-in phone to open your workspace.")}</p> : <>
      {tab === "listings" && <>
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-5 border-b border-border pb-6 mb-6">{[{ label: "Listings", value: listings.length, icon: Building2 }, { label: "Available", value: listings.filter(l => l.status === "active").length, icon: List }, ...(paid ? [{ label: "Lifetime views", value: listings.reduce((n, l) => n + l.view_count, 0), icon: Eye }, { label: "Waiting requests", value: requests.filter(r => r.status === "requested").length, icon: MessageCircle }] : [])].map(s => <div key={s.label}><s.icon className="w-4 h-4 text-primary mb-2" /><p className="text-2xl font-semibold">{s.value.toLocaleString("en-KE")}</p><p className="text-xs text-muted-foreground mt-1">{translate(s.label)}</p></div>)}</div>
        <div className="flex flex-wrap gap-3 items-center mb-4"><label className="flex gap-2 items-center bg-secondary rounded-md px-3 flex-1 min-w-40"><Search className="w-4 h-4 text-muted-foreground" /><input aria-label={translate("Search listings")} value={search} onChange={e => setSearch(e.target.value)} placeholder={translate("Search listings")} className="w-full min-w-0 py-2.5 text-sm bg-transparent outline-none" /></label><select aria-label={translate("Listing status")} value={status} onChange={e => setStatus(e.target.value)} className="bg-secondary rounded-md px-3 py-2.5 text-sm"><option value="all">{translate("All statuses")}</option>{Object.entries(statusLabel).map(([v, l]) => <option key={v} value={v}>{translate(l)}</option>)}</select><select aria-label={translate("Sort listings")} value={sort} onChange={e => setSort(e.target.value)} className="bg-secondary rounded-md px-3 py-2.5 text-sm"><option value="newest">{translate("Newest first")}</option><option value="title">{translate("Name A–Z")}</option><option value="price">{translate("Price: low to high")}</option></select></div>
        {advanced && <div className="flex flex-wrap items-center gap-3 mb-4"><span className="text-xs text-muted-foreground">{selected.length} {translate("selected")}</span><Button variant="outline" size="sm" disabled={!selected.length || selected.some(l => l.status === "rejected") || new Set(selected.map(l => l.price_unit)).size > 1} onClick={() => beginEdit(selected)}><Edit3 />{translate("Edit selected")}</Button><Button variant="outline" size="sm" disabled={selected.length < 2} onClick={() => { setCompare(true); setTab("performance"); }}><TrendingUp />{translate("Compare selected")}</Button><Button variant="ghost" size="sm" disabled={!selection.length} onClick={() => setSelection([])}>{translate("Clear selection")}</Button></div>}
        <div className="overflow-x-auto border border-border rounded-lg"><table className="w-full text-sm text-left"><thead className="bg-secondary text-xs text-muted-foreground"><tr>{advanced && <th className="p-3 w-10"><Checkbox aria-label={translate("Select all visible listings")} checked={filtered.length > 0 && filtered.every(l => selection.includes(l.id))} onCheckedChange={checked => setSelection(checked ? Array.from(new Set([...selection, ...filtered.map(l => l.id)])) : selection.filter(id => !filtered.some(l => l.id === id)))} /></th>}<th className="p-3">{translate("Listing")}</th><th className="p-3">{translate("Price")}</th><th className="p-3">{translate("Status")}</th>{paid && <th className="p-3">{translate("Lifetime views")}</th>}<th className="p-3"><span className="sr-only">{translate("Edit")}</span></th></tr></thead><tbody>{filtered.map(l => <tr key={l.id} className="border-t border-border hover:bg-secondary/40">{advanced && <td className="p-3"><Checkbox aria-label={`${translate("Select")} ${l.title}`} checked={selection.includes(l.id)} onCheckedChange={checked => setSelection(checked ? [...selection, l.id] : selection.filter(id => id !== l.id))} /></td>}<td className="p-3"><p className="font-medium break-words">{l.title}</p><p className="text-xs text-muted-foreground mt-1">{[l.estate, l.county].filter(Boolean).join(", ")}</p></td><td className="p-3 whitespace-nowrap"><p>{kes(l.price_kes)}</p><p className="text-xs text-muted-foreground">{translate(l.price_unit)}</p></td><td className="p-3"><span className={l.status === "active" ? "text-trust" : "text-muted-foreground"}>{translate(statusLabel[l.status] ?? l.status)}</span></td>{paid && <td className="p-3">{l.view_count.toLocaleString("en-KE")}</td>}<td className="p-3"><Button variant="ghost" size="icon" title={translate("Edit listing")} aria-label={`${translate("Edit")} ${l.title}`} disabled={l.status === "rejected"} onClick={() => beginEdit([l])}><Edit3 /></Button></td></tr>)}</tbody></table>{!filtered.length && <p className="p-10 text-sm text-center text-muted-foreground">{translate(listings.length ? "No matching listings" : "No listings yet")}</p>}</div>
        <div className="mt-8"><IncomingRequests /></div>
      </>}
      {tab === "inbox" && <ProviderInbox />}
      {tab === "calendar" && (paid ? <ProviderCalendar requests={requests} /> : lock())}
      {tab === "performance" && (paid ? <section><div className="flex flex-wrap gap-3 items-center justify-between mb-5"><h2 className="font-semibold">{translate(compare ? "Listing comparison" : "Recorded activity")}</h2><div className="flex flex-wrap gap-2"><select aria-label={translate("Reporting period")} value={period} onChange={e => setPeriod(e.target.value)} className="bg-secondary rounded-md px-3 py-2 text-sm"><option value="7">{translate("Last 7 days")}</option><option value="30">{translate("Last 30 days")}</option><option value="all">{translate("All time")}</option></select>{advanced && <Button variant="outline" disabled={!performance.length} onClick={() => downloadWorkspaceCsv([[translate("Listing"), translate("Lifetime views"), translate("Requests"), translate("Accepted or completed"), translate("Reporting period")], ...performance.map(p => [p.listing.title, p.listing.view_count, p.requests, p.accepted, period === "all" ? translate("All time") : `${period} ${translate("days")}`])])}><Download />{translate("Export CSV")}</Button>}</div></div><div className="overflow-x-auto border border-border rounded-lg"><table className="w-full text-sm text-left"><thead className="bg-secondary"><tr>{["Listing", "Lifetime views", "Requests", "Accepted or completed"].map(l => <th key={l} className="p-3 font-medium">{translate(l)}</th>)}</tr></thead><tbody>{performance.map(p => <tr key={p.listing.id} className="border-t border-border"><td className="p-3 font-medium break-words">{p.listing.title}</td><td className="p-3">{p.listing.view_count}</td><td className="p-3">{p.requests}</td><td className="p-3">{p.accepted}</td></tr>)}</tbody></table>{!performance.length && <p className="p-10 text-center text-sm text-muted-foreground">{translate("No recorded activity")}</p>}</div>{!advanced && <div className="mt-5 flex items-center gap-2 text-sm text-muted-foreground"><Lock className="w-4 h-4" />{translate("Comparisons and CSV reports are included in your role’s top tier.")}</div>}</section> : lock())}
    </>}
    <Dialog open={!!editing} onOpenChange={open => { if (!open && !saving) setEditing(null); }}><DialogContent className="z-[80] max-h-[85dvh] overflow-y-auto"><DialogTitle>{translate(confirm ? "Confirm listing changes" : editing?.length === 1 ? "Edit listing" : "Edit selected listings")}</DialogTitle><DialogDescription>{editing?.length} {translate("listings selected")}</DialogDescription>{confirm ? <><ul className="text-sm space-y-2 max-h-40 overflow-y-auto">{listings.filter(l => editing?.includes(l.id)).map(l => <li key={l.id}>{l.title}{validPrice ? ` · ${kes(l.price_kes)} → ${kes(Number(price))}` : ""}</li>)}</ul>{description.trim() && <p className="text-sm break-words">{description}</p>}<div className="flex gap-2 justify-end"><Button variant="outline" disabled={saving} onClick={() => setConfirm(false)}>{translate("Back")}</Button><Button disabled={saving || !valid} onClick={() => void save()}>{saving && <Loader2 className="animate-spin" />}{translate("Save changes")}</Button></div></> : <><label className="text-sm space-y-2">{translate("Price (KES)")}<input type="number" min="0" step="any" value={price} onChange={e => setPrice(e.target.value)} placeholder={editing?.length === 1 ? "" : translate("Leave blank to keep existing prices")} className="block w-full bg-secondary rounded-md p-3" /></label><label className="text-sm space-y-2">{translate("Description")}<textarea value={description} onChange={e => setDescription(e.target.value)} rows={4} placeholder={editing?.length === 1 ? "" : translate("Leave blank to keep existing descriptions")} className="block w-full bg-secondary rounded-md p-3" /></label><Button disabled={!valid} onClick={() => setConfirm(true)}>{translate("Review changes")}</Button></>}</DialogContent></Dialog>
    {create && <ListingCRUD type={role === "stayhost" ? "shortstay" : role === "serviceprovider" ? "service" : "rental"} onClose={() => { setCreate(false); void refresh(); }} />}
  </div>;
}