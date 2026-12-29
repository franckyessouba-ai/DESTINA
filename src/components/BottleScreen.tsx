import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Anchor,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  MailOpen,
  MessageCircle,
  Mic,
  PenLine,
  RefreshCw,
  Send,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Waves,
  X,
} from 'lucide-react';
import { useUI } from '../context/LanguageContext';
import { useVoiceDictation } from '../hooks/useVoiceDictation';
import { AIWritingBar } from './AIWritingBar';
import {
  BOTTLE_CATEGORIES,
  formatRelativeDate,
  getAnonymousTag,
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
  decisionLoading?: boolean;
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
  onBlockEncounter?: (encounter: EncounterRecord) => Promise<void>;
  onSimulateDay4?: () => void;
  partnerIsTyping?: boolean;
  onTypingChange?: (isTyping: boolean) => void;
}

const SHORE_IMG = '/src/assets/images/destina_shore_arrival_1797354529896.jpg';
const BOTTLE_IMG = '/src/assets/images/destina_bottle_floating_1797354529437.jpg';

const MAX_LEN = 1000;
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
  decisionLoading = false,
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
  onBlockEncounter,
  onSimulateDay4,
  partnerIsTyping = false,
  onTypingChange,
}) => {
  const { ui, x, lang } = useUI();
  const [carnetMenuOpen, setCarnetMenuOpen] = useState(false);
  const carnetRef = useRef<HTMLDivElement>(null);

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

  // Category hidden by default behind a single compact dropdown button
  const [selectedCategory, setSelectedCategory] = useState<BottleCategory | null>(null);
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);

  const [preferredConfession, setPreferredConfession] = useState<PreferredConfession>(
    user.preferredConfession || 'Toutes'
  );
  const [shareConfession, setShareConfession] = useState<boolean>(user.shareConfessionDefault);
  const [launchingPhase, setLaunchingPhase] = useState<'idle' | 'animating' | 'sent'>('idle');
  const [openedBottleIds, setOpenedBottleIds] = useState<Set<string>>(() => new Set());
  const [carouselIndex, setCarouselIndex] = useState(0);
  const touchStartXRef = useRef<number | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Carnet modal filter collapsed into one compact dropdown button
  const [logFilter, setLogFilter] = useState<'all' | 'waiting' | 'accepted' | 'declined'>('all');
  const [logFilterMenuOpen, setLogFilterMenuOpen] = useState(false);

  const [confirmDeleteBottleId, setConfirmDeleteBottleId] = useState<string | null>(null);
  const [deletingBottleId, setDeletingBottleId] = useState<string | null>(null);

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
  const hasWaitingBottle = shoreBottles.length > 0 && !isAtMaxEncounters;

  // Close carnet dropdown on outside click or Escape
  useEffect(() => {
    if (!carnetMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (carnetRef.current && !carnetRef.current.contains(e.target as Node)) {
        setCarnetMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCarnetMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [carnetMenuOpen]);

  useEffect(() => {
    if (!writeModalOpen && dictation.status === 'listening') {
      dictation.stopListening();
    }
    if (!writeModalOpen) {
      setCategoryMenuOpen(false);
      setOptionsOpen(false);
    }
  }, [writeModalOpen, dictation.status, dictation.stopListening]);

  useEffect(() => {
    if (!logModalOpen) setLogFilterMenuOpen(false);
  }, [logModalOpen]);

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
    setCarnetMenuOpen(false);
    setFormError(null);
    setLaunchingPhase('idle');
    setCategoryMenuOpen(false);
    setOptionsOpen(false);
    setWriteModalOpen(true);
  };

  const handleOpenReceiveModal = () => {
    setCarnetMenuOpen(false);
    setReceiveModalOpen(true);
    if (shoreBottles.length === 0 && !isAtMaxEncounters) {
      void onSearchIncoming();
    }
  };

  const handleOpenLogWithFilter = (filter: 'all' | 'waiting' | 'accepted' | 'declined') => {
    setCarnetMenuOpen(false);
    setLogFilter(filter);
    setLogFilterMenuOpen(false);
    setLogModalOpen(true);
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
      setFormError(x.writeMinError);
      return;
    }
    const effectiveCategory: BottleCategory = selectedCategory || 'Amitié';
    setLaunchingPhase('animating');
    try {
      await onLaunchBottle({
        content: trimmed,
        category: effectiveCategory,
        shareConfession,
        preferredConfession,
      });
      window.setTimeout(() => {
        setLaunchingPhase('sent');
        setContent('');
        setSelectedCategory(null);
      }, 1200);
    } catch (err) {
      setLaunchingPhase('idle');
      setFormError(err instanceof Error ? err.message : x.close);
    }
  };

  const filteredLog = myBottles.filter((b) => {
    if (logFilter === 'all') return true;
    if (logFilter === 'waiting') return b.status === 'waiting';
    if (logFilter === 'accepted') return b.status === 'accepted';
    return b.status === 'declined' || b.status === 'expired';
  });

  const statusLabel = (s: BottleRecord['status']) => {
    if (s === 'waiting') return x.bottleStatusWaiting;
    if (s === 'assigned') return x.bottleStatusAssigned;
    if (s === 'accepted') return x.bottleStatusAccepted;
    if (s === 'declined') return x.bottleStatusDeclined;
    return x.bottleStatusExpired;
  };

  const logFilterLabel = (f: typeof logFilter) => {
    if (f === 'waiting') return x.logWaiting;
    if (f === 'accepted') return x.logOpen;
    if (f === 'declined') return x.logClosed;
    return x.logAll;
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
    <div className="space-y-4 pb-8">
      {/* Compact Header with Carnet dropdown button (closed by default) */}
      <header className="relative z-20 flex items-center justify-between gap-3">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white truncate">
          {ui.bottleTitle}
        </h1>

        <div ref={carnetRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setCarnetMenuOpen((v) => !v)}
            aria-expanded={carnetMenuOpen}
            aria-haspopup="menu"
            className={`relative inline-flex min-h-[42px] items-center gap-2 rounded-2xl border px-3.5 text-xs font-semibold transition active:scale-95 ${
              carnetMenuOpen
                ? 'border-[#D4AF37] bg-[#D4AF37]/18 text-[#F2CE5B]'
                : 'border-[#A9C5DC]/20 bg-[#102244]/88 text-[#E8EEF5] hover:border-[#D4AF37]/55'
            }`}
          >
            <BookOpen className="h-4 w-4 text-[#D4AF37] shrink-0" />
            <span>{ui.bottleLogTab}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 text-[#D4AF37] transition-transform duration-200 ${
                carnetMenuOpen ? 'rotate-180' : ''
              }`}
            />
            {hasWaitingBottle && (
              <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-[#D4AF37] ring-2 ring-[#0A1633]" />
            )}
          </button>

          {carnetMenuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-60 rounded-2xl border border-[#D4AF37]/30 bg-[#0D1D3B]/98 p-1.5 shadow-2xl backdrop-blur-md z-40"
            >
              <button
                type="button"
                role="menuitem"
                onClick={handleOpenWriteModal}
                className="flex w-full min-h-[44px] items-center gap-3 rounded-xl px-3 text-left text-sm font-medium text-[#F2CE5B] transition hover:bg-[#D4AF37]/14"
              >
                <PenLine className="h-4 w-4 shrink-0" />
                <span className="truncate">{x.writeBottle}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={handleOpenReceiveModal}
                className="flex w-full min-h-[44px] items-center justify-between gap-2 rounded-xl px-3 text-left text-sm font-medium text-white transition hover:bg-white/[0.06]"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <MailOpen className="h-4 w-4 text-[#D4AF37] shrink-0" />
                  <span className="truncate">{x.receiveBottle}</span>
                </span>
                {hasWaitingBottle && (
                  <span className="h-2 w-2 rounded-full bg-[#D4AF37] shrink-0" />
                )}
              </button>

              <div className="my-1.5 h-px bg-[#A9C5DC]/14 mx-2" />

              <button
                type="button"
                role="menuitem"
                onClick={() => handleOpenLogWithFilter('waiting')}
                className="flex w-full min-h-[40px] items-center gap-3 rounded-xl px-3 text-left text-xs font-medium text-[#A9C5DC] transition hover:bg-white/[0.06] hover:text-white"
              >
                <Clock className="h-3.5 w-3.5 text-[#D4AF37]/80 shrink-0" />
                <span>{x.logWaiting}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => handleOpenLogWithFilter('accepted')}
                className="flex w-full min-h-[40px] items-center gap-3 rounded-xl px-3 text-left text-xs font-medium text-[#A9C5DC] transition hover:bg-white/[0.06] hover:text-white"
              >
                <MessageCircle className="h-3.5 w-3.5 text-[#D4AF37]/80 shrink-0" />
                <span>{x.logOpen}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => handleOpenLogWithFilter('declined')}
                className="flex w-full min-h-[40px] items-center gap-3 rounded-xl px-3 text-left text-xs font-medium text-[#A9C5DC] transition hover:bg-white/[0.06] hover:text-white"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-[#A9C5DC]/70 shrink-0" />
                <span>{x.logClosed}</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Clean Conversations List ONLY */}
      <section className="space-y-3">
        {encounters.length === 0 ? (
          <div className="rounded-3xl border border-[#A9C5DC]/14 bg-[#102244]/80 px-6 py-14 text-center space-y-3">
            <Waves className="mx-auto h-9 w-9 text-[#D4AF37]/80" />
            <h2 className="font-display text-2xl text-white">{x.noConversationsTitle}</h2>
            <p className="mx-auto max-w-sm text-xs sm:text-sm text-[#A9C5DC]/85 leading-relaxed">
              {x.noConversationsDesc}
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#A9C5DC]/14 bg-[#102244]/88 divide-y divide-white/[0.06] overflow-hidden">
            {encounters.map((enc) => {
              const isRevealed = enc.status === 'revealed';
              const partnerName = getPartnerNameForEncounter(enc);
              const lastMsg = lastMessagesByEncounter[enc.id];
              const isUnread = unreadEncounterIds.has(enc.id);
              const previewText = lastMsg
                ? `${lastMsg.senderId === user.uid ? x.youPrefix : ''}${lastMsg.text}`
                : `« ${enc.openingMessage} »`;

              return (
                <div
                  key={enc.id}
                  className={`flex items-center gap-3 px-4 py-3.5 sm:px-5 transition ${
                    isUnread ? 'bg-[#16305D]/95' : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onOpenEncounter(enc)}
                    className="flex flex-1 items-center gap-3.5 min-w-0 text-left"
                  >
                    <div
                      className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl shadow-sm ${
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
                        <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-[#D4AF37] ring-2 ring-[#102244]" />
                      )}
                    </div>

                    {/* Two clean, non-overlapping lines */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <p className="font-display text-lg sm:text-xl font-semibold text-white truncate min-w-0">
                          {partnerName}
                        </p>
                        <span className="text-[11px] text-[#A9C5DC]/65 shrink-0 tabular-nums">
                          {formatRelativeDate(lastMsg?.createdAtMs || enc.startedAtMs)}
                        </span>
                      </div>
                      <p
                        className={`mt-0.5 text-xs truncate ${
                          isUnread ? 'text-white font-medium' : 'text-[#A9C5DC]/80'
                        }`}
                      >
                        {previewText}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenEncounter(enc)}
                    aria-label={x.logOpenChat}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-[#D4AF37]/80 hover:bg-white/5 hover:text-[#D4AF37] shrink-0"
                  >
                    <ChevronRight className="h-4.5 w-4.5" />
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
            decisionLoading={decisionLoading}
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
            onBlockUser={onBlockEncounter ? () => onBlockEncounter(selectedEncounter) : undefined}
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
            <div className="shrink-0 flex items-start justify-between gap-3 border-b border-[#A9C5DC]/14 px-5 py-4">
              <h2 className="font-display text-2xl leading-snug text-white pr-3 min-w-0 break-words">
                {ui.bottleWriteHeading}
              </h2>
              <button
                type="button"
                onClick={() => setWriteModalOpen(false)}
                aria-label={x.close}
                className="min-h-[40px] min-w-[40px] -mt-1 -mr-1 flex items-center justify-center rounded-xl text-[#A9C5DC] hover:bg-white/5 hover:text-white shrink-0"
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
                      alt={x.writeBottle}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <DestinaWaitAnimation variant="working" label={x.writeLaunching} />
                </div>
              )}

              {launchingPhase === 'sent' && (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#D4AF37]/20 text-[#D4AF37]">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <h3 className="mt-4 font-display text-3xl text-white">{x.writeSentTitle}</h3>
                  <p className="mt-3 text-sm text-[#A9C5DC] leading-relaxed max-w-sm">
                    {x.writeSentDesc}
                  </p>
                  <div className="mt-6 flex flex-col sm:flex-row gap-3 w-full">
                    <button
                      type="button"
                      onClick={() => setLaunchingPhase('idle')}
                      className="flex-1 min-h-[44px] rounded-xl border border-[#A9C5DC]/25 px-4 text-sm font-medium text-white"
                    >
                      {x.writeAnother}
                    </button>
                    <button
                      type="button"
                      onClick={() => setWriteModalOpen(false)}
                      className="flex-1 min-h-[44px] rounded-xl bg-[#D4AF37] px-4 text-sm font-semibold text-[#0A1633]"
                    >
                      {x.close}
                    </button>
                  </div>
                </div>
              )}

              {launchingPhase === 'idle' && (
                <form onSubmit={handleLaunch} className="space-y-4">
                  {/* Message input */}
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label className="text-xs text-[#A9C5DC]">{x.writeLetterLabel}</label>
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
                              <span>{x.dictateStop}</span>
                            </>
                          ) : dictation.status === 'transcribing' ? (
                            <span>{x.transcribing}</span>
                          ) : (
                            <>
                              <Mic className="h-3.5 w-3.5" />
                              <span>{x.dictateStart}</span>
                            </>
                          )}
                        </button>
                      )}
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
                          ? x.dictating
                          : x.writeModalPlaceholder
                      }
                      className="w-full rounded-2xl border border-[#A9C5DC]/20 bg-[#08132B]/90 p-4 text-sm text-white placeholder-[#A9C5DC]/45 leading-relaxed focus:border-[#D4AF37] focus:outline-none"
                    />
                    <AIWritingBar
                      surface="bottle"
                      value={content}
                      onApplyText={(nextText) => setContent(nextText.slice(0, MAX_LEN))}
                      userKey={user.uid}
                      maxLength={MAX_LEN}
                      className="mt-2"
                    />
                  </div>

                  {/* Single compact Category & Options buttons (closed by default) */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => {
                          setOptionsOpen(false);
                          setCategoryMenuOpen((v) => !v);
                        }}
                        aria-expanded={categoryMenuOpen}
                        className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 text-xs font-medium transition ${
                          selectedCategory || categoryMenuOpen
                            ? 'border-[#D4AF37]/60 bg-[#D4AF37]/14 text-[#F2CE5B]'
                            : 'border-[#A9C5DC]/22 bg-[#08132B]/80 text-[#E8EEF5] hover:border-[#D4AF37]/45'
                        }`}
                      >
                        <span className="truncate">
                          {x.categoryLabel} : {selectedCategory || x.choose}
                        </span>
                        <ChevronDown
                          className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
                            categoryMenuOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {categoryMenuOpen && (
                        <div className="mt-2 w-64 max-h-60 overflow-y-auto rounded-2xl border border-[#D4AF37]/30 bg-[#08132B] p-1.5 shadow-2xl space-y-0.5">
                          {BOTTLE_CATEGORIES.map((cat) => {
                            const active = selectedCategory === cat;
                            return (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => {
                                  setSelectedCategory(cat);
                                  setCategoryMenuOpen(false);
                                }}
                                className={`flex w-full min-h-[38px] items-center justify-between gap-2 rounded-xl px-3 text-left text-xs font-medium transition ${
                                  active
                                    ? 'bg-[#D4AF37]/20 text-[#F2CE5B]'
                                    : 'text-[#A9C5DC] hover:bg-white/[0.06] hover:text-white'
                                }`}
                              >
                                <span className="truncate">{cat}</span>
                                {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setCategoryMenuOpen(false);
                        setOptionsOpen((v) => !v);
                      }}
                      aria-expanded={optionsOpen}
                      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition ${
                        optionsOpen
                          ? 'border-[#D4AF37]/60 bg-[#D4AF37]/14 text-[#F2CE5B]'
                          : 'border-[#A9C5DC]/20 bg-[#08132B]/70 text-[#A9C5DC] hover:text-white'
                      }`}
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
                      <span>{x.optionsLabel}</span>
                    </button>
                  </div>

                  {optionsOpen && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border border-[#A9C5DC]/14 bg-[#08132B]/65 p-3.5">
                      <div>
                        <label className="block text-xs text-[#A9C5DC] mb-1">
                          {x.confessionPrefLabel}
                        </label>
                        <select
                          value={preferredConfession}
                          onChange={(e) => setPreferredConfession(e.target.value as PreferredConfession)}
                          className="w-full min-h-[40px] rounded-xl border border-[#A9C5DC]/18 bg-[#0D1D3B] px-3 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                        >
                          {PREFERRED_CONFESSIONS.map((c) => (
                            <option key={c} value={c}>
                              {c === 'Toutes' ? x.allConfessions : c}
                            </option>
                          ))}
                        </select>
                      </div>

                      <label className="flex items-center gap-2.5 rounded-xl border border-[#A9C5DC]/14 bg-[#0D1D3B]/60 px-3 py-2 text-xs text-[#A9C5DC] cursor-pointer min-h-[40px] self-end">
                        <input
                          type="checkbox"
                          checked={shareConfession}
                          onChange={(e) => setShareConfession(e.target.checked)}
                          className="h-4 w-4 rounded accent-[#D4AF37]"
                        />
                        <span className="truncate">{x.shareMyConfession}</span>
                      </label>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="inline-flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-6 py-3 text-sm font-bold text-[#0A1633] shadow-md transition hover:bg-[#E5CA70]"
                  >
                    <Send className="h-4 w-4" />
                    <span>{x.writeConfideBtn}</span>
                  </button>

                  {formError && (
                    <p className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-100">
                      {formError}
                    </p>
                  )}
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- FLOATING MODAL: RECEIVE A BOTTLE --- */}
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
              <h2 className="font-display text-2xl text-white truncate">
                {x.receiveHeading}
              </h2>
              <button
                type="button"
                onClick={() => setReceiveModalOpen(false)}
                aria-label={x.close}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#A9C5DC] hover:text-white shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {!isAtMaxEncounters && shoreBottles.length > 1 && (
              <div className="shrink-0 border-b border-[#A9C5DC]/12 bg-[#0A1633]/75 px-4 py-2.5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={goPrevBottle}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#A9C5DC]/20 bg-[#102244] px-3 text-xs font-medium text-[#A9C5DC] hover:text-white hover:border-[#D4AF37]/50"
                >
                  <ChevronLeft className="h-4 w-4 text-[#D4AF37]" />
                  <span>{x.receivePrev}</span>
                </button>

                <div className="flex items-center gap-1.5">
                  {shoreBottles.map((b, idx) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setCarouselIndex(idx)}
                      aria-label={`${idx + 1}`}
                      className={`h-2 rounded-full transition-all ${
                        idx === safeIndex
                          ? 'w-5 bg-[#D4AF37]'
                          : 'w-2 bg-[#A9C5DC]/35 hover:bg-[#A9C5DC]/65'
                      }`}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={goNextBottle}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#A9C5DC]/20 bg-[#102244] px-3 text-xs font-medium text-[#A9C5DC] hover:text-white hover:border-[#D4AF37]/50"
                >
                  <span>{x.receiveNext}</span>
                  <ChevronRight className="h-4 w-4 text-[#D4AF37]" />
                </button>
              </div>
            )}

            <div className="flex-1 min-h-0 overflow-y-auto pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              {isAtMaxEncounters ? (
                <div className="p-6 text-center max-w-md mx-auto">
                  <Anchor className="mx-auto h-9 w-9 text-[#D4AF37]" />
                  <h3 className="mt-3.5 font-display text-2xl text-white">
                    {x.receiveLimitTitle}
                  </h3>
                  <p className="mt-2 text-sm text-[#A9C5DC] leading-relaxed">
                    {x.receiveLimitDesc}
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
                    {x.receiveViewConversations}
                  </button>
                </div>
              ) : loadingIncoming && shoreBottles.length === 0 ? (
                <div className="py-12 px-4 text-center space-y-4">
                  <Waves className="mx-auto h-10 w-10 text-[#D4AF37] animate-destina-float" />
                  <DestinaWaitAnimation variant="working" label={x.receiveSeeking} />
                </div>
              ) : !activeShoreBottle ? (
                <div className="p-6 text-center max-w-md mx-auto">
                  <img
                    src={SHORE_IMG}
                    alt={x.receiveHeading}
                    referrerPolicy="no-referrer"
                    className="mx-auto h-32 sm:h-40 w-full rounded-2xl object-cover opacity-85"
                  />
                  <h3 className="mt-4 font-display text-2xl text-white">
                    {x.receiveEmptyTitle}
                  </h3>
                  <p className="mt-2 text-sm text-[#A9C5DC]">
                    {x.receiveEmptyDesc}
                  </p>
                  <button
                    type="button"
                    onClick={() => void onSearchIncoming()}
                    className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D4AF37]/45 bg-[#08132B]/70 px-5 text-sm font-medium text-[#E5CA70]"
                  >
                    <RefreshCw className="h-4 w-4" />
                    <span>{x.receiveSearchBtn}</span>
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
                      alt={x.receiveArrivedLabel}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#102244] via-[#102244]/25 to-transparent" />
                    <div className="absolute bottom-2.5 left-5 right-5 flex items-center justify-between text-xs text-[#E5CA70]">
                      <span>
                        {activeShoreBottle.isDemo
                          ? x.receiveDemoLabel
                          : x.receiveArrivedLabel}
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
                            ? x.receiveFromMan
                            : x.receiveFromWoman}
                        </h3>
                        <p className="mt-1.5 text-sm text-[#A9C5DC]">
                          {activeShoreBottle.category}
                          {activeShoreBottle.sharedConfession
                            ? ` · ${activeShoreBottle.sharedConfession}`
                            : ''}
                        </p>
                        {shoreBottles.length > 1 && (
                          <p className="mt-1.5 text-[11px] text-[#E5CA70]/85">
                            {x.receiveSwipeHint}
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
                          {x.receiveOpenBtn}
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#A9C5DC]">
                          <span className="font-semibold text-[#D4AF37]">
                            {x.receiveAnonAuthor} {getGenderSymbol(activeShoreBottle.senderGender)}
                          </span>
                          <span>·</span>
                          <span>{activeShoreBottle.category}</span>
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

                        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                          <button
                            type="button"
                            onClick={async () => {
                              setReceiveModalOpen(false);
                              await onAcceptBottle(activeShoreBottle);
                            }}
                            className="flex-1 min-h-[48px] rounded-xl bg-[#D4AF37] px-5 text-sm font-bold text-[#0A1633] shadow-md hover:bg-[#E5CA70]"
                          >
                            {x.receiveReplyBtn}
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeclineBottle(activeShoreBottle)}
                            className="flex-1 min-h-[48px] rounded-xl border border-[#A9C5DC]/25 bg-[#08132B]/55 px-5 text-sm font-medium text-[#A9C5DC] hover:text-white"
                          >
                            {x.receiveReturnBtn}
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

      {/* --- FLOATING MODAL: BOTTLE HISTORY LOG (Carnet) --- */}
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
              <h2 className="font-display text-2xl text-white truncate">{x.logHeading}</h2>
              <button
                type="button"
                onClick={() => setLogModalOpen(false)}
                aria-label={x.close}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#A9C5DC] hover:text-white shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Single compact Filter dropdown button */}
            <div className="shrink-0 px-5 pt-3.5 pb-1.5 relative">
              <button
                type="button"
                onClick={() => setLogFilterMenuOpen((v) => !v)}
                aria-expanded={logFilterMenuOpen}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-[#A9C5DC]/22 bg-[#08132B]/80 px-3.5 text-xs font-medium text-[#E8EEF5] hover:border-[#D4AF37]/50"
              >
                <span>
                  {x.filterLabel} : {logFilterLabel(logFilter)}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#D4AF37] transition-transform ${
                    logFilterMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {logFilterMenuOpen && (
                <div className="mt-2 w-48 rounded-2xl border border-[#D4AF37]/30 bg-[#08132B] p-1.5 shadow-2xl space-y-0.5">
                  {(['all', 'waiting', 'accepted', 'declined'] as const).map((id) => (
                    <button
                      type="button"
                      key={id}
                      onClick={() => {
                        setLogFilter(id);
                        setLogFilterMenuOpen(false);
                      }}
                      className={`flex w-full min-h-[36px] items-center justify-between rounded-xl px-3 text-xs font-medium transition ${
                        logFilter === id
                          ? 'bg-[#D4AF37]/20 text-[#F2CE5B]'
                          : 'text-[#A9C5DC] hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      <span>{logFilterLabel(id)}</span>
                      {logFilter === id && <Check className="h-3.5 w-3.5" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-3">
              {filteredLog.length === 0 ? (
                <div className="py-10 text-center">
                  <Clock className="mx-auto h-8 w-8 text-[#A9C5DC]/60" />
                  <p className="mt-3 text-sm text-[#A9C5DC]">{x.logEmpty}</p>
                </div>
              ) : (
                filteredLog.map((b) => {
                  const isMine = b.senderId === user.uid;
                  return (
                    <article
                      key={b.id}
                      className="rounded-2xl border border-[#A9C5DC]/14 bg-[#08132B]/65 p-4"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-[#A9C5DC]">
                        <div className="flex items-center gap-1.5 min-w-0 truncate">
                          <span className="text-[#D4AF37] font-medium shrink-0">
                            {isMine ? x.logSent : x.logReceived}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{b.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="shrink-0">{statusLabel(b.status)}</span>
                        </div>
                        <span className="shrink-0 tabular-nums">
                          {formatRelativeDate(b.createdAtMs)}
                        </span>
                      </div>

                      <p className="mt-2 text-sm text-white/95 leading-relaxed">{b.content}</p>

                      {isMine && b.status !== 'accepted' && onDeleteBottle && (
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#A9C5DC]/12 pt-3">
                          <span className="text-[11px] text-[#A9C5DC]/75">
                            {b.status === 'waiting' ? x.logStillAtSea : x.logClosedItem}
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
                                  {deletingBottleId === b.id
                                    ? x.logWithdrawing
                                    : x.logConfirmWithdraw}
                                </span>
                              </button>
                              <button
                                type="button"
                                disabled={deletingBottleId === b.id}
                                onClick={() => setConfirmDeleteBottleId(null)}
                                className="inline-flex min-h-[34px] items-center rounded-xl border border-[#A9C5DC]/25 px-3 text-xs text-[#A9C5DC] hover:text-white"
                              >
                                {x.cancel}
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
                                {b.status === 'waiting' ? x.logWithdraw : x.logDeleteBottle}
                              </span>
                            </button>
                          )}
                        </div>
                      )}

                      {b.status === 'accepted' && (
                        <div className="mt-3 flex items-center justify-end gap-2 border-t border-[#A9C5DC]/12 pt-3">
                          <button
                            type="button"
                            onClick={() => {
                              setLogModalOpen(false);
                              if (onOpenEncounterFromBottle) {
                                onOpenEncounterFromBottle(b);
                              } else {
                                const enc = encounters.find(
                                  (e) =>
                                    (b.encounterId && e.id === b.encounterId) ||
                                    e.bottleId === b.id
                                );
                                if (enc) onOpenEncounter(enc);
                              }
                            }}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#D4AF37] px-4 text-xs font-semibold text-[#0A1633] transition hover:bg-[#E5CA70] shadow-md"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span>{x.logOpenChat}</span>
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
