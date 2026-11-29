import { useState, type ReactNode } from "react";
import { Home, Search, MessageCircle, User, Heart, LayoutDashboard, PanelLeftClose, PanelLeftOpen, List, CalendarDays, FileChartColumn } from "lucide-react";
import { translate, useLanguage } from "@/lib/language";
import logoIcon from "@/assets/logo-icon-green.png";
import DesktopFrame from "./DesktopFrame";
import { Button } from "@/components/ui/button";
import { workspaceSections } from "@/lib/workspaceNavigation";

interface Props {
  activeTab: string;
  onTabChange: (tab: string) => void;
  chatBadge?: number;
  profileBadge?: number;
  showDashboard?: boolean;
  children: ReactNode;
}

const DesktopShell = ({ activeTab, onTabChange, chatBadge = 0, profileBadge = 0, showDashboard = false, children }: Props) => {
  useLanguage();
  const [open, setOpen] = useState(() => localStorage.getItem("kejasure_sidebar") !== "closed");
  const toggle = (v: boolean) => { setOpen(v); localStorage.setItem("kejasure_sidebar", v ? "open" : "closed"); };
  const tabs = [
    ...(showDashboard ? [
      { id: "dashboard", icon: LayoutDashboard, label: "Workspace" },
      ...workspaceSections.map(s => ({ ...s, icon: s.section === "listings" ? List : s.section === "inbox" ? MessageCircle : s.section === "calendar" ? CalendarDays : FileChartColumn })),
    ] : []),
    { id: "home", icon: Home, label: "Home" },
    { id: "search", icon: Search, label: "Search" },
    { id: "favorites", icon: Heart, label: "Saved" },
    ...(!showDashboard ? [{ id: "chats", icon: MessageCircle, label: "Inbox" }] : []),
    { id: "profile", icon: User, label: "Profile" },
  ];
  const badge = (id: string) => (id === "chats" || id === "workspace-inbox" ? chatBadge : id === "profile" ? profileBadge : 0);

  return (
    <div className="desktop-shell flex h-dvh w-full overflow-hidden bg-background">
      <aside aria-label={translate("Main navigation")} className={`${open ? "w-48 xl:w-56" : "w-14"} shrink-0 bg-sidebar border-r border-sidebar-border flex flex-col`}>
        <div className={`flex items-center gap-2 pt-safe-compact pb-3 ${open ? "px-3" : "px-2 justify-center"}`}>
          {open && <img src={logoIcon} alt="" className="w-8 h-8 object-contain" />}
          {open && <div className="min-w-0">
            <p className="font-bold text-foreground leading-tight">KejaSure</p>
          </div>}
          <Button variant="ghost" size="icon" onClick={() => toggle(!open)} aria-label={translate(open ? "Hide menu" : "Show menu")} title={translate(open ? "Hide menu" : "Show menu")} className="ml-auto w-8 h-8 shrink-0 rounded-md text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground">
            {open ? <PanelLeftClose /> : <PanelLeftOpen />}
          </Button>
        </div>
        <nav aria-label={translate("Workspace sections")} className={`flex-1 overflow-y-auto space-y-1 py-3 ${open ? "px-2" : "px-1.5"}`}>
          {tabs.map((t) => {
            const active = activeTab === t.id;
            const b = badge(t.id);
            return (
              <Button variant="ghost"
                key={t.id}
                aria-label={translate(t.label)} title={translate(t.label)} aria-current={active ? "page" : undefined}
                onClick={() => onTabChange(t.id)}
                className={`w-full h-9 flex items-center gap-2.5 rounded-md text-sm font-medium transition-colors ${open ? "px-3 justify-start" : "px-0 justify-center"} ${
                  active ? "bg-sidebar-accent text-sidebar-primary" : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground"
                }`}
              >
                <t.icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.8} />
                {open && <span className="flex-1 text-left">{translate(t.label)}</span>}
                {open && b > 0 && (
                  <span className="min-w-[20px] h-5 rounded-full bg-accent text-accent-foreground text-[11px] font-bold flex items-center justify-center px-1.5">
                    {b > 99 ? "99+" : b}
                  </span>
                )}
              </Button>
            );
          })}
        </nav>
        {open && <p className="px-4 py-4 text-[11px] text-muted-foreground border-t border-sidebar-border">Pata Keja, Be Sure.</p>}
      </aside>
      <main className="flex-1 min-w-0 w-full flex flex-col">
        <div className="shrink-0 border-b border-border bg-card px-4 pt-safe-compact pb-3 text-sm font-medium">{translate(tabs.find(t => t.id === activeTab)?.label ?? "Workspace")}</div>
        <div className="flex-1 min-h-0"><DesktopFrame className="w-full bg-background">{children}</DesktopFrame></div>
        <footer className="shrink-0 border-t border-border px-4 py-2 text-[11px] text-muted-foreground">{translate("KejaSure does not collect rent or deposits.")}</footer>
      </main>
    </div>
  );
};

export default DesktopShell;
