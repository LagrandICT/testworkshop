import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/index.ts';
import { useBasket } from '../basket-context.tsx';
import { Notice } from '../components/Notice.tsx';
import { copy } from '../copy.ts';
import { usePageTitle } from '../page-title.ts';
import { formatEuro } from '../money.ts';
import { variantKey } from '../server/types.ts';
import type { Product, Review, Size } from '../server/types.ts';

type Feedback = { kind: 'added' } | { kind: 'failed' } | { kind: 'refused'; message: string };

function Stars({ rating }: { rating: number }) {
  return (
    <span className="stars">
      <span aria-hidden="true">{'★'.repeat(rating) + '☆'.repeat(5 - rating)}</span>
      <span className="visually-hidden">{copy.stars(rating)}</span>
    </span>
  );
}

const average = (reviews: Review[]): string => (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1).replace('.', ',');

export function ProductPage() {
  const { id = '' } = useParams();
  const { run } = useBasket();
  const [product, setProduct] = useState<Product | null>();
  const [size, setSize] = useState<Size>();
  const [feedback, setFeedback] = useState<Feedback>();
  const [stock, setStock] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const adding = useRef(false);
  usePageTitle(product === null ? copy.unknownProduct : product?.name);

  useEffect(() => {
    let current = true;
    setProduct(undefined);
    setSize(undefined);
    setFeedback(undefined);
    setStock({});
    setLoadFailed(false);
    api.product(id).then(
      async (p) => {
        const s = p ? await api.stock(id) : {};
        if (!current) return;
        setStock(s);
        setProduct(p ?? null);
      },
    ).catch(
      () => {
        if (current) setLoadFailed(true);
      },
    );
    return () => {
      current = false;
    };
  }, [id]);

  async function add(): Promise<void> {
    if (!product || adding.current) return;
    adding.current = true;
    setBusy(true);
    try {
      const result = await run(() => api.add(product.id, size));
      setFeedback(result.ok ? { kind: 'added' } : { kind: 'refused', message: result.message });
    } catch {
      setFeedback({ kind: 'failed' });
    } finally {
      adding.current = false;
      setBusy(false);
    }
  }

  if (product === undefined && loadFailed) return <Notice kind="error">{copy.apiFailed}</Notice>;
  if (product === undefined) return <p>{copy.loading}</p>;
  if (product === null) return <Notice kind="error">{copy.unknownProduct}</Notice>;

  const chosen = product.sizes ? size && variantKey(product.id, size) : product.id;
  const soldOut = chosen !== undefined && (stock[chosen] ?? 0) <= 0;

  return (
    <article className="product-page">
      <div className="product">
        <div className="product-image" data-testid="product-image" dangerouslySetInnerHTML={{ __html: product.image }} />
        <div className="product-info">
          <p className="crumb">{product.category}</p>
          <h1>{product.name}</h1>
          <p>{product.description}</p>
          <p className="price">
            {formatEuro(product.price)} <span className="muted">{copy.inclVat}</span>
          </p>
          {product.sizes && (
            <fieldset className="sizes">
              <legend>{copy.sizeLegend}</legend>
              {product.sizes.map((s) => (
                <label key={s} className="size-option" data-testid="size-option">
                  <input type="radio" name="size" value={s} checked={size === s} onChange={() => {
                      setSize(s);
                      setFeedback(undefined);
                    }} />
                  <span>{s}</span>
                </label>
              ))}
            </fieldset>
          )}
          {soldOut && (
            <p className="notice notice-error" role="status">
              {copy.soldOut}
            </p>
          )}
          <button type="button" className="primary" disabled={soldOut} aria-disabled={busy || undefined} onClick={() => void add()}>
            {copy.addToBasket}
          </button>
          {busy && <span className="busy">{copy.checking}</span>}
          {feedback?.kind === 'added' && (
            <p className="notice notice-info" role="status">
              {copy.added} <Link to="/mandje">{copy.viewBasket}</Link>
            </p>
          )}
          {feedback?.kind === 'failed' && <Notice kind="error">{copy.apiFailed}</Notice>}
          {feedback?.kind === 'refused' && <Notice kind="error">{feedback.message}</Notice>}
          <section aria-labelledby="features-title" className="features-block">
            <h2 id="features-title">{copy.featuresTitle}</h2>
            <ul className="features">
              {product.features.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </section>
        </div>
      </div>
      <div className="product-more">
        <section aria-labelledby="specs-title" className="panel">
          <h2 id="specs-title">{copy.specsTitle}</h2>
          <dl className="specs">
            <div>
              <dt>{copy.specMaterial}</dt>
              <dd>{product.specs.material}</dd>
            </div>
            <div>
              <dt>{copy.specWeight}</dt>
              <dd>{product.specs.weight}</dd>
            </div>
            {product.sizes && (
              <div>
                <dt>{copy.specFit}</dt>
                <dd>{copy.fitNormal}</dd>
              </div>
            )}
          </dl>
        </section>
        <section aria-labelledby="reviews-title" className="panel">
          <h2 id="reviews-title">{copy.reviewsTitle}</h2>
          <p className="muted">{copy.reviewsAverage(average(product.reviews), product.reviews.length)}</p>
          <ul className="reviews">
            {product.reviews.map((r) => (
              <li key={r.name} className="review">
                <Stars rating={r.rating} />
                <p>{r.text}</p>
                <p className="reviewer">{r.name}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </article>
  );
}
