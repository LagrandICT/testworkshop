import { Link } from 'react-router-dom';
import { copy } from '../copy.ts';

export function EmptyBasket() {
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
