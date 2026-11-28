import { useState } from "react";
import { Ban } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { haptic } from "@/lib/despia";
import { blockOwnerOfListing } from "@/lib/blocks";
import { translate } from "@/lib/language";
import { Button } from "@/components/ui/button";

interface Props { listingId: string; name: string; label: string; onBlocked?: () => void; small?: boolean }

const BlockUserButton = ({ listingId, name, label, onBlocked, small }: Props) => {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const block = async () => {
    setBusy(true);
    const err = await blockOwnerOfListing(listingId);
    setBusy(false);
    setConfirm(false);
    if (err) { toast({ title: translate(err), variant: "destructive" }); return; }
    haptic("success");
    toast({ title: translate("User blocked"), description: translate("You won't see their listings, and you can't message or request each other. Unblock any time in Settings.") });
    onBlocked?.();
  };
  return (
    <>
      <button onClick={() => setConfirm(true)} className={`flex items-center gap-${small ? "1" : "2"} ${small ? "text-[10px]" : "text-xs py-2"} text-destructive/70 hover:text-destructive transition-colors`}>
        <Ban className={small ? "w-3 h-3" : "w-3.5 h-3.5"} />{translate(label)}
      </button>
      {confirm && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-foreground/40 backdrop-blur-sm" onClick={() => setConfirm(false)}>
          <div className="w-[90%] max-w-sm bg-card rounded-3xl p-6 text-center" onClick={(e) => e.stopPropagation()}>
            <Ban className="w-10 h-10 text-destructive mx-auto mb-2" />
            <h3 className="text-lg font-bold mb-1">{translate("Block")} {name}?</h3>
            <p className="text-sm text-muted-foreground mb-5">{translate("Their listings will be hidden from you, and neither of you can message or send requests to the other.")}</p>
            <Button variant="destructive" className="w-full mb-2" disabled={busy} onClick={block}>{translate("Block")}</Button>
            <Button variant="ghost" className="w-full" onClick={() => setConfirm(false)}>{translate("Cancel")}</Button>
          </div>
        </div>
      )}
    </>
  );
};
export default BlockUserButton;
