/** Native desktop capabilities are opt-in; width alone never grants access. */
export interface DesktopFile { name: string; mime: string; base64: string }
export interface KejaSureDesktop {
  isDesktop?: boolean;
  notify(title: string, body: string): void | Promise<unknown>;
  setBadge(count: number): void | Promise<unknown>;
  pickFiles(): Promise<DesktopFile[]>;
  saveFile(name: string, base64: string): void | Promise<unknown>;
  authenticate(reason: string): Promise<{ ok: boolean; available: boolean }>;
  savePortfolio(accountId: string, jsonString: string): Promise<unknown>;
  loadPortfolio(accountId: string): Promise<string | null>;
}

declare global {
  interface Window { kejasureDesktop?: KejaSureDesktop }
}

export function desktopNative(): KejaSureDesktop | undefined {
  if (typeof window === "undefined" || typeof navigator === "undefined") return;
  if (navigator.userAgent.toLowerCase().includes("despia")) return;
  // A phone browser must never invoke the desktop bridge.
  if (/android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent)) return;
  return window.kejasureDesktop?.isDesktop === true ? window.kejasureDesktop : undefined;
}

export async function pickDesktopFiles(): Promise<File[]> {
  const bridge = desktopNative();
  if (!bridge) return [];
  return (await bridge.pickFiles()).map(item => {
    const bytes = Uint8Array.from(atob(item.base64), (c) => c.charCodeAt(0));
    return new File([bytes], item.name, { type: item.mime });
  });
}

/** Absence uses the existing session; native errors/cancellation fail closed. */
export async function confirmDesktopAction(reason: string): Promise<boolean> {
  const bridge = desktopNative();
  if (!bridge) return true;
  try {
    const result = await bridge.authenticate(reason);
    return result.ok === true || result.available === false;
  } catch { return false; }
}

export function setDesktopBadge(count: number) {
  const bridge = desktopNative();
  if (!bridge) return;
  try { void Promise.resolve(bridge.setBadge(Math.max(0, Math.floor(count)))).catch(() => {}); } catch { /* best effort */ }
}

const notified = new Set<string>();
export function notifyDesktop(id: string, title: string, body: string) {
  const bridge = desktopNative();
  if (!bridge || document.hasFocus() || notified.has(id)) return;
  notified.add(id);
  if (notified.size > 1000) notified.delete(notified.values().next().value ?? "");
  try { void Promise.resolve(bridge.notify(title, body)).catch(() => {}); } catch { /* best effort */ }
}

export async function saveDesktopFile(name: string, blob: Blob): Promise<boolean> {
  const bridge = desktopNative();
  if (!bridge) return false;
  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read report"));
    reader.onload = () => {
      if (typeof reader.result !== "string") { reject(new Error("Could not read report")); return; }
      resolve(reader.result.slice(reader.result.indexOf(",") + 1));
    };
    reader.readAsDataURL(blob);
  });
  await bridge.saveFile(name, base64);
  return true;
}