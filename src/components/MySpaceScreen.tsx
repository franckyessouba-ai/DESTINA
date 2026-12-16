import React, { useState } from 'react';
import {
  CheckCircle2,
  LogOut,
  Shield,
  Trash2,
} from 'lucide-react';
import {
  CONFESSIONS,
  GENDER_LABELS,
  GENDERS,
  PREFERRED_CONFESSIONS,
  getAnonymousTag,
  validateWallPseudo,
  type Confession,
  type DestinaUser,
  type Gender,
  type PreferredConfession,
} from '../types/destina';
import { TRANSLATIONS, type LanguageCode } from '../data/translations';
import { LanguageSelector } from './LanguageSelector';
import { PWAInstallButton } from './PWAInstallButton';

interface MySpaceScreenProps {
  user: DestinaUser;
  bottleCount: number;
  blockedUserIds: string[];
  isAdmin: boolean;
  isDemoMode: boolean;
  onSavePreferences: (updates: {
    firstName: string;
    wallPseudo?: string;
    gender?: Gender;
    country: string;
    confession: Confession;
    preferredConfession: PreferredConfession;
    shareConfessionDefault: boolean;
    shareAgeDefault: boolean;
    notificationsEnabled: boolean;
  }) => Promise<void>;
  onUnblock: (blockedId: string) => Promise<void>;
  onOpenAdmin: () => void;
  onSignOut: () => Promise<void>;
  onDeleteAccount: () => Promise<void>;
  currentLang?: LanguageCode;
  onSelectLang?: (lang: LanguageCode) => void;
}

export const MySpaceScreen: React.FC<MySpaceScreenProps> = ({
  user,
  bottleCount,
  blockedUserIds,
  isAdmin,
  isDemoMode,
  onSavePreferences,
  onUnblock,
  onOpenAdmin,
  onSignOut,
  onDeleteAccount,
  currentLang = 'fr',
  onSelectLang,
}) => {
  const t = TRANSLATIONS[currentLang] || TRANSLATIONS.fr;
  const [firstName, setFirstName] = useState(user.firstName);
  const [wallPseudo, setWallPseudo] = useState(user.wallPseudo || '');
  const [gender, setGender] = useState<Gender>(user.gender || 'femme');
  const [country, setCountry] = useState(user.country);
  const [confession, setConfession] = useState<Confession>(user.confession);
  const [preferredConfession, setPreferredConfession] = useState<PreferredConfession>(
    user.preferredConfession
  );
  const [shareConfessionDefault, setShareConfessionDefault] = useState(
    user.shareConfessionDefault
  );
  const [shareAgeDefault, setShareAgeDefault] = useState(user.shareAgeDefault);
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    user.notificationsEnabled
  );

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pseudoError, setPseudoError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const pseudoCheck = validateWallPseudo(wallPseudo, firstName);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pseudoCheck.valid) {
      setPseudoError(pseudoCheck.error);
      return;
    }
    setPseudoError(null);
    setSaving(true);
    setSaved(false);
    try {
      await onSavePreferences({
        firstName,
        wallPseudo: wallPseudo.trim(),
        ...(isDemoMode ? { gender } : {}),
        country,
        confession,
        preferredConfession,
        shareConfessionDefault,
        shareAgeDefault,
        notificationsEnabled,
      });
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-8 max-w-3xl">
      <header className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
            Mon espace
          </h1>
          <p className="mt-1 text-sm text-[#A9C5DC]">
            Espace strictement privé. Aucun profil public n’existe sur DESTINA.
          </p>
        </div>
        <PWAInstallButton compact />
      </header>

      {onSelectLang && (
        <section className="rounded-3xl border border-[#D4AF37]/25 bg-[#142B50]/75 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-white">
              {t.language || 'Langue de l’application'}
            </h2>
            <p className="mt-0.5 text-xs text-[#A9C5DC]">
              {t.selectLanguage || 'Choisir la langue'} (menu et accueil traduits).
            </p>
          </div>
          <LanguageSelector
            currentLang={currentLang}
            onSelectLang={onSelectLang}
          />
        </section>
      )}

      <form
        onSubmit={handleSave}
        className="rounded-3xl border border-[#A9C5DC]/18 bg-[#142B50]/75 p-5 sm:p-7 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[#A9C5DC] mb-1">Prénom (privé)</label>
            <input
              type="text"
              required
              maxLength={60}
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A9C5DC] mb-1">Âge vérifié (18+)</label>
            <div className="flex min-h-[44px] items-center rounded-xl border border-[#A9C5DC]/12 bg-[#0A1633]/50 px-3.5 text-sm text-[#A9C5DC] tabular-nums">
              {user.age} ans
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs text-[#A9C5DC]">
              Pseudo anonyme (Mur communautaire)
            </label>
            <span className="text-[11px] text-[#A9C5DC]/65 tabular-nums">
              {wallPseudo.trim().length} / 32
            </span>
          </div>
          <input
            type="text"
            maxLength={32}
            value={wallPseudo}
            onChange={(e) => {
              setWallPseudo(e.target.value);
              setPseudoError(null);
            }}
            placeholder={`Ex. ColombeDePaix (par défaut : ${getAnonymousTag(user.uid)})`}
            className="w-full min-h-[44px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3.5 text-sm text-white placeholder-[#A9C5DC]/45 focus:border-[#D4AF37] focus:outline-none"
          />
          {!pseudoCheck.valid || pseudoError ? (
            <p className="mt-1 text-xs text-rose-300">{pseudoError || pseudoCheck.error}</p>
          ) : (
            <p className="mt-1 text-[11px] text-[#A9C5DC]/65">
              Doit être différent de votre vrai prénom. En messagerie privée, votre identité
              reste affichée sous « {getAnonymousTag(user.uid)} » jusqu’à révélation mutuelle.
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs text-[#A9C5DC] mb-1">
            Sexe (mise en relation stricte : Femme ↔ Homme)
          </label>
          {isDemoMode ? (
            <div className="grid grid-cols-2 gap-2.5">
              {GENDERS.map((g) => (
                <button
                  type="button"
                  key={g}
                  onClick={() => setGender(g)}
                  className={`min-h-[44px] rounded-xl border text-sm font-medium transition ${
                    gender === g
                      ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E5CA70]'
                      : 'border-[#A9C5DC]/20 bg-[#0A1633] text-[#A9C5DC] hover:text-white'
                  }`}
                >
                  {GENDER_LABELS[g]}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex min-h-[44px] items-center justify-between rounded-xl border border-[#A9C5DC]/12 bg-[#0A1633]/50 px-3.5 text-sm text-[#A9C5DC]">
              <span>{user.gender ? GENDER_LABELS[user.gender] : 'Non renseigné'}</span>
              <span className="text-[11px] text-[#A9C5DC]/65">
                {user.gender === 'femme'
                  ? 'Reçoit des bouteilles d’hommes'
                  : 'Reçoit des bouteilles de femmes'}
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[#A9C5DC] mb-1">Pays</label>
            <input
              type="text"
              required
              maxLength={80}
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A9C5DC] mb-1">Confession</label>
            <select
              value={confession}
              onChange={(e) => setConfession(e.target.value as Confession)}
              className="w-full min-h-[44px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
            >
              {CONFESSIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs text-[#A9C5DC] mb-1">
            Préférence de rencontre par défaut
          </label>
          <select
            value={preferredConfession}
            onChange={(e) => setPreferredConfession(e.target.value as PreferredConfession)}
            className="w-full min-h-[44px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
          >
            {PREFERRED_CONFESSIONS.map((c) => (
              <option key={c} value={c}>
                {c === 'Toutes' ? 'Toutes les confessions' : c}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-3 border-t border-[#A9C5DC]/12 pt-4">
          <label className="flex items-center justify-between gap-4 text-sm text-white cursor-pointer">
            <span>Partager ma confession par défaut sur mes bouteilles</span>
            <input
              type="checkbox"
              checked={shareConfessionDefault}
              onChange={(e) => setShareConfessionDefault(e.target.checked)}
              className="h-4.5 w-4.5 rounded accent-[#D4AF37]"
            />
          </label>
          <label className="flex items-center justify-between gap-4 text-sm text-white cursor-pointer">
            <span>Autoriser l’affichage de mon âge si demandé</span>
            <input
              type="checkbox"
              checked={shareAgeDefault}
              onChange={(e) => setShareAgeDefault(e.target.checked)}
              className="h-4.5 w-4.5 rounded accent-[#D4AF37]"
            />
          </label>
          <label className="flex items-center justify-between gap-4 text-sm text-white cursor-pointer">
            <span>Notifications de bouteilles, messages et prières</span>
            <input
              type="checkbox"
              checked={notificationsEnabled}
              onChange={(e) => setNotificationsEnabled(e.target.checked)}
              className="h-4.5 w-4.5 rounded accent-[#D4AF37]"
            />
          </label>
        </div>

        {saved && (
          <p className="flex items-center gap-1.5 text-xs text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            <span>Paramètres enregistrés.</span>
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="min-h-[44px] rounded-xl bg-[#D4AF37] px-6 text-sm font-semibold text-[#0A1633] transition hover:bg-[#E5CA70]"
        >
          {saving ? 'Enregistrement…' : 'Enregistrer les modifications'}
        </button>
      </form>

      {/* Summary & Blocked Users */}
      <section className="rounded-3xl border border-[#A9C5DC]/16 bg-[#142B50]/65 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-[#A9C5DC]">Bouteilles dans mon carnet</span>
          <span className="font-semibold text-white tabular-nums">{bottleCount}</span>
        </div>

        <div className="border-t border-[#A9C5DC]/12 pt-4">
          <p className="text-xs font-medium text-[#A9C5DC] mb-2">
            Comptes bloqués ({blockedUserIds.length})
          </p>
          {blockedUserIds.length === 0 ? (
            <p className="text-xs text-[#A9C5DC]/65">Aucun compte bloqué actuellement.</p>
          ) : (
            <div className="space-y-2">
              {blockedUserIds.map((bid) => (
                <div
                  key={bid}
                  className="flex items-center justify-between rounded-xl bg-[#0A1633]/60 px-3.5 py-2 text-xs"
                >
                  <span className="text-[#A9C5DC]">Membre masqué</span>
                  <button
                    onClick={() => void onUnblock(bid)}
                    className="text-[#D4AF37] hover:underline"
                  >
                    Débloquer
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3">
        {isAdmin && (
          <button
            onClick={onOpenAdmin}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/12 px-5 text-sm font-medium text-[#E5CA70] hover:bg-[#D4AF37]/20"
          >
            <Shield className="h-4 w-4" />
            <span>Ouvrir la modération</span>
          </button>
        )}
        <button
          onClick={() => void onSignOut()}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#A9C5DC]/25 bg-[#142B50]/60 px-5 text-sm font-medium text-white hover:bg-[#142B50]"
        >
          <LogOut className="h-4 w-4" />
          <span>{isDemoMode ? 'Quitter la démonstration' : 'Déconnexion'}</span>
        </button>
        {!isDemoMode && (
          <button
            onClick={() => setConfirmDelete(true)}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-rose-400/35 bg-rose-500/10 px-5 text-sm font-medium text-rose-200 hover:bg-rose-500/20"
          >
            <Trash2 className="h-4 w-4" />
            <span>Supprimer mon compte</span>
          </button>
        )}
      </div>

      {/* Discreet About section with registered trademark */}
      <section className="rounded-3xl border border-[#A9C5DC]/14 bg-[#0A1633]/45 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A9C5DC]/80">
            À propos
          </h2>
          <p className="mt-1.5 text-xs text-[#A9C5DC]/75 leading-relaxed max-w-md">
            DESTINA — « Laisse Dieu écrire la rencontre. » Application chrétienne sociale dédiée
            aux rencontres anonymes respectueuses, aux témoignages et à la prière.
          </p>
        </div>
        <div className="flex flex-col items-start sm:items-end gap-1 shrink-0">
          <img
            src="/seilah-logo.png"
            alt="SEILAH — marque déposée"
            className="h-6 w-auto object-contain opacity-80 mix-blend-screen"
          />
          <span className="text-[11px] text-[#A9C5DC]/60">Marque déposée · © SEILAH</span>
        </div>
      </section>

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060D20]/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl border border-[#A9C5DC]/20 bg-[#142B50] p-6">
            <h2 className="font-display text-2xl text-white">Supprimer définitivement ?</h2>
            <p className="mt-2 text-xs text-[#A9C5DC] leading-relaxed">
              Votre profil privé DESTINA sera supprimé immédiatement. Cette action est irréversible.
            </p>
            <div className="mt-5 flex items-center gap-3">
              <button
                onClick={() => setConfirmDelete(false)}
                className="flex-1 min-h-[44px] rounded-xl border border-[#A9C5DC]/25 text-xs text-[#A9C5DC]"
              >
                Annuler
              </button>
              <button
                onClick={async () => {
                  setConfirmDelete(false);
                  await onDeleteAccount();
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-rose-500 text-xs font-semibold text-white"
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
