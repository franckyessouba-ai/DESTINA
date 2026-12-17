import React, { useState } from 'react';
import { Flag, X } from 'lucide-react';
import type { ReportRecord } from '../types/destina';

interface ReportModalProps {
  open: boolean;
  targetLabel: string;
  targetType: ReportRecord['targetType'];
  targetId: string;
  onClose: () => void;
  onSubmit: (payload: {
    targetType: ReportRecord['targetType'];
    targetId: string;
    reason: string;
    details: string;
  }) => Promise<void>;
}

const REASONS = [
  'Propos irrespectueux ou offensants',
  'Tentative de contournement de l’anonymat',
  'Harcèlement ou pression',
  'Spam ou sollicitation',
  'Contenu inapproprié',
];

export const ReportModal: React.FC<ReportModalProps> = ({
  open,
  targetLabel,
  targetType,
  targetId,
  onClose,
  onSubmit,
}) => {
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit({ targetType, targetId, reason, details });
      setDetails('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center bg-[#060D20]/82 p-0 sm:p-4 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-[#A9C5DC]/20 bg-[#142B50] p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-white"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#A9C5DC]/30 sm:hidden" />
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Flag className="h-5 w-5 text-[#D4AF37]" />
            <h3 className="font-display text-2xl">Signaler</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#A9C5DC] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-1 text-xs text-[#A9C5DC]">Cible : {targetLabel}</p>

        <div className="mt-4 space-y-2">
          <label className="block text-xs font-medium text-[#A9C5DC]">Motif</label>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
          >
            {REASONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 space-y-2">
          <label className="block text-xs font-medium text-[#A9C5DC]">Précisions (facultatif)</label>
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder="Décrivez brièvement ce que vous souhaitez signaler à la modération..."
            className="w-full rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3.5 py-2.5 text-sm text-white placeholder-[#A9C5DC]/45 focus:border-[#D4AF37] focus:outline-none"
          />
        </div>

        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] rounded-xl border border-[#A9C5DC]/25 px-4 py-2.5 text-sm font-medium text-[#A9C5DC] transition hover:text-white"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 min-h-[44px] rounded-xl bg-[#D4AF37] px-4 py-2.5 text-sm font-semibold text-[#0A1633] transition hover:bg-[#E5CA70] disabled:opacity-50"
          >
            {submitting ? 'Envoi...' : 'Envoyer le signalement'}
          </button>
        </div>
      </form>
    </div>
  );
};
