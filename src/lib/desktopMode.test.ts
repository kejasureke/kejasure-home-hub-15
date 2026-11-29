import { describe, it, expect, vi, afterEach } from "vitest";
import { computeDesktopMode, isDesktopWindow } from "./desktopMode";

afterEach(() => vi.restoreAllMocks());

describe("computeDesktopMode", () => {
  it("keeps mobile at 768px", () => expect(computeDesktopMode(768, "Mozilla")).toBe(false));
  it("uses desktop above 768px", () => expect(computeDesktopMode(769, "Mozilla")).toBe(true));
  it("always mobile inside Despia", () => expect(computeDesktopMode(1920, "Mozilla Despia/1.0")).toBe(false));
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
