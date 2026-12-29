import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import InstallButton from './components/InstallButton.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <>
    <InstallButton />
    <App />
  </>,
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL })
      .catch((error) => console.warn('Service worker não registrado:', error));
  });
}
