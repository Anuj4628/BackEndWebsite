/**
 * Verified dimensional ranges, specifications, and page-14 schedule quick reference
 * extracted verbatim from:
 * Trishul Metals & Alloys Technical Product Catalogue 2026 (16 pages).
 *
 * Catalogue ranges indicate manufacturing/supply capability by specification and
 * do not imply every size is carried in ready stock.
 */

export type MaterialDimensionCategory = "stainless-steel" | "nickel-alloys" | "carbon-steel";

export type ProductFormCategory =
  | "pipes"
  | "tubes"
  | "fittings"
  | "flanges"
  | "round-bars"
  | "hex-bars"
  | "square-bars"
  | "flat-bars"
  | "sheets-plates"
  | "angles";

export const MATERIAL_CATEGORIES: {
  id: MaterialDimensionCategory;
  label: string;
  shortLabel: string;
  cataloguePages: string;
  summary: string;
}[] = [
  {
    id: "stainless-steel",
    label: "Stainless Steel Dimensions",
    shortLabel: "Stainless Steel",
    cataloguePages: "Pages 3–6",
    summary:
      "Austenitic, stabilized, high-alloy, and duplex tubular grades alongside forged/buttweld fittings, flanges, plates, bars, and angles.",
  },
  {
    id: "nickel-alloys",
    label: "Nickel Alloy Dimensions",
    shortLabel: "Nickel Alloys",
    cataloguePages: "Pages 7–10",
    summary:
      "Inconel, Incoloy, Monel, Hastelloy, Nickel 200/201, and Alloy 20 seamless piping, tubes, fittings, flanges, sheets/plates, and bars.",
  },
  {
    id: "carbon-steel",
    label: "Carbon Steel Dimensions",
    shortLabel: "Carbon Steel",
    cataloguePages: "Pages 11–13",
    summary:
      "High-temperature, low-temperature, and API 5L line pipe, boiler tubes, forged/buttweld fittings, flanges, plates, bars, and structural angles.",
  },
];

export const PRODUCT_FORM_LABELS: Record<ProductFormCategory, string> = {
  pipes: "Pipes",
  tubes: "Tubes",
  fittings: "Fittings",
  flanges: "Flanges",
  "round-bars": "Round Bars",
  "hex-bars": "Hex Bars",
  "square-bars": "Square Bars",
  "flat-bars": "Flat Bars",
  "sheets-plates": "Sheets & Plates",
  angles: "Angles",
};

export interface PipeDimensionRow {
  id: string;
  materialCategory: MaterialDimensionCategory;
  productType: string;
  grades: string;
  uns?: string;
  manufacture: string;
  npsRange: string;
  odRange: string;
  wallRange: string;
  schedule: string;
  standard: string;
  service: string;
}

export interface TubeDimensionRow {
  id: string;
  materialCategory: MaterialDimensionCategory;
  productType: string;
  grades: string;
  uns?: string;
  manufacture: string;
  odRange: string;
  wallRange: string;
  specification: string;
  service: string;
}

export interface FittingDimensionRow {
  id: string;
  materialCategory: MaterialDimensionCategory;
  fittingType: string;
  grades: string;
  nominalSize: string;
  scheduleOrClass: string;
  materialSpec: string;
  dimensionalStandard: string;
}

export interface FlangeDimensionRow {
  id: string;
  materialCategory: MaterialDimensionCategory;
  flangeType: string;
  grades: string;
  nominalPipeSize: string;
  pressureClass: string;
  facingType: string;
  standard: string;
}

export interface SheetPlateDimensionRow {
  id: string;
  materialCategory: MaterialDimensionCategory;
  productType: string;
  grade: string;
  uns?: string;
  thickness: string;
  width: string;
  length: string;
  finishOrNotes: string;
  standard: string;
}

export interface BarAngleDimensionRow {
  id: string;
  materialCategory: MaterialDimensionCategory;
  productForm: Extract<
    ProductFormCategory,
    "round-bars" | "hex-bars" | "square-bars" | "flat-bars" | "angles"
  >;
  productType: string;
  grade: string;
  uns?: string;
  dimensionMetric: string;
  thicknessOrLeg: string;
  availableRange: string;
  standard: string;
  finishOrNotes: string;
}

export interface PipeScheduleQuickRow {
  nps: string;
  odMm: string;
  sch10sWt: string;
  sch40Wt: string;
  sch80Wt: string;
}

/* -------------------------------------------------------------------------- */
/* PIPES (Pages 3, 4, 8, 12)                                                  */
/* -------------------------------------------------------------------------- */
export const PIPE_DIMENSIONS: PipeDimensionRow[] = [
  // Stainless Steel
  {
    id: "ss-pipe-a312",
    materialCategory: "stainless-steel",
    productType: "Seamless & Welded Process Pipe",
    grades: "TP304/L, TP316/L, TP321, TP347, TP310S, TP904L",
    uns: "S30400/S30403, S31600/S31603, S32100, S34700, S31008, N08904",
    manufacture: "Seamless / welded",
    npsRange: "1/8 in to 48 in NB (seamless); welded up to 72 in",
    odRange: "ASME B36.19M nominal OD by NPS",
    wallRange: "By schedule",
    schedule: "SCH 5S to 160",
    standard: "ASTM A312 / ASME B36.19M",
    service: "Process and pressure piping (PE, BE, or threaded)",
  },

  // Nickel Alloys (Page 8 Grade Matrix + Master Envelope)
  {
    id: "ni-pipe-600-601",
    materialCategory: "nickel-alloys",
    productType: "Inconel 600 / 601 Pipe",
    grades: "Inconel 600 / 601",
    uns: "N06600 / N06601",
    manufacture: "Seamless",
    npsRange: "Master range: 1/8 in to 24 in NB",
    odRange: "NPS / schedule or OD × WT",
    wallRange: "SCH 5 to SCH 160 or custom wall",
    schedule: "SCH 5 to SCH 160 / custom",
    standard: "ASTM B167 with B829",
    service: "Furnace, thermal and chemical service",
  },
  {
    id: "ni-pipe-625",
    materialCategory: "nickel-alloys",
    productType: "Inconel 625 Pipe",
    grades: "Inconel 625",
    uns: "N06625",
    manufacture: "Cold-worked seamless",
    npsRange: "Master range: 1/8 in to 24 in NB",
    odRange: "NPS / schedule or OD × WT",
    wallRange: "SCH 5 to SCH 160 or custom wall",
    schedule: "SCH 5 to SCH 160 / custom",
    standard: "ASTM B444 with B829",
    service: "Subsea, seawater, chemical and chloride service",
  },
  {
    id: "ni-pipe-718",
    materialCategory: "nickel-alloys",
    productType: "Inconel 718 Pipe",
    grades: "Inconel 718",
    uns: "N07718",
    manufacture: "Subject to mill route & condition",
    npsRange: "Available on enquiry (project / mill route)",
    odRange: "As per project specification",
    wallRange: "As per project specification",
    schedule: "Subject to mill route",
    standard: "Project / product specification to enquiry",
    service: "High-strength elevated-temperature components",
  },
  {
    id: "ni-pipe-800",
    materialCategory: "nickel-alloys",
    productType: "Incoloy 800 / 800H / 800HT Pipe",
    grades: "Incoloy 800 / 800H / 800HT",
    uns: "N08800 / N08810 / N08811",
    manufacture: "Seamless (condition by grade)",
    npsRange: "Master range: 1/8 in to 24 in NB",
    odRange: "NPS / schedule or OD × WT",
    wallRange: "SCH 5 to SCH 160 or custom wall",
    schedule: "SCH 5 to SCH 160 / custom",
    standard: "ASTM B407 with B829",
    service: "Heat exchangers, furnace and petrochemical",
  },
  {
    id: "ni-pipe-825",
    materialCategory: "nickel-alloys",
    productType: "Incoloy 825 Pipe",
    grades: "Incoloy 825",
    uns: "N08825",
    manufacture: "Hot-finished or cold-worked seamless",
    npsRange: "Master range: 1/8 in to 24 in NB",
    odRange: "NPS / schedule or OD × WT",
    wallRange: "SCH 5 to SCH 160 or custom wall",
    schedule: "SCH 5 to SCH 160 / custom",
    standard: "ASTM B423 with B829",
    service: "Chemical, sulfuric acid and seawater",
  },
  {
    id: "ni-pipe-c276-c22",
    materialCategory: "nickel-alloys",
    productType: "Hastelloy C276 / C22 Pipe",
    grades: "Hastelloy C276 / C22",
    uns: "N10276 / N06022",
    manufacture: "Solution-annealed seamless",
    npsRange: "Master range: 1/8 in to 24 in NB",
    odRange: "NPS / schedule or OD × WT",
    wallRange: "SCH 5 to SCH 160 or custom wall",
    schedule: "SCH 5 to SCH 160 / custom",
    standard: "ASTM B622 with B829",
    service: "Aggressive chemical and chloride environments",
  },
  {
    id: "ni-pipe-400",
    materialCategory: "nickel-alloys",
    productType: "Monel 400 Pipe",
    grades: "Monel 400",
    uns: "N04400",
    manufacture: "Cold-worked seamless",
    npsRange: "Master range: 1/8 in to 24 in NB",
    odRange: "NPS / schedule or OD × WT",
    wallRange: "SCH 5 to SCH 160 or custom wall",
    schedule: "SCH 5 to SCH 160 / custom",
    standard: "ASTM B165 with B829",
    service: "Marine, seawater and chemical",
  },
  {
    id: "ni-pipe-200-201",
    materialCategory: "nickel-alloys",
    productType: "Nickel 200 / 201 Pipe",
    grades: "Nickel 200 / 201",
    uns: "N02200 / N02201",
    manufacture: "Seamless (condition to spec)",
    npsRange: "Master range: 1/8 in to 24 in NB",
    odRange: "NPS / schedule or OD × WT",
    wallRange: "SCH 5 to SCH 160 or custom wall",
    schedule: "SCH 5 to SCH 160 / custom",
    standard: "ASTM B161 with B829",
    service: "Caustic, electrical and thermal service",
  },

  // Carbon Steel (Page 12)
  {
    id: "cs-pipe-a106",
    materialCategory: "carbon-steel",
    productType: "ASTM A106 Pressure Pipe",
    grades: "Grade A / B / C",
    manufacture: "Seamless",
    npsRange: "1/8 in to 48 in NB (SRL 4–7 m / DRL 7–13 m)",
    odRange: "Nominal OD per ASME B36.10M",
    wallRange: "By schedule / WT",
    schedule: "SCH 10-160, STD, XS, XXS",
    standard: "ASTM A106",
    service: "High-temperature pressure piping",
  },
  {
    id: "cs-pipe-a53",
    materialCategory: "carbon-steel",
    productType: "ASTM A53 Pipe",
    grades: "Grade A / B",
    manufacture: "Seamless / ERW / SAW",
    npsRange: "1/8 in to 48 in NB",
    odRange: "Nominal OD per ASME B36.10M",
    wallRange: "By schedule",
    schedule: "SCH 10-160",
    standard: "ASTM A53",
    service: "General / structural / pressure",
  },
  {
    id: "cs-pipe-api5l",
    materialCategory: "carbon-steel",
    productType: "API 5L Line Pipe",
    grades: "Grade B, X42-X80",
    manufacture: "Seamless / ERW / LSAW / SSAW",
    npsRange: "1/2 in to 120 in NB",
    odRange: "Nominal OD per API 5L / ASME B36.10M",
    wallRange: "3-100 mm WT by route",
    schedule: "Schedule or WT by route",
    standard: "API 5L",
    service: "Oil & gas line pipe",
  },
  {
    id: "cs-pipe-a333",
    materialCategory: "carbon-steel",
    productType: "ASTM A333 Low-Temp Pipe",
    grades: "Grade 1 / 6 and project grades",
    manufacture: "Seamless / welded",
    npsRange: "1/8 in to 36 in NB",
    odRange: "Nominal OD per ASME B36.10M",
    wallRange: "By schedule",
    schedule: "SCH 10-160",
    standard: "ASTM A333",
    service: "Low-temperature service",
  },
  {
    id: "cs-pipe-a671",
    materialCategory: "carbon-steel",
    productType: "ASTM A671 / A672 EFW Pipe",
    grades: "CC60-CC70 / A45-C70",
    manufacture: "EFW (Electric-Fusion-Welded)",
    npsRange: "16 in to 48 in NB",
    odRange: "Large-bore OD per specification",
    wallRange: "6-50 mm WT",
    schedule: "6-50 mm WT by order",
    standard: "ASTM A671 / A672",
    service: "Pressure pipe / moderate temperature",
  },
  {
    id: "cs-pipe-is3589",
    materialCategory: "carbon-steel",
    productType: "Large-Diameter Welded Pipe",
    grades: "FE330 / FE410; St grades; P grades",
    manufacture: "ERW / SAW / welded",
    npsRange: "Up to 3000 mm NB",
    odRange: "Up to 2200 mm OD by specification",
    wallRange: "By specification",
    schedule: "By specification",
    standard: "IS 3589 / DIN 2458 / EN 10217-1",
    service: "Large-diameter / water / structural",
  },
];

/* -------------------------------------------------------------------------- */
/* TUBES (Pages 4, 8, 12)                                                     */
/* -------------------------------------------------------------------------- */
export const TUBE_DIMENSIONS: TubeDimensionRow[] = [
  // Stainless Steel (Page 4)
  {
    id: "ss-tube-a269",
    materialCategory: "stainless-steel",
    productType: "Stainless Steel Tube (ASTM A269)",
    grades: "TP304/L, TP316/L",
    manufacture: "Seamless / welded",
    odRange: "1/4 in to 4 in OD",
    wallRange: "0.015 in to 0.500 in WT",
    specification: "ASTM A269",
    service: "General service / instrumentation",
  },
  {
    id: "ss-tube-a213",
    materialCategory: "stainless-steel",
    productType: "Stainless Boiler / Superheater Tube (ASTM A213)",
    grades: "TP304/L, TP316/L, TP321, TP347",
    manufacture: "Seamless",
    odRange: "1/2 in to 5 in OD",
    wallRange: "BWG 22 to BWG 8",
    specification: "ASTM A213",
    service: "Boiler, superheater and exchanger",
  },
  {
    id: "ss-tube-a249",
    materialCategory: "stainless-steel",
    productType: "Welded Boiler & Heat Exchanger Tube (ASTM A249)",
    grades: "TP304/L, TP316/L",
    manufacture: "Welded",
    odRange: "1/2 in to 12 in OD",
    wallRange: "0.020 in to 0.500 in WT",
    specification: "ASTM A249",
    service: "Welded boiler and heat exchanger",
  },
  {
    id: "ss-tube-a789",
    materialCategory: "stainless-steel",
    productType: "Duplex & Super Duplex Tube (ASTM A789)",
    grades: "S31803 / S32205 / S32750 / S32760",
    uns: "S31803 / S32205 / S32750 / S32760",
    manufacture: "Seamless / welded",
    odRange: "1/4 in to 8 in OD",
    wallRange: "0.020 in to 0.500 in WT",
    specification: "ASTM A789",
    service: "Chloride and seawater service",
  },
  {
    id: "ss-tube-a554",
    materialCategory: "stainless-steel",
    productType: "Mechanical Tube (ASTM A554)",
    grades: "MT304 / MT316",
    manufacture: "Welded",
    odRange: "1/2 in to 8 in OD",
    wallRange: "0.020 in to 0.250 in WT",
    specification: "ASTM A554",
    service: "Mechanical / ornamental",
  },

  // Nickel Alloys (Page 8 Grade Matrix — Heat-exchanger tube ordered by OD x WT)
  {
    id: "ni-tube-600-601",
    materialCategory: "nickel-alloys",
    productType: "Inconel 600 / 601 Seamless Tube",
    grades: "Inconel 600 / 601",
    uns: "N06600 / N06601",
    manufacture: "Seamless",
    odRange: "Ordered by actual OD × WT (master envelope 1/8 in to 24 in eq.)",
    wallRange: "SCH 5 to SCH 160 eq. or custom WT",
    specification: "ASTM B167 with B829",
    service: "Furnace, thermal and chemical heat-exchanger service",
  },
  {
    id: "ni-tube-625",
    materialCategory: "nickel-alloys",
    productType: "Inconel 625 Seamless Tube",
    grades: "Inconel 625",
    uns: "N06625",
    manufacture: "Cold-worked seamless",
    odRange: "Ordered by actual OD × WT",
    wallRange: "Custom WT / schedule per enquiry",
    specification: "ASTM B444 with B829",
    service: "Subsea, seawater, chemical and chloride heat exchangers",
  },
  {
    id: "ni-tube-718",
    materialCategory: "nickel-alloys",
    productType: "Inconel 718 Tube",
    grades: "Inconel 718",
    uns: "N07718",
    manufacture: "Subject to mill route & condition",
    odRange: "As per applicable specification / project requirement",
    wallRange: "As per applicable specification / project requirement",
    specification: "Project / product specification to enquiry",
    service: "High-strength elevated-temperature components",
  },
  {
    id: "ni-tube-800",
    materialCategory: "nickel-alloys",
    productType: "Incoloy 800 / 800H / 800HT Tube",
    grades: "Incoloy 800 / 800H / 800HT",
    uns: "N08800 / N08810 / N08811",
    manufacture: "Seamless (condition by grade)",
    odRange: "Ordered by actual OD × WT",
    wallRange: "Custom WT / schedule per enquiry",
    specification: "ASTM B407 with B829",
    service: "Heat exchangers, furnace and petrochemical",
  },
  {
    id: "ni-tube-825",
    materialCategory: "nickel-alloys",
    productType: "Incoloy 825 Seamless Tube",
    grades: "Incoloy 825",
    uns: "N08825",
    manufacture: "Hot-finished or cold-worked seamless",
    odRange: "Ordered by actual OD × WT",
    wallRange: "Custom WT / schedule per enquiry",
    specification: "ASTM B423 with B829",
    service: "Chemical, sulfuric acid and seawater",
  },
  {
    id: "ni-tube-c276-c22",
    materialCategory: "nickel-alloys",
    productType: "Hastelloy C276 / C22 Seamless Tube",
    grades: "Hastelloy C276 / C22",
    uns: "N10276 / N06022",
    manufacture: "Solution-annealed seamless",
    odRange: "Ordered by actual OD × WT",
    wallRange: "Custom WT / schedule per enquiry",
    specification: "ASTM B622 with B829",
    service: "Aggressive chemical and chloride heat exchangers",
  },
  {
    id: "ni-tube-400",
    materialCategory: "nickel-alloys",
    productType: "Monel 400 Seamless Tube",
    grades: "Monel 400",
    uns: "N04400",
    manufacture: "Cold-worked seamless",
    odRange: "Ordered by actual OD × WT",
    wallRange: "Custom WT / schedule per enquiry",
    specification: "ASTM B165 with B829",
    service: "Marine, seawater and chemical heat exchangers",
  },
  {
    id: "ni-tube-200-201",
    materialCategory: "nickel-alloys",
    productType: "Nickel 200 / 201 Seamless Tube",
    grades: "Nickel 200 / 201",
    uns: "N02200 / N02201",
    manufacture: "Seamless (condition to spec)",
    odRange: "Ordered by actual OD × WT",
    wallRange: "Custom WT / schedule per enquiry",
    specification: "ASTM B161 with B829",
    service: "Caustic, electrical and thermal service",
  },

  // Carbon Steel (Page 12)
  {
    id: "cs-tube-boiler",
    materialCategory: "carbon-steel",
    productType: "Carbon Steel Exchanger & Boiler Tube",
    grades: "Exchanger / boiler grades",
    manufacture: "Seamless tube",
    odRange: "1/4 in to 7 in OD",
    wallRange: "BWG 22 to BWG 8",
    specification: "ASTM A179 / A192 / A210",
    service: "Heat exchanger, boiler and superheater",
  },
];

/* -------------------------------------------------------------------------- */
/* FITTINGS (Pages 5, 9, 13)                                                  */
/* -------------------------------------------------------------------------- */
export const FITTING_DIMENSIONS: FittingDimensionRow[] = [
  // Stainless Steel
  {
    id: "ss-fit-bw",
    materialCategory: "stainless-steel",
    fittingType: "Buttweld fittings (90 deg LR/SR, 45 deg elbow, equal/reducing tee, concentric/eccentric reducer, cap)",
    grades: "WP304/L/H, WP316/L/H, WP321/H, WP347/H, WP310S, WP904L",
    nominalSize: "1/2 in to 48 in",
    scheduleOrClass: "SCH 5S to 160",
    materialSpec: "ASTM A403",
    dimensionalStandard: "ASME B16.9 / B16.28; MSS SP-43",
  },
  {
    id: "ss-fit-sw",
    materialCategory: "stainless-steel",
    fittingType: "Forged socket-weld fittings",
    grades: "F304/L/H, F316/L/H, F321, F347, F310, F904L",
    nominalSize: "Standard bore/NPS sizes per ASME B16.11",
    scheduleOrClass: "Class 3000, 6000 and 9000",
    materialSpec: "ASTM A182",
    dimensionalStandard: "ASME B16.11",
  },
  {
    id: "ss-fit-thrd",
    materialCategory: "stainless-steel",
    fittingType: "Forged threaded fittings",
    grades: "F304/L, F316/L and project grades",
    nominalSize: "Standard NPT sizes per ASME B16.11",
    scheduleOrClass: "Class 2000, 3000 and 6000; NPT",
    materialSpec: "ASTM A182",
    dimensionalStandard: "ASME B16.11 / B1.20.1",
  },

  // Nickel Alloys
  {
    id: "ni-fit-bw",
    materialCategory: "nickel-alloys",
    fittingType: "Buttweld fittings (elbows, tees, reducers, caps, stub ends)",
    grades: "Inconel, Incoloy, Monel, Hastelloy, Alloy 20 and project alloys",
    nominalSize: "1/2 in to 48 in (schedule to pipe)",
    scheduleOrClass: "Schedule to pipe",
    materialSpec: "ASTM B366",
    dimensionalStandard: "ASME B16.9 / MSS SP-43",
  },
  {
    id: "ni-fit-forged",
    materialCategory: "nickel-alloys",
    fittingType: "Forged SW / threaded fittings",
    grades: "N06625, N08825, N10276, N06022, N08020 and listed grades",
    nominalSize: "Standard bore/NPS sizes per ASME B16.11",
    scheduleOrClass: "SW Class 3000 / 6000 / 9000; Threaded Class 2000 / 3000 / 6000",
    materialSpec: "ASTM B564 / B462 as applicable",
    dimensionalStandard: "ASME B16.11 / B1.20.1",
  },

  // Carbon Steel
  {
    id: "cs-fit-bw",
    materialCategory: "carbon-steel",
    fittingType: "Buttweld fittings",
    grades: "WPB / WPC; WPL6 and low-temp grades",
    nominalSize: "1/2 in to 48 in",
    scheduleOrClass: "SCH 10-160, STD, XS, XXS",
    materialSpec: "ASTM A234 / A420",
    dimensionalStandard: "ASME B16.9 / B16.28; MSS SP-75",
  },
  {
    id: "cs-fit-forged",
    materialCategory: "carbon-steel",
    fittingType: "Forged fittings (Socket-Weld & Threaded)",
    grades: "A105 / LF2",
    nominalSize: "Standard bore/NPS sizes per ASME B16.11",
    scheduleOrClass: "Threaded Class 2000/3000/6000; SW Class 3000/6000/9000",
    materialSpec: "ASTM A105 / A350",
    dimensionalStandard: "ASME B16.11",
  },
];

/* -------------------------------------------------------------------------- */
/* FLANGES (Pages 5, 9, 13, 14)                                               */
/* -------------------------------------------------------------------------- */
export const FLANGE_DIMENSIONS: FlangeDimensionRow[] = [
  // Stainless Steel
  {
    id: "ss-flg-std",
    materialCategory: "stainless-steel",
    flangeType: "Pipe flanges (WNRF, SORF, Blind, SWRF, THRF, LJRF)",
    grades: "F304/L, F316/L, F321, F347, F310, F317L, F904L",
    nominalPipeSize: "NPS 1/2 in to 24 in",
    pressureClass: "Class 150 to 2500",
    facingType: "RF, FF, RTJ, T&G, M&F",
    standard: "ASTM A182 / ASME B16.5",
  },
  {
    id: "ss-flg-large",
    materialCategory: "stainless-steel",
    flangeType: "Large-diameter flanges (Weld Neck / Blind)",
    grades: "Grade to piping class",
    nominalPipeSize: "NPS 26 in to 60 in",
    pressureClass: "Class 150 to 900",
    facingType: "RF, FF, RTJ per Series A / B",
    standard: "ASTM A182 / ASME B16.47 Series A / B",
  },

  // Nickel Alloys
  {
    id: "ni-flg-std",
    materialCategory: "nickel-alloys",
    flangeType: "Pipe flanges (WNRF, SORF, Blind, SWRF, THRF, LJRF)",
    grades: "600, 601, 625, 718, 800/H/HT, 825, 400, C276, C22, Alloy 20",
    nominalPipeSize: "NPS 1/2 in to 24 in",
    pressureClass: "Class 150 / 300 / 600 / 900 / 1500 / 2500",
    facingType: "RF, FF, RTJ, T&G, M&F",
    standard: "ASTM B564 / B462 · ASME B16.5",
  },
  {
    id: "ni-flg-large",
    materialCategory: "nickel-alloys",
    flangeType: "Large / custom flanges",
    grades: "Alloy and product route to enquiry",
    nominalPipeSize: "NPS 26 in to 60 in / custom drawing",
    pressureClass: "Class 150 to 900 / custom",
    facingType: "Series A / B or custom dimensions",
    standard: "ASME B16.47 / drawing",
  },

  // Carbon Steel
  {
    id: "cs-flg-std",
    materialCategory: "carbon-steel",
    flangeType: "Pipe flanges (WNRF, SORF, Blind, SWRF, THRF)",
    grades: "A105 / LF2",
    nominalPipeSize: "NPS 1/2 in to 24 in",
    pressureClass: "Class 150-2500",
    facingType: "RF, FF, RTJ",
    standard: "ASTM A105 / A350 · ASME B16.5",
  },
  {
    id: "cs-flg-large",
    materialCategory: "carbon-steel",
    flangeType: "Large flanges",
    grades: "Grade to piping class",
    nominalPipeSize: "NPS 26 in to 60 in",
    pressureClass: "Class 150-900",
    facingType: "RF, FF, RTJ per Series A / B",
    standard: "ASME B16.47 Series A / B",
  },
];

/* -------------------------------------------------------------------------- */
/* SHEETS & PLATES (Pages 6, 10, 13)                                          */
/* -------------------------------------------------------------------------- */
export const SHEET_PLATE_DIMENSIONS: SheetPlateDimensionRow[] = [
  // Stainless Steel (Page 6)
  {
    id: "ss-plt-std",
    materialCategory: "stainless-steel",
    productType: "Plate / sheet",
    grade: "304/L/H, 316/L/H/Ti, 321/H, 347/H",
    thickness: "0.3 to 100 mm",
    width: "1000 to 2000 mm",
    length: "As per applicable specification / cut-to-size",
    finishOrNotes: "No.1, 2B, BA, No.4, HL, mirror",
    standard: "ASTM A240",
  },
  {
    id: "ss-plt-heat",
    materialCategory: "stainless-steel",
    productType: "Heat-resistant plate",
    grade: "309/S, 310/S",
    thickness: "0.3 to 50 mm",
    width: "to 2000 mm",
    length: "As per applicable specification / cut-to-size",
    finishOrNotes: "No.1, 2B, BA",
    standard: "ASTM A240",
  },
  {
    id: "ss-plt-highalloy",
    materialCategory: "stainless-steel",
    productType: "High-alloy plate",
    grade: "317L, 904L, 254 SMO",
    thickness: "0.3 to 50 mm",
    width: "to 2000 mm",
    length: "As per applicable specification / cut-to-size",
    finishOrNotes: "No.1, 2B, BA as applicable",
    standard: "ASTM A240",
  },

  // Nickel Alloys (Page 10 — individual alloy dimensions!)
  {
    id: "ni-plt-600",
    materialCategory: "nickel-alloys",
    productType: "Nickel Sheet / Plate",
    grade: "Inconel 600",
    uns: "N06600",
    thickness: "0.5-50 mm",
    width: "to 2000 mm",
    length: "Available on enquiry / cut-to-size",
    finishOrNotes: "HR / CR, solution annealed, pickled",
    standard: "ASTM B168",
  },
  {
    id: "ni-plt-625",
    materialCategory: "nickel-alloys",
    productType: "Nickel Sheet / Plate",
    grade: "Inconel 625",
    uns: "N06625",
    thickness: "0.5-50 mm",
    width: "to 2000 mm",
    length: "Available on enquiry / cut-to-size",
    finishOrNotes: "HR / CR, solution annealed, pickled",
    standard: "ASTM B443",
  },
  {
    id: "ni-plt-718",
    materialCategory: "nickel-alloys",
    productType: "Nickel Sheet / Plate",
    grade: "Inconel 718",
    uns: "N07718",
    thickness: "0.5-50 mm",
    width: "to 1500 mm",
    length: "Available on enquiry / cut-to-size",
    finishOrNotes: "Grade-specific max width 1500 mm",
    standard: "ASTM B670",
  },
  {
    id: "ni-plt-825",
    materialCategory: "nickel-alloys",
    productType: "Nickel Sheet / Plate",
    grade: "Incoloy 825",
    uns: "N08825",
    thickness: "0.5-50 mm",
    width: "to 2000 mm",
    length: "Available on enquiry / cut-to-size",
    finishOrNotes: "HR / CR, solution annealed, pickled",
    standard: "ASTM B424",
  },
  {
    id: "ni-plt-400",
    materialCategory: "nickel-alloys",
    productType: "Nickel Sheet / Plate",
    grade: "Monel 400",
    uns: "N04400",
    thickness: "0.5-50 mm",
    width: "to 2000 mm",
    length: "Available on enquiry / cut-to-size",
    finishOrNotes: "HR / CR, pickled",
    standard: "ASTM B127",
  },
  {
    id: "ni-plt-c276-c22",
    materialCategory: "nickel-alloys",
    productType: "Nickel Sheet / Plate",
    grade: "Hastelloy C276 / C22",
    uns: "N10276 / N06022",
    thickness: "0.5-50 mm",
    width: "to 2000 mm",
    length: "Available on enquiry / cut-to-size",
    finishOrNotes: "Solution annealed, pickled",
    standard: "ASTM B575",
  },
  {
    id: "ni-plt-200-201",
    materialCategory: "nickel-alloys",
    productType: "Nickel Sheet / Plate",
    grade: "Nickel 200 / 201",
    uns: "N02200 / N02201",
    thickness: "As per applicable specification / project requirement",
    width: "Available on enquiry",
    length: "Available on enquiry",
    finishOrNotes: "Dimensions and condition to enquiry / applicable specification",
    standard: "ASTM B162",
  },
  {
    id: "ni-plt-alloy20",
    materialCategory: "nickel-alloys",
    productType: "Nickel Sheet / Plate",
    grade: "Alloy 20",
    uns: "N08020",
    thickness: "0.5-50 mm",
    width: "to 2000 mm",
    length: "Available on enquiry / cut-to-size",
    finishOrNotes: "HR / CR, annealed and pickled",
    standard: "ASTM B463",
  },

  // Carbon Steel (Page 13)
  {
    id: "cs-plt-main",
    materialCategory: "carbon-steel",
    productType: "Plate / sheet",
    grade: "A36, A516 Gr 55-70, A572 Gr 42-65, IS 2062, EN 10025",
    thickness: "3-150 mm",
    width: "1250-3000 mm",
    length: "to 12000 mm",
    finishOrNotes: "Structural / pressure; cutting, rolling, drilling, beveling",
    standard: "ASTM A36 / A516 / A572 / IS 2062 / EN 10025",
  },
];

/* -------------------------------------------------------------------------- */
/* BARS & ANGLES (Pages 6, 10, 13)                                            */
/* -------------------------------------------------------------------------- */
export const BAR_ANGLE_DIMENSIONS: BarAngleDimensionRow[] = [
  // Stainless Steel (Page 6)
  {
    id: "ss-bar-round",
    materialCategory: "stainless-steel",
    productForm: "round-bars",
    productType: "Round bar",
    grade: "304/L, 316/L, 321, 347, 310, 317L, 904L",
    dimensionMetric: "Outside Diameter (OD)",
    thicknessOrLeg: "Circular solid bar",
    availableRange: "3 to 300 mm OD",
    standard: "ASTM A276 / A479",
    finishOrNotes: "Bright, black, peeled, ground",
  },
  {
    id: "ss-bar-hex",
    materialCategory: "stainless-steel",
    productForm: "hex-bars",
    productType: "Hex bar",
    grade: "304, 316, 316L",
    dimensionMetric: "Across Flats (A/F)",
    thicknessOrLeg: "Regular hexagon",
    availableRange: "6 to 75 mm A/F",
    standard: "ASTM A276",
    finishOrNotes: "Cold drawn / solution annealed",
  },
  {
    id: "ss-bar-square",
    materialCategory: "stainless-steel",
    productForm: "square-bars",
    productType: "Square bar",
    grade: "304, 316, 316L",
    dimensionMetric: "Side Width",
    thicknessOrLeg: "Square section",
    availableRange: "6 to 100 mm",
    standard: "ASTM A276",
    finishOrNotes: "Cold drawn / solution annealed",
  },
  {
    id: "ss-bar-flat",
    materialCategory: "stainless-steel",
    productForm: "flat-bars",
    productType: "Flat bar",
    grade: "304, 316, 316L",
    dimensionMetric: "Width × Thickness",
    thicknessOrLeg: "3 to 50 mm thickness",
    availableRange: "10 × 3 mm to 300 × 50 mm",
    standard: "ASTM A276",
    finishOrNotes: "HRAP / pickled / polished",
  },
  {
    id: "ss-angle",
    materialCategory: "stainless-steel",
    productForm: "angles",
    productType: "Angle (L-section)",
    grade: "304, 316, 316L",
    dimensionMetric: "Leg A × Leg B × Thickness",
    thicknessOrLeg: "Up to 10 mm thickness",
    availableRange: "To 100 × 100 × 10 mm",
    standard: "ASTM A276",
    finishOrNotes: "HRAP / pickled / polished",
  },

  // Nickel Alloy Bars (Page 10 — grade-specific OD ranges!)
  {
    id: "ni-bar-600",
    materialCategory: "nickel-alloys",
    productForm: "round-bars",
    productType: "Round Bar / Rod",
    grade: "Inconel 600",
    uns: "N06600",
    dimensionMetric: "Outside Diameter (OD)",
    thicknessOrLeg: "Solid bar / rod",
    availableRange: "6-300 mm OD",
    standard: "ASTM B166",
    finishOrNotes: "Annealed, pickled, bright, peeled, ground",
  },
  {
    id: "ni-bar-625",
    materialCategory: "nickel-alloys",
    productForm: "round-bars",
    productType: "Round Bar / Rod",
    grade: "Inconel 625",
    uns: "N06625",
    dimensionMetric: "Outside Diameter (OD)",
    thicknessOrLeg: "Solid bar / rod",
    availableRange: "6-300 mm OD",
    standard: "ASTM B446",
    finishOrNotes: "Annealed, pickled, bright, peeled, ground",
  },
  {
    id: "ni-bar-718",
    materialCategory: "nickel-alloys",
    productForm: "round-bars",
    productType: "Round Bar / Rod",
    grade: "Inconel 718",
    uns: "N07718",
    dimensionMetric: "Outside Diameter (OD)",
    thicknessOrLeg: "Solid bar / rod",
    availableRange: "6-300 mm OD",
    standard: "ASTM B637",
    finishOrNotes: "Condition to project specification",
  },
  {
    id: "ni-bar-825",
    materialCategory: "nickel-alloys",
    productForm: "round-bars",
    productType: "Round Bar / Rod",
    grade: "Incoloy 825",
    uns: "N08825",
    dimensionMetric: "Outside Diameter (OD)",
    thicknessOrLeg: "Solid bar / rod",
    availableRange: "6-200 mm OD",
    standard: "ASTM B425",
    finishOrNotes: "Max 200 mm OD per catalogue",
  },
  {
    id: "ni-bar-400",
    materialCategory: "nickel-alloys",
    productForm: "round-bars",
    productType: "Round Bar / Rod",
    grade: "Monel 400",
    uns: "N04400",
    dimensionMetric: "Outside Diameter (OD)",
    thicknessOrLeg: "Solid bar / rod",
    availableRange: "6-300 mm OD",
    standard: "ASTM B164",
    finishOrNotes: "Cold drawn / hot finished",
  },
  {
    id: "ni-bar-c276-c22",
    materialCategory: "nickel-alloys",
    productForm: "round-bars",
    productType: "Round Bar / Rod",
    grade: "Hastelloy C276 / C22",
    uns: "N10276 / N06022",
    dimensionMetric: "Outside Diameter (OD)",
    thicknessOrLeg: "Solid bar / rod",
    availableRange: "6-200 mm OD",
    standard: "ASTM B574",
    finishOrNotes: "Solution annealed",
  },
  {
    id: "ni-bar-200-201",
    materialCategory: "nickel-alloys",
    productForm: "round-bars",
    productType: "Round Bar / Rod",
    grade: "Nickel 200 / 201",
    uns: "N02200 / N02201",
    dimensionMetric: "Diameter / Condition",
    thicknessOrLeg: "Per ASTM B160",
    availableRange: "Dimensions and condition to enquiry / applicable specification",
    standard: "ASTM B160",
    finishOrNotes: "Supplied to project enquiry",
  },
  {
    id: "ni-bar-alloy20",
    materialCategory: "nickel-alloys",
    productForm: "round-bars",
    productType: "Round Bar / Rod",
    grade: "Alloy 20",
    uns: "N08020",
    dimensionMetric: "Outside Diameter (OD)",
    thicknessOrLeg: "Solid bar / rod",
    availableRange: "6-200 mm OD",
    standard: "ASTM B473",
    finishOrNotes: "Max 200 mm OD per catalogue",
  },
  {
    id: "ni-bar-hex",
    materialCategory: "nickel-alloys",
    productForm: "hex-bars",
    productType: "Nickel Hex Bar",
    grade: "Nickel / Inconel / Monel / Hastelloy grades",
    dimensionMetric: "Across Flats (A/F)",
    thicknessOrLeg: "Per applicable ASTM bar spec",
    availableRange: "Available on enquiry",
    standard: "B160 / B164 / B166 / B425 / B446 / B473 / B574",
    finishOrNotes: "Hex bar forms noted on p. 10; exact A/F on enquiry",
  },
  {
    id: "ni-bar-square",
    materialCategory: "nickel-alloys",
    productForm: "square-bars",
    productType: "Nickel Square Bar",
    grade: "Nickel / Inconel / Monel / Hastelloy grades",
    dimensionMetric: "Side Width",
    thicknessOrLeg: "Per applicable ASTM bar spec",
    availableRange: "Available on enquiry",
    standard: "B160 / B164 / B166 / B425 / B446 / B473 / B574",
    finishOrNotes: "Square bar forms noted on p. 10; exact sizes on enquiry",
  },

  // Carbon Steel (Page 13)
  {
    id: "cs-bar-round",
    materialCategory: "carbon-steel",
    productForm: "round-bars",
    productType: "Round bar",
    grade: "A105, A350 LF2/LF3, A36, IS 2062, EN 10025",
    dimensionMetric: "Outside Diameter (OD)",
    thicknessOrLeg: "Circular solid bar",
    availableRange: "6-300 mm",
    standard: "ASTM A105 / A350 / A36 / IS 2062 / EN 10025",
    finishOrNotes: "Forgings, machining and general fabrication",
  },
  {
    id: "cs-bar-hex",
    materialCategory: "carbon-steel",
    productForm: "hex-bars",
    productType: "Hex bar",
    grade: "A105, A350 LF2/LF3, A36, IS 2062, EN 10025",
    dimensionMetric: "Across Flats (A/F)",
    thicknessOrLeg: "Regular hexagon",
    availableRange: "10-100 mm A/F",
    standard: "ASTM A105 / A350 / A36 / IS 2062 / EN 10025",
    finishOrNotes: "Forgings, machining and general fabrication",
  },
  {
    id: "cs-bar-flat",
    materialCategory: "carbon-steel",
    productForm: "flat-bars",
    productType: "Flat bar",
    grade: "A105, A350 LF2/LF3, A36, IS 2062, EN 10025",
    dimensionMetric: "Width × Thickness",
    thicknessOrLeg: "Up to 50 mm thickness",
    availableRange: "To 300 × 50 mm",
    standard: "ASTM A105 / A350 / A36 / IS 2062 / EN 10025",
    finishOrNotes: "Forgings, machining and general fabrication",
  },
  {
    id: "cs-angles",
    materialCategory: "carbon-steel",
    productForm: "angles",
    productType: "Structural Angles (with channels / beams by section)",
    grade: "A36, IS 2062, EN 10025",
    dimensionMetric: "Leg A × Leg B × Thickness",
    thicknessOrLeg: "Up to 25 mm thickness",
    availableRange: "Angles to 200 × 200 × 25 mm; channels / beams by section",
    standard: "ASTM A36 / IS 2062 / EN 10025",
    finishOrNotes: "Structural and equipment support",
  },
];

/* -------------------------------------------------------------------------- */
/* PIPE SCHEDULE QUICK REFERENCE — EXACT PAGE 14 OF CATALOGUE PDF             */
/* Selected NPS & schedules published in the 2026 catalogue only.              */
/* -------------------------------------------------------------------------- */
export const PIPE_SCHEDULE_QUICK_REF: PipeScheduleQuickRow[] = [
  { nps: "1/2 in", odMm: "21.3", sch10sWt: "2.11 mm", sch40Wt: "2.77 mm", sch80Wt: "3.73 mm" },
  { nps: "1 in", odMm: "33.4", sch10sWt: "2.77 mm", sch40Wt: "3.38 mm", sch80Wt: "4.55 mm" },
  { nps: "2 in", odMm: "60.3", sch10sWt: "2.77 mm", sch40Wt: "3.91 mm", sch80Wt: "5.54 mm" },
  { nps: "4 in", odMm: "114.3", sch10sWt: "3.05 mm", sch40Wt: "6.02 mm", sch80Wt: "8.56 mm" },
  { nps: "6 in", odMm: "168.3", sch10sWt: "3.40 mm", sch40Wt: "7.11 mm", sch80Wt: "10.97 mm" },
  { nps: "8 in", odMm: "219.1", sch10sWt: "3.76 mm", sch40Wt: "8.18 mm", sch80Wt: "12.70 mm" },
  { nps: "12 in", odMm: "323.8", sch10sWt: "4.57 mm", sch40Wt: "9.53 mm", sch80Wt: "17.48 mm" },
];
