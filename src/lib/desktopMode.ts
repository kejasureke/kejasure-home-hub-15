import { useEffect, useState } from "react";
import { isDespia } from "@/lib/despia";

export const DESKTOP_MIN_WIDTH = 769;

/** Desktop layout only for wide browser windows; Despia always gets the mobile UI. */
export function computeDesktopMode(width: number, userAgent: string): boolean {
  if (userAgent.toLowerCase().includes("despia")) return false;
  return width >= DESKTOP_MIN_WIDTH;
}

export function useDesktopMode(): boolean {
  const read = () =>
    typeof window !== "undefined" && !isDespia() && computeDesktopMode(window.innerWidth, navigator.userAgent);
  const [desktop, setDesktop] = useState(read);
  useEffect(() => {
    const check = () => setDesktop(read());
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);
  return desktop;
}
