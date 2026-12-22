import { describe, it, expect, vi, afterEach } from "vitest";
import { computeDesktopMode, isDesktopWindow } from "./desktopMode";

afterEach(() => { delete window.kejasureDesktop; vi.restoreAllMocks(); });

describe("computeDesktopMode", () => {
  it("does not infer native layout from a bridge without isDesktop=true", () => {
    vi.spyOn(window, "innerWidth", "get").mockReturnValue(600);
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Windows");
    window.kejasureDesktop = { isDesktop: false } as NonNullable<typeof window.kejasureDesktop>;
    expect(isDesktopWindow()).toBe(false);
  });
  it("keeps mobile at 768px", () => expect(computeDesktopMode(768, "Mozilla")).toBe(false));
  it("uses desktop above 768px", () => expect(computeDesktopMode(769, "Mozilla")).toBe(true));
  it("always mobile inside Despia", () => expect(computeDesktopMode(1920, "Mozilla Despia/1.0")).toBe(false));
  it("uses the native desktop program even below 769px", () => expect(computeDesktopMode(600, "Mozilla", true)).toBe(true));
  it("never replaces Despia with desktop even when the bridge exists", () => expect(computeDesktopMode(600, "Despia", true)).toBe(false));
  it("rechecks desktop restrictions after resizing a phone window", () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla");
    const width = vi.spyOn(window, "innerWidth", "get");
    width.mockReturnValue(768);
    expect(isDesktopWindow()).toBe(false);
    width.mockReturnValue(769);
    expect(isDesktopWindow()).toBe(true);
    width.mockReturnValue(393);
    expect(isDesktopWindow()).toBe(false);
  });
  it("keeps Despia phone behavior in a wide window", () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla DESPIA/1.0");
    vi.spyOn(window, "innerWidth", "get").mockReturnValue(1920);
    expect(isDesktopWindow()).toBe(false);
  });
});
