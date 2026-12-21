import React, { useState } from 'react';
import { ShieldCheck, Heart, Lock, AlertTriangle } from 'lucide-react';

const RULES_STORAGE_KEY = 'destina_rules_accepted_v1';

export function hasAcceptedCommunityRules(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(RULES_STORAGE_KEY) === '1';
  } catch {
    return true;
  }
}

interface CommunityRulesModalProps {
  open: boolean;
  onConfirm: () => void;
}

export const CommunityRulesModal: React.FC<CommunityRulesModalProps> = ({ open, onConfirm }) => {
  const [closing, setClosing] = useState(false);

  if (!open) return null;

  const handleAccept = () => {
    setClosing(true);
    try {
      window.localStorage.setItem(RULES_STORAGE_KEY, '1');
      window.localStorage.setItem(`${RULES_STORAGE_KEY}_at`, new Date().toISOString());
    } catch {
      // Ignore storage failures
    }
    onConfirm();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="destina-rules-title"
      className="fixed inset-0 z-[130] flex items-center justify-center bg-[#060D20]/85 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-3xl border border-[#D4AF37]/35 bg-[#102244] p-6 text-white shadow-2xl sm:p-7">
        <div className="flex items-center gap-3 text-[#D4AF37]">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#D4AF37]/15">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E5CA70]">
              Destina · Charte de paix
            </p>
            <h2 id="destina-rules-title" className="font-display text-2xl font-semibold text-white">
              Les 3 règles de la communauté
            </h2>
          </div>
        </div>

        <ul className="mt-5 space-y-3.5 text-sm leading-relaxed text-[#E2EDF7]">
          <li className="flex items-start gap-3 rounded-2xl border border-white/10 bg-[#0A1633]/60 p-3.5">
            <Heart className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" aria-hidden="true" />
            <span>
              <strong className="text-white">Respect et bienveillance :</strong> aucune insulte,
              menace, harcèlement ni contenu inapproprié.
            </span>
          </li>
          <li className="flex items-start gap-3 rounded-2xl border border-white/10 bg-[#0A1633]/60 p-3.5">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" aria-hidden="true" />
            <span>
              <strong className="text-white">Anonymat préservé pendant 7 jours :</strong> pas de
              numéro, WhatsApp ni réseau social avant révélation mutuelle.
            </span>
          </li>
          <li className="flex items-start gap-3 rounded-2xl border border-white/10 bg-[#0A1633]/60 p-3.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" aria-hidden="true" />
            <span>
              <strong className="text-white">Zéro arnaque ni spam :</strong> toute sollicitation
              financière est interdite. Utilisez « Signaler » ou « Bloquer » si nécessaire.
            </span>
          </li>
        </ul>

        <button
          type="button"
          disabled={closing}
          onClick={handleAccept}
          className="mt-6 min-h-[48px] w-full rounded-xl bg-[#D4AF37] px-5 text-sm font-semibold text-[#0A1633] transition hover:bg-[#E5CA70] focus:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-60"
        >
          J’ai compris et j’accepte
        </button>
      </div>
    </div>
  );
};
