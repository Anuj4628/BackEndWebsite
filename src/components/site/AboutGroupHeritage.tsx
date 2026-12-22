import type { CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { Award, Quote } from "lucide-react";
import warehouseRacks from "@/assets/warehouse-racks.jpg";
import { Eyebrow } from "@/components/site/parts";
import {
  groupCompaniesTimeline,
  groupTimelineHeader,
  leadershipPerspectives,
  leadershipPerspectivesHeader,
  ourStoryBadges,
  ourStoryCopy,
} from "@/data/group";

export function AboutOurStorySection() {
  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-12">
      {/* Text Column (7/12 on Desktop; appears below photo on Mobile & Tablet) */}
      <div className="order-2 lg:order-1 lg:col-span-7">
        <Eyebrow>{ourStoryCopy.eyebrow}</Eyebrow>
        <h2
          data-reveal="heading"
          style={{ "--reveal-delay": "60ms" } as CSSProperties}
          className="mt-3 text-3xl font-semibold leading-tight text-foreground md:text-4xl"
        >
          {ourStoryCopy.title}
        </h2>
        <p
          data-reveal="item"
          style={{ "--reveal-delay": "110ms" } as CSSProperties}
          className="mt-4 text-base font-medium leading-relaxed text-primary md:text-lg"
        >
          {ourStoryCopy.lead}
        </p>

        <div className="mt-5 space-y-4 text-sm leading-relaxed text-foreground/95 md:text-base">
          {ourStoryCopy.paragraphs.map((paragraph, index) => (
            <p
              key={index}
              data-reveal="text"
              style={{ "--reveal-delay": `${140 + index * 45}ms` } as CSSProperties}
            >
              {paragraph}
            </p>
          ))}
        </div>

        {/* Verified Certification Badge Strip linking to /quality */}
        <div
          data-reveal="item"
          style={{ "--reveal-delay": "240ms" } as CSSProperties}
          className="mt-7 border-t border-border/80 pt-5"
        >
          <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            Verified credentials &amp; registrations
          </p>
          <ul className="flex flex-wrap gap-2.5" aria-label="Verified certifications and registrations">
            {ourStoryBadges.map((badge) => (
              <li key={badge.label}>
                <Link
                  to={badge.to}
                  hash={badge.hash}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-sm border border-primary/40 bg-primary/10 px-3 py-1.5 font-mono text-[11px] font-medium text-foreground transition-colors hover:border-primary hover:bg-primary/20 hover:text-primary"
                >
                  <Award className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                  <span>{badge.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Real Kalamboli Warehouse Photo (5/12 on Desktop; Full Width Above Text on Mobile & Tablet) */}
      <figure
        data-reveal="image"
        className="trishul-img-zoom order-1 overflow-hidden rounded-md border border-primary/35 bg-card shadow-lg lg:order-2 lg:col-span-5"
      >
        <img
          src={warehouseRacks}
          alt={ourStoryCopy.warehousePhotoAlt}
          width={1536}
          height={1024}
          loading="eager"
          decoding="async"
          className="aspect-[16/10] w-full object-cover lg:aspect-[4/3]"
        />
        <figcaption className="border-t border-border/80 bg-card px-4 py-3 text-xs leading-relaxed text-foreground/90">
          {ourStoryCopy.warehouseCaption}
        </figcaption>
      </figure>
    </div>
  );
}

export function AboutGroupTimelineSection() {
  return (
    <div>
      <div className="max-w-3xl">
        <Eyebrow>{groupTimelineHeader.eyebrow}</Eyebrow>
        <h2
          data-reveal="heading"
          style={{ "--reveal-delay": "60ms" } as CSSProperties}
          className="mt-3 text-3xl font-semibold leading-tight text-foreground md:text-4xl"
        >
          {groupTimelineHeader.title}
        </h2>
      </div>

      {/* Timeline Grid:
          - Mobile (< md): Vertical list with brushed-gold left rail & docked year badges
          - Tablet (md .. < lg): Clean 2x2 grid
          - Desktop (>= lg): Single horizontal row of 4 cards connected by a gold rail through year badges */}
      <div className="relative mt-10 pl-8 md:pl-0">
        {/* Mobile vertical left timeline connector */}
        <span
          aria-hidden="true"
          className="absolute bottom-6 left-2.5 top-6 w-[2px] bg-gradient-to-b from-primary via-primary/75 to-primary md:hidden"
        />

        {/* Desktop horizontal gold rail running behind year badges */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-0 right-0 top-[22px] hidden h-[2px] bg-gradient-to-r from-primary/40 via-primary to-primary lg:block"
        />

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {groupCompaniesTimeline.map((companyItem, idx) => (
            <div key={companyItem.id} className="relative flex flex-col">
              {/* Mobile left-rail node dot */}
              <span
                aria-hidden="true"
                className={`absolute -left-[27px] top-5 h-3.5 w-3.5 rounded-full border-2 border-primary md:hidden ${companyItem.isCurrent ? "bg-primary shadow-[0_0_12px_rgba(212,175,55,0.8)]" : "bg-background"
                  }`}
              />

              {/* Desktop / Tablet / Mobile Year Badge Row */}
              <div className="relative z-10 mb-3 flex items-center justify-between gap-2">
                <span
                  className={`inline-flex min-h-[44px] items-center rounded-sm border px-3.5 py-1 font-mono text-xs font-bold uppercase tracking-[0.14em] shadow-sm ${companyItem.isCurrent
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-primary/65 bg-[#0b1322] text-primary"
                    }`}
                >
                  {companyItem.year}
                </span>
                {companyItem.isCurrent && companyItem.currentTag ? (
                  <span className="inline-flex items-center rounded-sm border border-primary/70 bg-primary/15 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">
                    {companyItem.currentTag}
                  </span>
                ) : null}
              </div>

              {/* Timeline Card — Always full brightness, no flip, no hidden hover content */}
              <article
                data-reveal="card"
                style={{ "--reveal-delay": `${idx * 70}ms` } as CSSProperties}
                className={`surface-panel trishul-tilt-enabled flex flex-1 flex-col justify-between rounded-md p-5 transition-colors ${companyItem.isCurrent
                    ? "border-2 border-primary bg-gradient-to-b from-primary/[0.11] via-card to-card shadow-[0_0_28px_-10px_rgba(212,175,55,0.4)]"
                    : "border border-border bg-card hover:border-primary/50"
                  }`}
              >
                <div>
                  {/* Real company logo on matching legibility backing plate */}
                  <div
                    className={`inline-flex h-12 max-w-full items-center rounded-sm border px-3 py-1.5 ${companyItem.isCurrent
                        ? "border-primary/40 bg-[#09101d]"
                        : "border-border/60 bg-slate-100"
                      }`}
                  >
                    <img
                      src={companyItem.logo}
                      alt={companyItem.logoAlt}
                      loading="lazy"
                      decoding="async"
                      className="h-8 w-auto max-w-[150px] object-contain"
                    />
                  </div>

                  <h3 className="mt-4 font-display text-lg font-semibold leading-snug text-foreground">
                    {companyItem.name}
                  </h3>

                  {companyItem.tagline ? (
                    <p className="mt-1 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-primary">
                      {companyItem.tagline}
                    </p>
                  ) : null}

                  <p className="mt-3 text-sm leading-relaxed text-foreground/90">
                    {companyItem.description}
                  </p>
                </div>

                {companyItem.href && companyItem.linkLabel ? (
                  <div className="mt-5 border-t border-border/70 pt-3">
                    {companyItem.href === "/products#pvc-piping" ? (
                      <Link
                        to="/products"
                        hash="pvc-piping"
                        className="inline-flex min-h-[36px] items-center text-xs font-semibold text-primary hover:underline"
                      >
                        {companyItem.linkLabel}
                      </Link>
                    ) : (
                      <Link
                        to="/products"
                        className="inline-flex min-h-[36px] items-center text-xs font-semibold text-primary hover:underline"
                      >
                        {companyItem.linkLabel}
                      </Link>
                    )}
                  </div>
                ) : null}
              </article>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AboutLeadershipPerspectivesSection() {
  return (
    <div>
      <div className="max-w-3xl">
        <Eyebrow>{leadershipPerspectivesHeader.eyebrow}</Eyebrow>
        <h2
          data-reveal="heading"
          style={{ "--reveal-delay": "60ms" } as CSSProperties}
          className="mt-3 text-3xl font-semibold leading-tight text-foreground md:text-4xl"
        >
          {leadershipPerspectivesHeader.title}
        </h2>
      </div>

      {/* Equal side-by-side cards on desktop (>= lg), stacked cleanly on tablet & mobile; Ramesh Modi first */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {leadershipPerspectives.map((leader, idx) => (
          <article
            key={leader.id}
            data-reveal="card"
            style={{ "--reveal-delay": `${idx * 80}ms` } as CSSProperties}
            className="surface-panel trishul-tilt-enabled flex flex-col justify-between rounded-md border border-primary/35 bg-card p-6 md:p-8"
          >
            <div>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                {/* Circular 96px portrait container — renders verified portrait when supplied, clean monogram otherwise */}
                <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-primary/60 bg-[#0b1322] shadow-md">
                  {leader.portraitSrc ? (
                    <img
                      src={leader.portraitSrc}
                      alt={leader.portraitAlt}
                      width={96}
                      height={96}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <span
                      role="img"
                      aria-label={leader.portraitAlt}
                      className="font-display text-2xl font-bold tracking-wider text-primary"
                    >
                      {leader.initials}
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="font-display text-xl font-semibold text-foreground md:text-2xl">
                    {leader.name}
                  </h3>
                  <p className="mt-1 text-xs font-medium uppercase tracking-[0.12em] text-primary md:text-sm md:normal-case md:tracking-normal">
                    {leader.title}
                  </p>
                </div>
              </div>

              <blockquote className="relative mt-6 border-l-2 border-primary/60 pl-4 text-sm leading-relaxed text-foreground/95 md:text-base">
                <Quote
                  className="mb-2 h-4 w-4 text-primary/70"
                  aria-hidden="true"
                />
                <p>&ldquo;{leader.quote}&rdquo;</p>
              </blockquote>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
