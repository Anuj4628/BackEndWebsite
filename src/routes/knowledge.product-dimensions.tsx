import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Search, RotateCcw, Ruler, ArrowUpRight, FileText, Info } from "lucide-react";
import { Breadcrumbs, Section, SectionHead } from "@/components/site/parts";
import {
  ButtWeldDiagramsSection,
  FlangesDiagramsSection,
  ForgedThreadedDiagramsSection,
} from "@/components/site/ProductDimensionDiagrams";
import {
  BAR_ANGLE_DIMENSIONS,
  FITTING_DIMENSIONS,
  FLANGE_DIMENSIONS,
  MATERIAL_CATEGORIES,
  PIPE_DIMENSIONS,
  PIPE_SCHEDULE_QUICK_REF,
  PRODUCT_FORM_LABELS,
  SHEET_PLATE_DIMENSIONS,
  TUBE_DIMENSIONS,
  type MaterialDimensionCategory,
  type ProductFormCategory,
} from "@/data/productDimensions";
import { company } from "@/data/company";

export const Route = createFileRoute("/knowledge/product-dimensions")({
  head: () => ({
    meta: [
      { title: "Product Dimensions — Technical Size Ranges & Pipe Schedules | Trishul Metals & Alloys" },
      {
        name: "description",
        content:
          "Explore stainless steel, nickel alloy and carbon steel product dimensions from the Trishul Metals & Alloys 2026 Technical Product Catalogue: pipes, tubes, fittings, flanges, sheets, plates, bars, angles and ASME schedule quick reference.",
      },
      { property: "og:title", content: "Product Dimensions & Pipe Schedule Reference | Trishul Metals" },
      {
        property: "og:description",
        content:
          "Technical dimensional ranges and ASTM/ASME specifications across stainless steel, nickel alloys and carbon steel piping products.",
      },
      { property: "og:url", content: `${company.siteUrl}/knowledge/product-dimensions` },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: `${company.siteUrl}/knowledge/product-dimensions` }],
  }),
  component: ProductDimensionsPage,
});

const ALL_PRODUCT_FORMS: ProductFormCategory[] = [
  "pipes",
  "tubes",
  "fittings",
  "flanges",
  "sheets-plates",
  "round-bars",
  "hex-bars",
  "square-bars",
  "flat-bars",
  "angles",
];

function includesQuery(q: string, ...fields: Array<string | undefined>): boolean {
  if (!q) return true;
  return fields.some((f) => (f ? f.toLowerCase().includes(q) : false));
}

function QuoteSizeLink({
  grade,
  product,
  size,
  rating,
}: {
  grade: string;
  product: string;
  size: string;
  rating?: string | undefined;
}) {
  return (
    <Link
      to="/rfq"
      search={{
        grade,
        product,
        size,
        ...(rating ? { rating } : {}),
      }}
      className="inline-flex items-center gap-1 whitespace-nowrap rounded-sm border border-primary/50 bg-primary/10 px-2.5 py-1.5 text-[11px] font-semibold text-primary hover:bg-primary hover:text-primary-foreground transition-colors"
    >
      <span>Request a Quote for This Size</span>
      <ArrowUpRight className="h-3 w-3 shrink-0" />
    </Link>
  );
}

function ProductDimensionsPage() {
  const [activeCategory, setActiveCategory] = useState<MaterialDimensionCategory>("stainless-steel");
  const [activeForm, setActiveForm] = useState<ProductFormCategory | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [gradeFilter, setGradeFilter] = useState<string>("all");
  const [sizeClassFilter, setSizeClassFilter] = useState<string>("all");

  const availableFormsForCategory = useMemo(() => {
    const present = new Set<ProductFormCategory>();
    if (PIPE_DIMENSIONS.some((r) => r.materialCategory === activeCategory)) present.add("pipes");
    if (TUBE_DIMENSIONS.some((r) => r.materialCategory === activeCategory)) present.add("tubes");
    if (FITTING_DIMENSIONS.some((r) => r.materialCategory === activeCategory)) present.add("fittings");
    if (FLANGE_DIMENSIONS.some((r) => r.materialCategory === activeCategory)) present.add("flanges");
    if (SHEET_PLATE_DIMENSIONS.some((r) => r.materialCategory === activeCategory)) present.add("sheets-plates");
    for (const row of BAR_ANGLE_DIMENSIONS) {
      if (row.materialCategory === activeCategory) present.add(row.productForm);
    }
    return ALL_PRODUCT_FORMS.filter((f) => present.has(f));
  }, [activeCategory]);

  const gradeOptions = useMemo(() => {
    const set = new Set<string>();
    PIPE_DIMENSIONS.filter((r) => r.materialCategory === activeCategory).forEach((r) => set.add(r.grades));
    TUBE_DIMENSIONS.filter((r) => r.materialCategory === activeCategory).forEach((r) => set.add(r.grades));
    FITTING_DIMENSIONS.filter((r) => r.materialCategory === activeCategory).forEach((r) => set.add(r.grades));
    FLANGE_DIMENSIONS.filter((r) => r.materialCategory === activeCategory).forEach((r) => set.add(r.grades));
    SHEET_PLATE_DIMENSIONS.filter((r) => r.materialCategory === activeCategory).forEach((r) => set.add(r.grade));
    BAR_ANGLE_DIMENSIONS.filter((r) => r.materialCategory === activeCategory).forEach((r) => set.add(r.grade));
    return Array.from(set);
  }, [activeCategory]);

  const q = searchQuery.trim().toLowerCase();

  const matchesSecondaryFilters = (textBlob: string, gradeVal: string, sizeBlob: string) => {
    if (gradeFilter !== "all" && gradeVal !== gradeFilter) return false;
    if (sizeClassFilter === "small-bore" && !/1\/8|1\/4|1\/2|3 mm|6 mm|6-|10 ×|10-100|bwg|0\.015|0\.3/i.test(sizeBlob))
      return false;
    if (sizeClassFilter === "large-bore" && !/24|26|36|48|60|72|120|3000|2200|12000|300 mm/i.test(sizeBlob))
      return false;
    if (sizeClassFilter === "high-pressure" && !/class\s*(900|1500|2500|3000|6000|9000)|sch\s*80|sch\s*160|xxs/i.test(sizeBlob))
      return false;
    return includesQuery(q, textBlob);
  };

  const showForm = (form: ProductFormCategory) => activeForm === "all" || activeForm === form;

  const filteredPipes = useMemo(
    () =>
      showForm("pipes")
        ? PIPE_DIMENSIONS.filter(
            (r) =>
              r.materialCategory === activeCategory &&
              matchesSecondaryFilters(
                `${r.productType} ${r.grades} ${r.uns ?? ""} ${r.npsRange} ${r.odRange} ${r.wallRange} ${r.schedule} ${r.standard} ${r.service}`,
                r.grades,
                `${r.npsRange} ${r.schedule} ${r.wallRange}`,
              ),
          )
        : [],
    [activeCategory, activeForm, q, gradeFilter, sizeClassFilter],
  );

  const filteredTubes = useMemo(
    () =>
      showForm("tubes")
        ? TUBE_DIMENSIONS.filter(
            (r) =>
              r.materialCategory === activeCategory &&
              matchesSecondaryFilters(
                `${r.productType} ${r.grades} ${r.uns ?? ""} ${r.odRange} ${r.wallRange} ${r.specification} ${r.service}`,
                r.grades,
                `${r.odRange} ${r.wallRange}`,
              ),
          )
        : [],
    [activeCategory, activeForm, q, gradeFilter, sizeClassFilter],
  );

  const filteredFittings = useMemo(
    () =>
      showForm("fittings")
        ? FITTING_DIMENSIONS.filter(
            (r) =>
              r.materialCategory === activeCategory &&
              matchesSecondaryFilters(
                `${r.fittingType} ${r.grades} ${r.nominalSize} ${r.scheduleOrClass} ${r.materialSpec} ${r.dimensionalStandard}`,
                r.grades,
                `${r.nominalSize} ${r.scheduleOrClass}`,
              ),
          )
        : [],
    [activeCategory, activeForm, q, gradeFilter, sizeClassFilter],
  );

  const filteredFlanges = useMemo(
    () =>
      showForm("flanges")
        ? FLANGE_DIMENSIONS.filter(
            (r) =>
              r.materialCategory === activeCategory &&
              matchesSecondaryFilters(
                `${r.flangeType} ${r.grades} ${r.nominalPipeSize} ${r.pressureClass} ${r.facingType} ${r.standard}`,
                r.grades,
                `${r.nominalPipeSize} ${r.pressureClass}`,
              ),
          )
        : [],
    [activeCategory, activeForm, q, gradeFilter, sizeClassFilter],
  );

  const filteredSheets = useMemo(
    () =>
      showForm("sheets-plates")
        ? SHEET_PLATE_DIMENSIONS.filter(
            (r) =>
              r.materialCategory === activeCategory &&
              matchesSecondaryFilters(
                `${r.productType} ${r.grade} ${r.uns ?? ""} ${r.thickness} ${r.width} ${r.length} ${r.finishOrNotes} ${r.standard}`,
                r.grade,
                `${r.thickness} ${r.width} ${r.length}`,
              ),
          )
        : [],
    [activeCategory, activeForm, q, gradeFilter, sizeClassFilter],
  );

  const filteredBarsAngles = useMemo(
    () =>
      BAR_ANGLE_DIMENSIONS.filter(
        (r) =>
          r.materialCategory === activeCategory &&
          (activeForm === "all" || activeForm === r.productForm) &&
          matchesSecondaryFilters(
            `${r.productType} ${r.grade} ${r.uns ?? ""} ${r.dimensionMetric} ${r.thicknessOrLeg} ${r.availableRange} ${r.standard} ${r.finishOrNotes}`,
            r.grade,
            `${r.availableRange} ${r.thicknessOrLeg}`,
          ),
      ),
    [activeCategory, activeForm, q, gradeFilter, sizeClassFilter],
  );

  const totalMatches =
    filteredPipes.length +
    filteredTubes.length +
    filteredFittings.length +
    filteredFlanges.length +
    filteredSheets.length +
    filteredBarsAngles.length;

  const currentMeta = MATERIAL_CATEGORIES.find((m) => m.id === activeCategory)!;

  const handleCategorySwitch = (next: MaterialDimensionCategory) => {
    setActiveCategory(next);
    setActiveForm("all");
    setGradeFilter("all");
  };

  const resetAllFilters = () => {
    setActiveForm("all");
    setSearchQuery("");
    setGradeFilter("all");
    setSizeClassFilter("all");
  };

  return (
    <>
      {/* Hero */}
      <Section className="border-b border-border">
        <Breadcrumbs
          items={[
            { label: "Home", to: "/" },
            { label: "Knowledge", to: "/technical" },
            { label: "Product Dimensions" },
          ]}
        />
        <div className="mt-6 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="eyebrow text-primary">Technical Dimensions, Size Ranges &amp; Specifications</p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-foreground">
              Product Dimensions
            </h1>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-muted-foreground">
              Explore catalogue-level dimensional ranges, wall thickness envelopes, pressure classes and ASTM / ASME product standards across stainless steel, nickel alloy and carbon steel piping supplies.
            </p>
          </div>
          <a
            href="/resources/product-catalogue-2026.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 self-start rounded-sm border border-primary/50 bg-primary/10 px-4 py-2.5 text-xs font-semibold text-primary hover:bg-primary hover:text-primary-foreground transition-colors shrink-0"
          >
            <FileText className="h-4 w-4" />
            <span>Open 2026 Product Catalogue PDF</span>
          </a>
        </div>

        {/* Disclaimer */}
        <div className="mt-6 flex items-start gap-2.5 rounded-sm border border-border/80 bg-card/70 px-4 py-3 text-xs text-muted-foreground">
          <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
          <p>
            Values below reflect catalogue-level supply capabilities from the 2026 Technical Product Catalogue and do not confirm ready ex-warehouse stock for every combination. Confirm exact bore, tolerance, facing finish and edition in your enquiry or consult{" "}
            <Link to="/stock" className="text-primary underline-offset-2 hover:underline">
              typical indicative stock
            </Link>
            .
          </p>
        </div>
      </Section>

      {/* Material Category Switcher & Filters */}
      <Section className="border-b border-border bg-card/20">
        {/* 3 Material Categories */}
        <div className="grid gap-3 md:grid-cols-3" role="tablist" aria-label="Material categories">
          {MATERIAL_CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleCategorySwitch(cat.id)}
                className={`rounded-md border p-4 text-left transition-all ${
                  active
                    ? "border-primary bg-primary/15 shadow-sm"
                    : "border-border bg-card hover:border-border/90"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-base font-bold text-foreground">{cat.label}</span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-primary">
                    {cat.cataloguePages}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{cat.summary}</p>
              </button>
            );
          })}
        </div>

        {/* Search + Grade + Size Range + Reset */}
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="pd-search" className="eyebrow text-muted-foreground block mb-1.5">
              Search product, grade, size or standard
            </label>
            <div className="relative">
              <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="pd-search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="e.g. A213, B444, SCH 80, N06625, 100 mm..."
                className="w-full rounded-sm border border-border bg-background pl-9 pr-3 py-2 text-sm text-foreground outline-none focus:border-primary"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pd-grade-filter" className="eyebrow text-muted-foreground block mb-1.5">
              Filter by grade / alloy coverage
            </label>
            <select
              id="pd-grade-filter"
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value)}
              className="w-full rounded-sm border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
            >
              <option value="all">All grades in {currentMeta.shortLabel}</option>
              {gradeOptions.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="pd-size-filter" className="eyebrow text-muted-foreground block mb-1.5">
              Size / rating envelope
            </label>
            <select
              id="pd-size-filter"
              value={sizeClassFilter}
              onChange={(e) => setSizeClassFilter(e.target.value)}
              className="w-full rounded-sm border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
            >
              <option value="all">All dimensional ranges</option>
              <option value="small-bore">Small-bore / thin sheet &amp; instrumentation</option>
              <option value="large-bore">Large-bore / heavy plate &amp; line pipe</option>
              <option value="high-pressure">High-pressure (Class 900+ / SCH 80–160)</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex w-full items-center justify-center gap-2 rounded-sm border border-border bg-card px-4 py-2 text-sm font-medium text-muted-foreground hover:border-primary/60 hover:text-foreground transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset Filters</span>
            </button>
          </div>
        </div>

        {/* Dynamic Product Form Filter Pills */}
        <div className="mt-5 flex flex-wrap items-center gap-2" role="group" aria-label="Product form filters">
          <button
            type="button"
            onClick={() => setActiveForm("all")}
            className={`rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors ${
              activeForm === "all"
                ? "border-primary bg-primary text-primary-foreground font-semibold"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            All Forms ({currentMeta.shortLabel})
          </button>
          {availableFormsForCategory.map((form) => (
            <button
              key={form}
              type="button"
              onClick={() => setActiveForm(form)}
              className={`rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors ${
                activeForm === form
                  ? "border-primary bg-primary text-primary-foreground font-semibold"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {PRODUCT_FORM_LABELS[form]}
            </button>
          ))}
        </div>
      </Section>

      {/* Dimension Tables */}
      <Section className="border-b border-border">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-foreground">{currentMeta.label}</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Showing {totalMatches} matching specification group{totalMatches === 1 ? "" : "s"} ({currentMeta.cataloguePages})
            </p>
          </div>
          {activeCategory === "nickel-alloys" && (
            <p className="text-xs rounded-sm border border-border bg-card px-3 py-2 text-muted-foreground">
              Master nickel pipe envelope: <strong className="text-foreground">1/8 in to 24 in NB</strong>; SCH 5 to SCH 160 or custom wall. Hex/square bars &amp; wire supplied on enquiry.
            </p>
          )}
        </div>

        {totalMatches === 0 ? (
          <div className="surface-panel rounded-md border border-border p-10 text-center">
            <p className="font-display text-lg font-semibold text-foreground">
              No matching product dimensions found
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Try clearing your search term, adjusting the size/grade filter, or switching between Stainless Steel, Nickel Alloys, and Carbon Steel tabs above.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-4 inline-flex items-center gap-1.5 rounded-sm bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-95"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Filters</span>
            </button>
          </div>
        ) : (
          <div className="space-y-10">
            {/* 1. PIPES TABLE */}
            {filteredPipes.length > 0 && (
              <div>
                <h3 className="font-display text-lg font-bold text-foreground mb-3 flex items-center gap-2">
                  <Ruler className="h-4 w-4 text-primary" />
                  <span>Pipes — Nominal Bore, Wall &amp; Schedule Matrix</span>
                </h3>
                <div className="overflow-x-auto rounded-md border border-border bg-card">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-border bg-muted/40 font-mono text-[10px] uppercase text-muted-foreground">
                        <th className="py-3 px-4">Product Type</th>
                        <th className="py-3 px-4">Grades / UNS</th>
                        <th className="py-3 px-4">Nominal Pipe Size (NPS / NB)</th>
                        <th className="py-3 px-4">Outside Diameter (OD)</th>
                        <th className="py-3 px-4">Wall Thickness / Schedule</th>
                        <th className="py-3 px-4">Applicable Standard</th>
                        <th className="py-3 px-4 text-right">Enquiry</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredPipes.map((row) => (
                        <tr key={row.id} className="hover:bg-muted/10">
                          <td className="py-3 px-4 font-semibold text-foreground">
                            <div>{row.productType}</div>
                            <div className="text-[11px] font-normal text-muted-foreground">{row.manufacture}</div>
                          </td>
                          <td className="py-3 px-4 text-foreground">
                            <div>{row.grades}</div>
                            {row.uns && <div className="font-mono text-[11px] text-muted-foreground">{row.uns}</div>}
                          </td>
                          <td className="py-3 px-4 text-foreground font-mono">{row.npsRange}</td>
                          <td className="py-3 px-4 text-muted-foreground">{row.odRange}</td>
                          <td className="py-3 px-4 text-foreground">
                            <span className="font-mono">{row.schedule}</span>
                            {row.wallRange !== "By schedule" && (
                              <span className="block text-[11px] text-muted-foreground">{row.wallRange}</span>
                            )}
                          </td>
                          <td className="py-3 px-4 font-mono text-primary">{row.standard}</td>
                          <td className="py-3 px-4 text-right">
                            <QuoteSizeLink
                              grade={row.grades}
                              product={row.productType}
                              size={row.npsRange}
                              rating={row.schedule}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 2. TUBES TABLE */}
            {filteredTubes.length > 0 && (
              <div>
                <h3 className="font-display text-lg font-bold text-foreground mb-3 flex items-center gap-2">
                  <Ruler className="h-4 w-4 text-primary" />
                  <span>Tubes — Boiler, Heat Exchanger &amp; Instrumentation (OD × WT)</span>
                </h3>
                <div className="overflow-x-auto rounded-md border border-border bg-card">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-border bg-muted/40 font-mono text-[10px] uppercase text-muted-foreground">
                        <th className="py-3 px-4">Product Type</th>
                        <th className="py-3 px-4">Grades / Route</th>
                        <th className="py-3 px-4">Outside Diameter (OD)</th>
                        <th className="py-3 px-4">Wall Thickness (WT / BWG)</th>
                        <th className="py-3 px-4">Applicable Specification</th>
                        <th className="py-3 px-4 text-right">Enquiry</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredTubes.map((row) => (
                        <tr key={row.id} className="hover:bg-muted/10">
                          <td className="py-3 px-4 font-semibold text-foreground">
                            <div>{row.productType}</div>
                            <div className="text-[11px] font-normal text-muted-foreground">{row.service}</div>
                          </td>
                          <td className="py-3 px-4 text-foreground">
                            <div>{row.grades}</div>
                            <div className="text-[11px] text-muted-foreground">{row.manufacture}</div>
                          </td>
                          <td className="py-3 px-4 font-mono text-foreground">{row.odRange}</td>
                          <td className="py-3 px-4 font-mono text-foreground">{row.wallRange}</td>
                          <td className="py-3 px-4 font-mono text-primary">{row.specification}</td>
                          <td className="py-3 px-4 text-right">
                            <QuoteSizeLink
                              grade={row.grades}
                              product={row.productType}
                              size={`${row.odRange} · ${row.wallRange}`}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 3. FITTINGS TABLE */}
            {filteredFittings.length > 0 && (
              <div>
                <h3 className="font-display text-lg font-bold text-foreground mb-3 flex items-center gap-2">
                  <Ruler className="h-4 w-4 text-primary" />
                  <span>Buttweld &amp; Forged Fittings</span>
                </h3>
                <div className="overflow-x-auto rounded-md border border-border bg-card">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-border bg-muted/40 font-mono text-[10px] uppercase text-muted-foreground">
                        <th className="py-3 px-4">Fitting Type</th>
                        <th className="py-3 px-4">Grades</th>
                        <th className="py-3 px-4">Nominal Size</th>
                        <th className="py-3 px-4">Schedule / Class</th>
                        <th className="py-3 px-4">Dimensional Standard</th>
                        <th className="py-3 px-4 text-right">Enquiry</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredFittings.map((row) => (
                        <tr key={row.id} className="hover:bg-muted/10">
                          <td className="py-3 px-4 font-semibold text-foreground">
                            <div>{row.fittingType}</div>
                            <div className="text-[11px] font-mono text-muted-foreground">{row.materialSpec}</div>
                          </td>
                          <td className="py-3 px-4 text-foreground">{row.grades}</td>
                          <td className="py-3 px-4 font-mono text-foreground">{row.nominalSize}</td>
                          <td className="py-3 px-4 font-mono text-foreground">{row.scheduleOrClass}</td>
                          <td className="py-3 px-4 font-mono text-primary">{row.dimensionalStandard}</td>
                          <td className="py-3 px-4 text-right">
                            <QuoteSizeLink
                              grade={row.grades}
                              product={row.fittingType}
                              size={row.nominalSize}
                              rating={row.scheduleOrClass}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <ButtWeldDiagramsSection />
                <ForgedThreadedDiagramsSection />
              </div>
            )}

            {/* 4. FLANGES TABLE */}
            {filteredFlanges.length > 0 && (
              <div>
                <h3 className="font-display text-lg font-bold text-foreground mb-3 flex items-center gap-2">
                  <Ruler className="h-4 w-4 text-primary" />
                  <span>Flanges — ASME B16.5 &amp; Large-Diameter B16.47</span>
                </h3>
                <div className="overflow-x-auto rounded-md border border-border bg-card">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-border bg-muted/40 font-mono text-[10px] uppercase text-muted-foreground">
                        <th className="py-3 px-4">Flange Type</th>
                        <th className="py-3 px-4">Grades</th>
                        <th className="py-3 px-4">Nominal Pipe Size</th>
                        <th className="py-3 px-4">Pressure Class</th>
                        <th className="py-3 px-4">Facing Type</th>
                        <th className="py-3 px-4">Applicable Standard</th>
                        <th className="py-3 px-4 text-right">Enquiry</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredFlanges.map((row) => (
                        <tr key={row.id} className="hover:bg-muted/10">
                          <td className="py-3 px-4 font-semibold text-foreground">{row.flangeType}</td>
                          <td className="py-3 px-4 text-foreground">{row.grades}</td>
                          <td className="py-3 px-4 font-mono text-foreground">{row.nominalPipeSize}</td>
                          <td className="py-3 px-4 font-mono text-foreground">{row.pressureClass}</td>
                          <td className="py-3 px-4 text-muted-foreground">{row.facingType}</td>
                          <td className="py-3 px-4 font-mono text-primary">{row.standard}</td>
                          <td className="py-3 px-4 text-right">
                            <QuoteSizeLink
                              grade={row.grades}
                              product={row.flangeType}
                              size={row.nominalPipeSize}
                              rating={row.pressureClass}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <FlangesDiagramsSection />
              </div>
            )}

            {/* 5. SHEETS & PLATES TABLE */}
            {filteredSheets.length > 0 && (
              <div>
                <h3 className="font-display text-lg font-bold text-foreground mb-3 flex items-center gap-2">
                  <Ruler className="h-4 w-4 text-primary" />
                  <span>Sheets &amp; Plates</span>
                </h3>
                <div className="overflow-x-auto rounded-md border border-border bg-card">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-border bg-muted/40 font-mono text-[10px] uppercase text-muted-foreground">
                        <th className="py-3 px-4">Product / Form</th>
                        <th className="py-3 px-4">Applicable Grade</th>
                        <th className="py-3 px-4">Thickness</th>
                        <th className="py-3 px-4">Width</th>
                        <th className="py-3 px-4">Length</th>
                        <th className="py-3 px-4">Applicable Standard</th>
                        <th className="py-3 px-4 text-right">Enquiry</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredSheets.map((row) => (
                        <tr key={row.id} className="hover:bg-muted/10">
                          <td className="py-3 px-4 font-semibold text-foreground">
                            <div>{row.productType}</div>
                            <div className="text-[11px] font-normal text-muted-foreground">{row.finishOrNotes}</div>
                          </td>
                          <td className="py-3 px-4 text-foreground">
                            <div>{row.grade}</div>
                            {row.uns && <div className="font-mono text-[11px] text-muted-foreground">{row.uns}</div>}
                          </td>
                          <td className="py-3 px-4 font-mono text-foreground">{row.thickness}</td>
                          <td className="py-3 px-4 font-mono text-foreground">{row.width}</td>
                          <td className="py-3 px-4 text-muted-foreground">{row.length}</td>
                          <td className="py-3 px-4 font-mono text-primary">{row.standard}</td>
                          <td className="py-3 px-4 text-right">
                            <QuoteSizeLink
                              grade={row.grade}
                              product={row.productType}
                              size={`${row.thickness}, W ${row.width}`}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 6. BARS & ANGLES TABLE */}
            {filteredBarsAngles.length > 0 && (
              <div>
                <h3 className="font-display text-lg font-bold text-foreground mb-3 flex items-center gap-2">
                  <Ruler className="h-4 w-4 text-primary" />
                  <span>Bars &amp; Angles — Round, Hex, Square, Flat &amp; Structural Profiles</span>
                </h3>
                <div className="overflow-x-auto rounded-md border border-border bg-card">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-border bg-muted/40 font-mono text-[10px] uppercase text-muted-foreground">
                        <th className="py-3 px-4">Product Type</th>
                        <th className="py-3 px-4">Applicable Grade</th>
                        <th className="py-3 px-4">Diameter / A/F / Section</th>
                        <th className="py-3 px-4">Thickness / Form</th>
                        <th className="py-3 px-4">Available Size Range</th>
                        <th className="py-3 px-4">Applicable Standard</th>
                        <th className="py-3 px-4 text-right">Enquiry</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredBarsAngles.map((row) => (
                        <tr key={row.id} className="hover:bg-muted/10">
                          <td className="py-3 px-4 font-semibold text-foreground">
                            <div>{row.productType}</div>
                            <div className="text-[11px] font-normal text-muted-foreground">{row.finishOrNotes}</div>
                          </td>
                          <td className="py-3 px-4 text-foreground">
                            <div>{row.grade}</div>
                            {row.uns && <div className="font-mono text-[11px] text-muted-foreground">{row.uns}</div>}
                          </td>
                          <td className="py-3 px-4 text-muted-foreground">{row.dimensionMetric}</td>
                          <td className="py-3 px-4 text-muted-foreground">{row.thicknessOrLeg}</td>
                          <td className="py-3 px-4 font-mono text-foreground">{row.availableRange}</td>
                          <td className="py-3 px-4 font-mono text-primary">{row.standard}</td>
                          <td className="py-3 px-4 text-right">
                            <QuoteSizeLink
                              grade={row.grade}
                              product={row.productType}
                              size={row.availableRange}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </Section>

      {/* PIPE SCHEDULE QUICK REFERENCE — EXACT PAGE 14 TABLE */}
      <Section id="pipe-schedule-reference">
        <SectionHead
          eyebrow="Page 14 Catalogue Quick Reference"
          title="Pipe Schedule Quick Reference (ASME Selected Sizes)"
          intro="Selected NPS outside diameter and nominal wall thickness reference table published on page 14 of the 2026 Technical Product Catalogue. For full schedules across NPS 1/8 to 36 in, consult the interactive ASME reference table under Engineering Calculators."
        />

        <div className="mt-6 overflow-x-auto rounded-md border border-border bg-card">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/40 font-mono text-[10px] uppercase text-muted-foreground">
                <th className="py-3 px-4">NPS</th>
                <th className="py-3 px-4">OD mm</th>
                <th className="py-3 px-4">SCH 10S WT</th>
                <th className="py-3 px-4">SCH 40 / 40S WT</th>
                <th className="py-3 px-4">SCH 80 / 80S WT</th>
                <th className="py-3 px-4 text-right">Enquiry</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {PIPE_SCHEDULE_QUICK_REF.map((r) => (
                <tr key={r.nps} className="hover:bg-muted/10">
                  <td className="py-3 px-4 font-mono font-bold text-primary">{r.nps}</td>
                  <td className="py-3 px-4 font-mono text-foreground">{r.odMm}</td>
                  <td className="py-3 px-4 font-mono text-foreground">{r.sch10sWt}</td>
                  <td className="py-3 px-4 font-mono text-foreground">{r.sch40Wt}</td>
                  <td className="py-3 px-4 font-mono text-foreground">{r.sch80Wt}</td>
                  <td className="py-3 px-4 text-right">
                    <QuoteSizeLink
                      grade="TP316/L / Project Alloy"
                      product="Seamless / Welded Pipe"
                      size={`NPS ${r.nps} (OD ${r.odMm} mm)`}
                      rating="SCH 40S / 80S"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
          Engineering note: Values above are quick-reference data extracted verbatim from page 14 of the 2026 master catalogue (selected NPS and schedule combinations only). Confirm exact dimensions, pressure-temperature rating, bore, schedule, facing finish, and the applicable code edition before purchase or fabrication.
        </p>
      </Section>
    </>
  );
}
