import { useEffect, useMemo, useState } from "react";
import { Building2, CalendarDays, Download, Edit3, Eye, List, Loader2, MessageCircle, Plus, RefreshCw, Search, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useDesktopWorkspace, type WorkspaceListing, type WorkspaceRequest } from "@/hooks/useDesktopWorkspace";
import { downloadWorkspaceCsv } from "@/lib/desktopWorkspace";
import { editWorkspaceListings, fetchWorkspaceCalendar, fetchWorkspaceReport, isWorkspacePlanDenied, type WorkspaceReportRow } from "@/lib/desktopWorkspaceApi";
import { translate, useLanguage } from "@/lib/language";
import ListingCRUD from "@/components/ListingCRUD";
import IncomingRequests from "@/components/provider/IncomingRequests";
import ProviderInbox from "./ProviderInbox";
import ProviderCalendar from "./ProviderCalendar";
import DesktopPlanNotice from "./DesktopPlanNotice";
import { type WorkspaceSection } from "@/lib/workspaceNavigation";
import SavedEnquiries from "./SavedEnquiries";

const statusLabel: Record<string, string> = { active: "Available", rented: "Taken", draft: "Draft", archived: "Archived", rejected: "Removed" };
const kes = (amount: number) => `KES ${amount.toLocaleString("en-KE")}`;

export default function ProviderWorkspace({ role, section = "listings", onSectionChange }: { role: string; section?: WorkspaceSection; onSectionChange?: (section: WorkspaceSection) => void }) {
  useLanguage();
  const { user, listings, requests, loading, error, refresh, access, accountRole, offline, savedAt, cacheError, photos, photoLoaded } = useDesktopWorkspace(role);
  const [tab, setTabState] = useState<WorkspaceSection>(section);
  const setTab = (next: WorkspaceSection) => { setTabState(next); onSectionChange?.(next); };
  useEffect(() => { setTabState(section); }, [section]);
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
  const [performance, setPerformance] = useState<WorkspaceReportRow[]>([]);
  const [calendarRequests, setCalendarRequests] = useState<WorkspaceRequest[]>([]);
  const [toolLoading, setToolLoading] = useState(false);
  const [toolError, setToolError] = useState<"denied" | "failed" | null>(null);
  const [exporting, setExporting] = useState(false);
  const paid = access !== "free", advanced = access === "advanced";
  const reportSelection = compare ? selection.join(",") : undefined;
  useEffect(() => {
    let cancelled = false;
    setPerformance([]); setCalendarRequests([]); setToolError(null);
    if (!user || loading || offline || !paid || (tab !== "calendar" && tab !== "performance")) { setToolLoading(false); return; }
    setToolLoading(true);
    const load = async () => {
      try {
        if (tab === "calendar") {
          const rows = await fetchWorkspaceCalendar(accountRole);
          if (!cancelled) setCalendarRequests(rows);
        } else {
          const rows = await fetchWorkspaceReport(accountRole, period, reportSelection?.split(","));
          if (!cancelled) setPerformance(rows);
        }
      } catch (failure) {
        if (!cancelled) setToolError(isWorkspacePlanDenied(failure) ? "denied" : "failed");
      } finally { if (!cancelled) setToolLoading(false); }
    };
    void load();
    return () => { cancelled = true; };
  }, [user?.id, loading, offline, paid, tab, accountRole, period, reportSelection, listings]);
  const filtered = useMemo(() => listings.filter(l => (status === "all" || l.status === status) && `${l.title} ${l.county ?? ""} ${l.estate ?? ""}`.toLowerCase().includes(search.toLowerCase())).sort((a, b) => sort === "price" ? a.price_kes - b.price_kes : sort === "title" ? a.title.localeCompare(b.title) : Date.parse(b.created_at) - Date.parse(a.created_at)), [listings, status, search, sort]);
  const selected = listings.filter(l => selection.includes(l.id));
  const beginEdit = (rows: WorkspaceListing[]) => {
    if (offline) return;
    setEditing(rows.map(l => l.id)); setPrice(rows.length === 1 ? String(rows[0]?.price_kes ?? "") : ""); setDescription(rows.length === 1 ? rows[0]?.description ?? "" : ""); setConfirm(false);
  };
  const validPrice = price.trim() !== "" && Number.isFinite(Number(price)) && Number(price) >= 0;
  const valid = editing?.length === 1 ? validPrice : validPrice || (!price.trim() && description.trim().length > 0);
  const save = async () => {
    if (offline || !user || !editing?.length || !valid || (editing.length > 1 && !advanced)) return;
    const allowed = listings.filter(l => editing.includes(l.id) && l.status !== "rejected");
    if (allowed.length !== editing.length) { toast.error(translate("Refresh listings before editing.")); return; }
    setSaving(true);
    const patch = { ...(validPrice ? { price_kes: Number(price) } : {}), ...(description.trim() || editing.length === 1 ? { description: description.trim() } : {}) };
    try {
      await editWorkspaceListings(accountRole, editing, patch);
      setEditing(null); setSelection([]); toast.success(translate("Listing changes saved")); await refresh();
    } catch (failure) {
      if (isWorkspacePlanDenied(failure)) { setEditing(null); setSelection([]); setToolError("denied"); await refresh(); }
      else toast.error(translate("Could not save all changes. Refresh and check your listings before retrying."));
    }
    finally { setSaving(false); }
  };
  const exportReport = async () => {
    if (offline || exporting || !advanced) return;
    setExporting(true);
    try {
      const rows = await fetchWorkspaceReport(accountRole, period, compare ? selection : undefined, true);
      await downloadWorkspaceCsv([[translate("Listing"), translate("Lifetime views"), translate("Requests"), translate("Accepted or completed"), translate("Reporting period")], ...rows.map(p => [p.listing.title, p.listing.view_count, p.requests, p.accepted, period === "all" ? translate("All time") : `${period} ${translate("days")}`])]);
    } catch (failure) {
      if (isWorkspacePlanDenied(failure)) { setToolError("denied"); await refresh(); }
      else toast.error(translate("Could not load your workspace"));
    } finally { setExporting(false); }
  };
  const lock = () => <DesktopPlanNotice />;
  const toolStatus = () => toolError === "denied" ? lock() : toolError === "failed" ? <div role="alert"><p>{translate("Could not load your workspace")}</p><Button variant="outline" className="mt-3" onClick={() => void refresh()}>{translate("Try again")}</Button></div> : <div role="status" className="py-16 flex justify-center"><Loader2 className="animate-spin text-primary" /></div>;

  return <div className="px-4 xl:px-6 py-5 pb-8 min-w-0">
    <header className="flex flex-wrap justify-between items-center gap-4 mb-6"><div><p className="text-xs text-primary font-semibold mb-1">{translate("KejaSure Business")}</p><h1 className="text-2xl font-bold">{translate("Workspace")}</h1></div><div className="flex items-center gap-2"><Button variant="outline" size="icon" title={translate("Refresh")} aria-label={translate("Refresh workspace")} disabled={loading} onClick={() => void refresh()}><RefreshCw className={loading ? "animate-spin" : ""} /></Button><Button disabled={!user || offline} onClick={() => setCreate(true)}><Plus />{translate("New listing")}</Button></div></header>
    {offline && <div role="status" className="border-l-2 border-primary pl-4 mb-6"><p className="font-semibold">{translate(savedAt ? "Saved on this computer" : "Offline portfolio")}</p>{savedAt ? <><time dateTime={savedAt} className="text-sm text-muted-foreground">{new Date(savedAt).toLocaleString("en-KE")}</time><p className="text-sm text-muted-foreground mt-1">{translate("Read-only while offline. Connect to update your workspace.")}</p></> : <p className="text-sm text-muted-foreground">{translate("No portfolio saved on this computer yet. Open Workspace while connected to save a copy.")}</p>}</div>}
    {cacheError && !offline && <p role="status" className="text-sm text-muted-foreground mb-4">{translate("Could not save a copy on this computer. Your online workspace is unchanged.")}</p>}
    {loading && !listings.length ? <div role="status" className="py-16 flex justify-center"><Loader2 className="animate-spin text-primary" /></div> : error ? <div role="alert" className="py-12"><h2 className="font-semibold">{translate("Could not load your workspace")}</h2><Button variant="outline" className="mt-3" onClick={() => void refresh()}>{translate("Try again")}</Button></div> : !user ? <p className="text-muted-foreground">{translate("Link your computer from your signed-in phone to open your workspace.")}</p> : <>
      {tab === "listings" && <>
        {toolError === "denied" && lock()}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-5 border-b border-border pb-6 mb-6">{[{ label: "Listings", value: listings.length, icon: Building2 }, { label: "Available", value: listings.filter(l => l.status === "active").length, icon: List }, ...(paid ? [{ label: "Lifetime views", value: listings.reduce((n, l) => n + l.view_count, 0), icon: Eye }, { label: "Waiting requests", value: requests.filter(r => r.status === "requested").length, icon: MessageCircle }] : [])].map(s => <div key={s.label}><s.icon className="w-4 h-4 text-primary mb-2" /><p className="text-2xl font-semibold">{s.value.toLocaleString("en-KE")}</p><p className="text-xs text-muted-foreground mt-1">{translate(s.label)}</p></div>)}</div>
        <div className="flex flex-wrap gap-3 items-center mb-4"><label className="flex gap-2 items-center bg-secondary rounded-md px-3 flex-1 min-w-40"><Search className="w-4 h-4 text-muted-foreground" /><input aria-label={translate("Search listings")} value={search} onChange={e => setSearch(e.target.value)} placeholder={translate("Search listings")} className="w-full min-w-0 py-2.5 text-sm bg-transparent outline-hidden" /></label><select aria-label={translate("Listing status")} value={status} onChange={e => setStatus(e.target.value)} className="bg-secondary rounded-md px-3 py-2.5 text-sm"><option value="all">{translate("All statuses")}</option>{Object.entries(statusLabel).map(([v, l]) => <option key={v} value={v}>{translate(l)}</option>)}</select><select aria-label={translate("Sort listings")} value={sort} onChange={e => setSort(e.target.value)} className="bg-secondary rounded-md px-3 py-2.5 text-sm"><option value="newest">{translate("Newest first")}</option><option value="title">{translate("Name A–Z")}</option><option value="price">{translate("Price: low to high")}</option></select></div>
        {advanced && <div className="flex flex-wrap items-center gap-3 mb-4"><span className="text-xs text-muted-foreground">{selected.length} {translate("selected")}</span><Button variant="outline" size="sm" disabled={!selected.length || selected.some(l => l.status === "rejected") || new Set(selected.map(l => l.price_unit)).size > 1} onClick={() => beginEdit(selected)}><Edit3 />{translate("Edit selected")}</Button><Button variant="outline" size="sm" disabled={selected.length < 2} onClick={() => { setCompare(true); setTab("performance"); }}><TrendingUp />{translate("Compare selected")}</Button><Button variant="ghost" size="sm" disabled={!selection.length} onClick={() => setSelection([])}>{translate("Clear selection")}</Button></div>}
        <div className="overflow-x-auto border border-border rounded-lg"><table className="w-full text-sm text-left"><thead className="bg-secondary text-xs text-muted-foreground"><tr>{advanced && <th className="p-3 w-10"><Checkbox aria-label={translate("Select all visible listings")} checked={filtered.length > 0 && filtered.every(l => selection.includes(l.id))} onCheckedChange={checked => setSelection(checked ? Array.from(new Set([...selection, ...filtered.map(l => l.id)])) : selection.filter(id => !filtered.some(l => l.id === id)))} /></th>}<th className="p-3">{translate("Listing")}</th><th className="p-3">{translate("Price")}</th><th className="p-3">{translate("Status")}</th>{paid && <th className="p-3">{translate("Lifetime views")}</th>}<th className="p-3"><span className="sr-only">{translate("Edit")}</span></th></tr></thead><tbody>{filtered.map(l => <tr key={l.id} className="border-t border-border hover:bg-secondary/40">{advanced && <td className="p-3"><Checkbox aria-label={`${translate("Select")} ${l.title}`} checked={selection.includes(l.id)} onCheckedChange={checked => setSelection(checked ? [...selection, l.id] : selection.filter(id => id !== l.id))} /></td>}<td className="p-3"><div className="flex items-center gap-3">{photos[l.id] && <img src={photos[l.id]} crossOrigin="anonymous" alt={l.title} className="w-16 h-12 object-cover rounded-sm shrink-0" loading="lazy" onLoad={event => photoLoaded(event.currentTarget, l.id)} />}<div className="min-w-0"><p className="font-medium break-words">{l.title}</p><p className="text-xs text-muted-foreground mt-1">{[l.estate, l.county].filter(Boolean).join(", ")}</p>{offline && l.description && <p className="text-xs text-muted-foreground mt-2 break-words">{l.description}</p>}</div></div></td><td className="p-3 whitespace-nowrap"><p>{kes(l.price_kes)}</p><p className="text-xs text-muted-foreground">{translate(l.price_unit)}</p></td><td className="p-3"><span className={l.status === "active" ? "text-trust" : "text-muted-foreground"}>{translate(statusLabel[l.status] ?? l.status)}</span></td>{paid && <td className="p-3">{l.view_count.toLocaleString("en-KE")}</td>}<td className="p-3"><Button variant="ghost" size="icon" title={translate("Edit listing")} aria-label={`${translate("Edit")} ${l.title}`} disabled={offline || l.status === "rejected"} onClick={() => beginEdit([l])}><Edit3 /></Button></td></tr>)}</tbody></table>{!filtered.length && <p className="p-10 text-sm text-center text-muted-foreground">{translate(listings.length ? "No matching listings" : "No listings yet")}</p>}</div>
        <div className="mt-8">{offline ? <SavedEnquiries requests={requests} /> : <IncomingRequests />}</div>
      </>}
      {tab === "inbox" && (offline ? <SavedEnquiries requests={requests} /> : <ProviderInbox />)}
      {tab === "calendar" && (offline ? <p className="text-sm text-muted-foreground">{translate("Connect to use the calendar and reports.")}</p> : paid ? (toolLoading || toolError ? toolStatus() : <ProviderCalendar requests={calendarRequests} />) : lock())}
      {tab === "performance" && (offline ? <p className="text-sm text-muted-foreground">{translate("Connect to use the calendar and reports.")}</p> : paid ? (toolLoading || toolError ? toolStatus() : <section><div className="flex flex-wrap gap-3 items-center justify-between mb-5"><h2 className="font-semibold">{translate(compare ? "Listing comparison" : "Recorded activity")}</h2><div className="flex flex-wrap gap-2"><select aria-label={translate("Reporting period")} value={period} onChange={e => setPeriod(e.target.value)} className="bg-secondary rounded-md px-3 py-2 text-sm"><option value="7">{translate("Last 7 days")}</option><option value="30">{translate("Last 30 days")}</option><option value="all">{translate("All time")}</option></select>{advanced && <Button variant="outline" disabled={!performance.length || exporting} onClick={() => void exportReport()}><Download />{translate("Export CSV")}</Button>}</div></div><div className="overflow-x-auto border border-border rounded-lg"><table className="w-full text-sm text-left"><thead className="bg-secondary"><tr>{["Listing", "Lifetime views", "Requests", "Accepted or completed"].map(l => <th key={l} className="p-3 font-medium">{translate(l)}</th>)}</tr></thead><tbody>{performance.map(p => <tr key={p.listing.id} className="border-t border-border hover:bg-secondary/40"><td className="p-3 font-medium break-words">{p.listing.title}</td><td className="p-3">{p.listing.view_count}</td><td className="p-3">{p.requests}</td><td className="p-3">{p.accepted}</td></tr>)}</tbody></table>{!performance.length && <p className="p-10 text-center text-sm text-muted-foreground">{translate("No recorded activity")}</p>}</div></section>) : lock())}
    </>}
    <Dialog open={!!editing && !offline} onOpenChange={open => { if (!open && !saving) setEditing(null); }}><DialogContent className="z-[80] max-h-[85dvh] overflow-y-auto"><DialogTitle>{translate(confirm ? "Confirm listing changes" : editing?.length === 1 ? "Edit listing" : "Edit selected listings")}</DialogTitle><DialogDescription>{editing?.length} {translate("listings selected")}</DialogDescription>{confirm ? <><ul className="text-sm space-y-2 max-h-40 overflow-y-auto">{listings.filter(l => editing?.includes(l.id)).map(l => <li key={l.id}>{l.title}{validPrice ? ` · ${kes(l.price_kes)} → ${kes(Number(price))}` : ""}</li>)}</ul>{description.trim() && <p className="text-sm break-words">{description}</p>}<div className="flex gap-2 justify-end"><Button variant="outline" disabled={saving} onClick={() => setConfirm(false)}>{translate("Back")}</Button><Button disabled={saving || !valid} onClick={() => void save()}>{saving && <Loader2 className="animate-spin" />}{translate("Save changes")}</Button></div></> : <><label className="text-sm space-y-2">{translate("Price (KES)")}<input type="number" min="0" step="any" value={price} onChange={e => setPrice(e.target.value)} placeholder={editing?.length === 1 ? "" : translate("Leave blank to keep existing prices")} className="block w-full bg-secondary rounded-md p-3" /></label><label className="text-sm space-y-2">{translate("Description")}<textarea value={description} onChange={e => setDescription(e.target.value)} rows={4} placeholder={editing?.length === 1 ? "" : translate("Leave blank to keep existing descriptions")} className="block w-full bg-secondary rounded-md p-3" /></label><Button disabled={!valid} onClick={() => setConfirm(true)}>{translate("Review changes")}</Button></>}</DialogContent></Dialog>
    {create && !offline && <ListingCRUD type={role === "stayhost" ? "shortstay" : role === "serviceprovider" ? "service" : "rental"} onClose={() => { setCreate(false); void refresh(); }} />}
  </div>;
}