import React, { useState } from 'react';
import {
  CheckCircle2,
  Flag,
  MessageSquare,
  Plus,
  Send,
  X,
} from 'lucide-react';
import { useUI } from '../context/LanguageContext';
import {
  formatRelativeDate,
  PRAYER_CATEGORIES,
  PRAYER_STATUS_LABELS,
  type PrayerCategory,
  type PrayerComment,
  type PrayerRequest,
  type PrayerStatus,
} from '../types/destina';

interface PrayerWallScreenProps {
  currentUid: string;
  requests: PrayerRequest[];
  prayedIds: Set<string>;
  commentsByRequest: Record<string, PrayerComment[]>;
  onCreateRequest: (payload: {
    title: string;
    content: string;
    category: PrayerCategory;
    isAnonymous: boolean;
  }) => Promise<void>;
  onPray: (req: PrayerRequest) => Promise<void>;
  onUpdateStatus: (req: PrayerRequest, status: PrayerStatus) => Promise<void>;
  onLoadComments: (requestId: string) => Promise<void>;
  onAddComment: (req: PrayerRequest, content: string) => Promise<void>;
  onReportRequest: (req: PrayerRequest) => void;
}

export const PrayerWallScreen: React.FC<PrayerWallScreenProps> = ({
  currentUid,
  requests,
  prayedIds,
  commentsByRequest,
  onCreateRequest,
  onPray,
  onUpdateStatus,
  onLoadComments,
  onAddComment,
  onReportRequest,
}) => {
  const { ui } = useUI();
  const [filter, setFilter] = useState<'Toutes' | PrayerCategory>('Toutes');
  const [composerOpen, setComposerOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<PrayerCategory>('Vie spirituelle');
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [rippleId, setRippleId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');

  const filtered =
    filter === 'Toutes' ? requests : requests.filter((r) => r.category === filter);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (content.trim().length < 5) return;
    setSubmitting(true);
    try {
      await onCreateRequest({ title, content, category, isAnonymous });
      setTitle('');
      setContent('');
      setComposerOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrayClick = async (req: PrayerRequest) => {
    if (prayedIds.has(req.id)) return;
    setRippleId(req.id);
    window.setTimeout(() => setRippleId(null), 700);
    await onPray(req);
  };

  const toggleComments = async (id: string) => {
    if (expandedId === id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(id);
    await onLoadComments(id);
  };

  const handleSendComment = async (req: PrayerRequest, e: React.FormEvent) => {
    e.preventDefault();
    if (!commentDraft.trim()) return;
    await onAddComment(req, commentDraft.trim());
    setCommentDraft('');
  };

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
            {ui.prayerTitle}
          </h1>
          <p className="mt-1 text-sm text-[#A9C5DC]">
            {ui.prayerSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setComposerOpen(true)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-[#D4AF37] px-4 py-2.5 text-sm font-semibold text-[#0A1633] shadow-md transition hover:bg-[#E5CA70] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>{ui.prayerNewBtn}</span>
        </button>
      </header>

      {/* Categories filter */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(['Toutes', ...PRAYER_CATEGORIES] as const).map((cat) => (
          <button
            type="button"
            key={cat}
            onClick={() => setFilter(cat)}
            className={`min-h-[38px] rounded-xl px-3.5 text-xs font-medium transition whitespace-nowrap shrink-0 border ${
              filter === cat
                ? 'border-[#D4AF37] bg-[#D4AF37]/18 text-[#E5CA70]'
                : 'border-[#A9C5DC]/14 bg-[#102244]/65 text-[#A9C5DC] hover:text-white'
            }`}
          >
            {cat === 'Toutes' ? ui.prayerAllFilter : cat}
          </button>
        ))}
      </div>

      {/* Prayer stream */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-[#A9C5DC]/14 bg-[#102244]/65 py-12 px-6 text-center text-sm text-[#A9C5DC]">
            Aucune demande de prière dans cette catégorie pour le moment.
          </div>
        ) : (
          filtered.map((req) => {
            const isMine = req.authorId === currentUid;
            const hasPrayed = prayedIds.has(req.id);
            const comments = commentsByRequest[req.id] || [];
            const isExpanded = expandedId === req.id;

            return (
              <article
                key={req.id}
                className="rounded-3xl border border-[#A9C5DC]/14 bg-[#102244]/85 p-5 sm:p-6 shadow-xl"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#A9C5DC]">
                    <span className="font-semibold text-white">
                      {req.isAnonymous ? 'Anonymat' : req.displayName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#D4AF37]">{req.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className={req.status === 'exaucee' ? 'text-emerald-300 font-medium' : ''}>
                      {PRAYER_STATUS_LABELS[req.status]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatRelativeDate(req.createdAtMs)}</span>
                    {req.isDemo && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Exemple</span>
                      </>
                    )}
                  </div>
                  <button
                    onClick={() => onReportRequest(req)}
                    aria-label="Signaler cette demande"
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#A9C5DC]/70 hover:text-[#D4AF37] shrink-0"
                  >
                    <Flag className="h-4 w-4" />
                  </button>
                </div>

                {req.title && (
                  <h2 className="mt-2.5 font-display text-2xl font-semibold text-white">
                    {req.title}
                  </h2>
                )}
                <p className="mt-2 text-sm text-white/90 leading-relaxed whitespace-pre-wrap">
                  {req.content}
                </p>

                {isMine && (
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-[#A9C5DC]">Statut :</span>
                    {(['demande', 'en_cours', 'exaucee'] as PrayerStatus[]).map((st) => (
                      <button
                        key={st}
                        onClick={() => void onUpdateStatus(req, st)}
                        className={`min-h-[34px] rounded-lg px-2.5 text-[11px] font-medium border transition ${
                          req.status === st
                            ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E5CA70]'
                            : 'border-[#A9C5DC]/20 text-[#A9C5DC] hover:text-white'
                        }`}
                      >
                        {st === 'exaucee' ? 'Prière exaucée' : PRAYER_STATUS_LABELS[st]}
                      </button>
                    ))}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#A9C5DC]/12 pt-3.5">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => void handlePrayClick(req)}
                      disabled={hasPrayed}
                      className={`relative inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 text-xs font-semibold transition ${
                        hasPrayed
                          ? 'border-[#D4AF37]/50 bg-[#D4AF37]/18 text-[#E5CA70]'
                          : 'border-[#D4AF37]/35 bg-[#0A1633]/65 text-white hover:border-[#D4AF37] hover:bg-[#D4AF37]/15'
                      }`}
                    >
                      {rippleId === req.id && (
                        <span className="pointer-events-none absolute inset-0 rounded-xl border border-[#D4AF37] animate-destina-ripple" />
                      )}
                      {hasPrayed ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-[#D4AF37]" />
                          <span>{ui.prayerPrayedBtn}</span>
                        </>
                      ) : (
                        <span>{ui.prayerPrayBtn} 🙏</span>
                      )}
                    </button>

                    <span className="text-xs text-[#A9C5DC] tabular-nums">
                      {req.prayerCount} {req.prayerCount > 1 ? 'personnes prient' : 'personne prie'}
                    </span>
                  </div>

                  <button
                    onClick={() => void toggleComments(req.id)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 text-xs text-[#A9C5DC] hover:text-white tabular-nums"
                  >
                    <MessageSquare className="h-4 w-4" />
                    <span>{req.commentCount}</span>
                  </button>
                </div>

                {isExpanded && (
                  <div className="mt-3 space-y-3 border-t border-[#A9C5DC]/12 pt-4">
                    {comments.length === 0 ? (
                      <p className="text-xs text-[#A9C5DC]/70">
                        Laissez un mot d’encouragement anonyme pour soutenir cette prière.
                      </p>
                    ) : (
                      comments.map((c) => (
                        <div key={c.id} className="rounded-xl bg-[#0A1633]/65 px-3.5 py-2.5">
                          <div className="flex items-center gap-2 text-[11px] text-[#A9C5DC]">
                            <span className="font-medium text-white">Anonymat</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatRelativeDate(c.createdAtMs)}</span>
                          </div>
                          <p className="mt-1 text-xs text-white/90 leading-relaxed">{c.content}</p>
                        </div>
                      ))
                    )}
                    <form
                      onSubmit={(e) => void handleSendComment(req, e)}
                      className="flex items-center gap-2 pt-1"
                    >
                      <input
                        type="text"
                        value={commentDraft}
                        onChange={(e) => setCommentDraft(e.target.value)}
                        maxLength={500}
                        placeholder="Écrire un mot d’encouragement…"
                        className="flex-1 min-h-[42px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3.5 text-xs text-white placeholder-[#A9C5DC]/45 focus:border-[#D4AF37] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={!commentDraft.trim()}
                        aria-label="Envoyer l'encouragement"
                        className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-[#D4AF37] text-[#0A1633] disabled:opacity-40"
                      >
                        <Send className="h-4 w-4" />
                      </button>
                    </form>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>

      {/* Modal: submit prayer request */}
      {composerOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setComposerOpen(false);
          }}
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-[#060D20]/82 p-0 sm:p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleCreate}
            className="w-full max-w-lg max-h-[88dvh] flex flex-col rounded-t-3xl sm:rounded-3xl border border-[#A9C5DC]/25 bg-[#142B50] overflow-hidden shadow-2xl"
          >
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
              <span className="h-1 w-10 rounded-full bg-[#A9C5DC]/25" />
            </div>
            <div className="shrink-0 flex items-center justify-between gap-4 border-b border-[#A9C5DC]/12 px-5 py-3.5 sm:py-4">
              <h2 className="font-display text-xl sm:text-2xl text-white">Déposer un sujet de prière</h2>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                aria-label="Fermer"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[#A9C5DC] hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#A9C5DC] mb-1">Titre (facultatif)</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex : Entretien important"
                    className="w-full min-h-[42px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#A9C5DC] mb-1">Catégorie</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as PrayerCategory)}
                    className="w-full min-h-[42px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                  >
                    {PRAYER_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs text-[#A9C5DC]">Description du sujet</label>
                  <span className="text-[11px] text-[#A9C5DC]/70 tabular-nums">
                    {content.length} / 1000
                  </span>
                </div>
                <textarea
                  rows={4}
                  required
                  minLength={5}
                  maxLength={1000}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Confiez ce que vous souhaitez porter dans la prière…"
                  className="w-full rounded-2xl border border-[#A9C5DC]/25 bg-[#0A1633] p-3.5 text-sm text-white placeholder-[#A9C5DC]/45 leading-relaxed focus:border-[#D4AF37] focus:outline-none resize-none"
                />
              </div>

              {/* Publish button directly under the prayer box */}
              <button
                type="submit"
                disabled={submitting || content.trim().length < 5}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-5 text-sm font-bold text-[#0A1633] shadow-lg transition hover:bg-[#E5CA70] disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                <span>{submitting ? 'Publication…' : ui.prayerSubmitBtn}</span>
              </button>

              <label className="flex items-center gap-2.5 rounded-xl border border-[#A9C5DC]/14 bg-[#0A1633]/55 px-3.5 py-2.5 text-xs text-[#A9C5DC] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#D4AF37]"
                />
                <span>Publier de manière anonyme (« Anonymat »)</span>
              </label>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
