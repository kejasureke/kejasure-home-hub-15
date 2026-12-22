import { invokeAppService } from "@/lib/appServices";
import { translate, useLanguage } from "@/lib/language";
import { useState, useEffect } from "react";
import { ArrowLeft, Bell, Lock, Globe, Trash2, Moon, Sun, Eye, Shield, ChevronRight, ToggleLeft, ToggleRight, Smartphone, MapPin, Volume2, Share2 } from "lucide-react";
import { useOverlayClose } from "@/hooks/useOverlayClose";
import { useTheme } from "@/hooks/useTheme";
import { toast } from "@/hooks/use-toast";
import { isDespia, requestBiometric, getCurrentLocation, openNativeSettings, haptic } from "@/lib/despia";
import LegalContent, { legalTitles, type LegalDocument } from "@/components/LegalContent";
import ShareKejaSureSheet from "@/components/ShareKejaSureSheet";
import { Button } from "@/components/ui/button";
import { useLowData } from "@/lib/houseHunting";
import { Switch } from "@/components/ui/switch";
import BlockedUsersList from "@/components/BlockedUsersList";
import LinkedDevicesScreen from "@/components/LinkedDevicesScreen";
import { useDesktopMode, DESKTOP_BUILD } from "@/lib/desktopMode";
import { unlinkThisComputer } from "@/lib/deviceLink";
import { supabase } from "@/integrations/supabase/client";
import { desktopNative, confirmDesktopAction } from "@/lib/desktopNative";
import DesktopWindow from "@/components/desktop/DesktopWindow";

interface SettingsScreenProps {
  onBack: () => void;
}

const BIOMETRIC_KEY = "kejasure_biometric_enabled";
const LOCATION_KEY = "kejasure_location_enabled";

const SettingsScreen = ({ onBack }: SettingsScreenProps) => {
  const phoneOnly = !useDesktopMode();
  const lowData = useLowData();
  const { language, setLanguage } = useLanguage();
  const { closing, triggerClose } = useOverlayClose(onBack);
  const { theme, setTheme } = useTheme();
  const [deleting, setDeleting] = useState(false);
  const deleteMyAccount = async () => {
    setDeleting(true);
    if (!await confirmDesktopAction("Confirm account deletion")) { setDeleting(false); return; }
    const { error } = await invokeAppService("delete-account", { body: { confirm: "DELETE" } });
    if (error) { setDeleting(false); toast({ title: "Couldn't delete account", description: "Please try again." }); return; }
    await supabase.auth.signOut();
    localStorage.clear();
    window.location.href = "/";
  };
  const [pushEnabled, setPushEnabled] = useState(true);
  const [smsEnabled, setSmsEnabled] = useState(true);
  const [priceAlerts, setPriceAlerts] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [locationEnabled, setLocationEnabled] = useState(() => {
    try { return localStorage.getItem(LOCATION_KEY) !== "false"; } catch { return true; }
  });
  const [biometricEnabled, setBiometricEnabled] = useState(() => {
    try { return localStorage.getItem(BIOMETRIC_KEY) === "true"; } catch { return false; }
  });
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showLinked, setShowLinked] = useState(false);
  const isDesktop = useDesktopMode();
  const [legalDocument, setLegalDocument] = useState<LegalDocument | null>(null);
  const [showVisibility, setShowVisibility] = useState(false);
  const [visibility, setVisibility] = useState<"everyone" | "verified" | "private">("everyone");
  const [showPinFlow, setShowPinFlow] = useState(false);
  const [showShareSheet, setShowShareSheet] = useState(false);
  const [pinStep, setPinStep] = useState<"current" | "new" | "confirm" | "otp" | "done">("current");
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [pinError, setPinError] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [otpResendIn, setOtpResendIn] = useState(0);
  const maskedPhone = "+254 712 ••• 678";

  useEffect(() => {
    if (otpResendIn <= 0) return;
    const t = setInterval(() => setOtpResendIn((v) => v - 1), 1000);
    return () => clearInterval(t);
  }, [otpResendIn]);

  const toggleBiometric = async () => {
    if (!biometricEnabled) {
      if (!isDespia() && !desktopNative()) {
        toast({
          title: "Biometric login unavailable",
          description: "This feature is only available inside the Despia native app.",
          variant: "destructive",
        });
        return;
      }
      const result = await requestBiometric();
      if (result.success) {
        setBiometricEnabled(true);
        try { localStorage.setItem(BIOMETRIC_KEY, "true"); } catch {}
        toast({ title: "Biometric login enabled", description: "You can now unlock with fingerprint or face" });
      } else {
        toast({
          title: "Biometric setup failed",
          description: result.error || "Try again later in Settings.",
          variant: "destructive",
        });
      }
    } else {
      setBiometricEnabled(false);
      try { localStorage.setItem(BIOMETRIC_KEY, "false"); } catch {}
    }
  };

  const toggleLocation = async () => {
    if (!locationEnabled) {
      try {
        await getCurrentLocation();
        setLocationEnabled(true);
        try { localStorage.setItem(LOCATION_KEY, "true"); } catch {}
        toast({ title: "Location enabled", description: "Nearby listings and maps will use your location." });
      } catch (err: any) {
        toast({
          title: "Location unavailable",
          description: err?.message || "Check your device location settings.",
          variant: "destructive",
        });
        if (isDespia()) openNativeSettings();
      }
    } else {
      setLocationEnabled(false);
      try { localStorage.setItem(LOCATION_KEY, "false"); } catch {}
    }
  };

  const generateOtp = () => {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setOtpCode(code);
    setOtpInput("");
    setOtpResendIn(30);
  };

  const visibilityLabel = visibility === "everyone" ? "Everyone" : visibility === "verified" ? "Verified users only" : "Private";

  const closePinFlow = () => {
    setShowPinFlow(false);
    setPinStep("current");
    setCurrentPin("");
    setNewPin("");
    setConfirmPin("");
    setPinError("");
    setOtpCode("");
    setOtpInput("");
    setOtpResendIn(0);
  };

  const handlePinSubmit = () => {
    setPinError("");
    if (pinStep === "current") {
      if (currentPin.length !== 4) return setPinError("Enter your 4-digit PIN");
      setPinStep("new");
    } else if (pinStep === "new") {
      if (newPin.length !== 4) return setPinError("New PIN must be 4 digits");
      if (newPin === currentPin) return setPinError("New PIN must differ from current");
      setPinStep("confirm");
    } else if (pinStep === "confirm") {
      if (confirmPin !== newPin) return setPinError("PINs do not match");
      generateOtp();
      setPinStep("otp");
    } else if (pinStep === "otp") {
      if (otpInput.length !== 6) return setPinError("Enter the 6-digit code");
      if (otpInput !== otpCode) return setPinError("Incorrect code. Try again.");
      setPinStep("done");
    }
  };

  const Toggle = ({ enabled, onToggle }: { enabled: boolean; onToggle: () => void }) => (
    <button onClick={onToggle} className="shrink-0">
      {enabled ? (
        <ToggleRight className="w-8 h-8 text-primary" />
      ) : (
        <ToggleLeft className="w-8 h-8 text-muted-foreground" />
      )}
    </button>
  );

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className="mb-5">
      <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 px-1">{title}</h3>
      <div className="space-y-1 bg-card rounded-2xl card-shadow overflow-hidden">{children}</div>
    </div>
  );

  const SettingRow = ({ icon: Icon, label, subtitle, right, onClick }: { icon: any; label: string; subtitle?: string; right: React.ReactNode; onClick?: () => void }) => {
    const content = (
      <>
        <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center shrink-0">
          <Icon className="w-4 h-4 text-primary" />
        </div>
        <div className="flex-1 min-w-0 text-left">
          <p className="text-sm font-semibold">{label}</p>
          {subtitle && <p className="text-[11px] text-muted-foreground">{subtitle}</p>}
        </div>
        {right}
      </>
    );
    return onClick ? (
      <button onClick={onClick} className="w-full flex items-center gap-3 p-4 border-b border-border last:border-b-0 active:bg-secondary/40 transition-colors">
        {content}
      </button>
    ) : (
      <div className="flex items-center gap-3 p-4 border-b border-border last:border-b-0">{content}</div>
    );
  };

  return (
    <div className={`fixed inset-0 z-[60] bg-background overflow-y-auto ${closing ? "animate-slide-down" : "animate-slide-up"}`}>
      <div className="sticky top-0 z-10 glass-surface border-b border-border px-4 pb-3 pt-safe-compact flex items-center gap-3">
        <button onClick={triggerClose} className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <h1 className="text-base font-bold">{translate("Settings")}</h1>
      </div>

      <div className="px-4 py-5 pb-20">
        <Section title={translate("Notifications")}>
          <SettingRow icon={Bell} label={translate("Push Notifications")} subtitle={translate("Listing alerts & messages")} right={<Toggle enabled={pushEnabled} onToggle={() => setPushEnabled(!pushEnabled)} />} />
          {!DESKTOP_BUILD && phoneOnly && <SettingRow icon={Smartphone} label={translate("SMS Alerts")} subtitle={translate("Important updates via SMS")} right={<Toggle enabled={smsEnabled} onToggle={() => setSmsEnabled(!smsEnabled)} />} />}
          <SettingRow icon={Bell} label={translate("Price Drop Alerts")} subtitle={translate("Get notified on price changes")} right={<Toggle enabled={priceAlerts} onToggle={() => setPriceAlerts(!priceAlerts)} />} />
          <SettingRow icon={Volume2} label={translate("Notification Sound")} subtitle={translate("Play sound for alerts")} right={<Toggle enabled={soundEnabled} onToggle={() => setSoundEnabled(!soundEnabled)} />} />
        </Section>

        <Section title={translate("Privacy & Security")}>
          {!DESKTOP_BUILD && phoneOnly && <SettingRow icon={Lock} label={translate("Biometric Login")} subtitle={translate("Use fingerprint or face unlock")} right={<Toggle enabled={biometricEnabled} onToggle={toggleBiometric} />} />}
          {!DESKTOP_BUILD && phoneOnly && <SettingRow icon={MapPin} label={translate("Location Services")} subtitle={translate("Nearby listings & map features")} right={<Toggle enabled={locationEnabled} onToggle={toggleLocation} />} />}
          <SettingRow icon={Eye} label={translate("Profile Visibility")} subtitle={translate(visibilityLabel)} right={<ChevronRight className="w-4 h-4 text-muted-foreground" />} onClick={() => setShowVisibility(true)} />
          {!DESKTOP_BUILD && phoneOnly && <SettingRow icon={Shield} label={translate("Change PIN")} subtitle={translate("Update your 4-digit PIN")} right={<ChevronRight className="w-4 h-4 text-muted-foreground" />} onClick={() => setShowPinFlow(true)} />}
        </Section>

        <Section title={translate("Preferences")}>
          <SettingRow icon={Smartphone} label={translate("Low-data browsing")} subtitle={translate("Photos load only when you choose")} right={<Switch aria-label={translate("Low-data browsing")} checked={lowData.enabled} onCheckedChange={lowData.setEnabled} />} />
          <SettingRow
            icon={theme === "dark" ? Moon : Sun}
            label={translate("Appearance")}
            subtitle={theme === "dark" ? translate("Dark mode") : translate("Light mode")}
            right={
              <div className="p-1 rounded-lg bg-secondary flex gap-1">
                <button
                  onClick={() => setTheme("light")}
                  className={`flex items-center justify-center w-8 h-7 rounded-md transition-all ${
                    theme === "light" ? "bg-card card-shadow text-foreground" : "text-muted-foreground"
                  }`}
                  aria-label={translate("Light mode")}
                >
                  <Sun className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setTheme("dark")}
                  className={`flex items-center justify-center w-8 h-7 rounded-md transition-all ${
                    theme === "dark" ? "bg-card card-shadow text-foreground" : "text-muted-foreground"
                  }`}
                  aria-label={translate("Dark mode")}
                >
                  <Moon className="w-3.5 h-3.5" />
                </button>
              </div>
            }
          />
          <SettingRow
            icon={Globe}
            label={translate("Language")}
            subtitle={language === "en" ? translate("English") : translate("Kiswahili")}
            right={
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value === "sw" ? "sw" : "en")}
                className="text-xs font-semibold bg-secondary rounded-lg px-3 py-1.5 text-foreground border-none focus:outline-hidden focus:ring-2 focus:ring-primary/20"
              >
                <option value="en">English</option>
                <option value="sw">Kiswahili</option>
              </select>
            }
          />
        </Section>

        <Section title={translate("Share KejaSure")}>
          <button
            onClick={() => {
              haptic("light");
              setShowShareSheet(true);
            }}
            className="w-full flex items-center gap-3 p-4"
          >
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <Share2 className="w-4 h-4 text-primary" />
            </div>
            <div className="flex-1 text-left">
              <p className="text-sm font-semibold">{translate("Share with a friend")}</p>
              <p className="text-[11px] text-muted-foreground">{translate("WhatsApp, SMS, email or copy link")}</p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </button>
        </Section>

        <Section title={translate("Account")}>
          {DESKTOP_BUILD || isDesktop ? (
            <button onClick={async () => { if (await confirmDesktopAction("Unlink this computer from KejaSure")) await unlinkThisComputer(); }} className="w-full flex items-center gap-3 p-4">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0"><Smartphone className="w-4 h-4 text-primary" /></div>
              <div className="flex-1 text-left"><p className="text-sm font-semibold">Log out of this computer</p><p className="text-[11px] text-muted-foreground">Scan the code again with your phone to come back</p></div>
            </button>
          ) : (
            <button onClick={() => setShowLinked(true)} className="w-full flex items-center gap-3 p-4">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0"><Smartphone className="w-4 h-4 text-primary" /></div>
              <div className="flex-1 text-left"><p className="text-sm font-semibold">Linked computers</p><p className="text-[11px] text-muted-foreground">Use KejaSure on your Mac or Windows PC</p></div>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </button>
          )}
          {DESKTOP_BUILD || isDesktop ? (
            <p className="p-4 text-[11px] text-muted-foreground">{translate("Account deletion, phone number and linked computers are managed in the KejaSure phone app.")}</p>
          ) : (
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="w-full flex items-center gap-3 p-4 text-destructive"
          >
            <div className="w-8 h-8 rounded-lg bg-destructive/10 flex items-center justify-center shrink-0">
              <Trash2 className="w-4 h-4 text-destructive" />
            </div>
            <div className="flex-1 text-left">
              <p className="text-sm font-semibold">{translate("Delete Account")}</p>
              <p className="text-[11px] text-destructive/70">Permanently delete your account and data</p>
            </div>
          </button>
          )}
        </Section>

        <Section title={translate("Blocked users")}>
          <BlockedUsersList />
        </Section>

        <Section title={translate("Legal & Data")}>
          {(["privacy", "terms"] as const).map((document) => (
            <Button key={document} variant="ghost" onClick={() => setLegalDocument(document)} className="w-full h-auto p-4 justify-between rounded-none">
              <span className="flex items-center gap-3"><Shield className="w-4 h-4 text-primary" />{translate(legalTitles[document])}</span>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </Button>
          ))}
        </Section>

        <p className="text-center text-[10px] text-muted-foreground mt-4">{translate("KejaSure v1.0.0 · Made in Kenya 🇰🇪")}</p>
      </div>

      {showShareSheet && <ShareKejaSureSheet onClose={() => setShowShareSheet(false)} />}

      {!DESKTOP_BUILD && showLinked && <LinkedDevicesScreen onBack={() => setShowLinked(false)} />}
      {/* Delete Confirmation */}
      {!DESKTOP_BUILD && showDeleteConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-foreground/40 backdrop-blur-sm" onClick={() => setShowDeleteConfirm(false)}>
          <div className="w-[85%] max-w-sm bg-card rounded-3xl p-6 animate-scale-in" onClick={(e) => e.stopPropagation()}>
            <div className="flex flex-col items-center mb-5">
              <div className="w-14 h-14 rounded-full bg-destructive/10 flex items-center justify-center mb-3">
                <Trash2 className="w-7 h-7 text-destructive" />
              </div>
              <h3 className="text-lg font-bold">{translate("Delete Account")}</h3>
              <p className="text-sm text-muted-foreground text-center mt-1">
                {translate("This removes your account, profile, listings, messages, requests and uploaded files. Purchase records and provider-held copies require separate handling. Store subscriptions must be cancelled in your store settings.")}
              </p>
            </div>
            <Button variant="destructive" disabled={deleting} onClick={deleteMyAccount} className="w-full mb-2">
              {deleting ? "Deleting…" : "Delete my account permanently"}
            </Button>
            <Button variant="ghost" onClick={() => setShowDeleteConfirm(false)} className="w-full">
              {translate("Cancel")} </Button>
          </div>
        </div>
      )}

      {legalDocument && (
        <div className="fixed inset-0 z-[80] bg-background overflow-y-auto">
          <header className="sticky top-0 z-10 bg-background border-b border-border pt-safe-compact pb-3 px-4 flex items-center gap-3">
            <Button variant="secondary" size="icon" aria-label={translate("Back to Settings")} onClick={() => setLegalDocument(null)}><ArrowLeft /></Button>
            <h2 className="text-base font-bold">{translate(legalTitles[legalDocument])}</h2>
          </header>
          <div className="px-5 py-6 pb-32"><LegalContent document={legalDocument} /></div>
        </div>
      )}

      {/* Profile Visibility */}
      {showVisibility && (
        <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-foreground/40 backdrop-blur-sm" onClick={() => setShowVisibility(false)}>
          <div className="w-full sm:w-[85%] sm:max-w-sm bg-card rounded-t-3xl sm:rounded-3xl p-6 animate-slide-up" onClick={(e) => e.stopPropagation()}>
            <div className="flex flex-col items-center mb-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-2">
                <Eye className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-lg font-bold">{translate("Profile Visibility")}</h3>
              <p className="text-xs text-muted-foreground text-center mt-1">Choose who can see your profile and contact details</p>
            </div>
            <div className="space-y-2 mb-4">
              {([
                { id: "everyone", label: "Everyone", desc: "All KejaSure users can view your profile" },
                { id: "verified", label: "Verified users only", desc: "Only KYC-verified users can view" },
                { id: "private", label: "Private", desc: "Only people you message can view" },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setVisibility(opt.id)}
                  className={`w-full p-3 rounded-xl border text-left transition-colors ${
                    visibility === opt.id ? "border-primary bg-primary/5" : "border-border bg-secondary/30"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">{translate(opt.label)}</p>
                    <div className={`w-4 h-4 rounded-full border-2 ${visibility === opt.id ? "border-primary bg-primary" : "border-muted-foreground"}`} />
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{translate(opt.desc)}</p>
                </button>
              ))}
            </div>
            <button onClick={() => setShowVisibility(false)} className="w-full py-3.5 rounded-xl gradient-trust text-primary-foreground text-sm font-bold active:scale-[0.98] transition-transform">
              {translate("Save")} </button>
          </div>
        </div>
      )}

      {/* Change PIN */}
      {!DESKTOP_BUILD && showPinFlow && (
        <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-foreground/40 backdrop-blur-sm" onClick={closePinFlow}>
          <div className="w-full sm:w-[85%] sm:max-w-sm bg-card rounded-t-3xl sm:rounded-3xl p-6 animate-slide-up" onClick={(e) => e.stopPropagation()}>
            {pinStep === "done" ? (
              <div className="flex flex-col items-center py-2">
                <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mb-3">
                  <Shield className="w-7 h-7 text-primary" />
                </div>
                <h3 className="text-lg font-bold">{translate("PIN Updated")}</h3>
                <p className="text-sm text-muted-foreground text-center mt-1 mb-5">Your 4-digit PIN has been changed successfully.</p>
                <button onClick={closePinFlow} className="w-full py-3.5 rounded-xl gradient-trust text-primary-foreground text-sm font-bold active:scale-[0.98] transition-transform">
                  {translate("Done")} </button>
              </div>
            ) : pinStep === "otp" ? (
              <>
                <div className="flex flex-col items-center mb-4">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-2">
                    <Smartphone className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="text-lg font-bold">{translate("Verify it's you")}</h3>
                  <p className="text-xs text-muted-foreground text-center mt-1">
                    Enter the 6-digit code sent to <span className="font-semibold text-foreground">{maskedPhone}</span>
                  </p>
                </div>
                <div className="bg-accent/15 border border-accent/30 rounded-xl px-3 py-2 mb-3 text-center">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Demo code (mock SMS)</p>
                  <p className="text-lg font-bold tracking-[0.3em] text-foreground">{otpCode}</p>
                </div>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={6}
                  autoFocus
                  value={otpInput}
                  onChange={(e) => {
                    setOtpInput(e.target.value.replace(/\D/g, "").slice(0, 6));
                    setPinError("");
                  }}
                  className="w-full text-center text-2xl tracking-[0.4em] font-bold bg-secondary rounded-xl py-4 mb-2 border-none focus:outline-hidden focus:ring-2 focus:ring-primary/30"
                  placeholder="••••••"
                />
                {pinError && <p className="text-xs text-destructive text-center mb-2">{translate(pinError)}</p>}
                <div className="text-center mb-2">
                  {otpResendIn > 0 ? (
                    <p className="text-[11px] text-muted-foreground">{translate("Resend in")} <span className="font-semibold text-primary">{otpResendIn}s</span></p>
                  ) : (
                    <button onClick={generateOtp} className="text-[11px] font-semibold text-primary">{translate("Resend code")}</button>
                  )}
                </div>
                <button onClick={handlePinSubmit} className="w-full py-3.5 rounded-xl gradient-trust text-primary-foreground text-sm font-bold mt-2 active:scale-[0.98] transition-transform">
                  {translate("Verify & Update PIN")} </button>
                <button onClick={closePinFlow} className="w-full py-3 rounded-xl text-sm font-semibold text-muted-foreground">
                  {translate("Cancel")} </button>
              </>
            ) : (
              <>
                <div className="flex flex-col items-center mb-4">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-2">
                    <Shield className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="text-lg font-bold">
                    {pinStep === "current" ? "Enter Current PIN" : pinStep === "new" ? "Set New PIN" : "Confirm New PIN"}
                  </h3>
                  <p className="text-xs text-muted-foreground text-center mt-1">
                    {pinStep === "current" ? "Verify it's really you" : pinStep === "new" ? "Choose a new 4-digit PIN" : "Re-enter your new PIN"}
                  </p>
                </div>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  autoFocus
                  value={pinStep === "current" ? currentPin : pinStep === "new" ? newPin : confirmPin}
                  onChange={(e) => {
                    const v = e.target.value.replace(/\D/g, "").slice(0, 4);
                    setPinError("");
                    if (pinStep === "current") setCurrentPin(v);
                    else if (pinStep === "new") setNewPin(v);
                    else setConfirmPin(v);
                  }}
                  className="w-full text-center text-3xl tracking-[0.6em] font-bold bg-secondary rounded-xl py-4 mb-2 border-none focus:outline-hidden focus:ring-2 focus:ring-primary/30"
                  placeholder="••••"
                />
                {pinError && <p className="text-xs text-destructive text-center mb-2">{translate(pinError)}</p>}
                <button onClick={handlePinSubmit} className="w-full py-3.5 rounded-xl gradient-trust text-primary-foreground text-sm font-bold mt-2 active:scale-[0.98] transition-transform">
                  {pinStep === "confirm" ? "Send SMS Code" : "Continue"}
                </button>
                <button onClick={closePinFlow} className="w-full py-3 rounded-xl text-sm font-semibold text-muted-foreground">
                  {translate("Cancel")} </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default function AdaptiveSettingsScreen(props: SettingsScreenProps) {
  return <DesktopWindow title="Settings" onClose={props.onBack}><SettingsScreen {...props} /></DesktopWindow>;
}