import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Clock,
  Flag,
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
import {
  HOURS_168_MS,
  formatTime,
  getAnonymousTag,
  getCountdownState,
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
  onSimulateDay4?: () => void;
}

export const AnonymousChatScreen: React.FC<AnonymousChatScreenProps> = ({
  encounter,
  currentUid,
  messages,
  myDecision,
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
  onSimulateDay4,
}) => {
  const { ui, lang } = useUI();
  const [draft, setDraft] = useState('');
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const [sending, setSending] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [deciding, setDeciding] = useState(false);
  const [editingMessage, setEditingMessage] = useState<ChatMessage | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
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
  const countdown = getCountdownState(
    cycleStartMs,
    encounter.endsAtMs,
    serverNowMs,
    encounter.revealOpensAtMs
  );
  const otherUid =
    encounter.participantA === currentUid ? encounter.participantB : encounter.participantA;
  const partnerGender = getPartnerGenderForEncounter(encounter, currentUid);
  const partnerSymbol = getGenderSymbol(partnerGender);
  const baseOtherTag = partnerDisplayName || getAnonymousTag(otherUid);
  const otherTag = baseOtherTag.includes('♀') || baseOtherTag.includes('♂')
    ? baseOtherTag
    : `${baseOtherTag}${partnerSymbol ? ` ${partnerSymbol}` : ''}`;

  const myGender = encounter.participantA === currentUid
    ? (encounter.senderGender || 'femme')
    : (encounter.recipientGender || (encounter.senderGender === 'homme' ? 'femme' : 'homme'));
  const mySymbol = getGenderSymbol(myGender);
  const myTag = `Moi${mySymbol ? ` ${mySymbol}` : ''}`;
  const isRevealed = encounter.status === 'revealed';

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, partnerIsTyping]);

  // Clear typing status and edit state cleanly on unmount or encounter switch
  useEffect(() => {
    setEditingMessage(null);
    setConfirmDeleteId(null);
    setDraft('');
    return () => {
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

  // Auto-resize multiline composer cleanly as user types & emit throttled typing indicator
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
    setDeciding(true);
    try {
      await onSubmitDecision(choice);
    } finally {
      setDeciding(false);
    }
  };

  const remainingFormatted =
    countdown.remainingDays > 0
      ? `${countdown.remainingDays}j ${countdown.remHoursMod}h`
      : `${countdown.remHoursMod}h ${String(countdown.remMinutesMod).padStart(2, '0')}m`;

  return (
    <div
      className={`flex flex-col overflow-hidden backdrop-blur-md bg-[#0D1D3B]/98 shadow-2xl ${
        variant === 'modal'
          ? 'h-full w-full sm:h-[min(88dvh,760px)] sm:w-full sm:max-w-2xl rounded-none sm:rounded-3xl border-0 sm:border sm:border-[#D4AF37]/30'
          : 'h-[100dvh] lg:h-[calc(100vh-3.5rem)] rounded-none sm:rounded-3xl border-0 sm:border border-[#A9C5DC]/16'
      }`}
    >
      {/* Header */}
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
            <p className="text-[11px] sm:text-xs text-[#A9C5DC]/85 truncate tabular-nums">
              {isRevealed
                ? `${encounter.category} · Révélée`
                : `${encounter.category} · ${(encounter.round || 1) > 1 ? `Cycle #${encounter.round} · ` : ''}Jour ${countdown.dayNumber}/${countdown.totalDays} · ${remainingFormatted}`}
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
              <span className="hidden sm:inline">Profil</span>
            </button>
          )}
          {isDemoMode && !isRevealed && !countdown.isRevealWindow && onSimulateDay4 && (
            <button
              type="button"
              onClick={onSimulateDay4}
              className="hidden sm:inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-3 text-[11px] font-medium text-[#E5CA70] hover:bg-[#D4AF37]/20"
            >
              <Clock className="h-3.5 w-3.5" />
              <span>Tester Jour {countdown.totalDays}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onReportEncounter}
            aria-label={ui.chatReport}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#A9C5DC] transition hover:bg-white/5 hover:text-[#D4AF37]"
          >
            <Flag className="h-4.5 w-4.5" />
          </button>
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

      {/* 7-day subtle progress strip */}
      {!isRevealed && (
        <div className="shrink-0 h-0.5 w-full bg-[#0A1633]">
          <div
            className="h-full bg-[#D4AF37] transition-all duration-500"
            style={{ width: `${countdown.progressPct}%` }}
          />
        </div>
      )}

      {/* Revelation / Continuation / Stop Prompt (active encounter once reveal window opens) */}
      {!isRevealed &&
        (countdown.isRevealWindow ||
          countdown.isExpired ||
          (encounter.status === 'active' && countdown.dayNumber >= countdown.totalDays)) && (
          <div className="shrink-0 border-b border-[#D4AF37]/25 bg-[#10264C] px-4 py-3.5 sm:px-5">
            <div className="flex items-start gap-3">
              <Sparkles className="h-5 w-5 text-[#D4AF37] shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-sm font-medium text-white leading-relaxed">
                  {countdown.totalDays >= 7
                    ? 'Une semaine d’échange et de partage. Souhaitez-vous vous dévoiler, prolonger anonymement 7 jours ou arrêter là ?'
                    : 'Quatre jours de mots et de partage. Souhaitez-vous vous dévoiler, continuer anonymement 7 jours ou arrêter là ?'}
                </p>
                <p className="mt-1 text-[11px] text-[#A9C5DC]">
                  Votre choix reste confidentiel jusqu’à la réponse mutuelle (délai restant : {remainingFormatted}).
                </p>
                {myDecision === 'pending' ? (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={deciding}
                      onClick={() => void handleDecision('accept')}
                      className="min-h-[40px] rounded-xl bg-[#D4AF37] px-3.5 text-xs font-semibold text-[#0A1633] transition hover:bg-[#E5CA70] disabled:opacity-50"
                    >
                      Accepter de se dévoiler
                    </button>
                    <button
                      type="button"
                      disabled={deciding}
                      onClick={() => void handleDecision('continue_anonymous')}
                      className="min-h-[40px] rounded-xl border border-[#D4AF37]/45 bg-[#08132B]/70 px-3.5 text-xs font-semibold text-[#E5CA70] transition hover:bg-[#D4AF37]/15 disabled:opacity-50"
                    >
                      Continuer en anonymat (+7j)
                    </button>
                    <button
                      type="button"
                      disabled={deciding}
                      onClick={() => void handleDecision('decline')}
                      className="min-h-[40px] rounded-xl border border-rose-400/35 bg-rose-500/10 px-3.5 text-xs font-medium text-rose-200 transition hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      Arrêter là
                    </button>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-[#E5CA70]">
                    Décision enregistrée (
                    {myDecision === 'accept'
                      ? 'Accord pour se dévoiler'
                      : myDecision === 'continue_anonymous'
                      ? 'Continuer en anonymat (+7 jours)'
                      : 'Arrêt demandé'}
                    ). En attente de l’autre participant.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-3.5 sm:px-6 py-4 space-y-3.5">
        {/* Opening Bottle Message */}
        <div className="mx-auto max-w-lg rounded-2xl border border-[#D4AF37]/22 bg-[#0A1633]/75 px-4 py-3.5 text-center">
          <p className="text-[11px] text-[#D4AF37] font-medium">
            Bouteille d’origine
            {encounter.sharedConfessionA ? ` · ${encounter.sharedConfessionA}` : ''}
          </p>
          <p className="mt-1.5 font-display text-lg sm:text-xl italic text-white/95 leading-snug">
            « {encounter.openingMessage} »
          </p>
        </div>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#A9C5DC]/70 pb-1 text-center">
          <ShieldCheck className="h-3.5 w-3.5 text-[#D4AF37] shrink-0" />
          <span>Prénoms, numéros, e-mails, liens et réseaux sociaux masqués automatiquement</span>
        </div>

        {messages.map((msg) => {
          const isMine = msg.senderId === currentUid;
          const senderTag = isMine ? myTag : otherTag;
          const isBeingEdited = editingMessage?.id === msg.id;
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
            >
              <span className="mb-1 px-1 text-[10px] text-[#A9C5DC]/70 tabular-nums">
                {isMine ? 'Moi' : senderTag}
              </span>
              <div
                className={`max-w-[85%] sm:max-w-[72%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm ${
                  isMine
                    ? `bg-[#D4AF37] text-[#0A1633] rounded-br-sm font-medium ${
                        isBeingEdited ? 'ring-2 ring-white/80' : ''
                      }`
                    : 'bg-[#142B50] text-white border border-[#A9C5DC]/16 rounded-bl-sm'
                }`}
              >
                <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                {msg.wasFiltered && (
                  <p className={`mt-1 text-[10px] ${isMine ? 'text-[#0A1633]/75' : 'text-amber-300'}`}>
                    Identité, lien ou coordonnée masqués pour préserver l’anonymat.
                  </p>
                )}
              </div>
              <div
                className={`mt-1 flex flex-wrap items-center gap-2 px-1 text-[10px] text-[#A9C5DC]/60 tabular-nums ${
                  isMine ? 'justify-end' : 'justify-start'
                }`}
              >
                <span>
                  {formatTime(msg.createdAtMs)}
                  {msg.isEdited ? ' · Modifié' : ''}
                </span>
                {isMine && (onEditMessage || onDeleteMessage) && (
                  confirmDeleteId === msg.id ? (
                    <div className="mt-1 flex flex-col gap-1.5 rounded-xl border border-rose-400/35 bg-[#102244] p-2.5 text-xs text-white shadow-lg">
                      <p className="font-semibold text-rose-200">Supprimer ce message :</p>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          disabled={Boolean(msg.readAtMs) || deletingId === msg.id}
                          title={
                            msg.readAtMs
                              ? 'Déjà lu : suppression des deux côtés impossible'
                              : 'Supprimer pour tout le monde'
                          }
                          onClick={async () => {
                            if (!onDeleteMessage) return;
                            setDeletingId(msg.id);
                            try {
                              await onDeleteMessage(msg, true);
                              if (editingMessage?.id === msg.id) {
                                setEditingMessage(null);
                                setDraft('');
                              }
                              setConfirmDeleteId(null);
                            } finally {
                              setDeletingId(null);
                            }
                          }}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                            msg.readAtMs
                              ? 'bg-white/5 text-white/30 cursor-not-allowed'
                              : 'bg-rose-500 text-white hover:bg-rose-400'
                          }`}
                        >
                          Pour tout le monde {msg.readAtMs ? '(Déjà lu)' : ''}
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === msg.id}
                          onClick={async () => {
                            if (!onDeleteMessage) return;
                            setDeletingId(msg.id);
                            try {
                              await onDeleteMessage(msg, false);
                              if (editingMessage?.id === msg.id) {
                                setEditingMessage(null);
                                setDraft('');
                              }
                              setConfirmDeleteId(null);
                            } finally {
                              setDeletingId(null);
                            }
                          }}
                          className="rounded-lg border border-[#A9C5DC]/30 bg-[#08132B] px-2.5 py-1 text-[11px] font-medium text-[#A9C5DC] hover:text-white"
                        >
                          Pour moi
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === msg.id}
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg px-2.5 py-1 text-[11px] text-[#A9C5DC]/60 hover:text-white"
                        >
                          Annuler
                        </button>
                      </div>
                    </div>
                  ) : (
                    <span className="inline-flex items-center gap-1">
                      {onEditMessage && (!msg.readAtMs || serverNowMs - msg.readAtMs <= 120000) && (
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteId(null);
                            setEditingMessage(msg);
                            setDraft(msg.text);
                            window.setTimeout(() => textareaRef.current?.focus(), 40);
                          }}
                          aria-label="Modifier ce message"
                          title="Modifier ce message"
                          className="inline-flex min-h-[26px] items-center gap-1 rounded-md px-1.5 text-[10px] text-[#A9C5DC]/75 transition hover:bg-white/10 hover:text-[#E5CA70]"
                        >
                          <Pencil className="h-3 w-3" />
                          <span>Modifier</span>
                        </button>
                      )}
                      {onDeleteMessage && (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(msg.id)}
                          aria-label="Supprimer ce message"
                          title="Supprimer ce message"
                          className="inline-flex min-h-[26px] items-center gap-1 rounded-md px-1.5 text-[10px] text-[#A9C5DC]/75 transition hover:bg-rose-500/15 hover:text-rose-300"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Supprimer</span>
                        </button>
                      )}
                    </span>
                  )
                )}
              </div>
            </div>
          );
        })}
        {partnerIsTyping && (
          <div className="flex flex-col items-start">
            <span className="mb-1 px-1 text-[10px] text-[#A9C5DC]/75">
              {otherTag}
            </span>
            <div className="rounded-2xl rounded-bl-sm border border-[#D4AF37]/25 bg-[#142B50] px-4 py-2.5 shadow-sm">
              <DestinaWaitAnimation variant="typing" label="est en train d’écrire…" />
            </div>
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
            <DestinaWaitAnimation variant="inline" label="Envoi en cours" />
            <span>Envoi du message en cours…</span>
          </div>
        )}
        {dictation.status === 'listening' && (
          <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-rose-400/35 bg-rose-500/12 px-3 py-1.5 text-[11px] text-rose-100">
            <div className="flex items-center gap-2 min-w-0">
              <span className="h-2 w-2 rounded-full bg-rose-400 animate-ping shrink-0" />
              <span className="truncate">Parlez maintenant… le texte s’écrit automatiquement</span>
            </div>
            <span className="shrink-0 font-semibold tabular-nums">
              0:{String(dictation.secondsElapsed).padStart(2, '0')}
            </span>
          </div>
        )}
        {dictation.status === 'transcribing' && (
          <div className="mb-2 flex items-center gap-2 rounded-xl border border-[#D4AF37]/30 bg-[#12264A] px-3 py-1.5 text-[11px] text-[#E5CA70]">
            <DestinaWaitAnimation variant="inline" label="Transcription en texte" />
            <span>Transcription de votre voix en texte…</span>
          </div>
        )}
        {editingMessage && (
          <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#12264A] px-3 py-1.5 text-[11px] text-[#E5CA70]">
            <div className="flex items-center gap-2 min-w-0">
              <Pencil className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate font-medium">
                Modification du message : « {editingMessage.text} »
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingMessage(null);
                setDraft('');
              }}
              aria-label="Annuler la modification"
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
        <div className="flex items-end gap-2">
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
                  ? 'Écoute en cours… parlez librement'
                  : ui.chatPlaceholder || 'Écrire votre réponse…'
              }
              className="block w-full min-h-[46px] max-h-36 overflow-y-auto resize-none rounded-2xl border border-[#A9C5DC]/30 bg-[#12264A] px-4 py-3 text-sm leading-relaxed text-white placeholder-[#A9C5DC]/60 focus:border-[#D4AF37] focus:outline-none"
            />
            {draft.trim() === '' &&
              isWaitingForResponse &&
              dictation.status !== 'listening' && (
                <div className="pointer-events-none absolute inset-0 flex items-center px-3.5 sm:px-4 overflow-hidden rounded-2xl bg-[#12264A] select-none">
                  {/* Subtle golden wave shine at bottom */}
                  <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-transparent via-[#D4AF37]/60 to-transparent animate-destina-bar-glide" />

                  {/* Cupid shooting heart arrows */}
                  <div className="relative flex items-center w-full min-w-0 pr-1">
                    {/* Cupid */}
                    <div className="relative z-10 flex items-center shrink-0 animate-destina-cupid">
                      <span className="text-xl filter drop-shadow-[0_0_8px_rgba(212,175,55,0.7)]" aria-label="Cupidon">
                        👼
                      </span>
                      <span className="text-xs -ml-1 text-[#E5CA70]">🏹</span>
                    </div>

                    {/* Flying heart arrows */}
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

                    {/* Subtle text label */}
                    <div className="ml-10 min-w-0 flex-1 truncate">
                      <span className="text-xs sm:text-sm font-display italic text-[#D4AF37] opacity-95 animate-pulse truncate block">
                        En attente d’une réponse sur l’océan…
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
              aria-label={
                dictation.status === 'listening'
                  ? 'Arrêter la dictée vocale'
                  : 'Dicter un message avec le micro'
              }
              title={
                dictation.status === 'listening'
                  ? 'Terminer la dictée'
                  : 'Parler pour écrire en texte'
              }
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
            aria-label={
              sending
                ? 'Envoi en cours'
                : editingMessage
                ? 'Enregistrer la modification'
                : ui.chatSend
            }
            className="h-[46px] w-[46px] shrink-0 flex items-center justify-center rounded-2xl bg-[#D4AF37] text-[#0A1633] shadow-md transition hover:bg-[#E5CA70] active:scale-95 disabled:opacity-40"
          >
            {sending ? (
              <DestinaWaitAnimation variant="inline" tone="dark" label="Envoi en cours" />
            ) : editingMessage ? (
              <Check className="h-4.5 w-4.5" />
            ) : (
              <Send className="h-4.5 w-4.5" />
            )}
          </button>
        </div>
        {draft.length > 900 && (
          <p className="mt-1 text-right text-[10px] text-[#A9C5DC]/70 tabular-nums">
            {draft.length} / 1200
          </p>
        )}
      </form>

      {/* Early leave confirmation modal */}
      {confirmLeave && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#060D20]/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl border border-[#A9C5DC]/20 bg-[#142B50] p-6">
            <h2 className="font-display text-2xl text-white">Quitter cette rencontre ?</h2>
            <p className="mt-2 text-xs text-[#A9C5DC] leading-relaxed">
              Cette rencontre sera définitivement clôturée sans révélation mutuelle. Une exclusion
              permanente empêchera vos deux comptes de se recroiser sur DESTINA.
            </p>
            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmLeave(false)}
                className="flex-1 min-h-[44px] rounded-xl border border-[#A9C5DC]/25 text-xs font-medium text-[#A9C5DC] hover:text-white"
              >
                Rester
              </button>
              <button
                type="button"
                onClick={async () => {
                  setConfirmLeave(false);
                  await onLeaveEarly();
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-rose-500 text-xs font-semibold text-white hover:bg-rose-400"
              >
                Quitter
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
