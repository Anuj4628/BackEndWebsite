/**
 * Shared 15-shape industrial metal weight & reverse length calculator engine.
 * Single source of truth used by both frontend calculators (/weight-calculator, /tools)
 * and server-side tools (AI Assistant calculate_weight, Phase 2A BOQ parser).
 */

export const LINEAR_UNIT_TO_MM = {
  mm: 1,
  cm: 10,
  m: 1000,
  in: 25.4,
  ft: 304.8,
};

export function toMm(value, unit) {
  return value * LINEAR_UNIT_TO_MM[unit];
}

export function convertLinearValue(value, from, to) {
  if (from === to) return value;
  return (value * LINEAR_UNIT_TO_MM[from]) / LINEAR_UNIT_TO_MM[to];
}

export function convertWeightToKg(value, unit) {
  return unit === "kg" ? value : value * 0.45359237;
}

export const SHAPE_DEFS = [
  {
    id: "pipe",
    label: "Pipe / Hollow Round Tube",
    formulaLabel: "Area = π × (OD² − ID²) / 4",
    supportsLength: true,
    defaultLengthMm: 6000,
    fields: [
      { key: "od", label: "Outside diameter (OD)", hint: "Nominal or actual OD", defaultMm: 168.3 },
      { key: "t", label: "Wall thickness (WT)", hint: "Must be < OD / 2", defaultMm: 7.11 },
    ],
  },
  {
    id: "round-bar",
    label: "Round Bar",
    formulaLabel: "Area = π × D² / 4",
    supportsLength: true,
    defaultLengthMm: 6000,
    fields: [{ key: "d", label: "Diameter (D)", hint: "Bar diameter", defaultMm: 50 }],
  },
  {
    id: "wire",
    label: "Wire / Rod",
    formulaLabel: "Area = π × D² / 4",
    supportsLength: true,
    defaultLengthMm: 10000,
    fields: [{ key: "d", label: "Wire diameter (D)", hint: "Wire / filler diameter", defaultMm: 3.2 }],
  },
  {
    id: "sheet-plate",
    label: "Sheet / Plate",
    formulaLabel: "Area = W × T",
    supportsLength: true,
    defaultLengthMm: 2500,
    fields: [
      { key: "w", label: "Width (W)", hint: "Plate width", defaultMm: 1250 },
      { key: "t", label: "Thickness (T)", hint: "Plate / sheet thickness", defaultMm: 6 },
    ],
  },
  {
    id: "flat-bar",
    label: "Flat Bar",
    formulaLabel: "Area = W × T",
    supportsLength: true,
    defaultLengthMm: 6000,
    fields: [
      { key: "w", label: "Width (W)", hint: "Flat bar width", defaultMm: 100 },
      { key: "t", label: "Thickness (T)", hint: "Flat bar thickness", defaultMm: 10 },
    ],
  },
  {
    id: "square-bar",
    label: "Square Bar",
    formulaLabel: "Area = W²",
    supportsLength: true,
    defaultLengthMm: 6000,
    fields: [{ key: "w", label: "Side width (W)", hint: "Width across flats", defaultMm: 50 }],
  },
  {
    id: "hex-bar",
    label: "Hexagonal Bar",
    formulaLabel: "Area = (√3 / 2) × A/F²",
    supportsLength: true,
    defaultLengthMm: 6000,
    fields: [{ key: "w", label: "Across flats (A/F)", hint: "Hex width across flats", defaultMm: 46 }],
  },
  {
    id: "rect-tube",
    label: "Rectangular Tube",
    formulaLabel: "Area = W×H − (W−2T)(H−2T)",
    supportsLength: true,
    defaultLengthMm: 6000,
    fields: [
      { key: "w", label: "Width (W)", hint: "Outer width", defaultMm: 100 },
      { key: "h", label: "Height (H)", hint: "Outer height", defaultMm: 50 },
      { key: "t", label: "Wall thickness (T)", hint: "Must be < W/2 and H/2", defaultMm: 5 },
    ],
  },
  {
    id: "square-tube",
    label: "Square Tube",
    formulaLabel: "Area = W² − (W−2T)²",
    supportsLength: true,
    defaultLengthMm: 6000,
    fields: [
      { key: "w", label: "Outer side (W)", hint: "Square side dimension", defaultMm: 80 },
      { key: "t", label: "Wall thickness (T)", hint: "Must be < W / 2", defaultMm: 5 },
    ],
  },
  {
    id: "angle",
    label: "Angle (L)",
    formulaLabel: "Area = A×T + (B−T)×T",
    supportsLength: true,
    defaultLengthMm: 6000,
    fields: [
      { key: "a", label: "Leg A", hint: "First leg length", defaultMm: 75 },
      { key: "b", label: "Leg B", hint: "Second leg length", defaultMm: 75 },
      { key: "t", label: "Thickness (T)", hint: "Must be < A and B", defaultMm: 8 },
    ],
  },
  {
    id: "channel",
    label: "Channel (C-Channel / PFC)",
    formulaLabel: "Area = 2×W×Tf + (H − 2×Tf)×Tw",
    supportsLength: true,
    defaultLengthMm: 6000,
    fields: [
      { key: "h", label: "Web height (H)", hint: "Outer web depth", defaultMm: 150 },
      { key: "w", label: "Flange width (W)", hint: "Top & bottom flange width", defaultMm: 75 },
      { key: "tf", label: "Flange thickness (Tf)", hint: "Must be < H / 2", defaultMm: 10 },
      { key: "tw", label: "Web thickness (Tw)", hint: "Must be < W", defaultMm: 7 },
    ],
  },
  {
    id: "t-bar",
    label: "T-Bar",
    formulaLabel: "Area = Wf×Tf + Hs×Ts",
    supportsLength: true,
    defaultLengthMm: 6000,
    fields: [
      { key: "wf", label: "Flange width (Wf)", hint: "Top flange width", defaultMm: 100 },
      { key: "tf", label: "Flange thickness (Tf)", hint: "Top flange thickness", defaultMm: 10 },
      { key: "hs", label: "Stem clear height (Hs)", hint: "Clear vertical stem height", defaultMm: 90 },
      { key: "ts", label: "Stem thickness (Ts)", hint: "Must be < Wf", defaultMm: 8 },
    ],
  },
  {
    id: "i-beam",
    label: "I-Beam (Fabricated)",
    formulaLabel: "Area = 2×Wf×Tf + Hw×Tw",
    supportsLength: true,
    defaultLengthMm: 6000,
    fields: [
      { key: "wf", label: "Flange width (Wf)", hint: "Top & bottom flange width", defaultMm: 150 },
      { key: "tf", label: "Flange thickness (Tf)", hint: "Single flange thickness", defaultMm: 12 },
      { key: "hw", label: "Clear web height (Hw)", hint: "Clear web height between flanges", defaultMm: 176 },
      { key: "tw", label: "Web thickness (Tw)", hint: "Must be < Wf", defaultMm: 8 },
    ],
  },
  {
    id: "circle-disc",
    label: "Circle / Disc",
    formulaLabel: "Vol = π × D² / 4 × T",
    supportsLength: false,
    defaultLengthMm: 0,
    fields: [
      { key: "d", label: "Diameter (D)", hint: "Disc outer diameter", defaultMm: 300 },
      { key: "t", label: "Thickness (T)", hint: "Plate / blank thickness", defaultMm: 12 },
    ],
  },
  {
    id: "ring-flange",
    label: "Ring / Flange Blank",
    formulaLabel: "Vol = π × (OD² − ID²) / 4 × T",
    supportsLength: false,
    defaultLengthMm: 0,
    fields: [
      { key: "od", label: "Outside diameter (OD)", hint: "Ring outer diameter", defaultMm: 300 },
      { key: "id", label: "Inside diameter (ID)", hint: "Must be < OD", defaultMm: 150 },
      { key: "t", label: "Thickness (T)", hint: "Ring / blank thickness", defaultMm: 25 },
    ],
  },
];

export const SHAPE_MAP = new Map(SHAPE_DEFS.map((s) => [s.id, s]));

export const shapeMetaById = (id) => SHAPE_MAP.get(id) ?? SHAPE_DEFS[0];

export function calculateMetalShape(params) {
  const { shape, dimsMm, lengthMm, targetWeightKg, densityGCm3, mode, pipeWallInput = "wt" } = params;
  const meta = shapeMetaById(shape);
  const errors = {};

  for (const field of meta.fields) {
    if (shape === "pipe" && field.key === "t" && pipeWallInput === "id") continue;
    const val = dimsMm[field.key];
    if (val === undefined || !Number.isFinite(val) || val <= 0) {
      errors[field.key] = `${field.label} must be greater than zero.`;
    }
  }
  if (shape === "pipe" && pipeWallInput === "id") {
    const idVal = dimsMm["id"];
    if (idVal === undefined || !Number.isFinite(idVal) || idVal <= 0) {
      errors["id"] = "Inside diameter (ID) must be greater than zero.";
    }
  }

  if (densityGCm3 <= 0 || !Number.isFinite(densityGCm3)) {
    errors["density"] = "Density must be greater than zero.";
  }

  if (meta.supportsLength) {
    if (mode === "weight" && (!Number.isFinite(lengthMm) || lengthMm <= 0)) {
      errors["length"] = "Length must be greater than zero.";
    }
    if (mode === "length" && (!Number.isFinite(targetWeightKg) || targetWeightKg <= 0)) {
      errors["targetWeight"] = "Target weight must be greater than zero.";
    }
  }

  const v = (k) => dimsMm[k] ?? 0;
  let areaMm2 = 0;
  let discreteVolumeMm3 = 0;
  let insideDimMm;

  switch (shape) {
    case "pipe": {
      const od = v("od");
      if (pipeWallInput === "id") {
        const id = v("id");
        if (od > 0 && id > 0 && id >= od) {
          errors["id"] = "Inside diameter must be smaller than outside diameter (ID < OD).";
        } else if (od > 0 && id > 0) {
          areaMm2 = (Math.PI * (od * od - id * id)) / 4;
          insideDimMm = { label: "Calculated wall thickness (WT)", valueMm: (od - id) / 2 };
        }
      } else {
        const t = v("t");
        if (od > 0 && t > 0 && t >= od / 2) {
          errors["t"] = "Wall thickness must be smaller than half the outside diameter (WT < OD / 2).";
        } else if (od > 0 && t > 0) {
          const id = od - 2 * t;
          areaMm2 = (Math.PI * (od * od - id * id)) / 4;
          insideDimMm = { label: "Inside diameter (ID)", valueMm: id };
        }
      }
      break;
    }
    case "round-bar":
    case "wire": {
      const d = v("d");
      if (d > 0) areaMm2 = (Math.PI * d * d) / 4;
      break;
    }
    case "sheet-plate":
    case "flat-bar": {
      areaMm2 = v("w") * v("t");
      break;
    }
    case "square-bar": {
      const w = v("w");
      areaMm2 = w * w;
      break;
    }
    case "hex-bar": {
      const w = v("w");
      areaMm2 = (Math.sqrt(3) / 2) * w * w;
      break;
    }
    case "rect-tube": {
      const w = v("w");
      const h = v("h");
      const t = v("t");
      if (t > 0 && (2 * t >= w || 2 * t >= h)) {
        errors["t"] = "Twice the wall thickness must be less than both outer width and height (2T < W, H).";
      } else {
        areaMm2 = w * h - (w - 2 * t) * (h - 2 * t);
        insideDimMm = { label: "Inside section", valueMm: Math.min(w - 2 * t, h - 2 * t) };
      }
      break;
    }
    case "square-tube": {
      const w = v("w");
      const t = v("t");
      if (w > 0 && t > 0 && 2 * t >= w) {
        errors["t"] = "Twice the wall thickness must be smaller than outer side width (2T < W).";
      } else {
        areaMm2 = w * w - (w - 2 * t) ** 2;
        insideDimMm = { label: "Inside width", valueMm: w - 2 * t };
      }
      break;
    }
    case "angle": {
      const a = v("a");
      const b = v("b");
      const t = v("t");
      if (t > 0 && (t >= a || t >= b)) {
        errors["t"] = "Thickness T must be smaller than both leg lengths A and B.";
      } else {
        areaMm2 = a * t + (b - t) * t;
      }
      break;
    }
    case "channel": {
      const h = v("h");
      const w = v("w");
      const tf = v("tf");
      const tw = v("tw");
      if (h > 0 && tf > 0 && tf * 2 >= h) {
        errors["tf"] = "Twice the flange thickness must be smaller than web height (2×Tf < H).";
      } else if (w > 0 && tw > 0 && tw >= w) {
        errors["tw"] = "Web thickness Tw must be smaller than flange width W.";
      } else {
        areaMm2 = 2 * w * tf + (h - 2 * tf) * tw;
      }
      break;
    }
    case "t-bar": {
      const wf = v("wf");
      const tf = v("tf");
      const hs = v("hs");
      const ts = v("ts");
      if (wf > 0 && ts > 0 && ts >= wf) {
        errors["ts"] = "Stem thickness Ts must be smaller than flange width Wf.";
      } else {
        areaMm2 = wf * tf + hs * ts;
      }
      break;
    }
    case "i-beam": {
      const wf = v("wf");
      const tf = v("tf");
      const hw = v("hw");
      const tw = v("tw");
      if (wf > 0 && tw > 0 && tw >= wf) {
        errors["tw"] = "Web thickness Tw must be smaller than flange width Wf.";
      } else {
        areaMm2 = 2 * wf * tf + hw * tw;
      }
      break;
    }
    case "circle-disc": {
      const d = v("d");
      const t = v("t");
      areaMm2 = (Math.PI * d * d) / 4;
      discreteVolumeMm3 = areaMm2 * t;
      break;
    }
    case "ring-flange": {
      const od = v("od");
      const id = v("id");
      const t = v("t");
      if (od > 0 && id > 0 && id >= od) {
        errors["id"] = "Inside diameter must be smaller than outside diameter (ID < OD).";
      } else {
        areaMm2 = (Math.PI * (od * od - id * id)) / 4;
        discreteVolumeMm3 = areaMm2 * t;
      }
      break;
    }
  }

  if (Object.keys(errors).length > 0) {
    return {
      valid: false,
      errors,
      areaMm2: 0,
      volumeCm3: 0,
      kgPerM: 0,
      lbPerFt: 0,
      totalKg: 0,
      totalLb: 0,
      calculatedLengthM: 0,
      calculatedLengthFt: 0,
    };
  }

  const kgPerM = (areaMm2 * densityGCm3) / 1000;
  const lbPerFt = kgPerM * 0.671968975;

  if (!meta.supportsLength) {
    const volumeCm3 = discreteVolumeMm3 / 1000;
    const totalKg = (volumeCm3 * densityGCm3) / 1000;
    return {
      valid: true,
      errors: {},
      areaMm2,
      volumeCm3,
      kgPerM: 0,
      lbPerFt: 0,
      totalKg,
      totalLb: totalKg * 2.20462262,
      calculatedLengthM: 0,
      calculatedLengthFt: 0,
      insideDimMm,
    };
  }

  if (mode === "length") {
    const calculatedLengthM = targetWeightKg / kgPerM;
    const calculatedLengthFt = calculatedLengthM * 3.2808399;
    const volumeCm3 = (areaMm2 * calculatedLengthM * 1000) / 1000;
    return {
      valid: true,
      errors: {},
      areaMm2,
      volumeCm3,
      kgPerM,
      lbPerFt,
      totalKg: targetWeightKg,
      totalLb: targetWeightKg * 2.20462262,
      calculatedLengthM,
      calculatedLengthFt,
      insideDimMm,
    };
  }

  const lengthM = lengthMm / 1000;
  const volumeCm3 = (areaMm2 * lengthMm) / 1000;
  const totalKg = kgPerM * lengthM;
  return {
    valid: true,
    errors: {},
    areaMm2,
    volumeCm3,
    kgPerM,
    lbPerFt,
    totalKg,
    totalLb: totalKg * 2.20462262,
    calculatedLengthM: lengthM,
    calculatedLengthFt: lengthM * 3.2808399,
    insideDimMm,
  };
}
