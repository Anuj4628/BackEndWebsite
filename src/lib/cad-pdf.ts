import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { CadFamily } from "@/data/cad";
import { conv, elbowDimensions, stubOverallLength, type CadBuildOpts } from "@/lib/cadgen";
import { company } from "@/data/company";

export interface CadDrawingPdfInput {
  family: CadFamily;
  partCode: string;
  sizeLabel: string;
  specLabel: string;
  materialCode: string;
  materialLabel: string;
  geo: CadBuildOpts;
  dimRows: (string | number)[][];
}

function drawCenterLine(doc: jsPDF, x1: number, y1: number, x2: number, y2: number) {
  doc.setDrawColor(201, 165, 90);
  doc.setLineWidth(0.25);
  doc.setLineDashPattern([3, 1.5, 0.8, 1.5], 0);
  doc.line(x1, y1, x2, y2);
  doc.setLineDashPattern([], 0);
}

/**
 * Generates an engineering 2D dimensional reference PDF sheet with border,
 * orthographic/plan schematic drawn from the same CAD dimension helpers used for
 * DXF/STL, dimensions table, and a formal Trishul Metals & Alloys title block.
 */
export function downloadCadDrawingPdf(input: CadDrawingPdfInput) {
  const { family, partCode, sizeLabel, specLabel, materialCode, materialLabel, geo, dimRows } = input;
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const W = 297;
  const H = 210;

  // Outer sheet border + grid ticks
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, W, H, "F");
  doc.setDrawColor(35, 38, 45);
  doc.setLineWidth(0.7);
  doc.rect(8, 8, W - 16, H - 16);
  doc.setLineWidth(0.25);
  doc.rect(11, 11, W - 22, H - 22);

  // Header strip inside drawing border
  doc.setFillColor(24, 28, 36);
  doc.rect(11, 11, W - 22, 14, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(`DIMENSIONAL REFERENCE DRAWING — ${family.name.toUpperCase()}`, 16, 19.5);
  doc.setTextColor(212, 183, 106);
  doc.setFont("courier", "bold");
  doc.setFontSize(9.5);
  doc.text(partCode, W - 16, 19.5, { align: "right" });

  // Left canvas: Orthographic / Plan view schematic using exact CAD dimensions
  const viewX = 16;
  const viewY = 30;
  const viewW = 148;
  const viewH = 126;
  doc.setDrawColor(210, 214, 222);
  doc.setLineWidth(0.25);
  doc.rect(viewX, viewY, viewW, viewH);

  doc.setTextColor(90, 96, 108);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("ORTHOGRAPHIC SCHEMATIC (NOT FOR CONSTRUCTION)", viewX + 4, viewY + 6);

  const cx = viewX + viewW * 0.48;
  const cy = viewY + viewH * 0.54;

  doc.setDrawColor(30, 35, 44);
  doc.setLineWidth(0.45);

  if (family.classed && geo.flange) {
    const f = geo.flange;
    const od = conv(f.od, geo.unit);
    const scale = 68 / Math.max(od, 1);
    const R = (od / 2) * scale;
    const Rbc = (conv(f.bc, geo.unit) / 2) * scale;
    const Rbore = (conv(f.bore, geo.unit) / 2) * scale;
    const Rhole = Math.max(1.2, (conv(f.hole, geo.unit) / 2) * scale);

    const planCx = viewX + 48;
    const planCy = viewY + 68;
    doc.circle(planCx, planCy, R, "S");
    drawCenterLine(doc, planCx - R - 5, planCy, planCx + R + 5, planCy);
    drawCenterLine(doc, planCx, planCy - R - 5, planCx, planCy + R + 5);

    // Bolt circle dashed
    doc.setDrawColor(130, 140, 155);
    doc.setLineDashPattern([2, 1.5], 0);
    doc.circle(planCx, planCy, Rbc, "S");
    doc.setLineDashPattern([], 0);
    doc.setDrawColor(30, 35, 44);

    if (family.kind !== "blind") {
      doc.circle(planCx, planCy, Math.max(3, Rbore), "S");
    }
    for (let i = 0; i < f.bolts; i += 1) {
      const a = (i * 2 * Math.PI) / f.bolts;
      doc.circle(planCx + Rbc * Math.cos(a), planCy + Rbc * Math.sin(a), Rhole, "S");
    }

    // Side cross-section next to front view
    const secX = viewX + 104;
    const tfPx = Math.max(6, conv(f.tf, geo.unit) * scale);
    const yPx = Math.max(tfPx, conv(f.length, geo.unit) * scale);
    const hubPx = (conv(f.hub, geo.unit) / 2) * scale;
    doc.rect(secX, planCy - R, tfPx, R * 2, "S");
    if (family.kind !== "blind" && yPx > tfPx) {
      doc.rect(secX + tfPx, planCy - hubPx, yPx - tfPx, hubPx * 2, "S");
    }
    drawCenterLine(doc, secX - 5, planCy, secX + yPx + 7, planCy);

    doc.setFont("courier", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(40, 45, 55);
    doc.text(`OD = ${conv(f.od, geo.unit).toFixed(2)} ${geo.unit}`, planCx, planCy + R + 9, { align: "center" });
    doc.text(`${f.bolts}x dia ${conv(f.hole, geo.unit).toFixed(2)} ${geo.unit} on BCD ${conv(f.bc, geo.unit).toFixed(2)} ${geo.unit}`, viewX + 6, viewY + viewH - 6);
  } else if (geo.pipe && geo.fitting) {
    const elbow = elbowDimensions(family.kind, geo);
    const od = conv(geo.pipe.od, geo.unit);
    if (elbow) {
      const is45 = family.kind === "elbow45" || family.kind === "elbow45sr";
      const rPx = 38;
      const pipeHalf = Math.max(7, Math.min(18, (od / 180) * 20));
      const baseAngle = is45 ? Math.PI / 4 : Math.PI / 2;
      const endX = cx - rPx + rPx * Math.cos(baseAngle);
      const endY = cy + rPx * 0.45 - rPx * Math.sin(baseAngle);
      doc.setLineWidth(0.5);
      doc.line(cx - rPx - 20, cy - pipeHalf, cx - 10, cy - pipeHalf);
      doc.line(cx - rPx - 20, cy + pipeHalf, cx - 10, cy + pipeHalf);
      doc.line(cx - rPx - 20, cy - pipeHalf, cx - rPx - 20, cy + pipeHalf);
      doc.line(endX - pipeHalf, endY - 22, endX + pipeHalf, endY - 22);
      doc.line(endX - pipeHalf, endY - 22, endX - pipeHalf, endY + 2);
      doc.line(endX + pipeHalf, endY - 22, endX + pipeHalf, endY + 2);
      drawCenterLine(doc, cx - rPx - 24, cy, cx + 6, cy);
      drawCenterLine(doc, endX, endY - 26, endX, cy + 6);
      doc.setFont("courier", "normal");
      doc.setFontSize(8);
      doc.setTextColor(40, 45, 55);
      doc.text(
        `A/B Center-to-End = ${conv(elbow.centreToEnd, geo.unit).toFixed(2)} ${geo.unit} · R = ${conv(elbow.bendRadius, geo.unit).toFixed(2)} ${geo.unit}`,
        viewX + 6,
        viewY + viewH - 6
      );
    } else if (family.kind === "tee" || family.kind === "reducing-tee" || family.kind === "cross") {
      doc.rect(cx - 42, cy - 11, 84, 22, "S");
      doc.rect(cx - 11, cy - 38, 22, 27, "S");
      if (family.kind === "cross") doc.rect(cx - 11, cy + 11, 22, 27, "S");
      drawCenterLine(doc, cx - 48, cy, cx + 48, cy);
      drawCenterLine(doc, cx, cy - 44, cx, cy + (family.kind === "cross" ? 44 : 18));
      doc.setFont("courier", "normal");
      doc.setFontSize(8);
      doc.setTextColor(40, 45, 55);
      doc.text(`C = ${conv(geo.fitting.tee, geo.unit).toFixed(2)} ${geo.unit} · OD = ${od.toFixed(2)} ${geo.unit}`, viewX + 6, viewY + viewH - 6);
    } else if (family.kind === "reducer" || family.kind === "reducer-ecc") {
      const yOffset = family.kind === "reducer-ecc" ? 4 : 0;
      doc.line(cx - 38, cy - 18, cx + 38, cy - 11 + yOffset);
      doc.line(cx - 38, cy + 18, cx + 38, cy + 11 + yOffset);
      doc.line(cx - 38, cy - 18, cx - 38, cy + 18);
      doc.line(cx + 38, cy - 11 + yOffset, cx + 38, cy + 11 + yOffset);
      drawCenterLine(doc, cx - 44, cy, cx + 44, cy);
      doc.setFont("courier", "normal");
      doc.setFontSize(8);
      doc.setTextColor(40, 45, 55);
      doc.text(`Overall Length H = ${conv(geo.fitting.reducer, geo.unit).toFixed(2)} ${geo.unit} · OD = ${od.toFixed(2)} ${geo.unit}`, viewX + 6, viewY + viewH - 6);
    } else if (family.kind === "stub-end") {
      doc.rect(cx - 38, cy - 12, 68, 24, "S");
      doc.rect(cx + 30, cy - 22, 8, 44, "S");
      drawCenterLine(doc, cx - 44, cy, cx + 44, cy);
      doc.setFont("courier", "normal");
      doc.setFontSize(8);
      doc.setTextColor(40, 45, 55);
      doc.text(`Overall Length H = ${conv(stubOverallLength(geo), geo.unit).toFixed(2)} ${geo.unit} · OD = ${od.toFixed(2)} ${geo.unit}`, viewX + 6, viewY + viewH - 6);
    } else {
      doc.rect(cx - 42, cy - 14, 84, 28, "S");
      drawCenterLine(doc, cx - 48, cy, cx + 48, cy);
      doc.setFont("courier", "normal");
      doc.setFontSize(8);
      doc.setTextColor(40, 45, 55);
      doc.text(`OD = ${od.toFixed(2)} ${geo.unit} · WT = ${conv(geo.wall ?? geo.pipe.s40, geo.unit).toFixed(2)} ${geo.unit}`, viewX + 6, viewY + viewH - 6);
    }
  }

  // Right table: Parametric Dimensions from ASME tables
  autoTable(doc, {
    startY: viewY,
    margin: { left: 168, right: 16 },
    tableWidth: W - 168 - 16,
    head: [["Dimension / Parameter", "Value"]],
    body: dimRows.map(([k, val]) => [String(k), String(val)]),
    theme: "grid",
    styles: { fontSize: 8.2, cellPadding: 2.6, textColor: [30, 35, 44], lineColor: [200, 205, 214] },
    headStyles: { fillColor: [24, 28, 36], textColor: [212, 183, 106], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [247, 248, 250] },
  });

  // Bottom Title Block
  const tbY = 161;
  doc.setDrawColor(30, 35, 44);
  doc.setLineWidth(0.5);
  doc.rect(16, tbY, W - 32, 32);
  doc.line(120, tbY, 120, tbY + 32);
  doc.line(210, tbY, 210, tbY + 32);
  doc.line(248, tbY, 248, tbY + 32);
  doc.line(120, tbY + 16, W - 16, tbY + 16);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(24, 28, 36);
  doc.text(company.name.toUpperCase(), 21, tbY + 8);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(75, 82, 95);
  doc.text("Suite 206, 89/91 Durgadevi Street, Mumbai 400004, India", 21, tbY + 14.5);
  doc.text(`www.trishulmetal.com  |  ${company.exportEmail}  |  ${company.phone}`, 21, tbY + 20.5);
  doc.setFontSize(7);
  doc.text("NOTE: Parametric reference sheet. Verify against governing code edition before fabrication.", 21, tbY + 28);

  doc.setFontSize(7.5);
  doc.setTextColor(95, 102, 114);
  doc.text("COMPONENT / SIZE / SPEC", 124, tbY + 5.5);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(24, 28, 36);
  doc.text(`${family.name} · ${sizeLabel} · ${specLabel}`, 124, tbY + 11.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(95, 102, 114);
  doc.text("MATERIAL GRADE", 124, tbY + 21.5);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(24, 28, 36);
  doc.text(materialLabel.slice(0, 52), 124, tbY + 27.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(95, 102, 114);
  doc.text("STANDARD", 214, tbY + 5.5);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(24, 28, 36);
  doc.text(family.standard, 214, tbY + 11.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(95, 102, 114);
  doc.text("UNITS / SCALE", 214, tbY + 21.5);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(24, 28, 36);
  doc.text(`${geo.unit.toUpperCase()} / NTS`, 214, tbY + 27.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(95, 102, 114);
  doc.text("REV / DATE", 252, tbY + 5.5);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(24, 28, 36);
  doc.text(`R0 · ${new Date().toISOString().slice(0, 10)}`, 252, tbY + 11.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(95, 102, 114);
  doc.text("PART CODE", 252, tbY + 21.5);
  doc.setFont("courier", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(24, 28, 36);
  doc.text(materialCode, 252, tbY + 27.5);

  doc.save(`${partCode}-drawing.pdf`);
}
