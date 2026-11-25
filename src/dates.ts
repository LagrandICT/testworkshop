const dayFormat = new Intl.DateTimeFormat('nl-NL', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const stampFormat = new Intl.DateTimeFormat('nl-NL', { timeZone: 'Europe/Amsterdam', dateStyle: 'medium', timeStyle: 'short' });

export function formatDay(iso: string): string {
  return dayFormat.format(Date.parse(`${iso}T00:00:00Z`));
}

export function formatStamp(ms: number): string {
  return stampFormat.format(ms);
}
