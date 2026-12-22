/**
 * Shared sequential RFQ reference generator (`TMA-YYYY-NNNN`)
 * and CSV serializer for export-desk emails and portal downloads.
 */

export function formatSequentialRfqReference(year, seq) {
  return `TMA-${year}-${String(seq).padStart(4, '0')}`;
}

/**
 * Generates the next sequential `TMA-YYYY-NNNN` reference number for the current UTC year
 * based on existing records in `rfq_requests`.
 */
export async function generateSequentialRfqReference(allFn, offset = 0) {
  const year = new Date().getUTCFullYear();
  const prefix = `TMA-${year}-`;
  let maxSeq = 0;

  try {
    const rows = await allFn(
      'SELECT reference FROM rfq_requests WHERE reference LIKE ?',
      [`${prefix}%`]
    );
    const re = new RegExp(`^TMA-${year}-(\\d+)$`);
    for (const row of rows || []) {
      const m = String(row?.reference || '').match(re);
      if (m) {
        const n = parseInt(m[1], 10);
        if (Number.isFinite(n) && n > maxSeq) {
          maxSeq = n;
        }
      }
    }
  } catch {
    // Fallback to seq 1 if table query fails transiently
  }

  return formatSequentialRfqReference(year, maxSeq + 1 + offset);
}

export function escapeCsvCell(val) {
  const s = String(val ?? '').replace(/\r?\n/g, ' ');
  if (/[",]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function buildRfqCsv(reference, items) {
  const header = [
    'RFQ Reference',
    'S.No',
    'Grade',
    'Product',
    'Size',
    'Class/Schedule',
    'Facing',
    'Cut Length',
    'Qty',
    'Unit',
    'Unit Weight (kg)',
    'Total Weight (kg)',
    'Part Code / Processing',
  ];

  const rows = (Array.isArray(items) ? items : []).map((item, idx) => [
    reference || '',
    idx + 1,
    item?.material || item?.grade || '',
    item?.product || item?.product_name || '',
    item?.size || '',
    item?.rating || item?.standard || '',
    item?.facing || '',
    item?.cutLength || '',
    item?.quantity || '',
    item?.unit || 'pcs',
    item?.unitWeightKg != null ? item.unitWeightKg : '',
    item?.totalWeightKg != null ? item.totalWeightKg : '',
    [item?.partCode, ...(Array.isArray(item?.processing) ? item.processing : [])]
      .filter(Boolean)
      .join('; '),
  ]);

  return [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}
