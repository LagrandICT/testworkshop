import { useState, type MouseEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api/index.ts';
import { useBasket } from '../basket-context.tsx';
import { clearCheckout } from '../checkout-store.ts';
import { copy } from '../copy.ts';
import { Notice } from './Notice.tsx';

export function Footer() {
  const { run } = useBasket();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const [failed, setFailed] = useState(false);

  async function reset(event: MouseEvent): Promise<void> {
    event.preventDefault();
    if (!window.confirm(copy.resetConfirm)) return;
    setFailed(false);
    try {
      await run(() => api.reset());
    } catch {
      setFailed(true);
      return;
    }
    clearCheckout();
    navigate('/');
  }

  function toTop(): void {
    if (pathname !== '/' || search !== '') return;
    window.scrollTo(0, 0);
    document.querySelector('h1')?.focus({ preventScroll: true });
  }

  return (
    <footer className="site-footer">
      {failed && <Notice kind="error">{copy.apiFailed}</Notice>}
      <p>{copy.shopName}</p>
      <p className="footer-links">
        <Link to="/" onClick={toTop}>{copy.shopLink}</Link>
        <Link to="/blog">{copy.blogLink}</Link>
        <Link to="/contact">{copy.contactLink}</Link>
      </p>
      <p>
        <a href="#/" onClick={(e) => void reset(e)}>
          {copy.resetShop}
        </a>
      </p>
      <p className="version">{copy.version(__BUILD_ID__)}</p>
      <p className="copyright">{copy.copyright}</p>
    </footer>
  );
}
