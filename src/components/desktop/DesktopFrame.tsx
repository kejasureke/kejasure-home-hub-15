import type { ReactNode } from "react";

/**
 * Wraps mobile screens on desktop. The transform makes the frame the containing
 * block for the screens' fixed headers, sheets and overlays, so they stay inside
 * the readable column instead of stretching across the window.
 */
const DesktopFrame = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`relative h-screen overflow-hidden [transform:translateZ(0)] ${className}`}>
    <div className="h-full overflow-y-auto overflow-x-hidden">{children}</div>
  </div>
);

export default DesktopFrame;
