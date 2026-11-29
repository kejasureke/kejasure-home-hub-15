import { haptic, isDespia } from "@/lib/despia";
import { isDesktopWindow, useDesktopMode } from "@/lib/desktopMode";
import DesktopPlanNotice from "./desktop/DesktopPlanNotice";
import { useState, useEffect, useRef } from "react";
import {
  Phone, CheckCircle2, XCircle, Clock, Receipt, RefreshCw, Zap,
  ShieldCheck, AlertTriangle, ArrowLeft, X
} from "lucide-react";
import { useHardwareBack } from "@/hooks/useHardwareBack";
import { supabase } from "@/integrations/supabase/client";

/** Parse durations like "3 days", "1 month", "monthly" into days. */
function durationToDays(duration: string): number {
  const d = duration.toLowerCase();
  const n = parseInt(d, 10);
  const num = isNaN(n) ? 1 : n;
  if (d.includes("hour")) return Math.max(1, Math.ceil(num / 24));
  if (d.includes("year")) return num * 365;
  if (d.includes("month")) return num * 30;
  if (d.includes("week")) return num * 7;
  return num; // days
}

export interface MpesaPlan {
  name: string;
  price: number;
  duration: string;
  features?: string[];
  popular?: boolean;
}

interface MpesaPaymentFlowProps {
  plans: MpesaPlan[];
  selectedPlanIndex?: number;
  category: string; // e.g. "Tenant Unlock", "Landlord Plan", "Agency Plan"
  onClose: () => void;
  onSuccess?: (plan: MpesaPlan, transactionId: string) => void;
  accentColor?: string; // tailwind color class for the category
  kind?: "subscription" | "boost";
  role?: string;
  listingId?: string;
}

type PaymentState = "select" | "confirm" | "processing" | "success" | "failed";

const MpesaPaymentFlow = ({
  plans,
  selectedPlanIndex = 0,
  category,
  onClose,
  onSuccess,
  accentColor = "primary",
  kind = "subscription",
  role,
  listingId,
}: MpesaPaymentFlowProps) => {
  const [selected, setSelected] = useState(selectedPlanIndex);
  const [phone, setPhone] = useState("");
  const [state, setState] = useState<PaymentState>("select");
  const [countdown, setCountdown] = useState(90);
  const [transactionId, setTransactionId] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const paymentIdRef = useRef<string | null>(null);

  useHardwareBack(state !== "processing", onClose);

  // Countdown tick
  useEffect(() => {
    if (state !== "processing" || countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [state, countdown]);

  // Poll the backend for Safaricom's confirmation (independent of the countdown)
  useEffect(() => {
    if (state !== "processing") return;
    let done = false;
    const check = async () => {
      const pid = paymentIdRef.current;
      if (!pid || done) return null;
      const { data } = await supabase
        .from("mpesa_payments")
        .select("status, mpesa_receipt, result_desc")
        .eq("id", pid)
        .single();
      if (!data || done) return null;
      if (data.status === "success") {
        done = true;
        const receipt = data.mpesa_receipt || "Confirmed";
        setTransactionId(receipt);
        { haptic("success"); setState("success"); }
        onSuccess?.(plans[selected], receipt);
      } else if (data.status === "failed") {
        done = true;
        setErrorMsg(data.result_desc || "The M-Pesa transaction was not completed.");
        { haptic("error"); setState("failed"); }
      }
      return data.status;
    };
    const poll = setInterval(check, 3000);
    // Check right away when the user returns from the M-Pesa PIN prompt
    const onVisible = () => { if (document.visibilityState === "visible") check(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      done = true;
      clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  // Timeout: one final check before giving up
  useEffect(() => {
    if (state !== "processing" || countdown > 0) return;
    (async () => {
      const pid = paymentIdRef.current;
      if (pid) {
        const { data } = await supabase
          .from("mpesa_payments")
          .select("status, mpesa_receipt, result_desc")
          .eq("id", pid)
          .single();
        if (data?.status === "success") {
          const receipt = data.mpesa_receipt || "Confirmed";
          setTransactionId(receipt);
          { haptic("success"); setState("success"); }
          onSuccess?.(plans[selected], receipt);
          return;
        }
      }
      setErrorMsg("We didn't get a confirmation from M-Pesa in time. If money was deducted, it will reflect shortly.");
      { haptic("error"); setState("failed"); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, countdown]);

  const plan = plans[selected];

  const handlePay = () => {
    if (phone.length < 9) return;
    setState("confirm");
  };

  const sendStkPush = async () => {
    if (isDesktopWindow()) return;
    setCountdown(90);
    setState("processing");
    const { data, error } = await supabase.functions.invoke("mpesa-stk-push", {
      body: {
        kind,
        planName: plan.name,
        role,
        price: plan.price,
        durationDays: durationToDays(plan.duration),
        listingId,
        phone: `254${phone}`,
      },
    });
    if (error || !data?.paymentId) {
      // The PIN prompt often backgrounds the app and drops the reply even though
      // the push went through — look for the payment we just started before failing.
      const since = new Date(Date.now() - 3 * 60 * 1000).toISOString();
      const { data: recent } = await supabase
        .from("mpesa_payments")
        .select("id")
        .eq("plan_name", plan.name)
        .gte("created_at", since)
        .order("created_at", { ascending: false })
        .limit(1);
      if (recent?.[0]?.id) {
        paymentIdRef.current = recent[0].id;
        return;
      }
      setErrorMsg(data?.error || error?.message || "Could not reach M-Pesa. Try again.");
      { haptic("error"); setState("failed"); }
      return;
    }
    paymentIdRef.current = data.paymentId;
  };

  const handleConfirmPay = () => {
    sendStkPush();
  };

  const handleRetry = () => {
    sendStkPush();
  };

  // ====== SUCCESS STATE ======
  if (state === "success") {
    const now = new Date();
    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-foreground/50 backdrop-blur-sm" onClick={onClose}>
        <div className="w-[90%] max-w-sm bg-card rounded-3xl p-6 animate-scale-in" onClick={(e) => e.stopPropagation()}>
          <div className="flex flex-col items-center mb-5">
            <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-3 animate-[pulse_1s_ease-in-out_2]">
              <CheckCircle2 className="w-10 h-10 text-primary" />
            </div>
            <h2 className="text-xl font-extrabold text-foreground mb-1">Payment Successful!</h2>
            <p className="text-sm text-muted-foreground">{category} activated</p>
          </div>

          {/* Digital Receipt */}
          <div className="bg-secondary/50 rounded-2xl p-4 mb-4 space-y-2.5">
            <div className="flex items-center gap-2 mb-2">
              <Receipt className="w-4 h-4 text-primary" />
              <span className="text-xs font-bold text-foreground uppercase tracking-wider">Digital Receipt</span>
            </div>
            {[
              { label: "Category", value: category },
              { label: "Plan", value: `${plan.name} — ${plan.duration}` },
              { label: "Amount", value: `KES ${plan.price.toLocaleString()}` },
              { label: "Payment", value: "M-Pesa", highlight: true },
              { label: "Phone", value: `+254 ${phone}` },
              { label: "Transaction ID", value: transactionId },
              { label: "Date", value: now.toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) },
            ].map((r) => (
              <div key={r.label} className="flex justify-between text-xs">
                <span className="text-muted-foreground">{r.label}</span>
                <span className={`font-semibold ${r.highlight ? "text-primary" : "text-foreground"}`}>{r.value}</span>
              </div>
            ))}
          </div>

          {/* Renewal Reminder */}
          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-accent/10 border border-accent/20 mb-4">
            <Clock className="w-3.5 h-3.5 text-accent shrink-0" />
            <p className="text-[11px] text-muted-foreground">
              We'll send a reminder <span className="font-semibold text-accent-foreground">before expiry</span> via SMS
            </p>
          </div>

          <button
            onClick={onClose}
            className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground text-sm font-bold active:scale-[0.98] transition-transform"
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  // ====== FAILED STATE ======
  if (state === "failed") {
    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-foreground/50 backdrop-blur-sm" onClick={onClose}>
        <div className="w-[90%] max-w-sm bg-card rounded-3xl p-6 animate-scale-in" onClick={(e) => e.stopPropagation()}>
          <div className="flex flex-col items-center mb-5">
            <div className="w-20 h-20 rounded-full bg-destructive/10 flex items-center justify-center mb-3">
              <XCircle className="w-10 h-10 text-destructive" />
            </div>
            <h2 className="text-xl font-extrabold text-foreground mb-1">Payment Failed</h2>
            <p className="text-sm text-muted-foreground text-center">
              {errorMsg || "The M-Pesa transaction was not completed. This could be due to insufficient funds, timeout, or wrong PIN."}
            </p>
          </div>

          <div className="bg-destructive/5 border border-destructive/20 rounded-xl p-3 mb-4">
            <div className="flex items-center gap-2 mb-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-destructive" />
              <span className="text-xs font-bold text-destructive">Common reasons</span>
            </div>
            <ul className="space-y-1 text-[11px] text-muted-foreground ml-5 list-disc">
              <li>Insufficient M-Pesa balance</li>
              <li>Request timed out — try again</li>
              <li>Wrong M-Pesa PIN entered</li>
              <li>Daily transaction limit reached</li>
            </ul>
          </div>

          <div className="space-y-2">
            <button
              onClick={handleRetry}
              className="w-full py-3.5 rounded-xl text-sm font-bold text-white active:scale-[0.98] transition-transform flex items-center justify-center gap-2"
              style={{ background: "hsl(var(--mpesa-green))" }}
            >
              <RefreshCw className="w-4 h-4" /> Retry Payment
            </button>
            <button
              onClick={onClose}
              className="w-full py-3 rounded-xl bg-secondary text-foreground text-sm font-semibold active:scale-[0.98] transition-transform"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ====== PROCESSING STATE ======
  if (state === "processing") {
    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-foreground/50 backdrop-blur-sm">
        <div className="w-[85%] max-w-xs bg-card rounded-3xl p-8 text-center animate-scale-in">
          <div
            className="w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center"
            style={{ background: "hsl(var(--mpesa-green))" }}
          >
            <Phone className="w-7 h-7 text-white animate-[pulse_1.2s_ease-in-out_infinite]" />
          </div>
          <h3 className="text-lg font-bold text-foreground mb-2">Check your phone</h3>
          <p className="text-sm text-muted-foreground mb-1">
            M-Pesa STK push sent to
          </p>
          <p className="text-sm font-bold text-foreground mb-1">+254 {phone}</p>
          <p className="text-xs text-muted-foreground mb-4">Enter your M-Pesa PIN to complete</p>

          {/* Amount */}
          <div className="bg-secondary/50 rounded-xl p-3 mb-4">
            <p className="text-xs text-muted-foreground">Amount</p>
            <p className="text-2xl font-extrabold text-foreground">KES {plan.price.toLocaleString()}</p>
            <p className="text-[10px] text-muted-foreground">{category} — {plan.name}</p>
          </div>

          {/* Timer */}
          <div className="flex items-center justify-center gap-2 mb-2">
            <Clock className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Waiting... {countdown}s</span>
          </div>

          <div className="flex items-center justify-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-primary animate-[pulse_1s_ease-in-out_infinite]" />
            <div className="w-2 h-2 rounded-full bg-primary animate-[pulse_1s_ease-in-out_infinite]" style={{ animationDelay: "0.2s" }} />
            <div className="w-2 h-2 rounded-full bg-primary animate-[pulse_1s_ease-in-out_infinite]" style={{ animationDelay: "0.4s" }} />
          </div>
        </div>
      </div>
    );
  }

  // ====== CONFIRM STATE ======
  if (state === "confirm") {
    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-foreground/50 backdrop-blur-sm" onClick={() => setState("select")}>
        <div className="w-[90%] max-w-sm bg-card rounded-3xl p-6 animate-scale-in" onClick={(e) => e.stopPropagation()}>
          <h3 className="text-lg font-bold text-foreground text-center mb-4">Confirm Payment</h3>

          <div className="bg-secondary/50 rounded-2xl p-4 mb-4 space-y-2.5">
            {[
              { label: "Plan", value: `${plan.name} — ${plan.duration}` },
              { label: "Amount", value: `KES ${plan.price.toLocaleString()}` },
              { label: "M-Pesa Number", value: `+254 ${phone}` },
              { label: "Category", value: category },
            ].map((r) => (
              <div key={r.label} className="flex justify-between text-xs">
                <span className="text-muted-foreground">{r.label}</span>
                <span className="font-semibold text-foreground">{r.value}</span>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-primary/5 border border-primary/15 mb-4">
            <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
            <p className="text-[11px] text-muted-foreground">
              You'll receive an <span className="font-semibold text-primary">M-Pesa STK push</span> on your phone. Enter your PIN to confirm.
            </p>
          </div>

          <div className="space-y-2">
            <button
              onClick={handleConfirmPay}
              className="w-full py-3.5 rounded-xl text-sm font-bold text-white active:scale-[0.98] transition-transform flex items-center justify-center gap-2"
              style={{ background: "hsl(var(--mpesa-green))" }}
            >
              <Zap className="w-4 h-4" /> Confirm & Pay KES {plan.price.toLocaleString()}
            </button>
            <button
              onClick={() => setState("select")}
              className="w-full py-3 rounded-xl bg-secondary text-foreground text-sm font-semibold active:scale-[0.98] transition-transform"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ====== SELECT STATE ======
  return (
    <div className="fixed inset-0 z-[60] flex items-end bg-foreground/40 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full bg-card rounded-t-3xl p-5 pb-6 animate-slide-up max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="w-10 h-1 bg-muted rounded-full mx-auto" />
        </div>

        <div className="text-center mb-4">
          <h2 className="text-lg font-extrabold text-foreground mb-1">{category}</h2>
          <p className="text-xs text-muted-foreground">Select a plan and pay via M-Pesa</p>
        </div>

        {/* Plan Selection */}
        <div className="space-y-2 mb-4">
          {plans.map((p, i) => (
            <button
              key={p.name}
              onClick={() => setSelected(i)}
              className={`w-full text-left p-3.5 rounded-2xl border-2 transition-all active:scale-[0.98] relative ${
                p.popular
                  ? selected === i
                    ? "border-accent gradient-cream-gold ring-2 ring-accent/30"
                    : "border-accent/50 gradient-cream-gold"
                  : selected === i
                    ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                    : "border-border bg-card"
              }`}
            >
              {p.popular && (
                <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-accent text-[9px] font-bold text-white uppercase tracking-wider">
                  ⭐ Best Value
                </div>
              )}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    selected === i
                      ? p.popular ? "border-accent bg-accent" : "border-primary bg-primary"
                      : "border-muted-foreground/30"
                  }`}>
                    {selected === i && <CheckCircle2 className="w-3 h-3 text-white" />}
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-foreground">{p.name}</h3>
                    <p className="text-[11px] text-muted-foreground">{p.duration}</p>
                  </div>
                </div>
                <span className="text-sm font-extrabold text-primary">KES {p.price.toLocaleString()}</span>
              </div>
              {p.features && p.features.length > 0 && (
                <div className="mt-2 ml-8 space-y-0.5">
                  {p.features.map((f) => (
                    <p key={f} className="text-[10px] text-muted-foreground flex items-center gap-1">
                      <CheckCircle2 className="w-2.5 h-2.5 text-primary shrink-0" /> {f}
                    </p>
                  ))}
                </div>
              )}
            </button>
          ))}
        </div>

        {/* Phone Input */}
        <div className="mb-4">
          <label className="text-[11px] font-semibold text-foreground mb-1.5 block">M-Pesa Number</label>
          <div className="flex items-center gap-2 p-3 rounded-xl bg-secondary/50 border border-border">
            <span className="text-xs font-semibold text-muted-foreground shrink-0">🇰🇪 +254</span>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 9))}
              placeholder="7XX XXX XXX"
              className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
              maxLength={9}
            />
          </div>
        </div>

        {/* CTA */}
        <button
          onClick={handlePay}
          disabled={phone.length < 9}
          className="w-full py-4 rounded-xl text-sm font-bold text-white active:scale-[0.98] transition-all mb-2 disabled:opacity-40 flex items-center justify-center gap-2"
          style={{ background: phone.length >= 9 ? "hsl(var(--mpesa-green))" : undefined }}
        >
          <Zap className="w-4 h-4" />
          Pay KES {plan.price.toLocaleString()} with M-Pesa
        </button>
        <p className="text-center text-[10px] text-muted-foreground">
          Instant activation · Secure M-Pesa · Safaricom
        </p>
      </div>
    </div>
  );
};

// Inside the store apps (Despia) and on desktop, no M-Pesa purchase of digital features is offered,
// to follow App Store / Google Play payment rules. No outside link or price is shown.
const StoreSafePaymentFlow = (props: MpesaPaymentFlowProps) => {
  const desktop = useDesktopMode();
  const blocked = isDespia() || desktop;
  useHardwareBack(blocked, props.onClose);
  if (desktop) return <DesktopPlanNotice onClose={props.onClose} />;
  if (!blocked) return <MpesaPaymentFlow {...props} />;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-foreground/50 backdrop-blur-sm" onClick={props.onClose}>
      <div className="w-[90%] max-w-sm bg-card rounded-3xl p-6 animate-scale-in text-center" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-bold text-foreground mb-2">Not available in this app</h2>
        <p className="text-sm text-muted-foreground mb-5">This upgrade can't be bought in the app. Any plan already on your account works here.</p>
        <button onClick={props.onClose} className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-semibold">OK</button>
      </div>
    </div>
  );
};

export default StoreSafePaymentFlow;