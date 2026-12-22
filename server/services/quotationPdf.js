import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Executive Navy-Blue Commercial Theme (matching Trishul Metals & Alloys reference)
const NAVY = [15, 37, 68];       // #0F2544
const NAVY_MID = [28, 58, 99];   // #1C3A63
const GOLD_ACCENT = [201, 165, 90]; // #C9A55A
const ROW_ALT = [244, 247, 251]; // #F4F7FB
const BORDER = [206, 214, 226];  // #CED6E2
const INK = [26, 32, 44];        // #1A202C
const MUTED = [82, 96, 114];     // #526072

let cachedLogoDataUri = null;

function loadOfficialLogoDataUri() {
  if (cachedLogoDataUri) return cachedLogoDataUri;

  const candidates = [
    path.resolve(__dirname, '../assets/trishul-logo-transparent.png'),
    path.resolve(__dirname, '../../public/trishul-logo-transparent.png'),
    path.resolve(__dirname, '../../public/trishul-logo.png'),
    path.resolve(__dirname, '../../src/assets/brand/trishul-logo-transparent.png'),
    path.resolve(process.cwd(), 'server/assets/trishul-logo-transparent.png'),
    path.resolve(process.cwd(), 'public/trishul-logo-transparent.png'),
  ];

  for (const p of candidates) {
    try {
      if (fs.existsSync(p) && fs.statSync(p).size > 0) {
        const buf = fs.readFileSync(p);
        cachedLogoDataUri = `data:image/png;base64,${buf.toString('base64')}`;
        return cachedLogoDataUri;
      }
    } catch {
      // Try next path
    }
  }
  return null;
}

function toNum(v) {
  if (v === null || v === undefined || v === '') return 0;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function fmtMoney(num, decimals = 2) {
  const val = toNum(num);
  return val.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function fmtOptNum(v, decimals = 2) {
  if (v === null || v === undefined || v === '') return '—';
  const n = Number(v);
  if (!Number.isFinite(n) || n === 0) return '—';
  return n.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function fmtQty(v) {
  if (v === null || v === undefined || v === '') return '—';
  const n = Number(v);
  if (Number.isFinite(n)) {
    return Number.isInteger(n) ? String(n) : n.toFixed(2);
  }
  return String(v).trim() || '—';
}

function cleanText(v, fallback = '-') {
  if (v === null || v === undefined) return fallback;
  const s = String(v)
    .trim()
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '*')
    .replace(/\u00B7/g, '·');
  return s || fallback;
}

/**
 * Authoritatively computes line totals & summary totals from entered quotation inputs.
 * Never invents missing rates, taxes, or freight charges.
 */
export function computeQuotationFinancials(input = {}) {
  const rawItems = Array.isArray(input.items) ? input.items : [];

  const normalizedItems = rawItems.map((item, idx) => {
    const offeredQty = toNum(item.offeredQty ?? item.offered_qty ?? item.quantity ?? 0);
    const enquiryQty = cleanText(item.enquiryQty ?? item.enquiry_qty ?? item.quantity, '—');
    const theoWeight = toNum(item.theoWeight ?? item.theo_weight ?? item.theoreticalWeight ?? 0);
    const ratePerKg = toNum(item.ratePerKg ?? item.rate_per_kg ?? 0);
    const ratePerUnit = toNum(item.ratePerUnit ?? item.rate_per_unit ?? item.unitRate ?? item.rate ?? 0);

    let lineTotal = 0;
    if (item.manualTotal !== undefined && item.manualTotal !== null && item.manualTotal !== '') {
      lineTotal = toNum(item.manualTotal);
    } else if (ratePerUnit > 0) {
      lineTotal = offeredQty * ratePerUnit;
    } else if (ratePerKg > 0 && theoWeight > 0) {
      lineTotal = theoWeight * ratePerKg;
    } else if (toNum(item.totalAmount ?? item.total_amount ?? item.amount) > 0) {
      lineTotal = toNum(item.totalAmount ?? item.total_amount ?? item.amount);
    }

    lineTotal = Math.round(lineTotal * 100) / 100;

    return {
      srNo: idx + 1,
      description: cleanText(item.description ?? item.itemName ?? item.item_name ?? item.product, '—'),
      materialGrade: cleanText(item.materialGrade ?? item.material_grade ?? item.material ?? item.grade, '—'),
      enquiryQty,
      offeredQty: offeredQty > 0 ? offeredQty : cleanText(item.offeredQty ?? item.offered_qty, '—'),
      unit: cleanText(item.unit, 'pcs'),
      theoWeight: theoWeight > 0 ? theoWeight : null,
      ratePerKg: ratePerKg > 0 ? ratePerKg : null,
      ratePerUnit: ratePerUnit > 0 ? ratePerUnit : null,
      totalAmount: lineTotal,
      remarks: cleanText(item.remarks ?? item.note, ''),
    };
  });

  const subtotal = Math.round(normalizedItems.reduce((sum, i) => sum + toNum(i.totalAmount), 0) * 100) / 100;
  const freightAmount = Math.round(toNum(input.freightAmount ?? input.freight) * 100) / 100;
  const packingAmount = Math.round(toNum(input.packingAmount ?? input.packingCharges) * 100) / 100;
  const otherCharges = Math.round(toNum(input.otherCharges) * 100) / 100;
  const taxRatePercent = toNum(input.taxRatePercent ?? input.taxPercent ?? input.gstPercent);

  const preTaxTotal = Math.round((subtotal + freightAmount + packingAmount + otherCharges) * 100) / 100;
  const taxAmount =
    taxRatePercent > 0
      ? Math.round(preTaxTotal * (taxRatePercent / 100) * 100) / 100
      : Math.round(toNum(input.taxAmount) * 100) / 100;

  const grandTotal = Math.round((preTaxTotal + taxAmount) * 100) / 100;

  return {
    items: normalizedItems,
    subtotal,
    freightAmount,
    packingAmount,
    otherCharges,
    taxRatePercent,
    taxAmount,
    grandTotal,
  };
}

/**
 * Generates an official navy-blue Trishul Metals & Alloys Commercial Quotation PDF Buffer.
 */
export function generateCommercialQuotationPdfBuffer(quotation = {}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();   // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const marginX = 12;
  const contentWidth = pageWidth - marginX * 2;         // 186mm
  const logoUri = loadOfficialLogoDataUri();

  const financials = computeQuotationFinancials(quotation);
  const currency = cleanText(quotation.currency, 'USD').toUpperCase();
  const qtnNumber = cleanText(quotation.quotationNumber ?? quotation.referenceNumber, 'QTN-PENDING');
  const version = Number(quotation.version || 1);
  const qtnDate = cleanText(
    quotation.quotationDate,
    new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
  );

  const drawHeader = () => {
    // Deep navy corporate header bar
    doc.setFillColor(...NAVY);
    doc.rect(0, 0, pageWidth, 30, 'F');

    // Bottom subtle gold stripe
    doc.setFillColor(...GOLD_ACCENT);
    doc.rect(0, 30, pageWidth, 0.8, 'F');

    // Official Trishul Logo on left
    if (logoUri) {
      try {
        doc.addImage(logoUri, 'PNG', marginX, 5, 50, 17, undefined, 'FAST');
      } catch {
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(14);
        doc.text('TRISHUL METALS & ALLOYS', marginX, 14);
      }
    } else {
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text('TRISHUL METALS & ALLOYS', marginX, 14);
    }

    // Company Identity & Export Contact on right
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text('TRISHUL METALS & ALLOYS', pageWidth - marginX, 9.5, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.4);
    doc.setTextColor(218, 226, 238);
    doc.text('CRA Flanges, Pipe Fittings, Pipes, Tubes & Fasteners · Export Desk', pageWidth - marginX, 14.5, { align: 'right' });
    doc.text('www.trishulmetal.com  |  export@trishulmetal.com  |  +91 79772 81567', pageWidth - marginX, 19.2, { align: 'right' });
    doc.text('Mumbai HQ: 89/91 Durgadevi St, Mumbai 400004 · Works: Kalamboli, Navi Mumbai', pageWidth - marginX, 24, { align: 'right' });
  };

  const drawFooter = (page, totalPages) => {
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.3);
    doc.line(marginX, pageHeight - 13, pageWidth - marginX, pageHeight - 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(...MUTED);
    doc.text(
      `Trishul Metals & Alloys  |  www.trishulmetal.com  |  Quotation Ref: ${qtnNumber}${version > 1 ? ` (Rev. v${version})` : ''}`,
      marginX,
      pageHeight - 8.2
    );
    doc.setFont('helvetica', 'bold');
    doc.text(`Page ${page} of ${totalPages}`, pageWidth - marginX, pageHeight - 8.2, { align: 'right' });
  };

  drawHeader();

  // ============================================================================
  // QUOTATION TITLE STRIP (Collision-free responsive wrap for long QTN refs)
  // ============================================================================
  let cursorY = 36.5;
  const titleText = 'COMMERCIAL QUOTATION';
  const refPart = `No.: ${qtnNumber}${version > 1 ? ` (Rev. v${version})` : ''}`;
  const dateCurrPart = `Date: ${qtnDate}   |   Currency: ${currency}`;
  const singleMetaLine = `${refPart}   |   ${dateCurrPart}`;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  const titleWidth = doc.getTextWidth(titleText);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  const rightMetaMaxWidth = Math.max(70, contentWidth - titleWidth - 20);
  const metaLines = doc.getTextWidth(singleMetaLine) <= rightMetaMaxWidth
    ? [singleMetaLine]
    : [...doc.splitTextToSize(refPart, rightMetaMaxWidth), dateCurrPart];
  const titleStripHeight = metaLines.length > 1 ? 10.5 + (metaLines.length - 1) * 4.6 : 12;

  doc.setFillColor(...ROW_ALT);
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.4);
  doc.rect(marginX, cursorY, contentWidth, titleStripHeight, 'FD');

  doc.setFillColor(...NAVY);
  doc.rect(marginX, cursorY, 3, titleStripHeight, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...NAVY);
  doc.text(titleText, marginX + 6, cursorY + titleStripHeight / 2 + 1.4);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...NAVY_MID);
  const metaStartY =
    metaLines.length > 1
      ? cursorY + 5.8
      : cursorY + titleStripHeight / 2 + 1.2;
  metaLines.forEach((line, idx) => {
    doc.text(line, pageWidth - marginX - 4, metaStartY + idx * 4.5, { align: 'right' });
  });

  cursorY += titleStripHeight + 4;

  // ============================================================================
  // CUSTOMER & ENQUIRY METADATA TWO-COLUMN GRID
  // ============================================================================
  const customerCompany = cleanText(quotation.customerCompany ?? quotation.company, '-');
  const customerAddress = cleanText(quotation.customerAddress, '');
  const contactPerson = cleanText(quotation.contactPerson ?? quotation.customerName, '-');
  const customerEmail = cleanText(quotation.customerEmail, '-');
  const customerPhone = cleanText(quotation.customerPhone, '');
  const rfqRef = cleanText(quotation.rfqReference, 'Direct Quotation');
  const materialGradeSummary = cleanText(
    quotation.materialGrade,
    financials.items.map((i) => i.materialGrade).filter((g) => g && g !== '-' && g !== '—').slice(0, 3).join(', ') || 'As per item specification'
  );
  const validityText = cleanText(quotation.validity, 'Pending confirmation');
  const incotermText = cleanText(quotation.deliveryTerms ?? quotation.incoterm, 'Pending confirmation');

  const leftBlock = [
    `Company: ${customerCompany}`,
    ...(customerAddress ? [`Address: ${customerAddress}`] : []),
    `Kind Attention: ${contactPerson}`,
    `Email: ${customerEmail}`,
    ...(customerPhone ? [`Phone: ${customerPhone}`] : []),
  ].join('\n');

  const rightBlock = [
    `Quotation No.: ${qtnNumber}${version > 1 ? ` (Rev. v${version})` : ''}`,
    `Quotation Date: ${qtnDate}`,
    `Enquiry / RFQ Ref.: ${rfqRef}`,
    `Material Grade: ${materialGradeSummary}`,
    `Currency: ${currency}`,
    `Delivery / Incoterm: ${incotermText}`,
    `Validity: ${validityText}`,
  ].join('\n');

  autoTable(doc, {
    startY: cursorY,
    head: [['CUSTOMER DETAILS', 'QUOTATION & ENQUIRY DETAILS']],
    body: [[leftBlock, rightBlock]],
    theme: 'grid',
    styles: {
      fontSize: 8,
      cellPadding: { top: 3, right: 3.5, bottom: 3, left: 3.5 },
      lineColor: BORDER,
      lineWidth: 0.25,
      textColor: INK,
      valign: 'top',
      halign: 'left',
      overflow: 'linebreak',
      lineHeightFactor: 1.35,
    },
    headStyles: {
      fillColor: NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
      halign: 'left',
      valign: 'middle',
      cellPadding: { top: 2.8, right: 3.5, bottom: 2.8, left: 3.5 },
    },
    columnStyles: {
      0: { cellWidth: contentWidth * 0.5 },
      1: { cellWidth: contentWidth * 0.5 },
    },
    rowPageBreak: 'avoid',
    margin: { top: 36, left: marginX, right: marginX, bottom: 18 },
    didDrawPage: () => drawHeader(),
  });

  cursorY = (doc.lastAutoTable?.finalY ?? cursorY + 35) + 6;

  // ============================================================================
  // ITEM-WISE COMMERCIAL QUOTATION TABLE
  // ============================================================================
  const tableRows = financials.items.map((item) => [
    String(item.srNo),
    item.description,
    item.materialGrade,
    item.enquiryQty,
    fmtQty(item.offeredQty),
    item.unit,
    fmtOptNum(item.theoWeight, 2),
    item.ratePerKg !== null ? fmtMoney(item.ratePerKg, 2) : '-',
    item.ratePerUnit !== null ? fmtMoney(item.ratePerUnit, 2) : '-',
    item.totalAmount > 0 ? fmtMoney(item.totalAmount, 2) : '-',
    item.remarks || '-',
  ]);

  autoTable(doc, {
    startY: cursorY,
    head: [[
      'Sr.',
      'Item Description / Size & Spec',
      'Material Grade',
      'Enq. Qty',
      'Off. Qty',
      'Unit',
      'Theo. Wt\n(kg)',
      `Rate/kg\n(${currency})`,
      `Unit Rate\n(${currency})`,
      `Amount\n(${currency})`,
      'Remarks',
    ]],
    body: tableRows.length > 0
      ? tableRows
      : [['1', 'No line items entered', '-', '-', '-', '-', '-', '-', '-', '0.00', '-']],
    theme: 'grid',
    styles: {
      fontSize: 7.0,
      cellPadding: { top: 2.2, right: 2.0, bottom: 2.2, left: 2.0 },
      lineColor: BORDER,
      lineWidth: 0.25,
      textColor: INK,
      overflow: 'linebreak',
      valign: 'middle',
      lineHeightFactor: 1.25,
    },
    headStyles: {
      fillColor: NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 6.8,
      halign: 'center',
      valign: 'middle',
      cellPadding: { top: 2.4, right: 1.8, bottom: 2.4, left: 1.8 },
    },
    alternateRowStyles: { fillColor: ROW_ALT },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 38, halign: 'left' },
      2: { cellWidth: 21, halign: 'left' },
      3: { cellWidth: 14, halign: 'right' },
      4: { cellWidth: 13, halign: 'right', fontStyle: 'bold' },
      5: { cellWidth: 10, halign: 'center' },
      6: { cellWidth: 14, halign: 'right' },
      7: { cellWidth: 15, halign: 'right' },
      8: { cellWidth: 16, halign: 'right' },
      9: { cellWidth: 19, halign: 'right', fontStyle: 'bold' },
      10: { cellWidth: 18, halign: 'left' },
    },
    rowPageBreak: 'avoid',
    margin: { top: 36, left: marginX, right: marginX, bottom: 18 },
    didDrawPage: () => drawHeader(),
  });

  cursorY = (doc.lastAutoTable?.finalY ?? cursorY + 40) + 5;

  const ensureSpace = (neededHeight) => {
    if (cursorY + neededHeight <= pageHeight - 18) return;
    doc.addPage();
    drawHeader();
    cursorY = 36;
  };

  // ============================================================================
  // FINANCIAL SUMMARY TABLE (RIGHT-ALIGNED)
  // ============================================================================
  const summaryRows = [
    ['Sub-Total (Offered Items)', `${currency} ${fmtMoney(financials.subtotal, 2)}`],
  ];
  if (financials.freightAmount > 0) {
    summaryRows.push(['Freight & Insurance Charges', `${currency} ${fmtMoney(financials.freightAmount, 2)}`]);
  }
  if (financials.packingAmount > 0) {
    summaryRows.push(['Export Packing & Forwarding', `${currency} ${fmtMoney(financials.packingAmount, 2)}`]);
  }
  if (financials.otherCharges > 0) {
    summaryRows.push(['Testing / Certification / Other Charges', `${currency} ${fmtMoney(financials.otherCharges, 2)}`]);
  }
  if (financials.taxAmount > 0 || financials.taxRatePercent > 0) {
    const taxLabel = cleanText(quotation.taxLabel, 'Applicable Taxes / GST');
    summaryRows.push([
      financials.taxRatePercent > 0 ? `${taxLabel} (${financials.taxRatePercent}%)` : taxLabel,
      `${currency} ${fmtMoney(financials.taxAmount, 2)}`,
    ]);
  } else if (quotation.taxNote && String(quotation.taxNote).trim()) {
    summaryRows.push(['Taxes & Duties', cleanText(quotation.taxNote, '')]);
  }

  ensureSpace(summaryRows.length * 7 + 16);

  autoTable(doc, {
    startY: cursorY,
    body: [
      ...summaryRows,
      [
        {
          content: `GRAND TOTAL (${currency})`,
          styles: { fillColor: NAVY, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5, halign: 'left' },
        },
        {
          content: `${currency} ${fmtMoney(financials.grandTotal, 2)}`,
          styles: { fillColor: NAVY, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5, halign: 'right' },
        },
      ],
    ],
    theme: 'grid',
    styles: {
      fontSize: 8,
      cellPadding: { top: 2.4, right: 3.0, bottom: 2.4, left: 3.0 },
      lineColor: BORDER,
      lineWidth: 0.25,
      textColor: INK,
      valign: 'middle',
      overflow: 'linebreak',
    },
    columnStyles: {
      0: { cellWidth: 58, fontStyle: 'bold', fillColor: ROW_ALT, halign: 'left' },
      1: { cellWidth: 34, halign: 'right' },
    },
    rowPageBreak: 'avoid',
    margin: { top: 36, left: pageWidth - marginX - 92, right: marginX, bottom: 18 },
    didDrawPage: () => drawHeader(),
  });

  cursorY = (doc.lastAutoTable?.finalY ?? cursorY + 28) + 7;

  // ============================================================================
  // TECHNICAL & COMMERCIAL NOTES / TERMS
  // ============================================================================
  const commercialTermsRows = [
    ['Payment Terms', cleanText(quotation.paymentTerms, 'Pending confirmation')],
    ['Delivery Terms & Lead Time', cleanText(quotation.deliveryTerms ?? quotation.deliverySchedule, 'Pending confirmation')],
    ['Freight & Dispatch', cleanText(quotation.freightTerms, financials.freightAmount > 0 ? `${currency} ${fmtMoney(financials.freightAmount, 2)} (as quoted)` : 'Pending confirmation')],
    ['Taxes & Duties', cleanText(quotation.taxNote, financials.taxRatePercent > 0 ? `${financials.taxRatePercent}% applicable` : 'Pending confirmation')],
    ['Quotation Validity', validityText],
  ];

  if (quotation.technicalNotes && String(quotation.technicalNotes).trim()) {
    commercialTermsRows.push(['Technical & Commercial Notes', cleanText(quotation.technicalNotes, '')]);
  }

  ensureSpace(48);

  autoTable(doc, {
    startY: cursorY,
    head: [['TECHNICAL & COMMERCIAL TERMS', 'DETAILS / COMMITMENT']],
    body: commercialTermsRows,
    theme: 'grid',
    styles: {
      fontSize: 7.8,
      cellPadding: { top: 2.5, right: 3.0, bottom: 2.5, left: 3.0 },
      lineColor: BORDER,
      lineWidth: 0.25,
      textColor: INK,
      overflow: 'linebreak',
      valign: 'top',
      halign: 'left',
      lineHeightFactor: 1.3,
    },
    headStyles: {
      fillColor: NAVY_MID,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
      halign: 'left',
      valign: 'middle',
      cellPadding: { top: 2.6, right: 3.0, bottom: 2.6, left: 3.0 },
    },
    columnStyles: {
      0: { cellWidth: 54, fontStyle: 'bold', fillColor: ROW_ALT, halign: 'left' },
      1: { cellWidth: contentWidth - 54, halign: 'left' },
    },
    rowPageBreak: 'avoid',
    margin: { top: 36, left: marginX, right: marginX, bottom: 18 },
    didDrawPage: () => drawHeader(),
  });

  cursorY = (doc.lastAutoTable?.finalY ?? cursorY + 40) + 10;

  // ============================================================================
  // COMPANY CREDENTIALS & AUTHORISED SIGNATORY BLOCK (Company-level only)
  // ============================================================================
  ensureSpace(34);

  doc.setDrawColor(...BORDER);
  doc.setFillColor(...ROW_ALT);
  doc.rect(marginX, cursorY, contentWidth, 28, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...NAVY);
  doc.text('COMPLIANCE & DISPATCH CREDENTIALS', marginX + 4, cursorY + 6.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(...MUTED);
  doc.text('ISO 9001:2015 Certified (Cert: 26MEQXH09)', marginX + 4, cursorY + 12);
  doc.text('GSTIN: 27AAYFT9507B1ZP  |  IEC: AAYFT9507B', marginX + 4, cursorY + 17);
  doc.text('Origin Dispatch: Nhava Sheva (JNPT) / Mundra Port, India', marginX + 4, cursorY + 22);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...NAVY);
  doc.text('FOR TRISHUL METALS & ALLOYS', pageWidth - marginX - 4, cursorY + 6.5, { align: 'right' });

  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.35);
  doc.line(pageWidth - marginX - 58, cursorY + 19.5, pageWidth - marginX - 4, cursorY + 19.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.3);
  doc.setTextColor(...MUTED);
  doc.text('Authorised Signatory', pageWidth - marginX - 4, cursorY + 24.5, { align: 'right' });

  // Draw standardized footer on all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    drawFooter(p, totalPages);
  }

  return {
    buffer: Buffer.from(doc.output('arraybuffer')),
    financials,
    quotationNumber: qtnNumber,
    quotationDate: qtnDate,
    version,
    totalPages,
  };
}
