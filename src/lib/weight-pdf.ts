import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { company } from "@/data/company";
import type { GradeDensityEntry } from "@/data/densities";
import logoAsset from "@/assets/brand/trishul-metals-logo.png.asset.json";

export interface WeightCalculationPdfInput {
  categoryLabel: string;
  grade: GradeDensityEntry;
  shapeLabel: string;
  formulaLabel: string;
  pipeModeLabel?: string | undefined;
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

const NAVY: [number, number, number] = [15, 37, 68];
const NAVY_MID: [number, number, number] = [28, 58, 99];
const GOLD: [number, number, number] = [201, 165, 90];
const ROW_ALT: [number, number, number] = [244, 247, 251];
const BORDER: [number, number, number] = [206, 214, 226];
const INK: [number, number, number] = [26, 32, 44];
const MUTED: [number, number, number] = [82, 96, 114];

let cachedLogoDataUrlPromise: Promise<string | null> | undefined;

function getLogoDataUrl(): Promise<string | null> {
  if (typeof window === "undefined" || typeof fetch === "undefined") {
    return Promise.resolve(null);
  }
  if (!cachedLogoDataUrlPromise) {
    cachedLogoDataUrlPromise = fetch(logoAsset.url)
      .then((res) => {
        if (!res.ok) throw new Error(`Logo fetch status ${res.status}`);
        return res.blob();
      })
      .then(
        (blob) =>
          new Promise<string | null>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : null);
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(blob);
          }),
      )
      .catch(() => null);
  }
  return cachedLogoDataUrlPromise;
}

function pdfSafeText(v: string): string {
  return String(v ?? "")
    .replace(/\u03C0/g, "pi")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2212/g, "-")
    .replace(/\u2019/g, "'")
    .replace(/\u201C|\u201D/g, '"')
    .replace(/\u2264/g, "<=")
    .replace(/\u2265/g, ">=")
    .replace(/\u2248/g, "~");
}

/**
 * Generates an executive navy-blue & gold A4 jsPDF document for Metal Weight Calculator results.
 * Preserves the exact calculated output displayed on the website without recalculating or modifying values.
 */
export function buildWeightCalculationPdfDoc(
  data: WeightCalculationPdfInput,
  logoDataUrl: string | null = null,
): jsPDF {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2; // 182mm

  const generatedDate = new Date().toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }) + " IST";

  const drawHeader = () => {
    doc.setFillColor(...NAVY);
    doc.rect(0, 0, pageWidth, 30, "F");
    doc.setFillColor(...GOLD);
    doc.rect(0, 30, pageWidth, 0.8, "F");

    if (logoDataUrl) {
      try {
        doc.addImage(logoDataUrl, "PNG", marginX, 5, 50, 17, undefined, "FAST");
      } catch {
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(13.5);
        doc.text("TRISHUL METALS & ALLOYS", marginX, 15);
      }
    } else {
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13.5);
      doc.text("TRISHUL METALS & ALLOYS", marginX, 15);
    }

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.text("TRISHUL METALS & ALLOYS", pageWidth - marginX, 9.5, { align: "right" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.4);
    doc.setTextColor(218, 226, 238);
    doc.text("Metal Weight & Engineering Calculation Desk", pageWidth - marginX, 14.5, { align: "right" });
    doc.text(`www.trishulmetal.com  |  ${company.email}  |  ${company.phone}`, pageWidth - marginX, 19.2, { align: "right" });
    doc.text("Mumbai HQ: 89/91 Durgadevi St, Mumbai 400004 · Works: Kalamboli, Navi Mumbai", pageWidth - marginX, 24, { align: "right" });
  };

  const drawFooter = (page: number, total: number) => {
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.3);
    doc.line(marginX, pageHeight - 15, pageWidth - marginX, pageHeight - 15);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.1);
    doc.setTextColor(...MUTED);
    doc.text(
      `Trishul Metals & Alloys  |  www.trishulmetal.com  |  Generated: ${generatedDate}`,
      marginX,
      pageHeight - 10,
    );
    doc.setFont("helvetica", "bold");
    doc.text(`Page ${page} of ${total}`, pageWidth - marginX, pageHeight - 10, { align: "right" });
  };

  drawHeader();

  // Title strip
  let cursorY = 37;
  const titleText = "THEORETICAL METAL WEIGHT CALCULATION";
  const rightMeta = pdfSafeText(`${data.shapeLabel}  |  Density: ${data.grade.density.toFixed(2)} g/cm³`);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.2);
  const metaMaxW = contentWidth - 96;
  const metaLines = doc.splitTextToSize(rightMeta, metaMaxW);
  const stripH = metaLines.length > 1 ? 15.5 : 12;

  doc.setFillColor(...ROW_ALT);
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.4);
  doc.rect(marginX, cursorY, contentWidth, stripH, "FD");
  doc.setFillColor(...NAVY);
  doc.rect(marginX, cursorY, 3, stripH, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  doc.setTextColor(...NAVY);
  doc.text(titleText, marginX + 6, cursorY + stripH / 2 + 1.4);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...NAVY_MID);
  const metaY0 = metaLines.length > 1 ? cursorY + 5.6 : cursorY + stripH / 2 + 1.2;
  metaLines.forEach((line: string, idx: number) => {
    doc.text(line, pageWidth - marginX - 4, metaY0 + idx * 4.4, { align: "right" });
  });

  cursorY += stripH + 6;

  // 1. Calculated Weight Results Highlight Table
  const qtyText = `${data.quantity} ${data.quantity === 1 ? "piece" : "pieces"}`;
  const resultBody: any[] = [
    [
      "Weight per Piece",
      `${data.weightPerPieceKg.toFixed(2)} kg`,
      `${data.weightPerPieceLb.toFixed(2)} lb`,
    ],
    ...(data.supportsLength
      ? [[
          "Linear Unit Weight",
          `${data.kgPerM.toFixed(2)} kg/m`,
          `${data.lbPerFt.toFixed(2)} lb/ft`,
        ]]
      : []),
    [
      "Entered Quantity",
      qtyText,
      "-",
    ],
    [
      {
        content: "TOTAL THEORETICAL WEIGHT",
        styles: { fillColor: NAVY, textColor: [255, 255, 255], fontStyle: "bold", fontSize: 9 },
      },
      {
        content: `${data.totalKg.toFixed(2)} kg  (${data.totalMt.toFixed(3)} MT)`,
        styles: { fillColor: NAVY, textColor: GOLD, fontStyle: "bold", fontSize: 9, halign: "right" },
      },
      {
        content: `${data.totalLb.toFixed(2)} lb`,
        styles: { fillColor: NAVY, textColor: [255, 255, 255], fontStyle: "bold", fontSize: 9, halign: "right" },
      },
    ],
  ];

  autoTable(doc, {
    startY: cursorY,
    head: [["CALCULATED WEIGHT SUMMARY", "METRIC RESULT", "IMPERIAL RESULT"]],
    body: resultBody,
    theme: "grid",
    styles: {
      fontSize: 8.5,
      cellPadding: { top: 2.8, right: 3.5, bottom: 2.8, left: 3.5 },
      lineColor: BORDER,
      lineWidth: 0.25,
      textColor: INK,
      valign: "middle",
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: NAVY_MID,
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 8,
      halign: "left",
      valign: "middle",
    },
    alternateRowStyles: { fillColor: ROW_ALT },
    columnStyles: {
      0: { cellWidth: 68, fontStyle: "bold", halign: "left" },
      1: { cellWidth: 62, halign: "right" },
      2: { cellWidth: contentWidth - 130, halign: "right" },
    },
    rowPageBreak: "avoid",
    margin: { top: 36, left: marginX, right: marginX, bottom: 20 },
    didDrawPage: () => drawHeader(),
  });

  // @ts-expect-error lastAutoTable provided by jspdf-autotable
  cursorY = (doc.lastAutoTable?.finalY ?? cursorY + 35) + 7;

  // 2. Material & Specification Details
  const unsText =
    data.grade.uns && data.grade.uns !== "—" && data.grade.uns !== "-"
      ? ` (${data.grade.uns})`
      : "";

  const materialRows = [
    ["Material Category", pdfSafeText(data.categoryLabel)],
    ["Material Grade & UNS", pdfSafeText(`${data.grade.name}${unsText}`)],
    [
      "Material Density",
      `${data.grade.density.toFixed(2)} g/cm³ (${(data.grade.density * 1000).toFixed(0)} kg/m³)`,
    ],
    ["Density Reference", pdfSafeText(data.grade.densitySource)],
    ["Product Shape", pdfSafeText(data.shapeLabel)],
    ...(data.pipeModeLabel ? [["Pipe Input Mode", pdfSafeText(data.pipeModeLabel)]] : []),
    ["Geometric Formula", pdfSafeText(data.formulaLabel)],
  ];

  autoTable(doc, {
    startY: cursorY,
    head: [["MATERIAL & GEOMETRY SPECIFICATION", "VALUE"]],
    body: materialRows,
    theme: "grid",
    styles: {
      fontSize: 8.2,
      cellPadding: { top: 2.5, right: 3.5, bottom: 2.5, left: 3.5 },
      lineColor: BORDER,
      lineWidth: 0.25,
      textColor: INK,
      valign: "top",
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: NAVY,
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 8,
      halign: "left",
      valign: "middle",
    },
    columnStyles: {
      0: { cellWidth: 62, fontStyle: "bold", fillColor: ROW_ALT, halign: "left" },
      1: { cellWidth: contentWidth - 62, halign: "left" },
    },
    rowPageBreak: "avoid",
    margin: { top: 36, left: marginX, right: marginX, bottom: 20 },
    didDrawPage: () => drawHeader(),
  });

  // @ts-expect-error lastAutoTable provided by jspdf-autotable
  cursorY = (doc.lastAutoTable?.finalY ?? cursorY + 40) + 7;

  // 3. Dimensions & Section Properties Table
  const dimRows = data.enteredDimensions.map((entry, idx) => {
    const colonIdx = entry.indexOf(":");
    if (colonIdx > 0) {
      return [
        pdfSafeText(entry.slice(0, colonIdx).trim()),
        pdfSafeText(entry.slice(colonIdx + 1).trim()),
      ];
    }
    return [`Dimension ${idx + 1}`, pdfSafeText(entry)];
  });

  dimRows.push(
    ["Cross-Sectional Area", `${data.areaMm2.toFixed(1)} mm²`],
    ["Volume per Piece", `${data.volumeCm3.toFixed(1)} cm³`],
  );
  if (data.insideDim) {
    dimRows.push([pdfSafeText(data.insideDim.label), `${data.insideDim.valueMm.toFixed(2)} mm`]);
  }

  autoTable(doc, {
    startY: cursorY,
    head: [["ENTERED DIMENSIONS & SECTION PROPERTIES", "MEASUREMENT"]],
    body: dimRows,
    theme: "grid",
    styles: {
      fontSize: 8.2,
      cellPadding: { top: 2.5, right: 3.5, bottom: 2.5, left: 3.5 },
      lineColor: BORDER,
      lineWidth: 0.25,
      textColor: INK,
      valign: "middle",
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: NAVY,
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 8,
      halign: "left",
      valign: "middle",
    },
    columnStyles: {
      0: { cellWidth: 62, fontStyle: "bold", fillColor: ROW_ALT, halign: "left" },
      1: { cellWidth: contentWidth - 62, halign: "left" },
    },
    rowPageBreak: "avoid",
    margin: { top: 36, left: marginX, right: marginX, bottom: 20 },
    didDrawPage: () => drawHeader(),
  });

  // @ts-expect-error lastAutoTable provided by jspdf-autotable
  cursorY = (doc.lastAutoTable?.finalY ?? cursorY + 30) + 8;

  // Theoretical Note Box
  if (cursorY + 24 > pageHeight - 18) {
    doc.addPage();
    drawHeader();
    cursorY = 37;
  }

  const noteText =
    "Note: Calculated values are theoretical estimates derived from nominal dimensions and material-grade density. Actual supplied weights may vary within standard ASTM/ASME/EN manufacturing tolerances and mill certificates.";
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.6);
  const noteLines = doc.splitTextToSize(noteText, contentWidth - 8);
  const noteHeight = Math.max(16, noteLines.length * 4 + 8);

  doc.setDrawColor(...BORDER);
  doc.setFillColor(...ROW_ALT);
  doc.rect(marginX, cursorY, contentWidth, noteHeight, "FD");
  doc.setFillColor(...GOLD);
  doc.rect(marginX, cursorY, 2.5, noteHeight, "F");

  doc.setTextColor(...MUTED);
  noteLines.forEach((line: string, idx: number) => {
    doc.text(line, marginX + 5, cursorY + 6 + idx * 4);
  });

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    drawFooter(p, totalPages);
  }

  return doc;
}

export async function downloadWeightCalculationPdf(data: WeightCalculationPdfInput): Promise<void> {
  const logoDataUrl = await getLogoDataUrl();
  const doc = buildWeightCalculationPdfDoc(data, logoDataUrl);
  const slugSafe = `${data.grade.slug}-${data.shapeLabel}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  doc.save(`Trishul-Weight-${slugSafe || "Calculation"}.pdf`);
}
