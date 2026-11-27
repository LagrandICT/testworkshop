const pause = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export function latency(): Promise<void> {
  if (import.meta.env.MODE === 'test') return Promise.resolve();
  return pause(150 + Math.random() * 250);
}

export function searchDelay(): Promise<void> {
  if (import.meta.env.MODE === 'test') return Promise.resolve();
  return pause(100);
}
