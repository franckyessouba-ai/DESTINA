import React, { useState } from 'react';
import {
  Flag,
  Heart,
  MessageSquare,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {
  COMMUNITY_CATEGORIES,
  formatRelativeDate,
  type CommunityCategory,
  type CommunityComment,
  type CommunityPost,
} from '../types/destina';

interface CommunityWallScreenProps {
  currentUid: string;
  posts: CommunityPost[];
  commentsByPost: Record<string, CommunityComment[]>;
  reactedPostIds: Set<string>;
  onCreatePost: (category: CommunityCategory, content: string) => Promise<void>;
  onReactPost: (post: CommunityPost) => Promise<void>;
  onDeletePost: (post: CommunityPost) => Promise<void>;
  onLoadComments: (postId: string) => Promise<void>;
  onAddComment: (post: CommunityPost, content: string) => Promise<void>;
  onReportPost: (post: CommunityPost) => void;
}

export const CommunityWallScreen: React.FC<CommunityWallScreenProps> = ({
  currentUid,
  posts,
  commentsByPost,
  reactedPostIds,
  onCreatePost,
  onReactPost,
  onDeletePost,
  onLoadComments,
  onAddComment,
  onReportPost,
}) => {
  const [filter, setFilter] = useState<'Toutes' | CommunityCategory>('Toutes');
  const [composerOpen, setComposerOpen] = useState(false);
  const [newCategory, setNewCategory] = useState<CommunityCategory>('Témoignage');
  const [newContent, setNewContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');

  const filteredPosts =
    filter === 'Toutes' ? posts : posts.filter((p) => p.category === filter);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newContent.trim().length < 5) return;
    setSubmitting(true);
    try {
      await onCreatePost(newCategory, newContent.trim());
      setNewContent('');
      setComposerOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleComments = async (postId: string) => {
    if (expandedPostId === postId) {
      setExpandedPostId(null);
      return;
    }
    setExpandedPostId(postId);
    await onLoadComments(postId);
  };

  const handleSendComment = async (post: CommunityPost, e: React.FormEvent) => {
    e.preventDefault();
    if (!commentDraft.trim()) return;
    await onAddComment(post, commentDraft.trim());
    setCommentDraft('');
  };

  return (
    <div className="space-y-6 pb-8">
      <header className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
            Mur communautaire
          </h1>
          <p className="mt-1 text-sm text-[#A9C5DC]">
            Témoignages, réflexions et encouragements anonymes.
          </p>
        </div>
        <button
          onClick={() => setComposerOpen(true)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D4AF37] px-4 py-2.5 text-sm font-semibold text-[#0A1633] transition hover:bg-[#E5CA70] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Publier</span>
        </button>
      </header>

      {/* Filter bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(['Toutes', ...COMMUNITY_CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`min-h-[38px] rounded-xl px-3.5 text-xs font-medium transition whitespace-nowrap shrink-0 border ${
              filter === cat
                ? 'border-[#D4AF37] bg-[#D4AF37]/18 text-[#E5CA70]'
                : 'border-[#A9C5DC]/16 bg-[#142B50]/50 text-[#A9C5DC] hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Posts stream */}
      <div className="space-y-4">
        {filteredPosts.length === 0 ? (
          <div className="rounded-3xl border border-[#A9C5DC]/15 bg-[#142B50]/50 py-12 px-6 text-center text-sm text-[#A9C5DC]">
            Aucune publication dans cette catégorie pour le moment.
          </div>
        ) : (
          filteredPosts.map((post) => {
            const isMine = post.authorId === currentUid;
            const reacted = reactedPostIds.has(post.id);
            const comments = commentsByPost[post.id] || [];
            const isExpanded = expandedPostId === post.id;

            return (
              <article
                key={post.id}
                className="rounded-3xl border border-[#A9C5DC]/16 bg-[#142B50]/70 p-5 sm:p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#A9C5DC]">
                    <span className="font-semibold text-white">Anonymat</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#D4AF37]">{post.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatRelativeDate(post.createdAtMs)}</span>
                    {post.isDemo && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Exemple</span>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {isMine && (
                      <button
                        onClick={() => void onDeletePost(post)}
                        aria-label="Supprimer ma publication"
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#A9C5DC]/70 hover:text-rose-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      onClick={() => onReportPost(post)}
                      aria-label="Signaler cette publication"
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#A9C5DC]/70 hover:text-[#D4AF37]"
                    >
                      <Flag className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <p className="mt-3 text-sm sm:text-[15px] text-white/95 leading-relaxed whitespace-pre-wrap">
                  {post.content}
                </p>

                <div className="mt-4 flex items-center gap-4 border-t border-[#A9C5DC]/12 pt-3">
                  <button
                    onClick={() => void onReactPost(post)}
                    disabled={reacted}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition tabular-nums ${
                      reacted
                        ? 'text-[#D4AF37]'
                        : 'text-[#A9C5DC] hover:text-white'
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${reacted ? 'fill-[#D4AF37]' : ''}`} />
                    <span>{post.reactionCount}</span>
                  </button>

                  <button
                    onClick={() => void toggleComments(post.id)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[#A9C5DC] transition hover:text-white tabular-nums"
                  >
                    <MessageSquare className="h-4 w-4" />
                    <span>{post.commentCount} commentaires</span>
                  </button>
                </div>

                {isExpanded && (
                  <div className="mt-3 space-y-3 border-t border-[#A9C5DC]/12 pt-4">
                    {comments.length === 0 ? (
                      <p className="text-xs text-[#A9C5DC]/70">
                        Aucun commentaire pour le moment. Soyez le premier à encourager.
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
                      onSubmit={(e) => void handleSendComment(post, e)}
                      className="flex items-center gap-2 pt-1"
                    >
                      <input
                        type="text"
                        value={commentDraft}
                        onChange={(e) => setCommentDraft(e.target.value)}
                        maxLength={500}
                        placeholder="Ajouter un commentaire anonyme…"
                        className="flex-1 min-h-[42px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3.5 text-xs text-white placeholder-[#A9C5DC]/45 focus:border-[#D4AF37] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={!commentDraft.trim()}
                        aria-label="Publier le commentaire"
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

      {/* Publish modal */}
      {composerOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#060D20]/80 p-0 sm:p-4 backdrop-blur-sm">
          <form
            onSubmit={handlePublish}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-[#A9C5DC]/20 bg-[#142B50] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-2xl text-white">Nouvelle publication anonyme</h2>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                aria-label="Fermer"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#A9C5DC] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4">
              <label className="block text-xs text-[#A9C5DC] mb-1.5">Catégorie</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as CommunityCategory)}
                className="w-full min-h-[44px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
              >
                {COMMUNITY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-4">
              <label className="block text-xs text-[#A9C5DC] mb-1.5">
                Votre partage (affiché sous « Anonymat »)
              </label>
              <textarea
                rows={5}
                required
                minLength={5}
                maxLength={1200}
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                placeholder="Partagez un témoignage, une pensée ou un encouragement…"
                className="w-full rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] p-3.5 text-sm text-white placeholder-[#A9C5DC]/45 focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div className="mt-5 pt-3 border-t border-[#A9C5DC]/15 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="flex-1 min-h-[48px] rounded-xl border border-[#A9C5DC]/25 text-xs text-[#A9C5DC]"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={submitting || newContent.trim().length < 5}
                className="flex-1 min-h-[48px] rounded-xl bg-[#D4AF37] text-sm font-semibold text-[#0A1633] transition hover:bg-[#E5CA70] disabled:opacity-50"
              >
                {submitting ? 'Publication…' : 'Publier'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
