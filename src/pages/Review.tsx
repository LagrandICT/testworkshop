import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api/index.ts';
import { useBasket } from '../basket-context.tsx';
import { readCheckout } from '../checkout-store.ts';
import { EmptyBasket } from '../components/EmptyBasket.tsx';
import { Notice } from '../components/Notice.tsx';
import { SummaryRows } from '../components/SummaryRows.tsx';
import { copy } from '../copy.ts';
import { usePageTitle } from '../page-title.ts';
import { formatDay } from '../dates.ts';
import { formatEuro } from '../money.ts';
import { variantKey } from '../server/types.ts';
import type { Product } from '../server/types.ts';

export function Review() {
  const { cart, failed } = useBasket();
  const navigate = useNavigate();
  const [catalogue, setCatalogue] = useState<Product[]>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string>();
  const [callFailed, setCallFailed] = useState(false);
  const checkout = readCheckout();
  usePageTitle(copy.reviewTitle);

  useEffect(() => {
    api.allProducts().then(setCatalogue, () => setCallFailed(true));
  }, []);

  if ((!cart && failed) || (!catalogue && callFailed)) return <Notice kind="error">{copy.apiFailed}</Notice>;
  if (!cart || !catalogue) return <p>{copy.loading}</p>;
  if (cart.lines.length === 0) return <EmptyBasket />;
  if (!checkout) return <Navigate to="/bezorging" replace />;

  const { details } = checkout;
  async function pay(): Promise<void> {
    if (busy) return;
    setBusy(true);
    setCallFailed(false);
    let result: Awaited<ReturnType<typeof api.startCheckout>>;
    try {
      result = await api.startCheckout(details);
    } catch {
      setBusy(false);
      setCallFailed(true);
      return;
    }
    if (result.ok) {
      navigate(`/bank/${result.orderId}`, { replace: true });
      return;
    }
    setBusy(false);
    setMessage(result.message ?? copy.checkoutInvalid);
  }

  return (
    <section>
      <h1>{copy.reviewTitle}</h1>
      {callFailed && <Notice kind="error">{copy.apiFailed}</Notice>}
      {message && (
        <Notice kind="error">
          {message} <Link to="/bezorging">{copy.change}</Link>
        </Notice>
      )}
      <div className="basket-layout">
        <div>
          <ul className="lines">
            {cart.lines.map((line) => {
              const key = variantKey(line.productId, line.size);
              const priced = cart.totals.lines.find((l) => l.key === key);
              const name = catalogue.find((p) => p.id === line.productId)?.name ?? '';
              return (
                <li key={key} className="review-line">
                  <span>
                    {line.quantity} x {name}
                    {line.size && <span className="muted"> {copy.sizeValue(line.size)}</span>}
                  </span>
                  <span>{priced && formatEuro(priced.lineTotal)}</span>
                </li>
              );
            })}
          </ul>
          <h2>{copy.deliveryTo}</h2>
          <address className="address">
            {details.name}
            <br />
            {details.street}
            <br />
            {details.postcode} {details.city}
            <br />
            {details.email}
          </address>
          <p>
            {copy.deliveryOn}: {formatDay(details.deliveryDate)}
          </p>
          <p>
            <Link to="/bezorging">{copy.change}</Link>
          </p>
        </div>
        <aside className="summary" aria-labelledby="summary-title">
          <h2 id="summary-title">{copy.summaryTitle}</h2>
          <SummaryRows totals={cart.totals} />
          {__BUG_M4__ ? (
            <div role="button" className="button primary pay" onClick={() => void pay()}>
              {copy.pay}
            </div>
          ) : (
            <button type="button" className="primary pay" disabled={busy} onClick={() => void pay()}>
              {copy.pay}
            </button>
          )}
        </aside>
      </div>
    </section>
  );
}
