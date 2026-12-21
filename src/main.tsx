import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { initPwaUpdater } from './app/pwaUpdater';
import './index.css';
import { fileStorageManager } from './storage';
import { initPwaInstallCapture } from './utils/usePwaInstall';

initPwaInstallCapture();
initPwaUpdater();

async function bootstrap() {
  try {
    await fileStorageManager.initialize();
  } catch {
    // Fallback gracefully to browser storage
  }
  createRoot(document.getElementById('root')!).render(<App />);
}

void bootstrap();
