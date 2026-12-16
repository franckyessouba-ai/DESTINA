import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  Flag,
  LogOut,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  formatTime,
  getAnonymousTag,
  getCountdownState,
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
  onBack: () => void;
  onSendMessage: (text: string) => Promise<{ wasFiltered: boolean; warningMessage: string | null }>;
  onSubmitDecision: (decision: 'accept' | 'decline') => Promise<void>;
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
  onBack,
  onSendMessage,
  onSubmitDecision,
  onLeaveEarly,
  onReportEncounter,
  onSimulateDay4,
}) => {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [deciding, setDeciding] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement>(null);

  const countdown = getCountdownState(encounter.startedAtMs, encounter.endsAtMs, serverNowMs);
  const otherUid =
    encounter.participantA === currentUid ? encounter.participantB : encounter.participantA;
  const otherTag = getAnonymousTag(otherUid);
  const myTag = getAnonymousTag(currentUid);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    setWarning(null);
    try {
      const res = await onSendMessage(text);
      setDraft('');
      if (res.wasFiltered && res.warningMessage) {
        setWarning(res.warningMessage);
      }
    } finally {
      setSending(false);
    }
  };

  const handleDecision = async (choice: 'accept' | 'decline') => {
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
    <div className="flex flex-col h-[calc(100vh-5rem)] lg:h-[calc(100vh-3rem)] rounded-3xl border border-[#A9C5DC]/20 bg-[#142B50]/75 overflow-hidden">
      {/* Header: STRICTLY "Anonymat" */}
      <header className="border-b border-[#A9C5DC]/15 bg-[#0A1633]/80 px-4 py-3.5 sm:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onBack}
            aria-label="Retour"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#A9C5DC] hover:text-white shrink-0"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-semibold text-white truncate">
              {otherTag}
            </h1>
            <p className="text-xs text-[#A9C5DC] truncate tabular-nums">
              {encounter.category} · {countdown.summary} ({remainingFormatted})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {isDemoMode && !countdown.isRevealWindow && onSimulateDay4 && (
            <button
              onClick={onSimulateDay4}
              className="hidden sm:inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-3 text-[11px] font-medium text-[#E5CA70] hover:bg-[#D4AF37]/20"
            >
              <Clock className="h-3.5 w-3.5" />
              <span>Tester Jour 4</span>
            </button>
          )}
          <button
            onClick={onReportEncounter}
            aria-label="Signaler cette rencontre"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#A9C5DC] hover:text-[#D4AF37]"
          >
            <Flag className="h-4.5 w-4.5" />
          </button>
          <button
            onClick={() => setConfirmLeave(true)}
            aria-label="Quitter la rencontre"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#A9C5DC] hover:text-rose-300"
          >
            <LogOut className="h-4.5 w-4.5" />
          </button>
        </div>
      </header>

      {/* 96-hour Progress Strip */}
      <div className="h-1 w-full bg-[#0A1633]">
        <div
          className="h-full bg-[#D4AF37] transition-all duration-500"
          style={{ width: `${countdown.progressPct}%` }}
        />
      </div>

      {/* Day 4 Mutual Revelation Prompt (72h+) */}
      {(countdown.isRevealWindow || encounter.status === 'active' && countdown.dayNumber >= 4) && (
        <div className="border-b border-[#D4AF37]/30 bg-[#0D2144] px-5 py-4">
          <div className="flex items-start gap-3">
            <Sparkles className="h-5 w-5 text-[#D4AF37] shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white leading-relaxed">
                Quatre jours de mots, de découvertes et de partage. Souhaitez-vous maintenant
                découvrir qui se cache derrière cette rencontre ?
              </p>
              <p className="mt-1 text-xs text-[#A9C5DC]">
                Votre décision reste strictement confidentielle jusqu’à l’accord mutuel ou la 96e heure.
              </p>
              {myDecision === 'pending' ? (
                <div className="mt-3 flex flex-col sm:flex-row gap-2.5">
                  <button
                    disabled={deciding}
                    onClick={() => void handleDecision('accept')}
                    className="min-h-[44px] rounded-xl bg-[#D4AF37] px-5 text-xs font-semibold text-[#0A1633] transition hover:bg-[#E5CA70]"
                  >
                    Accepter de se dévoiler
                  </button>
                  <button
                    disabled={deciding}
                    onClick={() => void handleDecision('decline')}
                    className="min-h-[44px] rounded-xl border border-[#A9C5DC]/25 px-5 text-xs font-medium text-[#A9C5DC] transition hover:text-white"
                  >
                    Refuser de se dévoiler
                  </button>
                </div>
              ) : (
                <p className="mt-2.5 text-xs text-[#E5CA70]">
                  Décision enregistrée ({myDecision === 'accept' ? 'Vous acceptez de vous dévoiler' : 'Refus'}). En attente de l’échéance.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-4">
        {/* Opening Bottle Message */}
        <div className="mx-auto max-w-lg rounded-2xl border border-[#D4AF37]/25 bg-[#0A1633]/65 p-4 text-center">
          <p className="text-[11px] text-[#D4AF37]">
            La bouteille à l’origine de cette rencontre
            {encounter.sharedConfessionA ? ` · ${encounter.sharedConfessionA}` : ''}
          </p>
          <p className="mt-2 font-display text-xl italic text-white/95 leading-snug">
            « {encounter.openingMessage} »
          </p>
        </div>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#A9C5DC]/75">
          <ShieldCheck className="h-3.5 w-3.5 text-[#D4AF37]" />
          <span>Protection active : numéros et e-mails masqués automatiquement</span>
        </div>

        {messages.map((msg) => {
          const isMine = msg.senderId === currentUid;
          const senderTag = isMine ? myTag : getAnonymousTag(msg.senderId);
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
            >
              <span className="mb-1 px-1 text-[11px] text-[#A9C5DC]/80 tabular-nums">
                {senderTag}
              </span>
              <div
                className={`max-w-[82%] sm:max-w-[70%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  isMine
                    ? 'bg-[#D4AF37] text-[#0A1633] rounded-br-sm'
                    : 'bg-[#0A1633]/90 text-white border border-[#A9C5DC]/18 rounded-bl-sm'
                }`}
              >
                <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                {msg.wasFiltered && (
                  <p className={`mt-1 text-[10px] ${isMine ? 'text-[#0A1633]/75' : 'text-amber-300'}`}>
                    Coordonnées masquées pour préserver l’anonymat.
                  </p>
                )}
              </div>
              <span className="mt-1 px-1 text-[10px] text-[#A9C5DC]/60 tabular-nums">
                {formatTime(msg.createdAtMs)}
              </span>
            </div>
          );
        })}
        <div ref={scrollEndRef} />
      </div>

      {/* Warning banner when contact info was filtered */}
      {warning && (
        <div className="border-t border-amber-400/35 bg-amber-500/15 px-4 py-2.5 flex items-start gap-2.5 text-xs text-amber-100">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
          <span className="flex-1 leading-relaxed">{warning}</span>
          <button
            onClick={() => setWarning(null)}
            className="text-xs underline shrink-0"
          >
            OK
          </button>
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={handleSend}
        className="border-t border-[#A9C5DC]/15 bg-[#0A1633]/85 px-3 py-3 sm:px-5 flex items-center gap-2.5"
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={1200}
          placeholder={`Écrire à ${otherTag}…`}
          className="flex-1 min-h-[44px] rounded-xl border border-[#A9C5DC]/20 bg-[#142B50]/70 px-4 text-sm text-white placeholder-[#A9C5DC]/45 focus:border-[#D4AF37] focus:outline-none"
        />
        <button
          type="submit"
          disabled={!draft.trim() || sending}
          aria-label="Envoyer le message"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#D4AF37] text-[#0A1633] transition hover:bg-[#E5CA70] disabled:opacity-45"
        >
          <Send className="h-4.5 w-4.5" />
        </button>
      </form>

      {/* Early leave confirmation modal */}
      {confirmLeave && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060D20]/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl border border-[#A9C5DC]/20 bg-[#142B50] p-6">
            <h2 className="font-display text-2xl text-white">Quitter cette rencontre ?</h2>
            <p className="mt-2 text-xs text-[#A9C5DC] leading-relaxed">
              Cette rencontre sera définitivement clôturée sans révélation mutuelle. Une exclusion
              permanente empêchera vos deux comptes de se recroiser sur DESTINA.
            </p>
            <div className="mt-5 flex items-center gap-3">
              <button
                onClick={() => setConfirmLeave(false)}
                className="flex-1 min-h-[44px] rounded-xl border border-[#A9C5DC]/25 text-xs font-medium text-[#A9C5DC] hover:text-white"
              >
                Rester
              </button>
              <button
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
