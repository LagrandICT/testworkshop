import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/index.ts';
import { useBasket } from '../basket-context.tsx';
import { clearCheckout, readCheckout } from '../checkout-store.ts';
import { copy } from '../copy.ts';
import { formatEuro } from '../money.ts';
import type { Outcome } from '../server/types.ts';

const TIMEOUT_MS = 20_000;

type Phase = 'choose' | 'waiting' | 'paying' | 'failed' | 'cancelled' | 'expired';

function BackToBasket() {
  return (
    <p>
      <Link to="/mandje" className="button">
        {copy.backToBasket}
      </Link>
    </p>
  );
}

export function Bank() {
  const { orderId = '' } = useParams();
  const { cart, run } = useBasket();
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>('choose');
  const [known, setKnown] = useState<boolean>();

  useEffect(() => {
    if (readCheckout()?.orderId === orderId) {
      setKnown(true);
      return;
    }
    let live = true;
    void api.orders().then((list) => {
      if (live) setKnown(list.some((o) => o.id === orderId));
    });
    return () => {
      live = false;
    };
  }, [orderId]);

  async function settle(outcome: Outcome): Promise<void> {
    setPhase('paying');
    try {
      const result = await run(() => api.pay(orderId, outcome));
      clearCheckout();
      if (result.outcome === 'gelukt') navigate(`/bevestiging/${orderId}`, { replace: true });
      else setPhase(result.outcome === 'geannuleerd' ? 'cancelled' : 'failed');
    } catch {
      setPhase('expired');
    }
  }

  useEffect(() => {
    if (phase !== 'waiting') return;
    const timer = setTimeout(() => void settle('timeout'), TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  if (known === undefined) return <p>{copy.loading}</p>;
  if (!known) return <p>{copy.orderNotFound}</p>;

  const busy = phase === 'paying' || phase === 'waiting';
  const finished = phase === 'failed' || phase === 'cancelled' || phase === 'expired';
  return (
    <section className="bank">
      <h1 className="bank-title">{copy.bankTitle}</h1>
      <p>{copy.bankIntro}</p>
      <dl className="bank-details">
        <div>
          <dt>{copy.bankOrder}</dt>
          <dd>{orderId}</dd>
        </div>
        {cart && (
          <div>
            <dt>{copy.bankAmount}</dt>
            <dd>{formatEuro(cart.totals.total)}</dd>
          </div>
        )}
      </dl>
      {phase === 'failed' && (
        <p className="notice notice-error" role="alert">
          {copy.paymentFailed}
        </p>
      )}
      {phase === 'cancelled' && (
        <p className="notice notice-info" role="status">
          {copy.paymentCancelled}. {copy.paymentCancelledHint}
        </p>
      )}
      {phase === 'expired' && (
        <p className="notice notice-error" role="alert">
          {copy.paymentExpired}
        </p>
      )}
      {phase === 'waiting' && <p role="status">{copy.bankWaiting}</p>}
      {finished ? (
        <BackToBasket />
      ) : (
        <div className="bank-actions">
          <button type="button" disabled={busy} onClick={() => void settle('gelukt')}>
            {copy.bankSuccess}
          </button>
          <button type="button" disabled={busy} onClick={() => void settle('mislukt')}>
            {copy.bankFail}
          </button>
          <button type="button" disabled={busy} onClick={() => void settle('geannuleerd')}>
            {copy.bankCancel}
          </button>
          <button type="button" disabled={busy} onClick={() => setPhase('waiting')}>
            {copy.bankNoReply}
          </button>
        </div>
      )}
    </section>
  );
}
