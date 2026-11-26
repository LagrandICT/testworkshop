import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api/index.ts';
import { ProductCard } from '../components/ProductCard.tsx';
import { copy } from '../copy.ts';
import { usePageTitle } from '../page-title.ts';
import type { Product } from '../server/types.ts';

export function SearchPage() {
  const [params] = useSearchParams();
  const term = params.get('q') ?? '';
  const [results, setResults] = useState<Product[]>();
  usePageTitle(term.trim() === '' ? copy.searchLabel : copy.searchTitle(term));

  useEffect(() => {
    let current = true;
    setResults(undefined);
    void api.search(term).then((list) => {
      if (current) setResults(list);
    });
    return () => {
      current = false;
    };
  }, [term]);

  if (term.trim() === '') return <p>{copy.searchEmptyTerm}</p>;
  return (
    <section>
      <h1>{copy.searchTitle(term)}</h1>
      {!results && <p>{copy.loading}</p>}
      {results && results.length === 0 && <p>{copy.searchNoResults(term)}</p>}
      {results && results.length > 0 && (
        <ul className="grid">
          {results.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </ul>
      )}
    </section>
  );
}
