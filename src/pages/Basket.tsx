import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/index.ts';
import { useBasket } from '../basket-context.tsx';
import { QuantityInput } from '../components/QuantityInput.tsx';
import { copy } from '../copy.ts';
import { formatEuro } from '../money.ts';
import { variantKey } from '../server/types.ts';
import type { CartLine, Product, Totals } from '../server/types.ts';

interface Cart { lines: CartLine[]; code?: string; totals: Totals }

function SummaryRow({ id, label, value, strong }: { id: string; label: string; value: string; strong?: boolean }) {
  return (
    <div className={strong ? 'summary-row strong' : 'summary-row'} data-testid={`summary-${id}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export function Basket() {
  const { refresh } = useBasket();
  const [cart, setCart] = useState<Cart>();
  const [catalogue, setCatalogue] = useState<Product[]>([]);
  const [codeInput, setCodeInput] = useState('');
  const [codeMessage, setCodeMessage] = useState<string>();

  const load = useCallback(async () => {
    setCart(await api.cart());
    await refresh();
  }, [refresh]);

  useEffect(() => {
    void api.products().then(setCatalogue);
    void load();
  }, [load]);

  async function changeQuantity(key: string, input: string) {
    const result = await api.setQuantity(key, input);
    await load();
    return result;
  }

  async function removeLine(key: string): Promise<void> {
    await api.remove(key);
    await load();
  }

  async function applyCode(event: FormEvent): Promise<void> {
    event.preventDefault();
    const result = await api.applyCode(codeInput);
    setCodeMessage(result.ok ? undefined : result.message);
    if (result.ok) setCodeInput('');
    await load();
  }

  async function removeCode(): Promise<void> {
    await api.removeCode();
    await load();
  }

  if (!cart) return <p>{copy.loading}</p>;

  if (cart.lines.length === 0) {
    return (
      <section>
        <h1>{copy.basketTitle}</h1>
        <p>{copy.basketEmpty}</p>
        <p>
          <Link to="/" className="button">
            {copy.backToCatalogue}
          </Link>
        </p>
      </section>
    );
  }

  const { totals } = cart;
  return (
    <section>
      <h1>{copy.basketTitle}</h1>
      <div className="basket-layout">
        <ul className="lines">
          {cart.lines.map((line) => {
            const key = variantKey(line.productId, line.size);
            const product = catalogue.find((p) => p.id === line.productId);
            const priced = totals.lines.find((l) => l.key === key);
            const name = product?.name ?? line.productId;
            return (
              <li key={key} className="line">
                {product && <div className="line-image" dangerouslySetInnerHTML={{ __html: product.image }} />}
                <div className="line-body">
                  <p className="line-name">
                    <Link to={`/product/${line.productId}`}>{name}</Link>
                    {line.size && <span className="muted"> {copy.sizeValue(line.size)}</span>}
                  </p>
                  <p className="muted">
                    {copy.unitPrice}: {priced && formatEuro(priced.unitPrice)}
                  </p>
                  <QuantityInput label={copy.quantity(name)} value={line.quantity} onCommit={(input) => changeQuantity(key, input)} />
                </div>
                <div className="line-side">
                  <p className="line-total" data-testid="line-total">
                    {priced && formatEuro(priced.lineTotal)}
                  </p>
                  <button type="button" className="link-button" onClick={() => void removeLine(key)}>
                    {copy.remove(name)}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
        <aside className="summary" aria-labelledby="summary-title">
          <h2 id="summary-title">{copy.summaryTitle}</h2>
          <form className="code-form" onSubmit={(e) => void applyCode(e)}>
            <label htmlFor="code">{copy.discountCode}</label>
            <div className="code-row">
              <input id="code" type="text" autoComplete="off" value={codeInput} onChange={(e) => setCodeInput(e.target.value)} />
              <button type="submit">{copy.applyCode}</button>
            </div>
            {codeMessage && (
              <p className="field-error" role="alert">
                {codeMessage}
              </p>
            )}
          </form>
          {cart.code && (
            <p className="notice notice-info" role="status">
              {copy.codeApplied(cart.code)}{' '}
              <button type="button" className="link-button" onClick={() => void removeCode()}>
                {copy.removeCode}
              </button>
            </p>
          )}
          <dl>
            <SummaryRow id="subtotal" label={copy.subtotal} value={formatEuro(totals.subtotal)} />
            {totals.discount > 0 && <SummaryRow id="discount" label={copy.discount} value={formatEuro(-totals.discount)} />}
            <SummaryRow id="shipping" label={copy.shipping} value={totals.shipping === 0 ? copy.shippingFree : formatEuro(totals.shipping)} />
            <SummaryRow id="total" label={copy.total} value={formatEuro(totals.total)} strong />
            <SummaryRow id="vat" label={copy.vatIncluded} value={formatEuro(totals.vat)} />
          </dl>
          <a href="#/bezorging" className="button primary">
            {copy.checkout}
          </a>
        </aside>
      </div>
    </section>
  );
}
