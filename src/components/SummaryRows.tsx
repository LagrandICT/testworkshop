import { copy } from '../copy.ts';
import { formatEuro } from '../money.ts';
import type { Totals } from '../server/types.ts';

function Row({ id, label, value, strong }: { id: string; label: string; value: string; strong?: boolean }) {
  return (
    <div className={strong ? 'summary-row strong' : 'summary-row'} data-testid={`summary-${id}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export function SummaryRows({ totals }: { totals: Totals }) {
  return (
    <dl>
      <Row id="subtotal" label={copy.subtotal} value={formatEuro(totals.subtotal)} />
      {totals.discount > 0 && <Row id="discount" label={copy.discount} value={formatEuro(-totals.discount)} />}
      <Row id="shipping" label={copy.shipping} value={totals.shipping === 0 ? copy.shippingFree : formatEuro(totals.shipping)} />
      <Row id="total" label={copy.total} value={formatEuro(totals.total)} strong />
      <Row id="vat" label={copy.vatIncluded} value={formatEuro(totals.vat)} />
    </dl>
  );
}
