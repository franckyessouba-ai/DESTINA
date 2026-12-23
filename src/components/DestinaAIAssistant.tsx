import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Copy,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import {
  PAGE_LABELS_FR,
  type DestinaAiMode,
  type DestinaPageContext,
} from '../data/destinaKnowledge';
import {
  askDestinaAi,
  getLocalQuotaSnapshot,
  getQuickPromptsForPage,
  type DestinaAiChatMessage,
} from '../services/destinaAiService';

interface DestinaAIAssistantProps {
  pageContext: DestinaPageContext;
  userKey?: string;
  hideFloatingButton?: boolean;
  openSignal?: number;
}

/**
 * Rendu structuré sécurisé (React JSX pur, sans dangerouslySetInnerHTML)
 * pour rendre les listes, titres et paragraphes lisibles.
 */
function renderFormattedText(text: string): React.ReactNode {
  const lines = text.split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];
  let ordered = false;

  const flushList = (keyBase: number) => {
    if (listItems.length === 0) return;
    const Tag = ordered ? 'ol' : 'ul';
    blocks.push(
      <Tag
        key={`list-${keyBase}`}
        className={`my-1.5 space-y-1 pl-4 text-xs sm:text-[13px] leading-relaxed text-[#E8EEF5] ${
          ordered ? 'list-decimal' : 'list-disc'
        }`}
      >
        {listItems.map((item, i) => (
          <li key={i}>{renderInlineBold(item)}</li>
        ))}
      </Tag>
    );
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(idx);
      return;
    }

    const bulletMatch = line.match(/^[-•*]\s+(.*)$/);
    const numMatch = line.match(/^\d+[.)]\s+(.*)$/);
    if (bulletMatch) {
      if (listItems.length > 0 && ordered) flushList(idx);
      ordered = false;
      listItems.push(bulletMatch[1]);
      return;
    }
    if (numMatch) {
      if (listItems.length > 0 && !ordered) flushList(idx);
      ordered = true;
      listItems.push(numMatch[1]);
      return;
    }

    flushList(idx);

    const headingMatch = line.match(/^#{1,3}\s+(.*)$/);
    if (headingMatch) {
      blocks.push(
        <p key={`h-${idx}`} className="mt-2 mb-0.5 text-xs font-semibold text-[#E5CA70]">
          {headingMatch[1]}
        </p>
      );
      return;
    }

    blocks.push(
      <p key={`p-${idx}`} className="text-xs sm:text-[13px] leading-relaxed text-white/95">
        {renderInlineBold(line)}
      </p>
    );
  });

  flushList(lines.length);
  return <div className="space-y-1.5">{blocks}</div>;
}

function renderInlineBold(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function createWelcomeMessage(page: DestinaPageContext): DestinaAiChatMessage {
  return {
    id: `welcome-${page}`,
    role: 'assistant',
    createdAt: Date.now(),
    text:
      page === 'bible'
        ? 'Bonjour, je suis Destina IA, ton assistant personnel. Je peux t’expliquer un verset, le contexte d’un passage biblique ou te guider dans la Bible de Destina.'
        : page === 'admin'
        ? 'Bonjour, je suis Destina IA. Je peux rappeler les règles de modération ou t’aider à rédiger une annonce sobre. Par sécurité, je n’ai aucun accès aux comptes ni à la base de données.'
        : 'Bonjour, je suis Destina IA, ton assistant personnel. Pose-moi une question sur Destina, demande de l’aide pour rédiger un message, ou interroge-moi sur un passage biblique.',
  };
}

export const DestinaAIAssistant: React.FC<DestinaAIAssistantProps> = ({
  pageContext,
  userKey,
  hideFloatingButton = false,
  openSignal = 0,
}) => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<DestinaAiChatMessage[]>(() => [
    createWelcomeMessage(pageContext),
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastFailed, setLastFailed] = useState<{ text: string; mode: DestinaAiMode } | null>(null);
  const [quota, setQuota] = useState(() => getLocalQuotaSnapshot());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const quickPrompts = useMemo(() => getQuickPromptsForPage(pageContext), [pageContext]);

  useEffect(() => {
    setMessages((prev) =>
      prev.length === 1 && prev[0].id.startsWith('welcome-')
        ? [createWelcomeMessage(pageContext)]
        : prev
    );
  }, [pageContext]);

  useEffect(() => {
    if (openSignal > 0) {
      setOpen(true);
    }
  }, [openSignal]);

  useEffect(() => {
    if (open) {
      setQuota(getLocalQuotaSnapshot());
      window.setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    }
  }, [open, messages.length, loading]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const handleReset = () => {
    setMessages([createWelcomeMessage(pageContext)]);
    setLastFailed(null);
    setInput('');
  };

  const handleSend = async (rawText?: string, mode: DestinaAiMode = 'chat') => {
    const text = (rawText ?? input).trim();
    if (!text || loading) return;

    const userMsg: DestinaAiChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
      mode,
      createdAt: Date.now(),
    };

    const historyPayload = messages
      .filter((m) => !m.error && !m.id.startsWith('welcome-'))
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    if (!rawText) setInput('');
    setLastFailed(null);
    setLoading(true);

    const effectiveMode: DestinaAiMode =
      mode === 'chat' && pageContext === 'bible' && /verset|jean|romains|psaume|matthieu|genese|explique|chapitre|parabole|foi|pardon/i.test(text)
        ? 'bible'
        : mode;

    const res = await askDestinaAi({
      mode: effectiveMode,
      page: pageContext,
      message: text,
      history: historyPayload,
      userKey,
    });

    setLoading(false);
    setQuota(getLocalQuotaSnapshot());

    if (!res.ok) {
      setLastFailed({ text, mode: effectiveMode });
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: res.error,
          createdAt: Date.now(),
          error: true,
        },
      ]);
      return;
    }

    setMessages((prev) => [
      ...prev,
      {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: res.reply,
        suggestion: res.suggestion,
        alternatives: res.alternatives,
        mode: effectiveMode,
        createdAt: Date.now(),
      },
    ]);
  };

  const handleCopy = (id: string, text: string) => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopiedId(id);
        window.setTimeout(() => setCopiedId(null), 1800);
      })
      .catch(() => {});
  };

  return (
    <>
      {/* Discrete floating trigger button */}
      {!open && !hideFloatingButton && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Ouvrir Destina IA — Ton assistant personnel"
          className="fixed bottom-[82px] right-3.5 z-[60] inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[#D4AF37]/45 bg-[#0D1D3B]/95 text-[#E5CA70] shadow-lg backdrop-blur-md transition hover:scale-[1.03] hover:border-[#D4AF37] hover:bg-[#142B50] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] lg:bottom-6 lg:right-6 lg:h-auto lg:w-auto lg:gap-2 lg:px-3.5 lg:py-2.5"
        >
          <Sparkles className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="hidden lg:inline text-xs font-semibold text-white">Destina IA</span>
        </button>
      )}

      {/* Assistant drawer / modal */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Destina IA — Ton assistant personnel"
          className="fixed inset-0 z-[110] flex items-end justify-center bg-[#060D20]/65 backdrop-blur-[2px] sm:items-end sm:justify-end sm:p-5"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <section className="flex h-[84dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-[#D4AF37]/30 bg-[#0D1D3B] shadow-2xl sm:h-[min(640px,82dvh)] sm:max-w-[410px] sm:rounded-2xl">
            {/* Header */}
            <header className="flex items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0A1633] px-4 py-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/16 text-[#E5CA70]">
                  <Sparkles className="h-4.5 w-4.5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-xl font-semibold leading-tight text-white truncate">
                    Destina IA
                  </h2>
                  <p className="text-[11px] text-[#A9C5DC]/80 truncate">
                    Ton assistant personnel · {PAGE_LABELS_FR[pageContext]}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleReset}
                  title="Nouvelle conversation"
                  aria-label="Démarrer une nouvelle conversation"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#A9C5DC] transition hover:bg-white/[0.06] hover:text-white"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Fermer Destina IA"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#A9C5DC] transition hover:bg-white/[0.06] hover:text-white"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>
            </header>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 ${
                        isUser
                          ? 'bg-[#D4AF37] text-[#0A1633]'
                          : msg.error
                          ? 'border border-amber-400/35 bg-amber-500/10 text-amber-100'
                          : 'border border-white/[0.08] bg-[#142B50]/85 text-white'
                      }`}
                    >
                      {isUser ? (
                        <p className="text-xs sm:text-[13px] font-medium leading-relaxed whitespace-pre-wrap">
                          {msg.text}
                        </p>
                      ) : (
                        renderFormattedText(msg.text)
                      )}
                    </div>

                    {!isUser && !msg.error && !msg.id.startsWith('welcome-') && (
                      <button
                        type="button"
                        onClick={() => handleCopy(msg.id, msg.text)}
                        className="mt-1 inline-flex items-center gap-1 px-1 text-[10px] text-[#A9C5DC]/70 hover:text-[#E5CA70]"
                      >
                        <Copy className="h-3 w-3" />
                        <span>{copiedId === msg.id ? 'Copié' : 'Copier'}</span>
                      </button>
                    )}
                  </div>
                );
              })}

              {loading && (
                <div className="flex items-center gap-2 rounded-2xl border border-white/[0.08] bg-[#142B50]/70 px-3.5 py-2.5 w-fit text-xs text-[#A9C5DC]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D4AF37]" />
                  <span>Destina IA prépare une réponse…</span>
                </div>
              )}

              {lastFailed && !loading && (
                <button
                  type="button"
                  onClick={() => void handleSend(lastFailed.text, lastFailed.mode)}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/12 px-3 text-xs font-medium text-[#F2CE5B] hover:bg-[#D4AF37]/20"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Réessayer</span>
                </button>
              )}

              {/* Contextual quick starter prompts (only on fresh conversation) */}
              {messages.length === 1 && !loading && (
                <div className="pt-2 space-y-1.5">
                  <p className="text-[11px] font-medium text-[#A9C5DC]/75">Suggestions utiles</p>
                  <div className="flex flex-wrap gap-1.5">
                    {quickPrompts.map((qp) => (
                      <button
                        key={qp.label}
                        type="button"
                        onClick={() => void handleSend(qp.prompt, qp.mode)}
                        className="rounded-xl border border-[#A9C5DC]/20 bg-[#102244] px-3 py-1.5 text-left text-xs text-[#E2EDF7] transition hover:border-[#D4AF37]/50 hover:text-[#F2CE5B]"
                      >
                        {qp.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* Footer composer */}
            <footer className="border-t border-white/[0.08] bg-[#0A1633] px-3.5 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] space-y-1.5">
              <div className="flex items-end gap-2">
                <textarea
                  ref={inputRef}
                  rows={1}
                  maxLength={1500}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void handleSend();
                    }
                  }}
                  placeholder={
                    quota.remaining === 0
                      ? 'Limite quotidienne atteinte — réessayez demain'
                      : 'Posez une question ou demandez de l’aide…'
                  }
                  disabled={loading || quota.remaining === 0}
                  className="flex-1 min-h-[42px] max-h-28 resize-none rounded-xl border border-[#A9C5DC]/22 bg-[#102244] px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-[#A9C5DC]/55 focus:border-[#D4AF37] focus:outline-none disabled:opacity-60"
                />
                <button
                  type="button"
                  disabled={loading || !input.trim() || quota.remaining === 0}
                  onClick={() => void handleSend()}
                  aria-label="Envoyer à Destina IA"
                  className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-[#D4AF37] text-[#0A1633] transition hover:bg-[#E5CA70] disabled:opacity-45"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 text-[10px] text-[#A9C5DC]/65 px-0.5">
                <span className="truncate">
                  Assistance IA · Seul le message envoyé est transmis.
                </span>
                <span className="shrink-0 tabular-nums">
                  {quota.remaining}/{quota.limit}
                </span>
              </div>
            </footer>
          </section>
        </div>
      )}
    </>
  );
};
