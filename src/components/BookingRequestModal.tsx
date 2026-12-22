import { X, Calendar, Clock, MapPin, CheckCircle2, Loader2, Phone, MessageCircle, ShieldCheck, Users, Minus, Plus } from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { bookingsApi } from "@/lib/backend";
import type { Property } from "@/data/mockData";
import { useBookings } from "@/hooks/useBookings";
import { useHardwareBack } from "@/hooks/useHardwareBack";
import { haptic } from "@/lib/despia";
import Confetti from "./Confetti";
import { usePaidAccess } from "@/hooks/usePaidAccess";
import ContactLockNotice from "./ContactLockNotice";
import { propertyRequestCopy } from "@/lib/requestCopy";
import { isLiveListingId } from "@/lib/liveListings";
import { canRequestViewing, pendingViewingCount, MAX_PENDING_VIEWINGS } from "@/lib/viewingLimits";
import { translate, useLanguage } from "@/lib/language";
import { Button } from "@/components/ui/button";
import { closeReasonLabel, fetchListingAvailability, isNightBooked, rangeHitsBooked, requestErrorMessage, type StayRange } from "@/lib/availability";

interface BookingRequestModalProps {
  property: Property;
  onClose: () => void;
  initialNote?: (string) | undefined;
}

type BookingStep = "select" | "confirm" | "pending" | "accepted" | "declined";

const timeSlots = ["9:00 AM", "10:00 AM", "11:00 AM", "2:00 PM", "3:00 PM", "4:00 PM"];

// Deterministic "real" landlord derived from property id, matching HostCard convention
const HOST_NAMES = ["John Kamau", "Mary Wanjiru", "Peter Otieno", "Grace Achieng", "Samuel Kiprop", "Ann Mutua"];
const deriveHost = (propertyId: string) => {
  let h = 0;
  for (let i = 0; i < propertyId.length; i++) h = (h * 31 + propertyId.charCodeAt(i)) >>> 0;
  const name = HOST_NAMES[h % HOST_NAMES.length];
  const last9 = (700000000 + (h % 99999999)).toString().slice(0, 9);
  return { name, phone: `+254 ${last9.slice(0, 3)} ${last9.slice(3, 6)} ${last9.slice(6)}` };
};

const fmtKES = (n: number) => `KES ${n.toLocaleString("en-KE")}`;

const BookingRequestModal = ({ property, onClose, initialNote = "" }: BookingRequestModalProps) => {
  useLanguage();
  const { hasActivePlan, loading: planLoading } = usePaidAccess();
  const { bookings, addBooking, updateBooking } = useBookings();
  const [step, setStep] = useState<BookingStep>("select");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(1);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [remoteId, setRemoteId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [bookedStays, setBookedStays] = useState<StayRange[]>([]);
  const [closedReason, setClosedReason] = useState<string | null>(null);

  useHardwareBack(true, onClose);



  const isShortStay = property.type === "shortstay";
  const viewingLimitReached = !isShortStay && !canRequestViewing(bookings);
  const pendingViewings = pendingViewingCount(bookings);
  const title = isShortStay ? "Book Your Stay" : "Request a Viewing";
  const host = useMemo(() => deriveHost(property.id), [property.id]);

  // Date strip — 14 days for stays (range), 7 for viewings
  const dates = Array.from({ length: isShortStay ? 14 : 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return {
      label: i === 0 ? "Today" : i === 1 ? "Tomorrow" : d.toLocaleDateString("en-KE", { weekday: "short" }),
      date: d.toLocaleDateString("en-KE", { month: "short", day: "numeric" }),
      value: d.toISOString().slice(0, 10),
    };
  });

  // Short-stay totals
  const nights = useMemo(() => {
    if (!isShortStay || !selectedDate || !checkOut) return 0;
    const ms = new Date(checkOut).getTime() - new Date(selectedDate).getTime();
    return Math.max(0, Math.round(ms / (1000 * 60 * 60 * 24)));
  }, [isShortStay, selectedDate, checkOut]);
  const subtotal = isShortStay ? property.price * nights : 0;
  const total = subtotal;

  const canProceed = isShortStay
    ? !!selectedDate && !!checkOut && nights > 0 && guests > 0
    : !!selectedDate && !!selectedTime;

  const isLiveListing = isLiveListingId(property.id);

  // Nights another guest already has are blocked, so two guests can never get the same dates.
  const loadBooked = () => {
    if (isShortStay && isLiveListing) fetchListingAvailability(property.id).then((a) => setBookedStays(a.stays));
  };
  useEffect(loadBooked, [isShortStay, isLiveListing, property.id]);

  // Follow the real booking status so the provider's reply shows up here.
  useEffect(() => {
    if (!remoteId || step !== "pending") return;
    let alive = true;
    const check = async () => {
      const { data } = await supabase.from("bookings").select("status, close_reason").eq("id", remoteId).maybeSingle();
      if (!alive || !data) return;
      const s = data.status;
      if (s === "accepted" || s === "completed") {
        if (submittedId) updateBooking(submittedId, { status: "accepted" });
        haptic("success");
        setStep("accepted");
      } else if (s === "declined" || s === "cancelled") {
        if (submittedId) updateBooking(submittedId, { status: s, closeReason: data.close_reason ?? undefined });
        setClosedReason(data.close_reason ?? null);
        setStep("declined");
      }
    };
    check();
    const t = setInterval(check, 8000);
    return () => { alive = false; clearInterval(t); };
  }, [remoteId, step, submittedId, updateBooking]);

  const handleSubmit = async () => {
    if (submitting || planLoading || !hasActivePlan || !canProceed || viewingLimitReached) return;
    setSubmitError(null);
    if (!isLiveListing) {
      setSubmitError("This home isn't live on KejaSure yet, so requests can't reach the landlord.");
      return;
    }
    setSubmitting(true);
    const { data, error } = await bookingsApi.create({
      listing_id: property.id,
      type: isShortStay ? "short_stay" : "viewing",
      check_in: selectedDate,
      check_out: isShortStay ? checkOut : null,
      guests: isShortStay ? guests : null,
      message: [isShortStay ? null : `Preferred time: ${selectedTime}`].filter(Boolean).join("\n") || null,
      total_kes: isShortStay ? total : null,
    });
    setSubmitting(false);
    if (error || !data) {
      const { code, message } = requestErrorMessage(error?.message);
      setSubmitError(message);
      if (code === "DATES_TAKEN") { loadBooked(); setCheckOut(""); setSelectedDate(""); setStep("select"); }
      return;
    }
    const booking = addBooking({
      propertyId: property.id,
      propertyTitle: property.title,
      propertyImage: property.image,
      estate: property.estate,
      county: property.county,
      kind: isShortStay ? "shortstay" : "viewing",
      date: selectedDate,
      time: isShortStay ? undefined : selectedTime,
      checkOut: isShortStay ? checkOut : undefined,
      nights: isShortStay ? nights : undefined,
      guests: isShortStay ? guests : undefined,
      nightlyPrice: isShortStay ? property.price : undefined,
      cleaningFee: undefined,
      totalPrice: isShortStay ? total : undefined,
      landlordName: host.name ?? "Provider",
      responseTime: property.landlordResponseTime,
      remoteId: data.id,
    });
    setSubmittedId(booking.id);
    setRemoteId(data.id);
    setStep("pending");
  };

  return (
    <>
    <Confetti active={step === "accepted"} />
    <div className="fixed inset-0 z-[90] flex items-end bg-foreground/30 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-h-[90vh] bg-card rounded-t-3xl overflow-y-auto animate-slide-up" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 bg-card z-10 px-6 pt-safe pb-3">
          <div className="w-10 h-1 bg-muted rounded-full mx-auto mb-4" />
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold">{title}</h3>
            <button onClick={onClose}>
              <X className="w-5 h-5 text-muted-foreground" />
            </button>
          </div>
        </div>

        <div className="px-6 pb-6">
          {!isLiveListing ? (
            <div className="py-6 space-y-4">
              <h4 className="text-lg font-bold">{translate("Sample listing")}</h4>
              <p className="text-sm text-muted-foreground">{translate("This is an example home. Requests open on live homes posted by landlords.")}</p>
              <Button className="w-full" onClick={onClose}>{translate("Back to listing")}</Button>
            </div>
          ) : property.takenAt ? (
            <div className="py-6 space-y-4">
              <h4 className="text-lg font-bold">{translate("This home was taken")}</h4>
              <p className="text-sm text-muted-foreground">{translate("The landlord found a tenant. Requests are closed — check similar homes below.")}</p>
              <Button className="w-full" onClick={onClose}>{translate("Back to listing")}</Button>
            </div>
          ) : !hasActivePlan ? <ContactLockNotice loading={planLoading} copy={propertyRequestCopy(property)} /> : viewingLimitReached && (step === "select" || step === "confirm") ? (
            <div className="py-6 space-y-4">
              <h4 className="text-lg font-bold">{translate("3 viewings already pending")}</h4>
              <p className="text-sm text-muted-foreground">{translate("Wait for a reply or cancel a pending viewing in My Bookings before requesting another.")}</p>
              <Button className="w-full" onClick={onClose}>{translate("Back to listing")}</Button>
            </div>
          ) : <>
          {!isShortStay && (step === "select" || step === "confirm") && (
            <p className="text-xs text-muted-foreground mb-4">{translate("Pending viewings")}: {pendingViewings}/{MAX_PENDING_VIEWINGS}</p>
          )}
          {/* Step 1: Select date(s) & time/guests */}
          {step === "select" && (
            <div className="space-y-5">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-secondary">
                <img src={property.image} alt={property.title} className="w-14 h-14 rounded-xl object-cover" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{property.title}</p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {property.estate}, {property.county}
                  </p>
                </div>
                {isShortStay && (
                  <div className="text-right">
                    <p className="text-sm font-bold text-primary">{fmtKES(property.price)}</p>
                    <p className="text-[10px] text-muted-foreground">/ night</p>
                  </div>
                )}
              </div>

              {/* Check-in date */}
              <div>
                <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-primary" />
                  {isShortStay ? "Check-in" : "Select Date"}
                </h4>
                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
                  {dates.map((d) => {
                    const booked = isShortStay && isNightBooked(d.value, bookedStays);
                    return (
                    <button
                      key={d.value}
                      disabled={booked}
                      aria-label={booked ? `${d.date} ${translate("Booked")}` : undefined}
                      onClick={() => {
                        setSelectedDate(d.value);
                        // Reset checkout if it becomes invalid
                        if (isShortStay && checkOut && checkOut <= d.value) setCheckOut("");
                      }}
                      className={`shrink-0 w-16 py-3 rounded-xl text-center transition-colors ${
                        booked
                          ? "bg-muted text-muted-foreground opacity-60 line-through"
                          : selectedDate === d.value
                          ? "gradient-trust text-primary-foreground"
                          : "bg-secondary text-secondary-foreground"
                      }`}
                    >
                      <p className="text-[10px] font-medium">{booked ? translate("Booked") : d.label}</p>
                      <p className="text-xs font-semibold mt-0.5">{d.date}</p>
                    </button>
                    );
                  })}
                </div>
              </div>

              {/* Short-stay: check-out + guests */}
              {isShortStay ? (
                <>
                  <div>
                    <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-primary" />
                      Check-out
                    </h4>
                    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
                      {dates
                        .filter((d) => !selectedDate || (d.value > selectedDate && !rangeHitsBooked(selectedDate, d.value, bookedStays)))
                        .map((d) => (
                          <button
                            key={d.value}
                            onClick={() => setCheckOut(d.value)}
                            className={`shrink-0 w-16 py-3 rounded-xl text-center transition-colors ${
                              checkOut === d.value
                                ? "gradient-trust text-primary-foreground"
                                : "bg-secondary text-secondary-foreground"
                            }`}
                          >
                            <p className="text-[10px] font-medium">{d.label}</p>
                            <p className="text-xs font-semibold mt-0.5">{d.date}</p>
                          </button>
                        ))}
                    </div>
                    {!selectedDate && (
                      <p className="text-[11px] text-muted-foreground mt-1">Pick a check-in first</p>
                    )}
                    {bookedStays.length > 0 && (
                      <p className="text-[11px] text-muted-foreground mt-1">{translate("Crossed-out nights are already booked by another guest.")}</p>
                    )}
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                      <Users className="w-4 h-4 text-primary" />
                      Guests
                    </h4>
                    <div className="flex items-center justify-between p-3 rounded-xl bg-secondary">
                      <span className="text-sm font-medium">{guests} {guests === 1 ? "guest" : "guests"}</span>
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => setGuests((g) => Math.max(1, g - 1))}
                          className="w-8 h-8 rounded-full bg-card flex items-center justify-center active:scale-95"
                          aria-label="Fewer guests"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setGuests((g) => Math.min(12, g + 1))}
                          className="w-8 h-8 rounded-full bg-card flex items-center justify-center active:scale-95"
                          aria-label="More guests"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Price breakdown */}
                  {nights > 0 && (
                    <div className="p-4 rounded-2xl bg-primary/5 border border-primary/20 space-y-2 text-sm animate-fade-in">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{fmtKES(property.price)} × {nights} night{nights !== 1 ? "s" : ""}</span>
                        <span className="font-medium">{fmtKES(subtotal)}</span>
                      </div>
                      <div className="flex justify-between pt-2 border-t border-primary/20">
                        <span className="font-bold">Estimated cost</span>
                        <span className="font-bold text-primary">{fmtKES(total)}</span>
                      </div>
                      <p className="text-[10px] text-muted-foreground pt-1 leading-relaxed">
                        Final price agreed directly with the host. KejaSure does not collect rent or deposits.
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <div>
                  <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-primary" />
                    Select Time
                  </h4>
                  <div className="grid grid-cols-3 gap-2">
                    {timeSlots.map((t) => (
                      <button
                        key={t}
                        onClick={() => setSelectedTime(t)}
                        className={`py-2.5 rounded-xl text-xs font-medium transition-colors ${
                          selectedTime === t
                            ? "gradient-trust text-primary-foreground"
                            : "bg-secondary text-secondary-foreground"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button
                onClick={() => canProceed && setStep("confirm")}
                className={`w-full py-4 rounded-xl text-sm font-bold active:scale-[0.98] transition-transform ${
                  canProceed ? "gradient-trust text-primary-foreground" : "bg-muted text-muted-foreground"
                }`}
              >
                {canProceed ? "Review Request" : isShortStay ? "Pick dates & guests" : "Select date & time"}
              </button>
            </div>
          )}

          {/* Step 2: Confirm */}
          {step === "confirm" && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-trust/5 border border-trust/20">
                <h4 className="text-sm font-semibold text-trust mb-3 flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  {isShortStay ? "Booking" : "Viewing"} Summary
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Property</span>
                    <span className="font-medium text-right max-w-[60%] truncate">{property.title}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Location</span>
                    <span className="font-medium">{property.estate}, {property.county}</span>
                  </div>
                  {isShortStay ? (
                    <>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Check-in</span>
                        <span className="font-medium">{dates.find(d => d.value === selectedDate)?.date}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Check-out</span>
                        <span className="font-medium">{dates.find(d => d.value === checkOut)?.date}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Guests</span>
                        <span className="font-medium">{guests}</span>
                      </div>
                      <div className="flex justify-between pt-2 border-t border-trust/10">
                        <span className="font-semibold">Estimated cost</span>
                        <span className="font-bold text-primary">{fmtKES(total)}</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Date</span>
                        <span className="font-medium">{dates.find(d => d.value === selectedDate)?.date}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Time</span>
                        <span className="font-medium">{selectedTime}</span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-accent/5 border border-accent/20">
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  <span className="font-semibold text-accent-foreground">How it works:</span> Your request is sent to the landlord. Once they accept, their contact details (phone & chat) are shared so you can arrange viewing or check-in directly. KejaSure does not handle rent or deposits — never pay before viewing.
                </p>
              </div>

              {submitError && (
                <p className="text-xs text-destructive text-center">{submitError}</p>
              )}
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="w-full py-4 rounded-xl gradient-trust text-sm font-bold text-primary-foreground active:scale-[0.98] transition-transform disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                ✓ Send {isShortStay ? "Booking" : "Viewing"} Request
              </button>
              <button
                onClick={() => setStep("select")}
                className="w-full py-3 rounded-xl bg-secondary text-sm font-medium text-secondary-foreground"
              >
                ← Go Back
              </button>
            </div>
          )}

          {/* Step 3: Pending */}
          {step === "pending" && (
            <div className="py-8 text-center space-y-5 animate-fade-in">
              <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
              </div>
              <div>
                <h4 className="text-lg font-bold mb-1">Request Sent!</h4>
                <p className="text-sm text-muted-foreground">Waiting for {host.name} to accept your {isShortStay ? "booking" : "viewing"}…</p>
              </div>
              <div className="p-4 rounded-2xl bg-secondary text-left space-y-1.5 text-sm">
                {isShortStay ? (
                  <>
                    <div className="flex justify-between"><span className="text-muted-foreground">Stay</span><span className="font-medium">{nights} night{nights !== 1 ? "s" : ""}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Est. cost</span><span className="font-bold text-primary">{fmtKES(total)}</span></div>
                  </>
                ) : (
                  <>
                    <div className="flex justify-between"><span className="text-muted-foreground">Date</span><span className="font-medium">{dates.find(d => d.value === selectedDate)?.date}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Time</span><span className="font-medium">{selectedTime}</span></div>
                  </>
                )}
              </div>
              <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                <Clock className="w-3.5 h-3.5" />
                Avg response: {property.landlordResponseTime}
              </div>
              <button
                onClick={onClose}
                className="text-xs font-semibold text-muted-foreground active:opacity-70 underline"
              >
                Close — we'll notify you
              </button>
            </div>
          )}

          {/* Step 4: Accepted */}
          {step === "accepted" && (
            <div className="py-6 space-y-5 animate-fade-in">
              <div className="text-center">
                <div className="w-20 h-20 rounded-full bg-trust/10 flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-10 h-10 text-trust" />
                </div>
                <h4 className="text-lg font-bold mb-1 text-trust">{isShortStay ? "Booking" : "Viewing"} Accepted! 🎉</h4>
                <p className="text-sm text-muted-foreground">{host.name} has confirmed your request</p>
              </div>

              <div className="p-4 rounded-2xl bg-primary/5 border border-primary/20">
                <div className="flex items-center gap-2 mb-3">
                  <ShieldCheck className="w-4 h-4 text-primary" />
                  <h4 className="text-sm font-semibold text-primary">Landlord Contact Revealed</h4>
                </div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center text-lg">👤</div>
                  <div>
                    <p className="text-sm font-semibold">{host.name}</p>
                    <p className="text-xs text-muted-foreground">Verified Landlord</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <span className="text-xs text-muted-foreground">Contact available after booking is accepted</span>
                  <button className="flex-1 py-3 rounded-xl bg-primary/10 text-xs font-semibold text-primary active:scale-[0.98] transition-transform flex items-center justify-center gap-2">
                    <MessageCircle className="w-4 h-4" />
                    Chat
                  </button>
                </div>
              </div>

              <button
                onClick={onClose}
                className="w-full py-4 rounded-xl gradient-trust text-sm font-bold text-primary-foreground active:scale-[0.98] transition-transform"
              >
                Done
              </button>
            </div>
          )}

          {/* Step 5: Declined */}
          {step === "declined" && (
            <div className="py-8 text-center space-y-5 animate-fade-in">
              <div className="w-20 h-20 rounded-full bg-destructive/10 flex items-center justify-center mx-auto">
                <X className="w-8 h-8 text-destructive" />
              </div>
              <div>
                <h4 className="text-lg font-bold mb-1">{translate(closedReason ? closeReasonLabel(closedReason) ?? "Request closed" : "Request Declined")}</h4>
                <p className="text-sm text-muted-foreground">{translate(
                  closedReason === "taken" ? "Another tenant took this home. Check similar homes nearby."
                  : closedReason === "dates_taken" ? "Another guest booked those nights. Pick other dates."
                  : closedReason === "expired" ? "No reply in time, so the request closed. Try another home."
                  : "The landlord is unavailable. Try a different date or property.")}</p>
              </div>
              <button
                onClick={() => { setStep("select"); setSelectedDate(""); setSelectedTime(""); setCheckOut(""); setClosedReason(null); loadBooked(); }}
                className="w-full py-4 rounded-xl gradient-trust text-sm font-bold text-primary-foreground active:scale-[0.98] transition-transform"
              >
                Try Another Time
              </button>
              <button onClick={onClose} className="w-full py-3 rounded-xl bg-secondary text-sm font-medium text-secondary-foreground">
                Close
              </button>
            </div>
          )}
          </>}
        </div>
      </div>
    </div>
    </>
  );
};

export default BookingRequestModal;
