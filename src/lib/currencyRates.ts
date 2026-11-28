import type { CurrencyCode, CurrencyRates, Lang } from '../types/calctopsy';

export const DEFAULT_CURRENCY_RATES: CurrencyRates = {
  USD: 16200,
  SGD: 12100,
  JPY: 108,
  EUR: 17500,
  MYR: 3650,
};

export const CURRENCY_META: Array<{
  code: Exclude<CurrencyCode, 'IDR'>;
  label: string;
}> = [
  { code: 'USD', label: 'US Dollar' },
  { code: 'SGD', label: 'Singapore Dollar' },
  { code: 'JPY', label: 'Japanese Yen' },
  { code: 'EUR', label: 'Euro' },
  { code: 'MYR', label: 'Malaysian Ringgit' },
];

export function formatNumber(value: number, lang: Lang, maxDecimals = 2): string {
  if (!Number.isFinite(value)) return '—';
  const rounded = Math.abs(value) < 1e-9 ? 0 : value;
  const isWhole = Math.abs(rounded - Math.round(rounded)) < 1e-6;
  const locale = lang === 'id' ? 'id-ID' : 'en-US';
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: isWhole ? 0 : maxDecimals,
  }).format(isWhole ? Math.round(rounded) : rounded);
}

export function formatIdr(value: number, lang: Lang): string {
  if (!Number.isFinite(value)) return 'Rp 0';
  const rounded = Math.round(value);
  const absFormatted = formatNumber(Math.abs(rounded), lang, 0);
  return rounded < 0 ? `-Rp ${absFormatted}` : `Rp ${absFormatted}`;
}

export function convertCurrencyAmount(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode,
  rates: CurrencyRates
): number {
  if (from === to) return amount;
  const inIdr = from === 'IDR' ? amount : amount * (rates[from] ?? DEFAULT_CURRENCY_RATES[from]);
  if (to === 'IDR') return inIdr;
  const targetRate = rates[to] ?? DEFAULT_CURRENCY_RATES[to];
  return targetRate > 0 ? inIdr / targetRate : 0;
}
