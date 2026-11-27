import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api } from './api/index.ts';

type Cart = Awaited<ReturnType<typeof api.cart>>;

interface BasketContextValue {
  cart?: Cart;
  units: number;
  recovered: boolean;
  failed: boolean;
  refresh: () => Promise<void>;
  run: <T>(action: () => Promise<T>) => Promise<T>;
}

const BasketContext = createContext<BasketContextValue>({
  units: 0,
  recovered: false,
  failed: false,
  refresh: () => Promise.resolve(),
  run: (action) => action(),
});

export function BasketProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart>();
  const [failed, setFailed] = useState(false);
  const latest = useRef(0);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const refresh = useCallback(async () => {
    const ticket = ++latest.current;
    try {
      const next = await api.cart();
      if (ticket !== latest.current) return;
      setCart(next);
      setFailed(false);
    } catch {
      if (ticket === latest.current) setFailed(true);
    }
  }, []);

  const run = useCallback(
    <T,>(action: () => Promise<T>): Promise<T> => {
      const result = queue.current.then(async () => {
        const value = await action();
        await refresh();
        return value;
      });
      queue.current = result.catch(() => undefined);
      return result;
    },
    [refresh],
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo(
    () => ({ cart, units: cart?.totals.units ?? 0, recovered: cart?.recovered ?? false, failed, refresh, run }),
    [cart, failed, refresh, run],
  );
  return <BasketContext.Provider value={value}>{children}</BasketContext.Provider>;
}

export const useBasket = (): BasketContextValue => useContext(BasketContext);
