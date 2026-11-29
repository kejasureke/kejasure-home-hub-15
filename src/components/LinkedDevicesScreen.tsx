import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Laptop, QrCode, X } from "lucide-react";
import QrScanner from "qr-scanner";
import { toast } from "@/hooks/use-toast";
import { haptic } from "@/lib/despia";
import { deviceLink, parseLinkQr } from "@/lib/deviceLink";
import { Button } from "@/components/ui/button";
import { confirmDesktopAction } from "@/lib/desktopNative";

interface Device { id: string; device_name: string; approved_at: string; last_seen_at: string | null }

const LinkedDevicesScreen = ({ onBack }: { onBack: () => void }) => {
  const [devices, setDevices] = useState<Device[]>([]);
  const [scanning, setScanning] = useState(false);
  const [pending, setPending] = useState<{ id: string; scan: string } | null>(null);
  const video = useRef<HTMLVideoElement>(null);

  const load = async () => {
    const { data } = await deviceLink<{ devices: Device[] }>({ action: "list" });
    setDevices(data?.devices ?? []);
  };
  useEffect(() => { void load(); }, []);

  useEffect(() => {
    if (!scanning || !video.current) return;
    const scanner = new QrScanner(video.current, (r) => {
      const parsed = parseLinkQr(r.data);
      if (!parsed) return;
      haptic("success");
      scanner.stop();
      setScanning(false);
      setPending(parsed);
    }, { preferredCamera: "environment", highlightScanRegion: true, returnDetailedScanResult: true });
    scanner.start().catch(() => {
      setScanning(false);
      toast({ title: "Camera not available", description: "Allow camera access for KejaSure in your phone settings.", variant: "destructive" });
    });
    return () => { scanner.stop(); scanner.destroy(); };
  }, [scanning]);

  const approve = async () => {
    if (!pending) return;
    const { data, error } = await deviceLink<{ device_name: string }>({ action: "approve", ...pending });
    setPending(null);
    if (error) { toast({ title: "Couldn't link", description: error, variant: "destructive" }); return; }
    toast({ title: `${data?.device_name ?? "Computer"} linked`, description: "Your account is now open on the computer." });
    setTimeout(load, 3000);
  };

  const revoke = async (id: string) => {
    if (!await confirmDesktopAction("Unlink this computer from KejaSure")) return;
    await deviceLink({ action: "revoke", id });
    haptic("light");
    setDevices((d) => d.filter((x) => x.id !== id));
    toast({ title: "Computer unlinked", description: "It will be signed out within a minute." });
  };

  return (
    <div className="fixed inset-0 z-[70] bg-background overflow-y-auto pb-32 animate-slide-up">
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur px-4 pb-3 pt-safe-compact flex items-center gap-3 border-b border-border">
        <button onClick={onBack} aria-label="Back" className="w-9 h-9 rounded-full bg-muted flex items-center justify-center"><ArrowLeft className="w-4 h-4" /></button>
        <h1 className="text-lg font-bold">Linked computers</h1>
      </div>
      <div className="p-4 space-y-4">
        <div className="rounded-2xl bg-primary/10 p-4 text-center">
          <Laptop className="w-10 h-10 text-primary mx-auto mb-2" />
          <p className="text-sm font-semibold">Use KejaSure on your Mac or Windows PC</p>
          <p className="text-xs text-muted-foreground mt-1 mb-3">Open the KejaSure desktop app and scan the code it shows.</p>
          <Button className="w-full" onClick={() => setScanning(true)}><QrCode className="w-4 h-4 mr-2" />Link a computer</Button>
        </div>
        <p className="text-xs font-semibold text-muted-foreground uppercase">Linked</p>
        {devices.length === 0 && <p className="text-sm text-muted-foreground">No computers linked yet.</p>}
        {devices.map((d) => (
          <div key={d.id} className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border">
            <Laptop className="w-5 h-5 text-primary" />
            <div className="flex-1">
              <p className="text-sm font-semibold">{d.device_name}</p>
              <p className="text-[11px] text-muted-foreground">Last active {new Date(d.last_seen_at ?? d.approved_at).toLocaleString()}</p>
            </div>
            <Button size="sm" variant="ghost" className="text-destructive" onClick={() => revoke(d.id)}>Unlink</Button>
          </div>
        ))}
      </div>

      {scanning && (
        <div className="fixed inset-0 z-[80] bg-black flex flex-col">
          <div className="pt-safe-compact px-4 pb-3 flex items-center justify-between text-white">
            <p className="font-semibold">Scan the code on your computer</p>
            <button onClick={() => setScanning(false)} aria-label="Close"><X className="w-6 h-6" /></button>
          </div>
          <video ref={video} className="flex-1 w-full object-cover" muted playsInline />
        </div>
      )}

      {pending && (
        <div className="fixed inset-0 z-[80] bg-foreground/40 flex items-center justify-center" onClick={() => setPending(null)}>
          <div className="w-[90%] max-w-sm bg-card rounded-3xl p-6 text-center" onClick={(e) => e.stopPropagation()}>
            <Laptop className="w-10 h-10 text-primary mx-auto mb-2" />
            <h3 className="text-lg font-bold mb-1">Link this computer?</h3>
            <p className="text-sm text-muted-foreground mb-5">Only approve if you are in front of the computer right now. It will get full access to your account.</p>
            <Button className="w-full mb-2" onClick={approve}>Approve</Button>
            <Button variant="ghost" className="w-full" onClick={() => setPending(null)}>Cancel</Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default LinkedDevicesScreen;
