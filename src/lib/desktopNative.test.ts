import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { confirmDesktopAction, desktopNative, notifyDesktop, pickDesktopFiles, saveDesktopFile, setDesktopBadge } from "./desktopNative";
import { openCamera, requestBiometric, setAppBadgeCount } from "./despia";
import { downloadWorkspaceCsv } from "./desktopWorkspace";

const despia = vi.hoisted(() => vi.fn());
vi.mock("despia-native", () => ({ default: despia }));
const desktopUA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64)";
const bridge = () => ({ isDesktop: true, savePortfolio: vi.fn(), loadPortfolio: vi.fn(), notify: vi.fn(), setBadge: vi.fn(), pickFiles: vi.fn().mockResolvedValue([]), saveFile: vi.fn().mockResolvedValue(undefined), authenticate: vi.fn().mockResolvedValue({ ok: true, available: true }) });
let testBridge: ReturnType<typeof bridge>;
beforeEach(() => { vi.clearAllMocks(); vi.spyOn(navigator, "userAgent", "get").mockReturnValue(desktopUA); vi.spyOn(document, "hasFocus").mockReturnValue(false); testBridge = bridge(); window.kejasureDesktop = testBridge; });
afterEach(() => { delete window.kejasureDesktop; vi.restoreAllMocks(); });

describe("Optional KejaSure desktop bridge", () => {
  it("requires isDesktop to be exactly true", async () => {
    testBridge.isDesktop = false;
    expect(desktopNative()).toBeUndefined();
    await pickDesktopFiles();
    expect(testBridge.pickFiles).not.toHaveBeenCalled();
    delete window.kejasureDesktop?.isDesktop;
    expect(desktopNative()).toBeUndefined();
  });
  it("does not show system notifications while focused", () => {
    vi.spyOn(document, "hasFocus").mockReturnValue(true);
    notifyDesktop("focused-message", "New message", "Hello");
    expect(testBridge.notify).not.toHaveBeenCalled();
  });
  it("does not infer a bridge from a wide browser window", async () => {
    delete window.kejasureDesktop;
    expect(desktopNative()).toBeUndefined();
    expect(await pickDesktopFiles()).toEqual([]);
    expect(await confirmDesktopAction("Delete account")).toBe(true);
  });
  it("never calls the desktop bridge in a phone browser", async () => {
    const native = window.kejasureDesktop;
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (iPhone) Mobile Safari");
    setDesktopBadge(3); notifyDesktop("phone", "New message", "Hello");
    expect(await pickDesktopFiles()).toEqual([]);
    await confirmDesktopAction("Delete account");
    expect(native?.setBadge).not.toHaveBeenCalled();
    expect(native?.notify).not.toHaveBeenCalled();
    expect(native?.pickFiles).not.toHaveBeenCalled();
    expect(native?.authenticate).not.toHaveBeenCalled();
  });
  it("preserves Despia camera, Face ID and badge even with a desktop object", async () => {
    const native = window.kejasureDesktop;
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Despia iPhone");
    openCamera();
    const result = requestBiometric();
    window.onBioAuthSuccess?.();
    expect(await result).toEqual({ success: true });
    setAppBadgeCount(4);
    expect(despia).toHaveBeenCalledWith("camera://");
    expect(despia).toHaveBeenCalledWith("bioauth://");
    expect(despia).toHaveBeenCalledWith("applicationiconbadgenumber://?number=4");
    expect(native?.pickFiles).not.toHaveBeenCalled();
    expect(native?.authenticate).not.toHaveBeenCalled();
    expect(native?.setBadge).not.toHaveBeenCalled();
  });
  it("converts every selected photo and document into original File bytes", async () => {
    testBridge.pickFiles.mockResolvedValue([{ name: "photo.png", mime: "image/png", base64: "AAH/" }, { name: "document.pdf", mime: "application/pdf", base64: "UERG" }]);
    const files = await pickDesktopFiles();
    expect(files.map(f => [f.name, f.type, f.size])).toEqual([["photo.png", "image/png", 3], ["document.pdf", "application/pdf", 3]]);
    const bytes = await new Promise<Uint8Array>(resolve => { const r = new FileReader(); r.onload = () => resolve(new Uint8Array(r.result as ArrayBuffer)); if (!files[0]) throw new Error("Expected picked file"); r.readAsArrayBuffer(files[0]); });
    expect([...bytes]).toEqual([0, 1, 255]);
  });
  it("treats an empty selection as cancellation without advancing camera state", async () => {
    const captured = vi.fn();
    openCamera(captured);
    await vi.waitFor(() => expect(window.kejasureDesktop?.pickFiles).toHaveBeenCalled());
    expect(await pickDesktopFiles()).toEqual([]);
    expect(captured).not.toHaveBeenCalled();
  });
  it("continues only after successful authentication", async () => {
    expect(await confirmDesktopAction("Unlink computer")).toBe(true);
    expect(window.kejasureDesktop?.authenticate).toHaveBeenCalledWith("Unlink computer");
  });
  it("continues with the session when native authentication is unavailable", async () => {
    testBridge.authenticate.mockResolvedValue({ ok: false, available: false });
    expect(await confirmDesktopAction("Delete account")).toBe(true);
  });
  it("stops on native authentication cancellation", async () => {
    testBridge.authenticate.mockResolvedValue({ ok: false, available: true });
    expect(await confirmDesktopAction("Delete account")).toBe(false);
  });
  it("stops on native authentication errors", async () => {
    testBridge.authenticate.mockRejectedValue(new Error("Native error"));
    expect(await confirmDesktopAction("Delete account")).toBe(false);
  });
  it("sets unread badges and explicitly clears the inbox badge", () => {
    setAppBadgeCount(5); setAppBadgeCount(0);
    expect(testBridge.setBadge.mock.calls).toEqual([[5], [0]]);
  });
  it("notifies once for each arriving message or enquiry", () => {
    notifyDesktop("unique-message", "New message", "Hello");
    notifyDesktop("unique-message", "New message", "Hello");
    notifyDesktop("unique-enquiry", "New enquiry", "Listing");
    expect(testBridge.notify.mock.calls).toEqual([["New message", "Hello"], ["New enquiry", "Listing"]]);
  });
  it("saves Unicode CSV through the native Save window without a browser download", async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click");
    await downloadWorkspaceCsv([["Listing", "KES"], ["Nyumba 🏠", 55000]]);
    const call = testBridge.saveFile.mock.calls[0];
    expect(call?.[0]).toBe("KejaSure-listing-performance.csv");
    const decoded = new TextDecoder().decode(Uint8Array.from(atob(call?.[1] ?? ""), c => c.charCodeAt(0)));
    expect(decoded).toContain('"Nyumba 🏠","55000"');
    expect(click).not.toHaveBeenCalled();
    delete window.kejasureDesktop;
    expect(await saveDesktopFile("report.csv", new Blob(["test"]))).toBe(false);
  });
});