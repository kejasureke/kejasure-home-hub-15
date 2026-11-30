import { translate, useLanguage } from "@/lib/language";
import { useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Crown, Check, ShieldCheck, Zap, Star, MapPin, Phone, MessageCircle, BarChart3, Bell, Heart, SlidersHorizontal, TrendingUp, Sparkles, Receipt, Clock } from "lucide-react";
import { useOverlayClose } from "@/hooks/useOverlayClose";
import { useHardwareBack } from "@/hooks/useHardwareBack";
import { Button } from "./ui/button";
import { toast } from "@/hooks/use-toast";
import MpesaPaymentFlow from "./MpesaPaymentFlow";
import { isDesktopWindow, useDesktopMode } from "@/lib/desktopMode";
import DesktopPlanNotice from "./desktop/DesktopPlanNotice";
import StoreCheckout from "./StoreCheckout";
import { canBuyInStore, openRestorePurchases } from "@/lib/storePurchases";

interface SubscriptionPlansProps {
  onBack: () => void;
  currentRole?: string;
}

const tenantPlans = [
  {
    name: "24 Hours",
    price: 30,
    duration: "",
    features: ["Exact map pin location", "Full landlord phone number", "In-app chat access", "Direct service contact", "Short stay booking confirmation"],
    notIncluded: ["Unlimited favorites", "Advanced filters", "Verified featured listings first"],
    current: false,
  },
  {
    name: "3 Days",
    price: 50,
    duration: "",
    features: ["Everything in 24 Hours", "Unlimited favorites", "Advanced filters", "Priority county alerts", "Verified featured listings first"],
    notIncluded: ["Price drop alerts"],
    popular: true,
    current: false,
  },
  {
    name: "7 Days",
    price: 100,
    duration: "",
    features: ["Everything in 3 Days", "Price drop alerts", "Neighborhood safety scores", "Verified-only feed", "Priority support"],
    notIncluded: [],
    current: false,
  },
];

const landlordPlans = [
  {
    name: "Free",
    price: 0,
    duration: " forever",
    features: ["1 active listing", "Chat with tenants once a booking is accepted", "Standard placement", "Basic profile"],
    notIncluded: ["Boosts", "Analytics", "Featured placement"],
    current: false,
  },
  {
    name: "Pro",
    price: 750,
    duration: "/month",
    features: ["5 active listings", "Residential rentals", "Basic analytics", "Priority chat replies", "1 monthly boost"],
    notIncluded: ["Commercial premises", "Corporate stays"],
    popular: true,
    current: false,
  },
  {
    name: "Premium",
    price: 1450,
    duration: "/month",
    features: ["15 active listings", "Residential + ✨ Commercial premises", "✨ Corporate stays (NGO/expat)", "Full owner analytics", "2 monthly boosts", "Featured placement"],
    notIncluded: [],
    current: false,
  },
];

const agencyPlans = [
  {
    name: "Free",
    price: 0,
    duration: " forever",
    features: ["1 active listing", "Chat with tenants once a booking is accepted", "Standard placement", "Basic profile"],
    notIncluded: ["Boosts", "Analytics", "Featured placement"],
    current: false,
  },
  {
    name: "Growth",
    price: 1950,
    duration: "/month",
    features: ["5 agent accounts", "50 listings", "Agency-branded profile", "Lead inbox & basic CRM", "Bulk listing upload", "2 monthly boosts"],
    notIncluded: ["Commercial premises", "Corporate stays", "White label"],
    popular: true,
    current: false,
  },
  {
    name: "Enterprise",
    price: 4950,
    duration: "/month",
    features: ["Unlimited agents", "Unlimited listings", "✨ Commercial premises", "✨ Corporate stays (NGO/expat)", "Full CRM + lead routing", "White-label branding", "5 monthly boosts", "Priority support"],
    notIncluded: [],
    current: false,
  },
];

const stayHostPlans = [
  {
    name: "Free",
    price: 0,
    duration: " forever",
    features: ["1 active listing", "Chat with tenants once a booking is accepted", "Standard placement", "Basic profile"],
    notIncluded: ["Boosts", "Analytics", "Featured placement"],
    current: false,
  },
  {
    name: "Pro",
    price: 850,
    duration: "/month",
    features: ["10 stay listings", "Short stays only", "Full calendar sync", "Priority chat", "Booking analytics", "2 monthly boosts"],
    notIncluded: ["Corporate stays", "Smart pricing"],
    popular: true,
    current: false,
  },
  {
    name: "Premium",
    price: 2450,
    duration: "/month",
    features: ["Unlimited listings", "✨ Corporate stays (NGO/expat)", "Smart pricing AI", "Featured stays", "County heatmaps", "5 monthly boosts", "Priority support"],
    notIncluded: [],
    current: false,
  },
];

const serviceProviderPlans = [
  {
    name: "Free",
    price: 0,
    duration: " forever",
    features: ["1 service listing", "Chat with clients once a booking is accepted", "Standard placement", "Basic profile"],
    notIncluded: ["Boosts", "Analytics", "Featured placement"],
    current: false,
  },
  {
    name: "Pro",
    price: 300,
    duration: "/month",
    features: ["3 service listings", "Unlimited bookings", "Priority chat", "Portfolio gallery", "Client reviews showcase"],
    notIncluded: ["Team members", "CRM tools"],
    popular: true,
    current: false,
  },
  {
    name: "Business",
    price: 1500,
    duration: "/month",
    features: ["Unlimited service listings", "Team members", "CRM tools", "County analytics", "Featured profile", "Priority support"],
    notIncluded: [],
    current: false,
  },
];

const getPlansForRole = (role: string) => {
  switch (role) {
    case "landlord": return { plans: landlordPlans, label: "Landlord" };
    case "agency": return { plans: agencyPlans, label: "Agency" };
    case "stayhost": return { plans: stayHostPlans, label: "Stay Host" };
    case "serviceprovider": return { plans: serviceProviderPlans, label: "Service Provider" };
    default: return { plans: tenantPlans, label: "Tenant" };
  }
};

const SubscriptionPlans = ({ onBack, currentRole }: SubscriptionPlansProps) => {
  useLanguage();
  const { closing, triggerClose } = useOverlayClose(onBack);
  const role = currentRole || localStorage.getItem("kejasure_role") || "tenant";
  const { plans, label } = getPlansForRole(role);
  const [selectedPlan, setSelectedPlan] = useState(() => plans.findIndex(p => p.popular) ?? 1);
  const [showPayment, setShowPayment] = useState(false);
  useHardwareBack(!showPayment, triggerClose);

  const handleSubscriptionSuccess = async (plan: { name: string; price: number; duration: string }, transactionId: string) => {
    if (isDesktopWindow()) return;
    try {
      await import("@/integrations/supabase/actions").then(async ({ createSubscription, recordPayment }) => {
        await createSubscription({
          plan_id: null,
          plan_name: plan.name,
          role: role as any,
          price: plan.price,
          duration: plan.duration || "",
          auto_renew: false,
          currency: "KES",
          metadata: { transaction_id: transactionId, category: `${label} Subscription` },
        });
        await recordPayment({
          subscription_id: null,
          amount: plan.price,
          currency: "KES",
          method: "M-Pesa",
          status: "completed",
          transaction_id: transactionId,
          metadata: { plan: plan.name, category: `${label} Subscription` },
        });
      });
    } catch (error) {
      console.error(error);
      toast({
        title: "Subscription saved locally",
        description: "Payment succeeded, but saving the subscription to the server failed.",
        variant: "destructive",
      });
    }
  };

  const mpesaPlans = plans.filter(p => p.price > 0).map(p => ({
    name: p.name,
    price: p.price,
    // Tenant passes are named by their length ("24 Hours", "3 Days", "7 Days")
    duration: p.duration || (/hour|day|week/i.test(p.name) ? p.name : "/month"),
    features: p.features.slice(0, 4),
    current: p.current,
  }));

  if (label === "Tenant") {
    return (
      <div className={`fixed inset-0 z-[60] bg-background overflow-y-auto overscroll-contain ${closing ? "animate-slide-down" : "animate-slide-up"}`}>
        <div className="sticky top-0 z-20 gradient-premium px-4 pt-safe-compact pb-3 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={triggerClose} aria-label={translate("Back")} className="text-accent-foreground shrink-0">
            <ArrowLeft className="w-5 h-5 text-accent-foreground" />
          </Button>
          <h1 className="text-lg font-bold text-accent-foreground">{translate("Subscription Plans")}</h1>
        </div>
        <div className="px-6 py-12 text-center">
          <Crown className="w-12 h-12 text-primary mx-auto mb-4" />
          <h2 className="text-xl font-extrabold mb-2">{translate("KejaSure is free for tenants")}</h2>
          <p className="text-sm text-muted-foreground">{translate("Browse, chat and request viewings at no cost. Contacts unlock once your booking is accepted.")}</p>
        </div>
      </div>
    );
  }

  if (showPayment && canBuyInStore()) {
    return <StoreCheckout kind="subscription" role={role} planName={plans[selectedPlan].name} onClose={() => setShowPayment(false)} />;
  }

  if (showPayment) {
    return (
      <MpesaPaymentFlow
        plans={mpesaPlans}
        selectedPlanIndex={Math.max(0, selectedPlan - (plans[0].price === 0 ? 1 : 0))}
        category={`${label} Subscription`}
        role={role}
        onClose={() => setShowPayment(false)}
        onSuccess={handleSubscriptionSuccess}
      />
    );
  }

  return (
    <div className={`fixed inset-0 z-[60] bg-background overflow-y-auto overscroll-contain ${closing ? "animate-slide-down" : "animate-slide-up"}`}>
      {/* Header */}
      <div className="sticky top-0 z-20 gradient-premium px-4 pt-safe-compact pb-3 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={triggerClose} aria-label={translate("Back")} className="text-accent-foreground shrink-0">
            <ArrowLeft className="w-5 h-5 text-accent-foreground" />
          </Button>
          <h1 className="text-lg font-bold text-accent-foreground">{translate("Subscription Plans")}</h1>
      </div>
      <div className="gradient-premium px-4 pt-4 pb-8">
        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-sm mx-auto flex items-center justify-center mb-3">
            <Crown className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-xl font-extrabold text-white mb-1">{translate("Choose Your Plan")}</h2>
          <p className="text-sm text-white/80">{translate(label)} plans tailored for you</p>
        </div>
      </div>

      <div className="px-4 -mt-4 pb-32 safe-bottom">
        {/* Trust banner */}
        <div className="flex items-center gap-2 p-3 rounded-xl bg-card card-shadow mb-4">
          <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
          <p className="text-[11px] text-muted-foreground">
            <span className="font-semibold text-foreground">{translate("Cancel anytime.")}</span> {translate("No hidden fees.")} </p>
        </div>

        {/* Plan Cards */}
        <div className="space-y-3 mb-6">
          {plans.map((plan, i) => (
            <button
              key={translate(plan.name)}
              onClick={() => setSelectedPlan(i)}
              className={`w-full text-left p-4 rounded-2xl border-2 transition-all active:scale-[0.98] relative ${
                plan.popular
                  ? selectedPlan === i
                    ? "border-accent bg-accent/10 dark:bg-accent/20 card-shadow-hover ring-2 ring-accent/30"
                    : "border-accent/50 bg-accent/5 dark:bg-accent/10"
                  : selectedPlan === i
                    ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                    : "border-border bg-card"
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-accent text-[9px] font-bold text-white uppercase tracking-wider whitespace-nowrap">
                  {translate("⭐ Best Value")} </div>
              )}
              {plan.current && (
                <div className="absolute -top-2.5 right-4 px-3 py-0.5 rounded-full bg-primary text-[9px] font-bold text-primary-foreground uppercase tracking-wider">
                  {translate("Current")} </div>
              )}

              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    selectedPlan === i
                      ? plan.popular ? "border-accent bg-accent" : "border-primary bg-primary"
                      : "border-muted-foreground/30"
                  }`}>
                    {selectedPlan === i && <Check className="w-3 h-3 text-white" />}
                  </div>
                   <div>
                    <h3 className="text-lg font-extrabold text-foreground">{translate(plan.name)}</h3>
                    {(plan as any).badge && (
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                        (plan as any).badge === "Business" ? "bg-accent/15 text-accent-foreground" : "bg-primary/10 text-primary"
                      }`}>{(plan as any).badge}</span>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  {plan.price === 0 ? (
                    <span className="text-lg font-extrabold text-foreground">{translate("Free")}</span>
                  ) : (
                    <>
                      <span className="text-lg font-extrabold text-foreground">KES {plan.price.toLocaleString()}</span>
                      <span className="text-xs text-muted-foreground">{translate(plan.duration)}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                {plan.features.map((f) => (
                  <div key={translate(f)} className="flex items-center gap-2 text-xs">
                    <Check className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span className="text-foreground">{translate(f)}</span>
                  </div>
                ))}
                {plan.notIncluded?.map((f) => (
                  <div key={translate(f)} className="flex items-center gap-2 text-xs opacity-40">
                    <span className="w-3.5 h-3.5 shrink-0 text-center">—</span>
                    <span className="text-muted-foreground line-through">{translate(f)}</span>
                  </div>
                ))}
              </div>
            </button>
          ))}
        </div>

        {/* CTA */}
        {plans[selectedPlan]?.price > 0 && (
          <section className="mb-4 space-y-2 text-xs text-muted-foreground" aria-label={translate("Subscription terms")}>
            <h3 className="font-semibold text-foreground">
              {translate(plans[selectedPlan].name)} · KES {plans[selectedPlan].price.toLocaleString()} / {translate("1 month")}
            </h3>
            {canBuyInStore() ? (
              <>
                <p>{translate("Payment is charged to your Apple or Google account. The store shows the final price before you confirm.")}</p>
                <p>{translate("This subscription automatically renews every month unless you cancel at least 24 hours before the current period ends. Your store account is charged for renewal within 24 hours before the period ends.")}</p>
                <p>{translate("Cancel or manage renewal in your Apple account subscriptions or Google Play subscriptions. Deleting KejaSure does not cancel your subscription. Access continues until the paid period ends.")}</p>
              </>
            ) : (
              <p>{translate("This payment buys one month of access and does not renew automatically. Access ends when the paid period expires.")}</p>
            )}
            <div className="flex flex-wrap gap-x-4">
              <Button asChild variant="link" className="h-auto p-0 text-xs"><a href="/terms" target="_blank" rel="noopener noreferrer">{translate("Terms of Service")}</a></Button>
              <Button asChild variant="link" className="h-auto p-0 text-xs"><a href="/privacy" target="_blank" rel="noopener noreferrer">{translate("Privacy Policy")}</a></Button>
            </div>
          </section>
        )}
        <Button
          onClick={() => {
            if (plans[selectedPlan].price === 0) {
              toast({ title: translate("You're on the Free plan"), description: translate("Free forever — upgrade anytime for more listings and boosts.") });
              return;
            }
            setShowPayment(true);
          }}
          className="w-full h-auto min-h-12 py-4 whitespace-normal gradient-trust text-sm font-bold text-primary-foreground active:scale-[0.98] transition-transform gap-2 mb-3"
        >
          <Zap className="w-4 h-4" />
          {plans[selectedPlan].price === 0
            ? translate("Continue on Free")
            : `${translate("Subscribe")} — KES ${plans[selectedPlan].price.toLocaleString()}${translate(plans[selectedPlan].duration)}`}
        </Button>

        <p className="text-center text-[10px] text-muted-foreground">
          {translate("Cancel anytime")} </p>
        {canBuyInStore() && (
          <Button variant="link" onClick={openRestorePurchases} className="w-full mt-2 text-xs font-medium">{translate("Restore purchases")}</Button>
        )}
      </div>
    </div>
  );
};

export default function PlatformSubscriptionPlans(props: SubscriptionPlansProps) {
  const desktop = useDesktopMode();
  return desktop ? <DesktopPlanNotice onClose={props.onBack} /> : createPortal(<SubscriptionPlans {...props} />, document.body);
}
