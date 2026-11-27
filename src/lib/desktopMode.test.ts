import { describe, it, expect } from "vitest";
import { computeDesktopMode } from "./desktopMode";

describe("computeDesktopMode", () => {
  it("keeps mobile at 768px", () => expect(computeDesktopMode(768, "Mozilla")).toBe(false));
  it("uses desktop above 768px", () => expect(computeDesktopMode(769, "Mozilla")).toBe(true));
  it("always mobile inside Despia", () => expect(computeDesktopMode(1920, "Mozilla Despia/1.0")).toBe(false));
});
