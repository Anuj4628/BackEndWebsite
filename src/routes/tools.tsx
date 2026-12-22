import { Link, createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Calculator, Table, Search, RotateCcw, Check, ArrowUpRight, Plus } from "lucide-react";
import { Section, SectionHead, Breadcrumbs, CtaBand } from "@/components/site/parts";
import { GradeFinder } from "@/components/site/GradeFinder";
import { GradeEquivalency } from "@/components/site/GradeEquivalency";
import { gradeDensities } from "@/data/densities";
import {
  SHAPE_DEFS,
  shapeMetaById,
  calculateMetalShape,
  convertLinearValue,
  convertWeightToKg,
  LINEAR_UNIT_TO_MM,
  type ShapeId,
  type ShapeFieldSpec,
  type LinearUnit,
  type WeightUnit,
  type CalcMode,
} from "@/lib/metal-weight";
import { useInquiryCart } from "@/lib/inquiry-cart";
import {
  npsReferenceData,
  allowableStress,
  flangeClasses,
} from "@/shared/engineeringData.js";

export const Route = createFileRoute("/tools")({
  head: () => ({
    meta: [
      { title: "14-Shape Metal Weight, Pressure & Flange Calculators | Trishul Metals & Alloys" },
      {
        name: "description",
        content:
          "Engineering tools: 14-shape metal weight and reverse length calculator by alloy density, ASME B36.10M / B36.19M dimensional schedule reference table, Barlow allowable pressure, flange class rating, and grade equivalency cross-reference.",
      },
      { property: "og:title", content: "14-Shape Metal Weight & Engineering Calculators | Trishul Metals" },
      {
        property: "og:description",
        content:
          "Interactive 14-shape weight and length calculator, ASME schedule wall thickness reference table, Barlow internal pressure, and international material cross-reference.",
      },
      { property: "og:url", content: "https://www.trishulmetal.com/tools" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://www.trishulmetal.com/tools" }],
  }),
  component: ToolsPage,
});

/* ------------------------------------------------------------------ */
/* 2. UI Helper Components                                            */
/* ------------------------------------------------------------------ */
function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <label className="flex flex-col gap-2">
      <span className="eyebrow">{label}</span>
      {children}
      {hint ? <span className="text-xs text-muted-foreground">{hint}</span> : null}
    </label>
  );
}

const inputCls =
  "rounded-sm border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary";

function Result({ rows }: { rows: { label: string; value: string }[] }) {
  return (
    <div className="mt-6 rounded-sm border border-primary/40 bg-primary/5 p-5">
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {rows.map((r) => (
          <div key={r.label} className="rounded-sm bg-card/60 p-3 border border-border/60">
            <dt className="eyebrow text-muted-foreground">{r.label}</dt>
            <dd className="mt-1 font-display text-lg font-bold text-primary">{r.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 14-SHAPE METAL WEIGHT & LENGTH CALCULATOR COMPONENT                */
/* ------------------------------------------------------------------ */
const LINEAR_UNITS: LinearUnit[] = ["mm", "cm", "m", "in", "ft"];

function formatConvertedDim(num: number): string {
  if (!Number.isFinite(num) || num <= 0) return "";
  const rounded = num >= 100 ? Number(num.toFixed(1)) : num >= 10 ? Number(num.toFixed(2)) : Number(num.toFixed(3));
  return String(rounded);
}

interface MetalWeightCalculatorProps {
  shape: ShapeId;
  onShapeChange: (next: ShapeId) => void;
  dimValues: Partial<Record<ShapeFieldSpec["key"], string>>;
  dimUnits: Partial<Record<ShapeFieldSpec["key"], LinearUnit>>;
  onDimValueChange: (key: ShapeFieldSpec["key"], val: string) => void;
  onDimUnitChange: (key: ShapeFieldSpec["key"], unit: LinearUnit) => void;
  lenVal: string;
  lenUnit: LinearUnit;
  onLenValChange: (val: string) => void;
  onLenUnitChange: (unit: LinearUnit) => void;
  system: "metric" | "imperial";
  onSystemChange: (sys: "metric" | "imperial") => void;
  selectedNote?: string | null;
  onClearSelectedNote?: () => void;
}

function MetalWeightCalculator({
  shape,
  onShapeChange,
  dimValues,
  dimUnits,
  onDimValueChange,
  onDimUnitChange,
  lenVal,
  lenUnit,
  onLenValChange,
  onLenUnitChange,
  system,
  onSystemChange,
  selectedNote,
  onClearSelectedNote,
}: MetalWeightCalculatorProps) {
  const { addItem, count } = useInquiryCart();
  const [gradeSlug, setGradeSlug] = useState<string>(
    () => gradeDensities.find((g) => g.slug === "stainless-steel-316")?.slug ?? gradeDensities[0]!.slug,
  );
  const [customDensity, setCustomDensity] = useState<string>("");
  const [mode, setMode] = useState<CalcMode>("weight");
  const [targetWeight, setTargetWeight] = useState<string>("250");
  const [weightUnit, setWeightUnit] = useState<WeightUnit>("kg");
  const [pieces, setPieces] = useState<string>("1");
  const [addedFeedback, setAddedFeedback] = useState(false);

  const meta = useMemo(() => shapeMetaById(shape), [shape]);
  const selectedGrade = useMemo(
    () => gradeDensities.find((g) => g.slug === gradeSlug) ?? gradeDensities[0]!,
    [gradeSlug],
  );
  const densityNum = useMemo(() => {
    const custom = parseFloat(customDensity);
    if (customDensity.trim() !== "" && Number.isFinite(custom)) return custom;
    return selectedGrade.density;
  }, [customDensity, selectedGrade]);

  const effectiveMode: CalcMode = meta.supportsLength ? mode : "weight";

  const dimsMm = useMemo(() => {
    const out: Partial<Record<ShapeFieldSpec["key"], number>> = {};
    for (const f of meta.fields) {
      const raw = parseFloat(dimValues[f.key] ?? "");
      const unit = dimUnits[f.key] ?? (system === "metric" ? "mm" : "in");
      out[f.key] = Number.isFinite(raw) ? raw * LINEAR_UNIT_TO_MM[unit] : NaN;
    }
    return out;
  }, [meta.fields, dimValues, dimUnits, system]);

  const lengthMm = useMemo(() => {
    const raw = parseFloat(lenVal);
    return Number.isFinite(raw) ? raw * LINEAR_UNIT_TO_MM[lenUnit] : NaN;
  }, [lenVal, lenUnit]);

  const targetWeightKg = useMemo(() => {
    const raw = parseFloat(targetWeight);
    return Number.isFinite(raw) ? convertWeightToKg(raw, weightUnit) : NaN;
  }, [targetWeight, weightUnit]);

  const pcsNum = useMemo(() => {
    const n = parseFloat(pieces);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : 1;
  }, [pieces]);

  const calc = useMemo(
    () =>
      calculateMetalShape({
        shape,
        dimsMm,
        lengthMm,
        targetWeightKg,
        densityGCm3: densityNum,
        mode: effectiveMode,
      }),
    [shape, dimsMm, lengthMm, targetWeightKg, densityNum, effectiveMode],
  );

  const handleSystemSwitch = (nextSys: "metric" | "imperial") => {
    if (nextSys === system) return;
    onSystemChange(nextSys);
    const nextWeightUnit: WeightUnit = nextSys === "metric" ? "kg" : "lb";
    if (nextWeightUnit !== weightUnit) {
      const wNum = parseFloat(targetWeight);
      if (Number.isFinite(wNum) && wNum > 0) {
        const converted = nextWeightUnit === "kg" ? wNum * 0.45359237 : wNum * 2.20462262;
        setTargetWeight(formatConvertedDim(converted));
      }
      setWeightUnit(nextWeightUnit);
    }
  };

  const handleAddToInquiry = () => {
    if (!calc.valid) return;
    const sizeParts = meta.fields.map((f) => {
      const u = dimUnits[f.key] ?? (system === "metric" ? "mm" : "in");
      return `${f.key.toUpperCase()} ${dimValues[f.key] ?? f.defaultMm}${u}`;
    });
    const cutLenText = meta.supportsLength
      ? effectiveMode === "weight"
        ? `${lenVal} ${lenUnit}`
        : `${calc.calculatedLengthM.toFixed(2)} m (calculated)`
      : "Discrete piece";
    const unitWeightKg = Number(calc.totalKg.toFixed(2));
    const totalWeightKg = Number((calc.totalKg * pcsNum).toFixed(2));
    addItem({
      source: "tools",
      grade: selectedGrade.name,
      product: meta.label,
      size: sizeParts.join(" × "),
      rating: "",
      facing: "",
      cutLength: cutLenText,
      quantity: String(pcsNum),
      unit: "pcs",
      unitWeightKg,
      totalWeightKg,
    });
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 2000);
  };

  const lengthPresets: { label: string; value: string; unit: LinearUnit }[] =
    system === "metric"
      ? [
          { label: "1 m", value: "1", unit: "m" },
          { label: "6 m (SRL)", value: "6", unit: "m" },
          { label: "12 m (DRL)", value: "12", unit: "m" },
        ]
      : [
          { label: "1 ft", value: "1", unit: "ft" },
          { label: "20 ft (SRL)", value: "20", unit: "ft" },
          { label: "40 ft (DRL)", value: "40", unit: "ft" },
        ];

  const consignmentKg = calc.totalKg * pcsNum;

  return (
    <div data-reveal="card" className="surface-panel rounded-md p-6 border border-border/80 shadow-md">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-border pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-primary/15 text-primary border border-primary/30">
            <Calculator className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-foreground">
              14-Shape Metal Weight &amp; Length Calculator
            </h2>
            <p className="text-xs text-muted-foreground">
              Compute theoretical weight from dimensions or required length from target weight across all confirmed Trishul alloy grades.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-sm border border-border bg-card p-0.5 text-xs">
            <button
              type="button"
              onClick={() => handleSystemSwitch("metric")}
              className={`rounded-xs px-2.5 py-1 font-medium transition-colors ${
                system === "metric" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Metric (mm / m / kg)
            </button>
            <button
              type="button"
              onClick={() => handleSystemSwitch("imperial")}
              className={`rounded-xs px-2.5 py-1 font-medium transition-colors ${
                system === "imperial" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Imperial (in / ft / lb)
            </button>
          </div>

          <div className="inline-flex rounded-sm border border-border bg-card p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setMode("weight")}
              className={`rounded-xs px-2.5 py-1 font-medium transition-colors ${
                effectiveMode === "weight" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Calculate Weight
            </button>
            <button
              type="button"
              disabled={!meta.supportsLength}
              onClick={() => meta.supportsLength && setMode("length")}
              title={!meta.supportsLength ? "Length mode is unavailable for discrete disc and ring items" : undefined}
              className={`rounded-xs px-2.5 py-1 font-medium transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                effectiveMode === "length" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Reverse Length
            </button>
          </div>
        </div>
      </div>

      {/* Shape selector strip */}
      <div className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="eyebrow text-muted-foreground">Select Metal Form (14 Shapes)</span>
          <span className="font-mono text-[11px] text-primary">{meta.formulaLabel}</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SHAPE_DEFS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                onShapeChange(s.id);
                onClearSelectedNote?.();
              }}
              className={`rounded-sm border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                shape === s.id
                  ? "border-primary bg-primary/15 text-primary font-semibold"
                  : "border-border bg-card text-muted-foreground hover:text-foreground hover:border-border/80"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {selectedNote && shape === "pipe" && (
        <div className="mt-4 flex items-center justify-between rounded-sm border border-primary/30 bg-primary/10 px-3 py-2 text-xs text-primary">
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0 text-primary" />
            <span className="font-medium">
              Active Dimension: <strong>{selectedNote}</strong>
            </span>
          </div>
          <span className="text-[11px] text-muted-foreground font-mono">Loaded from ASME Reference Table</span>
        </div>
      )}

      {!meta.supportsLength && (
        <p className="mt-3 text-[11px] text-muted-foreground">
          Note: {meta.label} computes finished piece volume directly; reverse length calculation applies to continuous length products.
        </p>
      )}

      {/* Inputs grid */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {meta.fields.map((field) => {
          const val = dimValues[field.key] ?? "";
          const unit = dimUnits[field.key] ?? (system === "metric" ? "mm" : "in");
          const err = calc.errors[field.key];
          return (
            <div key={field.key} className="flex flex-col gap-1 text-sm">
              <span className="eyebrow text-muted-foreground">{field.label}</span>
              <div className="flex gap-1.5">
                <input
                  value={val}
                  onChange={(e) => {
                    onDimValueChange(field.key, e.target.value);
                    onClearSelectedNote?.();
                  }}
                  className={`${inputCls} min-w-0 flex-1 ${err ? "border-destructive" : ""}`}
                  inputMode="decimal"
                  aria-label={field.label}
                />
                <select
                  value={unit}
                  onChange={(e) => onDimUnitChange(field.key, e.target.value as LinearUnit)}
                  className={`${inputCls} w-20 shrink-0 font-mono text-xs`}
                  aria-label={`${field.label} unit`}
                >
                  {LINEAR_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
              {err ? (
                <span className="text-xs text-destructive">{err}</span>
              ) : (
                <span className="text-xs text-muted-foreground">{field.hint}</span>
              )}
            </div>
          );
        })}

        {meta.supportsLength && effectiveMode === "weight" && (
          <div className="flex flex-col gap-1 text-sm">
            <span className="eyebrow text-muted-foreground">Length</span>
            <div className="flex gap-1.5">
              <input
                value={lenVal}
                onChange={(e) => onLenValChange(e.target.value)}
                className={`${inputCls} min-w-0 flex-1 ${calc.errors["length"] ? "border-destructive" : ""}`}
                inputMode="decimal"
                aria-label="Length"
              />
              <select
                value={lenUnit}
                onChange={(e) => onLenUnitChange(e.target.value as LinearUnit)}
                className={`${inputCls} w-20 shrink-0 font-mono text-xs`}
                aria-label="Length unit"
              >
                {LINEAR_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            {calc.errors["length"] ? (
              <span className="text-xs text-destructive">{calc.errors["length"]}</span>
            ) : (
              <div className="flex flex-wrap gap-1 pt-0.5 text-[10px]">
                {lengthPresets.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      onLenValChange(p.value);
                      onLenUnitChange(p.unit);
                    }}
                    className="rounded-xs border border-border bg-card px-2 py-0.5 text-muted-foreground hover:text-foreground"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {meta.supportsLength && effectiveMode === "length" && (
          <div className="flex flex-col gap-1 text-sm">
            <span className="eyebrow text-muted-foreground">Target Weight per Piece</span>
            <div className="flex gap-1.5">
              <input
                value={targetWeight}
                onChange={(e) => setTargetWeight(e.target.value)}
                className={`${inputCls} min-w-0 flex-1 ${calc.errors["targetWeight"] ? "border-destructive" : ""}`}
                inputMode="decimal"
                aria-label="Target weight"
              />
              <select
                value={weightUnit}
                onChange={(e) => setWeightUnit(e.target.value as WeightUnit)}
                className={`${inputCls} w-20 shrink-0 font-mono text-xs`}
                aria-label="Target weight unit"
              >
                <option value="kg">kg</option>
                <option value="lb">lb</option>
              </select>
            </div>
            {calc.errors["targetWeight"] ? (
              <span className="text-xs text-destructive">{calc.errors["targetWeight"]}</span>
            ) : (
              <span className="text-xs text-muted-foreground">Computes required running length</span>
            )}
          </div>
        )}

        <div className="flex flex-col gap-1 text-sm">
          <span className="eyebrow text-muted-foreground">Confirmed Alloy Grade</span>
          <select
            value={gradeSlug}
            onChange={(e) => {
              setGradeSlug(e.target.value);
              setCustomDensity("");
            }}
            className={inputCls}
            aria-label="Confirmed Alloy Grade"
          >
            {gradeDensities.map((d) => (
              <option key={d.slug} value={d.slug}>
                {d.name} ({d.uns}) — {d.density} g/cm³
              </option>
            ))}
          </select>
          <div className="flex items-center gap-2 pt-0.5">
            <label className="text-[11px] text-muted-foreground shrink-0">Override ρ (g/cm³):</label>
            <input
              value={customDensity}
              onChange={(e) => setCustomDensity(e.target.value)}
              placeholder={String(selectedGrade.density)}
              className={`${inputCls} w-24 py-1 text-xs font-mono ${calc.errors["density"] ? "border-destructive" : ""}`}
              inputMode="decimal"
              aria-label="Custom density"
            />
          </div>
          {calc.errors["density"] && <span className="text-xs text-destructive">{calc.errors["density"]}</span>}
        </div>

        <Field label="Pieces / Quantity" hint="Used for total consignment weight">
          <input
            value={pieces}
            onChange={(e) => setPieces(e.target.value)}
            className={inputCls}
            inputMode="numeric"
            placeholder="1"
          />
        </Field>
      </div>

      {/* Results & Add to Inquiry */}
      {calc.valid ? (
        <div className="mt-6 space-y-4">
          <Result
            rows={
              effectiveMode === "length" && meta.supportsLength
                ? [
                    {
                      label: "Calculated Length (per pc)",
                      value: `${calc.calculatedLengthM.toFixed(2)} m (${calc.calculatedLengthFt.toFixed(2)} ft)`,
                    },
                    { label: "Unit Linear Weight", value: `${calc.kgPerM.toFixed(2)} kg/m` },
                    {
                      label: `Total Length (${pcsNum} pcs)`,
                      value: `${(calc.calculatedLengthM * pcsNum).toFixed(2)} m`,
                    },
                    { label: "Cross-Section Area", value: `${calc.areaMm2.toFixed(1)} mm²` },
                  ]
                : meta.supportsLength
                  ? [
                      { label: "Unit Linear Weight", value: `${calc.kgPerM.toFixed(2)} kg/m (${calc.lbPerFt.toFixed(2)} lb/ft)` },
                      {
                        label: "Single Piece Weight",
                        value: `${calc.totalKg.toFixed(2)} kg (${calc.totalLb.toFixed(1)} lb)`,
                      },
                      {
                        label: `Total (${pcsNum} ${pcsNum === 1 ? "pc" : "pcs"})`,
                        value:
                          consignmentKg >= 1000
                            ? `${(consignmentKg / 1000).toFixed(3)} MT (${consignmentKg.toFixed(1)} kg)`
                            : `${consignmentKg.toFixed(2)} kg`,
                      },
                      calc.insideDimMm
                        ? { label: calc.insideDimMm.label, value: `${calc.insideDimMm.valueMm.toFixed(2)} mm` }
                        : { label: "Cross-Section Area", value: `${calc.areaMm2.toFixed(1)} mm²` },
                    ]
                  : [
                      {
                        label: "Single Piece Weight",
                        value: `${calc.totalKg.toFixed(2)} kg (${calc.totalLb.toFixed(1)} lb)`,
                      },
                      {
                        label: `Total (${pcsNum} ${pcsNum === 1 ? "pc" : "pcs"})`,
                        value:
                          consignmentKg >= 1000
                            ? `${(consignmentKg / 1000).toFixed(3)} MT (${consignmentKg.toFixed(1)} kg)`
                            : `${consignmentKg.toFixed(2)} kg`,
                      },
                      { label: "Piece Volume", value: `${calc.volumeCm3.toFixed(1)} cm³` },
                      { label: "Face Area", value: `${calc.areaMm2.toFixed(1)} mm²` },
                    ]
            }
          />

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-border bg-card/60 px-4 py-3">
            <p className="text-xs text-muted-foreground max-w-2xl">
              Theoretical weight from nominal dimensions using standard alloy density ({densityNum.toFixed(2)} g/cm³); actual supply follows ASTM mill tolerances and the EN 10204 3.1 MTC.
            </p>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleAddToInquiry}
                className="inline-flex items-center gap-1.5 rounded-sm bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                {addedFeedback ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                {addedFeedback ? "Added to inquiry" : "Add to inquiry"}
              </button>
              {count > 0 && (
                <Link
                  to="/rfq"
                  className="inline-flex items-center gap-1 rounded-sm border border-primary/40 bg-primary/10 px-3 py-2 text-xs font-semibold text-primary hover:bg-primary/20 transition-colors"
                >
                  Open inquiry ({count})
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-6 rounded-sm border border-destructive/40 bg-destructive/10 p-3.5 text-xs text-destructive">
          <p className="font-semibold">Fix dimensional inputs above to calculate weight:</p>
          <ul className="mt-1 list-disc pl-4 space-y-0.5">
            {Object.values(calc.errors).map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* INTERACTIVE ASME REFERENCE TABLE COMPONENT                         */
/* ------------------------------------------------------------------ */
interface InteractiveTableProps {
  onSelect: (od: number, wt: number, npsLabel: string, schedLabel: string) => void;
  activeNps?: string | null;
}

function InteractiveNpsTable({ onSelect, activeNps }: InteractiveTableProps) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return npsReferenceData;
    return npsReferenceData.filter(
      (r) =>
        r.nps.toLowerCase().includes(q) ||
        r.dn.toLowerCase().includes(q) ||
        String(r.odMm).includes(q) ||
        String(r.odIn).includes(q)
    );
  }, [query]);

  return (
    <div data-reveal="card" className="surface-panel trishul-spotlight-card rounded-md border border-border/80 shadow-md p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-primary/15 text-primary border border-primary/30">
            <Table className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-lg font-bold text-foreground">
              ASME B36.10M &amp; B36.19M Dimensional Reference Table
            </h3>
            <p className="text-xs text-muted-foreground">
              Standard nominal pipe sizes (NPS) against outside diameter and schedule wall thicknesses. Click any thickness to calculate instantly above.
            </p>
          </div>
        </div>

        {/* Filter bar */}
        <div className="relative min-w-[240px]">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search size (e.g. 2, 6, 8, DN 150)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-sm border border-border bg-background pl-9 pr-8 py-1.5 text-xs text-foreground outline-none focus:border-primary"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-2.5 top-2 text-xs text-muted-foreground hover:text-foreground"
            >
              ×
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-xs">
          <thead className="border-b border-border bg-muted/40 font-mono text-[10px] uppercase text-muted-foreground">
            <tr>
              <th className="px-3.5 py-3">NPS Size</th>
              <th className="px-3 py-3">Metric (DN)</th>
              <th className="px-3 py-3">Outside Dia (OD)</th>
              <th className="px-2.5 py-3 text-center">SCH 10S</th>
              <th className="px-2.5 py-3 text-center">SCH 40 / STD</th>
              <th className="px-2.5 py-3 text-center">SCH 80 / XS</th>
              <th className="px-2.5 py-3 text-center">SCH 160</th>
              <th className="px-2.5 py-3 text-center">XXS</th>
              <th className="px-3 py-3 text-right">Quick Apply</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-8 text-center text-xs text-muted-foreground">
                  No matching pipe sizes found. Clear search to view all standard sizes.
                </td>
              </tr>
            ) : (
              filtered.map((r) => {
                const isSelected = activeNps && activeNps.includes(r.nps);
                return (
                  <tr
                    key={r.nps}
                    className={`transition-colors ${isSelected ? "bg-primary/10 border-l-2 border-l-primary" : "hover:bg-muted/30"
                      }`}
                  >
                    <td className="px-3.5 py-2.5 font-bold text-foreground font-mono">{r.nps}</td>
                    <td className="px-3 py-2.5 text-muted-foreground font-mono">{r.dn}</td>
                    <td className="px-3 py-2.5 font-mono text-primary font-semibold">
                      {r.odMm.toFixed(1)} mm <span className="text-[10px] text-muted-foreground font-normal">({r.odIn.toFixed(3)}")</span>
                    </td>

                    {/* SCH 10S */}
                    <td className="px-2.5 py-2.5 text-center">
                      {r.s10 ? (
                        <button
                          type="button"
                          onClick={() => onSelect(r.odMm, r.s10!, r.nps, "SCH 10S")}
                          className="rounded-xs border border-border bg-card/60 px-2 py-0.5 font-mono text-[11px] text-foreground hover:border-primary hover:bg-primary/10 transition-colors"
                          title={`Calculate ${r.nps} SCH 10S (${r.s10} mm)`}
                        >
                          {r.s10.toFixed(2)} mm
                        </button>
                      ) : (
                        <span className="text-[#EAEAEA]">—</span>
                      )}
                    </td>

                    {/* SCH 40 / STD */}
                    <td className="px-2.5 py-2.5 text-center">
                      {r.s40 ? (
                        <button
                          type="button"
                          onClick={() => onSelect(r.odMm, r.s40!, r.nps, "SCH 40")}
                          className="rounded-xs border border-primary/40 bg-primary/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-primary hover:bg-primary hover:text-primary-foreground transition-colors"
                          title={`Calculate ${r.nps} SCH 40 (${r.s40} mm)`}
                        >
                          {r.s40.toFixed(2)} mm
                        </button>
                      ) : (
                        <span className="text-[#EAEAEA]">—</span>
                      )}
                    </td>

                    {/* SCH 80 / XS */}
                    <td className="px-2.5 py-2.5 text-center">
                      {r.s80 ? (
                        <button
                          type="button"
                          onClick={() => onSelect(r.odMm, r.s80!, r.nps, "SCH 80")}
                          className="rounded-xs border border-border bg-card/60 px-2 py-0.5 font-mono text-[11px] text-foreground hover:border-primary hover:bg-primary/10 transition-colors"
                          title={`Calculate ${r.nps} SCH 80 (${r.s80} mm)`}
                        >
                          {r.s80.toFixed(2)} mm
                        </button>
                      ) : (
                        <span className="text-[#EAEAEA]">—</span>
                      )}
                    </td>

                    {/* SCH 160 */}
                    <td className="px-2.5 py-2.5 text-center">
                      {r.s160 ? (
                        <button
                          type="button"
                          onClick={() => onSelect(r.odMm, r.s160!, r.nps, "SCH 160")}
                          className="rounded-xs border border-border bg-card/60 px-2 py-0.5 font-mono text-[11px] text-foreground hover:border-primary hover:bg-primary/10 transition-colors"
                          title={`Calculate ${r.nps} SCH 160 (${r.s160} mm)`}
                        >
                          {r.s160.toFixed(2)} mm
                        </button>
                      ) : (
                        <span className="text-[#EAEAEA]">—</span>
                      )}
                    </td>

                    {/* XXS */}
                    <td className="px-2.5 py-2.5 text-center">
                      {r.xxs ? (
                        <button
                          type="button"
                          onClick={() => onSelect(r.odMm, r.xxs!, r.nps, "XXS")}
                          className="rounded-xs border border-border bg-card/60 px-2 py-0.5 font-mono text-[11px] text-foreground hover:border-primary hover:bg-primary/10 transition-colors"
                          title={`Calculate ${r.nps} XXS (${r.xxs} mm)`}
                        >
                          {r.xxs.toFixed(2)} mm
                        </button>
                      ) : (
                        <span className="text-[#EAEAEA]">—</span>
                      )}
                    </td>

                    {/* Quick Apply Button */}
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => onSelect(r.odMm, r.s40 || r.s10 || 3.91, r.nps, r.s40 ? "SCH 40" : "SCH 10S")}
                        className="inline-flex items-center gap-1 rounded-sm bg-primary px-2.5 py-1 text-[10px] font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
                      >
                        <span>Calculate</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-[11px] text-muted-foreground border-t border-border pt-2 flex items-center justify-between">
        <span>ASME B36.10M (Carbon &amp; Alloy Steel) &amp; ASME B36.19M (Stainless Steel) standard nominal schedules.</span>
        <span className="text-primary font-mono">Click any thickness button to calculate weight above ↑</span>
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* COMPANION CALCULATORS: BARLOW, FLANGE CLASS, UNIT CONVERSION       */
/* ------------------------------------------------------------------ */
function BarlowCalc() {
  const [od, setOd] = useState("168.3");
  const [wt, setWt] = useState("7.11");
  const [stress, setStress] = useState("138");
  const [ca, setCa] = useState("1.5");
  const [eff, setEff] = useState("1");

  const out = useMemo(() => {
    const D = parseFloat(od) || 0;
    const T = (parseFloat(wt) || 0) - (parseFloat(ca) || 0);
    const S = parseFloat(stress) || 0;
    const E = parseFloat(eff) || 1;
    if (T <= 0 || D <= 0) return null;
    const p = (2 * S * E * T) / D; // MPa
    return { mpa: p, bar: p * 10, psi: p * 145.038 };
  }, [od, wt, stress, ca, eff]);

  return (
    <div data-reveal="card" className="surface-panel trishul-spotlight-card rounded-md p-6 border border-border/80 shadow-sm flex flex-col justify-between">
      <div>
        <h3 className="font-display text-lg font-bold text-foreground">Allowable Internal Pressure (Barlow)</h3>
        <p className="mt-1.5 text-xs text-muted-foreground">
          Straight-pipe design pressure using Barlow's formula: P = 2·S·E·t / D with corrosion allowance deducted.
        </p>
        <div className="mt-4 space-y-3">
          <Field label="Outside diameter (mm)">
            <input value={od} onChange={(e) => setOd(e.target.value)} className={inputCls} inputMode="decimal" />
          </Field>
          <Field label="Wall thickness (mm)">
            <input value={wt} onChange={(e) => setWt(e.target.value)} className={inputCls} inputMode="decimal" />
          </Field>
          <Field label="Allowable stress S (MPa)">
            <select value={stress} onChange={(e) => setStress(e.target.value)} className={inputCls}>
              {allowableStress.map((s) => (
                <option key={s.name} value={s.value}>
                  {s.name} — {s.value} MPa
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Joint efficiency E">
              <select value={eff} onChange={(e) => setEff(e.target.value)} className={inputCls}>
                <option value="1">1.00 — seamless</option>
                <option value="0.85">0.85 — ERW / welded</option>
                <option value="0.8">0.80 — welded</option>
              </select>
            </Field>
            <Field label="Corrosion allowance (mm)">
              <input value={ca} onChange={(e) => setCa(e.target.value)} className={inputCls} inputMode="decimal" />
            </Field>
          </div>
        </div>
      </div>
      {out ? (
        <div className="mt-4 rounded-sm border border-primary/30 bg-primary/5 p-3 text-xs">
          <span className="eyebrow text-muted-foreground">Calculated Allowable Pressure</span>
          <div className="mt-1 flex flex-wrap items-baseline gap-3">
            <span className="font-mono text-xl font-bold text-primary">{out.bar.toFixed(1)} bar</span>
            <span className="text-muted-foreground">({out.psi.toFixed(0)} psi / {out.mpa.toFixed(2)} MPa)</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function FlangeClassCalc() {
  const [pressure, setPressure] = useState("40");
  const p = parseFloat(pressure) || 0;
  const match = flangeClasses.find((c) => c.bar >= p);

  return (
    <div data-reveal="card" className="surface-panel trishul-spotlight-card rounded-md p-6 border border-border/80 shadow-sm flex flex-col justify-between">
      <div>
        <h3 className="font-display text-lg font-bold text-foreground">Flange Class Selector (ASME B16.5)</h3>
        <p className="mt-1.5 text-xs text-muted-foreground">
          Minimum pressure class for a Group 2.2 (316/316L) flange at ambient temperature (38 °C).
        </p>
        <div className="mt-4">
          <Field label="Design operating pressure (bar g)">
            <input
              value={pressure}
              onChange={(e) => setPressure(e.target.value)}
              className={inputCls}
              inputMode="decimal"
              placeholder="e.g. 40"
            />
          </Field>
        </div>
      </div>
      <div className="mt-4 rounded-sm border border-primary/30 bg-primary/5 p-3 text-xs">
        <span className="eyebrow text-muted-foreground">Recommended Flange Class</span>
        <div className="mt-1">
          <span className="font-mono text-xl font-bold text-primary">
            {match ? `Class ${match.cls}` : "Above Class 2500 — API 6A"}
          </span>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Rating at 38 °C: {match ? `${match.bar} bar / ${match.psi} psi` : "Requires specialized API rating"}
          </p>
        </div>
      </div>
    </div>
  );
}

function UnitConverter() {
  const [inch, setInch] = useState("6");
  const [bar, setBar] = useState("40");
  const [kg, setKg] = useState("1000");

  return (
    <div data-reveal="card" className="surface-panel trishul-spotlight-card rounded-md p-6 border border-border/80 shadow-sm flex flex-col justify-between">
      <div>
        <h3 className="font-display text-lg font-bold text-foreground">Quick Engineering Unit Conversion</h3>
        <p className="mt-1.5 text-xs text-muted-foreground">
          Instant two-way conversion for piping dimensions, pressure ratings and weight.
        </p>
        <div className="mt-4 space-y-3">
          <Field label="Inches → Millimetres" hint={`${((parseFloat(inch) || 0) * 25.4).toFixed(2)} mm`}>
            <input value={inch} onChange={(e) => setInch(e.target.value)} className={inputCls} inputMode="decimal" />
          </Field>
          <Field
            label="Bar → PSI / MPa"
            hint={`${((parseFloat(bar) || 0) * 14.5038).toFixed(1)} psi · ${((parseFloat(bar) || 0) / 10).toFixed(2)} MPa`}
          >
            <input value={bar} onChange={(e) => setBar(e.target.value)} className={inputCls} inputMode="decimal" />
          </Field>
          <Field label="Kilograms → Pounds (lb)" hint={`${((parseFloat(kg) || 0) * 2.20462).toFixed(1)} lb`}>
            <input value={kg} onChange={(e) => setKg(e.target.value)} className={inputCls} inputMode="decimal" />
          </Field>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* MAIN TOOLS PAGE COMPONENT                                          */
/* ------------------------------------------------------------------ */
function buildInitialShapeState(shapeId: ShapeId, sys: "metric" | "imperial") {
  const meta = shapeMetaById(shapeId);
  const unit: LinearUnit = sys === "metric" ? "mm" : "in";
  const vals: Partial<Record<ShapeFieldSpec["key"], string>> = {};
  const units: Partial<Record<ShapeFieldSpec["key"], LinearUnit>> = {};
  for (const f of meta.fields) {
    vals[f.key] = formatConvertedDim(convertLinearValue(f.defaultMm, "mm", unit));
    units[f.key] = unit;
  }
  const lenUnit: LinearUnit = sys === "metric" ? "m" : "ft";
  const lenVal = meta.supportsLength
    ? formatConvertedDim(convertLinearValue(meta.defaultLengthMm, "mm", lenUnit))
    : "0";
  return { vals, units, lenVal, lenUnit };
}

function ToolsPage() {
  const [shape, setShape] = useState<ShapeId>("pipe");
  const [system, setSystem] = useState<"metric" | "imperial">("metric");
  const [dimValues, setDimValues] = useState<Partial<Record<ShapeFieldSpec["key"], string>>>(() =>
    buildInitialShapeState("pipe", "metric").vals,
  );
  const [dimUnits, setDimUnits] = useState<Partial<Record<ShapeFieldSpec["key"], LinearUnit>>>(() =>
    buildInitialShapeState("pipe", "metric").units,
  );
  const [lenVal, setLenVal] = useState<string>("6");
  const [lenUnit, setLenUnit] = useState<LinearUnit>("m");
  const [selectedNote, setSelectedNote] = useState<string | null>(
    'NPS 6" SCH 40 (OD 168.3 mm, Wall 7.11 mm)',
  );

  const handleShapeChange = (nextShape: ShapeId) => {
    setShape(nextShape);
    const init = buildInitialShapeState(nextShape, system);
    setDimValues(init.vals);
    setDimUnits(init.units);
    if (shapeMetaById(nextShape).supportsLength) {
      setLenVal(init.lenVal);
      setLenUnit(init.lenUnit);
    }
  };

  const handleSystemChange = (nextSys: "metric" | "imperial") => {
    const targetDimUnit: LinearUnit = nextSys === "metric" ? "mm" : "in";
    const targetLenUnit: LinearUnit = nextSys === "metric" ? "m" : "ft";
    const meta = shapeMetaById(shape);
    const nextVals: Partial<Record<ShapeFieldSpec["key"], string>> = { ...dimValues };
    const nextUnits: Partial<Record<ShapeFieldSpec["key"], LinearUnit>> = { ...dimUnits };
    for (const f of meta.fields) {
      const fromUnit = dimUnits[f.key] ?? (system === "metric" ? "mm" : "in");
      const raw = parseFloat(dimValues[f.key] ?? "");
      if (Number.isFinite(raw) && raw > 0) {
        nextVals[f.key] = formatConvertedDim(convertLinearValue(raw, fromUnit, targetDimUnit));
      }
      nextUnits[f.key] = targetDimUnit;
    }
    const rawLen = parseFloat(lenVal);
    if (Number.isFinite(rawLen) && rawLen > 0) {
      setLenVal(formatConvertedDim(convertLinearValue(rawLen, lenUnit, targetLenUnit)));
    }
    setLenUnit(targetLenUnit);
    setDimValues(nextVals);
    setDimUnits(nextUnits);
    setSystem(nextSys);
  };

  const handleDimUnitChange = (key: ShapeFieldSpec["key"], nextUnit: LinearUnit) => {
    const prevUnit = dimUnits[key] ?? (system === "metric" ? "mm" : "in");
    const raw = parseFloat(dimValues[key] ?? "");
    if (Number.isFinite(raw) && raw > 0 && prevUnit !== nextUnit) {
      setDimValues((prev) => ({ ...prev, [key]: formatConvertedDim(convertLinearValue(raw, prevUnit, nextUnit)) }));
    }
    setDimUnits((prev) => ({ ...prev, [key]: nextUnit }));
  };

  const handleLenUnitChange = (nextUnit: LinearUnit) => {
    const raw = parseFloat(lenVal);
    if (Number.isFinite(raw) && raw > 0 && lenUnit !== nextUnit) {
      setLenVal(formatConvertedDim(convertLinearValue(raw, lenUnit, nextUnit)));
    }
    setLenUnit(nextUnit);
  };

  const handleSelectPipe = (newOd: number, newWt: number, npsLabel: string, schedLabel: string) => {
    setShape("pipe");
    setDimValues({ od: newOd.toFixed(1), t: newWt.toFixed(2) });
    setDimUnits({ od: "mm", t: "mm" });
    setSelectedNote(`${npsLabel} ${schedLabel} (OD ${newOd.toFixed(1)} mm, Wall ${newWt.toFixed(2)} mm)`);

    // Smooth scroll up to weight calculator
    if (typeof document !== "undefined") {
      const el = document.getElementById("pipe-weight-calculator");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

  return (
    <>
      {/* 1. HERO HEADER */}
      <Section className="border-b border-border">
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Technical & Tools", to: "/technical" }, { label: "Calculation tools" }]} />
        <div className="mt-6">
          <SectionHead
            as="h1"
            eyebrow="Engineering calculation tools"
            title="14-Shape Metal Weight, Pressure & Dimensional Reference"
            intro="Interactive 14-shape weight and reverse length calculator, ASME dimensional reference table, allowable pressure, and international CRA grade cross-reference."
          />
        </div>

        {/* Quick Section Anchor Navigation */}
        <div className="mt-6 flex flex-wrap gap-2 pt-4 border-t border-border/60">
          <a
            href="#pipe-weight-calculator"
            className="rounded-full bg-primary/15 border border-primary/30 px-3 py-1 font-mono text-xs font-semibold text-primary hover:bg-primary/25 transition-colors"
          >
            ↓ 14-Shape Weight Calculator
          </a>
          <a
            href="#reference-table"
            className="rounded-full bg-card border border-border px-3 py-1 font-mono text-xs font-medium text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
          >
            ↓ NPS &amp; Schedule Reference Table
          </a>
          <a
            href="#pressure-calculators"
            className="rounded-full bg-card border border-border px-3 py-1 font-mono text-xs font-medium text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
          >
            ↓ Pressure &amp; Flange Calculators
          </a>
          <a
            href="#cross-reference"
            className="rounded-full bg-card border border-border px-3 py-1 font-mono text-xs font-medium text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
          >
            ↓ Grade Cross-Reference &amp; Finder
          </a>
          <a
            href="#equivalency"
            className="rounded-full bg-card border border-border px-3 py-1 font-mono text-xs font-medium text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
          >
            ↓ Grade Equivalency Table
          </a>
        </div>
      </Section>

      {/* 2. TOP: 14-SHAPE METAL WEIGHT & LENGTH CALCULATOR */}
      <Section className="border-b border-border" id="pipe-weight-calculator">
        <MetalWeightCalculator
          shape={shape}
          onShapeChange={handleShapeChange}
          dimValues={dimValues}
          dimUnits={dimUnits}
          onDimValueChange={(key, val) => setDimValues((prev) => ({ ...prev, [key]: val }))}
          onDimUnitChange={handleDimUnitChange}
          lenVal={lenVal}
          lenUnit={lenUnit}
          onLenValChange={setLenVal}
          onLenUnitChange={handleLenUnitChange}
          system={system}
          onSystemChange={handleSystemChange}
          selectedNote={selectedNote}
          onClearSelectedNote={() => setSelectedNote(null)}
        />
      </Section>

      {/* 3. REFERENCE TABLE (DIRECTLY WITH/BELOW WEIGHT CALCULATOR AT TOP) */}
      <Section className="border-b border-border" id="reference-table">
        <InteractiveNpsTable onSelect={handleSelectPipe} activeNps={selectedNote} />
      </Section>

      {/* 4. COMPANION PRESSURE, FLANGE & UNIT CALCULATORS */}
      <Section className="border-b border-border" id="pressure-calculators">
        <SectionHead
          eyebrow="Auxiliary Calculations"
          title="Pressure, Flange Class Rating & Unit Conversions"
          intro="Barlow straight-pipe internal pressure with corrosion deduction, ASME B16.5 rating selector, and imperial-to-metric conversions."
        />
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <BarlowCalc />
          <FlangeClassCalc />
          <UnitConverter />
        </div>
      </Section>

      {/* 5. BELOW (USKE NICHE): CROSS-REFERENCE & CONTROLLED SIZE SELECTOR */}
      <Section className="border-b border-border" id="cross-reference">
        <SectionHead
          eyebrow="Cross-reference & Sizing"
          title="Controlled size selector & equivalent grade finder"
          intro="Map an ASTM, UNS, Werkstoff, EN, DIN, JIS or BS designation onto the grade we stock, then fix the NPS, schedule, pressure class and facing before you raise the enquiry."
        />
        <div className="mt-8">
          <GradeFinder />
        </div>
      </Section>

      {/* 6. BELOW: INTERNATIONAL GRADE EQUIVALENCY TABLE */}
      <Section className="border-b border-border" id="equivalency">
        <SectionHead
          eyebrow="Grade equivalency lookup"
          title="UNS, ASTM / ASME, EN, DIN and Werkstoff cross-reference table"
          intro="Every nickel alloy, duplex, super duplex and stainless grade we stock, mapped across the designation systems used on international enquiries — search by any designation."
        />
        <div className="mt-8">
          <GradeEquivalency />
        </div>
      </Section>

      {/* 7. CTA BAND */}
      <CtaBand title="Turn your calculation into a priced enquiry" />
    </>
  );
}
