import { useCallback, useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { RefreshCw, Smartphone } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { deviceLink, deviceName, encodeLinkQr, saveLink } from "@/lib/deviceLink";

interface Props { onLinked: () => void }

// Desktop has no sign-up or payments: it is linked from the phone app by QR.
const DesktopLinkScreen = ({ onLinked }: Props) => {
  const [qr, setQr] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "expired" | "error">("loading");
  const link = useRef<{ id: string; poll: string } | null>(null);

  const start = useCallback(async () => {
    setState("loading");
    const { data } = await deviceLink<{ id: string; scan: string; poll: string }>({ action: "create", device_name: deviceName() });
    if (!data) { setState("error"); return; }
    link.current = { id: data.id, poll: data.poll };
    setQr(encodeLinkQr(data.id, data.scan));
    setState("ready");
  }, []);

  useEffect(() => { void start(); }, [start]);

  useEffect(() => {
    if (state !== "ready") return;
    const t = setInterval(async () => {
      const l = link.current;
      if (!l) return;
      const { data } = await deviceLink<any>({ action: "poll", id: l.id, poll: l.poll });
      if (!data) return;
      if (data.status === "expired") setState("expired");
      if (data.status === "linked") {
        clearInterval(t);
        await supabase.auth.setSession({ access_token: data.session.access_token, refresh_token: data.session.refresh_token });
        saveLink(l.id, l.poll);
        try {
          localStorage.setItem("kejasure_onboarded", "true");
          if (data.role) localStorage.setItem("kejasure_role", data.role);
          if (data.name) localStorage.setItem("kejasure_display_name", data.name);
          if (data.phone) localStorage.setItem("kejasure_phone", data.phone);
        } catch { /* */ }
        onLinked();
      }
    }, 2000);
    return () => clearInterval(t);
  }, [state, onLinked]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-8">
      <div className="max-w-3xl w-full grid md:grid-cols-2 gap-10 items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-foreground mb-2">Use KejaSure on your computer</h1>
          <p className="text-sm text-muted-foreground mb-6">Pata Keja, Be Sure.</p>
          <ol className="space-y-3 text-sm text-foreground">
            <li>1. Open KejaSure on your phone</li>
            <li>2. Go to <b>Profile → Settings → Linked computers</b></li>
            <li>3. Tap <b>Link a computer</b> and point your phone at this code</li>
          </ol>
          <p className="text-xs text-muted-foreground mt-6 flex items-center gap-2"><Smartphone className="w-4 h-4" />Don't have the app? Get KejaSure on the App Store or Google Play first.</p>
        </div>
        <div className="flex flex-col items-center">
          <div className="relative w-64 h-64 rounded-2xl bg-white p-4 flex items-center justify-center">
            {qr && state === "ready" && <QRCodeSVG value={qr} size={224} fgColor="#1A6B3C" data-testid="link-qr" />}
            {state !== "ready" && (
              <button onClick={start} className="flex flex-col items-center gap-2 text-sm font-semibold text-[#1A6B3C]">
                <RefreshCw className={`w-8 h-8 ${state === "loading" ? "animate-spin" : ""}`} />
                {state === "loading" ? "Loading code…" : state === "expired" ? "Code expired — tap to refresh" : "Couldn't load — tap to retry"}
              </button>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-3">The code refreshes every 2 minutes for your safety.</p>
        </div>
      </div>
    </div>
  );
};

export default DesktopLinkScreen;
