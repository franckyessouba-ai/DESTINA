import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Anchor,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  MailOpen,
  MessageCircle,
  Mic,
  PenLine,
  RefreshCw,
  Send,
  Sparkles,
  Square,
  Trash2,
  Waves,
  X,
} from 'lucide-react';
import { useUI } from '../context/LanguageContext';
import { useVoiceDictation } from '../hooks/useVoiceDictation';
import {
  analyzeBottleAudienceLocal,
  formatTargetAudienceLabel,
} from '../lib/bottleAudience';
import {
  BOTTLE_CATEGORIES,
  HOURS_168_MS,
  formatRelativeDate,
  GENDER_LABELS,
  getAnonymousTag,
  getCountdownState,
  getGenderSymbol,
  getPartnerGenderForEncounter,
  MAX_ACTIVE_ENCOUNTERS,
  PREFERRED_CONFESSIONS,
  type BottleCategory,
  type BottleRecord,
  type BottleViewMode,
  type ChatMessage,
  type DestinaUser,
  type EncounterRecord,
  type IncomingBottle,
  type PreferredConfession,
  type RevealedEncounter,
  type RevelationDecision,
  type TargetGender,
} from '../types/destina';
import { AnonymousChatScreen } from './AnonymousChatScreen';
import { DestinaWaitAnimation } from './DestinaWaitAnimation';

interface BottleScreenProps {
  user: DestinaUser;
  initialTab?: BottleViewMode;
  activeEncounterCount: number;
  maxActiveEncounters?: number;
  encounters: EncounterRecord[];
  selectedEncounter: EncounterRecord | null;
  chatOpen: boolean;
  chatMessages: ChatMessage[];
  myDecision: RevelationDecision;
  revealedByEncounterId: Record<string, RevealedEncounter>;
  lastMessagesByEncounter: Record<string, ChatMessage | undefined>;
  unreadEncounterIds: Set<string>;
  waitingBottles: IncomingBottle[];
  serverNowMs: number;
  myBottles: BottleRecord[];
  incomingBottle: IncomingBottle | null;
  loadingIncoming: boolean;
  isDemoMode: boolean;
  onLaunchBottle: (payload: {
    content: string;
    category: BottleCategory;
    shareConfession: boolean;
    preferredConfession: PreferredConfession;
  }) => Promise<{ targetGender: TargetGender; targetReason: string } | void>;
  onSearchIncoming: () => Promise<void>;
  onAcceptBottle: (bottle: IncomingBottle) => Promise<void>;
  onDeclineBottle: (bottle: IncomingBottle) => Promise<void>;
  onOpenEncounter: (encounter: EncounterRecord) => void;
  onOpenEncounterFromBottle?: (bottle: BottleRecord) => void;
  onDeleteBottle?: (bottle: BottleRecord) => Promise<void>;
  onCloseChat: () => void;
  onOpenRevelation: (encounter: EncounterRecord) => void;
  onSendMessage: (text: string) => Promise<{ wasFiltered: boolean; warningMessage: string | null }>;
  onEditMessage?: (
    message: ChatMessage,
    newText: string
  ) => Promise<{ wasFiltered: boolean; warningMessage: string | null }>;
  onDeleteMessage?: (message: ChatMessage, deleteForEveryone: boolean) => Promise<void>;
  onSubmitDecision: (decision: 'accept' | 'continue_anonymous' | 'decline') => Promise<void>;
  onLeaveEarly: () => Promise<void>;
  onReportEncounter: (encounter: EncounterRecord) => void;
  onSimulateDay4?: () => void;
  partnerIsTyping?: boolean;
  onTypingChange?: (isTyping: boolean) => void;
}

const SHORE_IMG = '/src/assets/images/destina_shore_arrival_1797354529896.jpg';
const BOTTLE_IMG = '/src/assets/images/destina_bottle_floating_1797354529437.jpg';

const MAX_LEN = 600;
const MIN_LEN = 10;

export const BottleScreen: React.FC<BottleScreenProps> = ({
  user,
  initialTab = 'hub',
  activeEncounterCount,
  maxActiveEncounters = MAX_ACTIVE_ENCOUNTERS,
  encounters,
  selectedEncounter,
  chatOpen,
  chatMessages,
  myDecision,
  revealedByEncounterId,
  lastMessagesByEncounter,
  unreadEncounterIds,
  waitingBottles,
  serverNowMs = Date.now(),
  myBottles,
  incomingBottle,
  loadingIncoming,
  isDemoMode,
  onLaunchBottle,
  onSearchIncoming,
  onAcceptBottle,
  onDeclineBottle,
  onOpenEncounter,
  onOpenEncounterFromBottle,
  onDeleteBottle,
  onCloseChat,
  onOpenRevelation,
  onSendMessage,
  onEditMessage,
  onDeleteMessage,
  onSubmitDecision,
  onLeaveEarly,
  onReportEncounter,
  onSimulateDay4,
  partnerIsTyping = false,
  onTypingChange,
}) => {
  const { ui, lang } = useUI();
  const [writeModalOpen, setWriteModalOpen] = useState(initialTab === 'write');
  const [receiveModalOpen, setReceiveModalOpen] = useState(initialTab === 'receive');
  const [logModalOpen, setLogModalOpen] = useState(initialTab === 'log');

  const [content, setContent] = useState('');
  const contentRef = useRef(content);
  contentRef.current = content;
  const dictation = useVoiceDictation({
    lang,
    maxLength: MAX_LEN,
    getCurrentText: () => contentRef.current,
    onTextChange: setContent,
  });
  const [category, setCategory] = useState<BottleCategory>('Amitié');
  const [preferredConfession, setPreferredConfession] = useState<PreferredConfession>(
    user.preferredConfession || 'Toutes'
  );
  const [shareConfession, setShareConfession] = useState<boolean>(user.shareConfessionDefault);
  const [launchingPhase, setLaunchingPhase] = useState<'idle' | 'animating' | 'sent'>('idle');
  const [lastSentRouting, setLastSentRouting] = useState<{
    targetGender: TargetGender;
    targetReason: string;
  } | null>(null);
  const [openedBottleIds, setOpenedBottleIds] = useState<Set<string>>(() => new Set());
  const [carouselIndex, setCarouselIndex] = useState(0);
  const touchStartXRef = useRef<number | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [logFilter, setLogFilter] = useState<'all' | 'waiting' | 'accepted' | 'declined'>('all');
  const [confirmDeleteBottleId, setConfirmDeleteBottleId] = useState<string | null>(null);
  const [deletingBottleId, setDeletingBottleId] = useState<string | null>(null);

  const liveRoutingPreview = useMemo(
    () =>
      analyzeBottleAudienceLocal({
        category,
        content,
        senderGender: user.gender === 'homme' ? 'homme' : 'femme',
      }),
    [category, content, user.gender]
  );

  const isAtMaxEncounters = activeEncounterCount >= maxActiveEncounters;

  const shoreBottles = useMemo(() => {
    const map = new Map<string, IncomingBottle>();
    waitingBottles.forEach((b) => map.set(b.id, b));
    if (incomingBottle && !map.has(incomingBottle.id)) {
      map.set(incomingBottle.id, incomingBottle);
    }
    return Array.from(map.values());
  }, [waitingBottles, incomingBottle]);

  const safeIndex =
    shoreBottles.length > 0 ? Math.min(Math.max(carouselIndex, 0), shoreBottles.length - 1) : 0;
  const activeShoreBottle = shoreBottles[safeIndex] || null;
  const waitingBottlesCount = shoreBottles.length;

  useEffect(() => {
    if (!writeModalOpen && dictation.status === 'listening') {
      dictation.stopListening();
    }
  }, [writeModalOpen, dictation.status, dictation.stopListening]);

  useEffect(() => {
    if (carouselIndex >= shoreBottles.length && shoreBottles.length > 0) {
      setCarouselIndex(shoreBottles.length - 1);
    }
  }, [carouselIndex, shoreBottles.length]);

  useEffect(() => {
    if (initialTab === 'write') {
      setWriteModalOpen(true);
    } else if (initialTab === 'receive') {
      setReceiveModalOpen(true);
      if (shoreBottles.length === 0 && !isAtMaxEncounters) {
        void onSearchIncoming();
      }
    } else if (initialTab === 'log') {
      setLogModalOpen(true);
    }
  }, [initialTab]);

  const handleOpenWriteModal = () => {
    setFormError(null);
    setLaunchingPhase('idle');
    setWriteModalOpen(true);
  };

  const handleOpenReceiveModal = () => {
    setReceiveModalOpen(true);
    if (shoreBottles.length === 0 && !isAtMaxEncounters) {
      void onSearchIncoming();
    }
  };

  const goPrevBottle = () => {
    if (shoreBottles.length <= 1) return;
    setCarouselIndex((i) => (i - 1 + shoreBottles.length) % shoreBottles.length);
  };

  const goNextBottle = () => {
    if (shoreBottles.length <= 1) return;
    setCarouselIndex((i) => (i + 1) % shoreBottles.length);
  };

  const handleBottleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleBottleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || shoreBottles.length <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const diff = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(diff) < 42) return;
    if (diff < 0) goNextBottle();
    else goPrevBottle();
  };

  const handleLaunch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (dictation.status === 'listening') {
      dictation.stopListening();
    }
    setFormError(null);
    const trimmed = content.trim();
    if (trimmed.length < MIN_LEN) {
      setFormError(`Écrivez au moins ${MIN_LEN} caractères pour confier une pensée sincère.`);
      return;
    }
    setLaunchingPhase('animating');
    setLastSentRouting(null);
    try {
      const routing = await onLaunchBottle({
        content: trimmed,
        category,
        shareConfession,
        preferredConfession,
      });
      if (routing) {
        setLastSentRouting(routing);
      }
      window.setTimeout(() => {
        setLaunchingPhase('sent');
        setContent('');
      }, 1200);
    } catch (err) {
      setLaunchingPhase('idle');
      setFormError(err instanceof Error ? err.message : 'Impossible d’envoyer la bouteille.');
    }
  };

  const filteredLog = myBottles.filter((b) => {
    if (logFilter === 'all') return true;
    if (logFilter === 'waiting') return b.status === 'waiting';
    if (logFilter === 'accepted') return b.status === 'accepted';
    return b.status === 'declined' || b.status === 'expired';
  });

  const statusLabel = (s: BottleRecord['status']) => {
    if (s === 'waiting') return 'En attente';
    if (s === 'assigned') return 'Attribuée';
    if (s === 'accepted') return 'Rencontre ouverte';
    if (s === 'declined') return 'Repartie à la mer';
    return 'Expirée';
  };

  const getPartnerNameForEncounter = (enc: EncounterRecord) => {
    const partnerUid = enc.participantA === user.uid ? enc.participantB : enc.participantA;
    const partnerGender = getPartnerGenderForEncounter(enc, user.uid);
    const symbol = getGenderSymbol(partnerGender);

    if (enc.status === 'revealed') {
      const rev = revealedByEncounterId[enc.id];
      if (rev) {
        const revealedFirstName =
          enc.participantA === user.uid ? rev.firstNameB : rev.firstNameA;
        if (revealedFirstName?.trim()) {
          return `${revealedFirstName.trim()}${symbol ? ` ${symbol}` : ''}`;
        }
      }
    }
    const tag = getAnonymousTag(partnerUid);
    return `${tag}${symbol ? ` ${symbol}` : ''}`;
  };

  return (
    <div className="space-y-5 pb-8">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight">
            {ui.bottleTitle}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#A9C5DC]/90 leading-relaxed">
            {ui.oceanDesc}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setLogModalOpen(true)}
          className="self-start sm:self-auto inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#A9C5DC]/20 bg-[#102244]/85 px-3.5 text-xs font-medium text-[#A9C5DC] transition hover:border-[#D4AF37]/50 hover:text-white shrink-0"
        >
          <BookOpen className="h-4 w-4 text-[#D4AF37]" />
          <span>
            {ui.bottleLogTab}
            {myBottles.length > 0 ? ` (${myBottles.length})` : ''}
          </span>
        </button>
      </header>

      {/* Primary Action Triggers (open dedicated floating modals when clicked) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={handleOpenWriteModal}
          className="flex min-h-[54px] items-center justify-between gap-3 rounded-2xl bg-[#D4AF37] px-5 py-3 text-left text-[#0A1633] shadow-lg transition hover:bg-[#E5CA70] active:scale-[0.99]"
        >
          <div className="flex items-center gap-3 min-w-0">
            <PenLine className="h-5 w-5 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-bold truncate">Écrire une bouteille</p>
              <p className="text-[11px] opacity-80 truncate">Ouvrir la lettre et confier au large</p>
            </div>
          </div>
          <ChevronRight className="h-4.5 w-4.5 shrink-0" />
        </button>

        <button
          type="button"
          onClick={handleOpenReceiveModal}
          className="relative flex min-h-[54px] items-center justify-between gap-3 rounded-2xl border border-[#D4AF37]/40 bg-[#102244]/90 px-5 py-3 text-left text-white shadow-lg transition hover:border-[#D4AF37] active:scale-[0.99]"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/16 text-[#D4AF37]">
              <MailOpen className="h-4.5 w-4.5" />
              {waitingBottlesCount > 0 && !isAtMaxEncounters && (
                <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-[#D4AF37] ring-2 ring-[#102244]" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">
                {waitingBottlesCount > 0 && !isAtMaxEncounters
                  ? `Recevoir (${waitingBottlesCount} disponible${waitingBottlesCount > 1 ? 's' : ''})`
                  : 'Recevoir une bouteille'}
              </p>
              <p className="text-[11px] text-[#A9C5DC]/85 truncate">
                {isAtMaxEncounters
                  ? `Maximum atteint (${activeEncounterCount}/${maxActiveEncounters} actives)`
                  : `Découvrir sur le rivage · ${activeEncounterCount}/${maxActiveEncounters} en cours`}
              </p>
            </div>
          </div>
          <ChevronRight className="h-4.5 w-4.5 shrink-0 text-[#D4AF37]" />
        </button>
      </div>

      {/* Aligned Conversations List (up to 5 active 7-day + all revealed ongoing conversations) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#D4AF37]">
            Mes conversations ({encounters.length} · {activeEncounterCount}/{maxActiveEncounters} actives)
          </h2>
          {unreadEncounterIds.size > 0 && (
            <span className="text-xs font-semibold text-[#E5CA70]">
              {unreadEncounterIds.size} non lue{unreadEncounterIds.size > 1 ? 's' : ''}
            </span>
          )}
        </div>

        {encounters.length === 0 ? (
          <div className="rounded-3xl border border-[#A9C5DC]/14 bg-[#102244]/80 px-6 py-12 text-center space-y-3">
            <Waves className="mx-auto h-9 w-9 text-[#D4AF37]/80" />
            <h3 className="font-display text-2xl text-white">Aucune conversation en cours</h3>
            <p className="mx-auto max-w-md text-xs sm:text-sm text-[#A9C5DC]/90 leading-relaxed">
              Lancez une bouteille à la mer ou découvrez-en une arrivée sur le rivage pour ouvrir
              votre première rencontre de 7 jours.
            </p>
          </div>
        ) : (
          <div className="rounded-3xl border border-[#A9C5DC]/16 bg-[#102244]/88 divide-y divide-[#A9C5DC]/12 overflow-hidden shadow-xl">
            {encounters.map((enc) => {
              const cycleStartMs =
                (enc.round || 1) > 1
                  ? Math.max(enc.startedAtMs, enc.endsAtMs - HOURS_168_MS)
                  : enc.startedAtMs;
              const countdown = getCountdownState(
                cycleStartMs,
                enc.endsAtMs,
                serverNowMs,
                enc.revealOpensAtMs
              );
              const isRevealed = enc.status === 'revealed';
              const partnerName = getPartnerNameForEncounter(enc);
              const lastMsg = lastMessagesByEncounter[enc.id];
              const isUnread = unreadEncounterIds.has(enc.id);
              const previewText = lastMsg
                ? `${lastMsg.senderId === user.uid ? 'Vous : ' : ''}${lastMsg.text}`
                : `« ${enc.openingMessage} »`;
              const remainingFormatted =
                countdown.remainingDays > 0
                  ? `${countdown.remainingDays}j ${countdown.remHoursMod}h`
                  : `${countdown.remHoursMod}h ${String(countdown.remMinutesMod).padStart(2, '0')}m`;

              return (
                <div
                  key={enc.id}
                  className={`flex items-center gap-3.5 px-4 py-4 sm:px-5 transition ${
                    isUnread ? 'bg-[#16305D]/95' : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onOpenEncounter(enc)}
                    className="flex flex-1 items-center gap-3.5 min-w-0 text-left"
                  >
                    <div
                      className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-sm ${
                        isRevealed
                          ? 'bg-[#D4AF37] text-[#0A1633]'
                          : 'border border-[#D4AF37]/35 bg-[#08132B] text-[#D4AF37]'
                      }`}
                    >
                      {isRevealed ? (
                        <Sparkles className="h-5 w-5" />
                      ) : (
                        <MessageCircle className="h-5 w-5" />
                      )}
                      {isUnread && (
                        <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-rose-500 ring-2 ring-[#102244]" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-display text-xl sm:text-2xl font-semibold text-white truncate">
                            {partnerName}
                          </span>
                          <span
                            className={`shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-semibold ${
                              isRevealed
                                ? 'bg-[#D4AF37]/20 text-[#E5CA70]'
                                : 'bg-[#08132B] text-[#A9C5DC]'
                            }`}
                          >
                            {isRevealed
                              ? 'Révélée'
                              : `Jour ${countdown.dayNumber}/${countdown.totalDays} · ${remainingFormatted}`}
                          </span>
                        </div>
                        <span className="text-[11px] text-[#A9C5DC]/70 shrink-0 tabular-nums">
                          {formatRelativeDate(lastMsg?.createdAtMs || enc.startedAtMs)}
                        </span>
                      </div>

                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <p
                          className={`text-xs truncate ${
                            isUnread ? 'text-white font-medium' : 'text-[#A9C5DC]/85'
                          }`}
                        >
                          {enc.category} · {previewText}
                        </p>
                        {isUnread && (
                          <span className="shrink-0 rounded-full bg-[#D4AF37] px-2 py-0.5 text-[10px] font-bold text-[#0A1633]">
                            Nouveau
                          </span>
                        )}
                      </div>
                    </div>
                  </button>

                  {isRevealed && (
                    <button
                      type="button"
                      onClick={() => onOpenRevelation(enc)}
                      aria-label="Voir le profil révélé"
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#D4AF37]/30 bg-[#08132B]/70 text-[#E5CA70] hover:bg-[#D4AF37]/20 shrink-0"
                    >
                      <Sparkles className="h-4 w-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenEncounter(enc)}
                    aria-label="Ouvrir l’échange"
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#D4AF37] hover:bg-white/5 shrink-0"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* --- FLOATING MODAL: CONVERSATION EXCHANGE --- */}
      {chatOpen && selectedEncounter && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#050C1D]/88 p-0 sm:p-4 backdrop-blur-sm">
          <AnonymousChatScreen
            variant="modal"
            encounter={selectedEncounter}
            currentUid={user.uid}
            partnerDisplayName={getPartnerNameForEncounter(selectedEncounter)}
            partnerIsTyping={partnerIsTyping}
            onTypingChange={onTypingChange}
            messages={chatMessages}
            myDecision={myDecision}
            serverNowMs={serverNowMs}
            isDemoMode={isDemoMode}
            onBack={onCloseChat}
            onViewRevelation={
              selectedEncounter.status === 'revealed'
                ? () => onOpenRevelation(selectedEncounter)
                : undefined
            }
            onSendMessage={onSendMessage}
            onEditMessage={onEditMessage}
            onDeleteMessage={onDeleteMessage}
            onSubmitDecision={onSubmitDecision}
            onLeaveEarly={onLeaveEarly}
            onReportEncounter={() => onReportEncounter(selectedEncounter)}
            onSimulateDay4={isDemoMode ? onSimulateDay4 : undefined}
          />
        </div>
      )}

      {/* --- FLOATING MODAL: WRITE A BOTTLE --- */}
      {writeModalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-[#060D20]/84 p-0 sm:p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setWriteModalOpen(false);
          }}
        >
          <div className="w-full max-w-xl max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-3xl border border-[#A9C5DC]/20 bg-[#102244] overflow-hidden shadow-2xl">
            <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-[#A9C5DC]/30 sm:hidden shrink-0" />
            <div className="shrink-0 flex items-center justify-between gap-4 border-b border-[#A9C5DC]/14 px-5 py-3.5 sm:py-4">
              <div>
                <h2 className="font-display text-2xl text-white">{ui.bottleWriteHeading}</h2>
                <p className="text-[11px] text-[#E5CA70]">
                  {liveRoutingPreview.targetGender === 'tous'
                    ? 'Audience estimée : Ouverte à tous (Femmes & Hommes)'
                    : liveRoutingPreview.targetGender === 'homme'
                    ? 'Audience estimée : Sexe opposé (Homme)'
                    : 'Audience estimée : Sexe opposé (Femme)'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWriteModalOpen(false)}
                aria-label="Fermer"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#A9C5DC] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              {launchingPhase === 'animating' && (
                <div className="flex flex-col items-center justify-center py-10 text-center space-y-4">
                  <div className="animate-destina-launch rounded-2xl overflow-hidden border border-[#D4AF37]/50 shadow-xl w-44 h-32">
                    <img
                      src={BOTTLE_IMG}
                      alt="Bouteille confiée aux vagues"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <p className="font-display text-2xl text-[#D4AF37]">
                    Analyse du thème et du message…
                  </p>
                  <DestinaWaitAnimation
                    variant="working"
                    label="Les vagues orientent et emportent votre bouteille."
                  />
                </div>
              )}

              {launchingPhase === 'sent' && (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#D4AF37]/20 text-[#D4AF37]">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <h3 className="mt-4 font-display text-3xl text-white">
                    Ta bouteille est partie.
                  </h3>
                  {lastSentRouting && (
                    <div className="mt-3 w-full rounded-2xl border border-[#D4AF37]/30 bg-[#08132B]/75 px-4 py-3 text-left">
                      <p className="text-xs font-semibold text-[#E5CA70]">
                        {formatTargetAudienceLabel(lastSentRouting.targetGender)}
                      </p>
                      <p className="mt-1 text-xs text-[#A9C5DC] leading-relaxed">
                        {lastSentRouting.targetReason}
                      </p>
                    </div>
                  )}
                  <p className="mt-3 text-sm text-[#A9C5DC] leading-relaxed">
                    Dès qu’un membre éligible l’ouvrira et répondra, tu recevras une alerte et ta
                    rencontre de 7 jours apparaîtra dans tes conversations.
                  </p>
                  <div className="mt-6 flex flex-col sm:flex-row gap-3 w-full">
                    <button
                      type="button"
                      onClick={() => {
                        setLastSentRouting(null);
                        setLaunchingPhase('idle');
                      }}
                      className="flex-1 min-h-[44px] rounded-xl border border-[#A9C5DC]/25 px-4 text-sm font-medium text-white"
                    >
                      Écrire une autre
                    </button>
                    <button
                      type="button"
                      onClick={() => setWriteModalOpen(false)}
                      className="flex-1 min-h-[44px] rounded-xl bg-[#D4AF37] px-4 text-sm font-semibold text-[#0A1633]"
                    >
                      Fermer
                    </button>
                  </div>
                </div>
              )}

              {launchingPhase === 'idle' && (
                <form onSubmit={handleLaunch} className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label className="text-xs text-[#A9C5DC]">Votre lettre ouverte</label>
                      <div className="flex items-center gap-2.5">
                        {dictation.isSupported && (
                          <button
                            type="button"
                            disabled={dictation.status === 'transcribing'}
                            onClick={dictation.toggleListening}
                            className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-xl px-2.5 text-[11px] font-medium transition border ${
                              dictation.status === 'listening'
                                ? 'border-rose-400 bg-rose-500 text-white animate-pulse'
                                : 'border-[#D4AF37]/35 bg-[#08132B]/80 text-[#E5CA70] hover:border-[#D4AF37]'
                            }`}
                          >
                            {dictation.status === 'listening' ? (
                              <>
                                <Square className="h-3 w-3 fill-current" />
                                <span>Terminer (0:{String(dictation.secondsElapsed).padStart(2, '0')})</span>
                              </>
                            ) : dictation.status === 'transcribing' ? (
                              <span>Transcription…</span>
                            ) : (
                              <>
                                <Mic className="h-3.5 w-3.5" />
                                <span>Dicter en texte</span>
                              </>
                            )}
                          </button>
                        )}
                        <span className="text-xs text-[#A9C5DC]/75 tabular-nums">
                          {content.length} / {MAX_LEN}
                        </span>
                      </div>
                    </div>
                    {dictation.error && (
                      <p className="mb-1.5 text-[11px] text-amber-200">{dictation.error}</p>
                    )}
                    <textarea
                      value={content}
                      onChange={(e) => setContent(e.target.value.slice(0, MAX_LEN))}
                      rows={5}
                      placeholder={
                        dictation.status === 'listening'
                          ? 'Parlez maintenant… vos mots apparaissent ici en texte.'
                          : 'Écrivez une pensée, une prière, une demande de conseil, un témoignage… Aucune donnée personnelle (téléphone, e-mail).'
                      }
                      className="w-full rounded-2xl border border-[#A9C5DC]/20 bg-[#08132B]/90 p-4 text-sm text-white placeholder-[#A9C5DC]/45 leading-relaxed focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>

                  <div className="rounded-2xl border border-[#A9C5DC]/16 bg-[#08132B]/70 px-4 py-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#E5CA70]">
                        {liveRoutingPreview.targetGender === 'tous'
                          ? 'Routage intelligent : Ouverte à tous (Femmes & Hommes)'
                          : 'Routage intelligent : Sexe opposé uniquement'}
                      </span>
                      <span className="text-[11px] text-[#A9C5DC]/75 shrink-0">
                        Thème + message
                      </span>
                    </div>
                    <p className="mt-1 text-[#A9C5DC] leading-relaxed">
                      {liveRoutingPreview.reason}
                    </p>
                  </div>

                  <button
                    type="submit"
                    className="inline-flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-6 py-3 text-sm font-bold text-[#0A1633] shadow-md transition hover:bg-[#E5CA70]"
                  >
                    <Send className="h-4 w-4" />
                    <span>Confier au destin</span>
                  </button>

                  {formError && (
                    <p className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-100">
                      {formError}
                    </p>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-[#A9C5DC] mb-2">
                      Catégorie
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {BOTTLE_CATEGORIES.map((cat) => (
                        <button
                          type="button"
                          key={cat}
                          onClick={() => setCategory(cat)}
                          className={`min-h-[36px] rounded-xl px-3 text-xs font-medium transition border ${
                            category === cat
                              ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E5CA70]'
                              : 'border-[#A9C5DC]/16 bg-[#08132B]/55 text-[#A9C5DC] hover:text-white'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-xs text-[#A9C5DC] mb-1">
                        Préférence confessionnelle
                      </label>
                      <select
                        value={preferredConfession}
                        onChange={(e) => setPreferredConfession(e.target.value as PreferredConfession)}
                        className="w-full min-h-[42px] rounded-xl border border-[#A9C5DC]/18 bg-[#08132B] px-3 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                      >
                        {PREFERRED_CONFESSIONS.map((c) => (
                          <option key={c} value={c}>
                            {c === 'Toutes' ? 'Toutes les confessions' : c}
                          </option>
                        ))}
                      </select>
                    </div>

                    <label className="flex items-center gap-2.5 rounded-xl border border-[#A9C5DC]/14 bg-[#08132B]/55 p-3 text-xs text-[#A9C5DC] cursor-pointer min-h-[42px] self-end">
                      <input
                        type="checkbox"
                        checked={shareConfession}
                        onChange={(e) => setShareConfession(e.target.checked)}
                        className="h-4 w-4 rounded accent-[#D4AF37]"
                      />
                      <span>Partager ma confession ({user.confession})</span>
                    </label>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- FLOATING MODAL: RECEIVE A BOTTLE (LEFT-RIGHT CAROUSEL) --- */}
      {receiveModalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-[#060D20]/84 p-0 sm:p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReceiveModalOpen(false);
          }}
        >
          <div className="w-full max-w-xl max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-3xl border border-[#A9C5DC]/20 bg-[#102244] overflow-hidden shadow-2xl">
            <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-[#A9C5DC]/30 sm:hidden shrink-0" />
            <div className="shrink-0 flex items-center justify-between gap-3 border-b border-[#A9C5DC]/14 px-5 py-3.5 sm:py-4">
              <div className="min-w-0">
                <h2 className="font-display text-2xl text-white truncate">
                  Rivage · Recevoir
                </h2>
                <p className="text-[11px] text-[#A9C5DC]/80 tabular-nums">
                  {shoreBottles.length > 0
                    ? `${shoreBottles.length} bouteille${shoreBottles.length > 1 ? 's' : ''} sur le rivage · ${activeEncounterCount}/${maxActiveEncounters} conversations`
                    : `${activeEncounterCount}/${maxActiveEncounters} conversations actives`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReceiveModalOpen(false)}
                aria-label="Fermer"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#A9C5DC] hover:text-white shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Carousel switcher bar when 2+ bottles are on the shore */}
            {!isAtMaxEncounters && shoreBottles.length > 1 && (
              <div className="shrink-0 border-b border-[#A9C5DC]/12 bg-[#0A1633]/75 px-4 py-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={goPrevBottle}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#A9C5DC]/20 bg-[#102244] px-3 text-xs font-medium text-[#A9C5DC] hover:text-white hover:border-[#D4AF37]/50"
                  >
                    <ChevronLeft className="h-4 w-4 text-[#D4AF37]" />
                    <span>Précédente</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    {shoreBottles.map((b, idx) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setCarouselIndex(idx)}
                        aria-label={`Bouteille ${idx + 1}`}
                        className={`h-2 rounded-full transition-all ${
                          idx === safeIndex
                            ? 'w-5 bg-[#D4AF37]'
                            : 'w-2 bg-[#A9C5DC]/35 hover:bg-[#A9C5DC]/65'
                        }`}
                      />
                    ))}
                    <span className="ml-1 text-[11px] font-semibold text-[#E5CA70] tabular-nums">
                      {safeIndex + 1}/{shoreBottles.length}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={goNextBottle}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#A9C5DC]/20 bg-[#102244] px-3 text-xs font-medium text-[#A9C5DC] hover:text-white hover:border-[#D4AF37]/50"
                  >
                    <span>Suivante</span>
                    <ChevronRight className="h-4 w-4 text-[#D4AF37]" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {shoreBottles.map((b, idx) => {
                    const isSelected = idx === safeIndex;
                    const isUnsealed = openedBottleIds.has(b.id);
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setCarouselIndex(idx)}
                        className={`shrink-0 rounded-xl border px-2.5 py-1 text-[11px] font-medium transition ${
                          isSelected
                            ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E5CA70]'
                            : 'border-[#A9C5DC]/16 bg-[#102244]/70 text-[#A9C5DC] hover:text-white'
                        }`}
                      >
                        #{idx + 1} · {b.category}
                        {isUnsealed ? ' ✓' : ''}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex-1 min-h-0 overflow-y-auto pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              {isAtMaxEncounters ? (
                <div className="p-6 text-center max-w-md mx-auto">
                  <Anchor className="mx-auto h-9 w-9 text-[#D4AF37]" />
                  <h3 className="mt-3.5 font-display text-2xl text-white">
                    Limite atteinte ({activeEncounterCount} / {maxActiveEncounters})
                  </h3>
                  <p className="mt-2 text-sm text-[#A9C5DC] leading-relaxed">
                    Vous avez déjà {maxActiveEncounters} conversations actives en simultané. Clôturez ou
                    révélez l’une d’elles pour accueillir une nouvelle bouteille.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setReceiveModalOpen(false);
                      const firstActive = encounters.find((e) => e.status === 'active');
                      if (firstActive) onOpenEncounter(firstActive);
                    }}
                    className="mt-5 min-h-[46px] rounded-xl bg-[#D4AF37] px-6 text-sm font-semibold text-[#0A1633]"
                  >
                    Voir mes conversations
                  </button>
                </div>
              ) : loadingIncoming && shoreBottles.length === 0 ? (
                <div className="py-12 px-4 text-center space-y-4">
                  <Waves className="mx-auto h-10 w-10 text-[#D4AF37] animate-destina-float" />
                  <DestinaWaitAnimation
                    variant="working"
                    label="La mer cherche les bouteilles qui vous sont destinées…"
                  />
                </div>
              ) : !activeShoreBottle ? (
                <div className="p-6 text-center max-w-md mx-auto">
                  <img
                    src={SHORE_IMG}
                    alt="Rivage nocturne paisible"
                    referrerPolicy="no-referrer"
                    className="mx-auto h-32 sm:h-40 w-full rounded-2xl object-cover opacity-85"
                  />
                  <h3 className="mt-4 font-display text-2xl text-white">
                    Aucune nouvelle bouteille pour l’instant
                  </h3>
                  <p className="mt-2 text-sm text-[#A9C5DC]">
                    L’océan est calme pour l’instant. Les bouteilles ouvertes à tous ou destinées
                    au sexe opposé apparaîtront ici dès leur arrivée.
                  </p>
                  <button
                    type="button"
                    onClick={() => void onSearchIncoming()}
                    className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D4AF37]/45 bg-[#08132B]/70 px-5 text-sm font-medium text-[#E5CA70]"
                  >
                    <RefreshCw className="h-4 w-4" />
                    <span>Observer le rivage</span>
                  </button>
                </div>
              ) : (
                <div
                  onTouchStart={handleBottleTouchStart}
                  onTouchEnd={handleBottleTouchEnd}
                >
                  <div className="relative h-28 sm:h-36 overflow-hidden">
                    <img
                      src={SHORE_IMG}
                      alt="Une bouteille vient d'arriver sur le rivage"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#102244] via-[#102244]/25 to-transparent" />
                    <div className="absolute bottom-2.5 left-5 right-5 flex items-center justify-between text-xs text-[#E5CA70]">
                      <span>
                        {activeShoreBottle.isDemo
                          ? 'Exemple de démonstration'
                          : 'Arrivée depuis la mer'}
                      </span>
                      <span className="text-[#A9C5DC]">
                        {formatRelativeDate(activeShoreBottle.createdAtMs)}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 sm:p-6">
                    {!openedBottleIds.has(activeShoreBottle.id) ? (
                      <div className="text-center py-2">
                        <MailOpen className="mx-auto h-8 w-8 text-[#D4AF37]" />
                        <h3 className="mt-2.5 font-display text-2xl sm:text-3xl text-white leading-tight">
                          {activeShoreBottle.senderGender === 'homme'
                            ? 'La bouteille d’un homme ♂️ est arrivée'
                            : 'La bouteille d’une femme ♀️ est arrivée'}
                        </h3>
                        <p className="mt-1.5 text-sm text-[#A9C5DC]">
                          Catégorie : {activeShoreBottle.category}
                          {activeShoreBottle.sharedConfession
                            ? ` · ${activeShoreBottle.sharedConfession}`
                            : ''}
                        </p>
                        <p className="mt-1 text-xs font-medium text-[#E5CA70]">
                          {activeShoreBottle.targetGender === 'tous'
                            ? 'Ouverte à tous · Femmes & Hommes peuvent répondre'
                            : 'Adressée exclusivement au sexe opposé'}
                        </p>
                        {shoreBottles.length > 1 && (
                          <p className="mt-1.5 text-[11px] text-[#E5CA70]/85">
                            Glissez gauche/droite pour comparer les {shoreBottles.length} bouteilles
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setOpenedBottleIds((prev) => {
                              const next = new Set(prev);
                              next.add(activeShoreBottle.id);
                              return next;
                            })
                          }
                          className="mt-5 w-full sm:w-auto min-h-[48px] rounded-xl bg-[#D4AF37] px-7 text-sm font-bold text-[#0A1633] shadow-lg transition hover:bg-[#E5CA70]"
                        >
                          Ouvrir la bouteille
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#A9C5DC]">
                          <span className="font-semibold text-[#D4AF37]">
                            Plume Anonyme · {GENDER_LABELS[activeShoreBottle.senderGender]} {getGenderSymbol(activeShoreBottle.senderGender)}
                          </span>
                          <span>·</span>
                          <span>{activeShoreBottle.category}</span>
                          <span>·</span>
                          <span className="text-[#E5CA70]">
                            {activeShoreBottle.targetGender === 'tous'
                              ? 'Ouverte à tous'
                              : 'Sexe opposé'}
                          </span>
                          {activeShoreBottle.sharedConfession && (
                            <>
                              <span>·</span>
                              <span>{activeShoreBottle.sharedConfession}</span>
                            </>
                          )}
                        </div>

                        <p className="font-display text-xl sm:text-2xl leading-snug text-white">
                          « {activeShoreBottle.content} »
                        </p>

                        <p className="text-xs text-[#A9C5DC] leading-relaxed">
                          Si vous répondez, une rencontre de 7 jours s’ouvrira ({activeEncounterCount}/
                          {maxActiveEncounters} places utilisées).
                        </p>

                        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                          <button
                            type="button"
                            onClick={async () => {
                              setReceiveModalOpen(false);
                              await onAcceptBottle(activeShoreBottle);
                            }}
                            className="flex-1 min-h-[48px] rounded-xl bg-[#D4AF37] px-5 text-sm font-bold text-[#0A1633] shadow-md hover:bg-[#E5CA70]"
                          >
                            Répondre
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeclineBottle(activeShoreBottle)}
                            className="flex-1 min-h-[48px] rounded-xl border border-[#A9C5DC]/25 bg-[#08132B]/55 px-5 text-sm font-medium text-[#A9C5DC] hover:text-white"
                          >
                            Laisser repartir à la mer
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- FLOATING MODAL: BOTTLE HISTORY LOG --- */}
      {logModalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-[#060D20]/84 p-0 sm:p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLogModalOpen(false);
          }}
        >
          <div className="w-full max-w-xl max-h-[88dvh] flex flex-col rounded-t-3xl sm:rounded-3xl border border-[#A9C5DC]/20 bg-[#102244] overflow-hidden shadow-2xl">
            <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-[#A9C5DC]/30 sm:hidden shrink-0" />
            <div className="shrink-0 flex items-center justify-between gap-4 border-b border-[#A9C5DC]/14 px-5 py-3.5 sm:py-4">
              <h2 className="font-display text-2xl text-white">Carnet des bouteilles</h2>
              <button
                type="button"
                onClick={() => setLogModalOpen(false)}
                aria-label="Fermer"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#A9C5DC] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="shrink-0 flex flex-wrap items-center gap-2 px-5 pt-4 pb-2">
              {[
                { id: 'all', label: 'Toutes' },
                { id: 'waiting', label: 'En attente' },
                { id: 'accepted', label: 'Ouvertes' },
                { id: 'declined', label: 'Clôturées' },
              ].map((f) => (
                <button
                  type="button"
                  key={f.id}
                  onClick={() => setLogFilter(f.id as typeof logFilter)}
                  className={`min-h-[36px] rounded-xl px-3 text-xs font-medium transition border ${
                    logFilter === f.id
                      ? 'border-[#D4AF37] bg-[#D4AF37]/18 text-[#E5CA70]'
                      : 'border-[#A9C5DC]/16 bg-[#08132B]/60 text-[#A9C5DC] hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-3">
              {filteredLog.length === 0 ? (
                <div className="py-10 text-center">
                  <Clock className="mx-auto h-8 w-8 text-[#A9C5DC]/60" />
                  <p className="mt-3 text-sm text-[#A9C5DC]">
                    Aucune bouteille dans cette catégorie pour le moment.
                  </p>
                </div>
              ) : (
                filteredLog.map((b) => {
                  const isMine = b.senderId === user.uid;
                  return (
                    <article
                      key={b.id}
                      className="rounded-2xl border border-[#A9C5DC]/14 bg-[#08132B]/65 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A9C5DC]">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[#D4AF37] font-medium">
                            {isMine ? 'Envoyée' : 'Reçue'}
                          </span>
                          <span>·</span>
                          <span>{b.category}</span>
                          <span>·</span>
                          <span className="text-[#E5CA70]">
                            {b.targetGender === 'tous' ? 'Ouverte à tous' : 'Sexe opposé'}
                          </span>
                          <span>·</span>
                          <span>{statusLabel(b.status)}</span>
                        </div>
                        <span>{formatRelativeDate(b.createdAtMs)}</span>
                      </div>
                      <p className="mt-2 text-sm text-white/95 leading-relaxed">{b.content}</p>
                      {b.targetReason && (
                        <p className="mt-1.5 text-[11px] text-[#A9C5DC]/75">
                          {b.targetReason}
                        </p>
                      )}
                      {isMine && b.status !== 'accepted' && onDeleteBottle && (
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#A9C5DC]/12 pt-3">
                          <span className="text-[11px] text-[#A9C5DC]/75">
                            {b.status === 'waiting'
                              ? 'Toujours en voyage sur la mer'
                              : 'Bouteille clôturée'}
                          </span>
                          {confirmDeleteBottleId === b.id ? (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={deletingBottleId === b.id}
                                onClick={async () => {
                                  setDeletingBottleId(b.id);
                                  try {
                                    await onDeleteBottle(b);
                                    setConfirmDeleteBottleId(null);
                                  } finally {
                                    setDeletingBottleId(null);
                                  }
                                }}
                                className="inline-flex min-h-[34px] items-center gap-1 rounded-xl bg-rose-500 px-3 text-xs font-semibold text-white hover:bg-rose-400 disabled:opacity-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>
                                  {deletingBottleId === b.id ? 'Retrait…' : 'Confirmer le retrait'}
                                </span>
                              </button>
                              <button
                                type="button"
                                disabled={deletingBottleId === b.id}
                                onClick={() => setConfirmDeleteBottleId(null)}
                                className="inline-flex min-h-[34px] items-center rounded-xl border border-[#A9C5DC]/25 px-3 text-xs text-[#A9C5DC] hover:text-white"
                              >
                                Annuler
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteBottleId(b.id)}
                              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3 text-xs font-medium text-rose-200 transition hover:bg-rose-500/20"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>
                                {b.status === 'waiting'
                                  ? 'Retirer de la mer'
                                  : 'Supprimer cette bouteille'}
                              </span>
                            </button>
                          )}
                        </div>
                      )}
                      {b.status === 'accepted' && (
                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#A9C5DC]/12 pt-3">
                          <span className="text-[11px] font-medium text-[#E5CA70] flex items-center gap-1.5">
                            <span className="inline-block h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                            Rencontre de 7 jours ouverte
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setLogModalOpen(false);
                              if (onOpenEncounterFromBottle) {
                                onOpenEncounterFromBottle(b);
                              } else {
                                const enc = encounters.find(
                                  (e) => (b.encounterId && e.id === b.encounterId) || e.bottleId === b.id
                                );
                                if (enc) onOpenEncounter(enc);
                              }
                            }}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#D4AF37] px-4 text-xs font-semibold text-[#0A1633] transition hover:bg-[#E5CA70] shadow-md"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span>Accéder à la discussion</span>
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
