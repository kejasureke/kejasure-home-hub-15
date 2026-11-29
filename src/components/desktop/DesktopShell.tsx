import { useState, type ReactNode } from "react";
import { Home, Search, MessageCircle, User, Heart, LayoutDashboard, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { translate, useLanguage } from "@/lib/language";
import logoIcon from "@/assets/logo-icon-green.png";
import DesktopFrame from "./DesktopFrame";
import { Button } from "@/components/ui/button";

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
    { id: "home", icon: Home, label: "Home" },
    ...(showDashboard ? [{ id: "dashboard", icon: LayoutDashboard, label: "Workspace" }] : []),
    { id: "search", icon: Search, label: "Search" },
    { id: "favorites", icon: Heart, label: "Saved" },
    { id: "chats", icon: MessageCircle, label: "Chats" },
    { id: "profile", icon: User, label: "Profile" },
  ];
  const badge = (id: string) => (id === "chats" ? chatBadge : id === "profile" ? profileBadge : 0);

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-background">
      {!open && (
        <aside className="w-16 shrink-0 bg-background border-r border-border flex flex-col items-center pt-safe-compact">
          <Button variant="ghost" size="icon" onClick={() => toggle(true)}
            aria-label={translate("Show menu")} title={translate("Show menu")}
            className="shrink-0 text-foreground">
            <PanelLeftOpen />
          </Button>
        </aside>
      )}
      {open && <aside className="w-56 xl:w-64 shrink-0 bg-background flex flex-col">
        <div className="flex items-center gap-3 px-4 xl:px-6 py-6">
          <img src={logoIcon} alt="" className="w-9 h-9 object-contain" />
          <div className="min-w-0">
            <p className="font-bold text-foreground leading-tight">KejaSure</p>
            <p className="text-[11px] text-muted-foreground whitespace-nowrap">Pata Keja, Be Sure.</p>
          </div>
          <button onClick={() => toggle(false)} aria-label="Hide menu" title="Hide menu"
            className="ml-auto w-8 h-8 shrink-0 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground">
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>
        <nav className="flex-1 px-3 space-y-1">
          {tabs.map((t) => {
            const active = activeTab === t.id;
            const b = badge(t.id);
            return (
              <button
                key={t.id}
                onClick={() => onTabChange(t.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <t.icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.8} />
                <span className="flex-1 text-left">{translate(t.label)}</span>
                {b > 0 && (
                  <span className="min-w-[20px] h-5 rounded-full bg-accent text-accent-foreground text-[11px] font-bold flex items-center justify-center px-1.5">
                    {b > 99 ? "99+" : b}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
        <p className="px-6 py-5 text-[11px] text-muted-foreground">Kenya's Trusted Rental Marketplace</p>
      </aside>}
      <main className="flex-1 min-w-0 w-full">
        <DesktopFrame className="w-full bg-background">{children}</DesktopFrame>
      </main>
    </div>
  );
};

export default DesktopShell;
