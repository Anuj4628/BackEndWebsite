import { useEffect, useState } from "react";

type LoaderPhase = "entering" | "leaving" | "done";

/**
 * Brief branded industrial preloader shown once per document load.
 * Auto-clears on a hard failsafe timer so it can never block content.
 */
export function CinematicLoader() {
  const [phase, setPhase] = useState<LoaderPhase>("entering");

  useEffect(() => {
    if (typeof window === "undefined") return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const enterMs = reduceMotion ? 120 : 280;
    const leaveMs = reduceMotion ? 100 : 240;

    const exitTimer = window.setTimeout(() => {
      setPhase("leaving");
    }, enterMs);

    const doneTimer = window.setTimeout(() => {
      setPhase("done");
    }, enterMs + leaveMs);

    // Failsafe guarantee: never leave loader blocking interaction even if timers drift
    const hardFailsafe = window.setTimeout(() => {
      setPhase("done");
    }, 680);

    const dismissNow = () => setPhase((prev) => (prev === "done" ? "done" : "leaving"));
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismissNow();
    };
    window.addEventListener("keydown", onKeyDown, { passive: true });

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
      window.clearTimeout(hardFailsafe);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  if (phase === "done") return null;

  return (
    <div
      data-cinematic-loader={phase}
      role="status"
      aria-label="Loading Trishul Metals & Alloys"
      onClick={() => setPhase("leaving")}
      className={`trishul-loader fixed inset-0 z-[90] flex flex-col items-center justify-center bg-[#090b0f] px-6 transition-all duration-400 ease-out ${
        phase === "leaving"
          ? "pointer-events-none opacity-0 -translate-y-2 scale-[1.015]"
          : "opacity-100 translate-y-0 scale-100"
      }`}
    >
      {/* Subtle engineering blueprint background grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:64px_64px]"
      />

      <div className="relative flex flex-col items-center text-center">
        <div className="trishul-loader-emblem relative overflow-hidden rounded-sm px-4 py-2">
          <img
            src="/trishul-logo-transparent.png?v=2"
            alt="Trishul Metals & Alloys"
            width={260}
            height={88}
            className="h-14 w-auto sm:h-16 object-contain select-none"
          />
          <span aria-hidden="true" className="trishul-loader-sweep" />
        </div>

        {/* Precision Metallic Sweep Bar */}
        <div className="mt-5 h-[2px] w-52 sm:w-64 overflow-hidden rounded-full bg-white/10">
          <div className="trishul-loader-progress h-full w-full bg-gradient-to-r from-[#9e7d3c] via-[#e8cb88] to-[#c9a55a]" />
        </div>

        <p className="mt-3.5 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.26em] text-primary/90">
          CRA Flanges · Fittings · Pipes · Mumbai
        </p>
      </div>
    </div>
  );
}
