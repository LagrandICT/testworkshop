import type { MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/index.ts';
import { useBasket } from '../basket-context.tsx';
import { clearCheckout } from '../checkout-store.ts';
import { copy } from '../copy.ts';

export function Footer() {
  const { run } = useBasket();
  const navigate = useNavigate();

  async function reset(event: MouseEvent): Promise<void> {
    event.preventDefault();
    if (!window.confirm(copy.resetConfirm)) return;
    await run(() => api.reset());
    clearCheckout();
    navigate('/');
  }

  return (
    <footer className="site-footer">
      <p>{copy.shopName}</p>
      <p>
        <a href="#/" onClick={(e) => void reset(e)}>
          {copy.resetShop}
        </a>
      </p>
      <p className="version">{copy.version(__BUILD_ID__)}</p>
    </footer>
  );
}
