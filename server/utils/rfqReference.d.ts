export function formatSequentialRfqReference(year: number, seq: number): string;
export function generateSequentialRfqReference(
  allFn: (sql: string, params?: unknown[]) => Promise<Array<{ reference?: string | null }>>,
  offset?: number,
): Promise<string>;
export function escapeCsvCell(val: unknown): string;
export function buildRfqCsv(reference: string, items: Array<Record<string, unknown>>): string;
