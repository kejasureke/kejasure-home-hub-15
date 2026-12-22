import { useState } from "react";
import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, startOfMonth, startOfWeek } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { translate, useLanguage } from "@/lib/language";
import type { WorkspaceRequest } from "@/hooks/useDesktopWorkspace";

const key = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" });
export default function ProviderCalendar({ requests }: { requests: WorkspaceRequest[] }) {
  const { language } = useLanguage();
  const [month, setMonth] = useState(startOfMonth(new Date()));
  const [selected, setSelected] = useState(format(new Date(), "yyyy-MM-dd"));
  const [status, setStatus] = useState("all");
  const days = eachDayOfInterval({ start: startOfWeek(month, { weekStartsOn: 1 }), end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }) });
  const visible = requests.filter(r => ["requested", "accepted"].includes(r.status) && (status === "all" || r.status === status));
  const onDay = (day: string) => visible.filter(r => {
    const start = r.slot_at || r.check_in;
    if (!start) return false;
    return r.type === "short_stay" && r.check_out ? key(start) <= day && day < key(r.check_out) : key(start) === day;
  });
  return <section>
    <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
      <div className="flex items-center gap-2"><Button size="icon" variant="outline" aria-label={translate("Previous month")} title={translate("Previous month")} onClick={() => setMonth(addMonths(month, -1))}><ChevronLeft /></Button><h2 className="font-semibold min-w-36 text-center">{month.toLocaleDateString(language === "sw" ? "sw-KE" : "en-KE", { month: "long", year: "numeric" })}</h2><Button size="icon" variant="outline" aria-label={translate("Next month")} title={translate("Next month")} onClick={() => setMonth(addMonths(month, 1))}><ChevronRight /></Button><Button variant="ghost" onClick={() => { setMonth(startOfMonth(new Date())); setSelected(format(new Date(), "yyyy-MM-dd")); }}>{translate("Today")}</Button></div>
      <select aria-label={translate("Calendar status")} value={status} onChange={e => setStatus(e.target.value)} className="bg-secondary rounded-md px-3 py-2 text-sm"><option value="all">{translate("All appointments")}</option><option value="accepted">{translate("Accepted")}</option><option value="requested">{translate("Waiting")}</option></select>
    </div>
    <div className="grid xl:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)] gap-6">
      <div className="min-w-0"><div className="grid grid-cols-7 text-center text-xs text-muted-foreground mb-2">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(d => <span key={d}>{translate(d)}</span>)}</div>
        <div className="grid grid-cols-7 border-t border-l border-border">{days.map(day => { const date = format(day, "yyyy-MM-dd"); const appointments = onDay(date); return <Button variant="ghost" key={date} aria-label={`${date}: ${appointments.length} ${translate("appointments")}`} aria-pressed={selected === date} onClick={() => setSelected(date)} className={`rounded-none h-24 xl:h-28 border-b border-r border-border flex flex-col items-start justify-start p-2 gap-1 whitespace-normal ${selected === date ? "bg-primary/10 ring-1 ring-inset ring-primary" : ""} ${day.getMonth() !== month.getMonth() ? "text-muted-foreground" : ""}`}><span className="text-sm">{day.getDate()}</span>{appointments.length > 0 && <span className="text-[11px] text-primary text-left">{appointments.length} {translate("appointments")}</span>}</Button>; })}</div>
      </div>
      <div className="min-w-0"><h3 className="font-semibold mb-3">{new Date(`${selected}T12:00:00`).toLocaleDateString(language === "sw" ? "sw-KE" : "en-KE", { weekday: "long", day: "numeric", month: "short" })}</h3>
        {!onDay(selected).length ? <p className="text-sm text-muted-foreground">{translate("No appointments on this day")}</p> : onDay(selected).map(r => <article key={r.id} className="border-b border-border py-4"><p className="text-xs font-semibold text-primary">{translate(r.status === "accepted" ? "Accepted" : "Waiting")}</p><h4 className="font-semibold mt-1 break-words">{r.listing_title}</h4><p className="text-sm text-muted-foreground mt-1">{r.guest_name}</p>{r.service_place ? <p className="text-xs text-muted-foreground mt-1 break-words">{r.service_place}</p> : null}<p className="text-xs mt-2">{r.slot_at ? new Date(r.slot_at).toLocaleTimeString("en-KE", { timeZone: "Africa/Nairobi", hour: "2-digit", minute: "2-digit" }) : translate(r.type === "short_stay" ? "Stay night" : "Time not specified")}</p></article>)}
      </div>
    </div>
  </section>;
}