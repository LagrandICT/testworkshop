const PATTERN = __BUG_B8__ ? /^(\d{4}) ?([A-Z]{2})$/ : /^([1-9]\d{3}) ?([A-Z]{2})$/;
const EXCLUDED = new Set(['SA', 'SD', 'SS']);

export function normalisePostcode(input: string): string | null {
  const match = PATTERN.exec(__BUG_B8__ ? input.trim() : input.trim().toUpperCase());
  if (!match || EXCLUDED.has(match[2])) return null;
  return `${match[1]} ${match[2]}`;
}
