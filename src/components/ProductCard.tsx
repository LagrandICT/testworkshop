import { Link } from 'react-router-dom';
import { formatEuro } from '../money.ts';
import type { Product } from '../server/types.ts';

export function ProductCard({ product }: { product: Product }) {
  return (
    <li className="card">
      <Link to={`/product/${product.id}`} className="card-link">
        <div className="card-image" dangerouslySetInnerHTML={{ __html: product.image }} />
        <span className="card-name">{product.name}</span>
        <span className="card-price">{formatEuro(product.price)}</span>
      </Link>
    </li>
  );
}
