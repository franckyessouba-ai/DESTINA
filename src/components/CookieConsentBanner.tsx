import React, { useEffect, useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import {
  getAnalyticsConsent,
  setAnalyticsConsent,
  subscribeAnalyticsConsent,
  subscribeOpenConsentBanner,
} from '../lib/consent';

interface CookieConsentBannerProps {
  onOpenPrivacy: () => void;
}

export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({ onOpenPrivacy }) => {
  const [visible, setVisible] = useState<boolean>(() => getAnalyticsConsent() === 'unset');

  useEffect(() => {
    const unsubConsent = subscribeAnalyticsConsent((val) => {
      if (val === 'accepted' || val === 'refused') setVisible(false);
    });
    const unsubOpen = subscribeOpenConsentBanner(() => {
      setVisible(true);
    });
    return () => {
      unsubConsent();
      unsubOpen();
    };
  }, []);

  if (!visible) return null;

  const handleChoice = (choice: 'accepted' | 'refused') => {
    setAnalyticsConsent(choice);
    setVisible(false);
  };

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Consentement aux mesures d’audience"
      className="fixed inset-x-3 bottom-20 z-[120] mx-auto max-w-md rounded-2xl border border-[#D4AF37]/30 bg-[#0F2040]/95 p-4 text-white shadow-2xl backdrop-blur-md sm:bottom-5"
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#D4AF37]/15 text-[#D4AF37]">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs leading-relaxed text-[#E2EDF7]">
            Destina utilise des cookies techniques indispensables au fonctionnement et à la lecture
            hors-ligne. Avec votre accord, des statistiques anonymes nous aident à améliorer
            l’application (sans jamais collecter vos messages privés).{' '}
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="underline decoration-[#D4AF37]/70 underline-offset-2 hover:text-[#D4AF37] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
            >
              En savoir plus
            </button>
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleChoice('accepted')}
              className="min-h-[38px] flex-1 rounded-xl bg-[#D4AF37] px-4 text-xs font-semibold text-[#0A1633] transition hover:bg-[#E2C258] focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Accepter
            </button>
            <button
              type="button"
              onClick={() => handleChoice('refused')}
              className="min-h-[38px] flex-1 rounded-xl border border-white/20 bg-white/5 px-4 text-xs font-medium text-[#E2EDF7] transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
            >
              Refuser
            </button>
          </div>
        </div>
        <button
          type="button"
          aria-label="Fermer et refuser les statistiques"
          onClick={() => handleChoice('refused')}
          className="rounded-lg p-1 text-[#A9C5DC]/70 transition hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
