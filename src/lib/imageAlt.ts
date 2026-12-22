import type { ProductCategory, ProductType } from "@/data/products.types";

/**
 * Descriptive alternative text for photographs, written in the same style as the
 * stockyard, export-crate and dossier photos: what the picture actually shows —
 * the object, its markings and the setting — rather than the page heading.
 */

const categoryScene: Record<ProductCategory, string> = {
  flanges:
    "studio component view showing circular flange ring, bolt-hole circle and machined sealing face",
  "pipe-fittings":
    "studio component view showing industrial alloy pipe fitting with formed transition geometry",
  "forged-fittings":
    "studio component view showing compact forged piping connection",
  "pipes-tubes":
    "studio view of stainless and alloy tubular pipe lengths arranged horizontally",
  structural:
    "studio view of structural steel section profile",
  bars: "studio view of cylindrical or hexagonal metal bar stock",
  "sheets-plates":
    "studio view of flat stacked alloy plate and sheet blanks",
  "pvc-piping":
    "studio view of extruded rigid industrial polymer piping components",
};

/** Alt text accurately describing the rendered image shown on a product card or page. */
export function productPhotoAlt(
  product: Pick<ProductType, "name" | "category" | "standards">,
): string {
  const standard = product.standards[0];
  const scene = categoryScene[product.category];
  return standard
    ? `${product.name} (${standard}) — ${scene}`
    : `${product.name} — ${scene}`;
}

/** Alt text for a grade × product combination page. */
export function matrixPhotoAlt(
  materialName: string,
  product: Pick<ProductType, "name" | "category" | "standards">,
): string {
  return `${materialName} ${product.name.toLowerCase()} — ${categoryScene[product.category]}`;
}

/** Alt text for the reference photograph beside a CAD component family. */
export function cadPartAlt(
  familyName: string,
  standard: string,
  product?: Pick<ProductType, "name" | "category" | "standards">,
): string {
  const scene = product ? categoryScene[product.category] : "machined component shown for reference";
  return `${familyName} to ${standard} — ${scene}`;
}
