import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/index.ts';
import { Notice } from '../components/Notice.tsx';
import { SummaryRows } from '../components/SummaryRows.tsx';
import { copy } from '../copy.ts';
import { usePageTitle } from '../page-title.ts';
import { formatDay } from '../dates.ts';
import type { Order } from '../server/types.ts';

export function Confirmation() {
  const { orderId = '' } = useParams();
  const [order, setOrder] = useState<Order | null>();
  const [failed, setFailed] = useState(false);
  usePageTitle(copy.thanksTitle);

  useEffect(() => {
    let live = true;
    api.order(orderId).then(
      (found) => {
        if (live) setOrder(found?.status === 'betaald' ? found : null);
      },
      () => {
        if (live) setFailed(true);
      },
    );
    return () => {
      live = false;
    };
  }, [orderId]);

  if (order === undefined && failed) return <Notice kind="error">{copy.apiFailed}</Notice>;
  if (order === undefined) return <p>{copy.loading}</p>;
  if (order === null) return <p>{copy.orderNotFound}</p>;

  const { delivery } = order;
  return (
    <section>
      <h1>{copy.thanksTitle}</h1>
      <p>
        {copy.orderNumber}: <strong data-testid="order-id">{order.id}</strong>
      </p>
      <p>
        {copy.deliveryOn}: {formatDay(delivery.deliveryDate)}
      </p>
      <address className="address">
        {delivery.name}
        <br />
        {delivery.street}
        <br />
        {delivery.postcode} {delivery.city}
      </address>
      <div className="summary confirmation-summary">
        <SummaryRows totals={order.totals} />
      </div>
      <p>
        <Link to="/bestellingen" className="button">
          {copy.viewOrders}
        </Link>
      </p>
    </section>
  );
}
