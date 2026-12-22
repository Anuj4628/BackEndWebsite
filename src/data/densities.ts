import { materials } from "@/data/materials";
import type { Family } from "@/data/types";

export interface GradeDensityEntry {
  slug: string;
  name: string;
  family: Family;
  familyLabel: string;
  uns: string;
  density: number;
  densitySource: string;
}

export const FAMILY_LABELS: Record<Family, string> = {
  stainless: "Stainless Steels",
  nickel: "Nickel Alloys",
  duplex: "Duplex Stainless Steels",
  "super-duplex": "Super Duplex Stainless Steels",
  carbon: "Carbon & Low-Temp Steels",
  polymer: "Industrial Polymers (UPVC / CPVC)",
};

export const MATERIAL_CATEGORY_ORDER: Family[] = [
  "stainless",
  "nickel",
  "duplex",
  "super-duplex",
  "carbon",
  "polymer",
];

const familyFallbackDensity: Record<Family, number> = {
  nickel: 8.89,
  duplex: 7.8,
  "super-duplex": 7.8,
  stainless: 8.0,
  carbon: 7.85,
  polymer: 1.42,
};

function parseMaterialDensity(family: Family, physical: { label: string; value: string }[]): {
  density: number;
  source: string;
} {
  const row = physical.find((p) => p.label.toLowerCase() === "density");
  const parsed = row ? parseFloat(row.value) : NaN;
  if (Number.isFinite(parsed) && parsed > 0) {
    return { density: parsed, source: "Trishul Metals verified material datasheet" };
  }
  return {
    density: familyFallbackDensity[family] ?? 7.85,
    source: "Alloy family standard reference fallback",
  };
}

/**
 * Single density table keyed by confirmed website material slugs (src/data/materials.ts).
 * Used across /weight-calculator, /tools, controlled size selector, and /cad.
 */
export const gradeDensities: GradeDensityEntry[] = materials.map((m) => {
  const parsed = parseMaterialDensity(m.family, m.physical);
  return {
    slug: m.slug,
    name: m.name,
    family: m.family,
    familyLabel: FAMILY_LABELS[m.family],
    uns: m.uns ?? "",
    density: parsed.density,
    densitySource: parsed.source,
  };
});

const densityMap = new Map<string, GradeDensityEntry>(gradeDensities.map((d) => [d.slug, d]));

export function densityEntryBySlug(slug: string): GradeDensityEntry | undefined {
  return densityMap.get(slug);
}

export function densityValueBySlug(slug: string): number {
  return densityMap.get(slug)?.density ?? 7.85;
}

const cadCodeToSlug: Record<string, string> = {
  S31600: "stainless-steel-316",
  S32750: "super-duplex-2507",
  S31803: "duplex-s31803",
  N06625: "inconel-625",
  N08825: "incoloy-825",
  N04400: "monel-400",
  A105N: "carbon-steel-a105",
  A350LF2: "carbon-steel-a350-lf2",
};

export function densityByCadCode(code: string): number {
  const slug = cadCodeToSlug[code];
  return slug ? densityValueBySlug(slug) : 7.85;
}
