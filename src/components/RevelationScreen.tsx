import React, { useState } from 'react';
import { CheckCircle2, MessageCircle, Sparkles } from 'lucide-react';
import type { DestinaUser, RevealedEncounter } from '../types/destina';

interface RevelationScreenProps {
  user: DestinaUser;
  revealed: RevealedEncounter;
  onSaveShare: (firstName: string, sharedInfo: string) => Promise<void>;
  onContinueChat: () => void;
}

export const RevelationScreen: React.FC<RevelationScreenProps> = ({
  user,
  revealed,
  onSaveShare,
  onContinueChat,
}) => {
  const isA = revealed.participantA === user.uid;
  const myInitialName = isA ? revealed.firstNameA || user.firstName : revealed.firstNameB || user.firstName;
  const myInitialInfo = isA ? revealed.sharedInfoA : revealed.sharedInfoB;
  const otherName = isA ? revealed.firstNameB : revealed.firstNameA;
  const otherInfo = isA ? revealed.sharedInfoB : revealed.sharedInfoA;

  const [firstName, setFirstName] = useState(myInitialName);
  const [sharedInfo, setSharedInfo] = useState(myInitialInfo);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await onSaveShare(firstName, sharedInfo);
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-8 max-w-3xl mx-auto">
      <section className="relative overflow-hidden rounded-3xl border border-[#D4AF37]/40 bg-[#142B50]/85 p-7 sm:p-10 text-center">
        <div
          className="pointer-events-none absolute -top-20 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full blur-3xl opacity-25"
          style={{ background: 'radial-gradient(circle, #D4AF37 0%, transparent 70%)' }}
        />
        <Sparkles className="relative mx-auto h-10 w-10 text-[#D4AF37]" />
        <h1 className="relative mt-4 font-display text-4xl sm:text-5xl font-semibold text-white">
          Révélation mutuelle
        </h1>
        <p className="relative mt-3 font-display text-xl italic text-[#E5CA70]">
          « Parfois, une bouteille suffit pour commencer une belle histoire. »
        </p>
        <p className="relative mt-3 text-xs text-[#A9C5DC] max-w-md mx-auto leading-relaxed">
          Vous avez tous les deux accepté de vous dévoiler. Aucune coordonnée d’inscription n’est
          transmise automatiquement : choisissez librement ce que vous souhaitez partager.
        </p>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Other person's voluntary card */}
        <section className="rounded-3xl border border-[#A9C5DC]/20 bg-[#142B50]/70 p-6">
          <p className="text-xs text-[#D4AF37]">Votre rencontre</p>
          <h2 className="mt-2 font-display text-3xl text-white">
            {otherName || 'En attente de son partage'}
          </h2>
          <p className="mt-3 text-sm text-[#A9C5DC] leading-relaxed">
            {otherInfo || "Cette personne n'a pas encore ajouté de coordonnées ou de présentation volontaire."}
          </p>
        </section>

        {/* My voluntary sharing form */}
        <form
          onSubmit={handleSave}
          className="rounded-3xl border border-[#A9C5DC]/20 bg-[#142B50]/70 p-6 space-y-4"
        >
          <p className="text-xs text-[#D4AF37]">Ce que vous choisissez de partager</p>
          <div>
            <label className="block text-xs text-[#A9C5DC] mb-1">Prénom affiché</label>
            <input
              type="text"
              maxLength={60}
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A9C5DC] mb-1">
              Présentation, réseau social ou coordonnées (facultatif)
            </label>
            <textarea
              rows={3}
              maxLength={500}
              value={sharedInfo}
              onChange={(e) => setSharedInfo(e.target.value)}
              placeholder="Ex : Ville, passion, Instagram, ou ce que vous souhaitez confier…"
              className="w-full rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] p-3 text-sm text-white placeholder-[#A9C5DC]/45 focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          {saved && (
            <p className="flex items-center gap-1.5 text-xs text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              <span>Informations enregistrées.</span>
            </p>
          )}
          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[44px] rounded-xl bg-[#D4AF37] px-4 py-2.5 text-sm font-semibold text-[#0A1633] transition hover:bg-[#E5CA70]"
          >
            {saving ? 'Enregistrement…' : 'Partager ces informations'}
          </button>
        </form>
      </div>

      <button
        onClick={onContinueChat}
        className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/45 bg-[#0A1633]/65 text-sm font-medium text-[#E5CA70] transition hover:bg-[#D4AF37]/15"
      >
        <MessageCircle className="h-4 w-4" />
        <span>Poursuivre la conversation</span>
      </button>
    </div>
  );
};
