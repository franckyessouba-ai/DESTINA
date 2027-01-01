import React, { useEffect, useRef, useState } from 'react';
import {
  Ban,
  Check,
  CheckCircle2,
  ChevronDown,
  Flag,
  MessageSquare,
  Pencil,
  Plus,
  Reply,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { useUI } from '../context/LanguageContext';
import {
  formatRelativeDate,
  getAnonymousTag,
  PRAYER_CATEGORIES,
  type PrayerCategory,
  type PrayerComment,
  type PrayerRequest,
  type PrayerStatus,
} from '../types/destina';
import { AIWritingBar } from './AIWritingBar';

interface PrayerWallScreenProps {
  currentUid: string;
  isAdmin?: boolean;
  requests: PrayerRequest[];
  prayedIds: Set<string>;
  myPrayerIds?: Set<string>;
  commentsByRequest: Record<string, PrayerComment[]>;
  onCreateRequest: (payload: {
    title: string;
    content: string;
    category: PrayerCategory;
    isAnonymous: boolean;
  }) => Promise<void>;
  onUpdateRequest?: (
    req: PrayerRequest,
    payload: {
      title: string;
      content: string;
      category: PrayerCategory;
      isAnonymous: boolean;
    }
  ) => Promise<void>;
  onDeleteRequest?: (req: PrayerRequest) => Promise<void>;
  onPray: (req: PrayerRequest) => Promise<void>;
  onUpdateStatus: (req: PrayerRequest, status: PrayerStatus) => Promise<void>;
  onLoadComments: (requestId: string) => Promise<void>;
  onAddComment: (
    req: PrayerRequest,
    content: string,
    replyTo?: { parentCommentId: string; replyToAuthor: string; replyToSnippet: string }
  ) => Promise<void>;
  onDeleteComment?: (req: PrayerRequest, comment: PrayerComment) => Promise<void>;
  onReportRequest: (req: PrayerRequest) => void;
  onBlockRequest?: (req: PrayerRequest) => Promise<void>;
}

export const PrayerWallScreen: React.FC<PrayerWallScreenProps> = ({
  currentUid,
  isAdmin = false,
  requests,
  prayedIds,
  myPrayerIds,
  commentsByRequest,
  onCreateRequest,
  onUpdateRequest,
  onDeleteRequest,
  onPray,
  onUpdateStatus,
  onLoadComments,
  onAddComment,
  onDeleteComment,
  onReportRequest,
  onBlockRequest,
}) => {
  const { ui, x } = useUI();
  const [confirmBlockReq, setConfirmBlockReq] = useState<PrayerRequest | null>(null);
  const [filter, setFilter] = useState<'Toutes' | PrayerCategory>('Toutes');
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [openStatusMenuId, setOpenStatusMenuId] = useState<string | null>(null);
  const filterMenuRef = useRef<HTMLDivElement>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingRequest, setEditingRequest] = useState<PrayerRequest | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<PrayerCategory>('Vie spirituelle');
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [rippleId, setRippleId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [replyTarget, setReplyTarget] = useState<{
    parentCommentId: string;
    replyToAuthor: string;
    replyToSnippet: string;
  } | null>(null);
  const commentInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!filterMenuOpen && !openStatusMenuId) return;
    const handleOutside = (e: MouseEvent) => {
      if (filterMenuOpen && filterMenuRef.current && !filterMenuRef.current.contains(e.target as Node)) {
        setFilterMenuOpen(false);
      }
      if (openStatusMenuId && !(e.target as Element)?.closest?.('[data-status-menu]')) {
        setOpenStatusMenuId(null);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFilterMenuOpen(false);
        setOpenStatusMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [filterMenuOpen, openStatusMenuId]);

  const getStatusLabel = (status: PrayerStatus): string =>
    status === 'exaucee'
      ? x.prayerStatusAnswered
      : status === 'en_cours'
      ? x.prayerStatusPraying
      : x.prayerStatusRequest;

  const filtered =
    filter === 'Toutes' ? requests : requests.filter((r) => r.category === filter);

  const openNewComposer = () => {
    setEditingRequest(null);
    setTitle('');
    setContent('');
    setCategory('Vie spirituelle');
    setIsAnonymous(true);
    setComposerOpen(true);
  };

  const openEditComposer = (req: PrayerRequest) => {
    setEditingRequest(req);
    setTitle(req.title || '');
    setContent(req.content);
    setCategory(req.category);
    setIsAnonymous(req.isAnonymous);
    setComposerOpen(true);
  };

  const closeComposer = () => {
    setComposerOpen(false);
    setEditingRequest(null);
  };

  const handleCreateOrUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (content.trim().length < 5 || submitting) return;
    setSubmitting(true);
    try {
      if (editingRequest && onUpdateRequest) {
        await onUpdateRequest(editingRequest, { title, content, category, isAnonymous });
      } else {
        await onCreateRequest({ title, content, category, isAnonymous });
      }
      setTitle('');
      setContent('');
      closeComposer();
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
      setReplyTarget(null);
      setCommentDraft('');
      return;
    }
    setExpandedId(id);
    setReplyTarget(null);
    setCommentDraft('');
    await onLoadComments(id);
  };

  const handleSendComment = async (req: PrayerRequest, e: React.FormEvent) => {
    e.preventDefault();
    if (!commentDraft.trim()) return;
    await onAddComment(req, commentDraft.trim(), replyTarget || undefined);
    setCommentDraft('');
    setReplyTarget(null);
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
          onClick={openNewComposer}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-[#D4AF37] px-4 py-2.5 text-sm font-semibold text-[#0A1633] shadow-md transition hover:bg-[#E5CA70] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>{ui.prayerNewBtn}</span>
        </button>
      </header>

      {/* Single compact Category dropdown button (closed by default) */}
      <div ref={filterMenuRef} className="relative inline-block">
        <button
          type="button"
          onClick={() => setFilterMenuOpen((v) => !v)}
          aria-expanded={filterMenuOpen}
          className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 text-xs font-medium transition ${
            filter !== 'Toutes' || filterMenuOpen
              ? 'border-[#D4AF37]/60 bg-[#D4AF37]/14 text-[#F2CE5B]'
              : 'border-[#A9C5DC]/20 bg-[#102244]/85 text-[#E8EEF5] hover:border-[#D4AF37]/45'
          }`}
        >
          <span>
            {x.categoryLabel} : {filter === 'Toutes' ? ui.prayerAllFilter : filter}
          </span>
          <ChevronDown
            className={`h-3.5 w-3.5 text-[#D4AF37] transition-transform duration-200 ${
              filterMenuOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {filterMenuOpen && (
          <div className="absolute left-0 mt-2 w-56 max-h-64 overflow-y-auto rounded-2xl border border-[#D4AF37]/30 bg-[#0D1D3B]/98 p-1.5 shadow-2xl backdrop-blur-md z-30 space-y-0.5">
            {(['Toutes', ...PRAYER_CATEGORIES] as const).map((cat) => {
              const active = filter === cat;
              return (
                <button
                  type="button"
                  key={cat}
                  onClick={() => {
                    setFilter(cat);
                    setFilterMenuOpen(false);
                  }}
                  className={`flex w-full min-h-[38px] items-center justify-between gap-2 rounded-xl px-3 text-left text-xs font-medium transition ${
                    active
                      ? 'bg-[#D4AF37]/20 text-[#F2CE5B]'
                      : 'text-[#A9C5DC] hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <span className="truncate">{cat === 'Toutes' ? ui.prayerAllFilter : cat}</span>
                  {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Prayer stream */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-[#A9C5DC]/14 bg-[#102244]/65 py-12 px-6 text-center text-sm text-[#A9C5DC]">
            {x.prayerNoRequests}
          </div>
        ) : (
          filtered.map((req) => {
            const isMine = req.authorId === currentUid || Boolean(myPrayerIds?.has(req.id));
            const hasPrayed = prayedIds.has(req.id);
            const comments = commentsByRequest[req.id] || [];
            const isExpanded = expandedId === req.id;

            return (
              <article
                key={req.id}
                className="rounded-2xl border border-[#A9C5DC]/14 bg-[#102244]/85 p-5 sm:p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#A9C5DC]">
                    <span className="font-semibold text-white">
                      {req.isAnonymous ? x.prayerAnonAuthor : req.displayName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#D4AF37]">{req.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className={req.status === 'exaucee' ? 'text-emerald-300 font-medium' : ''}>
                      {getStatusLabel(req.status)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatRelativeDate(req.createdAtMs)}</span>
                    {req.isDemo && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{x.receiveDemoLabel}</span>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    {isMine && onUpdateRequest && (
                      <button
                        type="button"
                        onClick={() => openEditComposer(req)}
                        aria-label="Modifier ce sujet de prière"
                        title="Modifier ce sujet de prière"
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#A9C5DC]/75 hover:bg-white/5 hover:text-[#E5CA70]"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    )}
                    {(isMine || isAdmin) && onDeleteRequest && (
                      confirmDeleteId === req.id ? (
                        <div className="flex items-center gap-1 mr-1">
                          <button
                            type="button"
                            onClick={async () => {
                              await onDeleteRequest(req);
                              setConfirmDeleteId(null);
                            }}
                            className="rounded-lg bg-rose-500 px-2 py-1 text-[11px] font-semibold text-white hover:bg-rose-400"
                          >
                            {x.confirm}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg border border-[#A9C5DC]/25 px-2 py-1 text-[11px] text-[#A9C5DC]"
                          >
                            {x.cancel}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(req.id)}
                          aria-label={isMine ? 'Supprimer ce sujet' : 'Supprimer (Admin)'}
                          title={isMine ? 'Supprimer ce sujet' : 'Supprimer (Admin)'}
                          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#A9C5DC]/75 hover:bg-rose-500/15 hover:text-rose-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )
                    )}
                    {!isMine && !req.isAnonymous && !req.authorId.startsWith('anon_') && onBlockRequest && (
                      <button
                        type="button"
                        onClick={() => setConfirmBlockReq(req)}
                        aria-label="Bloquer cet utilisateur"
                        title="Bloquer cet utilisateur"
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#A9C5DC]/70 hover:bg-rose-500/15 hover:text-rose-300"
                      >
                        <Ban className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onReportRequest(req)}
                      aria-label="Signaler cette demande"
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#A9C5DC]/70 hover:text-[#D4AF37]"
                    >
                      <Flag className="h-4 w-4" />
                    </button>
                  </div>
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
                  <div data-status-menu className="mt-4 relative inline-block">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenStatusMenuId((prev) => (prev === req.id ? null : req.id))
                      }
                      aria-expanded={openStatusMenuId === req.id}
                      className="inline-flex min-h-[36px] items-center gap-2 rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633]/75 px-3 text-[11px] font-medium text-[#E8EEF5] hover:border-[#D4AF37]/50"
                    >
                      <span>
                        {x.statusLabel} : {getStatusLabel(req.status)}
                      </span>
                      <ChevronDown
                        className={`h-3 w-3 text-[#D4AF37] transition-transform ${
                          openStatusMenuId === req.id ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {openStatusMenuId === req.id && (
                      <div className="absolute left-0 mt-1.5 w-44 rounded-xl border border-[#D4AF37]/30 bg-[#0D1D3B] p-1 shadow-xl z-20 space-y-0.5">
                        {(['demande', 'en_cours', 'exaucee'] as PrayerStatus[]).map((st) => {
                          const label =
                            st === 'exaucee'
                              ? x.prayerStatusAnswered
                              : st === 'en_cours'
                              ? x.prayerStatusPraying
                              : x.prayerStatusRequest;
                          return (
                            <button
                              type="button"
                              key={st}
                              onClick={() => {
                                setOpenStatusMenuId(null);
                                void onUpdateStatus(req, st);
                              }}
                              className={`flex w-full min-h-[34px] items-center justify-between rounded-lg px-2.5 text-[11px] font-medium transition ${
                                req.status === st
                                  ? 'bg-[#D4AF37]/20 text-[#F2CE5B]'
                                  : 'text-[#A9C5DC] hover:bg-white/[0.06] hover:text-white'
                              }`}
                            >
                              <span>{label}</span>
                              {req.status === st && <Check className="h-3 w-3" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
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

                    {req.prayerCount > 0 && (
                      <span className="text-xs text-[#A9C5DC] tabular-nums">
                        {req.prayerCount} {x.prayerPeoplePraying}
                      </span>
                    )}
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
                        {x.prayerEncouragementHint}
                      </p>
                    ) : (
                      (() => {
                        const commentIds = new Set(comments.map((item) => item.id));
                        const repliesByParent = new Map<string, PrayerComment[]>();
                        const topLevel: PrayerComment[] = [];

                        comments.forEach((item) => {
                          if (item.parentCommentId && commentIds.has(item.parentCommentId)) {
                            const arr = repliesByParent.get(item.parentCommentId) || [];
                            arr.push(item);
                            repliesByParent.set(item.parentCommentId, arr);
                          } else {
                            topLevel.push(item);
                          }
                        });

                        const renderComment = (c: PrayerComment, isReply = false, rootParentId?: string) => {
                          const isMyComment = c.authorId === currentUid;
                          const authorLabel = c.authorPseudo || getAnonymousTag(c.authorId);
                          const targetThreadId = rootParentId || c.id;
                          const nestedReplies = isReply ? [] : repliesByParent.get(c.id) || [];

                          return (
                            <div
                              key={c.id}
                              className={isReply ? 'ml-5 sm:ml-7 border-l border-[#A9C5DC]/20 pl-3 pt-1' : ''}
                            >
                              <div className="rounded-xl bg-[#0A1633]/65 px-3.5 py-2.5">
                                <div className="flex items-center justify-between gap-2 text-[11px] text-[#A9C5DC]">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-medium text-white">{authorLabel}</span>
                                    {isMyComment && (
                                      <span className="text-[11px] font-medium text-[#E5CA70]">
                                        ({x.meLabel})
                                      </span>
                                    )}
                                    <span aria-hidden="true">·</span>
                                    <span>{formatRelativeDate(c.createdAtMs)}</span>
                                  </div>
                                  {(isMyComment || isAdmin) && onDeleteComment && (
                                    <button
                                      type="button"
                                      onClick={() => void onDeleteComment(req, c)}
                                      aria-label={x.chatDelete}
                                      className="p-1 text-[#A9C5DC]/50 hover:text-rose-300"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </div>

                                {c.replyToAuthor && (
                                  <div className="mt-1 mb-1 rounded-lg bg-[#142B50]/65 px-2.5 py-1 text-[11px] text-[#A9C5DC]/85 border border-white/[0.06]">
                                    <span className="font-semibold text-[#E5CA70]">
                                      ↳ {x.wallReplyingTo} {c.replyToAuthor}
                                    </span>
                                    {c.replyToSnippet && (
                                      <span className="block truncate text-[#A9C5DC]/70">
                                        « {c.replyToSnippet} »
                                      </span>
                                    )}
                                  </div>
                                )}

                                <p className="mt-1 text-xs text-white/90 leading-relaxed whitespace-pre-wrap break-words">
                                  {c.content}
                                </p>

                                <div className="mt-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setReplyTarget({
                                        parentCommentId: targetThreadId,
                                        replyToAuthor: authorLabel,
                                        replyToSnippet:
                                          c.content.length > 70 ? `${c.content.slice(0, 67)}…` : c.content,
                                      });
                                      window.setTimeout(() => commentInputRef.current?.focus(), 40);
                                    }}
                                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#A9C5DC]/85 hover:text-[#E5CA70] transition"
                                  >
                                    <Reply className="h-3 w-3" />
                                    <span>{x.wallReply}</span>
                                  </button>
                                </div>
                              </div>

                              {nestedReplies.length > 0 && (
                                <div className="mt-2 space-y-2">
                                  {nestedReplies.map((r) => renderComment(r, true, c.id))}
                                </div>
                              )}
                            </div>
                          );
                        };

                        return topLevel.map((c) => renderComment(c, false));
                      })()
                    )}
                    <form
                      onSubmit={(e) => void handleSendComment(req, e)}
                      className="space-y-2 pt-1"
                    >
                      {replyTarget && (
                        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#D4AF37]/30 bg-[#0A1633]/90 px-3 py-1.5 text-xs">
                          <div className="min-w-0">
                            <span className="font-semibold text-[#E5CA70]">
                              {x.wallReplyingTo} {replyTarget.replyToAuthor}
                            </span>
                            <p className="truncate text-[11px] text-[#A9C5DC]/80">
                              « {replyTarget.replyToSnippet} »
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setReplyTarget(null)}
                            aria-label={x.cancel}
                            className="p-1 text-[#A9C5DC] hover:text-white shrink-0"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <input
                          ref={commentInputRef}
                          type="text"
                          value={commentDraft}
                          onChange={(e) => setCommentDraft(e.target.value)}
                          maxLength={500}
                          placeholder={
                            replyTarget
                              ? `${x.wallReply} ${replyTarget.replyToAuthor}…`
                              : x.prayerEncouragementPlaceholder
                          }
                          className="flex-1 min-h-[42px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3.5 text-xs text-white placeholder-[#A9C5DC]/45 focus:border-[#D4AF37] focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={!commentDraft.trim()}
                          aria-label={x.wallSend}
                          className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-[#D4AF37] text-[#0A1633] disabled:opacity-40"
                        >
                          <Send className="h-4 w-4" />
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>

      {/* Modal: submit or edit prayer request */}
      {composerOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) closeComposer();
          }}
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-[#060D20]/82 p-0 sm:p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleCreateOrUpdate}
            className="w-full max-w-lg max-h-[88dvh] flex flex-col rounded-t-3xl sm:rounded-3xl border border-[#A9C5DC]/25 bg-[#142B50] overflow-hidden shadow-2xl"
          >
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
              <span className="h-1 w-10 rounded-full bg-[#A9C5DC]/25" />
            </div>
            <div className="shrink-0 flex items-center justify-between gap-4 border-b border-[#A9C5DC]/12 px-5 py-3.5 sm:py-4">
              <h2 className="font-display text-xl sm:text-2xl text-white">
                {editingRequest ? x.prayerModalEdit : x.prayerModalNew}
              </h2>
              <button
                type="button"
                onClick={closeComposer}
                aria-label={x.close}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[#A9C5DC] hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#A9C5DC] mb-1">{x.prayerTitleOptional}</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={x.prayerTitleOptional}
                    className="w-full min-h-[42px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#A9C5DC] mb-1">{x.categoryLabel}</label>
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
                  <label className="block text-xs text-[#A9C5DC]">{x.prayerDescLabel}</label>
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
                  placeholder={x.prayerDescPlaceholder}
                  className="w-full rounded-2xl border border-[#A9C5DC]/25 bg-[#0A1633] p-3.5 text-sm text-white placeholder-[#A9C5DC]/45 leading-relaxed focus:border-[#D4AF37] focus:outline-none resize-none"
                />
                <AIWritingBar
                  surface="prayer"
                  value={content}
                  onApplyText={(nextText) => setContent(nextText.slice(0, 1000))}
                  userKey={currentUid}
                  maxLength={1000}
                  className="mt-2"
                />
              </div>

              {/* Publish button directly under the prayer box */}
              <button
                type="submit"
                disabled={submitting || content.trim().length < 5}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-5 text-sm font-bold text-[#0A1633] shadow-lg transition hover:bg-[#E5CA70] disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                <span>
                  {submitting
                    ? '…'
                    : editingRequest
                    ? ui.save
                    : ui.prayerSubmitBtn}
                </span>
              </button>

              <label className="flex items-center gap-2.5 rounded-xl border border-[#A9C5DC]/14 bg-[#0A1633]/55 px-3.5 py-2.5 text-xs text-[#A9C5DC] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#D4AF37]"
                />
                <span>{x.prayerAnonCheckbox}</span>
              </label>
            </div>
          </form>
        </div>
      )}

      {confirmBlockReq && onBlockRequest && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#060D20]/82 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl border border-rose-400/30 bg-[#142B50] p-6">
            <h2 className="font-display text-2xl text-white">Bloquer cet utilisateur ?</h2>
            <p className="mt-2 text-xs text-[#A9C5DC] leading-relaxed">
              Ses contenus ne vous seront plus proposés et aucune rencontre ne pourra avoir lieu
              entre vos deux comptes. Il ne recevra aucune notification.
            </p>
            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmBlockReq(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-[#A9C5DC]/25 text-xs font-medium text-[#A9C5DC] hover:text-white"
              >
                {x.cancel}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = confirmBlockReq;
                  setConfirmBlockReq(null);
                  await onBlockRequest(target);
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-rose-500 text-xs font-semibold text-white hover:bg-rose-400"
              >
                Bloquer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
