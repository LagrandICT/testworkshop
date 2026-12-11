import { Link } from 'react-router-dom';
import { copy } from '../copy.ts';

interface Props {
  page: number;
  pages: number;
  hrefFor: (page: number) => string;
}

export function Pagination({ page, pages, hrefFor }: Props) {
  const numbers = Array.from({ length: pages }, (_, i) => i + 1);
  return (
    <nav className="pagination" aria-label={copy.pageNavigation}>
      {page > 1 ? <Link to={hrefFor(page - 1)} className="button">{copy.previousPage}</Link> : <span className="button page-off" aria-disabled="true">{copy.previousPage}</span>}
      {numbers.map((n) => (
        <Link key={n} to={hrefFor(n)} className="button page-number" aria-current={n === page ? 'page' : undefined}>
          {n}
        </Link>
      ))}
      {page < pages ? <Link to={hrefFor(page + 1)} className="button">{copy.nextPage}</Link> : <span className="button page-off" aria-disabled="true">{copy.nextPage}</span>}
      <p className="page-of">{copy.pageOf(page, pages)}</p>
    </nav>
  );
}
