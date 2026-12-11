import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useBasket } from '../basket-context.tsx';
import { copy } from '../copy.ts';

export function Header() {
  const { units } = useBasket();
  const navigate = useNavigate();
  const [term, setTerm] = useState('');

  function submit(event: FormEvent): void {
    event.preventDefault();
    navigate(`/zoeken?q=${encodeURIComponent(term.trim())}`);
  }

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link to="/" className="logo">
          {copy.shopName}
        </Link>
        <form className="search" role="search" onSubmit={submit}>
          <label htmlFor="site-search" className="visually-hidden">
            {copy.searchLabel}
          </label>
          <input id="site-search" type="search" value={term} placeholder={copy.searchPlaceholder} onChange={(e) => setTerm(e.target.value)} />
          <button type="submit">{copy.searchButton}</button>
        </form>
        <Link to="/blog" className="basket-link">
          {copy.blogLink}
        </Link>
        <Link to="/contact" className="basket-link">
          {copy.contactLink}
        </Link>
        <Link to="/bestellingen" className="basket-link">
          {copy.ordersLink}
        </Link>
        <Link to="/mandje" className="basket-link">
          {copy.basketLink}
          <span className="badge" data-testid="basket-count">{units}</span>
          <span className="visually-hidden">{copy.articles(units)}</span>
        </Link>
      </div>
    </header>
  );
}
