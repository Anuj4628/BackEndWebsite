export interface NpsRow {
  nps: string;
  dn: string;
  odMm: number;
  odIn: number;
  s10?: number;
  s40?: number;
  s80?: number;
  s160?: number;
  xxs?: number;
}

export const npsReferenceData: NpsRow[];
export function lookupNpsSchedule(
  npsQuery: string,
  scheduleQuery?: string,
): {
  nps: string;
  dn: string;
  odMm: number;
  odIn: number;
  wallMm: number | null;
  schedule: string;
} | null;

export const allowableStress: { name: string; value: number }[];
export function computeBarlowPressure(input: {
  odMm: number;
  wallMm: number;
  stressMpa: number;
  jointEfficiency?: number;
  corrosionAllowanceMm?: number;
}): { mpa: number; bar: number; psi: number; effectiveWallMm: number } | null;

export const flangeClasses: { cls: string; bar: number; psi: number }[];
export function selectFlangeClass(
  pressureBar: number,
): { pressureBar: number; recommendedClass: string; ratingAt38C: string } | null;
