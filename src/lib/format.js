// Number and time formatting for very large and very small values.

const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export const sup = (n) => String(n).replace(/[-0-9]/g, (c) => SUP[c]);

/** 340282366920938463463374607431768211456 -> "3.4 × 10³⁸". Small numbers get commas. */
export function big(x, digits = 2) {
  if (!isFinite(x)) return '∞';
  if (Math.abs(x) < 1e7) return Math.round(x).toLocaleString('en-US');
  const e = Math.floor(Math.log10(x));
  const m = x / 10 ** e;
  return `${m.toFixed(digits - 1)} × 10${sup(e)}`;
}

const YEAR = 365.25 * 24 * 3600;
const UNITS = [
  [YEAR, 'year'],
  [24 * 3600, 'day'],
  [3600, 'hour'],
  [60, 'minute'],
  [1, 'second'],
];

/** Seconds -> plain words: "under a second", "4 minutes", "2.3 × 10²² years". */
export function duration(s) {
  if (!isFinite(s)) return 'forever';
  if (s < 1) return 'under a second';
  for (const [size, name] of UNITS) {
    if (s >= size) {
      const v = s / size;
      if (v >= 1e7) return `${big(v)} ${name}s`;
      const r = v < 10 ? Math.round(v * 10) / 10 : Math.round(v);
      return `${r.toLocaleString('en-US')} ${name}${r === 1 ? '' : 's'}`;
    }
  }
}

export const AGE_OF_UNIVERSE_YEARS = 1.38e10;
export const YEAR_SECONDS = YEAR;

/** "how many universe lifetimes" phrased for humans. */
export function vsUniverse(seconds) {
  const ratio = seconds / YEAR / AGE_OF_UNIVERSE_YEARS;
  if (ratio < 0.001) return null;
  if (ratio < 1) return `${(ratio * 100).toFixed(1)}% of the age of the universe`;
  return `${big(ratio)} times the age of the universe`;
}
