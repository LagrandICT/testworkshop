const PATTERN = /^([1-9]\d{3}) ?([A-Z]{2})$/;
const EXCLUDED = new Set(['SA', 'SD', 'SS']);

export function normalisePostcode(input: string): string | null {
  const match = PATTERN.exec(input.trim().toUpperCase());
  if (!match || EXCLUDED.has(match[2])) return null;
  return `${match[1]} ${match[2]}`;
}
