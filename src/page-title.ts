import { useEffect } from 'react';
import { copy } from './copy.ts';

export function usePageTitle(page?: string): void {
  useEffect(() => {
    document.title = page ? copy.pageTitle(page) : copy.shopName;
  }, [page]);
}
