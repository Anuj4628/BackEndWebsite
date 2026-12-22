import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Calculator,
  RotateCcw,
  Copy,
  Check,
  Download,
  Search,
  AlertCircle,
  ArrowUpRight,
  Info,
} from "lucide-react";
import { downloadWeightCalculationPdf } from "@/lib/weight-pdf";
import { Breadcrumbs, Section, SectionHead } from "@/components/site/parts";
import {
  FAMILY_LABELS,
  MATERIAL_CATEGORY_ORDER,
  gradeDensities,
  type GradeDensityEntry,
} from "@/data/densities";
import type { Family } from "@/data/types";
import {
  SHAPE_DEFS,
  SHAPE_MAP,
  LINEAR_UNIT_TO_MM,
  calculateMetalShape,
  convertLinearValue,
  type LinearUnit,
  type ShapeFieldSpec,
  type ShapeId,
} from "@/lib/metal-weight";
import { company } from "@/data/company";

export const Route = createFileRoute("/weight-calculator")({
  head: () => ({
    meta: [
      { title: "Metal Weight Calculator | Trishul Metals & Alloys" },
      {
        name: "description",
        content:
          "Calculate the theoretical weight of stainless steel, nickel alloy, duplex, super duplex and carbon steel pipes, bars, sheets, plates, angles and channels using verified grade densities.",
      },
      { property: "og:title", content: "Metal Weight Calculator | Trishul Metals & Alloys" },
      {
        property: "og:description",
        content:
          "Industrial theoretical metal weight calculator covering 48 verified material grades, 15 catalogue shapes and metric/imperial unit conversions.",
      },
      { property: "og:url", content: `${company.siteUrl}/weight-calculator` },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: `${company.siteUrl}/weight-calculator` }],
  }),
  component: WeightCalculatorPage,
});

const LINEAR_UNITS: { id: LinearUnit; label: string }[] = [
  { id: "mm", label: "mm" },
  { id: "cm", label: "cm" },
  { id: "m", label: "m" },
  { id: "in", label: "in" },
  { id: "ft", label: "ft" },
];

const SHAPE_GROUPS: { label: string; ids: ShapeId[] }[] = [
  { label: "Pipes & Hollow Sections", ids: ["pipe", "square-tube", "rect-tube"] },
  { label: "Bars & Rods", ids: ["round-bar", "square-bar", "flat-bar", "hex-bar", "wire"] },
  { label: "Plates & Sheets", ids: ["sheet-plate"] },
  { label: "Structural Sections", ids: ["angle", "channel", "t-bar", "i-beam"] },
  { label: "Discs & Forged Rings", ids: ["circle-disc", "ring-flange"] },
];

function formatNumInput(num: number): string {
  if (!Number.isFinite(num) || num <= 0) return "";
  const rounded = num >= 100 ? Number(num.toFixed(2)) : num >= 10 ? Number(num.toFixed(3)) : Number(num.toFixed(4));
  return String(rounded);
}

function defaultStateForShape(shape: ShapeId, unitSystem: "metric" | "imperial") {
  const meta = SHAPE_MAP.get(shape) ?? SHAPE_DEFS[0]!;
  const dimUnit: LinearUnit = unitSystem === "metric" ? "mm" : "in";
  const lenUnit: LinearUnit = unitSystem === "metric" ? "m" : "ft";
  const values: Record<string, string> = {};
  const units: Record<string, LinearUnit> = {};
  for (const field of meta.fields) {
    values[field.key] = formatNumInput(convertLinearValue(field.defaultMm, "mm", dimUnit));
    units[field.key] = dimUnit;
  }
  if (shape === "pipe") {
    values["id"] = formatNumInput(convertLinearValue(168.3 - 2 * 7.11, "mm", dimUnit));
    units["id"] = dimUnit;
  }
  return {
    values,
    units,
    lengthVal: meta.supportsLength
      ? formatNumInput(convertLinearValue(meta.defaultLengthMm, "mm", lenUnit))
      : "",
    lengthUnit: lenUnit,
  };
}

interface SnapshotResult {
  categoryLabel: string;
  grade: GradeDensityEntry;
  shapeLabel: string;
  formulaLabel: string;
  pipeModeLabel?: string;
  enteredDimensions: string[];
  supportsLength: boolean;
  quantity: number;
  weightPerPieceKg: number;
  weightPerPieceLb: number;
  totalKg: number;
  totalMt: number;
  totalLb: number;
  kgPerM: number;
  lbPerFt: number;
  areaMm2: number;
  volumeCm3: number;
  insideDim?: { label: string; valueMm: number } | undefined;
}

const inputCls =
  "w-full rounded-sm border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-primary";

function WeightCalculatorPage() {
  const [category, setCategory] = useState<Family>("stainless");
  const [gradeSearch, setGradeSearch] = useState("");
  const [gradeSlug, setGradeSlug] = useState<string>("stainless-steel-316");
  const [shape, setShape] = useState<ShapeId>("pipe");
  const [unitSystem, setUnitSystem] = useState<"metric" | "imperial">("metric");
  const [pipeWallInput, setPipeWallInput] = useState<"wt" | "id">("wt");

  const initPipe = useMemo(() => defaultStateForShape("pipe", "metric"), []);
  const [dimValues, setDimValues] = useState<Record<string, string>>(initPipe.values);
  const [dimUnits, setDimUnits] = useState<Record<string, LinearUnit>>(initPipe.units);
  const [lengthVal, setLengthVal] = useState<string>(initPipe.lengthVal);
  const [lengthUnit, setLengthUnit] = useState<LinearUnit>(initPipe.lengthUnit);
  const [quantityVal, setQuantityVal] = useState<string>("10");

  const [calculated, setCalculated] = useState<SnapshotResult | null>(() => {
    const ss316 = gradeDensities.find((g) => g.slug === "stainless-steel-316") ?? gradeDensities[0]!;
    const res = calculateMetalShape({
      shape: "pipe",
      dimsMm: { od: 168.3, t: 7.11 },
      lengthMm: 6000,
      targetWeightKg: 0,
      densityGCm3: ss316.density,
      mode: "weight",
      pipeWallInput: "wt",
    });
    const qty = 10;
    const totalKg = res.totalKg * qty;
    return {
      categoryLabel: FAMILY_LABELS.stainless,
      grade: ss316,
      shapeLabel: "Pipe / Hollow Round Tube",
      formulaLabel: "Area = π × (OD² − ID²) / 4",
      pipeModeLabel: "Wall thickness (WT)",
      enteredDimensions: ["OD: 168.3 mm", "WT: 7.11 mm", "Length: 6 m"],
      supportsLength: true,
      quantity: qty,
      weightPerPieceKg: res.totalKg,
      weightPerPieceLb: res.totalLb,
      totalKg,
      totalMt: totalKg / 1000,
      totalLb: res.totalLb * qty,
      kgPerM: res.kgPerM,
      lbPerFt: res.lbPerFt,
      areaMm2: res.areaMm2,
      volumeCm3: res.volumeCm3,
      insideDim: res.insideDimMm,
    };
  });
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);

  const gradesInCategory = useMemo(() => {
    const q = gradeSearch.trim().toLowerCase();
    return gradeDensities.filter((g) => {
      if (g.family !== category) return false;
      if (!q) return true;
      return g.name.toLowerCase().includes(q) || g.uns.toLowerCase().includes(q);
    });
  }, [category, gradeSearch]);

  const activeGrade = useMemo(
    () =>
      gradeDensities.find((g) => g.slug === gradeSlug) ??
      gradeDensities.find((g) => g.family === category) ??
      gradeDensities[0]!,
    [gradeSlug, category],
  );

  const activeMeta = useMemo(() => SHAPE_MAP.get(shape) ?? SHAPE_DEFS[0]!, [shape]);

  const visibleShapeGroups = useMemo(() => {
    if (category === "polymer") {
      return [{ label: "Piping Forms (UPVC / CPVC / SWR)", ids: ["pipe"] as ShapeId[] }];
    }
    return SHAPE_GROUPS;
  }, [category]);

  const handleCategoryChange = (nextCat: Family) => {
    setCategory(nextCat);
    setGradeSearch("");
    const firstGrade = gradeDensities.find((g) => g.family === nextCat);
    if (firstGrade) setGradeSlug(firstGrade.slug);
    if (nextCat === "polymer" && shape !== "pipe") {
      handleShapeSelect("pipe");
    }
  };

  const handleShapeSelect = (nextShape: ShapeId) => {
    setShape(nextShape);
    const defaults = defaultStateForShape(nextShape, unitSystem);
    setDimValues(defaults.values);
    setDimUnits(defaults.units);
    setLengthVal(defaults.lengthVal);
    setLengthUnit(defaults.lengthUnit);
    setValidationErrors({});
  };

  const handleSystemSwitch = (nextSys: "metric" | "imperial") => {
    if (nextSys === unitSystem) return;
    const targetDim: LinearUnit = nextSys === "metric" ? "mm" : "in";
    const targetLen: LinearUnit = nextSys === "metric" ? "m" : "ft";
    const nextVals: Record<string, string> = { ...dimValues };
    const nextUnits: Record<string, LinearUnit> = { ...dimUnits };

    for (const key of Object.keys(dimValues)) {
      const from = dimUnits[key] ?? (unitSystem === "metric" ? "mm" : "in");
      const n = parseFloat(dimValues[key] ?? "");
      if (Number.isFinite(n) && n > 0) {
        nextVals[key] = formatNumInput(convertLinearValue(n, from, targetDim));
      }
      nextUnits[key] = targetDim;
    }

    const rawLen = parseFloat(lengthVal);
    if (Number.isFinite(rawLen) && rawLen > 0) {
      setLengthVal(formatNumInput(convertLinearValue(rawLen, lengthUnit, targetLen)));
    }
    setLengthUnit(targetLen);
    setDimValues(nextVals);
    setDimUnits(nextUnits);
    setUnitSystem(nextSys);
  };

  const handleUnitChange = (key: string, nextUnit: LinearUnit) => {
    const prevUnit = dimUnits[key] ?? "mm";
    const raw = parseFloat(dimValues[key] ?? "");
    if (Number.isFinite(raw) && raw > 0 && prevUnit !== nextUnit) {
      setDimValues((prev) => ({
        ...prev,
        [key]: formatNumInput(convertLinearValue(raw, prevUnit, nextUnit)),
      }));
    }
    setDimUnits((prev) => ({ ...prev, [key]: nextUnit }));
  };

  const handleLengthUnitChange = (nextUnit: LinearUnit) => {
    const raw = parseFloat(lengthVal);
    if (Number.isFinite(raw) && raw > 0 && lengthUnit !== nextUnit) {
      setLengthVal(formatNumInput(convertLinearValue(raw, lengthUnit, nextUnit)));
    }
    setLengthUnit(nextUnit);
  };

  const handleCalculate = (e?: React.FormEvent) => {
    e?.preventDefault();
    const errs: Record<string, string> = {};
    const dimsMm: Record<string, number> = {};
    const activeFields =
      shape === "pipe" && pipeWallInput === "id"
        ? [
            activeMeta.fields[0]!,
            { key: "id" as ShapeFieldSpec["key"], label: "Inside diameter (ID)", hint: "Must be < OD", defaultMm: 154 },
          ]
        : activeMeta.fields;

    const dimSummary: string[] = [];

    for (const f of activeFields) {
      const rawStr = (dimValues[f.key] ?? "").trim();
      const rawNum = parseFloat(rawStr);
      const unit = dimUnits[f.key] ?? "mm";
      if (!rawStr || !Number.isFinite(rawNum) || rawNum <= 0) {
        errs[f.key] = `Enter a valid positive ${f.label.toLowerCase()}.`;
      } else {
        dimsMm[f.key] = rawNum * LINEAR_UNIT_TO_MM[unit];
        dimSummary.push(`${f.key.toUpperCase()}: ${rawStr} ${unit}`);
      }
    }

    let lenMm = 0;
    if (activeMeta.supportsLength) {
      const rawLenStr = lengthVal.trim();
      const rawLen = parseFloat(rawLenStr);
      if (!rawLenStr || !Number.isFinite(rawLen) || rawLen <= 0) {
        errs["length"] = "Length must be greater than zero.";
      } else {
        lenMm = rawLen * LINEAR_UNIT_TO_MM[lengthUnit];
        dimSummary.push(`Length: ${rawLenStr} ${lengthUnit}`);
      }
    }

    const rawQty = parseFloat(quantityVal);
    if (!quantityVal.trim() || !Number.isFinite(rawQty) || rawQty <= 0) {
      errs["quantity"] = "Quantity must be at least 1 piece.";
    }
    const qty = Math.max(1, Math.round(Number.isFinite(rawQty) ? rawQty : 1));

    const calc = calculateMetalShape({
      shape,
      dimsMm,
      lengthMm: lenMm,
      targetWeightKg: 0,
      densityGCm3: activeGrade.density,
      mode: "weight",
      pipeWallInput,
    });

    const combinedErrors = { ...calc.errors, ...errs };
    if (Object.keys(combinedErrors).length > 0 || !calc.valid) {
      setValidationErrors(combinedErrors);
      return;
    }

    setValidationErrors({});
    const totalKg = calc.totalKg * qty;
    setCalculated({
      categoryLabel: activeGrade.familyLabel,
      grade: activeGrade,
      shapeLabel: activeMeta.label,
      formulaLabel: activeMeta.formulaLabel,
      ...(shape === "pipe"
        ? { pipeModeLabel: pipeWallInput === "wt" ? "Wall thickness (WT)" : "Inside diameter (ID)" }
        : {}),
      enteredDimensions: dimSummary,
      supportsLength: activeMeta.supportsLength,
      quantity: qty,
      weightPerPieceKg: calc.totalKg,
      weightPerPieceLb: calc.totalLb,
      totalKg,
      totalMt: totalKg / 1000,
      totalLb: calc.totalLb * qty,
      kgPerM: calc.kgPerM,
      lbPerFt: calc.lbPerFt,
      areaMm2: calc.areaMm2,
      volumeCm3: calc.volumeCm3,
      insideDim: calc.insideDimMm,
    });
  };

  const handleReset = () => {
    setCategory("stainless");
    setGradeSearch("");
    setGradeSlug("stainless-steel-316");
    setShape("pipe");
    setUnitSystem("metric");
    setPipeWallInput("wt");
    const defaults = defaultStateForShape("pipe", "metric");
    setDimValues(defaults.values);
    setDimUnits(defaults.units);
    setLengthVal(defaults.lengthVal);
    setLengthUnit(defaults.lengthUnit);
    setQuantityVal("1");
    setValidationErrors({});
    setCalculated(null);
  };

  const handleCopyResults = async () => {
    if (!calculated) return;
    const summaryText = [
      `Trishul Metals & Alloys — Metal Weight Calculation`,
      `Material Category: ${calculated.categoryLabel}`,
      `Material Grade: ${calculated.grade.name} (${calculated.grade.uns || "—"})`,
      `Density Used: ${calculated.grade.density.toFixed(2)} g/cm³ (${(calculated.grade.density * 1000).toFixed(0)} kg/m³)`,
      `Product Shape: ${calculated.shapeLabel}`,
      `Dimensions: ${calculated.enteredDimensions.join(" | ")}`,
      `Quantity: ${calculated.quantity} pcs`,
      `Weight per Piece: ${calculated.weightPerPieceKg.toFixed(2)} kg (${calculated.weightPerPieceLb.toFixed(2)} lb)`,
      ...(calculated.supportsLength
        ? [`Linear Weight: ${calculated.kgPerM.toFixed(2)} kg/m (${calculated.lbPerFt.toFixed(2)} lb/ft)`]
        : []),
      `Total Theoretical Weight: ${calculated.totalKg.toFixed(2)} kg (${calculated.totalMt.toFixed(3)} MT / ${calculated.totalLb.toFixed(2)} lb)`,
      `Note: Theoretical weight from nominal dimensions; final supplied weight follows applicable ASTM tolerances and EN 10204 3.1 MTC.`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const activeDimFields = useMemo(() => {
    if (shape === "pipe" && pipeWallInput === "id") {
      return [
        activeMeta.fields[0]!,
        {
          key: "id" as ShapeFieldSpec["key"],
          label: "Inside diameter (ID)",
          hint: "Must be smaller than OD",
          defaultMm: 154,
        },
      ];
    }
    return activeMeta.fields;
  }, [shape, pipeWallInput, activeMeta]);

  return (
    <>
      <Section className="border-b border-border">
        <Breadcrumbs
          items={[
            { label: "Home", to: "/" },
            { label: "Buyer Tools", to: "/tools" },
            { label: "Weight Calculator" },
          ]}
        />
        <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <SectionHead
            as="h1"
            eyebrow="Buyer Tools · Weight Estimator"
            title="Metal Weight Calculator"
            intro="Calculate the theoretical weight of industrial metal materials using material grade, shape and dimensions."
          />
          <div className="inline-flex rounded-sm border border-border bg-card p-1 text-xs shrink-0 self-start">
            <button
              type="button"
              onClick={() => handleSystemSwitch("metric")}
              className={`rounded-xs px-3 py-1.5 font-medium transition-colors ${
                unitSystem === "metric"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Metric (mm / m / kg)
            </button>
            <button
              type="button"
              onClick={() => handleSystemSwitch("imperial")}
              className={`rounded-xs px-3 py-1.5 font-medium transition-colors ${
                unitSystem === "imperial"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Imperial (in / ft / lb)
            </button>
          </div>
        </div>
      </Section>

      <Section>
        <div className="grid gap-8 lg:grid-cols-[1.25fr_0.95fr] items-start">
          {/* Guided 6-step form */}
          <form onSubmit={handleCalculate} className="space-y-6">
            {/* STEP 1 */}
            <div className="surface-panel rounded-md border border-border/80 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-border/70">
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-primary font-semibold">
                  Step 1 — Select Material Category
                </p>
                <span className="text-[11px] font-mono text-muted-foreground">
                  {gradeDensities.length} verified grades
                </span>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {MATERIAL_CATEGORY_ORDER.map((fam) => {
                  const active = category === fam;
                  const countInFam = gradeDensities.filter((g) => g.family === fam).length;
                  return (
                    <button
                      key={fam}
                      type="button"
                      onClick={() => handleCategoryChange(fam)}
                      className={`rounded-sm border px-3 py-2.5 text-left transition-colors ${
                        active
                          ? "border-primary bg-primary/15 text-foreground"
                          : "border-border bg-card/70 text-muted-foreground hover:border-border/80 hover:text-foreground"
                      }`}
                    >
                      <div className="text-xs font-semibold text-foreground">{FAMILY_LABELS[fam]}</div>
                      <div className="mt-0.5 font-mono text-[10px] text-primary">
                        {countInFam} grade{countInFam === 1 ? "" : "s"}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* STEP 2 */}
            <div className="surface-panel rounded-md border border-border/80 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/70">
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-primary font-semibold">
                  Step 2 — Select Material Grade
                </p>
                <span className="font-mono text-xs font-semibold text-foreground">
                  Density: <strong className="text-primary">{activeGrade.density.toFixed(2)} g/cm³</strong> (
                  {(activeGrade.density * 1000).toFixed(0)} kg/m³)
                </span>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="wc-grade-search" className="eyebrow text-muted-foreground block mb-1.5">
                    Search grade or UNS
                  </label>
                  <div className="relative">
                    <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="wc-grade-search"
                      value={gradeSearch}
                      onChange={(e) => {
                        const q = e.target.value;
                        setGradeSearch(q);
                        const ql = q.trim().toLowerCase();
                        const firstMatch = gradeDensities.find(
                          (g) =>
                            g.family === category &&
                            (!ql || g.name.toLowerCase().includes(ql) || g.uns.toLowerCase().includes(ql)),
                        );
                        if (firstMatch) setGradeSlug(firstMatch.slug);
                      }}
                      placeholder="Filter e.g. 316L, N06625, S32750..."
                      className={`${inputCls} pl-9`}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="wc-grade-select" className="eyebrow text-muted-foreground block mb-1.5">
                    Material grade ({gradesInCategory.length} matching)
                  </label>
                  <select
                    id="wc-grade-select"
                    value={activeGrade.slug}
                    onChange={(e) => setGradeSlug(e.target.value)}
                    className={inputCls}
                  >
                    {gradesInCategory.length > 0 ? (
                      gradesInCategory.map((g) => (
                        <option key={g.slug} value={g.slug}>
                          {g.name}
                          {g.uns && g.uns !== "—" ? ` (${g.uns})` : ""} — {g.density.toFixed(2)} g/cm³
                        </option>
                      ))
                    ) : (
                      <option value={activeGrade.slug}>{activeGrade.name} — no search match</option>
                    )}
                  </select>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-sm border border-border/70 bg-card/60 px-3 py-2 text-xs text-muted-foreground">
                <span>
                  Selected: <strong className="text-foreground">{activeGrade.name}</strong>{" "}
                  {activeGrade.uns && activeGrade.uns !== "—" ? `(${activeGrade.uns})` : ""}
                </span>
                <span className="font-mono text-[11px] text-primary">{activeGrade.densitySource}</span>
              </div>
            </div>

            {/* STEP 3 */}
            <div className="surface-panel rounded-md border border-border/80 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/70">
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-primary font-semibold">
                  Step 3 — Select Product Shape
                </p>
                <span className="font-mono text-[11px] text-muted-foreground">{activeMeta.formulaLabel}</span>
              </div>

              <div className="mt-4 space-y-3">
                {visibleShapeGroups.map((grp) => (
                  <div key={grp.label}>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5">
                      {grp.label}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {grp.ids.map((id) => {
                        const def = SHAPE_MAP.get(id);
                        if (!def) return null;
                        const active = shape === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => handleShapeSelect(id)}
                            className={`rounded-sm border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                              active
                                ? "border-primary bg-primary/15 text-primary font-semibold"
                                : "border-border bg-card text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {def.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* STEP 4 & STEP 5 */}
            <div className="surface-panel rounded-md border border-border/80 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/70">
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-primary font-semibold">
                  Step 4 &amp; 5 — Dimensions &amp; Quantity
                </p>
                {shape === "pipe" && (
                  <div className="inline-flex rounded-sm border border-border bg-card p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        setPipeWallInput("wt");
                        setValidationErrors({});
                      }}
                      className={`rounded-xs px-2.5 py-1 font-medium transition-colors ${
                        pipeWallInput === "wt"
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Use Wall Thickness (WT)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPipeWallInput("id");
                        setValidationErrors({});
                      }}
                      className={`rounded-xs px-2.5 py-1 font-medium transition-colors ${
                        pipeWallInput === "id"
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Use Inside Diameter (ID)
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {activeDimFields.map((field) => {
                  const err = validationErrors[field.key];
                  return (
                    <div key={field.key} className="space-y-1">
                      <label htmlFor={`wc-dim-${field.key}`} className="eyebrow text-muted-foreground block">
                        {field.label}
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          id={`wc-dim-${field.key}`}
                          value={dimValues[field.key] ?? ""}
                          onChange={(e) =>
                            setDimValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                          }
                          inputMode="decimal"
                          placeholder={String(field.defaultMm)}
                          className={`${inputCls} min-w-0 flex-1 ${err ? "border-destructive" : ""}`}
                        />
                        <select
                          aria-label={`${field.label} unit`}
                          value={dimUnits[field.key] ?? "mm"}
                          onChange={(e) => handleUnitChange(field.key, e.target.value as LinearUnit)}
                          className="rounded-sm border border-border bg-background px-2.5 py-2 font-mono text-xs text-foreground outline-none focus:border-primary"
                        >
                          {LINEAR_UNITS.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      {err ? (
                        <p className="text-xs text-destructive flex items-center gap-1">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                          <span>{err}</span>
                        </p>
                      ) : (
                        <p className="text-[11px] text-muted-foreground">{field.hint}</p>
                      )}
                    </div>
                  );
                })}

                {activeMeta.supportsLength && (
                  <div className="space-y-1">
                    <label htmlFor="wc-dim-length" className="eyebrow text-muted-foreground block">
                      Length per piece
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        id="wc-dim-length"
                        value={lengthVal}
                        onChange={(e) => setLengthVal(e.target.value)}
                        inputMode="decimal"
                        placeholder="6"
                        className={`${inputCls} min-w-0 flex-1 ${
                          validationErrors["length"] ? "border-destructive" : ""
                        }`}
                      />
                      <select
                        aria-label="Length unit"
                        value={lengthUnit}
                        onChange={(e) => handleLengthUnitChange(e.target.value as LinearUnit)}
                        className="rounded-sm border border-border bg-background px-2.5 py-2 font-mono text-xs text-foreground outline-none focus:border-primary"
                      >
                        {LINEAR_UNITS.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    {validationErrors["length"] ? (
                      <p className="text-xs text-destructive flex items-center gap-1">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>{validationErrors["length"]}</span>
                      </p>
                    ) : (
                      <p className="text-[11px] text-muted-foreground">Standard or custom cut length</p>
                    )}
                  </div>
                )}

                <div className="space-y-1">
                  <label htmlFor="wc-quantity" className="eyebrow text-muted-foreground block">
                    Quantity (pieces)
                  </label>
                  <input
                    id="wc-quantity"
                    value={quantityVal}
                    onChange={(e) => setQuantityVal(e.target.value)}
                    inputMode="numeric"
                    placeholder="1"
                    className={`${inputCls} ${validationErrors["quantity"] ? "border-destructive" : ""}`}
                  />
                  {validationErrors["quantity"] ? (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{validationErrors["quantity"]}</span>
                    </p>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">Number of pieces in consignment</p>
                  )}
                </div>
              </div>

              {/* STEP 6 */}
              <div className="mt-6 pt-4 border-t border-border/70 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-sm bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-gold)] hover:opacity-95 transition-opacity"
                >
                  <Calculator className="h-4 w-4" />
                  <span>Calculate Weight</span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-2 rounded-sm border border-border bg-card px-4 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:border-border/80 transition-colors"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Reset Calculator</span>
                </button>
              </div>
            </div>
          </form>

          {/* Results Card */}
          <aside className="lg:sticky lg:top-28 space-y-5">
            {calculated ? (
              <div className="surface-panel rounded-md border border-primary/40 bg-card p-6 shadow-md print:border-black">
                <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-primary font-semibold">
                      Step 6 — Calculated Result
                    </p>
                    <h2 className="mt-1 font-display text-xl font-bold text-foreground">
                      {calculated.grade.name}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {calculated.categoryLabel} · {calculated.shapeLabel}
                    </p>
                  </div>
                  <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 font-mono text-xs font-semibold text-primary">
                    {calculated.grade.density.toFixed(2)} g/cm³
                  </span>
                </div>

                <dl className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-sm border border-border/70 bg-background/60 p-3.5">
                    <dt className="eyebrow text-muted-foreground">Weight per Piece</dt>
                    <dd className="mt-1 font-display text-xl font-bold text-foreground">
                      {calculated.weightPerPieceKg.toFixed(2)} kg
                    </dd>
                    <dd className="text-xs font-mono text-muted-foreground">
                      {calculated.weightPerPieceLb.toFixed(2)} lb
                    </dd>
                  </div>

                  <div className="rounded-sm border border-border/70 bg-background/60 p-3.5">
                    <dt className="eyebrow text-muted-foreground">Total Quantity</dt>
                    <dd className="mt-1 font-display text-xl font-bold text-foreground">
                      {calculated.quantity} {calculated.quantity === 1 ? "piece" : "pieces"}
                    </dd>
                    {calculated.supportsLength && (
                      <dd className="text-xs font-mono text-muted-foreground">
                        {calculated.kgPerM.toFixed(2)} kg/m · {calculated.lbPerFt.toFixed(2)} lb/ft
                      </dd>
                    )}
                  </div>

                  <div className="sm:col-span-2 rounded-sm border border-primary/40 bg-primary/10 p-4">
                    <dt className="eyebrow text-primary">Total Theoretical Weight</dt>
                    <dd className="mt-1 font-display text-3xl font-bold text-primary">
                      {calculated.totalKg.toFixed(2)} kg
                    </dd>
                    <dd className="mt-1 flex flex-wrap gap-4 font-mono text-xs text-foreground">
                      <span>
                        Equivalent: <strong>{calculated.totalMt.toFixed(3)} MT</strong>
                      </span>
                      <span>
                        Imperial: <strong>{calculated.totalLb.toFixed(2)} lb</strong>
                      </span>
                    </dd>
                  </div>
                </dl>

                {/* Breakdown */}
                <div className="mt-5 space-y-2 border-t border-border/70 pt-4 text-xs">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                    Calculation Breakdown &amp; Reference
                  </p>
                  <div className="grid grid-cols-[135px_1fr] gap-y-1.5 gap-x-2">
                    <span className="text-muted-foreground">Category:</span>
                    <span className="text-foreground font-medium">{calculated.categoryLabel}</span>
                    <span className="text-muted-foreground">Grade / UNS:</span>
                    <span className="text-foreground font-medium">
                      {calculated.grade.name}{" "}
                      {calculated.grade.uns && calculated.grade.uns !== "—" ? `(${calculated.grade.uns})` : ""}
                    </span>
                    <span className="text-muted-foreground">Material Density:</span>
                    <span className="text-foreground font-mono">
                      {calculated.grade.density.toFixed(2)} g/cm³ ({(calculated.grade.density * 1000).toFixed(0)} kg/m³)
                    </span>
                    <span className="text-muted-foreground">Density Source:</span>
                    <span className="text-foreground">{calculated.grade.densitySource}</span>
                    <span className="text-muted-foreground">Shape &amp; Formula:</span>
                    <span className="text-foreground font-mono">{calculated.formulaLabel}</span>
                    <span className="text-muted-foreground">Dimensions:</span>
                    <span className="text-foreground">{calculated.enteredDimensions.join(" · ")}</span>
                    <span className="text-muted-foreground">Section / Vol:</span>
                    <span className="text-foreground font-mono">
                      {calculated.areaMm2.toFixed(1)} mm² · {calculated.volumeCm3.toFixed(1)} cm³/pc
                    </span>
                    {calculated.insideDim && (
                      <>
                        <span className="text-muted-foreground">{calculated.insideDim.label}:</span>
                        <span className="text-foreground font-mono">
                          {calculated.insideDim.valueMm.toFixed(2)} mm
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-5 flex flex-wrap gap-2 pt-4 border-t border-border/70 print:hidden">
                  <button
                    type="button"
                    onClick={handleCopyResults}
                    className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-background px-3 py-2 text-xs font-medium text-foreground hover:border-primary/60 hover:text-primary transition-colors"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? "Copied" : "Copy Results"}</span>
                  </button>
                  <button
                    type="button"
                    disabled={pdfBusy}
                    onClick={async () => {
                      if (!calculated || pdfBusy) return;
                      setPdfBusy(true);
                      try {
                        await downloadWeightCalculationPdf(calculated);
                      } finally {
                        setPdfBusy(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-background px-3 py-2 text-xs font-medium text-foreground hover:border-primary/60 hover:text-primary transition-colors disabled:opacity-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{pdfBusy ? "Generating PDF…" : "Download Weight PDF"}</span>
                  </button>
                  <Link
                    to="/rfq"
                    search={{
                      grade: calculated.grade.name,
                      product: calculated.shapeLabel,
                      size: calculated.enteredDimensions.slice(0, -1).join(" x ") || calculated.enteredDimensions.join(" x "),
                      quantity: String(calculated.quantity),
                      unit: "pcs",
                    }}
                    className="inline-flex items-center gap-1.5 rounded-sm bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:opacity-95 transition-opacity ml-auto"
                  >
                    <span>Request Quote for This Weight</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="mt-4 flex items-start gap-2 rounded-sm border border-border/70 bg-background/50 p-3 text-[11px] leading-relaxed text-muted-foreground">
                  <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <p>
                    Calculated values are theoretical estimates from nominal dimensions and grade-specific density. Actual supplied weight can vary according to manufacturing tolerances and material specifications.
                  </p>
                </div>
              </div>
            ) : (
              <div className="surface-panel rounded-md border border-border p-6 text-sm text-muted-foreground">
                <p className="font-semibold text-foreground">Ready to calculate</p>
                <p className="mt-1 text-xs">
                  Select a material category, grade, product shape, dimensions and quantity on the left, then click{" "}
                  <strong>Calculate Weight</strong>.
                </p>
              </div>
            )}
          </aside>
        </div>
      </Section>
    </>
  );
}
