import { X, Clock, MessageCircle, Lock, Loader2, CheckCircle2, Phone, ShieldCheck, CalendarIcon, MapPin, Star, Send } from "lucide-react";
import { pushGlobalAlert } from "@/hooks/useInAppNotifications";
import { useState, useEffect, useCallback } from "react";
import { format } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { ServiceProvider } from "@/data/mockData";
import { usePaidAccess } from "@/hooks/usePaidAccess";
import ContactLockNotice from "./ContactLockNotice";
import { serviceRequestCopy, unlockLine } from "@/lib/requestCopy";
import { translate, useLanguage } from "@/lib/language";
import { supabase } from "@/integrations/supabase/client";
import { bookingsApi } from "@/lib/backend";
import { isLiveListingId } from "@/lib/liveListings";
import { useBookings } from "@/hooks/useBookings";
import { closeReasonLabel, fetchListingAvailability, formatClock, requestErrorMessage, slotMs } from "@/lib/availability";

interface ServiceBookingModalProps {
  provider: ServiceProvider;
  onClose: () => void;
  onChat: () => void;
}

type BookingStep = "details" | "confirm" | "submitting" | "pending" | "accepted" | "declined" | "review" | "reviewed";

const timeSlots = ["8:00 AM", "9:00 AM", "10:00 AM", "11:00 AM", "12:00 PM", "2:00 PM", "3:00 PM", "4:00 PM", "5:00 PM"];

const ServiceBookingModal = ({ provider, onClose, onChat }: ServiceBookingModalProps) => {
  useLanguage();
  const { hasActivePlan, loading: planLoading } = usePaidAccess();
  const copy = serviceRequestCopy(provider);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [selectedTime, setSelectedTime] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [step, setStep] = useState<BookingStep>("details");
  const [reviewRating, setReviewRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [submitProgress, setSubmitProgress] = useState(0);
  const [submitStep, setSubmitStep] = useState(0);

  const submitSteps = ["Checking your request details...", "Finding available slot...", "Sending request to provider..."];
  const isLive = isLiveListingId(provider.id);
  const { addBooking, updateBooking } = useBookings();
  const [fullSlots, setFullSlots] = useState<Set<number>>(new Set());
  const [sendError, setSendError] = useState<string | null>(null);
  const [remoteId, setRemoteId] = useState<string | null>(null);
  const [localId, setLocalId] = useState<string | null>(null);
  const [closedReason, setClosedReason] = useState<string | null>(null);

  // Times where every one of the provider's job slots is already taken
  const loadSlots = useCallback(() => {
    if (isLive) fetchListingAvailability(provider.id).then((a) => setFullSlots(a.fullSlots));
  }, [isLive, provider.id]);
  useEffect(loadSlots, [loadSlots]);

  const dayISO = selectedDate ? format(selectedDate, "yyyy-MM-dd") : "";
  const slotState = (t: string): "open" | "full" | "past" => {
    if (!dayISO) return "open";
    const ms = slotMs(dayISO, t);
    if (ms < Date.now() + 30 * 60 * 1000) return "past";
    return fullSlots.has(ms) ? "full" : "open";
  };

  // Submitting animation (runs while the real request is being sent)
  useEffect(() => {
    if (step !== "submitting") return;
    setSubmitProgress(0);
    setSubmitStep(0);
    const progressTimer = setInterval(() => setSubmitProgress((p) => Math.min(p + 5, 95)), 90);
    const stepTimer = setInterval(() => setSubmitStep((s) => Math.min(s + 1, submitSteps.length - 1)), 700);
    return () => { clearInterval(progressTimer); clearInterval(stepTimer); };
  }, [step]);

  const sendRequest = async () => {
    if (!hasActivePlan || planLoading || !selectedDate || !selectedTime) return;
    setSendError(null);
    if (!isLive) {
      setSendError(translate("This is a sample provider. Requests open on live providers who joined KejaSure."));
      return;
    }
    setStep("submitting");
    const { data, error } = await bookingsApi.create({
      listing_id: provider.id,
      type: "service",
      check_in: dayISO,
      check_out: null,
      guests: null,
      message: `Preferred time: ${selectedTime}`,
      total_kes: null,
    });
    if (error || !data) {
      const { code, message } = requestErrorMessage(error?.message);
      setSendError(message);
      if (code === "SLOT_FULL") { loadSlots(); setSelectedTime(""); setStep("details"); }
      else setStep("confirm");
      return;
    }
    const b = addBooking({
      propertyId: provider.id,
      propertyTitle: provider.name,
      propertyImage: "/placeholder.svg",
      estate: location.trim(),
      county: provider.areaServed,
      kind: "service",
      date: dayISO,
      time: selectedTime,
      landlordName: provider.name,
      responseTime: provider.responseSpeed,
      remoteId: data.id,
    });
    setLocalId(b.id);
    setRemoteId(data.id);
    if (navigator.vibrate) navigator.vibrate([50, 30, 100]);
    setStep("pending");
    pushGlobalAlert({
      type: "booking",
      title: "Request sent",
      body: `Your request to ${provider.name} for ${format(selectedDate, "MMM d")} at ${selectedTime} was sent. It closes in 2 hours if there's no reply.`,
      action: "open-dashboard",
    });
  };

  // Follow the provider's real reply
  useEffect(() => {
    if (!remoteId || step !== "pending") return;
    let alive = true;
    const check = async () => {
      const { data } = await supabase.from("bookings").select("status, close_reason").eq("id", remoteId).maybeSingle();
      if (!alive || !data) return;
      if (data.status === "accepted" || data.status === "completed") {
        if (localId) updateBooking(localId, { status: "accepted" });
        setStep("accepted");
      } else if (data.status === "declined" || data.status === "cancelled") {
        if (localId) updateBooking(localId, { status: data.status, closeReason: data.close_reason ?? undefined });
        setClosedReason(data.close_reason ?? null);
        setStep("declined");
      }
    };
    check();
    const t = setInterval(check, 8000);
    return () => { alive = false; clearInterval(t); };
  }, [remoteId, step, localId, updateBooking]);

  return (
    <div className="fixed inset-0 z-[90] flex items-end bg-foreground/30 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-h-[90vh] bg-card rounded-t-3xl overflow-y-auto animate-slide-up" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 bg-card z-10 px-6 pt-safe pb-3">
          <div className="w-10 h-1 bg-muted rounded-full mx-auto mb-4" />
          <div className="flex items-center justify-between">
            <div className="min-w-0"><h3 className="text-lg font-bold truncate">{translate(copy.cta)}</h3><p className="text-xs text-muted-foreground truncate">{provider.name}</p></div>
            <button onClick={onClose}>
              <X className="w-5 h-5 text-muted-foreground" />
            </button>
          </div>
        </div>

        <div className="px-6 pb-6">
          {!hasActivePlan || planLoading ? <ContactLockNotice loading={planLoading} copy={copy} /> : <>
          {step === "details" && (
            <div className="space-y-5">
              {/* Provider summary */}
              <div className="flex items-center gap-3 p-3 rounded-xl bg-secondary">
                <span className="text-2xl">{provider.avatar}</span>
                <div className="flex-1">
                  <p className="text-sm font-semibold">{provider.name}</p>
                  <p className="text-xs text-muted-foreground">{provider.category} · {provider.price}</p>
                </div>
                <span className="text-xs font-medium text-trust">⭐ {provider.rating}</span>
              </div>

              {provider.busyNow && (
                <div className="p-3 rounded-xl bg-accent/10 border border-accent/30 text-xs">
                  <p className="font-semibold text-foreground">
                    🟠 {provider.busyUntil ? translate("Busy until {time}").replace("{time}", formatClock(provider.busyUntil)) : translate("Busy right now")}
                  </p>
                  <p className="text-muted-foreground mt-0.5">{translate("Pick a later time, or go back and choose a provider who is free now.")}</p>
                </div>
              )}

              {/* Select Date */}
              <div>
                <h4 className="text-sm font-semibold mb-3">Select Date</h4>
                <Popover>
                  <PopoverTrigger asChild>
                    <button className={cn(
                      "w-full flex items-center gap-2 px-4 py-3 rounded-xl text-sm text-left transition-colors",
                      selectedDate ? "bg-trust/10 text-foreground font-medium" : "bg-secondary text-muted-foreground"
                    )}>
                      <CalendarIcon className="w-4 h-4 shrink-0" />
                      {selectedDate ? format(selectedDate, "EEEE, MMMM d, yyyy") : "Pick a date"}
                    </button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 z-[70]" align="center">
                    <Calendar
                      mode="single"
                      selected={selectedDate}
                      onSelect={setSelectedDate}
                      disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                      initialFocus
                      className={cn("p-3 pointer-events-auto")}
                    />
                  </PopoverContent>
                </Popover>
              </div>

              {/* Select Time */}
              <div>
                <h4 className="text-sm font-semibold mb-3">Select Time</h4>
                <div className="grid grid-cols-3 gap-2">
                  {timeSlots.map((t) => {
                    const st = slotState(t);
                    return (
                    <button
                      key={t}
                      disabled={st !== "open"}
                      onClick={() => setSelectedTime(t)}
                      className={`py-2.5 rounded-xl text-xs font-medium transition-colors ${
                        st !== "open"
                          ? "bg-muted text-muted-foreground opacity-60"
                          : selectedTime === t
                          ? "gradient-trust text-primary-foreground"
                          : "bg-secondary text-secondary-foreground"
                      }`}
                    >
                      {t}
                      {st === "full" && <span className="block text-[9px] font-bold">{translate("Fully booked")}</span>}
                    </button>
                    );
                  })}
                </div>
                {sendError && step === "details" && <p className="text-xs text-destructive mt-2">{sendError}</p>}
                {selectedDate && (provider.jobCapacity ?? 1) > 1 && (
                  <p className="text-[10px] text-muted-foreground mt-1.5">{translate("This provider can take {n} jobs at the same time.").replace("{n}", String(provider.jobCapacity))}</p>
                )}
              </div>

              {/* Location */}
              <div>
                <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-primary" />
                  Service Location
                </h4>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {["Kilimani", "Westlands", "Lavington", "South B", "South C", "Langata", "Karen", "Kileleshwa", "Parklands", "Embakasi", "Ruaka", "Ngong Rd"].map((area) => (
                    <button
                      key={area}
                      type="button"
                      onClick={() => setLocation(area)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                        location === area
                          ? "gradient-trust text-primary-foreground"
                          : "bg-secondary text-secondary-foreground"
                      }`}
                    >
                      {area}
                    </button>
                  ))}
                </div>
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Or type a specific address..."
                  className="w-full px-4 py-3 rounded-xl bg-secondary text-sm placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                  maxLength={200}
                />
                <p className="text-[10px] text-muted-foreground mt-1">Tap an area or type your full address</p>
              </div>
              <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 shrink-0" />{unlockLine(copy)}
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => selectedDate && selectedTime && location.trim() && setStep("confirm")}
                  className={`flex-1 py-3.5 rounded-xl text-sm font-semibold active:scale-[0.98] transition-transform ${
                    selectedDate && selectedTime && location.trim()
                      ? "gradient-trust text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  Continue
                </button>
              </div>
            </div>
          )}

          {step === "confirm" && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-trust/5 border border-trust/20">
                <h4 className="text-sm font-semibold text-trust mb-3">{translate("Request summary")}</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Provider</span>
                    <span className="font-medium">{provider.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Service</span>
                    <span className="font-medium">{provider.category}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Date</span>
                    <span className="font-medium">{selectedDate ? format(selectedDate, "MMM d") : ""}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Time</span>
                   <span className="font-medium">{selectedTime}</span>
                  </div>
                  {location.trim() && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Location</span>
                      <span className="font-medium text-right max-w-[60%] truncate">{location.trim()}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Estimated Cost</span>
                    <span className="font-semibold text-primary">{provider.price}</span>
                  </div>
                  {description && (
                    <div className="pt-2 border-t border-trust/10">
                      <span className="text-muted-foreground text-xs">Job description:</span>
                      <p className="text-xs font-medium mt-0.5">{description}</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-accent/5 border border-accent/20">
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  <span className="font-semibold text-accent-foreground">{translate("How it works:")}</span> {translate("Free for tenants.")} {unlockLine(copy)}
                </p>
              </div>

              {sendError && <p className="text-xs text-destructive text-center">{sendError}</p>}
              <button
                onClick={sendRequest}
                className="w-full py-4 rounded-xl gradient-trust text-sm font-bold text-primary-foreground active:scale-[0.98] transition-transform"
              >
                ✓ {translate("Send request")}
              </button>
              <button
                onClick={() => setStep("details")}
                className="w-full py-3 rounded-xl bg-secondary text-sm font-medium text-secondary-foreground"
              >
                ← Go Back
              </button>
            </div>
          )}

          {step === "submitting" && (
            <div className="py-8 text-center space-y-5 animate-fade-in">
              {/* Animated icon */}
              <div className="relative w-20 h-20 mx-auto">
                <div className="absolute inset-0 rounded-full border-3 border-primary/20" />
                <div className="absolute inset-0 rounded-full border-3 border-transparent border-t-trust animate-spin" style={{ animationDuration: "1s" }} />
                <div className="absolute inset-2 rounded-full bg-trust/10 flex items-center justify-center">
                  <Send className="w-8 h-8 text-trust animate-pulse" />
                </div>
              </div>

              <div>
                <h4 className="text-lg font-bold mb-1">Submitting Request</h4>
                <p className="text-sm text-muted-foreground">Connecting you with {provider.name}…</p>
              </div>

              {/* Progress bar */}
              <div className="w-full h-2 rounded-full bg-secondary overflow-hidden">
                <div
                  className="h-full rounded-full gradient-trust transition-all duration-200 ease-out"
                  style={{ width: `${submitProgress}%` }}
                />
              </div>

              {/* Animated steps */}
              <div className="space-y-2 text-left px-4">
                {submitSteps.map((s, i) => (
                  <div
                    key={s}
                    className={`flex items-center gap-2 text-xs transition-all duration-300 ${
                      i <= submitStep ? "opacity-100" : "opacity-0 translate-y-2"
                    }`}
                  >
                    {i < submitStep ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-trust shrink-0" />
                    ) : i === submitStep ? (
                      <div className="w-3.5 h-3.5 rounded-full border-2 border-primary border-t-transparent animate-spin shrink-0" />
                    ) : (
                      <div className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span className={i <= submitStep ? "text-foreground font-medium" : "text-muted-foreground"}>
                      {s}
                    </span>
                  </div>
                ))}
              </div>

              {/* Bouncing dots */}
              <div className="flex items-center justify-center gap-1.5">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="w-1.5 h-1.5 rounded-full bg-trust animate-bounce"
                    style={{ animationDelay: `${i * 0.15}s`, animationDuration: "0.8s" }}
                  />
                ))}
              </div>
            </div>
          )}

          {step === "pending" && (
            <div className="py-8 text-center space-y-5 animate-fade-in">
              <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
              </div>
              <div>
                <h4 className="text-lg font-bold mb-1">Request Sent!</h4>
                <p className="text-sm text-muted-foreground">{translate("Waiting for {who} to accept your {noun}…").replace("{who}", provider.name).replace("{noun}", translate(copy.noun))}</p>
              </div>
              <div className="p-4 rounded-2xl bg-secondary">
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="text-muted-foreground">Date</span>
                  <span className="font-medium">{selectedDate ? format(selectedDate, "MMM d") : ""}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Time</span>
                  <span className="font-medium">{selectedTime}</span>
                </div>
              </div>
              <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                <Clock className="w-3.5 h-3.5" />
                Avg response: {provider.responseSpeed}
              </div>
            </div>
          )}

          {step === "declined" && (
            <div className="py-8 text-center space-y-5 animate-fade-in">
              <div className="w-20 h-20 rounded-full bg-destructive/10 flex items-center justify-center mx-auto">
                <X className="w-8 h-8 text-destructive" />
              </div>
              <div>
                <h4 className="text-lg font-bold mb-1">{translate(closeReasonLabel(closedReason) ?? "Request declined")}</h4>
                <p className="text-sm text-muted-foreground">{translate(
                  closedReason === "slot_full" ? "That time filled up. Pick another time or try another provider."
                  : closedReason === "expired" ? "No reply within 2 hours, so the request closed. Try a provider who is free now."
                  : "The provider can't take this job. Try another time or provider.")}</p>
              </div>
              <button
                onClick={() => { setStep("details"); setSelectedTime(""); setClosedReason(null); setRemoteId(null); loadSlots(); }}
                className="w-full py-4 rounded-xl gradient-trust text-sm font-bold text-primary-foreground active:scale-[0.98] transition-transform"
              >
                {translate("Pick another time")}
              </button>
              <button onClick={onClose} className="w-full py-3 rounded-xl bg-secondary text-sm font-medium text-secondary-foreground">
                {translate("Try another provider")}
              </button>
            </div>
          )}

          {step === "accepted" && (
            <div className="py-6 space-y-5 animate-fade-in relative overflow-hidden">
              {/* Confetti burst */}
              <div className="absolute inset-0 pointer-events-none overflow-hidden">
                {Array.from({ length: 30 }).map((_, i) => {
                  const colors = ["#1A6B3C", "#F5A623", "#4CAF50", "#FF6B6B", "#42A5F5", "#AB47BC", "#FF7043"];
                  const color = colors[i % colors.length];
                  const left = 10 + Math.random() * 80;
                  const delay = Math.random() * 0.5;
                  const duration = 1.5 + Math.random() * 1.5;
                  const size = 4 + Math.random() * 6;
                  const rotation = Math.random() * 360;
                  const xDrift = -30 + Math.random() * 60;
                  return (
                    <div
                      key={i}
                      className="absolute animate-confetti-fall"
                      style={{
                        left: `${left}%`,
                        top: "-10px",
                        width: `${size}px`,
                        height: `${size * (Math.random() > 0.5 ? 1 : 0.6)}px`,
                        backgroundColor: color,
                        borderRadius: Math.random() > 0.5 ? "50%" : "1px",
                        animationDelay: `${delay}s`,
                        animationDuration: `${duration}s`,
                        transform: `rotate(${rotation}deg)`,
                        ["--x-drift" as any]: `${xDrift}px`,
                      }}
                    />
                  );
                })}
              </div>

              <div className="text-center relative z-10">
                <div className="w-20 h-20 rounded-full bg-trust/10 flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-10 h-10 text-trust" />
                </div>
                <h4 className="text-lg font-bold mb-1 text-trust">{translate("Request accepted!")} 🎉</h4>
                <p className="text-sm text-muted-foreground">{translate("{who} accepted your {noun}").replace("{who}", provider.name).replace("{noun}", translate(copy.noun))}</p>
              </div>

              <div className="p-4 rounded-2xl bg-trust/5 border border-trust/20">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Service</span>
                    <span className="font-medium">{provider.category}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Date</span>
                    <span className="font-medium">{selectedDate ? format(selectedDate, "MMM d") : ""}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Time</span>
                    <span className="font-medium">{selectedTime}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Cost</span>
                    <span className="font-semibold text-primary">{provider.price}</span>
                  </div>
                </div>
              </div>

              {/* Contact revealed */}
              <div className="p-4 rounded-2xl bg-primary/5 border border-primary/20">
                <div className="flex items-center gap-2 mb-3">
                  <ShieldCheck className="w-4 h-4 text-primary" />
                  <h4 className="text-sm font-semibold text-primary">Provider Contact Revealed</h4>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{provider.avatar}</span>
                    <div>
                      <p className="text-sm font-semibold">{provider.name}</p>
                      <p className="text-xs text-muted-foreground">Verified {provider.category}</p>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-3">
                    <span className="text-xs text-muted-foreground">Contact available after booking is accepted</span>
                    <button
                      onClick={onChat}
                      className="flex-1 py-3 rounded-xl bg-primary/10 text-sm font-semibold text-primary active:scale-[0.98] transition-transform flex items-center justify-center gap-2"
                    >
                      <MessageCircle className="w-4 h-4" />
                      Chat
                    </button>
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-2 leading-relaxed">
                    Keep the job in KejaSure — only in-app bookings count towards reviews and the provider's trust level. Never pay before the work is agreed in person.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={onClose}
                  className="flex-1 py-4 rounded-xl bg-secondary text-sm font-semibold text-secondary-foreground active:scale-[0.98] transition-transform"
                >
                  Done
                </button>
                <button
                  onClick={() => setStep("review")}
                  className="flex-1 py-4 rounded-xl gradient-premium text-sm font-bold text-accent-foreground active:scale-[0.98] transition-transform flex items-center justify-center gap-2"
                >
                  <Star className="w-4 h-4" />
                  Rate Service
                </button>
              </div>
            </div>
          )}

          {step === "review" && (
            <div className="py-6 space-y-5 animate-fade-in">
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
                  <span className="text-3xl">{provider.avatar}</span>
                </div>
                <h4 className="text-lg font-bold mb-1">Rate {provider.name}</h4>
                <p className="text-xs text-muted-foreground">How was your {provider.category.toLowerCase()} experience?</p>
              </div>

              {/* Star rating */}
              <div className="flex justify-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setReviewRating(star)}
                    className="transition-transform active:scale-90"
                  >
                    <Star
                      className={`w-10 h-10 transition-colors ${
                        star <= (hoverRating || reviewRating)
                          ? "fill-accent text-accent"
                          : "text-muted-foreground/30"
                      }`}
                    />
                  </button>
                ))}
              </div>
              {reviewRating > 0 && (
                <p className="text-center text-sm font-medium text-accent">
                  {["", "Terrible", "Poor", "Average", "Good", "Excellent"][reviewRating]}
                </p>
              )}

              {/* Review text */}
              <textarea
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Tell others about your experience..."
                className="w-full px-4 py-3 rounded-xl bg-secondary text-sm placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/20 resize-none h-28"
                maxLength={500}
              />
              <p className="text-[10px] text-muted-foreground text-right -mt-3">{reviewText.length}/500</p>

              {/* Quick tags */}
              <div className="flex flex-wrap gap-1.5">
                {["On time", "Professional", "Great value", "Friendly", "Skilled", "Would recommend"].map((tag) => (
                  <button
                    key={tag}
                    onClick={() => setReviewText((prev) => prev ? `${prev}, ${tag}` : tag)}
                    className="px-3 py-1.5 rounded-lg bg-secondary text-[11px] font-medium text-secondary-foreground active:scale-95 transition-transform"
                  >
                    {tag}
                  </button>
                ))}
              </div>

              <button
                onClick={() => {
                  if (reviewRating > 0) {
                    setStep("reviewed");
                    pushGlobalAlert({
                      type: "system",
                      title: "Review submitted!",
                      body: `You rated ${provider.name} ${reviewRating}/5 stars. Thank you!`,
                      action: "open-home",
                    });
                  }
                }}
                className={`w-full py-4 rounded-xl text-sm font-bold active:scale-[0.98] transition-transform flex items-center justify-center gap-2 ${
                  reviewRating > 0
                    ? "gradient-trust text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                <Send className="w-4 h-4" />
                Submit Review
              </button>
              <button
                onClick={() => setStep("accepted")}
                className="w-full py-3 rounded-xl bg-secondary text-sm font-medium text-secondary-foreground"
              >
                ← Go Back
              </button>
            </div>
          )}

          {step === "reviewed" && (
            <div className="py-10 text-center space-y-5 animate-fade-in">
              <div className="w-20 h-20 rounded-full bg-trust/10 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-10 h-10 text-trust" />
              </div>
              <div>
                <h4 className="text-lg font-bold mb-1 text-trust">Thanks for your review! 🙏🏿</h4>
                <p className="text-sm text-muted-foreground">
                  Your feedback helps other users find great service providers
                </p>
              </div>
              <div className="flex justify-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-6 h-6 ${
                      star <= reviewRating ? "fill-accent text-accent" : "text-muted-foreground/20"
                    }`}
                  />
                ))}
              </div>
              <button
                onClick={onClose}
                className="w-full py-4 rounded-xl gradient-trust text-sm font-bold text-primary-foreground active:scale-[0.98] transition-transform"
              >
                Done
              </button>
            </div>
          )}
          </>}
        </div>
      </div>
    </div>
  );
};

export default ServiceBookingModal;
