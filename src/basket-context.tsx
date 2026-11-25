import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from './api/index.ts';

interface BasketContextValue { units: number; recovered: boolean; refresh: () => Promise<void> }

const BasketContext = createContext<BasketContextValue>({ units: 0, recovered: false, refresh: () => Promise.resolve() });

export function BasketProvider({ children }: { children: ReactNode }) {
  const [units, setUnits] = useState(0);
  const [recovered, setRecovered] = useState(false);

  const refresh = useCallback(async () => {
    const cart = await api.cart();
    setUnits(cart.totals.units);
    setRecovered(cart.recovered);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo(() => ({ units, recovered, refresh }), [units, recovered, refresh]);
  return <BasketContext.Provider value={value}>{children}</BasketContext.Provider>;
}

export const useBasket = (): BasketContextValue => useContext(BasketContext);
