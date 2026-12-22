import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Section, SectionHead, Breadcrumbs, CtaBand, AnimatedMetric } from "@/components/site/parts";
import { caseCards, dispatchStats, inspectionAgencies, projectSnapshots, trustSectors } from "@/data/clients";
import { company } from "@/data/company";

export const Route = createFileRoute("/clients")({
  head: () => ({
    meta: [
      { title: "Client Trust Feed — Indicative Project Supply & Inspection Scope | Trishul Metals" },
      {
        name: "description",
        content:
          "Anonymised supply profiles by sector: full EN 10204 3.1/3.2 traceability across witnessed TPI inspections worldwide.",
      },
      { property: "og:title", content: "Global Client Trust Feed | Trishul Metals & Alloys" },
      {
        property: "og:description",
        content: "Project-sector supply profiles with inspection scope and documentation packages.",
      },
      { property: "og:url", content: `${company.siteUrl}/clients` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: `${company.siteUrl}/clients` }],
  }),
  component: ClientsPage,
});

function ClientsPage() {
  const sectors = useMemo(() => ["All sectors", ...new Set(caseCards.map((c) => c.sector))], []);
  const [sector, setSector] = useState("All sectors");
  const filtered = sector === "All sectors" ? caseCards : caseCards.filter((c) => c.sector === sector);
  const visibleSnapshots = projectSnapshots.filter((s) => !("placeholder" in s && s.placeholder));

  return (
    <>
      <Section className="border-b border-border">
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Client trust feed" }]} />
        <div className="mt-6">
          <SectionHead as="h1"
            eyebrow="Proof of supply"
            title="Global client trust feed & supply profiles"
            intro="Industrial buyers evaluate an inspection record. Below are representative project-sector supply profiles and documentation scopes prepared by our export desk. Client names are withheld under supply agreements; formal order references are shared on request under NDA."
          />
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {dispatchStats.map((s) => (
            <div
              key={s.label}
              data-reveal="card"
              className="surface-panel trishul-spotlight-card trishul-tilt-enabled relative overflow-hidden rounded-md p-6"
            >
              <p className="font-display text-3xl font-semibold text-primary">
                <AnimatedMetric value={s.value} />
              </p>
              <p className="mt-2 text-sm font-semibold text-foreground">{s.label}</p>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{s.note}</p>
            </div>
          ))}
        </div>
      </Section>

      {visibleSnapshots.length > 0 ? (
        <Section className="border-t border-border bg-card/30">
          <SectionHead
            eyebrow="Recent supply"
            title="Project snapshots"
            intro="Short-form anonymised case notes — sector, grade/product, order scale and inspection outcome."
          />

          <div className="mt-8 grid gap-5 lg:grid-cols-3">
            {visibleSnapshots.map((s) => (
              <article
                key={s.id}
                data-reveal="card"
                className="surface-panel trishul-spotlight-card trishul-tilt-enabled relative flex flex-col overflow-hidden rounded-md p-6"
              >
                <p className="eyebrow">{s.sector}</p>
                <h3 className="mt-3 text-lg font-semibold leading-snug">{s.project}</h3>
                <dl className="mt-4 space-y-2 text-sm">
                  {[
                    ["Product supplied", s.product],
                    ["Approximate order size", s.orderSize],
                    ["Inspection / certification outcome", s.outcome],
                  ].map(([k, v]) => (
                    <div key={k} className="flex flex-col gap-1 sm:flex-row sm:gap-3">
                      <dt className="w-44 shrink-0 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                        {k}
                      </dt>
                      <dd className="text-muted-foreground">{v}</dd>
                    </div>
                  ))}
                </dl>
              </article>
            ))}
          </div>
        </Section>
      ) : null}

      <Section>
        <SectionHead
          eyebrow="Supply profiles"
          title="Anonymised project case profiles"
          intro="Filter by sector to review comparable piping packages, typical certification scope and inspection standards. Specific order confirmations are available on written request under NDA."
        />

        <div className="mt-6 flex flex-wrap gap-2">
          {sectors.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSector(s)}
              className={`rounded-sm border px-3 py-2 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                sector === s
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="mt-8 grid gap-5 lg:grid-cols-2">
          {filtered.map((c) => (
            <article
              key={c.id}
              data-reveal="card"
              className="surface-panel trishul-spotlight-card trishul-tilt-enabled relative flex flex-col overflow-hidden rounded-md p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="eyebrow">{c.sector}</p>
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  {c.destination} · {c.year}
                </span>
              </div>
              <h3 className="mt-3 text-lg font-semibold leading-snug">{c.scope}</h3>
              <dl className="mt-4 space-y-2 text-sm">
                {[
                  ["Material", c.material],
                  ["Dispatched weight", c.tonnage],
                  ["Documentation", c.documentation],
                ].map(([k, v]) => (
                  <div key={k} className="flex flex-col gap-1 sm:flex-row sm:gap-3">
                    <dt className="w-40 shrink-0 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                      {k}
                    </dt>
                    <dd className="text-muted-foreground">{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 border-t border-border pt-4 text-sm leading-relaxed text-foreground">{c.outcome}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section className="border-t border-border bg-card/40">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <SectionHead eyebrow="Sector coverage" title="Where our material is installed" />
            <div className="mt-6 flex flex-wrap gap-2">
              {trustSectors.map((s) => (
                <span
                  key={s}
                  className="rounded-sm border border-border px-3 py-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground"
                >
                  {s}
                </span>
              ))}
            </div>
          </div>
          <div>
            <SectionHead
              eyebrow="Inspection partners"
              title="Third-party agencies we are routinely witnessed by"
            />
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {inspectionAgencies.map((a) => (
                <div
                  key={a}
                  className="flex h-20 items-center justify-center rounded-md border border-border bg-background px-3 text-center font-display text-sm font-semibold tracking-wide text-muted-foreground"
                >
                  {a}
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              Inspection is arranged against the client's nominated agency. Agency names are listed as inspection
              partners we work with routinely and do not imply endorsement.
            </p>
          </div>
        </div>
      </Section>

      <CtaBand
        title="Ask for a reference package in your sector"
        body="Tell us the service conditions and the specification, and we will share a comparable anonymised dossier along with the quotation."
      />
    </>
  );
}
