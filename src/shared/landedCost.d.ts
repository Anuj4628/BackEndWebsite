export interface Currency {
  code: string;
  symbol: string;
  perUsd: number;
  label: string;
}

export interface DestPort {
  id: string;
  name: string;
  country: string;
  region: string;
  transitDays: string;
  freightPerTonne: number;
  destHandling: number;
  dutyPct: number;
  inlandPerTonne: number;
}

export interface MaterialBand {
  id: string;
  label: string;
  usdPerKg: number;
}

export const currencies: Currency[];
export const destPorts: DestPort[];
export const materialBands: MaterialBand[];
export const incotermCodes: readonly ["EXW", "FOB", "CFR", "CIF", "DAP", "DDP"];
export type IncotermCode = (typeof incotermCodes)[number];
export const incotermScope: Record<IncotermCode, string>;

export interface CostLine {
  label: string;
  usd: number;
  note: string;
}

export interface LandedResult {
  lines: CostLine[];
  totalUsd: number;
  perKgUsd: number;
  transitDays: string;
}

export function computeLanded(input: {
  weightKg: number;
  band: MaterialBand;
  port: DestPort;
  incoterm: IncotermCode;
  documentation: boolean;
  urgent: boolean;
}): LandedResult;

export function formatMoney(usd: number, currency: Currency): string;
