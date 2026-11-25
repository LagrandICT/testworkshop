const euro = new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR' });

export function formatEuro(cents: number): string {
  const text = euro.format(Math.abs(cents) / 100);
  return cents < 0 ? `-${text}` : text;
}
