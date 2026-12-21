import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { getAnalyticsConsent, subscribeAnalyticsConsent } from './lib/consent.ts';
import { initFirebaseAnalyticsIfConsented } from './lib/firebase.ts';
import './index.css';

(window as { __DESTINA_BOOTED?: boolean }).__DESTINA_BOOTED = true;

function ConsentGatedAnalytics() {
  const [accepted, setAccepted] = useState<boolean>(() => getAnalyticsConsent() === 'accepted');

  useEffect(() => {
    if (accepted) {
      void initFirebaseAnalyticsIfConsented();
    }
    return subscribeAnalyticsConsent((val) => {
      const isAcc = val === 'accepted';
      setAccepted(isAcc);
      if (isAcc) {
        void initFirebaseAnalyticsIfConsented();
      }
    });
  }, [accepted]);

  if (!accepted) return null;
  return <Analytics />;
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
    <ConsentGatedAnalytics />
  </ErrorBoundary>
);
