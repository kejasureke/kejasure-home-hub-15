import { useEffect, useRef, useState } from "react";
import { Loader2, ShieldCheck, CheckCircle2, Clock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { translate, useLanguage } from "@/lib/language";
import { useHardwareBack } from "@/hooks/useHardwareBack";
import { isDesktopWindow } from "@/lib/desktopMode";
import { Button } from "./ui/button";
import { openSignIn } from "@/lib/guestGate";
import {
  boostProductId, hasActiveBoost, hasActiveStorePlan, launchStorePurchase, openRestorePurchases,
  subscriptionProductId, waitForServerConfirmation, canBuyInStore, STORE_ONLY_NOTICE,
} from "@/lib/storePurchases";

type Props =
  | { kind: "subscription"; role: string; planName: string; onClose: () => void }
  | { kind: "boost"; role: string; boostKind: "silver" | "gold" | "hotdeal"; planName: string; listingId: string; onClose: () => void };

type State = "starting" | "store" | "confirming" | "done" | "pending" | "error";

/** Store purchase screen for the phone app: Apple/Google take the payment, the server confirms it. */
export default function StoreCheckout(props: Props) {
  useLanguage();
  const [state, setState] = useState<State>("starting");
  const [error, setError] = useState("");
  const started = useRef(false);
  useHardwareBack(state !== "confirming", props.onClose);

  useEffect(() => {
    if (started.current || isDesktopWindow()) return;
    started.current = true;
    if (!canBuyInStore()) {
      setError(translate(STORE_ONLY_NOTICE));
      setState("error");
      return;
    }
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { props.onClose(); openSignIn(); return; }
      const since = new Date(Date.now() - 60_000);
      try {
        if (!canBuyInStore()) throw new Error(translate(STORE_ONLY_NOTICE));
        let productId: string;
        if (props.kind === "boost") {
          productId = boostProductId(props.role, props.boostKind);
          const { error: e } = await supabase.rpc("start_store_boost", { _listing_id: props.listingId, _product_id: productId });
          if (e) throw new Error(translate("This listing can't be boosted right now."));
        } else {
          productId = subscriptionProductId(props.role, props.planName);
        }
        setState("store");
        await launchStorePurchase(user.id, productId, props.kind);
        setState("confirming");
        const ok = await waitForServerConfirmation(() =>
          props.kind === "boost" ? hasActiveBoost(props.listingId, since, props.planName) : hasActiveStorePlan(user.id, since, productId));
        setState(ok ? "done" : "pending");
      } catch (e) {
        setError(e instanceof Error ? e.message : translate("Something went wrong."));
        setState("error");
      }
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const title = {
    starting: translate("Preparing purchase…"),
    store: translate("Complete the purchase in the store window"),
    confirming: translate("Confirming your purchase…"),
    done: props.kind === "boost" ? translate("Boost is live") : translate("Plan activated"),
    pending: translate("Purchase received"),
    error: translate("Purchase not started"),
  }[state];
  const body = {
    starting: "",
    store: translate("Payment is handled by the App Store or Google Play."),
    confirming: translate("This usually takes a few seconds."),
    done: props.planName,
    pending: translate("It can take a few minutes to appear. You'll get a notification when it's active."),
    error,
  }[state];

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-foreground/50 backdrop-blur-sm pt-safe">
      <div className="w-[90%] max-w-sm bg-card rounded-3xl p-6 text-center animate-scale-in">
        <div className="w-14 h-14 rounded-2xl bg-primary/10 mx-auto mb-4 flex items-center justify-center">
          {state === "done" ? <CheckCircle2 className="w-7 h-7 text-primary" />
            : state === "pending" ? <Clock className="w-7 h-7 text-accent" />
            : state === "error" ? <ShieldCheck className="w-7 h-7 text-muted-foreground" />
            : <Loader2 className="w-7 h-7 text-primary animate-spin" />}
        </div>
        <h2 className="text-lg font-bold text-foreground mb-1">{title}</h2>
        {body && <p className="text-sm text-muted-foreground mb-5">{body}</p>}
        {state !== "confirming" && state !== "starting" && (
          <Button onClick={props.onClose} className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-semibold">
            {state === "store" ? translate("Cancel") : translate("OK")}
          </Button>
        )}
        {(state === "pending" || state === "error") && canBuyInStore() && (
          <Button variant="link" onClick={openRestorePurchases} className="mt-2 w-full h-10 text-sm text-primary font-medium">{translate("Restore purchases")}</Button>
        )}
      </div>
    </div>
  );
}
