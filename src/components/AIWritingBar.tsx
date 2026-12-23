import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Loader2,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import type { DestinaAiMode, DestinaPageContext } from '../data/destinaKnowledge';
import { askDestinaAi } from '../services/destinaAiService';

export type WritingSurface = 'bottle' | 'community' | 'prayer' | 'chat';

interface AIWritingBarProps {
  surface: WritingSurface;
  value: string;
  onApplyText: (nextText: string) => void;
  userKey?: string;
  maxLength?: number;
  compact?: boolean;
  className?: string;
}

const SURFACE_META: Record<
  WritingSurface,
  { page: DestinaPageContext; draftMode: DestinaAiMode; draftPlaceholder: string; draftLabel: string }
> = {
  bottle: {
    page: 'bottle',
    draftMode: 'draft_bottle',
    draftPlaceholder: 'Ex. Aide-moi à écrire une bouteille sincère pour discuter foi et projets de vie…',
    draftLabel: 'Que souhaitez-vous exprimer dans votre bouteille ?',
  },
  community: {
    page: 'community',
    draftMode: 'draft_community',
    draftPlaceholder: 'Ex. Un court encouragement sur la patience dans les épreuves…',
    draftLabel: 'Quelle idée ou quel témoignage souhaitez-vous partager ?',
  },
  prayer: {
    page: 'prayers',
    draftMode: 'draft_prayer',
    draftPlaceholder: 'Ex. Une demande de prière pour la paix dans ma famille…',
    draftLabel: 'Que souhaitez-vous confier en prière ou remercier ?',
  },
  chat: {
    page: 'chat',
    draftMode: 'draft_chat',
    draftPlaceholder: 'Ex. Une façon respectueuse de demander comment se passe sa semaine…',
    draftLabel: 'Quelle idée voulez-vous formuler dans ce message ?',
  },
};

const MORE_ACTIONS: Array<{ mode: DestinaAiMode; label: string }> = [
  { mode: 'warm', label: 'Plus chaleureux' },
  { mode: 'respectful', label: 'Plus respectueux' },
  { mode: 'shorten', label: 'Raccourcir' },
  { mode: 'expand', label: 'Développer' },
  { mode: 'clarify', label: 'Clarifier' },
  { mode: 'alternatives', label: '3 formulations' },
];

interface ProposalState {
  reply: string;
  suggestion?: string;
  alternatives?: string[];
  original: string;
  mode: DestinaAiMode;
}

export const AIWritingBar: React.FC<AIWritingBarProps> = ({
  surface,
  value,
  onApplyText,
  userKey,
  maxLength = 1200,
  compact = false,
  className = '',
}) => {
  const meta = SURFACE_META[surface];
  const [menuOpen, setMenuOpen] = useState(false);
  const [ideaOpen, setIdeaOpen] = useState(false);
  const [ideaInput, setIdeaInput] = useState('');
  const [loading, setLoading] = useState<DestinaAiMode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [proposal, setProposal] = useState<ProposalState | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  const runAction = async (mode: DestinaAiMode, extraInstruction?: string) => {
    const trimmedDraft = value.trim();
    const isDraftMode = mode === meta.draftMode;

    if (!isDraftMode && trimmedDraft.length < 3) {
      setError('Écrivez d’abord quelques mots pour que Destina IA puisse les corriger ou les reformuler.');
      return;
    }
    if (isDraftMode && !extraInstruction?.trim() && trimmedDraft.length < 3) {
      setIdeaOpen(true);
      setError(null);
      return;
    }

    setMenuOpen(false);
    setError(null);
    setLoading(mode);

    const res = await askDestinaAi({
      mode,
      page: meta.page,
      draft: isDraftMode ? trimmedDraft : trimmedDraft,
      message: isDraftMode ? extraInstruction?.trim() || 'Aide-moi à rédiger ce texte.' : '',
      userKey,
    });

    setLoading(null);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    setIdeaOpen(false);
    setProposal({
      reply: res.reply,
      suggestion: res.suggestion,
      alternatives: res.alternatives,
      original: value,
      mode,
    });
  };

  const applySuggestion = (rawText: string) => {
    const clean = rawText.trim().slice(0, maxLength);
    if (!clean) return;
    onApplyText(clean);
    setProposal(null);
    setError(null);
  };

  const copyText = (text: string, key: string) => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopiedKey(key);
        window.setTimeout(() => setCopiedKey(null), 1800);
      })
      .catch(() => {});
  };

  const isBusy = loading !== null;

  return (
    <div className={`space-y-2 ${className}`}>
      {/* Compact bar */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={isBusy}
          onClick={() => void runAction('correct')}
          className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-[#A9C5DC]/20 bg-[#0A1633]/75 px-2.5 text-[11px] font-medium text-[#E2EDF7] transition hover:border-[#D4AF37]/55 hover:text-[#F2CE5B] disabled:opacity-50"
        >
          {loading === 'correct' ? (
            <Loader2 className="h-3 w-3 animate-spin text-[#D4AF37]" />
          ) : (
            <Sparkles className="h-3 w-3 text-[#D4AF37]" />
          )}
          <span>Corriger</span>
        </button>

        <button
          type="button"
          disabled={isBusy}
          onClick={() => void runAction('reformulate')}
          className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-[#A9C5DC]/20 bg-[#0A1633]/75 px-2.5 text-[11px] font-medium text-[#E2EDF7] transition hover:border-[#D4AF37]/55 hover:text-[#F2CE5B] disabled:opacity-50"
        >
          {loading === 'reformulate' && <Loader2 className="h-3 w-3 animate-spin text-[#D4AF37]" />}
          <span>Reformuler</span>
        </button>

        <button
          type="button"
          disabled={isBusy}
          onClick={() => {
            setError(null);
            setIdeaOpen((v) => !v);
            setMenuOpen(false);
          }}
          className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition disabled:opacity-50 ${
            ideaOpen
              ? 'border-[#D4AF37]/60 bg-[#D4AF37]/15 text-[#F2CE5B]'
              : 'border-[#A9C5DC]/20 bg-[#0A1633]/75 text-[#E2EDF7] hover:border-[#D4AF37]/55 hover:text-[#F2CE5B]'
          }`}
        >
          <span>M’aider à écrire</span>
        </button>

        {!compact && (
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                setMenuOpen((v) => !v);
                setIdeaOpen(false);
              }}
              aria-expanded={menuOpen}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[#A9C5DC]/20 bg-[#0A1633]/75 px-2.5 text-[11px] font-medium text-[#A9C5DC] transition hover:border-[#D4AF37]/45 hover:text-white disabled:opacity-50"
            >
              <span>Plus</span>
              <ChevronDown
                className={`h-3 w-3 transition-transform ${menuOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {menuOpen && (
              <div className="absolute left-0 z-30 mt-1.5 w-44 rounded-xl border border-[#D4AF37]/30 bg-[#0D1D3B] p-1 shadow-xl space-y-0.5">
                {MORE_ACTIONS.map((action) => (
                  <button
                    key={action.mode}
                    type="button"
                    onClick={() => void runAction(action.mode)}
                    className="flex w-full min-h-[36px] items-center rounded-lg px-2.5 text-left text-xs text-[#E2EDF7] transition hover:bg-[#D4AF37]/15 hover:text-[#F2CE5B]"
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Idea prompt input when "M'aider à écrire" is opened */}
      {ideaOpen && (
        <div className="rounded-xl border border-[#D4AF37]/25 bg-[#08132B]/90 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#E5CA70]">{meta.draftLabel}</p>
            <button
              type="button"
              onClick={() => setIdeaOpen(false)}
              aria-label="Fermer l’aide à la rédaction"
              className="p-1 text-[#A9C5DC]/70 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={ideaInput}
              maxLength={400}
              onChange={(e) => setIdeaInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void runAction(meta.draftMode, ideaInput);
                }
              }}
              placeholder={meta.draftPlaceholder}
              className="flex-1 min-h-[38px] rounded-lg border border-[#A9C5DC]/20 bg-[#0D1D3B] px-3 text-xs text-white placeholder-[#A9C5DC]/50 focus:border-[#D4AF37] focus:outline-none"
            />
            <button
              type="button"
              disabled={isBusy || (!ideaInput.trim() && value.trim().length < 3)}
              onClick={() => void runAction(meta.draftMode, ideaInput)}
              className="shrink-0 min-h-[38px] inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 text-xs font-semibold text-[#0A1633] transition hover:bg-[#E5CA70] disabled:opacity-50"
            >
              {loading === meta.draftMode ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>Proposer</span>
            </button>
          </div>
          <p className="text-[10px] text-[#A9C5DC]/65">
            Seul le texte saisi ici est transmis à Destina IA. Rien n’est publié ni remplacé sans votre accord.
          </p>
        </div>
      )}

      {/* Honest error message */}
      {error && (
        <div className="flex items-start justify-between gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Fermer le message"
            className="shrink-0 p-0.5 text-amber-200/80 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Explicit validation preview — NEVER auto-replaces user text */}
      {proposal && (
        <div className="rounded-xl border border-[#D4AF37]/35 bg-[#0A1633]/95 p-3.5 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-0.5">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5CA70]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Proposition de Destina IA</span>
              </p>
              <p className="text-[11px] text-[#A9C5DC]">{proposal.reply}</p>
            </div>
            <button
              type="button"
              onClick={() => setProposal(null)}
              aria-label="Garder le texte original"
              className="p-1 text-[#A9C5DC]/70 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {proposal.alternatives && proposal.alternatives.length > 0 ? (
            <div className="space-y-2">
              {proposal.alternatives.map((alt, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-white/[0.08] bg-[#102244]/75 p-2.5 space-y-2"
                >
                  <p className="text-xs leading-relaxed text-white whitespace-pre-wrap">{alt}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => applySuggestion(alt)}
                      className="inline-flex min-h-[30px] items-center gap-1 rounded-lg bg-[#D4AF37] px-2.5 text-[11px] font-semibold text-[#0A1633] hover:bg-[#E5CA70]"
                    >
                      <Check className="h-3 w-3" />
                      <span>Utiliser</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => copyText(alt, `alt-${idx}`)}
                      className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-[#A9C5DC]/20 px-2.5 text-[11px] text-[#A9C5DC] hover:text-white"
                    >
                      <Copy className="h-3 w-3" />
                      <span>{copiedKey === `alt-${idx}` ? 'Copié' : 'Copier'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            proposal.suggestion && (
              <div className="rounded-lg border border-white/[0.08] bg-[#102244]/75 p-2.5 space-y-2">
                <p className="text-xs leading-relaxed text-white whitespace-pre-wrap">
                  {proposal.suggestion}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => applySuggestion(proposal.suggestion!)}
                    className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 text-xs font-semibold text-[#0A1633] hover:bg-[#E5CA70]"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Remplacer mon texte</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setProposal(null)}
                    className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-[#A9C5DC]/20 px-3 text-xs text-[#E2EDF7] hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Garder l’original</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => copyText(proposal.suggestion!, 'single')}
                    className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-[#A9C5DC]/20 px-2.5 text-xs text-[#A9C5DC] hover:text-white"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>{copiedKey === 'single' ? 'Copié' : 'Copier'}</span>
                  </button>
                </div>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
};
