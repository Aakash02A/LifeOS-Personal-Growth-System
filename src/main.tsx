import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import { fileStorageManager } from './storage';
import { initPwaInstallCapture } from './utils/usePwaInstall';

initPwaInstallCapture();

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  registerSW({ immediate: true });
}

async function bootstrap() {
  try {
    await fileStorageManager.initialize();
  } catch {
    // Fallback gracefully to browser storage
  }
  createRoot(document.getElementById('root')!).render(<App />);
}

void bootstrap();
