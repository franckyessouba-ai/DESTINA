import React, { useMemo, useState } from 'react';
import {
  Bell,
  Bookmark,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Compass,
  HeartHandshake,
  MailOpen,
  Menu,
  Send,
  Share2,
  Users,
  X,
} from 'lucide-react';
import { getEnrichedDailyVerse } from '../data/bibleContent';
import { TRANSLATIONS, type LanguageCode } from '../data/translations';
import { useUI } from '../context/LanguageContext';
import type { BibleResourceDoc, BibleSubSection } from '../types/bible';
import {
  HOURS_168_MS,
  formatRelativeDate,
  getCountdownState,
  USER_STATUS_LABELS,
  type AppScreen,
  type DestinaNotification,
  type DestinaUser,
  type EncounterRecord,
} from '../types/destina';

import type { BrowserNotifPermission } from '../lib/browserNotifications';

interface HomeScreenProps {
  user: DestinaUser;
  activeEncounter: EncounterRecord | null;
  activeEncounterCount?: number;
  maxActiveEncounters?: number;
  notifications: DestinaNotification[];
  waitingBottleCount?: number;
  unreadCommunityCount?: number;
  unreadPrayerCount?: number;
  notifPermission?: BrowserNotifPermission;
  serverNowMs: number;
  isDemoMode: boolean;
  isOfflineReader?: boolean;
  onRequestSignIn?: () => void;
  onNavigate: (screen: AppScreen, bottleTab?: 'hub' | 'write' | 'receive' | 'log') => void;
  onMarkNotificationRead: (id: string) => void;
  onNotificationClick?: (n: DestinaNotification) => void;
  onMarkAllNotificationsRead?: () => void;
  onEnableDeviceNotifications?: () => void;
  onOpenBible?: (sub?: BibleSubSection, ref?: string) => void;
  onSaveDailyVerse?: (v: { reference: string; text: string; dateKey: string }) => void;
  onNotify?: (text: string, tone?: 'gold' | 'info') => void;
  dailyVerseOverride?: BibleResourceDoc | null;
  currentLang?: LanguageCode;
  onSelectLang?: (lang: LanguageCode) => void;
  onOpenMenu?: () => void;
}

const BOTTLE_IMG = '/src/assets/images/destina_bottle_floating_1797354529437.jpg';

export const HomeScreen: React.FC<HomeScreenProps> = ({
  user,
  activeEncounter,
  activeEncounterCount = 0,
  maxActiveEncounters = 5,
  notifications,
  waitingBottleCount = 0,
  unreadCommunityCount = 0,
  unreadPrayerCount = 0,
  notifPermission = 'unsupported',
  serverNowMs,
  isDemoMode,
  isOfflineReader = false,
  onRequestSignIn,
  onNavigate,
  onMarkNotificationRead,
  onNotificationClick,
  onMarkAllNotificationsRead,
  onEnableDeviceNotifications,
  onOpenBible,
  onSaveDailyVerse,
  onNotify,
  dailyVerseOverride,
  currentLang = 'fr',
  onOpenMenu,
}) => {
  const t = TRANSLATIONS[currentLang] || TRANSLATIONS.fr;
  const { ui } = useUI();
  const [notifOpen, setNotifOpen] = useState(false);
  const [verseExpanded, setVerseExpanded] = useState(false);
  const baseVerse = useMemo(() => getEnrichedDailyVerse(currentLang), [currentLang]);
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
    ? getCountdownState(
        (activeEncounter.round || 1) > 1
          ? Math.max(activeEncounter.startedAtMs, activeEncounter.endsAtMs - HOURS_168_MS)
          : activeEncounter.startedAtMs,
        activeEncounter.endsAtMs,
        serverNowMs,
        activeEncounter.revealOpensAtMs
      )
    : null;

  const statusText = activeEncounter
    ? activeEncounter.status === 'revealed'
      ? 'Révélation mutuelle validée'
      : countdown?.isRevealWindow
      ? USER_STATUS_LABELS.pending_revelation
      : USER_STATUS_LABELS.active_encounter
    : USER_STATUS_LABELS[user.status] || USER_STATUS_LABELS.available;

  return (
    <div className="space-y-5 pb-8">
      {/* Minimal Modern Header */}
      <header className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2.5">
            <h1 className="font-display text-3xl sm:text-[34px] font-semibold tracking-[0.12em] text-[#D4AF37]">
              DESTINA
            </h1>
            {isOfflineReader ? (
              <span className="text-[11px] font-medium text-[#A9C5DC]/75">
                · Lecture hors ligne
              </span>
            ) : (
              isDemoMode && (
                <span className="text-[11px] font-medium text-[#A9C5DC]/75">
                  · {t.demoMode || 'Démo'}
                </span>
              )
            )}
          </div>
          <p className="text-xs sm:text-sm text-[#A9C5DC]/85 truncate">
            {ui.hello} {user.firstName} · {t.slogan || 'Laisse Dieu écrire la rencontre.'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isOfflineReader && onRequestSignIn && (
            <button
              type="button"
              onClick={onRequestSignIn}
              className="min-h-[44px] rounded-2xl border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-3.5 text-xs font-semibold text-[#E5CA70] transition hover:bg-[#D4AF37]/25"
            >
              Connexion
            </button>
          )}

          <button
            type="button"
            onClick={() => setNotifOpen(true)}
            aria-label={ui.notifications}
            className="relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl border border-[#A9C5DC]/16 bg-[#102244]/80 text-[#A9C5DC] transition hover:text-white hover:border-[#D4AF37]/45 shrink-0"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#D4AF37] px-1 text-[10px] font-bold text-[#0A1633] tabular-nums shadow">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {onOpenMenu && (
            <button
              type="button"
              onClick={onOpenMenu}
              aria-label="Ouvrir le menu"
              title="Menu"
              className="relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl border border-[#A9C5DC]/16 bg-[#102244]/80 text-[#A9C5DC] transition hover:text-white hover:border-[#D4AF37]/45 shrink-0 active:scale-95"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
        </div>
      </header>

      {/* Main Focal Editorial Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Ocean & Bottle Launchpad */}
        <section className="lg:col-span-7 overflow-hidden rounded-3xl border border-[#A9C5DC]/14 bg-[#102244]/82 flex flex-col shadow-xl">
          <div className="relative h-48 sm:h-56 overflow-hidden">
            <img
              src={BOTTLE_IMG}
              alt="Bouteille flottant sur l'océan nocturne"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover animate-destina-float"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#102244] via-[#102244]/35 to-transparent" />
            <div className="absolute bottom-3.5 left-5 right-5 flex items-center justify-between text-xs text-[#A9C5DC]">
              <span>
                {ui.statusLabel} : <strong className="text-white font-semibold">{statusText}</strong>
              </span>
              {(activeEncounter || activeEncounterCount > 0) && (
                <button
                  type="button"
                  onClick={() => onNavigate('bottle')}
                  className="inline-flex items-center gap-1 text-[#E5CA70] font-semibold hover:underline"
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>
                    {t.bottles} ({activeEncounterCount}/{maxActiveEncounters})
                  </span>
                </button>
              )}
            </div>
          </div>

          <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
                {ui.oceanTitle}
              </h2>
              <p className="mt-1.5 text-sm text-[#A9C5DC]/90 leading-relaxed">
                {activeEncounterCount >= maxActiveEncounters
                  ? ui.oceanDescActive
                  : ui.oceanDesc}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onNavigate('bottle', 'write')}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#0A1633] shadow-md transition hover:bg-[#E5CA70] active:scale-[0.98]"
              >
                <Send className="h-4 w-4 shrink-0" />
                <span>{t.launchBottle || 'Lancer une bouteille'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onNavigate(
                    'bottle',
                    activeEncounterCount >= maxActiveEncounters ? 'hub' : 'receive'
                  )
                }
                className="relative inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[#A9C5DC]/24 bg-[#08132B]/70 px-5 py-3 text-sm font-medium text-white transition hover:border-[#D4AF37]/55 active:scale-[0.98]"
              >
                <MailOpen className="h-4 w-4 shrink-0 text-[#D4AF37]" />
                <span>
                  {activeEncounterCount >= maxActiveEncounters
                    ? ui.bottleActiveOpenBtn
                    : waitingBottleCount > 0
                    ? `${t.receiveBottle || 'Recevoir'} (${waitingBottleCount})`
                    : t.receiveBottle || 'Recevoir une bouteille'}
                </span>
                {activeEncounterCount < maxActiveEncounters && waitingBottleCount > 0 && (
                  <span className="h-2.5 w-2.5 rounded-full bg-[#D4AF37] shrink-0" />
                )}
              </button>
            </div>
          </div>
        </section>

        {/* Right: Daily Verse & Quick Shortcuts */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Verse of the day */}
          <div className="rounded-3xl border border-[#D4AF37]/25 bg-[#102244]/82 p-5 sm:p-6 space-y-3 shadow-xl">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-[#D4AF37] font-semibold">
                {t.dailyVerse || 'Verset du jour'} · {verse.reference}
              </span>
              <span className="text-[#A9C5DC]/75">{verse.theme}</span>
            </div>

            <p className="font-display text-xl sm:text-2xl italic leading-snug text-white">
              « {verse.text} »
            </p>

            {verseExpanded && (
              <div className="space-y-3 border-t border-[#A9C5DC]/14 pt-3 text-xs leading-relaxed text-[#E8EEF5]">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#D4AF37] font-medium">
                    {ui.meditationHeading}
                  </p>
                  <p className="mt-1 text-[#A9C5DC]">{verse.meditation}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#D4AF37] font-medium">
                    {ui.explanationHeading}
                  </p>
                  <p className="mt-1 text-[#A9C5DC]">{verse.explanation}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#D4AF37] font-medium">
                    {ui.applicationHeading}
                  </p>
                  <p className="mt-1 text-[#A9C5DC]">{verse.application}</p>
                </div>
                <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#08132B]/70 p-3">
                  <p className="text-[11px] uppercase tracking-wider text-[#D4AF37] font-medium">
                    {ui.prayerHeading}
                  </p>
                  <p className="mt-1 italic text-white/90">{verse.prayer}</p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setVerseExpanded((v) => !v)}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#A9C5DC]/20 bg-[#08132B]/65 px-3 text-xs font-medium text-white transition hover:border-[#D4AF37]/55"
              >
                {verseExpanded ? (
                  <>
                    <ChevronUp className="h-3.5 w-3.5 text-[#D4AF37]" />
                    <span>{ui.collapse}</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3.5 w-3.5 text-[#D4AF37]" />
                    <span>{ui.meditate}</span>
                  </>
                )}
              </button>

              {onOpenBible && (
                <button
                  type="button"
                  onClick={() => onOpenBible('reader', verse.reference)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/30 px-3 text-xs font-medium text-[#E5CA70] transition hover:bg-[#D4AF37]/25"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>{ui.read}</span>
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
                  aria-label={ui.save}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#A9C5DC]/18 px-2.5 text-xs text-[#A9C5DC] transition hover:text-white hover:border-[#D4AF37]/45"
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{ui.save}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => void handleShareVerse()}
                aria-label={ui.share}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#A9C5DC]/18 px-2.5 text-xs text-[#A9C5DC] transition hover:text-white hover:border-[#D4AF37]/45"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{ui.share}</span>
              </button>
            </div>
          </div>

          {/* Clean Grouped Shortcuts Card */}
          <div className="rounded-3xl border border-[#A9C5DC]/14 bg-[#102244]/82 divide-y divide-[#A9C5DC]/10 overflow-hidden shadow-xl">
            <button
              type="button"
              onClick={() => (onOpenBible ? onOpenBible('reader') : onNavigate('bible'))}
              className="flex w-full items-center justify-between gap-3.5 px-4 py-3.5 text-left transition hover:bg-white/[0.03]"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/16 text-[#D4AF37]">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{ui.bibleCardTitle}</p>
                  <p className="text-xs text-[#A9C5DC]/85 truncate">{ui.bibleCardDesc}</p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#D4AF37]" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('community')}
              className="flex w-full items-center justify-between gap-3.5 px-4 py-3.5 text-left transition hover:bg-white/[0.03]"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#08132B] text-[#D4AF37]">
                  <Users className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">
                    {t.communityWall || 'Mur communautaire'}
                  </p>
                  <p className="text-xs text-[#A9C5DC]/85 truncate">
                    {t.communityDesc || 'Témoignages & réflexions anonymes'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {unreadCommunityCount > 0 && (
                  <span className="rounded-full bg-[#D4AF37] px-2 py-0.5 text-[10px] font-bold text-[#0A1633] tabular-nums">
                    +{unreadCommunityCount}
                  </span>
                )}
                <ChevronRight className="h-4 w-4 text-[#A9C5DC]/70" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('prayers')}
              className="flex w-full items-center justify-between gap-3.5 px-4 py-3.5 text-left transition hover:bg-white/[0.03]"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#08132B] text-[#D4AF37]">
                  <HeartHandshake className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">
                    {t.prayerWall || 'Mur de prière'}
                  </p>
                  <p className="text-xs text-[#A9C5DC]/85 truncate">
                    {t.prayerDesc || 'Intercession & prières exaucées'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {unreadPrayerCount > 0 && (
                  <span className="rounded-full bg-[#D4AF37] px-2 py-0.5 text-[10px] font-bold text-[#0A1633] tabular-nums">
                    +{unreadPrayerCount}
                  </span>
                )}
                <ChevronRight className="h-4 w-4 text-[#A9C5DC]/70" />
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Notifications Drawer */}
      {notifOpen && (
        <div
          className="fixed inset-0 z-[70] flex justify-end bg-[#060D20]/78 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setNotifOpen(false);
          }}
        >
          <div className="flex h-full w-full max-w-sm flex-col border-l border-[#A9C5DC]/20 bg-[#0F2142] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <div className="flex items-center justify-between border-b border-[#A9C5DC]/15 pb-4">
              <div>
                <h2 className="font-display text-2xl text-white">{ui.notifications}</h2>
                {unreadCount > 0 && onMarkAllNotificationsRead && (
                  <button
                    type="button"
                    onClick={onMarkAllNotificationsRead}
                    className="mt-0.5 text-[11px] font-medium text-[#D4AF37] hover:underline"
                  >
                    Tout marquer comme lu
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                aria-label={ui.close}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#A9C5DC] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {notifPermission === 'default' && onEnableDeviceNotifications && (
              <div className="mt-3 rounded-2xl border border-[#D4AF37]/30 bg-[#142B50] p-3.5 text-xs space-y-2">
                <p className="text-white font-medium">
                  Recevez une alerte sur votre téléphone dès qu’une bouteille, un message ou une prière arrive.
                </p>
                <button
                  type="button"
                  onClick={onEnableDeviceNotifications}
                  className="w-full min-h-[38px] rounded-xl bg-[#D4AF37] px-3 text-xs font-semibold text-[#0A1633] hover:bg-[#E5CA70]"
                >
                  Activer les alertes sur cet appareil
                </button>
              </div>
            )}

            <div className="mt-4 flex-1 overflow-y-auto space-y-3">
              {notifications.length === 0 ? (
                <p className="py-10 text-center text-sm text-[#A9C5DC]">
                  {ui.noNotifications}
                </p>
              ) : (
                notifications.map((n) => (
                  <button
                    type="button"
                    key={n.id}
                    onClick={() => {
                      if (!n.read) onMarkNotificationRead(n.id);
                      setNotifOpen(false);
                      onNotificationClick?.(n);
                    }}
                    className={`w-full rounded-2xl border p-4 text-left transition hover:border-[#D4AF37]/60 ${
                      n.read
                        ? 'border-[#A9C5DC]/12 bg-[#0A1633]/40 text-[#A9C5DC]'
                        : 'border-[#D4AF37]/40 bg-[#142B50] text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className={n.read ? 'text-[#A9C5DC]' : 'text-[#D4AF37] font-semibold'}>
                        {n.title}
                      </span>
                      <span className="text-[#A9C5DC]/70 shrink-0">
                        {formatRelativeDate(n.createdAtMs)}
                      </span>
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
