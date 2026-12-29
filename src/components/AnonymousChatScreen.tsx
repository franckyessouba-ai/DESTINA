import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Check,
  Flag,
  Loader2,
  LogOut,
  MessageCircle,
  Mic,
  Pencil,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { useUI } from '../context/LanguageContext';
import { useVoiceDictation } from '../hooks/useVoiceDictation';
import { DestinaWaitAnimation } from './DestinaWaitAnimation';
import { AIWritingBar } from './AIWritingBar';
import {
  HOURS_144_MS,
  HOURS_168_MS,
  formatTime,
  getAnonymousTag,
  getGenderSymbol,
  getPartnerGenderForEncounter,
  type ChatMessage,
  type EncounterRecord,
  type RevelationDecision,
} from '../types/destina';

interface AnonymousChatScreenProps {
  encounter: EncounterRecord;
  currentUid: string;
  messages: ChatMessage[];
  myDecision: RevelationDecision;
  decisionLoading?: boolean;
  serverNowMs: number;
  isDemoMode: boolean;
  partnerDisplayName?: string;
  partnerIsTyping?: boolean;
  onTypingChange?: (isTyping: boolean) => void;
  onViewRevelation?: () => void;
  variant?: 'fullscreen' | 'modal';
  onBack: () => void;
  onSendMessage: (text: string) => Promise<{ wasFiltered: boolean; warningMessage: string | null }>;
  onEditMessage?: (
    message: ChatMessage,
    newText: string
  ) => Promise<{ wasFiltered: boolean; warningMessage: string | null }>;
  onDeleteMessage?: (message: ChatMessage, deleteForEveryone: boolean) => Promise<void>;
  onSubmitDecision: (decision: 'accept' | 'continue_anonymous' | 'decline') => Promise<void>;
  onLeaveEarly: () => Promise<void>;
  onReportEncounter: () => void;
  onBlockUser?: () => Promise<void>;
  onSimulateDay4?: () => void;
}

const LONG_PRESS_DURATION_MS = 550;

export const AnonymousChatScreen: React.FC<AnonymousChatScreenProps> = ({
  encounter,
  currentUid,
  messages,
  myDecision,
  decisionLoading = false,
  serverNowMs,
  isDemoMode,
  partnerDisplayName,
  partnerIsTyping = false,
  onTypingChange,
  onViewRevelation,
  variant = 'fullscreen',
  onBack,
  onSendMessage,
  onEditMessage,
  onDeleteMessage,
  onSubmitDecision,
  onLeaveEarly,
  onReportEncounter,
  onBlockUser,
  onSimulateDay4,
}) => {
  const { ui, x, lang } = useUI();
  const [draft, setDraft] = useState('');
  const [showAiTools, setShowAiTools] = useState(false);
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const [sending, setSending] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [confirmBlock, setConfirmBlock] = useState(false);
  const [decidingChoice, setDecidingChoice] = useState<
    'accept' | 'continue_anonymous' | 'decline' | null
  >(null);
  const [decisionError, setDecisionError] = useState<string | null>(null);
  const deciding = decidingChoice !== null;
  const [editingMessage, setEditingMessage] = useState<ChatMessage | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Long-press message actions
  const [holdingMsgId, setHoldingMsgId] = useState<string | null>(null);
  const [actionMenuMessage, setActionMenuMessage] = useState<ChatMessage | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const holdStartPosRef = useRef<{ x: number; y: number } | null>(null);

  const isWaitingForResponse =
    messages.length === 0 ||
    messages[messages.length - 1]?.senderId === currentUid ||
    partnerIsTyping;
  const scrollEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lastTypingSentAtRef = useRef<number>(0);
  const typingClearTimerRef = useRef<number | null>(null);
  const onTypingChangeRef = useRef(onTypingChange);
  onTypingChangeRef.current = onTypingChange;

  const dictation = useVoiceDictation({
    lang,
    maxLength: 1200,
    getCurrentText: () => draftRef.current,
    onTextChange: setDraft,
  });

  const cycleStartMs =
    (encounter.round || 1) > 1
      ? Math.max(encounter.startedAtMs, encounter.endsAtMs - HOURS_168_MS)
      : encounter.startedAtMs;
  const minRevealAtMs = cycleStartMs + HOURS_144_MS;
  const effectiveRevealAtMs =
    encounter.revealOpensAtMs && encounter.revealOpensAtMs >= minRevealAtMs
      ? encounter.revealOpensAtMs
      : minRevealAtMs;
  const isRevealWindowOpen =
    encounter.status === 'active' &&
    cycleStartMs > 0 &&
    serverNowMs >= effectiveRevealAtMs;
  const otherUid =
    encounter.participantA === currentUid ? encounter.participantB : encounter.participantA;
  const partnerGender = getPartnerGenderForEncounter(encounter, currentUid);
  const partnerSymbol = getGenderSymbol(partnerGender);
  const baseOtherTag = partnerDisplayName || getAnonymousTag(otherUid);
  const otherTag =
    baseOtherTag.includes('♀') || baseOtherTag.includes('♂')
      ? baseOtherTag
      : `${baseOtherTag}${partnerSymbol ? ` ${partnerSymbol}` : ''}`;

  const myGender =
    encounter.participantA === currentUid
      ? encounter.senderGender || 'femme'
      : encounter.recipientGender || (encounter.senderGender === 'homme' ? 'femme' : 'homme');
  const mySymbol = getGenderSymbol(myGender);
  const myTag = `${x.meLabel}${mySymbol ? ` ${mySymbol}` : ''}`;
  const isRevealed = encounter.status === 'revealed';

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    holdStartPosRef.current = null;
    setHoldingMsgId(null);
  };

  const startHold = (msg: ChatMessage, e: React.PointerEvent) => {
    if (msg.senderId !== currentUid || (!onEditMessage && !onDeleteMessage)) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    clearHoldTimer();
    holdStartPosRef.current = { x: e.clientX, y: e.clientY };
    setHoldingMsgId(msg.id);
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      holdStartPosRef.current = null;
      setHoldingMsgId(null);
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(35);
        } catch {
          // ignore
        }
      }
      setActionMenuMessage(msg);
    }, LONG_PRESS_DURATION_MS);
  };

  const moveHold = (e: React.PointerEvent) => {
    if (!holdStartPosRef.current) return;
    const dx = Math.abs(e.clientX - holdStartPosRef.current.x);
    const dy = Math.abs(e.clientY - holdStartPosRef.current.y);
    if (dx > 18 || dy > 18) {
      clearHoldTimer();
    }
  };

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, partnerIsTyping]);

  useEffect(() => {
    setEditingMessage(null);
    setActionMenuMessage(null);
    setDecisionError(null);
    setDecidingChoice(null);
    clearHoldTimer();
    setDraft('');
    return () => {
      clearHoldTimer();
      if (typingClearTimerRef.current) {
        window.clearTimeout(typingClearTimerRef.current);
        typingClearTimerRef.current = null;
      }
      if (lastTypingSentAtRef.current > 0) {
        lastTypingSentAtRef.current = 0;
        onTypingChangeRef.current?.(false);
      }
    };
  }, [encounter.id]);

  useEffect(() => {
    const el = textareaRef.current;
    if (el) {
      el.style.height = 'auto';
      const nextHeight = Math.min(Math.max(el.scrollHeight, 44), 144);
      el.style.height = `${nextHeight}px`;
    }

    if (typingClearTimerRef.current) {
      window.clearTimeout(typingClearTimerRef.current);
      typingClearTimerRef.current = null;
    }

    if (draft.trim().length > 0) {
      const now = Date.now();
      if (now - lastTypingSentAtRef.current > 3500) {
        lastTypingSentAtRef.current = now;
        onTypingChangeRef.current?.(true);
      }
      typingClearTimerRef.current = window.setTimeout(() => {
        lastTypingSentAtRef.current = 0;
        onTypingChangeRef.current?.(false);
      }, 4500);
    } else if (lastTypingSentAtRef.current > 0) {
      lastTypingSentAtRef.current = 0;
      onTypingChangeRef.current?.(false);
    }
  }, [draft]);

  const submitMessage = async () => {
    if (dictation.status === 'listening') {
      dictation.stopListening();
    }
    const text = draft.trim();
    if (!text || sending || dictation.status === 'transcribing') return;
    if (typingClearTimerRef.current) {
      window.clearTimeout(typingClearTimerRef.current);
      typingClearTimerRef.current = null;
    }
    if (lastTypingSentAtRef.current > 0) {
      lastTypingSentAtRef.current = 0;
      onTypingChangeRef.current?.(false);
    }
    setSending(true);
    setWarning(null);
    try {
      const res =
        editingMessage && onEditMessage
          ? await onEditMessage(editingMessage, text)
          : await onSendMessage(text);
      setEditingMessage(null);
      setDraft('');
      if (textareaRef.current) {
        textareaRef.current.style.height = '44px';
      }
      if (res.wasFiltered && res.warningMessage) {
        setWarning(res.warningMessage);
      }
    } finally {
      setSending(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitMessage();
  };

  const handleComposerKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const isFinePointer =
      typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches;
    if (isFinePointer && e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void submitMessage();
    }
  };

  const handleDecision = async (choice: 'accept' | 'continue_anonymous' | 'decline') => {
    if (decidingChoice !== null) return;
    setDecisionError(null);
    setDecidingChoice(choice);
    try {
      await onSubmitDecision(choice);
    } catch (err) {
      const msg =
        err instanceof Error && err.message.trim()
          ? err.message.trim()
          : 'Impossible d’enregistrer votre choix pour le moment. Merci de réessayer.';
      setDecisionError(msg);
    } finally {
      setDecidingChoice(null);
    }
  };

  const showChoiceModal =
    !isRevealed && isRevealWindowOpen && !decisionLoading && myDecision === 'pending';

  const canEditActionMsg = actionMenuMessage
    ? Boolean(
        onEditMessage &&
          (!actionMenuMessage.readAtMs || serverNowMs - actionMenuMessage.readAtMs <= 120000)
      )
    : false;

  return (
    <div
      className={`flex flex-col overflow-hidden backdrop-blur-md bg-[#0D1D3B]/98 shadow-2xl ${
        variant === 'modal'
          ? 'h-full w-full sm:h-[min(88dvh,760px)] sm:w-full sm:max-w-2xl rounded-none sm:rounded-3xl border-0 sm:border sm:border-[#D4AF37]/30'
          : 'h-[100dvh] lg:h-[calc(100vh-3.5rem)] rounded-none sm:rounded-3xl border-0 sm:border border-[#A9C5DC]/16'
      }`}
    >
      {/* Clean Header (no countdown, no day counters, no cycle numbers) */}
      <header className="shrink-0 border-b border-[#A9C5DC]/14 bg-[#08132B]/95 px-3 py-3 sm:px-5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label={ui.chatBack}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#A9C5DC] transition hover:bg-white/5 hover:text-white shrink-0"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D4AF37]/30 bg-[#142B50] text-[#D4AF37]">
            {isRevealed ? <Sparkles className="h-4.5 w-4.5" /> : <MessageCircle className="h-4.5 w-4.5" />}
          </div>

          <div className="min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-semibold text-white truncate leading-tight">
              {otherTag}
            </h1>
            <p className="text-[11px] sm:text-xs text-[#A9C5DC]/80 truncate">
              {encounter.category}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {isRevealed && onViewRevelation && (
            <button
              type="button"
              onClick={onViewRevelation}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/12 px-3 text-[11px] font-semibold text-[#E5CA70] hover:bg-[#D4AF37]/22"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{x.chatProfileBtn}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onReportEncounter}
            aria-label={ui.chatReport}
            title={ui.chatReport}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#A9C5DC] transition hover:bg-white/5 hover:text-[#D4AF37]"
          >
            <Flag className="h-4.5 w-4.5" />
          </button>
          {onBlockUser && (
            <button
              type="button"
              onClick={() => setConfirmBlock(true)}
              aria-label="Bloquer ce correspondant"
              title="Bloquer ce correspondant"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#A9C5DC] transition hover:bg-rose-500/15 hover:text-rose-300"
            >
              <Ban className="h-4.5 w-4.5" />
            </button>
          )}
          {!isRevealed && (
            <button
              type="button"
              onClick={() => setConfirmLeave(true)}
              aria-label={ui.chatLeave}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#A9C5DC] transition hover:bg-rose-500/10 hover:text-rose-300"
            >
              <LogOut className="h-4.5 w-4.5" />
            </button>
          )}
        </div>
      </header>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-3.5 sm:px-6 py-4 space-y-3.5">
        {/* Opening Bottle Message */}
        <div className="mx-auto max-w-lg rounded-2xl border border-[#D4AF37]/22 bg-[#0A1633]/75 px-4 py-3.5 text-center">
          <p className="text-[11px] text-[#D4AF37] font-medium">
            {x.chatOpeningBottle}
            {encounter.sharedConfessionA ? ` · ${encounter.sharedConfessionA}` : ''}
          </p>
          <p className="mt-1.5 font-display text-lg sm:text-xl italic text-white/95 leading-snug">
            « {encounter.openingMessage} »
          </p>
        </div>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#A9C5DC]/70 pb-1 text-center">
          <ShieldCheck className="h-3.5 w-3.5 text-[#D4AF37] shrink-0" />
          <span>{x.chatPrivacyHint}</span>
        </div>

        {messages.map((msg) => {
          const isMine = msg.senderId === currentUid;
          const senderTag = isMine ? myTag : otherTag;
          const isBeingEdited = editingMessage?.id === msg.id;
          const isHolding = holdingMsgId === msg.id;

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
            >
              <span className="mb-1 px-1 text-[10px] text-[#A9C5DC]/70 tabular-nums">
                {isMine ? x.meLabel : senderTag}
              </span>
              <div
                onPointerDown={(e) => startHold(msg, e)}
                onPointerMove={moveHold}
                onPointerUp={clearHoldTimer}
                onPointerLeave={clearHoldTimer}
                onPointerCancel={clearHoldTimer}
                onContextMenu={(e) => {
                  if (isMine && (onEditMessage || onDeleteMessage)) {
                    e.preventDefault();
                  }
                }}
                className={`relative overflow-hidden max-w-[85%] sm:max-w-[72%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm transition-transform duration-150 ${
                  isMine
                    ? `bg-[#D4AF37] text-[#0A1633] rounded-br-sm font-medium select-none cursor-pointer [-webkit-touch-callout:none] [-webkit-user-select:none] ${
                        isBeingEdited ? 'ring-2 ring-white/80' : ''
                      } ${isHolding ? 'scale-[0.97]' : ''}`
                    : 'bg-[#142B50] text-white border border-[#A9C5DC]/16 rounded-bl-sm'
                }`}
              >
                <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                {msg.wasFiltered && (
                  <p className={`mt-1 text-[10px] ${isMine ? 'text-[#0A1633]/75' : 'text-amber-300'}`}>
                    {x.chatFilteredHint}
                  </p>
                )}
                {isHolding && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-[#0A1633]/40 animate-destina-hold-fill"
                  />
                )}
              </div>
              <div
                className={`mt-1 flex items-center gap-2 px-1 text-[10px] text-[#A9C5DC]/60 tabular-nums ${
                  isMine ? 'justify-end' : 'justify-start'
                }`}
              >
                <span>
                  {formatTime(msg.createdAtMs)}
                  {msg.isEdited ? ` · ${x.edited}` : ''}
                </span>
              </div>
            </div>
          );
        })}

        {partnerIsTyping && (
          <div className="flex flex-col items-start">
            <span className="mb-1 px-1 text-[10px] text-[#A9C5DC]/75">{otherTag}</span>
            <div className="rounded-2xl rounded-bl-sm border border-[#D4AF37]/25 bg-[#142B50] px-4 py-2.5 shadow-sm">
              <DestinaWaitAnimation variant="typing" label={x.chatTyping} />
            </div>
          </div>
        )}
        {!isRevealed && isRevealWindowOpen && myDecision !== 'pending' && (
          <div className="mx-auto max-w-sm rounded-xl border border-[#D4AF37]/25 bg-[#0A1633]/80 px-3.5 py-2.5 text-center text-xs text-[#E5CA70]">
            Choix enregistré. En attente de l’autre personne.
          </div>
        )}
        <div ref={scrollEndRef} />
      </div>

      {/* Warning banner when contact info was filtered */}
      {warning && (
        <div className="shrink-0 border-t border-amber-400/35 bg-amber-500/15 px-4 py-2.5 flex items-start gap-2.5 text-xs text-amber-100">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
          <span className="flex-1 leading-relaxed">{warning}</span>
          <button
            type="button"
            onClick={() => setWarning(null)}
            className="text-xs underline shrink-0"
          >
            OK
          </button>
        </div>
      )}

      {/* Multi-line auto-expanding composer */}
      <form
        onSubmit={handleSend}
        className="relative shrink-0 border-t border-[#D4AF37]/25 bg-[#08132B] px-3 pt-2.5 pb-[max(0.85rem,env(safe-area-inset-bottom))] sm:px-5 sm:py-3"
      >
        {sending && (
          <div className="absolute top-0 inset-x-0 h-0.5 overflow-hidden bg-[#D4AF37]/15">
            <div className="h-full w-1/2 bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent animate-destina-bar-glide" />
          </div>
        )}
        {sending && (
          <div className="mb-2 flex items-center gap-2 px-1 text-[11px] text-[#E5CA70]">
            <DestinaWaitAnimation variant="inline" label={x.chatSending} />
            <span>{x.chatSending}</span>
          </div>
        )}
        {dictation.status === 'listening' && (
          <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-rose-400/35 bg-rose-500/12 px-3 py-1.5 text-[11px] text-rose-100">
            <div className="flex items-center gap-2 min-w-0">
              <span className="h-2 w-2 rounded-full bg-rose-400 animate-ping shrink-0" />
              <span className="truncate">{x.dictating}</span>
            </div>
            <span className="shrink-0 font-semibold tabular-nums">
              0:{String(dictation.secondsElapsed).padStart(2, '0')}
            </span>
          </div>
        )}
        {dictation.status === 'transcribing' && (
          <div className="mb-2 flex items-center gap-2 rounded-xl border border-[#D4AF37]/30 bg-[#12264A] px-3 py-1.5 text-[11px] text-[#E5CA70]">
            <DestinaWaitAnimation variant="inline" label={x.transcribing} />
            <span>{x.transcribing}</span>
          </div>
        )}
        {editingMessage && (
          <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#12264A] px-3 py-1.5 text-[11px] text-[#E5CA70]">
            <div className="flex items-center gap-2 min-w-0">
              <Pencil className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate font-medium">
                {x.chatEditingBanner} : « {editingMessage.text} »
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingMessage(null);
                setDraft('');
              }}
              aria-label={x.cancel}
              className="shrink-0 rounded-lg p-1 text-[#A9C5DC] hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        {dictation.error && (
          <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-amber-400/35 bg-amber-500/12 px-3 py-1.5 text-[11px] text-amber-100">
            <span>{dictation.error}</span>
            <button
              type="button"
              onClick={dictation.clearError}
              className="shrink-0 underline font-medium"
            >
              OK
            </button>
          </div>
        )}

        {showAiTools && (
          <div className="mb-2 rounded-xl border border-[#D4AF37]/25 bg-[#08132B]/92 p-2.5">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-[#E5CA70]">
                Destina IA · Aide à la rédaction
              </span>
              <button
                type="button"
                onClick={() => setShowAiTools(false)}
                aria-label="Fermer l’aide à la rédaction"
                className="p-0.5 text-[#A9C5DC]/70 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <AIWritingBar
              surface="chat"
              value={draft}
              onApplyText={(nextText) => {
                setDraft(nextText.slice(0, 1200));
                setShowAiTools(false);
                window.setTimeout(() => textareaRef.current?.focus(), 40);
              }}
              userKey={currentUid}
              maxLength={1200}
            />
          </div>
        )}

        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={() => setShowAiTools((v) => !v)}
            aria-expanded={showAiTools}
            aria-label="Aide à la rédaction Destina IA"
            title="Destina IA : corriger, reformuler ou rédiger"
            className={`h-[46px] w-[42px] shrink-0 flex items-center justify-center rounded-2xl border transition active:scale-95 ${
              showAiTools
                ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#F2CE5B]'
                : 'border-[#A9C5DC]/25 bg-[#12264A] text-[#D4AF37] hover:border-[#D4AF37]/60'
            }`}
          >
            <Sparkles className="h-4.5 w-4.5" />
          </button>
          <div className="flex-1 relative">
            <textarea
              ref={textareaRef}
              rows={1}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleComposerKeyDown}
              maxLength={1200}
              placeholder={
                dictation.status === 'listening'
                  ? x.dictating
                  : ui.chatPlaceholder
              }
              className="block w-full min-h-[46px] max-h-36 overflow-y-auto resize-none rounded-2xl border border-[#A9C5DC]/30 bg-[#12264A] px-4 py-3 text-sm leading-relaxed text-white placeholder-[#A9C5DC]/60 focus:border-[#D4AF37] focus:outline-none"
            />
            {draft.trim() === '' &&
              isWaitingForResponse &&
              dictation.status !== 'listening' && (
                <div className="pointer-events-none absolute inset-0 flex items-center px-3.5 sm:px-4 overflow-hidden rounded-2xl bg-[#12264A] select-none">
                  <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-transparent via-[#D4AF37]/60 to-transparent animate-destina-bar-glide" />
                  <div className="relative flex items-center w-full min-w-0 pr-1">
                    <div className="relative z-10 flex items-center shrink-0 animate-destina-cupid">
                      <span
                        className="text-xl filter drop-shadow-[0_0_8px_rgba(212,175,55,0.7)]"
                        aria-label="Cupidon"
                      >
                        👼
                      </span>
                      <span className="text-xs -ml-1 text-[#E5CA70]">🏹</span>
                    </div>
                    <div className="absolute left-8 flex items-center pointer-events-none">
                      <span className="text-sm filter drop-shadow-[0_0_8px_rgba(244,63,94,0.85)] animate-destina-arrow-1">
                        💘
                      </span>
                    </div>
                    <div className="absolute left-8 flex items-center pointer-events-none">
                      <span className="text-xs filter drop-shadow-[0_0_6px_rgba(229,202,112,0.85)] animate-destina-arrow-2">
                        💖
                      </span>
                    </div>
                    <div className="ml-10 min-w-0 flex-1 truncate">
                      <span className="text-xs sm:text-sm font-display italic text-[#D4AF37] opacity-95 animate-pulse truncate block">
                        {x.chatWaitingCupid}
                      </span>
                    </div>
                  </div>
                </div>
              )}
          </div>
          {dictation.isSupported && (
            <button
              type="button"
              disabled={sending || dictation.status === 'transcribing'}
              onClick={dictation.toggleListening}
              aria-label={dictation.status === 'listening' ? x.dictateStop : x.dictateStart}
              className={`h-[46px] w-[46px] shrink-0 flex items-center justify-center rounded-2xl transition active:scale-95 disabled:opacity-40 ${
                dictation.status === 'listening'
                  ? 'bg-rose-500 text-white shadow-md shadow-rose-500/30 animate-pulse'
                  : 'border border-[#A9C5DC]/30 bg-[#12264A] text-[#E5CA70] hover:border-[#D4AF37] hover:bg-[#16305D]'
              }`}
            >
              {dictation.status === 'listening' ? (
                <Square className="h-4 w-4 fill-current" />
              ) : (
                <Mic className="h-4.5 w-4.5" />
              )}
            </button>
          )}
          <button
            type="submit"
            disabled={!draft.trim() || sending || dictation.status === 'transcribing'}
            aria-label={ui.chatSend}
            className="h-[46px] w-[46px] shrink-0 flex items-center justify-center rounded-2xl bg-[#D4AF37] text-[#0A1633] shadow-md transition hover:bg-[#E5CA70] active:scale-95 disabled:opacity-40"
          >
            {sending ? (
              <DestinaWaitAnimation variant="inline" tone="dark" label={x.chatSending} />
            ) : editingMessage ? (
              <Check className="h-4.5 w-4.5" />
            ) : (
              <Send className="h-4.5 w-4.5" />
            )}
          </button>
        </div>
      </form>

      {/* Long-press message action modal */}
      {actionMenuMessage && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setActionMenuMessage(null);
          }}
          className="fixed inset-0 z-[85] flex items-end sm:items-center justify-center bg-[#060D20]/80 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-xs rounded-3xl border border-[#D4AF37]/30 bg-[#102244] p-4 shadow-2xl space-y-2">
            <p className="px-2 pb-1 text-xs text-[#A9C5DC]/85 line-clamp-2 italic">
              « {actionMenuMessage.text} »
            </p>

            {canEditActionMsg && (
              <button
                type="button"
                onClick={() => {
                  const msg = actionMenuMessage;
                  setActionMenuMessage(null);
                  setEditingMessage(msg);
                  setDraft(msg.text);
                  window.setTimeout(() => textareaRef.current?.focus(), 40);
                }}
                className="flex w-full min-h-[44px] items-center gap-3 rounded-2xl bg-[#D4AF37]/16 px-4 text-sm font-semibold text-[#F2CE5B] transition hover:bg-[#D4AF37]/25"
              >
                <Pencil className="h-4 w-4 shrink-0" />
                <span>{x.chatEdit}</span>
              </button>
            )}

            {onDeleteMessage && (
              <>
                <button
                  type="button"
                  disabled={deletingId === actionMenuMessage.id}
                  onClick={async () => {
                    const msg = actionMenuMessage;
                    setDeletingId(msg.id);
                    try {
                      await onDeleteMessage(msg, false);
                      if (editingMessage?.id === msg.id) {
                        setEditingMessage(null);
                        setDraft('');
                      }
                      setActionMenuMessage(null);
                    } finally {
                      setDeletingId(null);
                    }
                  }}
                  className="flex w-full min-h-[44px] items-center gap-3 rounded-2xl border border-[#A9C5DC]/20 bg-[#08132B]/70 px-4 text-sm font-medium text-white transition hover:border-[#A9C5DC]/40 disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4 shrink-0 text-[#A9C5DC]" />
                  <span>{x.chatDeleteForMe}</span>
                </button>

                <button
                  type="button"
                  disabled={Boolean(actionMenuMessage.readAtMs) || deletingId === actionMenuMessage.id}
                  onClick={async () => {
                    const msg = actionMenuMessage;
                    setDeletingId(msg.id);
                    try {
                      await onDeleteMessage(msg, true);
                      if (editingMessage?.id === msg.id) {
                        setEditingMessage(null);
                        setDraft('');
                      }
                      setActionMenuMessage(null);
                    } finally {
                      setDeletingId(null);
                    }
                  }}
                  className={`flex w-full min-h-[44px] items-center gap-3 rounded-2xl px-4 text-sm font-semibold transition ${
                    actionMenuMessage.readAtMs
                      ? 'bg-white/5 text-white/35 cursor-not-allowed'
                      : 'bg-rose-500 text-white hover:bg-rose-400'
                  }`}
                >
                  <Trash2 className="h-4 w-4 shrink-0" />
                  <span>
                    {x.chatDeleteForAll}
                    {actionMenuMessage.readAtMs ? ` (${x.chatAlreadyRead})` : ''}
                  </span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setActionMenuMessage(null)}
              className="w-full min-h-[40px] rounded-2xl text-xs font-medium text-[#A9C5DC] hover:text-white"
            >
              {x.cancel}
            </button>
          </div>
        </div>
      )}

      {/* Early leave confirmation modal */}
      {confirmLeave && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#060D20]/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl border border-[#A9C5DC]/20 bg-[#142B50] p-6">
            <h2 className="font-display text-2xl text-white">{x.chatLeaveTitle}</h2>
            <p className="mt-2 text-xs text-[#A9C5DC] leading-relaxed">{x.chatLeaveDesc}</p>
            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmLeave(false)}
                className="flex-1 min-h-[44px] rounded-xl border border-[#A9C5DC]/25 text-xs font-medium text-[#A9C5DC] hover:text-white"
              >
                {x.chatStay}
              </button>
              <button
                type="button"
                onClick={async () => {
                  setConfirmLeave(false);
                  await onLeaveEarly();
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-rose-500 text-xs font-semibold text-white hover:bg-rose-400"
              >
                {ui.chatLeave}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Block user confirmation modal */}
      {confirmBlock && onBlockUser && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#060D20]/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl border border-rose-400/30 bg-[#142B50] p-6">
            <h2 className="font-display text-2xl text-white">Bloquer ce correspondant ?</h2>
            <p className="mt-2 text-xs text-[#A9C5DC] leading-relaxed">
              Le blocage est immédiat et empêche tout futur échange ou nouvelle rencontre entre vos
              deux comptes. Cette personne ne recevra aucune notification.
            </p>
            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmBlock(false)}
                className="flex-1 min-h-[44px] rounded-xl border border-[#A9C5DC]/25 text-xs font-medium text-[#A9C5DC] hover:text-white"
              >
                {x.cancel}
              </button>
              <button
                type="button"
                onClick={async () => {
                  setConfirmBlock(false);
                  await onBlockUser();
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-rose-500 text-xs font-semibold text-white hover:bg-rose-400"
              >
                Bloquer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Centered non-dismissible choice modal rendered at document root via portal */}
      {showChoiceModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="destina-choice-title"
            className="fixed inset-0 z-[130] flex items-center justify-center bg-[#060D20]/75 p-4 backdrop-blur-sm animate-destina-modal-fade"
          >
            <div className="w-full max-w-[340px] rounded-2xl border border-[#D4AF37]/28 bg-[#0E2040] p-6 text-center shadow-2xl animate-destina-modal-zoom">
              <div className="mx-auto mb-3.5 flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#D4AF37]">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </div>

              <h2
                id="destina-choice-title"
                className="font-display text-2xl font-semibold text-white leading-tight"
              >
                Le moment du choix
              </h2>

              <p className="mt-2.5 text-[13px] leading-relaxed text-[#A9C5DC]">
                Souhaitez-vous vous dévoiler, prolonger anonymement ou arrêter là ? Votre choix
                reste confidentiel jusqu’à la réponse mutuelle.
              </p>

              {decisionError && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-rose-400/35 bg-rose-500/12 px-3 py-2 text-xs leading-relaxed text-rose-200"
                >
                  {decisionError}
                </div>
              )}

              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  disabled={deciding}
                  onClick={() => void handleDecision('accept')}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-4 text-[15px] font-semibold text-[#0A1633] transition hover:bg-[#E5CA70] active:scale-[0.985] disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {decidingChoice === 'accept' && (
                    <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
                  )}
                  <span>Révéler mon prénom</span>
                </button>

                <button
                  type="button"
                  disabled={deciding}
                  onClick={() => void handleDecision('continue_anonymous')}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/70 bg-transparent px-4 text-[15px] font-semibold text-[#E5CA70] transition hover:bg-[#D4AF37]/12 active:scale-[0.985] disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {decidingChoice === 'continue_anonymous' && (
                    <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
                  )}
                  <span>Continuer anonymement</span>
                </button>

                <button
                  type="button"
                  disabled={deciding}
                  onClick={() => void handleDecision('decline')}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-transparent px-4 text-[15px] font-medium text-rose-300 transition hover:bg-rose-500/10 hover:text-rose-200 active:scale-[0.985] disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {decidingChoice === 'decline' && (
                    <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
                  )}
                  <span>Laisser partir</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
