/**
 * Shared single-source engineering tables and formulas for NPS/Schedule lookup,
 * Barlow straight-pipe pressure, ASME B16.5 Flange Class selection, and
 * EU CBAM indicative planning reference factors.
 */

export const npsReferenceData = [
  { nps: '1/8"', dn: "DN 6", odMm: 10.3, odIn: 0.405, s10: 1.24, s40: 1.73, s80: 2.41 },
  { nps: '1/4"', dn: "DN 8", odMm: 13.7, odIn: 0.54, s10: 1.65, s40: 2.24, s80: 3.02 },
  { nps: '3/8"', dn: "DN 10", odMm: 17.1, odIn: 0.675, s10: 1.65, s40: 2.31, s80: 3.2 },
  { nps: '1/2"', dn: "DN 15", odMm: 21.3, odIn: 0.84, s10: 2.11, s40: 2.77, s80: 3.73, s160: 4.78, xxs: 7.47 },
  { nps: '3/4"', dn: "DN 20", odMm: 26.7, odIn: 1.05, s10: 2.11, s40: 2.87, s80: 3.91, s160: 5.56, xxs: 7.82 },
  { nps: '1"', dn: "DN 25", odMm: 33.4, odIn: 1.315, s10: 2.77, s40: 3.38, s80: 4.55, s160: 6.35, xxs: 9.09 },
  { nps: '1.1/4"', dn: "DN 32", odMm: 42.2, odIn: 1.66, s10: 2.77, s40: 3.56, s80: 4.85, s160: 6.35, xxs: 9.7 },
  { nps: '1.1/2"', dn: "DN 40", odMm: 48.3, odIn: 1.9, s10: 2.77, s40: 3.68, s80: 5.08, s160: 7.14, xxs: 10.15 },
  { nps: '2"', dn: "DN 50", odMm: 60.3, odIn: 2.375, s10: 2.77, s40: 3.91, s80: 5.54, s160: 8.74, xxs: 11.07 },
  { nps: '2.1/2"', dn: "DN 65", odMm: 73.0, odIn: 2.875, s10: 3.05, s40: 5.16, s80: 7.01, s160: 9.53, xxs: 14.02 },
  { nps: '3"', dn: "DN 80", odMm: 88.9, odIn: 3.5, s10: 3.05, s40: 5.49, s80: 7.62, s160: 11.13, xxs: 15.24 },
  { nps: '3.1/2"', dn: "DN 90", odMm: 101.6, odIn: 4.0, s10: 3.05, s40: 5.74, s80: 8.08 },
  { nps: '4"', dn: "DN 100", odMm: 114.3, odIn: 4.5, s10: 3.05, s40: 6.02, s80: 8.56, s160: 13.49, xxs: 17.12 },
  { nps: '5"', dn: "DN 125", odMm: 141.3, odIn: 5.563, s10: 3.4, s40: 6.55, s80: 9.53, s160: 15.88, xxs: 19.05 },
  { nps: '6"', dn: "DN 150", odMm: 168.3, odIn: 6.625, s10: 3.4, s40: 7.11, s80: 10.97, s160: 18.26, xxs: 21.95 },
  { nps: '8"', dn: "DN 200", odMm: 219.1, odIn: 8.625, s10: 3.76, s40: 8.18, s80: 12.7, s160: 23.01, xxs: 22.23 },
  { nps: '10"', dn: "DN 250", odMm: 273.0, odIn: 10.75, s10: 4.19, s40: 9.27, s80: 15.09, s160: 28.58, xxs: 25.4 },
  { nps: '12"', dn: "DN 300", odMm: 323.9, odIn: 12.75, s10: 4.57, s40: 10.31, s80: 17.48, s160: 33.32, xxs: 25.4 },
  { nps: '14"', dn: "DN 350", odMm: 355.6, odIn: 14.0, s10: 4.78, s40: 11.13, s80: 19.05, s160: 35.71 },
  { nps: '16"', dn: "DN 400", odMm: 406.4, odIn: 16.0, s10: 4.78, s40: 12.7, s80: 21.44, s160: 40.49 },
  { nps: '18"', dn: "DN 450", odMm: 457.0, odIn: 18.0, s10: 4.78, s40: 14.27, s80: 23.83, s160: 45.24 },
  { nps: '20"', dn: "DN 500", odMm: 508.0, odIn: 20.0, s10: 5.54, s40: 15.09, s80: 26.19, s160: 50.01 },
  { nps: '24"', dn: "DN 600", odMm: 610.0, odIn: 24.0, s10: 6.35, s40: 17.48, s80: 30.96, s160: 59.54 },
];

export function lookupNpsSchedule(npsQuery, scheduleQuery = "40") {
  const cleanNps = String(npsQuery || "")
    .trim()
    .toLowerCase()
    .replace(/\s*(inches|inch|in|nps|nb)\s*/gi, "")
    .replace(/["″]/g, "")
    .replace(/-/g, ".")
    .trim();

  const normRow = (nps) => nps.replace(/["″]/g, "").toLowerCase();
  const row =
    npsReferenceData.find((r) => normRow(r.nps) === cleanNps || r.dn.toLowerCase() === cleanNps) ||
    npsReferenceData.find((r) => r.dn.toLowerCase().replace("dn ", "") === cleanNps);
  if (!row) return null;

  const sched = String(scheduleQuery || "40")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "");

  let wallMm = null;
  let resolvedSchedule = "";
  if (sched.includes("10")) {
    wallMm = row.s10 ?? null;
    resolvedSchedule = "SCH 10S";
  } else if (sched.includes("160")) {
    wallMm = row.s160 ?? null;
    resolvedSchedule = "SCH 160";
  } else if (sched.includes("xxs")) {
    wallMm = row.xxs ?? null;
    resolvedSchedule = "XXS";
  } else if (sched.includes("80") || sched === "xs") {
    wallMm = row.s80 ?? null;
    resolvedSchedule = "SCH 80 / 80S / XS";
  } else {
    wallMm = row.s40 ?? null;
    resolvedSchedule = "SCH 40 / 40S / STD";
  }

  return {
    nps: row.nps,
    dn: row.dn,
    odMm: row.odMm,
    odIn: row.odIn,
    wallMm,
    schedule: resolvedSchedule,
  };
}

export const allowableStress = [
  { name: "A106 Gr B carbon steel", value: 138 },
  { name: "A312 TP304 / 304L stainless", value: 115 },
  { name: "A312 TP316 / 316L stainless", value: 115 },
  { name: "A790 duplex 2205", value: 179 },
  { name: "A790 super duplex 2507", value: 190 },
  { name: "B444 Inconel 625", value: 193 },
  { name: "B423 Incoloy 825", value: 152 },
  { name: "B622 Hastelloy C276", value: 189 },
  { name: "B165 Monel 400", value: 120 },
];

export function computeBarlowPressure({ odMm, wallMm, stressMpa, jointEfficiency = 1, corrosionAllowanceMm = 0 }) {
  const effectiveT = Number(wallMm) - Number(corrosionAllowanceMm || 0);
  const D = Number(odMm);
  const S = Number(stressMpa);
  const E = Number(jointEfficiency || 1);
  if (!Number.isFinite(D) || D <= 0 || !Number.isFinite(effectiveT) || effectiveT <= 0 || !Number.isFinite(S) || S <= 0) {
    return null;
  }
  const mpa = (2 * S * E * effectiveT) / D;
  return {
    mpa,
    bar: mpa * 10,
    psi: mpa * 145.038,
    effectiveWallMm: effectiveT,
  };
}

export const flangeClasses = [
  { cls: "150", bar: 19.6, psi: 285 },
  { cls: "300", bar: 51.1, psi: 740 },
  { cls: "400", bar: 68.1, psi: 990 },
  { cls: "600", bar: 102.1, psi: 1480 },
  { cls: "900", bar: 153.2, psi: 2220 },
  { cls: "1500", bar: 255.3, psi: 3705 },
  { cls: "2500", bar: 425.5, psi: 6170 },
];

export function selectFlangeClass(pressureBar) {
  const p = Number(pressureBar);
  if (!Number.isFinite(p) || p < 0) return null;
  const match = flangeClasses.find((c) => c.bar >= p);
  return {
    pressureBar: p,
    recommendedClass: match ? `Class ${match.cls}` : "Above Class 2500 — API 6A",
    ratingAt38C: match ? `${match.bar} bar / ${match.psi} psi` : "Requires specialized API rating",
  };
}
