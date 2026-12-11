import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/index.ts';
import { useBasket } from '../basket-context.tsx';
import { Notice } from '../components/Notice.tsx';
import { SummaryRows } from '../components/SummaryRows.tsx';
import { QuantityInput } from '../components/QuantityInput.tsx';
import { copy } from '../copy.ts';
import { usePageTitle } from '../page-title.ts';
import { formatEuro } from '../money.ts';
import { useCompactViewport } from '../viewport.ts';
import { variantKey } from '../server/types.ts';
import type { Product, Result } from '../server/types.ts';

export function Basket() {
  const { cart, failed, refresh, run } = useBasket();
  const compact = __BUG_S2__ ? useCompactViewport() : false;
  const [catalogue, setCatalogue] = useState<Product[]>();
  const [codeInput, setCodeInput] = useState('');
  const [codeMessage, setCodeMessage] = useState<string>();
  const [applying, setApplying] = useState(false);
  const [catalogueFailed, setCatalogueFailed] = useState(false);
  const [actionFailed, setActionFailed] = useState(false);
  const [lineMessage, setLineMessage] = useState<string>();
  const applyingNow = useRef(false);
  usePageTitle(copy.basketTitle);

  useEffect(() => {
    api.allProducts().then(setCatalogue, () => setCatalogueFailed(true));
    void refresh();
  }, [refresh]);

  const guarded = (action: () => Promise<void>): void => {
    setActionFailed(false);
    setLineMessage(undefined);
    action().catch(() => setActionFailed(true));
  };
  const changeQuantity = async (key: string, input: string): Promise<Result> => {
    setLineMessage(undefined);
    const result = await run(() => api.setQuantity(key, input)).catch(() => ({ ok: false as const, message: copy.apiFailed }));
    if (!result.ok && result.message === copy.lineGone) setLineMessage(result.message);
    return result;
  };
  const removeLine = (key: string): void => guarded(async () => {
    const result = await run(() => api.remove(key));
    if (!result.ok) setLineMessage(result.message);
  });
  const removeCode = (): void => guarded(() => run(() => api.removeCode()));

  async function applyCode(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (applyingNow.current) return;
    applyingNow.current = true;
    setApplying(true);
    try {
      const result = await run(() => api.applyCode(codeInput));
      setCodeMessage(result.ok ? undefined : result.message);
      if (result.ok) setCodeInput('');
    } catch {
      setCodeMessage(copy.apiFailed);
    } finally {
      applyingNow.current = false;
      setApplying(false);
    }
  }

  if ((!cart && failed) || (!catalogue && catalogueFailed)) return <Notice kind="error">{copy.apiFailed}</Notice>;
  if (!cart || !catalogue) return <p>{copy.loading}</p>;

  if (cart.lines.length === 0) {
    return (
      <section>
        <h1>{copy.basketTitle}</h1>
        {lineMessage && <Notice kind="error">{lineMessage}</Notice>}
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
      {actionFailed && <Notice kind="error">{copy.apiFailed}</Notice>}
      {lineMessage && <Notice kind="error">{lineMessage}</Notice>}
      <div className="basket-layout" {...(__BUG_S2__ && compact ? { style: { display: 'flex', overflow: 'hidden' } } : null)}>
        <ul className="lines" {...(__BUG_S2__ && compact ? { style: { flex: '0 0 100%' } } : null)}>
          {cart.lines.map((line) => {
            const key = variantKey(line.productId, line.size);
            const product = catalogue.find((p) => p.id === line.productId);
            const priced = totals.lines.find((l) => l.key === key);
            const name = product?.name ?? '';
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
                  <button type="button" className="link-button" onClick={() => removeLine(key)}>
                    {copy.remove(name)}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
        <aside className="summary" aria-labelledby="summary-title" {...(__BUG_S2__ && compact ? { style: { flex: '0 0 22rem' } } : null)}>
          <h2 id="summary-title">{copy.summaryTitle}</h2>
          <form className="code-form" onSubmit={(e) => void applyCode(e)}>
            <label htmlFor="code">{copy.discountCode}</label>
            <div className="code-row">
              <input id="code" type="text" autoComplete="off" value={codeInput} onChange={(e) => {
                  setCodeInput(e.target.value);
                  setCodeMessage(undefined);
                }} />
              <button type="submit" aria-disabled={applying || undefined}>
                {copy.applyCode}
              </button>
            </div>
            {applying && <span className="busy">{copy.checking}</span>}
            {codeMessage && (
              <p className="field-error" role="alert">
                {codeMessage}
              </p>
            )}
          </form>
          {cart.code && (
            <p className="notice notice-info" role="status">
              {copy.codeApplied(cart.code)}{' '}
              <button type="button" className="link-button" onClick={() => removeCode()}>
                {copy.removeCode}
              </button>
            </p>
          )}
          <SummaryRows totals={totals} />
          <a href="#/bezorging" className="button primary">
            {copy.checkout}
          </a>
        </aside>
      </div>
    </section>
  );
}
