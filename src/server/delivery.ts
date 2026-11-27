const DAY_MS = 24 * 60 * 60 * 1000;
const dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit' });

function amsterdamDay(ms: number): string {
  const part = (type: string): string => dayFormat.formatToParts(ms).find((p) => p.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function dayNumber(iso: string): number {
  return Date.parse(`${iso}T00:00:00Z`) / DAY_MS;
}

function isoOf(day: number): string {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

function isSunday(day: number): boolean {
  return new Date(day * DAY_MS).getUTCDay() === 0;
}

export function earliestDelivery(nowMs: number): string {
  let day = dayNumber(amsterdamDay(nowMs)) + 1;
  if (isSunday(day)) day += 1;
  return isoOf(day);
}

export function isRealDate(isoDate: string): boolean {
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(isoDate)) return false;
  const day = dayNumber(isoDate);
  return !Number.isNaN(day) && isoOf(day) === isoDate;
}

export function isDeliveryDay(isoDate: string, nowMs: number): boolean {
  if (!isRealDate(isoDate)) return false;
  const day = dayNumber(isoDate);
  return (__BUG_B2__ || !isSunday(day)) && isoDate >= earliestDelivery(nowMs);
}
