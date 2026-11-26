import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api/index.ts';
import { Hero } from '../components/Hero.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { copy } from '../copy.ts';
import { usePageTitle } from '../page-title.ts';
import type { Category, Product } from '../server/types.ts';

const { categories } = copy;

export function Catalogue() {
  const [params, setParams] = useSearchParams();
  const requested = params.get('categorie');
  const category = categories.find((c) => c === requested);
  const [items, setItems] = useState<Product[]>();
  usePageTitle(copy.catalogueTitle);

  useEffect(() => {
    let current = true;
    void api.products(category).then((list) => {
      if (current) setItems(list);
    });
    return () => {
      current = false;
    };
  }, [category]);

  function choose(next?: Category): void {
    setParams(next ? { categorie: next } : {});
  }

  return (
    <section>
      <Hero />
      <h1>{copy.catalogueTitle}</h1>
      <nav className="filters" aria-label={copy.categoryNavigation}>
        <button type="button" aria-pressed={!category} onClick={() => choose()}>
          {copy.categoryAll}
        </button>
        {categories.map((c) => (
          <button key={c} type="button" aria-pressed={c === category} onClick={() => choose(c)}>
            {c}
          </button>
        ))}
      </nav>
      {!items && <p>{copy.loading}</p>}
      {items && items.length === 0 && <p>{copy.noProducts}</p>}
      {items && items.length > 0 && (
        <ul className="grid">
          {items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </ul>
      )}
    </section>
  );
}
