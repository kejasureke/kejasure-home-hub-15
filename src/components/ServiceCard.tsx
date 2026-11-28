import { Star, Clock, MapPin, Lock, Calendar, ChevronDown, ChevronUp, Image, ArrowLeftRight, Flag } from "lucide-react";
import ReportListingModal from "./ReportListingModal";
import BlockUserButton from "./BlockUserButton";
import { useState } from "react";
import type { ServiceProvider } from "@/data/mockData";
import { OTHER_SUBSERVICES } from "@/data/serviceCategories";
import { translate, useLanguage } from "@/lib/language";
import ServiceBookingModal from "./ServiceBookingModal";
import BeforeAfterSlider from "./BeforeAfterSlider";
import { usePaidAccess } from "@/hooks/usePaidAccess";
import ContactLockNotice from "./ContactLockNotice";
import { serviceRequestCopy, unlockLine } from "@/lib/requestCopy";
import { formatClock } from "@/lib/availability";

interface ServiceCardProps {
  provider: ServiceProvider;
}

const ServiceCard = ({ provider }: ServiceCardProps) => {
  useLanguage();
  const { hasActivePlan, loading: planLoading } = usePaidAccess();
  const [showBooking, setShowBooking] = useState(false);
  const [report, setReport] = useState<null | "service" | "person">(null);
  const requestCopy = serviceRequestCopy(provider);
  const [showReviews, setShowReviews] = useState(false);
  const [showPortfolio, setShowPortfolio] = useState(false);
  const [activeProject, setActiveProject] = useState(0);
  const tierClass =
    provider.tier === "Premium" ? "tier-badge-premium" :
    provider.tier === "Pro" ? "tier-badge-pro" : "tier-badge-basic";

  const hasReviews = provider.recentReviews && provider.recentReviews.length > 0;
  const hasPortfolio = provider.portfolio && provider.portfolio.length > 0;

  return (
    <>
      <div className={`bg-card rounded-2xl card-shadow p-4 transition-all duration-300 hover:card-shadow-hover animate-fade-in relative ${provider.boostKind === "gold" ? "ring-2 ring-gold" : provider.boostKind === "hotdeal" ? "ring-2 ring-destructive/60" : ""}`}>
        {provider.boosted && (
          <div className={`absolute -top-2 right-4 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${provider.boostKind === "hotdeal" ? "bg-destructive text-destructive-foreground" : provider.boostKind === "silver" ? "bg-secondary text-foreground" : "gradient-premium text-accent-foreground"}`}>
            {provider.boostKind === "hotdeal" ? "🔥 Hot Offer" : provider.boostKind === "silver" ? "🥈 Just bumped" : "⭐ Featured Service"}
          </div>
        )}

        <div className="flex gap-3">
          <div className="w-14 h-14 rounded-2xl bg-secondary flex items-center justify-center text-2xl shrink-0">
            {provider.avatar}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <h3 className="text-sm font-semibold text-foreground truncate">{provider.name}</h3>
              <span className={tierClass}>{provider.tier}</span>
            </div>
            <p className="text-xs text-muted-foreground mb-1">{translate(provider.category)}</p>
            {provider.subServices && provider.subServices.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-1.5">
                {provider.subServices.map((s) => {
                  const meta = OTHER_SUBSERVICES.find((o) => o.value === s);
                  return (
                    <span key={s} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-semibold">
                      {meta?.icon} {translate(s)}
                    </span>
                  );
                })}
              </div>
            )}
            {provider.price && (
              <p className="text-xs font-semibold text-primary mb-1">{provider.price}</p>
            )}

            <div className="flex items-center gap-3 mb-2">
              <div className="flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-gold text-gold" />
                <span className="text-xs font-semibold">{provider.rating}</span>
                <span className="text-[10px] text-muted-foreground">({provider.reviews})</span>
              </div>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="w-3 h-3" />
                {provider.responseSpeed}
              </div>
            </div>

            <div className="flex items-center gap-1 text-xs text-muted-foreground mb-3">
              <MapPin className="w-3 h-3" />
              {provider.areaServed}
              {provider.busyNow ? (
                <span className="ml-auto shrink-0 px-2 py-0.5 rounded-full bg-accent/15 text-[10px] font-semibold text-foreground">
                  🟠 {provider.busyUntil ? translate("Busy until {time}").replace("{time}", formatClock(provider.busyUntil)) : translate("Busy right now")}
                </span>
              ) : provider.availability ? (
                <span className="ml-auto text-[10px] font-medium text-trust">📅 {provider.availability}</span>
              ) : provider.busyNow === false ? (
                <span className="ml-auto text-[10px] font-semibold text-trust">🟢 {translate("Available now")}</span>
              ) : null}
            </div>

            {/* Recent reviews toggle */}
            {hasReviews && (
              <button
                onClick={() => setShowReviews(!showReviews)}
                className="flex items-center gap-1 text-[11px] font-medium text-primary mb-2 active:opacity-70"
              >
                {showReviews ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                {showReviews ? "Hide reviews" : `See ${provider.recentReviews!.length} recent review${provider.recentReviews!.length > 1 ? "s" : ""}`}
              </button>
            )}

            {showReviews && provider.recentReviews && (
              <div className="space-y-2 mb-3 animate-fade-in">
                {provider.recentReviews.map((review, i) => (
                  <div key={i} className="p-2.5 rounded-xl bg-secondary/60">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-foreground">{review.author}</span>
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-2.5 h-2.5 ${s <= review.rating ? "fill-gold text-gold" : "text-muted-foreground/20"}`}
                            />
                          ))}
                        </div>
                      </div>
                      <span className="text-[9px] text-muted-foreground">{review.date}</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-2">{review.text}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Portfolio preview toggle */}
            {hasPortfolio && (
              <button
                onClick={() => { setShowPortfolio(!showPortfolio); setActiveProject(0); }}
                className="flex items-center gap-1 text-[11px] font-medium text-primary mb-2 active:opacity-70"
              >
                <Image className="w-3 h-3" />
                {showPortfolio ? "Hide portfolio" : `View ${provider.portfolio!.length} project${provider.portfolio!.length > 1 ? "s" : ""}`}
              </button>
            )}

            {showPortfolio && provider.portfolio && (
              <div className="mb-3 animate-fade-in">
                {provider.portfolio.length > 1 && (
                  <div className="flex gap-1.5 mb-2 overflow-x-auto scrollbar-hide">
                    {provider.portfolio.map((p, i) => (
                      <button
                        key={i}
                        onClick={() => setActiveProject(i)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-medium whitespace-nowrap transition-colors flex items-center gap-1 ${
                          i === activeProject
                            ? "bg-primary text-primary-foreground"
                            : "bg-secondary text-muted-foreground"
                        }`}
                      >
                        {p.beforeAfter && <ArrowLeftRight className="w-2.5 h-2.5" />}
                        {p.title}
                      </button>
                    ))}
                  </div>
                )}

                {(() => {
                  const project = provider.portfolio[activeProject];
                  if (!project) return null;
                  return (
                    <div>
                      {provider.portfolio.length <= 1 && (
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <p className="text-[10px] font-semibold text-foreground">{project.title}</p>
                          {project.beforeAfter && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-primary/10 text-primary text-[9px] font-bold">
                              <ArrowLeftRight className="w-2.5 h-2.5" />
                              Before/After
                            </span>
                          )}
                        </div>
                      )}
                      {project.beforeAfter ? (
                        <BeforeAfterSlider
                          beforeImage={project.beforeAfter.before}
                          afterImage={project.beforeAfter.after}
                          height="h-36"
                        />
                      ) : (
                        <div className="flex gap-1.5 overflow-x-auto scrollbar-hide snap-x">
                          {project.photos.map((photo, i) => (
                            <img
                              key={i}
                              src={photo}
                              alt={`${project.title} ${i + 1}`}
                              className="w-28 h-20 rounded-lg object-cover snap-center shrink-0"
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            {!hasActivePlan || planLoading ? <ContactLockNotice loading={planLoading} copy={requestCopy} /> : <div className="space-y-1.5">
              <button
                onClick={() => setShowBooking(true)}
                className="w-full py-2.5 rounded-xl gradient-trust text-xs font-semibold text-primary-foreground active:scale-[0.98] transition-transform flex items-center justify-center gap-1"
              >
                <Calendar className="w-3.5 h-3.5" />
                {translate(requestCopy.cta)}
              </button>
              <p className="text-[10px] text-muted-foreground flex items-center justify-center gap-1 text-center">
                <Lock className="w-3 h-3 shrink-0" />{unlockLine(requestCopy)}
              </p>
            </div>}
            <div className="flex items-center justify-center gap-4 mt-2">
              <button onClick={() => setReport("service")} className="flex items-center gap-1 text-[10px] text-destructive/70 hover:text-destructive">
                <Flag className="w-3 h-3" />{translate("Report service")}
              </button>
              <button onClick={() => setReport("person")} className="flex items-center gap-1 text-[10px] text-destructive/70 hover:text-destructive">
                <Flag className="w-3 h-3" />{translate("Report provider")}
              </button>
              <BlockUserButton small listingId={String(provider.id)} name={provider.name} label="Block" />
            </div>
          </div>
        </div>
      </div>
      {report && <ReportListingModal kind={report} listingTitle={provider.name} listingId={String(provider.id)} onClose={() => setReport(null)} />}

      {showBooking && (
        <ServiceBookingModal
          provider={provider}
          onClose={() => setShowBooking(false)}
          onChat={() => setShowBooking(false)}
        />
      )}
    </>
  );
};

export default ServiceCard;
