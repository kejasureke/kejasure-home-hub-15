import type { ReactNode } from "react";

/**
 * Wraps mobile screens on desktop. The transform makes the frame the containing
 * block for the screens' fixed headers, sheets and overlays, so they fill the
 * available content area without covering the desktop navigation.
 */
const DesktopFrame = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`relative h-dvh w-full min-w-0 overflow-hidden [transform:translateZ(0)] ${className}`}>
    <div className="h-full w-full overflow-y-auto overflow-x-hidden">{children}</div>
  </div>
);

export default DesktopFrame;
