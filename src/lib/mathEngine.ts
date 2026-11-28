import { all, create } from 'mathjs';
import type { CurrencyCode, CurrencyRates, Lang } from '../types/calctopsy';
import { convertCurrencyAmount, formatIdr, formatNumber } from './currencyRates';
import { getDict } from './i18n';

const math = create(all, {});

export type LineKind =
  | 'empty'
  | 'header'
  | 'comment'
  | 'calc'
  | 'assign'
  | 'summary'
  | 'error';

export interface LineResult {
  index: number;
  raw: string;
  kind: LineKind;
  value: number | null;
  formatted: string;
  label: string;
  hint?: string;
  varName?: string;
  includeInTotal: boolean;
}

const MATH_RESERVED = new Set([
  'sqrt',
  'abs',
  'round',
  'floor',
  'ceil',
  'min',
  'max',
  'pow',
  'log',
  'log10',
  'exp',
  'sin',
  'cos',
  'tan',
  'pi',
  'e',
  'mod',
]);

const SUMMARY_TOTAL_RE = /^(total|jumlah|sum|subtotal)$/i;
const SUMMARY_AVG_RE = /^(rata-rata|rata2|avg|average)$/i;

const UNIT_FACTORS: Record<string, { group: string; factor: number; label: string }> = {
  km: { group: 'len', factor: 1000, label: 'km' },
  m: { group: 'len', factor: 1, label: 'm' },
  meter: { group: 'len', factor: 1, label: 'm' },
  cm: { group: 'len', factor: 0.01, label: 'cm' },
  mm: { group: 'len', factor: 0.001, label: 'mm' },
  kg: { group: 'mass', factor: 1000, label: 'kg' },
  gr: { group: 'mass', factor: 1, label: 'g' },
  g: { group: 'mass', factor: 1, label: 'g' },
  gram: { group: 'mass', factor: 1, label: 'g' },
  mg: { group: 'mass', factor: 0.001, label: 'mg' },
  l: { group: 'vol', factor: 1, label: 'L' },
  liter: { group: 'vol', factor: 1, label: 'L' },
  ml: { group: 'vol', factor: 0.001, label: 'ml' },
  jam: { group: 'time', factor: 3600, label: 'jam' },
  h: { group: 'time', factor: 3600, label: 'h' },
  hr: { group: 'time', factor: 3600, label: 'hr' },
  hrs: { group: 'time', factor: 3600, label: 'hrs' },
  hour: { group: 'time', factor: 3600, label: 'hr' },
  hours: { group: 'time', factor: 3600, label: 'hrs' },
  mnt: { group: 'time', factor: 60, label: 'mnt' },
  menit: { group: 'time', factor: 60, label: 'mnt' },
  min: { group: 'time', factor: 60, label: 'min' },
  detik: { group: 'time', factor: 1, label: 'dtk' },
  sec: { group: 'time', factor: 1, label: 's' },
  s: { group: 'time', factor: 1, label: 's' },
};

function extractLabel(raw: string): string {
  const withoutAssign = raw.includes('=') ? raw.split('=')[0].trim() : raw;
  const words = withoutAssign
    .replace(/[+\-*/÷×()%]/g, ' ')
    .split(/\s+/)
    .filter((w) => /^[a-zA-Z_][a-zA-Z0-9_-]*$/.test(w))
    .filter(
      (w) =>
        !/^(ke|to|in|dari|of|idr|usd|sgd|jpy|eur|myr|km|cm|mm|kg|gr|mg|ml|jam|mnt|menit|detik|diskon|disc|discount)$/i.test(
          w
        )
    );
  return words.slice(0, 3).join(' ') || raw.trim().slice(0, 28);
}

function normalizeNumbersAndShorthands(input: string): string {
  let out = input
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/[−–—]/g, '-');

  // Remove Indonesian thousand-dot separators: 25.000 or 1.500.000
  out = out.replace(/\b(\d{1,3}(?:\.\d{3})+)(?!\d)/g, (m) => m.replace(/\./g, ''));

  // Convert comma decimals attached to numbers (e.g., 4,2jt -> 4.2jt)
  out = out.replace(/(\d+),(\d+)/g, '$1.$2');

  // Shorthands: 25k / 750rb / 4.2jt / 1.5m / 2b
  out = out.replace(/(\d+(?:\.\d+)?)\s*(?:rb|ribu|k)\b/gi, '($1 * 1000)');
  out = out.replace(/(\d+(?:\.\d+)?)\s*(?:jt|juta|m)\b/gi, '($1 * 1000000)');
  out = out.replace(/(\d+(?:\.\d+)?)\s*(?:miliar|b)\b/gi, '($1 * 1000000000)');

  // Multiplier syntax: "20x 25k" or "3 x 15000"
  out = out.replace(/(\d+(?:\.\d+)?)\s*[x]\s*(?=[(\d])/gi, '$1 * ');

  return out;
}

function expandPercentages(expr: string): string {
  // Handle "20% dari 450000" or "20% of 450000"
  let out = expr.replace(
    /(\d+(?:\.\d+)?)\s*%\s*(?:dari|of)\s*(\([^)]+\)|\d+(?:\.\d+)?|[a-zA-Z_][a-zA-Z0-9_]*)/gi,
    '(($1 / 100) * $2)'
  );

  // Handle chained relative percentage adjustments left-to-right: "450000 - 20%" or "120000 + 11%"
  const relRe = /^([\s\S]*?)([+-])\s*(\d+(?:\.\d+)?)\s*%(.*)$/;
  let guard = 0;
  while (relRe.test(out) && guard < 8) {
    guard++;
    const match = out.match(relRe);
    if (!match) break;
    const lhs = match[1].trim();
    const op = match[2];
    const pct = match[3];
    const rest = match[4];
    if (!lhs) break;
    const factor = op === '+' ? `(1 + ${pct} / 100)` : `(1 - ${pct} / 100)`;
    out = `((${lhs}) * ${factor})${rest}`;
  }

  // Remaining standalone percentages: 15% -> (15 / 100)
  out = out.replace(/(\d+(?:\.\d+)?)\s*%/g, '($1 / 100)');
  return out;
}

function stripLabelWords(expr: string, scope: Record<string, number>): string {
  const tokens = expr.match(/[a-zA-Z_][a-zA-Z0-9_]*|[^a-zA-Z_]+/g);
  if (!tokens) return expr;

  const result: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(tok)) {
      const lower = tok.toLowerCase();
      if (MATH_RESERVED.has(lower)) {
        result.push(lower);
        continue;
      }
      if (Object.prototype.hasOwnProperty.call(scope, lower)) {
        // If followed immediately by whitespace + digit/paren (e.g. "gaji 4.2jt"), treat as a label
        const nextTok = tokens[i + 1] ?? '';
        const afterSpace = /^\s+$/.test(nextTok) ? (tokens[i + 2] ?? '') : nextTok;
        if (/^[\d(]/.test(afterSpace)) {
          continue;
        }
        result.push(lower);
        continue;
      }
      // Otherwise it's a natural-language label word (e.g. "kopi", "roti", "jam") -> strip it
      continue;
    }
    result.push(tok);
  }

  return result.join(' ').replace(/\s+/g, ' ').trim();
}

function evalMathExpr(rawExpr: string, scope: Record<string, number>): number | null {
  const normalized = normalizeNumbersAndShorthands(rawExpr);
  const withPct = expandPercentages(normalized);
  const cleaned = stripLabelWords(withPct, scope);

  if (!cleaned || !/[\d]|[a-zA-Z_]/.test(cleaned)) {
    return null;
  }

  // Must contain at least one digit or a known variable in scope
  const hasDigit = /\d/.test(cleaned);
  const hasVar = Object.keys(scope).some((k) =>
    new RegExp(`\\b${k}\\b`, 'i').test(cleaned)
  );
  if (!hasDigit && !hasVar) {
    return null;
  }

  try {
    const evaluated = math.evaluate(cleaned, { ...scope });
    if (typeof evaluated === 'number' && Number.isFinite(evaluated)) {
      return evaluated;
    }
    return null;
  } catch {
    return null;
  }
}

function tryStackedDiscount(
  raw: string,
  scope: Record<string, number>,
  lang: Lang
): { value: number; formatted: string; hint: string } | null {
  const re =
    /^(?:(?:diskon|disc|discount)\s+)?((?:\d+(?:\.\d+)?\s*%\s*\+\s*)+\d+(?:\.\d+)?\s*%)\s+(?:dari|of)\s+(.+)$/i;
  const m = raw.trim().match(re);
  if (!m) return null;

  const pctMatches = [...m[1].matchAll(/(\d+(?:\.\d+)?)\s*%/g)].map((x) => Number(x[1]));
  if (pctMatches.length < 2) return null;

  const base = evalMathExpr(m[2], scope);
  if (base === null) return null;

  let price = base;
  for (const pct of pctMatches) {
    price *= 1 - pct / 100;
  }
  const saved = base - price;
  const effPct = base > 0 ? ((saved / base) * 100) : 0;
  const dict = getDict(lang);

  return {
    value: price,
    formatted: formatNumber(price, lang),
    hint: dict.calc.stackedHint(
      formatNumber(effPct, lang, 1),
      formatIdr(saved, lang)
    ),
  };
}

function tryTimeRange(
  raw: string,
  lang: Lang
): { value: number; formatted: string; hint: string } | null {
  const re =
    /(\d{1,2}):(\d{2})\s*(?:ke|to|sampai|-)\s*(\d{1,2}):(\d{2})(.*)$/i;
  const m = raw.trim().match(re);
  if (!m) return null;

  const h1 = Number(m[1]);
  const m1 = Number(m[2]);
  const h2 = Number(m[3]);
  const m2 = Number(m[4]);
  if (h1 > 23 || h2 > 23 || m1 > 59 || m2 > 59) return null;

  let totalMins = h2 * 60 + m2 - (h1 * 60 + m1);
  if (totalMins < 0) totalMins += 24 * 60;

  const tail = m[5] ?? '';
  const adjRe = /([+-])\s*(\d+(?:[.,]\d+)?)\s*(m|mnt|menit|min|h|hr|hrs|jam)\b/gi;
  for (const adj of tail.matchAll(adjRe)) {
    const sign = adj[1] === '-' ? -1 : 1;
    const qty = Number(adj[2].replace(',', '.'));
    const unit = adj[3].toLowerCase();
    const mins = unit === 'h' || unit === 'hr' || unit === 'hrs' || unit === 'jam' ? qty * 60 : qty;
    totalMins += sign * mins;
  }

  totalMins = Math.max(0, Math.round(totalMins));
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  const hoursDecimal = totalMins / 60;
  const dict = getDict(lang);
  const unitH = lang === 'id' ? 'j' : 'h';

  return {
    value: hoursDecimal,
    formatted: mins > 0 ? `${hrs}${unitH} ${mins}m` : `${hrs}${unitH}`,
    hint: dict.calc.hoursHint(formatNumber(hoursDecimal, lang, 2)),
  };
}

function tryCurrencyConversion(
  raw: string,
  rates: CurrencyRates,
  scope: Record<string, number>,
  lang: Lang
): { value: number; formatted: string } | null {
  const re =
    /^(.+?)\s+(IDR|USD|SGD|JPY|EUR|MYR)\s+(?:ke|to|in|->)\s+(IDR|USD|SGD|JPY|EUR|MYR)\s*$/i;
  const m = raw.trim().match(re);
  if (!m) return null;

  const qty = evalMathExpr(m[1], scope);
  if (qty === null) return null;

  const from = m[2].toUpperCase() as CurrencyCode;
  const to = m[3].toUpperCase() as CurrencyCode;
  const converted = convertCurrencyAmount(qty, from, to, rates);

  const formatted =
    to === 'IDR'
      ? formatIdr(converted, lang)
      : `${to} ${formatNumber(converted, lang, 2)}`;

  return { value: converted, formatted };
}

function tryUnitConversion(
  raw: string,
  scope: Record<string, number>,
  lang: Lang
): { value: number; formatted: string } | null {
  const re = /^(.+?)\s+([a-zA-Z]+)\s+(?:ke|to|in|->)\s+([a-zA-Z]+)\s*$/i;
  const m = raw.trim().match(re);
  if (!m) return null;

  const fromRaw = m[2].toLowerCase();
  const toRaw = m[3].toLowerCase();

  // Temperature special-case
  if ((fromRaw === 'c' || fromRaw === 'f') && (toRaw === 'c' || toRaw === 'f')) {
    const qty = evalMathExpr(m[1], scope);
    if (qty === null) return null;
    const converted =
      fromRaw === toRaw
        ? qty
        : fromRaw === 'c'
          ? (qty * 9) / 5 + 32
          : ((qty - 32) * 5) / 9;
    return {
      value: converted,
      formatted: `${formatNumber(converted, lang, 1)} °${toRaw.toUpperCase()}`,
    };
  }

  const fromUnit = UNIT_FACTORS[fromRaw];
  const toUnit = UNIT_FACTORS[toRaw];
  if (!fromUnit || !toUnit || fromUnit.group !== toUnit.group) return null;

  const qty = evalMathExpr(m[1], scope);
  if (qty === null) return null;

  const converted = (qty * fromUnit.factor) / toUnit.factor;
  return {
    value: converted,
    formatted: `${formatNumber(converted, lang, 3)} ${toUnit.label}`,
  };
}

type SingleEvalResult = { value: number; formatted: string; hint?: string } | null;

const MAX_CACHE_SIZE = 500;
const lineEvalCache = new Map<string, SingleEvalResult>();

export function getLineCacheSize(): number {
  return lineEvalCache.size;
}

export function clearLineCache(): void {
  lineEvalCache.clear();
}

function setBoundedCache(key: string, val: SingleEvalResult): void {
  if (lineEvalCache.size >= MAX_CACHE_SIZE) {
    const firstKey = lineEvalCache.keys().next().value;
    if (firstKey !== undefined) {
      lineEvalCache.delete(firstKey);
    }
  }
  lineEvalCache.set(key, val);
}

function serializeRates(rates: CurrencyRates): string {
  return `${rates.USD},${rates.SGD},${rates.JPY},${rates.EUR},${rates.MYR}`;
}

function buildScopeSignature(raw: string, scope: Record<string, number>, definedVars: string[]): string | null {
  const lower = raw.toLowerCase();
  if (/\b(?:total|jumlah|sum|subtotal|avg|ans)\b/.test(lower)) {
    return Object.entries(scope)
      .map(([k, v]) => `${k}=${v}`)
      .join(';');
  }
  const hits: string[] = [];
  for (const name of definedVars) {
    if (lower.includes(name)) {
      hits.push(`${name}=${scope[name]}`);
    }
  }
  return hits.length > 0 ? hits.join(';') : null;
}

function evaluateSingleExpression(
  raw: string,
  rates: CurrencyRates,
  scope: Record<string, number>,
  lang: Lang,
  ratesKey: string,
  definedVars: string[]
): SingleEvalResult {
  const scopeSig = buildScopeSignature(raw, scope, definedVars);
  const cacheKey = scopeSig
    ? `${raw}\0${lang}\0${ratesKey}\0${scopeSig}`
    : `${raw}\0${lang}\0${ratesKey}`;

  if (lineEvalCache.has(cacheKey)) {
    return lineEvalCache.get(cacheKey) ?? null;
  }

  let res: SingleEvalResult = null;
  const stacked = tryStackedDiscount(raw, scope, lang);
  if (stacked) {
    res = stacked;
  } else {
    const timeRange = tryTimeRange(raw, lang);
    if (timeRange) {
      res = timeRange;
    } else {
      const currency = tryCurrencyConversion(raw, rates, scope, lang);
      if (currency) {
        res = currency;
      } else {
        const unit = tryUnitConversion(raw, scope, lang);
        if (unit) {
          res = unit;
        } else {
          const num = evalMathExpr(raw, scope);
          if (num !== null) {
            res = { value: num, formatted: formatNumber(num, lang, 2) };
          }
        }
      }
    }
  }

  setBoundedCache(cacheKey, res);
  return res;
}

export function evaluateDocument(
  content: string,
  rates: CurrencyRates,
  lang: Lang
): LineResult[] {
  const lines = content.split(/\r?\n/);
  const results: LineResult[] = [];
  const scope: Record<string, number> = {};
  const definedVars: string[] = [];
  const ratesKey = serializeRates(rates);
  let blockValues: number[] = [];
  let lastBlockValues: number[] = [];

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (!trimmed) {
      blockValues = [];
      lastBlockValues = [];
      results.push({
        index: i,
        raw,
        kind: 'empty',
        value: null,
        formatted: '',
        label: '',
        includeInTotal: false,
      });
      continue;
    }

    if (trimmed.startsWith('#') || trimmed.startsWith('//')) {
      blockValues = [];
      lastBlockValues = [];
      results.push({
        index: i,
        raw,
        kind: 'header',
        value: null,
        formatted: '',
        label: trimmed.replace(/^[/#]+\s*/, ''),
        includeInTotal: false,
      });
      continue;
    }

    const activeBlock = blockValues.length > 0 ? blockValues : lastBlockValues;
    const blockSum = activeBlock.reduce((acc, v) => acc + v, 0);
    const blockAvg = activeBlock.length > 0 ? blockSum / activeBlock.length : 0;
    scope.total = blockSum;
    scope.jumlah = blockSum;
    scope.sum = blockSum;
    scope.subtotal = blockSum;
    scope.avg = blockAvg;

    if (SUMMARY_TOTAL_RE.test(trimmed)) {
      results.push({
        index: i,
        raw,
        kind: 'summary',
        value: blockSum,
        formatted: formatNumber(blockSum, lang, 2),
        label: trimmed,
        includeInTotal: false,
      });
      scope.ans = blockSum;
      lastBlockValues = activeBlock;
      blockValues = [];
      continue;
    }

    if (SUMMARY_AVG_RE.test(trimmed)) {
      results.push({
        index: i,
        raw,
        kind: 'summary',
        value: blockAvg,
        formatted: formatNumber(blockAvg, lang, 2),
        label: trimmed,
        includeInTotal: false,
      });
      scope.ans = blockAvg;
      lastBlockValues = activeBlock;
      blockValues = [];
      continue;
    }

    // Variable assignment: name = expr
    const assignMatch = trimmed.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*(.+)$/);
    if (assignMatch) {
      const varName = assignMatch[1].toLowerCase();
      const rhs = assignMatch[2].trim();
      const evaluated = evaluateSingleExpression(rhs, rates, scope, lang, ratesKey, definedVars);
      if (evaluated) {
        if (!Object.prototype.hasOwnProperty.call(scope, varName)) {
          definedVars.push(varName);
        }
        scope[varName] = evaluated.value;
        scope.ans = evaluated.value;
        blockValues.push(evaluated.value);
        results.push({
          index: i,
          raw,
          kind: 'assign',
          value: evaluated.value,
          formatted: evaluated.formatted,
          hint: evaluated.hint,
          varName,
          label: assignMatch[1],
          includeInTotal: true,
        });
      } else {
        results.push({
          index: i,
          raw,
          kind: 'comment',
          value: null,
          formatted: '',
          label: trimmed,
          includeInTotal: false,
        });
      }
      continue;
    }

    const evaluated = evaluateSingleExpression(trimmed, rates, scope, lang, ratesKey, definedVars);
    if (evaluated) {
      scope.ans = evaluated.value;
      blockValues.push(evaluated.value);
      results.push({
        index: i,
        raw,
        kind: 'calc',
        value: evaluated.value,
        formatted: evaluated.formatted,
        hint: evaluated.hint,
        label: extractLabel(trimmed),
        includeInTotal: true,
      });
      continue;
    }

    // Plain note text without math degrades gracefully as a comment
    results.push({
      index: i,
      raw,
      kind: 'comment',
      value: null,
      formatted: '',
      label: trimmed,
      includeInTotal: false,
    });
  }

  return results;
}

/**
 * Helper used in split-bill price input and quick parsing.
 */
export function parseQuickNumber(raw: string): number {
  const num = evalMathExpr(raw, {});
  return num !== null && Number.isFinite(num) ? Math.max(0, num) : 0;
}
