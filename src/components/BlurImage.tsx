import { useState, ImgHTMLAttributes } from "react";
import logoIconGreen from "@/assets/logo-icon-green.png";
import { isDesktopWindow, useDesktopMode } from "@/lib/desktopMode";

interface BlurImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  wrapperClassName?: string;
  /** Overlay the KejaSure watermark + block saving. Default true. */
  watermark?: boolean;
}

/**
 * Progressive blur-up image with a KejaSure watermark overlay.
 * Long-press save, right-click save and drag-out are disabled so photos
 * can't easily be lifted and re-listed elsewhere.
 */
const BlurImage = ({
  src,
  alt,
  className = "",
  wrapperClassName = "",
  watermark = true,
  loading = "lazy",
  decoding = "async",
  onLoad,
  ...rest
}: BlurImageProps) => {
  const desktop = useDesktopMode();
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const loaded = loadedSrc === src;
  return (
    <div className={`relative overflow-hidden select-none ${wrapperClassName}`}>
      <div
        aria-hidden
        className={`absolute inset-0 bg-secondary/60 transition-opacity duration-500 ${
          loaded ? "opacity-0" : "opacity-100 animate-pulse"
        }`}
      />
      <img
        {...rest}
        key={src}
        src={src}
        alt={alt}
        loading={loading}
        decoding={decoding}
        draggable={desktop}
        onContextMenu={(e) => { if (!isDesktopWindow()) e.preventDefault(); }}
        onDragStart={(e) => { if (!isDesktopWindow()) e.preventDefault(); }}
        onLoad={(event) => { setLoadedSrc(src); onLoad?.(event); }}
        style={{ ...(desktop ? {} : { WebkitTouchCallout: "none", WebkitUserSelect: "none" }), ...(rest.style || {}) }}
        className={`${className} transition-opacity duration-300 motion-reduce:transition-none ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
      />

      {watermark && loaded && (
        <>
          {/* Tiled diagonal wordmark */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 flex flex-col justify-around opacity-[0.13] overflow-hidden"
          >
            {[0, 1, 2, 3].map((row) => (
              <div
                key={row}
                className="flex justify-around -rotate-[24deg] whitespace-nowrap"
              >
                {[0, 1, 2].map((col) => (
                  <span
                    key={col}
                    className="text-[10px] font-extrabold tracking-[0.2em] text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]"
                  >
                    KEJASURE
                  </span>
                ))}
              </div>
            ))}
          </div>

          {/* Corner logo badge */}
          <div
            aria-hidden
            className="pointer-events-none absolute bottom-1.5 right-1.5 flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-white/85 backdrop-blur-[2px] shadow-sm"
          >
            <img src={logoIconGreen} alt="" className="w-3 h-3" draggable={false} />
            <span className="text-[8px] font-bold tracking-wide">
              <span className="text-[#1A6B3C]">Keja</span>
              <span className="text-[#F5A623]">Sure</span>
            </span>
          </div>
        </>
      )}

      {/* Transparent shield: stops long-press "save image" reaching the <img> */}
      {watermark && (
        <div aria-hidden className="absolute inset-0 pointer-events-none" style={{ WebkitTouchCallout: "none" }} />
      )}
    </div>
  );
};

export default BlurImage;
