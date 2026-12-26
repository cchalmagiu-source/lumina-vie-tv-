import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if ('serviceWorker' in navigator) {
  registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      window.addEventListener('online', () => {
        void registration.update().catch(() => {
          // Ignorăm erorile temporare de verificare a actualizărilor
        });
      });
    },
  });
}

createRoot(document.getElementById('root')!).render(<App />);
