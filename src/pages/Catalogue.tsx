import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api/index.ts';
import { EggPage } from '../components/EggPage.tsx';
import { Hero } from '../components/Hero.tsx';
import { Notice } from '../components/Notice.tsx';
import { Pagination } from '../components/Pagination.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { copy } from '../copy.ts';
import { usePageTitle } from '../page-title.ts';
import type { Browse, Sort } from '../server/browse.ts';
import type { Category, Label } from '../server/types.ts';

const { categories } = copy;
const labels = Object.keys(copy.labels) as Label[];
const sorts = Object.entries(copy.sorts) as [Sort, string][];

export function Catalogue() {
  const [params, setParams] = useSearchParams();
  const category = categories.find((c) => c === params.get('categorie'));
  const label = labels.find((l) => l === params.get('label'));
  const sort = sorts.find(([value]) => value === params.get('sortering'))?.[0] ?? 'standaard';
  const [result, setResult] = useState<Browse>();
  const [failed, setFailed] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const mounted = useRef(false);
  const title = copy.catalogueTitle(category, label);
  usePageTitle(title);

  const categorie = params.get('categorie') ?? undefined;
  const labelParam = params.get('label') ?? undefined;
  const sortering = params.get('sortering') ?? undefined;
  const pagina = params.get('pagina') ?? undefined;

  useEffect(() => {
    let current = true;
    setFailed(false);
    setResult(undefined);
    api.catalogue({ categorie, label: labelParam, sortering, pagina }).then(
      (found) => {
        if (current) setResult(found);
      },
      () => {
        if (current) setFailed(true);
      },
    );
    return () => {
      current = false;
    };
  }, [categorie, labelParam, sortering, pagina]);

  useEffect(() => {
    if (mounted.current) heading.current?.focus();
    mounted.current = true;
  }, [categorie, labelParam, sortering, pagina]);

  function change(name: string, value?: string): void {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    next.delete('pagina');
    setParams(next);
  }

  function hrefFor(page: number): string {
    const next = new URLSearchParams(params);
    if (__BUG_P3__ && page > 1) next.delete('label');
    if (page > 1) next.set('pagina', String(page));
    else next.delete('pagina');
    const query = next.toString();
    return query ? `/?${query}` : '/';
  }

  if (result?.kind === 'egg' && !failed) return <EggPage word={result.word} />;
  const shown = result?.kind === 'page' ? result.page : undefined;

  return (
    <section>
      <Hero />
      <h1 ref={heading} tabIndex={-1}>{title}</h1>
      <nav className="filters" aria-label={copy.categoryNavigation}>
        <button type="button" aria-pressed={!category} onClick={() => change('categorie')}>
          {copy.categoryAll}
        </button>
        {categories.map((c: Category) => (
          <button key={c} type="button" aria-pressed={c === category} onClick={() => change('categorie', c)}>
            {c}
          </button>
        ))}
      </nav>
      <div className="filters" role="group" aria-label={copy.labelNavigation}>
        {labels.map((l) => (
          <button key={l} type="button" aria-pressed={l === label} onClick={() => change('label', l === label ? undefined : l)}>
            {copy.labels[l]}
          </button>
        ))}
        <label className="sort">
          {copy.sortLabel}
          <select value={sort} onChange={(e) => change('sortering', e.target.value === 'standaard' ? undefined : e.target.value)}>
            {sorts.map(([value, text]) => (
              <option key={value} value={value}>
                {text}
              </option>
            ))}
          </select>
        </label>
      </div>
      {failed && <Notice kind="error">{copy.apiFailed}</Notice>}
      {!result && !failed && <p>{copy.loading}</p>}
      {result?.kind === 'missing' && !failed && (
        <div>
          <p>{copy.pageMissing}</p>
          <Link to={hrefFor(1)}>{copy.toFirstPage}</Link>
        </div>
      )}
      {shown && !failed && (
        <>
          <p className="count">{copy.productCount(shown.total)}</p>
          {shown.products.length === 0 && <p>{copy.noProducts}</p>}
          {shown.products.length > 0 && (
            <ul className="grid">
              {shown.products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </ul>
          )}
          <Pagination page={shown.page} pages={shown.pages} hrefFor={hrefFor} />
        </>
      )}
    </section>
  );
}
