import { Link } from "@tanstack/react-router";
import { type CSSProperties } from "react";
import craHero1920 from "@/assets/heroes/hero-home.jpg";
import craHero1280 from "@/assets/heroes/hero-home.jpg";

export function HomeHero() {
  return (
    <section className="trishul-hero-sheen relative isolate overflow-hidden border-b border-border bg-background">
      {/* Background Warehouse Rack Image with mask reveal & subtle pointer parallax */}
      <picture className="trishul-hero-media-reveal trishul-hero-parallax pointer-events-none absolute inset-0 -z-30 select-none">
        <source srcSet={craHero1280} media="(max-width: 1024px)" />
        <img
          src={craHero1920}
          alt="Heat-number tagged corrosion-resistant alloy pipe inventory arranged in warehouse racks"
          width={1920}
          height={1088}
          fetchPriority="high"
          className="h-full w-full object-cover object-right"
        />
      </picture>

      {/* Horizontal Dark Gradient Overlay: Deep black on left for crystal-clear readability, fading to reveal pipes on right */}
      <div
        aria-hidden
        className="absolute inset-0 -z-20 bg-gradient-to-r from-background via-background/90 to-background/25 pointer-events-none"
      />

      {/* Vertical Subtle Bottom Gradient to anchor the stats */}
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 -z-10 h-64 bg-gradient-to-t from-background via-background/70 to-transparent pointer-events-none"
      />

      {/* Engineering Blueprint / CAD Grid Overlay matching reference design */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:64px_64px] pointer-events-none"
      />

      <div className="mx-auto flex w-full max-w-7xl flex-col justify-between px-5 pt-8 pb-8 sm:px-8 sm:pt-10 sm:pb-10 lg:px-10 lg:pt-12 lg:pb-12">
        {/* Main Content Column directly on background gradient */}
        <div className="max-w-2xl lg:max-w-3xl">
          <p
            style={{ "--hero-delay": "200ms" } as CSSProperties}
            className="trishul-hero-stagger font-mono text-[11px] sm:text-xs uppercase tracking-[0.22em] text-primary font-semibold"
          >
            Established supply · Mumbai, India · Global export
          </p>

          <h1 className="mt-3.5 sm:mt-4 text-3xl sm:text-4xl md:text-5xl lg:text-[3.25rem] xl:text-[3.6rem] font-bold tracking-tight leading-[1.08]">
            <span
              style={{ "--hero-delay": "270ms" } as CSSProperties}
              className="trishul-hero-stagger text-white block"
            >
              Critical alloy piping
            </span>
            <span
              style={{ "--hero-delay": "330ms" } as CSSProperties}
              className="trishul-hero-stagger text-white block"
            >
              components.
            </span>
            <span
              style={{ "--hero-delay": "390ms" } as CSSProperties}
              className="trishul-hero-stagger text-primary block mt-1"
            >
              Engineered around
            </span>
            <span
              style={{ "--hero-delay": "450ms" } as CSSProperties}
              className="trishul-hero-stagger text-primary block"
            >
              your specification.
            </span>
          </h1>

          <p
            style={{ "--hero-delay": "510ms" } as CSSProperties}
            className="trishul-hero-stagger mt-4 sm:mt-5 text-xs sm:text-sm md:text-[14.5px] leading-relaxed text-[#F5F5F5] font-normal"
          >
            Nickel alloy, duplex, super duplex and stainless steel Corrosion-Resistant Alloy (CRA) flanges and pipe fittings supplied against ASTM, ASME, NACE and applicable NORSOK M-630 requirements, with heat-traceable EN 10204 3.1 documentation.
          </p>

          <p
            style={{ "--hero-delay": "565ms" } as CSSProperties}
            className="trishul-hero-stagger mt-3.5 sm:mt-4 text-xs sm:text-sm md:text-[14.5px] leading-relaxed text-white font-medium"
          >
            Supplied cut-to-size, saw-cut to exact lengths, end-bevelled and pre-machined to your drawing — so you skip in-house cutting waste and local machining delays.
          </p>

          {/* Custom Cutting & Machining Box */}
          <div
            style={{ "--hero-delay": "620ms" } as CSSProperties}
            className="trishul-hero-stagger trishul-spotlight-card relative mt-4 sm:mt-5 overflow-hidden border-l-2 border-primary/90 pl-3.5 sm:pl-4 py-1.5 bg-black/20 rounded-r-xs"
          >
            <p className="font-mono text-[10.5px] sm:text-[11px] uppercase tracking-[0.16em] text-primary font-semibold">
              Custom cutting &amp; machining
            </p>
            <p className="mt-1 text-xs sm:text-[13px] leading-relaxed text-[#F5F5F5]">
              Precision saw cutting · End bevelling (ASME B16.25) · Rough machining, boring &amp; facing
            </p>
            <p className="mt-0.5 text-xs sm:text-[13px] leading-relaxed text-[#EAEAEA]">
              - Cut-to-drawing components — supply your length, tolerance or drawing.
            </p>
            <Link
              to="/processing"
              className="mt-2 inline-flex items-center text-xs sm:text-[13px] font-semibold text-primary transition-all hover:translate-x-1 hover:opacity-90"
            >
              See our processing capabilities →
            </Link>
          </div>

          {/* CTA Buttons */}
          <div
            style={{ "--hero-delay": "680ms" } as CSSProperties}
            className="trishul-hero-stagger mt-6 sm:mt-7 flex flex-wrap items-center gap-3"
          >
            <Link
              to="/rfq"
              className="trishul-btn-metallic rounded-sm bg-primary px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-primary-foreground shadow-[var(--shadow-gold)] hover:opacity-95"
            >
              Request cut-to-size quotation
            </Link>
            <Link
              to="/materials"
              className="trishul-btn-metallic rounded-sm border border-primary/50 bg-black/40 px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-white backdrop-blur-xs hover:border-primary hover:text-white"
            >
              Browse 28 CRA grades
            </Link>
          </div>
        </div>

        {/* Bottom Stats Band: Static plain values matching website fix list */}
        <dl className="relative mt-10 sm:mt-12 lg:mt-14 grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 pt-5 sm:pt-6 lg:pr-52 min-[1600px]:pr-0">
          <span
            aria-hidden="true"
            className="trishul-hero-rule-x pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-primary/60 via-white/15 to-transparent"
          />
          <div className="lg:pr-6 xl:pr-8 lg:border-r lg:border-white/10">
            <dt className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-primary">
              28
            </dt>
            <dd className="mt-1 text-xs sm:text-sm font-medium text-foreground">
              CRA grades documented
            </dd>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              + 6 supporting stainless grades
            </p>
          </div>

          <div className="lg:px-6 xl:px-8 lg:border-r lg:border-white/10">
            <dt className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-primary">
              18
            </dt>
            <dd className="mt-1 text-xs sm:text-sm font-medium text-foreground">
              Flange &amp; fitting types
            </dd>
          </div>

          <div className="lg:px-6 xl:px-8 lg:border-r lg:border-white/10">
            <dt className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-primary">
              150 – 2500
            </dt>
            <dd className="mt-1 text-xs sm:text-sm font-medium text-foreground">
              Pressure classes supplied
            </dd>
          </div>

          <div className="lg:pl-6 xl:pl-8">
            <dt className="font-display text-2xl sm:text-3xl font-bold text-primary">
              EN 10204 3.1
            </dt>
            <dd className="mt-1 text-xs sm:text-sm font-medium text-foreground">
              Certification standard
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
