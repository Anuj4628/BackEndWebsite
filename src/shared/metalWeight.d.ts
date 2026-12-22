export type ShapeId =
  | "pipe"
  | "round-bar"
  | "wire"
  | "sheet-plate"
  | "flat-bar"
  | "square-bar"
  | "hex-bar"
  | "rect-tube"
  | "square-tube"
  | "angle"
  | "channel"
  | "t-bar"
  | "i-beam"
  | "circle-disc"
  | "ring-flange";

export type LinearUnit = "mm" | "cm" | "m" | "in" | "ft";
export type WeightUnit = "kg" | "lb";
export type CalcMode = "weight" | "length";

export const LINEAR_UNIT_TO_MM: Record<LinearUnit, number>;
export function toMm(value: number, unit: LinearUnit): number;
export function convertLinearValue(value: number, from: LinearUnit, to: LinearUnit): number;
export function convertWeightToKg(value: number, unit: WeightUnit): number;

export interface ShapeFieldSpec {
  key: "od" | "id" | "t" | "d" | "w" | "h" | "a" | "b" | "wf" | "tf" | "hs" | "ts" | "hw" | "tw";
  label: string;
  hint: string;
  defaultMm: number;
}

export interface ShapeMeta {
  id: ShapeId;
  label: string;
  formulaLabel: string;
  supportsLength: boolean;
  defaultLengthMm: number;
  fields: ShapeFieldSpec[];
}

export const SHAPE_DEFS: ShapeMeta[];
export const SHAPE_MAP: Map<ShapeId, ShapeMeta>;
export function shapeMetaById(id: ShapeId): ShapeMeta;

export type ShapeDimMap = Partial<Record<ShapeFieldSpec["key"], number>>;

export interface ShapeCalcResult {
  valid: boolean;
  errors: Record<string, string>;
  areaMm2: number;
  volumeCm3: number;
  kgPerM: number;
  lbPerFt: number;
  totalKg: number;
  totalLb: number;
  calculatedLengthM: number;
  calculatedLengthFt: number;
  insideDimMm?: { label: string; valueMm: number } | undefined;
}

export function calculateMetalShape(params: {
  shape: ShapeId;
  dimsMm: ShapeDimMap;
  lengthMm: number;
  targetWeightKg: number;
  densityGCm3: number;
  mode: CalcMode;
  pipeWallInput?: "wt" | "id";
}): ShapeCalcResult;
