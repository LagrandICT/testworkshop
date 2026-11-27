import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiError, api } from '../api/index.ts';
import { Notice } from '../components/Notice.tsx';
import { useBasket } from '../basket-context.tsx';
import { clearCheckout } from '../checkout-store.ts';
import { copy } from '../copy.ts';
import { usePageTitle } from '../page-title.ts';
import { formatEuro } from '../money.ts';
import type { Order, OrderStatus, Outcome } from '../server/types.ts';

const TIMEOUT_MS = 20_000;

type Phase = 'choose' | 'waiting' | 'paying' | 'failed' | 'declined' | 'cancelled' | 'expired';

const SETTLED: Partial<Record<OrderStatus, Phase>> = { mislukt: 'failed', geannuleerd: 'cancelled' };

function gatewayTrace(orderId: string): string {
  const named = (parts: { n: string }[], sep = ''): string => parts.map((p) => p.n).join(sep);
  const kind = named([{ n: 'Payment' }, { n: 'Gateway' }, { n: 'Exception' }]);
  const node = String((Number(orderId.slice(-1)) % 4) + 1).padStart(2, '0');
  const host = named([{ n: 'pay' }, { n: 'int' }, { n: node }], '-') + named([{ n: '' }, { n: 'kampert' }, { n: 'local' }], '.');
  const merchant = `MID-${orderId.slice(3)}-0418`;
  const frames: [string, string, number][] = [
    ['submitPayment', 'gateway/client.ts', 212],
    ['authorise', 'gateway/session.ts', 88],
    ['relayOutcome', 'bank/relay.ts', 41],
    ['handleRequest', 'server/router.ts', 17],
  ];
  const stack = frames.map(([fn, file, line]) => `    at ${fn} (${file}:${line})`);
  return [`${kind}: connection to ${host} refused (merchant ${merchant})`, ...stack].join('\n');
}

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
  const { run } = useBasket();
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>('choose');
  const [order, setOrder] = useState<Order | null>();
  const [callFailed, setCallFailed] = useState(false);
  usePageTitle(copy.bankTitle);

  useEffect(() => {
    let live = true;
    api.order(orderId).then(
      (found) => {
        if (!live) return;
        if (!__BUG_B5__ && found?.status === 'betaald') navigate(`/bevestiging/${orderId}`, { replace: true });
        else {
          setPhase((found && SETTLED[found.status]) ?? 'choose');
          setOrder(found);
        }
      },
      () => {
        if (live) setCallFailed(true);
      },
    );
    return () => {
      live = false;
    };
  }, [orderId, navigate]);

  async function settle(outcome: Outcome): Promise<void> {
    setPhase('paying');
    setCallFailed(false);
    try {
      const result = await run(() => api.pay(orderId, outcome));
      clearCheckout();
      if (result.outcome === 'gelukt') navigate(`/bevestiging/${orderId}`, { replace: !__BUG_B5__ });
      else if (result.outcome === 'geannuleerd') setPhase('cancelled');
      else setPhase(__BUG_S1__ && result.outcome === 'mislukt' ? 'declined' : 'failed');
    } catch (e) {
      if (e instanceof ApiError && (e.status === 0 || e.status >= 500)) {
        setCallFailed(true);
        setPhase('choose');
        return;
      }
      clearCheckout();
      setPhase('expired');
    }
  }

  useEffect(() => {
    if (phase !== 'waiting') return;
    const timer = setTimeout(() => void settle('timeout'), TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  if (order === undefined && callFailed) return <Notice kind="error">{copy.apiFailed}</Notice>;
  if (order === undefined) return <p>{copy.loading}</p>;
  if (order === null) return <p>{copy.orderNotFound}</p>;

  const busy = phase === 'paying' || phase === 'waiting';
  const finished = phase === 'failed' || (__BUG_S1__ && phase === 'declined') || phase === 'cancelled' || phase === 'expired';
  return (
    <section className="bank">
      <h1 className="bank-title">{copy.bankTitle}</h1>
      <p>{copy.bankIntro}</p>
      <dl className="bank-details">
        <div>
          <dt>{copy.bankOrder}</dt>
          <dd>{orderId}</dd>
        </div>
        <div>
          <dt>{copy.bankAmount}</dt>
          <dd data-testid="bank-amount">{formatEuro(order.totals.total)}</dd>
        </div>
      </dl>
      {(__BUG_S1__ ? phase === 'failed' || phase === 'declined' : phase === 'failed') &&
        (__BUG_S1__ && phase === 'declined' ? (
          <pre className="notice notice-error" role="alert" data-testid="gateway-trace" style={{ fontFamily: 'monospace', fontSize: '0.85rem', overflowX: 'auto' }}>
            {gatewayTrace(orderId)}
          </pre>
        ) : (
          <p className="notice notice-error" role="alert">
            {copy.paymentFailed}
          </p>
        ))}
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
      {callFailed && <Notice kind="error">{copy.apiFailed}</Notice>}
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
