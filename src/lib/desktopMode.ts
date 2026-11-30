import { useEffect, useState } from "react";
import { isDespia } from "@/lib/despia";
import { desktopNative } from "./desktopNative";

export const DESKTOP_MIN_WIDTH = 769;

/** Desktop layout only for wide browser windows; Despia always gets the mobile UI. */
export function computeDesktopMode(width: number, userAgent: string, hasDesktopBridge = false): boolean {
  if (userAgent.toLowerCase().includes("despia")) return false;
  return hasDesktopBridge || width >= DESKTOP_MIN_WIDTH;
}

export const DESKTOP_PLAN_NOTICE = "Manage your plan and boosts in the KejaSure phone app. This computer uses the same plan.";

/** Read at action time as well as render time, including immediately after a resize. */
export function isDesktopWindow(): boolean {
  return typeof window !== "undefined" && !isDespia() && computeDesktopMode(window.innerWidth, navigator.userAgent, !!desktopNative());
}

export function useDesktopMode(): boolean {
  const read = isDesktopWindow;
  const [desktop, setDesktop] = useState(read);
  useEffect(() => {
    const check = () => setDesktop(read());
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);
  return desktop;
}
