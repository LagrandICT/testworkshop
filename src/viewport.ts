import { useSyncExternalStore } from 'react';

const query = '(max-width: 399.98px)';
const subscribe = (notify: () => void) => {
  const list = window.matchMedia(query);
  list.addEventListener('change', notify);
  return () => list.removeEventListener('change', notify);
};

export const useCompactViewport = () => useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
