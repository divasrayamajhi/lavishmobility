import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Google Maps Demo Key quota detection (must run before any Maps script loads)
if (typeof window !== 'undefined') {
  let quotaDispatched = false;
  const notifyQuota = () => {
    if (quotaDispatched) return;
    quotaDispatched = true;
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  };

  (window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
    notifyQuota();
  };

  const origConsoleError = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    const joined = args.map((a) => (typeof a === 'string' ? a : String(a ?? ''))).join(' ');
    if (joined.includes('OverQuotaMapError') || joined.includes('QuotaExceededError')) {
      notifyQuota();
    }
    origConsoleError(...args);
  };
}

createRoot(document.getElementById('root')!).render(<App />);
