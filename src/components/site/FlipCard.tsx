import { useState, type KeyboardEvent, type ReactNode } from "react";
import { RotateCw } from "lucide-react";

interface FlipCardProps {
  front: ReactNode;
  back: ReactNode;
  className?: string;
  flipLabel?: string;
  unflipLabel?: string;
}

/**
 * Selective 3D interactive flip card.
 * - Preserves full original content on the front face.
 * - On desktop fine pointers (>=1024px hover-capable mice), clicking the card or Flip button rotates cleanly in 3D.
 * - On mobile and touch devices, 3D flipping is disabled so touch scrolling/tapping remains seamless with full front content visible,
 *   while spotlight/touch illumination, depth lift, and metallic shimmer remain active.
 */
export function FlipCard({
  front,
  back,
  className = "",
  flipLabel = "Flip",
  unflipLabel = "Back",
}: FlipCardProps) {
  const [flipped, setFlipped] = useState(false);

  const isMotionAllowed = () => {
    if (typeof window === "undefined") return false;
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  };

  const isDesktopInteractivePointer = () => {
    if (!isMotionAllowed()) return false;
    return (
      window.innerWidth >= 1024 &&
      window.matchMedia("(any-hover: hover) and (any-pointer: fine)").matches &&
      !window.matchMedia("(hover: none), (pointer: coarse)").matches
    );
  };

  const canFlipOnSurfaceClick = () => isDesktopInteractivePointer();

  const toggleViaButton = () => {
    if (!isDesktopInteractivePointer()) return;
    setFlipped((prev) => !prev);
  };

  const handleSurfaceClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest("a, button[data-no-card-flip='true']")) return;
    if (!canFlipOnSurfaceClick()) return;
    setFlipped((prev) => !prev);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggleViaButton();
    }
  };

  return (
    <div
      data-reveal="card"
      data-flip-card="true"
      data-flipped={flipped ? "true" : "false"}
      tabIndex={0}
      role="group"
      onClick={handleSurfaceClick}
      onKeyDown={handleKeyDown}
      className={`trishul-flip-perspective relative h-full cursor-pointer select-text min-h-[295px] md:min-h-[315px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring ${className}`}
    >
      <div className="trishul-flip-inner relative h-full">
        {/* Front Face */}
        <div
          aria-hidden={flipped}
          className={`trishul-flip-face trishul-flip-front trishul-spotlight-card trishul-tilt-enabled surface-panel relative flex h-full flex-col justify-between rounded-md border border-border ${
            flipped ? "pointer-events-none" : "pointer-events-auto"
          }`}
        >
          <div className="flex-1">{front}</div>
          <div className="mx-5 mb-4 mt-2 hidden lg:flex items-center justify-end border-t border-border/50 pt-3 motion-reduce:hidden [@media(hover:none),(pointer:coarse)]:hidden">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleViaButton();
              }}
              data-no-card-flip="true"
              data-flip-trigger="true"
              aria-label={`Inspect ${flipLabel}`}
              className="trishul-btn-metallic inline-flex items-center gap-1.5 rounded-sm border border-primary/35 bg-primary/10 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-primary transition-colors hover:bg-primary/20 active:scale-[0.97]"
            >
              <RotateCw className="h-3 w-3" aria-hidden="true" />
              <span>{flipLabel}</span>
            </button>
          </div>
        </div>

        {/* Back Face */}
        <div
          aria-hidden={!flipped}
          className={`trishul-flip-face trishul-flip-back trishul-spotlight-card surface-panel absolute inset-0 hidden lg:flex flex-col justify-between rounded-md border border-primary/45 bg-card p-5 [@media(hover:none),(pointer:coarse)]:hidden ${
            flipped ? "pointer-events-auto" : "pointer-events-none"
          }`}
        >
          <div className="trishul-hide-scrollbar flex-1 overflow-y-auto pr-1">{back}</div>
          <div className="mt-2.5 flex items-center justify-end border-t border-border/60 pt-2.5 motion-reduce:hidden">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleViaButton();
              }}
              data-no-card-flip="true"
              data-flip-trigger="true"
              aria-label={`Return to card front`}
              className="trishul-btn-metallic inline-flex items-center gap-1.5 rounded-sm border border-border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:border-primary hover:text-primary active:scale-[0.97]"
            >
              <RotateCw className="h-3 w-3" aria-hidden="true" />
              <span>{unflipLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
