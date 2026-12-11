import { Link } from 'react-router-dom';
import { copy } from '../copy.ts';
import { formatEuro } from '../money.ts';
import type { Product } from '../server/types.ts';

export function ProductCard({ product }: { product: Product }) {
  return (
    <li className="card">
      <Link to={`/product/${product.id}`} className="card-link">
        <div className="card-image" dangerouslySetInnerHTML={{ __html: product.image }} />
        <span className="card-name">{product.name}</span>
        <span className="card-price">{formatEuro(product.price)}</span>
        {product.labels.length > 0 && (
          <span className="card-labels">
            {product.labels.map((label) => <span key={label} className="card-label" data-testid="card-label">{copy.labels[label]}</span>)}
          </span>
        )}
      </Link>
    </li>
  );
}
