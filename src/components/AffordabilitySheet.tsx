import { useState } from "react";
import { translate, useLanguage } from "@/lib/language";
import { AFFORDABLE_SHARE, affordableRange, moveInEstimate } from "@/lib/rentalSignals";

const kes = (n: number) => `KES ${new Intl.NumberFormat("en-KE").format(n)}`;

/** Pay-based rent guide. Nothing is saved or sent; it only sets the price filter when applied. */
const AffordabilitySheet = ({ onClose, onApply }: { onClose: () => void; onApply: (maxRent: number) => void }) => {
  useLanguage();
  const [pay, setPay] = useState("");
  const [other, setOther] = useState("");
  const range = affordableRange(Number(pay), Number(other));
  return (
    <div className="fixed inset-0 z-[60] flex items-end bg-foreground/30 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-label={translate("What can I afford?")} className="w-full bg-card rounded-t-3xl p-5 pb-28 animate-slide-up" onClick={(e) => e.stopPropagation()}>
        <div className="w-10 h-1 bg-muted rounded-full mx-auto mb-3" />
        <h3 className="text-base font-bold">{translate("What can I afford?")}</h3>
        <p className="text-xs text-muted-foreground mt-1 mb-4">{translate("A common guide is to keep rent to about a third of your take-home pay. Nothing you type here is saved.")}</p>
        <label className="text-xs font-semibold text-muted-foreground block mb-1.5" htmlFor="afford-pay">{translate("Monthly take-home pay (KES)")}</label>
        <input id="afford-pay" inputMode="numeric" value={pay} onChange={(e) => setPay(e.target.value.replace(/\D/g, ""))} placeholder="e.g. 45000" className="w-full px-3 py-3 rounded-xl bg-secondary text-sm outline-none focus:ring-2 focus:ring-primary/30 mb-3" />
        <label className="text-xs font-semibold text-muted-foreground block mb-1.5" htmlFor="afford-other">{translate("Other fixed monthly costs (KES, optional)")}</label>
        <input id="afford-other" inputMode="numeric" value={other} onChange={(e) => setOther(e.target.value.replace(/\D/g, ""))} placeholder="e.g. loans, school fees" className="w-full px-3 py-3 rounded-xl bg-secondary text-sm outline-none focus:ring-2 focus:ring-primary/30" />
        {range.max > 0 && (
          <div className="mt-4 p-4 rounded-2xl bg-trust/10" data-testid="afford-result">
            <p className="text-[11px] text-muted-foreground">{translate("Suggested rent")}</p>
            <p className="text-lg font-extrabold text-trust">{kes(range.min)} – {kes(range.max)}</p>
            <p className="text-[11px] text-muted-foreground mt-1">{translate("Plan for about {amount} to move in (deposit + first month).").replace("{amount}", kes(moveInEstimate(range.max)))}</p>
            <p className="text-[10px] text-muted-foreground mt-1">{translate("Guide only, based on {pct}% of pay.").replace("{pct}", String(AFFORDABLE_SHARE * 100))}</p>
          </div>
        )}
        <button disabled={range.max <= 0} onClick={() => onApply(range.max)} className="w-full mt-4 py-3.5 rounded-xl gradient-trust text-sm font-semibold text-primary-foreground disabled:opacity-50">
          {translate("Show homes in my range")}
        </button>
      </div>
    </div>
  );
};
export default AffordabilitySheet;
