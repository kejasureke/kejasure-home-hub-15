import type { ReactNode } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useDesktopMode } from "@/lib/desktopMode";
import { translate } from "@/lib/language";

/** Phone screens remain unchanged; desktop forms use focus-managed windows. */
export default function DesktopWindow({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const desktop = useDesktopMode();
  if (!desktop) return children;
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent aria-describedby={undefined} className="desktop-window z-[100] max-w-5xl w-[calc(100%_-_2rem)] h-[calc(100dvh_-_4rem)] max-h-[880px] p-0 gap-0 overflow-hidden rounded-lg">
      <DialogTitle className="sr-only">{translate(title)}</DialogTitle>
      {children}
    </DialogContent>
  </Dialog>;
}