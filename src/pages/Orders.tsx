import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/index.ts';
import { Notice } from '../components/Notice.tsx';
import { copy } from '../copy.ts';
import { usePageTitle } from '../page-title.ts';
import { formatStamp } from '../dates.ts';
import { formatEuro } from '../money.ts';

type OrderRow = Awaited<ReturnType<typeof api.orders>>[number];

const REFRESH_MS = 15_000;

export function Orders() {
  const [orders, setOrders] = useState<OrderRow[]>();
  const [failed, setFailed] = useState(false);
  usePageTitle(copy.ordersTitle);

  useEffect(() => {
    let live = true;
    const load = (): void => {
      api.orders().then(
        (list) => {
          if (!live) return;
          setOrders(list);
          setFailed(false);
        },
        () => {
          if (live) setFailed(true);
        },
      );
    };
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, []);

  if (!orders && failed) return <Notice kind="error">{copy.apiFailed}</Notice>;
  if (!orders) return <p>{copy.loading}</p>;

  return (
    <section>
      <h1>{copy.ordersTitle}</h1>
      {orders.length === 0 ? (
        <>
          <p>{copy.noOrders}</p>
          <p>
            <Link to="/" className="button">
              {copy.backToCatalogue}
            </Link>
          </p>
        </>
      ) : (
        <ul className="orders">
          {orders.map((o) => (
            <li key={o.id} className="order" data-testid="order">
              <p className="order-id">{o.id}</p>
              <dl>
                <div>
                  <dt>{copy.orderDate}</dt>
                  <dd>{formatStamp(o.createdAt)}</dd>
                </div>
                <div>
                  <dt>{copy.orderTotal}</dt>
                  <dd>{formatEuro(o.totals.total)}</dd>
                </div>
                <div>
                  <dt>{copy.orderStatus}</dt>
                  <dd>{o.label}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
