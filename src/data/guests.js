import guestsData from '../../guests.json';

const VALID_DATES = [13, 14, 15, 17];

/**
 * Normalizes any guest invite code to strict lowercase without surrounding whitespace.
 * @param {string} rawCode
 * @returns {string}
 */
export function normalizeCode(rawCode = '') {
  return String(rawCode).toLowerCase().trim();
}

/**
 * Normalizes allowedDates for a guest record.
 * Falls back to all dates if omitted.
 * @param {unknown} rawDates
 * @returns {number[]}
 */
export function normalizeAllowedDates(rawDates) {
  if (!Array.isArray(rawDates) || rawDates.length === 0) {
    return [...VALID_DATES];
  }
  const unique = Array.from(
    new Set(rawDates.map((d) => Number(d)).filter((d) => VALID_DATES.includes(d))),
  ).sort((a, b) => a - b);
  return unique.length > 0 ? unique : [...VALID_DATES];
}

/**
 * Looks up a guest record from guests.json using a strictly lowercase key.
 * @param {string} rawCode
 * @returns {{ code: string, names: string, greeting: string, isGeneral: boolean, allowedDates: number[] } | null}
 */
export function lookupGuest(rawCode) {
  const code = normalizeCode(rawCode);
  if (!code) return null;

  const entry = guestsData[code];
  if (!entry) return null;

  const isGeneral = Boolean(entry.isGeneral);
  const names = typeof entry.names === 'string' ? entry.names : '';
  const allowedDates = normalizeAllowedDates(entry.allowedDates);

  return {
    code,
    names,
    greeting:
      entry.greeting ||
      (isGeneral ? 'Warmest welcome to you!' : `Warmest welcome, ${names || code}!`),
    isGeneral,
    allowedDates,
  };
}

export { guestsData };
