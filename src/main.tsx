import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { startWorker } from './api/worker.ts';
import './styles.css';

await startWorker().catch(() => undefined);
createRoot(document.getElementById('root')!).render(<App />);
