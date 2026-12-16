import React, { useMemo, useState } from 'react';
import {
  Bell,
  Bookmark,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  HeartHandshake,
  MailOpen,
  MessageCircle,
  Send,
  Share2,
  Users,
  X,
} from 'lucide-react';
import { getEnrichedDailyVerse } from '../data/bibleContent';
import { TRANSLATIONS, type LanguageCode } from '../data/translations';
import type { BibleResourceDoc, BibleSubSection } from '../types/bible';
import { LanguageSelector } from './LanguageSelector';
import {
  formatRelativeDate,
  getCountdownState,
  USER_STATUS_LABELS,
  type AppScreen,
  type DestinaNotification,
  type DestinaUser,
  type EncounterRecord,
} from '../types/destina';
import { IOSInstallBanner, PWAInstallButton } from './PWAInstallButton';

interface HomeScreenProps {
  user: DestinaUser;
  activeEncounter: EncounterRecord | null;
  notifications: DestinaNotification[];
  serverNowMs: number;
  isDemoMode: boolean;
  onNavigate: (screen: AppScreen, bottleTab?: 'write' | 'receive' | 'log') => void;
  onMarkNotificationRead: (id: string) => void;
  onOpenBible?: (sub?: BibleSubSection, ref?: string) => void;
  onSaveDailyVerse?: (v: { reference: string; text: string; dateKey: string }) => void;
  onNotify?: (text: string, tone?: 'gold' | 'info') => void;
  dailyVerseOverride?: BibleResourceDoc | null;
  currentLang?: LanguageCode;
  onSelectLang?: (lang: LanguageCode) => void;
}

const BOTTLE_IMG = '/src/assets/images/destina_bottle_floating_1797354529437.jpg';

export const HomeScreen: React.FC<HomeScreenProps> = ({
  user,
  activeEncounter,
  notifications,
  serverNowMs,
  isDemoMode,
  onNavigate,
  onMarkNotificationRead,
  onOpenBible,
  onSaveDailyVerse,
  onNotify,
  dailyVerseOverride,
  currentLang = 'fr',
  onSelectLang,
}) => {
  const t = TRANSLATIONS[currentLang] || TRANSLATIONS.fr;
  const [notifOpen, setNotifOpen] = useState(false);
  const [verseExpanded, setVerseExpanded] = useState(false);
  const baseVerse = useMemo(() => getEnrichedDailyVerse(), []);
  const verse = useMemo(() => {
    if (!dailyVerseOverride) return baseVerse;
    return {
      dateKey: dailyVerseOverride.subtitle || baseVerse.dateKey,
      reference: dailyVerseOverride.reference || baseVerse.reference,
      text: dailyVerseOverride.title || baseVerse.text,
      theme: dailyVerseOverride.theme || baseVerse.theme,
      meditation: dailyVerseOverride.content || baseVerse.meditation,
      explanation: dailyVerseOverride.extra || baseVerse.explanation,
      application: baseVerse.application,
      prayer: baseVerse.prayer,
      isAdminOverride: true,
    };
  }, [baseVerse, dailyVerseOverride]);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleShareVerse = async () => {
    const shareText = `Verset du jour (${verse.reference}) : « ${verse.text} » — DESTINA`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `Verset du jour · ${verse.reference}`, text: shareText });
        return;
      }
      await navigator.clipboard.writeText(shareText);
      onNotify?.('Verset copié pour le partager.');
    } catch {
      onNotify?.('Partage annulé ou non disponible.', 'info');
    }
  };

  const countdown = activeEncounter
    ? getCountdownState(activeEncounter.startedAtMs, activeEncounter.endsAtMs, serverNowMs)
    : null;

  const statusText = activeEncounter
    ? activeEncounter.status === 'revealed'
      ? 'Révélation mutuelle validée'
      : countdown?.isRevealWindow
      ? USER_STATUS_LABELS.pending_revelation
      : USER_STATUS_LABELS.active_encounter
    : USER_STATUS_LABELS[user.status] || USER_STATUS_LABELS.available;

  return (
    <div className="space-y-6 pb-8">
      {/* Compact Header */}
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-[0.12em] text-[#D4AF37]">
            DESTINA
          </h1>
          <p className="text-xs text-[#A9C5DC]">
            {t.slogan || 'Laisse Dieu écrire la rencontre.'}
            {isDemoMode ? ` · ${t.demoMode || 'Mode démonstration'}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onSelectLang && (
            <div className="lg:hidden">
              <LanguageSelector
                currentLang={currentLang}
                onSelectLang={onSelectLang}
                compact
              />
            </div>
          )}
          <PWAInstallButton compact />
          <button
            onClick={() => setNotifOpen(true)}
            aria-label="Notifications"
            className="relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#A9C5DC]/20 bg-[#142B50]/70 text-[#A9C5DC] transition hover:text-white hover:border-[#D4AF37]/40"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute top-2 right-2 h-2.5 w-2.5 rounded-full bg-[#D4AF37]" />
            )}
          </button>
        </div>
      </header>

      {/* Easy 3-step iPhone install banner (shown only on iOS when not yet installed) */}
      <IOSInstallBanner />

      {/* Active Encounter Card (when present) */}
      {activeEncounter && (
        <button
          onClick={() =>
            onNavigate(activeEncounter.status === 'revealed' ? 'revelation' : 'chat')
          }
          className="w-full rounded-3xl border border-[#D4AF37]/45 bg-[#142B50]/90 p-5 text-left transition hover:border-[#D4AF37]"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#D4AF37]/20 text-[#D4AF37]">
                <MessageCircle className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-[#D4AF37]">
                  {activeEncounter.status === 'revealed'
                    ? 'Rencontre révélée'
                    : countdown?.summary || 'Rencontre en cours'}
                </p>
                <p className="truncate font-display text-2xl font-semibold text-white">
                  Discussion avec Anonymat
                </p>
                <p className="text-xs text-[#A9C5DC] truncate">
                  {activeEncounter.category} · Une seule rencontre active à la fois
                </p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-[#D4AF37]" />
          </div>
          {activeEncounter.status === 'active' && countdown && (
            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#0A1633]">
              <div
                className="h-full rounded-full bg-[#D4AF37] transition-all"
                style={{ width: `${countdown.progressPct}%` }}
              />
            </div>
          )}
        </button>
      )}

      {/* Main focal ocean & bottle block */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 overflow-hidden rounded-3xl border border-[#A9C5DC]/18 bg-[#142B50]/75 flex flex-col">
          <div className="relative h-48 sm:h-56 overflow-hidden">
            <img
              src={BOTTLE_IMG}
              alt="Bouteille flottant sur l'océan nocturne"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover animate-destina-float"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#142B50] via-[#142B50]/35 to-transparent" />
            <div className="absolute bottom-3 left-5 right-5 flex items-center justify-between text-xs text-[#A9C5DC]">
              <span>État : <strong className="text-white">{statusText}</strong></span>
              <span className="tabular-nums">Bonjour {user.firstName}</span>
            </div>
          </div>

          <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
                Confiez vos mots à la mer
              </h2>
              <p className="mt-1.5 text-sm text-[#A9C5DC] leading-relaxed">
                {activeEncounter
                  ? 'Votre rencontre active occupe tout votre espace de dialogue. Vous pourrez recevoir une nouvelle bouteille une fois celle-ci terminée.'
                  : 'Aucune recherche ni sélection de profil : écrivez sincèrement ou découvrez la bouteille que la mer vous apporte.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                onClick={() => onNavigate('bottle', 'write')}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#0A1633] transition hover:bg-[#E5CA70] active:scale-[0.98]"
              >
                <Send className="h-4 w-4 shrink-0" />
                <span>{t.launchBottle || 'Lancer une bouteille'}</span>
              </button>
              <button
                onClick={() => onNavigate('bottle', 'receive')}
                disabled={Boolean(activeEncounter)}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#A9C5DC]/28 bg-[#0A1633]/60 px-5 py-3 text-sm font-medium text-white transition hover:border-[#D4AF37]/60 disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <MailOpen className="h-4 w-4 shrink-0 text-[#D4AF37]" />
                <span>{t.receiveBottle || 'Recevoir une bouteille'}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Right column: Enriched Verse of the day & community/Bible pillars */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="rounded-3xl border border-[#D4AF37]/28 bg-[#142B50]/75 p-5 sm:p-6 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-[#D4AF37] font-medium">
                {t.dailyVerse || 'Verset du jour'} · {verse.reference}
              </span>
              <span className="text-[#A9C5DC]/80">{verse.theme}</span>
            </div>

            <p className="font-display text-xl sm:text-2xl italic leading-snug text-white">
              « {verse.text} »
            </p>

            {verseExpanded && (
              <div className="space-y-3 border-t border-[#A9C5DC]/15 pt-3 text-xs leading-relaxed text-[#E8EEF5]">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#D4AF37] font-medium">
                    Méditation
                  </p>
                  <p className="mt-1 text-[#A9C5DC]">{verse.meditation}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#D4AF37] font-medium">
                    Explication
                  </p>
                  <p className="mt-1 text-[#A9C5DC]">{verse.explanation}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#D4AF37] font-medium">
                    Application pratique
                  </p>
                  <p className="mt-1 text-[#A9C5DC]">{verse.application}</p>
                </div>
                <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#0A1633]/65 p-3">
                  <p className="text-[11px] uppercase tracking-wider text-[#D4AF37] font-medium">
                    Courte prière
                  </p>
                  <p className="mt-1 italic text-white/90">{verse.prayer}</p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setVerseExpanded((v) => !v)}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#A9C5DC]/25 bg-[#0A1633]/55 px-3 text-xs font-medium text-white transition hover:border-[#D4AF37]/55"
              >
                {verseExpanded ? (
                  <>
                    <ChevronUp className="h-3.5 w-3.5 text-[#D4AF37]" />
                    <span>Réduire</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3.5 w-3.5 text-[#D4AF37]" />
                    <span>Méditer</span>
                  </>
                )}
              </button>

              {onOpenBible && (
                <button
                  type="button"
                  onClick={() => onOpenBible('reader', verse.reference)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/35 px-3 text-xs font-medium text-[#E5CA70] transition hover:bg-[#D4AF37]/25"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Lire</span>
                </button>
              )}

              {onSaveDailyVerse && (
                <button
                  type="button"
                  onClick={() =>
                    onSaveDailyVerse({
                      reference: verse.reference,
                      text: verse.text,
                      dateKey: verse.dateKey,
                    })
                  }
                  aria-label="Sauvegarder le verset du jour"
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#A9C5DC]/20 px-2.5 text-xs text-[#A9C5DC] transition hover:text-white hover:border-[#D4AF37]/45"
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Sauver</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => void handleShareVerse()}
                aria-label="Partager le verset du jour"
                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#A9C5DC]/20 px-2.5 text-xs text-[#A9C5DC] transition hover:text-white hover:border-[#D4AF37]/45"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Partager</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5 flex-1">
            <button
              onClick={() => (onOpenBible ? onOpenBible('reader') : onNavigate('bible'))}
              className="flex items-center justify-between gap-4 rounded-2xl border border-[#D4AF37]/35 bg-[#142B50]/80 p-4 text-left transition hover:border-[#D4AF37]"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/20 text-[#D4AF37]">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">Ma Bible & Études</p>
                  <p className="text-xs text-[#A9C5DC]">
                    66 livres · 28 études · Plans & méditations
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#D4AF37]" />
            </button>

            <button
              onClick={() => onNavigate('community')}
              className="flex items-center justify-between gap-4 rounded-2xl border border-[#A9C5DC]/18 bg-[#142B50]/65 p-4 text-left transition hover:border-[#D4AF37]/45"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0A1633] text-[#D4AF37]">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">
                    {t.communityWall || 'Mur communautaire'}
                  </p>
                  <p className="text-xs text-[#A9C5DC]">
                    {t.communityDesc || 'Témoignages & réflexions anonymes'}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#A9C5DC]" />
            </button>

            <button
              onClick={() => onNavigate('prayers')}
              className="flex items-center justify-between gap-4 rounded-2xl border border-[#A9C5DC]/18 bg-[#142B50]/65 p-4 text-left transition hover:border-[#D4AF37]/45"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0A1633] text-[#D4AF37]">
                  <HeartHandshake className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">
                    {t.prayerWall || 'Mur de prière'}
                  </p>
                  <p className="text-xs text-[#A9C5DC]">
                    {t.prayerDesc || 'Intercession & prières exaucées'}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#A9C5DC]" />
            </button>
          </div>
        </div>
      </div>

      {/* Notifications Drawer */}
      {notifOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#060D20]/75 backdrop-blur-sm">
          <div className="flex h-full w-full max-w-sm flex-col border-l border-[#A9C5DC]/20 bg-[#0F2142] p-5">
            <div className="flex items-center justify-between border-b border-[#A9C5DC]/15 pb-4">
              <h2 className="font-display text-2xl text-white">Notifications</h2>
              <button
                onClick={() => setNotifOpen(false)}
                aria-label="Fermer"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#A9C5DC] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex-1 overflow-y-auto space-y-3">
              {notifications.length === 0 ? (
                <p className="py-10 text-center text-sm text-[#A9C5DC]">
                  Aucune notification pour le moment.
                </p>
              ) : (
                notifications.map((n) => (
                  <button
                    key={n.id}
                    onClick={() => {
                      if (!n.read) onMarkNotificationRead(n.id);
                    }}
                    className={`w-full rounded-2xl border p-4 text-left transition ${
                      n.read
                        ? 'border-[#A9C5DC]/12 bg-[#0A1633]/40 text-[#A9C5DC]'
                        : 'border-[#D4AF37]/35 bg-[#142B50] text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className={n.read ? 'text-[#A9C5DC]' : 'text-[#D4AF37]'}>{n.title}</span>
                      <span className="text-[#A9C5DC]/70">{formatRelativeDate(n.createdAtMs)}</span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed opacity-90">{n.body}</p>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
