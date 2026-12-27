import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cookie,
  Copy,
  Download,
  ExternalLink,
  Globe,
  HelpCircle,
  Info,
  LayoutGrid,
  LogOut,
  MessageSquarePlus,
  PlusSquare,
  Scale,
  Share,
  Share2,
  Shield,
  ShieldCheck,
  Sliders,
  Smartphone,
  Trash2,
  UserX,
} from 'lucide-react';
import {
  CONFESSIONS,
  GENDER_LABELS,
  GENDERS,
  PREFERRED_CONFESSIONS,
  getAnonymousTag,
  validateWallPseudo,
  type AppScreen,
  type Confession,
  type DestinaUser,
  type Gender,
  type PreferredConfession,
} from '../types/destina';
import { SUPPORTED_LANGUAGES, TRANSLATIONS, type LanguageCode } from '../data/translations';
import { useUI } from '../context/LanguageContext';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { requestOpenConsentBanner } from '../lib/consent';
import { getBrowserNotifPermission, requestBrowserNotifPermission } from '../lib/browserNotifications';
import type { LegalPageKind } from './LegalPages';

type PlusSubView =
  | 'menu'
  | 'profile'
  | 'notifications'
  | 'language'
  | 'install'
  | 'blocked'
  | 'about'
  | 'help'
  | 'privacy'
  | 'terms'
  | 'feedback';

interface MySpaceScreenProps {
  user: DestinaUser;
  bottleCount: number;
  blockedUserIds: string[];
  isAdmin: boolean;
  adminEmailPendingVerification?: boolean;
  openReportsCount?: number;
  isDemoMode: boolean;
  onVerifyAdminGoogle?: () => Promise<void>;
  onSendAdminVerification?: () => Promise<void>;
  onRefreshVerification?: () => Promise<void>;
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
    msgNotifEnabled?: boolean;
    communityNotifEnabled?: boolean;
    prayerNotifEnabled?: boolean;
    dailyVerseNotifEnabled?: boolean;
    dailyVerseTime?: string;
  }) => Promise<void>;
  onUnblock: (blockedId: string) => Promise<void>;
  onOpenAdmin: () => void;
  onSignOut: () => Promise<void>;
  onDeleteAccount: () => Promise<void>;
  onSendFeedback?: (reason: string, details: string) => Promise<void>;
  currentLang?: LanguageCode;
  onSelectLang?: (lang: LanguageCode) => void;
  onNavigate?: (screen: AppScreen) => void;
  onOpenLegal?: (kind: LegalPageKind) => void;
  onOpenCreations?: () => void;
  initialSubView?: { view: PlusSubView; tick: number };
}

interface MenuRowProps {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  onClick: () => void;
  tone?: 'default' | 'gold' | 'danger';
  badgeCount?: number;
  hideChevron?: boolean;
}

const MenuRow: React.FC<MenuRowProps> = ({
  icon,
  title,
  subtitle,
  onClick,
  tone = 'default',
  badgeCount = 0,
  hideChevron = false,
}) => {
  const iconBg =
    tone === 'danger'
      ? 'bg-rose-500/15 text-rose-300'
      : tone === 'gold'
      ? 'bg-[#D4AF37]/18 text-[#D4AF37]'
      : 'bg-[#163160] text-[#E5CA70]';

  const titleColor = tone === 'danger' ? 'text-rose-200' : 'text-white';

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full min-h-[60px] items-center justify-between gap-3.5 px-4 py-3 text-left transition hover:bg-white/[0.035] active:bg-white/[0.06]"
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconBg}`}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <p className={`text-sm sm:text-[15px] font-medium truncate ${titleColor}`}>{title}</p>
          {subtitle && (
            <p className="mt-0.5 text-xs text-[#A9C5DC]/80 truncate">{subtitle}</p>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {badgeCount > 0 && (
          <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#D4AF37] px-1.5 text-[11px] font-bold text-[#0A1633] tabular-nums">
            {badgeCount > 99 ? '99+' : badgeCount}
          </span>
        )}
        {!hideChevron && <ChevronRight className="h-4.5 w-4.5 text-[#A9C5DC]/55" />}
      </div>
    </button>
  );
};

export const MySpaceScreen: React.FC<MySpaceScreenProps> = ({
  user,
  blockedUserIds,
  isAdmin,
  adminEmailPendingVerification = false,
  openReportsCount = 0,
  isDemoMode,
  onVerifyAdminGoogle,
  onSendAdminVerification,
  onRefreshVerification,
  onSavePreferences,
  onUnblock,
  onOpenAdmin,
  onSignOut,
  onDeleteAccount,
  onSendFeedback,
  currentLang = 'fr',
  onSelectLang,
  onOpenLegal,
  onOpenCreations,
  initialSubView,
}) => {
  const t = TRANSLATIONS[currentLang] || TRANSLATIONS.fr;
  const { ui, x } = useUI();
  const { isInstallable, isInstalled, isIOS, iosBrowser, install } = usePWAInstall();

  const [subView, setSubView] = useState<PlusSubView>(initialSubView?.view || 'menu');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement>(null);

  const priorityOrder: LanguageCode[] = ['fr', 'en', 'zh', 'pt', 'ar', 'es'];
  const orderedLanguages = [
    ...priorityOrder
      .map((code) => SUPPORTED_LANGUAGES.find((l) => l.code === code))
      .filter((item): item is (typeof SUPPORTED_LANGUAGES)[number] => Boolean(item)),
    ...SUPPORTED_LANGUAGES.filter((l) => !priorityOrder.includes(l.code)),
  ];

  useEffect(() => {
    if (!langMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLangMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [langMenuOpen]);

  useEffect(() => {
    if (initialSubView && initialSubView.tick > 0) {
      setSubView(initialSubView.view);
    }
  }, [initialSubView]);

  // Profile form state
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
  const [msgNotifEnabled, setMsgNotifEnabled] = useState(user.msgNotifEnabled ?? true);
  const [communityNotifEnabled, setCommunityNotifEnabled] = useState(user.communityNotifEnabled ?? true);
  const [prayerNotifEnabled, setPrayerNotifEnabled] = useState(user.prayerNotifEnabled ?? true);
  const [dailyVerseNotifEnabled, setDailyVerseNotifEnabled] = useState(user.dailyVerseNotifEnabled ?? true);
  const [dailyVerseTime, setDailyVerseTime] = useState(user.dailyVerseTime || '07:00');
  const [browserPerm, setBrowserPerm] = useState<string>(getBrowserNotifPermission());
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pseudoError, setPseudoError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Feedback state
  const [feedbackType, setFeedbackType] = useState('Suggestion d’amélioration');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [sendingFeedback, setSendingFeedback] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState(false);

  const pseudoCheck = validateWallPseudo(wallPseudo, firstName);
  const activeLangInfo =
    SUPPORTED_LANGUAGES.find((l) => l.code === currentLang) || SUPPORTED_LANGUAGES[0];
  const anonTag = getAnonymousTag(user.uid);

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
        msgNotifEnabled,
        communityNotifEnabled,
        prayerNotifEnabled,
        dailyVerseNotifEnabled,
        dailyVerseTime,
      });
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  const handleCopyInstallUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 3000);
    } catch {
      setCopiedUrl(false);
    }
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = feedbackMessage.trim();
    if (clean.length < 5 || sendingFeedback) return;
    setSendingFeedback(true);
    try {
      if (onSendFeedback) {
        await onSendFeedback(feedbackType, clean);
      }
      setFeedbackMessage('');
      setFeedbackSent(true);
    } finally {
      setSendingFeedback(false);
    }
  };

  const renderSubHeader = (title: string, subtitle?: string) => (
    <header className="flex items-center gap-3 pb-2">
      <button
        type="button"
        onClick={() => setSubView('menu')}
        aria-label={ui.plusBack}
        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl border border-[#A9C5DC]/16 bg-[#102244]/85 text-[#A9C5DC] transition hover:text-white"
      >
        <ArrowLeft className="h-5 w-5" />
      </button>
      <div className="min-w-0">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white truncate">
          {title}
        </h1>
        {subtitle && <p className="text-xs text-[#A9C5DC]/80 truncate">{subtitle}</p>}
      </div>
    </header>
  );

  // --- SUB-VIEW: PROFILE & PREFERENCES ---
  if (subView === 'profile') {
    return (
      <div className="space-y-5 pb-8 max-w-3xl">
        {renderSubHeader(ui.plusProfileItem, 'Espace strictement privé · Aucun profil public')}
        <form
          onSubmit={handleSave}
          className="rounded-3xl border border-[#A9C5DC]/14 bg-[#102244]/82 p-5 sm:p-7 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#A9C5DC] mb-1">{ui.spaceFirstName}</label>
              <input
                type="text"
                required
                maxLength={60}
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#A9C5DC]/20 bg-[#08132B] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A9C5DC] mb-1">{ui.spaceAge}</label>
              <div className="flex min-h-[44px] items-center rounded-xl border border-[#A9C5DC]/12 bg-[#08132B]/60 px-3.5 text-sm text-[#A9C5DC] tabular-nums">
                {user.age} ans
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs text-[#A9C5DC]">{ui.spaceWallPseudo}</label>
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
              placeholder={`Ex. ColombeDePaix (par défaut : ${anonTag})`}
              className="w-full min-h-[44px] rounded-xl border border-[#A9C5DC]/20 bg-[#08132B] px-3.5 text-sm text-white placeholder-[#A9C5DC]/45 focus:border-[#D4AF37] focus:outline-none"
            />
            {!pseudoCheck.valid || pseudoError ? (
              <p className="mt-1 text-xs text-rose-300">{pseudoError || pseudoCheck.error}</p>
            ) : (
              <p className="mt-1 text-[11px] text-[#A9C5DC]/65">
                Doit rester différent de votre vrai prénom. En messagerie privée, votre identité
                reste « {anonTag} » jusqu’à révélation mutuelle.
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs text-[#A9C5DC] mb-1">{ui.spaceGender}</label>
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
                        : 'border-[#A9C5DC]/20 bg-[#08132B] text-[#A9C5DC] hover:text-white'
                    }`}
                  >
                    {GENDER_LABELS[g]}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex min-h-[44px] items-center justify-between rounded-xl border border-[#A9C5DC]/12 bg-[#08132B]/60 px-3.5 text-sm text-[#A9C5DC]">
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
              <label className="block text-xs text-[#A9C5DC] mb-1">{ui.spaceCountry}</label>
              <input
                type="text"
                required
                maxLength={80}
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#A9C5DC]/20 bg-[#08132B] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A9C5DC] mb-1">{ui.spaceConfession}</label>
              <select
                value={confession}
                onChange={(e) => setConfession(e.target.value as Confession)}
                className="w-full min-h-[44px] rounded-xl border border-[#A9C5DC]/20 bg-[#08132B] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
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
              {ui.spacePreferredConfession}
            </label>
            <select
              value={preferredConfession}
              onChange={(e) => setPreferredConfession(e.target.value as PreferredConfession)}
              className="w-full min-h-[44px] rounded-xl border border-[#A9C5DC]/20 bg-[#08132B] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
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
              <span>{ui.spaceSaved}</span>
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="min-h-[46px] rounded-xl bg-[#D4AF37] px-6 text-sm font-semibold text-[#0A1633] transition hover:bg-[#E5CA70]"
          >
            {saving ? ui.spaceSaving : ui.spaceSaveBtn}
          </button>
        </form>
      </div>
    );
  }

  // --- SUB-VIEW: NOTIFICATIONS ---
  if (subView === 'notifications') {
    return (
      <div className="space-y-5 pb-8 max-w-2xl">
        {renderSubHeader('Notifications & Alertes', 'Gérez vos push, messages, communauté et verset quotidien')}
        <div className="rounded-3xl border border-[#A9C5DC]/14 bg-[#102244]/82 p-5 sm:p-7 space-y-6">
          <div className="flex items-center justify-between p-4 rounded-2xl border border-[#A9C5DC]/14 bg-[#08132B]/60">
            <div>
              <h2 className="text-sm font-semibold text-white">Notifications système du navigateur</h2>
              <p className="mt-0.5 text-xs text-[#A9C5DC]">
                Statut actuel : <strong className="text-[#E5CA70]">{browserPerm === 'granted' ? 'Autorisées' : browserPerm === 'denied' ? 'Bloquées' : 'Non demandées'}</strong>
              </p>
            </div>
            {browserPerm !== 'granted' && (
              <button
                type="button"
                onClick={async () => {
                  const p = await requestBrowserNotifPermission();
                  setBrowserPerm(p);
                  if (p === 'granted') {
                    setNotificationsEnabled(true);
                  }
                }}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#D4AF37] text-xs font-semibold text-[#0A1633]"
              >
                Activer
              </button>
            )}
          </div>

          <div className="space-y-4 border-t border-[#A9C5DC]/12 pt-4">
            <label className="flex items-center justify-between gap-4 text-sm text-white cursor-pointer">
              <div>
                <p className="font-medium">Bouteilles & Messages privés</p>
                <p className="text-xs text-[#A9C5DC]">Recevoir une alerte à l'arrivée d'une bouteille ou d'un message</p>
              </div>
              <input
                type="checkbox"
                checked={msgNotifEnabled}
                onChange={(e) => setMsgNotifEnabled(e.target.checked)}
                className="h-5 w-5 rounded accent-[#D4AF37]"
              />
            </label>

            <label className="flex items-center justify-between gap-4 text-sm text-white cursor-pointer">
              <div>
                <p className="font-medium">Mur Communautaire</p>
                <p className="text-xs text-[#A9C5DC]">Alertes sur les réactions et commentaires de vos publications</p>
              </div>
              <input
                type="checkbox"
                checked={communityNotifEnabled}
                onChange={(e) => setCommunityNotifEnabled(e.target.checked)}
                className="h-5 w-5 rounded accent-[#D4AF37]"
              />
            </label>

            <label className="flex items-center justify-between gap-4 text-sm text-white cursor-pointer">
              <div>
                <p className="font-medium">Mur de Prière</p>
                <p className="text-xs text-[#A9C5DC]">Alertes lorsque quelqu'un prie pour votre requête</p>
              </div>
              <input
                type="checkbox"
                checked={prayerNotifEnabled}
                onChange={(e) => setPrayerNotifEnabled(e.target.checked)}
                className="h-5 w-5 rounded accent-[#D4AF37]"
              />
            </label>

            <label className="flex items-center justify-between gap-4 text-sm text-white cursor-pointer">
              <div>
                <p className="font-medium">Rappel du Verset Quotidien</p>
                <p className="text-xs text-[#A9C5DC]">Notification quotidienne avec la pensée biblique du jour</p>
              </div>
              <input
                type="checkbox"
                checked={dailyVerseNotifEnabled}
                onChange={(e) => setDailyVerseNotifEnabled(e.target.checked)}
                className="h-5 w-5 rounded accent-[#D4AF37]"
              />
            </label>

            {dailyVerseNotifEnabled && (
              <div className="pl-4 border-l-2 border-[#D4AF37]/30 space-y-1.5 pt-1">
                <label className="block text-xs text-[#A9C5DC]">Heure du rappel quotidien</label>
                <input
                  type="time"
                  value={dailyVerseTime}
                  onChange={(e) => setDailyVerseTime(e.target.value)}
                  className="w-full sm:w-48 min-h-[42px] rounded-xl border border-[#A9C5DC]/20 bg-[#08132B] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                />
                <p className="text-[11px] text-[#A9C5DC]/65">Fuseau horaire local (ex. Afrique/Libreville, Paris, etc.)</p>
              </div>
            )}
          </div>

          {saved && (
            <p className="flex items-center gap-1.5 text-xs text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              <span>Préférences de notification enregistrées.</span>
            </p>
          )}

          <button
            type="button"
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              setSaved(false);
              try {
                await onSavePreferences({
                  firstName,
                  wallPseudo: wallPseudo.trim(),
                  country,
                  confession,
                  preferredConfession,
                  shareConfessionDefault,
                  shareAgeDefault,
                  notificationsEnabled: msgNotifEnabled || communityNotifEnabled || prayerNotifEnabled || dailyVerseNotifEnabled,
                  msgNotifEnabled,
                  communityNotifEnabled,
                  prayerNotifEnabled,
                  dailyVerseNotifEnabled,
                  dailyVerseTime,
                });
                setSaved(true);
              } finally {
                setSaving(false);
              }
            }}
            className="w-full min-h-[46px] rounded-xl bg-[#D4AF37] text-sm font-semibold text-[#0A1633] transition hover:bg-[#E5CA70]"
          >
            {saving ? 'Enregistrement…' : 'Enregistrer mes notifications'}
          </button>
        </div>
      </div>
    );
  }

  // --- SUB-VIEW: LANGUAGE SELECTOR ---
  if (subView === 'language') {
    return (
      <div className="space-y-5 pb-8 max-w-2xl">
        {renderSubHeader(ui.plusLanguageItem, t.selectLanguage || 'Choisir la langue')}
        <div className="rounded-3xl border border-[#A9C5DC]/14 bg-[#102244]/82 divide-y divide-[#A9C5DC]/10 overflow-hidden">
          {SUPPORTED_LANGUAGES.map((l) => {
            const active = l.code === currentLang;
            return (
              <button
                type="button"
                key={l.code}
                onClick={() => {
                  onSelectLang?.(l.code);
                }}
                className="flex w-full min-h-[58px] items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-white/[0.035]"
              >
                <div className="flex items-center gap-3.5">
                  <span className="text-xl leading-none" aria-hidden="true">
                    {l.flag}
                  </span>
                  <div>
                    <p className={`text-sm font-medium ${active ? 'text-[#D4AF37]' : 'text-white'}`}>
                      {l.nativeName}
                    </p>
                    <p className="text-xs text-[#A9C5DC]/75">{l.name}</p>
                  </div>
                </div>
                {active && <Check className="h-5 w-5 text-[#D4AF37] shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // --- SUB-VIEW: INSTALL APP (PWA / iOS / Android) ---
  if (subView === 'install') {
    return (
      <div className="space-y-5 pb-8 max-w-2xl">
        {renderSubHeader(ui.plusInstallItem, 'Accès rapide depuis votre écran d’accueil')}
        <section className="rounded-3xl border border-[#A9C5DC]/14 bg-[#102244]/82 p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-4">
            <img
              src="/apple-touch-icon.png"
              alt="Icône DESTINA"
              className="h-14 w-14 rounded-2xl border border-[#D4AF37]/40 shadow-md shrink-0"
            />
            <div>
              <h2 className="font-display text-2xl text-white">DESTINA sur votre appareil</h2>
              <p className="text-xs text-[#A9C5DC]">
                Ouvrez l’application en plein écran et consultez vos versets et études même hors connexion.
              </p>
            </div>
          </div>

          {isInstalled ? (
            <div className="flex items-center gap-3 rounded-2xl border border-emerald-400/35 bg-emerald-500/12 p-4 text-sm text-emerald-200">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>{ui.plusInstallDone} — vous utilisez déjà la version installée.</span>
            </div>
          ) : isInstallable ? (
            <button
              type="button"
              onClick={() => void install()}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D4AF37] px-5 text-sm font-semibold text-[#0A1633] transition hover:bg-[#E5CA70]"
            >
              <Download className="h-4.5 w-4.5" />
              <span>Installer DESTINA maintenant</span>
            </button>
          ) : (
            <div className="space-y-3">
              {isIOS && iosBrowser === 'inapp' && (
                <div className="rounded-2xl border border-amber-400/35 bg-amber-500/12 p-4 text-xs text-amber-100 space-y-2.5">
                  <div className="flex items-start gap-2">
                    <ExternalLink className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
                    <p className="leading-relaxed">
                      Vous utilisez un navigateur intégré (WhatsApp, Instagram, etc.). Copiez ce lien et ouvrez-le dans <strong>Safari</strong>.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyInstallUrl()}
                    className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 text-xs font-bold text-[#0A1633]"
                  >
                    {copiedUrl ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    <span>{copiedUrl ? 'Lien copié !' : 'Copier le lien pour Safari'}</span>
                  </button>
                </div>
              )}

              <ol className="space-y-2.5">
                <li className="flex items-center gap-3 rounded-2xl border border-[#A9C5DC]/14 bg-[#08132B]/70 p-3.5 text-xs sm:text-sm">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/18 text-sky-300">
                    <Share className="h-5 w-5" />
                  </div>
                  <p className="text-[#E8EEF5]">
                    <strong className="text-[#E5CA70]">1.</strong> Touchez <strong>Partager</strong> sur iPhone (ou le menu ⋮ sur Android Chrome).
                  </p>
                </li>
                <li className="flex items-center gap-3 rounded-2xl border border-[#A9C5DC]/14 bg-[#08132B]/70 p-3.5 text-xs sm:text-sm">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white">
                    <PlusSquare className="h-5 w-5" />
                  </div>
                  <p className="text-[#E8EEF5]">
                    <strong className="text-[#E5CA70]">2.</strong> Choisissez <strong>« Sur l’écran d’accueil »</strong> ou <strong>« Installer l’application »</strong>.
                  </p>
                </li>
                <li className="flex items-center gap-3 rounded-2xl border border-[#A9C5DC]/14 bg-[#08132B]/70 p-3.5 text-xs sm:text-sm">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/20 text-[#E5CA70]">
                    <Smartphone className="h-5 w-5" />
                  </div>
                  <p className="text-[#E8EEF5]">
                    <strong className="text-[#E5CA70]">3.</strong> Validez avec <strong>« Ajouter »</strong> : l’icône DESTINA apparaît sur votre téléphone.
                  </p>
                </li>
              </ol>
            </div>
          )}
        </section>
      </div>
    );
  }

  // --- SUB-VIEW: BLOCKED USERS & LOG SUMMARY ---
  if (subView === 'blocked') {
    return (
      <div className="space-y-5 pb-8 max-w-2xl">
        {renderSubHeader(ui.spaceBlockedTitle)}
        <section className="rounded-3xl border border-[#A9C5DC]/14 bg-[#102244]/82 p-5 sm:p-6 space-y-4">

          {blockedUserIds.length === 0 ? (
            <p className="py-4 text-center text-sm text-[#A9C5DC]/80">{ui.spaceNoBlocked}</p>
          ) : (
            <div className="space-y-2.5">
              {blockedUserIds.map((bid) => (
                <div
                  key={bid}
                  className="flex items-center justify-between rounded-2xl border border-[#A9C5DC]/14 bg-[#08132B]/65 px-4 py-3 text-xs"
                >
                  <span className="text-white font-medium">{getAnonymousTag(bid)}</span>
                  <button
                    type="button"
                    onClick={() => void onUnblock(bid)}
                    className="font-semibold text-[#D4AF37] hover:underline"
                  >
                    {ui.spaceUnblock}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  // --- SUB-VIEW: HELP ---
  if (subView === 'help') {
    return (
      <div className="space-y-5 pb-8 max-w-2xl">
        {renderSubHeader(ui.plusHelpItem, 'Comprendre le fonctionnement de DESTINA')}
        <div className="rounded-3xl border border-[#A9C5DC]/14 bg-[#102244]/82 p-5 sm:p-6 space-y-4 text-sm text-[#A9C5DC] leading-relaxed">
          <div>
            <h2 className="font-display text-xl text-white">1. Bouteilles à la mer</h2>
            <p className="mt-1 text-xs sm:text-sm">
              Aucun catalogue ni balayage de profils : chaque bouteille est confiée au hasard bienveillant de la communauté (mise en relation Femme ↔ Homme).
            </p>
          </div>
          <div className="border-t border-[#A9C5DC]/12 pt-4">
            <h2 className="font-display text-xl text-white">2. Rencontre anonyme de 7 jours</h2>
            <p className="mt-1 text-xs sm:text-sm">
              Une discussion privée s’ouvre pour une semaine. Les numéros de téléphone et adresses e-mail sont automatiquement masqués pour protéger chacun.
            </p>
          </div>
          <div className="border-t border-[#A9C5DC]/12 pt-4">
            <h2 className="font-display text-xl text-white">3. Décision au bout de 7 jours</h2>
            <p className="mt-1 text-xs sm:text-sm">
              Après 6 jours d’échange (et au 7e jour), chacun choisit librement : accepter de se dévoiler, continuer en anonymat pour 7 jours supplémentaires, ou arrêter là.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // --- SUB-VIEW: PRIVACY ---
  if (subView === 'privacy') {
    return (
      <div className="space-y-5 pb-8 max-w-2xl">
        {renderSubHeader(ui.plusPrivacyItem, 'Protection de votre identité')}
        <div className="rounded-3xl border border-[#A9C5DC]/14 bg-[#102244]/82 p-5 sm:p-6 space-y-3 text-xs sm:text-sm text-[#A9C5DC] leading-relaxed">
          <p className="text-white font-medium">
            DESTINA ne publie jamais votre vrai prénom, votre âge ni votre adresse e-mail.
          </p>
          <p>
            Dans les discussions privées, vous apparaissez sous un identifiant anonyme unique ({anonTag}). Sur le Mur communautaire, seul votre pseudo anonyme choisi est affiché.
          </p>
          <p>
            Si vous quittez une rencontre avant son terme ou bloquez un compte, une exclusion bilatérale empêche les deux comptes de se recroiser. Vous pouvez supprimer définitivement votre compte à tout moment depuis Plus.
          </p>
        </div>
      </div>
    );
  }

  // --- SUB-VIEW: TERMS ---
  if (subView === 'terms') {
    return (
      <div className="space-y-5 pb-8 max-w-2xl">
        {renderSubHeader(ui.plusTermsItem, 'Charte de respect et bienveillance')}
        <div className="rounded-3xl border border-[#A9C5DC]/14 bg-[#102244]/82 p-5 sm:p-6 space-y-3 text-xs sm:text-sm text-[#A9C5DC] leading-relaxed">
          <p>
            L’accès à DESTINA est réservé aux personnes majeures (18 ans et plus) qui s’engagent à communiquer dans le respect, la pudeur et l’écoute fraternelle.
          </p>
          <p>
            Tout propos injurieux, harcèlement, sollicitation financière ou tentative de contournement de l’anonymat entraîne une suspension immédiate par la modération.
          </p>
          <p>
            Les contenus bibliques s’appuient sur des versions libres de droits (Louis Segond 1910, World English Bible) et des études doctrinales présentées selon la compréhension adventiste des Écritures.
          </p>
        </div>
      </div>
    );
  }

  // --- SUB-VIEW: ABOUT ---
  if (subView === 'about') {
    return (
      <div className="space-y-5 pb-8 max-w-2xl">
        {renderSubHeader(ui.spaceAboutTitle, 'Notre mission')}
        <div className="rounded-3xl border border-[#A9C5DC]/14 bg-[#102244]/82 p-6 space-y-5">
          <div>
            <p className="font-display text-3xl tracking-[0.14em] text-[#D4AF37]">DESTINA</p>
            <p className="mt-1 font-display text-lg italic text-white">
              « {t.slogan || 'Laisse Dieu écrire la rencontre.'} »
            </p>
            <p className="mt-3 text-xs sm:text-sm text-[#A9C5DC] leading-relaxed">
              DESTINA réunit la prière communautaire, l’étude de la Parole de Dieu et la rencontre chrétienne sincère sans exposition publique ni superficialité.
            </p>
          </div>
          <div className="flex items-center justify-between border-t border-[#A9C5DC]/12 pt-4">
            <img
              src="/seilah-logo.png"
              alt="SEILAH — marque déposée"
              className="h-6 w-auto object-contain opacity-85 mix-blend-screen"
            />
            <span className="text-xs text-[#A9C5DC]/70">Marque déposée · © SEILAH</span>
          </div>
        </div>
      </div>
    );
  }

  // --- SUB-VIEW: FEEDBACK / REPORT ---
  if (subView === 'feedback') {
    return (
      <div className="space-y-5 pb-8 max-w-2xl">
        {renderSubHeader(ui.plusFeedbackItem, 'Votre avis aide à améliorer DESTINA')}
        <form
          onSubmit={handleSubmitFeedback}
          className="rounded-3xl border border-[#A9C5DC]/14 bg-[#102244]/82 p-5 sm:p-6 space-y-4"
        >
          <div>
            <label className="block text-xs text-[#A9C5DC] mb-1">Objet</label>
            <select
              value={feedbackType}
              onChange={(e) => setFeedbackType(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#A9C5DC]/20 bg-[#08132B] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
            >
              <option value="Suggestion d’amélioration">Suggestion d’amélioration</option>
              <option value="Problème technique">Problème technique</option>
              <option value="Question ou remarque">Question ou remarque</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#A9C5DC] mb-1">Votre message</label>
            <textarea
              rows={4}
              required
              minLength={5}
              maxLength={500}
              value={feedbackMessage}
              onChange={(e) => {
                setFeedbackMessage(e.target.value);
                setFeedbackSent(false);
              }}
              placeholder="Décrivez votre idée ou le problème rencontré…"
              className="w-full rounded-xl border border-[#A9C5DC]/20 bg-[#08132B] p-3.5 text-sm text-white placeholder-[#A9C5DC]/45 focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          {feedbackSent && (
            <p className="flex items-center gap-1.5 text-xs text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              <span>Merci ! Votre message a bien été transmis.</span>
            </p>
          )}
          <button
            type="submit"
            disabled={sendingFeedback || feedbackMessage.trim().length < 5}
            className="w-full min-h-[46px] rounded-xl bg-[#D4AF37] text-sm font-semibold text-[#0A1633] transition hover:bg-[#E5CA70] disabled:opacity-45"
          >
            {sendingFeedback ? 'Envoi…' : 'Envoyer à l’équipe'}
          </button>
        </form>
      </div>
    );
  }

  // --- MAIN "PLUS" GROUPED SETTINGS MENU ---
  return (
    <div className="space-y-5 pb-8 max-w-2xl">
      <header>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
          {ui.spaceTitle}
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-[#A9C5DC]/85">
          {ui.spaceSubtitle}
        </p>
        <p className="mt-1.5 text-[11px] text-[#E5CA70]/85 truncate">
          {isDemoMode
            ? x.plusCurrentSessionDemo
            : `${x.plusConnectedAccount} : ${user.email}`}
        </p>
      </header>

      {adminEmailPendingVerification && (
        <section className="rounded-3xl border border-[#D4AF37]/45 bg-[#D4AF37]/10 p-4 sm:p-5 space-y-3 shadow-lg">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/20 text-[#D4AF37]">
              <Shield className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-white">
                Activer l’accès Administration DESTINA
              </h2>
              <p className="mt-1 text-xs text-[#A9C5DC] leading-relaxed">
                Votre compte administrateur (<strong className="text-white">{user.email}</strong>) est
                connecté par mot de passe, mais l’adresse e-mail n’est pas encore vérifiée. Validez-la
                pour débloquer la modération :
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {onVerifyAdminGoogle && (
              <button
                type="button"
                onClick={() => void onVerifyAdminGoogle()}
                className="min-h-[40px] rounded-xl bg-[#D4AF37] px-3.5 text-xs font-semibold text-[#0A1633] hover:bg-[#E5CA70]"
              >
                Valider avec Google (immédiat)
              </button>
            )}
            {onSendAdminVerification && (
              <button
                type="button"
                onClick={() => void onSendAdminVerification()}
                className="min-h-[40px] rounded-xl border border-[#D4AF37]/45 bg-[#0A1633]/65 px-3.5 text-xs font-medium text-[#E5CA70] hover:bg-[#0A1633]"
              >
                Envoyer l’e-mail de vérification
              </button>
            )}
            {onRefreshVerification && (
              <button
                type="button"
                onClick={() => void onRefreshVerification()}
                className="min-h-[40px] rounded-xl border border-[#A9C5DC]/25 px-3.5 text-xs font-medium text-[#A9C5DC] hover:text-white"
              >
                J’ai validé le lien (actualiser)
              </button>
            )}
          </div>
        </section>
      )}

      {/* Partager DESTINA */}
      <section className="rounded-2xl border border-[#A9C5DC]/14 bg-[#102244]/82 overflow-hidden">
        <button
          type="button"
          onClick={() => {
            if (typeof navigator !== 'undefined' && navigator.share) {
              navigator
                .share({
                  title: 'DESTINA',
                  text: `DESTINA · ${t.slogan || ''}`,
                  url: window.location.href,
                })
                .catch(() => {});
            } else {
              void handleCopyInstallUrl();
            }
          }}
          className="flex w-full min-h-[64px] items-center justify-between gap-3.5 px-4 py-3 text-left transition hover:bg-white/[0.035] active:bg-white/[0.06] group"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/16 text-[#E5CA70]">
              <Share2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm sm:text-[15px] font-medium text-white group-hover:text-[#D4AF37] transition-colors truncate">
                {x.shareApp}
              </p>
              <p className="mt-0.5 text-xs text-[#A9C5DC]/80 truncate">
                {copiedUrl ? x.linkCopied : x.inviteFriends}
              </p>
            </div>
          </div>
          <ChevronRight className="h-4.5 w-4.5 text-[#A9C5DC]/45 group-hover:text-[#D4AF37] transition-colors shrink-0" />
        </button>
      </section>

      {/* Section Compte */}
      <section className="space-y-2">
        <h2 className="px-3 text-xs font-semibold text-[#A9C5DC]/80">
          {x.accountSection}
        </h2>
        <div className="rounded-2xl border border-[#A9C5DC]/14 bg-[#102244]/82 divide-y divide-white/[0.06] overflow-hidden">
          <MenuRow
            icon={<Sliders className="h-5 w-5" />}
            title={ui.plusProfileItem}
            subtitle={x.plusProfileSub}
            onClick={() => setSubView('profile')}
          />
          <MenuRow
            icon={<Bell className="h-5 w-5" />}
            title="Notifications & alertes"
            subtitle="Gérez vos push, messages, communauté et verset quotidien"
            onClick={() => setSubView('notifications')}
          />
          <MenuRow
            icon={<Download className="h-5 w-5" />}
            title={ui.plusInstallItem}
            subtitle={isInstalled ? ui.plusInstallDone : x.plusInstallSub}
            onClick={() => setSubView('install')}
          />
          <MenuRow
            icon={<UserX className="h-5 w-5" />}
            title={ui.spaceBlockedTitle}
            subtitle={x.plusBlockedSub}
            onClick={() => setSubView('blocked')}
          />
          {isAdmin && (
            <MenuRow
              icon={<Shield className="h-5 w-5" />}
              title={ui.spaceOpenAdmin}
              subtitle={x.plusAdminSub}
              tone="gold"
              badgeCount={openReportsCount}
              onClick={onOpenAdmin}
            />
          )}
        </div>
      </section>

      {/* Section Aide & informations */}
      <section className="space-y-2">
        <h2 className="px-3 text-xs font-semibold text-[#A9C5DC]/80">
          {x.helpSection}
        </h2>
        <div className="rounded-2xl border border-[#A9C5DC]/14 bg-[#102244]/82 divide-y divide-white/[0.06] overflow-hidden">
          <MenuRow
            icon={<HelpCircle className="h-5 w-5" />}
            title={ui.plusHelpItem}
            subtitle={x.plusHelpSub}
            onClick={() => setSubView('help')}
          />
          <MenuRow
            icon={<Info className="h-5 w-5" />}
            title={ui.spaceAboutTitle}
            subtitle={x.plusAboutSub}
            onClick={() => setSubView('about')}
          />
          <MenuRow
            icon={<ShieldCheck className="h-5 w-5" />}
            title={ui.plusPrivacyItem}
            subtitle={x.plusPrivacySub}
            onClick={() => setSubView('privacy')}
          />
          <MenuRow
            icon={<Scale className="h-5 w-5" />}
            title={ui.plusTermsItem}
            subtitle={x.plusTermsSub}
            onClick={() => setSubView('terms')}
          />
          <MenuRow
            icon={<MessageSquarePlus className="h-5 w-5" />}
            title={ui.plusFeedbackItem}
            subtitle={x.plusFeedbackSub}
            onClick={() => {
              setFeedbackSent(false);
              setSubView('feedback');
            }}
          />
        </div>
      </section>

      {/* Section Langue — single compact dropdown closed by default */}
      <section className="space-y-2" ref={langMenuRef}>
        <h2 className="px-3 text-xs font-semibold text-[#A9C5DC]/80">
          {x.languageSection}
        </h2>
        <div className="relative">
          <button
            type="button"
            onClick={() => setLangMenuOpen((v) => !v)}
            aria-expanded={langMenuOpen}
            className="flex w-full min-h-[58px] items-center justify-between gap-3 rounded-2xl border border-[#A9C5DC]/14 bg-[#102244]/82 px-4 py-3 text-left transition hover:border-[#D4AF37]/45"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#163160] text-[#E5CA70]">
                <Globe className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-white truncate">
                  {activeLangInfo.flag} {activeLangInfo.nativeName}
                </p>
                <p className="text-xs text-[#A9C5DC]/75 truncate">{activeLangInfo.name}</p>
              </div>
            </div>
            <ChevronDown
              className={`h-4.5 w-4.5 shrink-0 text-[#D4AF37] transition-transform duration-200 ${
                langMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {langMenuOpen && (
            <div className="mt-2 rounded-2xl border border-[#D4AF37]/28 bg-[#0D1D3B]/98 p-2 shadow-lg divide-y divide-white/[0.06] max-h-72 overflow-y-auto">
              {orderedLanguages.map((l) => {
                const active = l.code === currentLang;
                return (
                  <button
                    type="button"
                    key={l.code}
                    onClick={() => {
                      onSelectLang?.(l.code);
                      setLangMenuOpen(false);
                    }}
                    className={`flex w-full min-h-[48px] items-center justify-between gap-3 rounded-2xl px-3.5 py-2 text-left transition ${
                      active
                        ? 'bg-[#D4AF37]/18 text-[#F2CE5B]'
                        : 'text-white hover:bg-white/[0.05]'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span className="text-lg leading-none" aria-hidden="true">
                        {l.flag}
                      </span>
                      <span className="truncate text-sm font-medium">{l.nativeName}</span>
                    </span>
                    {active && <Check className="h-4 w-4 text-[#D4AF37] shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {onOpenCreations && (
        <section className="rounded-2xl border border-[#A9C5DC]/14 bg-[#102244]/82 overflow-hidden">
          <MenuRow
            icon={<LayoutGrid className="h-5 w-5" />}
            title="Mes créations"
            subtitle="Autres applications indépendantes du créateur de Destina"
            onClick={onOpenCreations}
          />
        </section>
      )}

      {/* Legal & Privacy Preferences */}
      <section className="rounded-2xl border border-[#A9C5DC]/14 bg-[#102244]/82 divide-y divide-white/[0.06] overflow-hidden">
        <MenuRow
          icon={<Cookie className="h-5 w-5" />}
          title="Préférences cookies & statistiques"
          subtitle="Accepter ou refuser les mesures d’audience anonymes"
          onClick={requestOpenConsentBanner}
        />
        {onOpenLegal && (
          <>
            <MenuRow
              icon={<Scale className="h-5 w-5" />}
              title="Mentions légales"
              onClick={() => onOpenLegal('mentions-legales')}
            />
            <MenuRow
              icon={<Shield className="h-5 w-5" />}
              title="Politique de confidentialité"
              onClick={() => onOpenLegal('confidentialite')}
            />
            <MenuRow
              icon={<ShieldCheck className="h-5 w-5" />}
              title="Conditions générales d’utilisation (CGU)"
              onClick={() => onOpenLegal('cgu')}
            />
          </>
        )}
      </section>

      {/* Session */}
      <section className="rounded-2xl border border-[#A9C5DC]/14 bg-[#102244]/82 divide-y divide-white/[0.06] overflow-hidden">
        <MenuRow
          icon={<LogOut className="h-5 w-5" />}
          title={isDemoMode ? x.plusExitDemo : t.signOut || 'Déconnexion'}
          subtitle={x.plusSignOutSub}
          onClick={() => void onSignOut()}
          hideChevron
        />
        {!isDemoMode && (
          <MenuRow
            icon={<Trash2 className="h-5 w-5" />}
            title={ui.spaceDeleteAccount}
            subtitle={x.plusDeleteSub}
            tone="danger"
            onClick={() => setConfirmDelete(true)}
            hideChevron
          />
        )}
      </section>

      {confirmDelete && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDelete(false);
          }}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#060D20]/82 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#A9C5DC]/20 bg-[#142B50] p-6 shadow-xl">
            <h2 className="font-display text-2xl text-white">{ui.spaceDeleteAccount} ?</h2>
            <p className="mt-2 text-xs text-[#A9C5DC] leading-relaxed">
              Votre profil, vos bouteilles en attente, vos notifications, vos blocages, vos
              publications, vos demandes de prière et vos données bibliques personnelles seront
              supprimés de Firestore, puis votre compte d’authentification sera effacé. Les
              conversations déjà partagées avec d’autres membres et les signalements de sécurité
              peuvent être conservés par respect pour les autres utilisateurs et obligations légales.
            </p>
            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="flex-1 min-h-[44px] rounded-xl border border-[#A9C5DC]/25 text-xs text-[#A9C5DC]"
              >
                {x.cancel}
              </button>
              <button
                type="button"
                onClick={async () => {
                  setConfirmDelete(false);
                  await onDeleteAccount();
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-rose-500 text-xs font-semibold text-white"
              >
                {ui.spaceConfirmDelete}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
