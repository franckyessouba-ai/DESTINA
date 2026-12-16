import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Eye,
  Flag,
  Loader2,
  MessageCircle,
  Palette,
  Pencil,
  Send,
  SmilePlus,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import {
  COMMUNITY_CATEGORIES,
  COMMUNITY_REACTION_META,
  COMMUNITY_REACTION_TYPES,
  formatRelativeDate,
  getAnonymousTag,
  validateWallPseudo,
  type CommunityCategory,
  type CommunityComment,
  type CommunityPost,
  type CommunityReactionType,
} from '../types/destina';
import { WALLPAPER_COLLECTIONS, getWallpaperById } from '../data/wallpapers';

interface CommunityWallScreenProps {
  currentUid: string;
  userFirstName: string;
  userWallPseudo: string;
  posts: CommunityPost[];
  commentsByPost: Record<string, CommunityComment[]>;
  myReactions: Record<string, CommunityReactionType>;
  onSaveWallPseudo: (pseudo: string) => Promise<void>;
  onCreatePost: (
    category: CommunityCategory,
    content: string,
    wallpaperId: string,
    authorPseudo: string
  ) => Promise<void>;
  onUpdatePost: (
    post: CommunityPost,
    category: CommunityCategory,
    content: string,
    wallpaperId: string,
    authorPseudo: string
  ) => Promise<void>;
  onReactPost: (post: CommunityPost, type: CommunityReactionType) => Promise<void>;
  onDeletePost: (post: CommunityPost) => Promise<void>;
  onLoadComments: (postId: string) => Promise<void>;
  onAddComment: (post: CommunityPost, content: string, authorPseudo: string) => Promise<void>;
  onViewPost: (post: CommunityPost) => void;
  onReportPost: (post: CommunityPost) => void;
}

const VIEWED_POSTS_STORAGE_KEY = 'destina_viewed_posts';

function formatViewCount(count: number): string {
  const safe = Math.max(0, Math.floor(count || 0));
  if (safe >= 1000) {
    return `${(safe / 1000).toFixed(1).replace('.', ',')} k vues`;
  }
  return safe === 1 ? '1 vue' : `${safe} vues`;
}

function getTopReactionEmojis(
  counts: Partial<Record<CommunityReactionType, number>> | undefined
): string[] {
  if (!counts) return [];
  return COMMUNITY_REACTION_TYPES.filter((t) => (counts[t] || 0) > 0)
    .sort((a, b) => (counts[b] || 0) - (counts[a] || 0))
    .slice(0, 3)
    .map((t) => COMMUNITY_REACTION_META[t].emoji);
}

export const CommunityWallScreen: React.FC<CommunityWallScreenProps> = ({
  currentUid,
  userFirstName,
  userWallPseudo,
  posts,
  commentsByPost,
  myReactions,
  onSaveWallPseudo,
  onCreatePost,
  onUpdatePost,
  onReactPost,
  onDeletePost,
  onLoadComments,
  onAddComment,
  onViewPost,
  onReportPost,
}) => {
  const [filter, setFilter] = useState<'Toutes' | CommunityCategory>('Toutes');
  const feedRef = useRef<HTMLDivElement>(null);
  const viewedIdsRef = useRef<Set<string>>(
    new Set(
      (() => {
        try {
          const raw = sessionStorage.getItem(VIEWED_POSTS_STORAGE_KEY);
          return raw ? (JSON.parse(raw) as string[]) : [];
        } catch {
          return [];
        }
      })()
    )
  );

  // Anonymous wall pseudo editor state
  const [pseudoModalOpen, setPseudoModalOpen] = useState(false);
  const [pseudoDraft, setPseudoDraft] = useState(userWallPseudo);
  const [pseudoError, setPseudoError] = useState<string | null>(null);
  const [savingPseudo, setSavingPseudo] = useState(false);

  // Composer & Theme picker state
  const [composerOpen, setComposerOpen] = useState(false);
  const [themePickerOpen, setThemePickerOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<CommunityPost | null>(null);
  const [newCategory, setNewCategory] = useState<CommunityCategory>('Témoignage');
  const [newContent, setNewContent] = useState('');
  const [composerPseudo, setComposerPseudo] = useState(userWallPseudo);
  const [composerPseudoError, setComposerPseudoError] = useState<string | null>(null);
  const [selectedWallpaperId, setSelectedWallpaperId] = useState('solid-midnight');
  const [submitting, setSubmitting] = useState(false);

  // Reactions picker popover state
  const [openReactionPostId, setOpenReactionPostId] = useState<string | null>(null);

  // Comments bottom-sheet drawer state (Instagram / Facebook / Yolli style)
  const [activeCommentPostId, setActiveCommentPostId] = useState<string | null>(null);
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentDraft, setCommentDraft] = useState('');
  const [sendingComment, setSendingComment] = useState(false);

  const fallbackTag = getAnonymousTag(currentUid);
  const activeWallDisplayName = userWallPseudo.trim() || fallbackTag;

  const filteredPosts = useMemo(
    () => (filter === 'Toutes' ? posts : posts.filter((p) => p.category === filter)),
    [filter, posts]
  );

  // Record a view once per session when a post is actually visible in the viewport
  useEffect(() => {
    const container = feedRef.current;
    if (!container || typeof IntersectionObserver === 'undefined') return;

    const postById = new Map(filteredPosts.map((p) => [p.id, p]));
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const postId = (entry.target as HTMLElement).dataset.postId;
          if (!postId || viewedIdsRef.current.has(postId)) continue;
          const post = postById.get(postId);
          if (!post) continue;
          viewedIdsRef.current.add(postId);
          try {
            sessionStorage.setItem(
              VIEWED_POSTS_STORAGE_KEY,
              JSON.stringify(Array.from(viewedIdsRef.current).slice(-200))
            );
          } catch {
            // Ignore storage errors
          }
          onViewPost(post);
        }
      },
      { threshold: 0.5 }
    );

    const nodes = container.querySelectorAll<HTMLElement>('article[data-post-id]');
    nodes.forEach((node) => observer.observe(node));

    return () => observer.disconnect();
  }, [filteredPosts, onViewPost]);

  const activeCommentPost = useMemo(
    () => posts.find((p) => p.id === activeCommentPostId) || null,
    [posts, activeCommentPostId]
  );

  const activeWallpaper = getWallpaperById(selectedWallpaperId);
  const isLightWallpaper = activeWallpaper.textColorClass.includes('slate-900');

  const openNewComposer = (withThemeOpen = false) => {
    setEditingPost(null);
    setNewCategory('Témoignage');
    setNewContent('');
    setComposerPseudo(userWallPseudo);
    setComposerPseudoError(null);
    setSelectedWallpaperId('solid-midnight');
    setThemePickerOpen(withThemeOpen);
    setComposerOpen(true);
  };

  const openEditComposer = (post: CommunityPost) => {
    setEditingPost(post);
    setNewCategory(post.category);
    setNewContent(post.content);
    setComposerPseudo(post.authorPseudo || userWallPseudo);
    setComposerPseudoError(null);
    setSelectedWallpaperId(post.wallpaperId || 'solid-midnight');
    setThemePickerOpen(false);
    setComposerOpen(true);
  };

  const closeComposer = () => {
    setComposerOpen(false);
    setThemePickerOpen(false);
    setComposerPseudoError(null);
    setEditingPost(null);
  };

  const handleSavePseudoModal = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateWallPseudo(pseudoDraft, userFirstName);
    if (!check.valid) {
      setPseudoError(check.error);
      return;
    }
    setSavingPseudo(true);
    try {
      await onSaveWallPseudo(pseudoDraft.trim());
      setPseudoModalOpen(false);
      setPseudoError(null);
    } finally {
      setSavingPseudo(false);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newContent.trim().length < 5 || submitting) return;
    const trimmedPseudo = composerPseudo.trim();
    const pseudoCheck = validateWallPseudo(trimmedPseudo, userFirstName);
    if (!pseudoCheck.valid) {
      setComposerPseudoError(pseudoCheck.error);
      return;
    }
    setComposerPseudoError(null);
    const effectivePseudo = trimmedPseudo || fallbackTag;
    setSubmitting(true);
    try {
      if (trimmedPseudo && trimmedPseudo !== userWallPseudo) {
        await onSaveWallPseudo(trimmedPseudo);
      }
      if (editingPost) {
        await onUpdatePost(
          editingPost,
          newCategory,
          newContent.trim(),
          selectedWallpaperId,
          effectivePseudo
        );
      } else {
        await onCreatePost(
          newCategory,
          newContent.trim(),
          selectedWallpaperId,
          effectivePseudo
        );
      }
      setNewContent('');
      setSelectedWallpaperId('solid-midnight');
      closeComposer();
    } finally {
      setSubmitting(false);
    }
  };

  const openCommentsSheet = async (postId: string) => {
    setOpenReactionPostId(null);
    setActiveCommentPostId(postId);
    setCommentDraft('');
    setLoadingComments(true);
    try {
      await onLoadComments(postId);
    } finally {
      setLoadingComments(false);
    }
  };

  const handleSendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCommentPost || !commentDraft.trim() || sendingComment) return;
    setSendingComment(true);
    try {
      await onAddComment(activeCommentPost, commentDraft.trim(), activeWallDisplayName);
      setCommentDraft('');
    } finally {
      setSendingComment(false);
    }
  };

  const handlePickReaction = async (post: CommunityPost, type: CommunityReactionType) => {
    setOpenReactionPostId(null);
    await onReactPost(post, type);
  };

  return (
    <div className="space-y-4 pb-8">
      <header>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
          Mur communautaire
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-[#A9C5DC]">
          Exprime-toi librement et en tout anonymat dans le respect et la bienveillance.
        </p>
      </header>

      {/* Quick composer bar (inspired by Yolli) */}
      <div className="rounded-2xl border border-[#A9C5DC]/20 bg-[#142B50]/85 p-2.5 shadow-lg space-y-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D4AF37]/40 bg-[#0A1633] text-[#D4AF37]">
            <UserRound className="h-5 w-5" />
          </div>
          <button
            type="button"
            onClick={() => openNewComposer(false)}
            className="flex-1 min-h-[42px] rounded-full border border-[#A9C5DC]/20 bg-[#0A1633]/80 px-4 text-left text-sm text-[#A9C5DC]/85 transition hover:border-[#D4AF37]/60 hover:text-white"
          >
            Exprime-toi anonymement…
          </button>
          <button
            type="button"
            onClick={() => openNewComposer(true)}
            aria-label="Choisir un thème"
            title="Thème"
            className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-full border border-[#D4AF37]/45 bg-[#D4AF37]/15 px-3 text-xs font-semibold text-[#E5CA70] transition hover:bg-[#D4AF37]/25"
          >
            <Palette className="h-4 w-4" />
            <span className="hidden sm:inline">Thème</span>
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-[#A9C5DC]/10 pt-1.5 px-1 text-[11px] text-[#A9C5DC]">
          <span className="truncate">
            Votre nom sur le mur :{' '}
            <strong className="text-[#E5CA70] font-semibold">{activeWallDisplayName}</strong>
          </span>
          <button
            type="button"
            onClick={() => {
              setPseudoDraft(userWallPseudo);
              setPseudoError(null);
              setPseudoModalOpen(true);
            }}
            className="shrink-0 inline-flex items-center gap-1 font-medium text-[#D4AF37] hover:underline"
          >
            <Pencil className="h-3 w-3" />
            <span>{userWallPseudo ? 'Modifier' : 'Choisir un pseudo'}</span>
          </button>
        </div>
      </div>

      {/* Category filter bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(['Toutes', ...COMMUNITY_CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`min-h-[36px] rounded-full px-3.5 text-xs font-medium transition whitespace-nowrap shrink-0 border ${
              filter === cat
                ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E5CA70]'
                : 'border-[#A9C5DC]/16 bg-[#142B50]/55 text-[#A9C5DC] hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Feed stream */}
      <div ref={feedRef} className="space-y-4">
        {filteredPosts.length === 0 ? (
          <div className="rounded-3xl border border-[#A9C5DC]/15 bg-[#142B50]/50 py-12 px-6 text-center text-sm text-[#A9C5DC]">
            Aucune publication dans cette catégorie pour le moment.
          </div>
        ) : (
          filteredPosts.map((post) => {
            const isMine = post.authorId === currentUid;
            const myReaction = myReactions[post.id] || null;
            const postWallpaper = getWallpaperById(post.wallpaperId || 'solid-midnight');
            const hasCustomTheme = postWallpaper.id !== 'solid-midnight';
            const topEmojis = getTopReactionEmojis(post.reactionCounts);
            const reactionPickerVisible = openReactionPostId === post.id;

            return (
              <article
                key={post.id}
                data-post-id={post.id}
                className="relative rounded-3xl border border-[#A9C5DC]/20 bg-[#122446]/95 shadow-xl overflow-visible"
              >
                {/* Card Header */}
                <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D4AF37]/35 bg-[#0A1633] text-[#D4AF37]">
                      <UserRound className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="font-semibold text-white">
                          {post.authorPseudo || getAnonymousTag(post.authorId)}
                        </span>
                        {isMine && (
                          <span className="inline-flex items-center rounded-full bg-[#D4AF37]/25 px-2 py-0.5 text-[10px] font-semibold text-[#E5CA70] border border-[#D4AF37]/45">
                            Auteur
                          </span>
                        )}
                        <span className="text-[#A9C5DC]/60" aria-hidden="true">·</span>
                        <span className="text-[#A9C5DC]/85">{formatRelativeDate(post.createdAtMs)}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-[#D4AF37]/90 font-medium">
                        <span>{post.category}</span>
                        {post.isDemo && (
                          <>
                            <span className="text-[#A9C5DC]/50" aria-hidden="true">·</span>
                            <span className="text-[#A9C5DC]/70 font-normal">Exemple</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    {isMine && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditComposer(post)}
                          aria-label="Modifier ma publication"
                          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full text-[#A9C5DC] hover:bg-white/5 hover:text-[#E5CA70]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeletePost(post)}
                          aria-label="Supprimer ma publication"
                          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full text-[#A9C5DC] hover:bg-rose-500/15 hover:text-rose-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => onReportPost(post)}
                      aria-label="Signaler cette publication"
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full text-[#A9C5DC] hover:bg-white/5 hover:text-[#D4AF37]"
                    >
                      <Flag className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Card Content — full-bleed colored banner when themed (Yolli style) */}
                {hasCustomTheme ? (
                  <div
                    className={`w-full min-h-[168px] px-6 py-9 flex items-center justify-center text-center ${postWallpaper.styleClass} ${postWallpaper.textColorClass}`}
                  >
                    <p className="text-base sm:text-lg font-bold leading-relaxed whitespace-pre-wrap break-words max-w-xl">
                      {post.content}
                    </p>
                  </div>
                ) : (
                  <div className="px-4 pb-4 pt-1">
                    <p className="text-sm sm:text-[15px] leading-relaxed text-white/95 whitespace-pre-wrap break-words">
                      {post.content}
                    </p>
                  </div>
                )}

                {/* Reaction summary strip */}
                <div className="flex items-center justify-between border-t border-[#A9C5DC]/12 px-4 py-2 text-xs text-[#A9C5DC]">
                  <div className="flex items-center gap-1.5 min-h-[20px]">
                    {topEmojis.length > 0 ? (
                      <div className="flex items-center -space-x-1">
                        {topEmojis.map((em, idx) => (
                          <span
                            key={`${post.id}-em-${idx}`}
                            className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#0A1633] text-[12px] ring-1 ring-[#122446]"
                          >
                            {em}
                          </span>
                        ))}
                      </div>
                    ) : null}
                    <span className="tabular-nums font-medium">
                      {post.reactionCount > 0 ? `${post.reactionCount}` : '0 réaction'}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className="inline-flex items-center gap-1 tabular-nums text-[#A9C5DC]/85"
                      title="Nombre de vues"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>{formatViewCount(post.viewCount || 0)}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => void openCommentsSheet(post.id)}
                      className="tabular-nums hover:text-white transition"
                    >
                      {post.commentCount}{' '}
                      {post.commentCount > 1 ? 'commentaires' : 'commentaire'}
                    </button>
                  </div>
                </div>

                {/* Action bar (Yolli / Facebook style) */}
                <div className="relative flex items-center justify-between border-t border-[#A9C5DC]/12 px-2 py-1.5">
                  {/* Floating reaction picker */}
                  {reactionPickerVisible && (
                    <div
                      role="menu"
                      aria-label="Choisir une réaction"
                      className="absolute bottom-full left-2 mb-2 z-20 flex items-center gap-1 rounded-full border border-[#D4AF37]/45 bg-[#0A1633]/98 px-2 py-1.5 shadow-2xl backdrop-blur-md"
                    >
                      {COMMUNITY_REACTION_TYPES.map((type) => {
                        const meta = COMMUNITY_REACTION_META[type];
                        const active = myReaction === type;
                        return (
                          <button
                            key={type}
                            type="button"
                            onClick={() => void handlePickReaction(post, type)}
                            title={meta.label}
                            aria-label={meta.label}
                            className={`flex h-10 w-10 items-center justify-center rounded-full text-xl transition hover:scale-125 hover:bg-white/10 ${
                              active ? 'bg-[#D4AF37]/25 ring-1 ring-[#D4AF37]' : ''
                            }`}
                          >
                            {meta.emoji}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenReactionPostId(reactionPickerVisible ? null : post.id)
                      }
                      className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition ${
                        myReaction
                          ? 'bg-[#D4AF37]/15 text-[#E5CA70]'
                          : 'text-[#A9C5DC] hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      {myReaction ? (
                        <>
                          <span className="text-base leading-none">
                            {COMMUNITY_REACTION_META[myReaction].emoji}
                          </span>
                          <span>{COMMUNITY_REACTION_META[myReaction].label}</span>
                        </>
                      ) : (
                        <>
                          <SmilePlus className="h-4 w-4" />
                          <span>Réagir</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => void openCommentsSheet(post.id)}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#A9C5DC] transition hover:bg-white/5 hover:text-white"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>Commenter</span>
                    </button>
                  </div>

                  {/* Quick one-tap Amen / Like button on the right */}
                  <button
                    type="button"
                    onClick={() =>
                      void handlePickReaction(post, myReaction || 'amen')
                    }
                    aria-label={myReaction ? 'Retirer ma réaction' : 'Réagir Amen'}
                    title={myReaction ? 'Retirer ma réaction' : 'Amen'}
                    className={`flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-lg transition hover:bg-white/10 ${
                      myReaction ? 'opacity-100 scale-105' : 'opacity-65 hover:opacity-100'
                    }`}
                  >
                    {myReaction ? COMMUNITY_REACTION_META[myReaction].emoji : '🙏'}
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Publish / Edit Modal — z-[60] so it is ALWAYS above the bottom NavigationBar */}
      {composerOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-[#060D20]/85 p-0 sm:p-4 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeComposer();
          }}
        >
          <form
            onSubmit={handlePublish}
            className="w-full max-w-lg max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-3xl border border-[#A9C5DC]/25 bg-[#142B50] shadow-2xl overflow-hidden"
          >
            {/* Compact header */}
            <div className="flex items-center justify-between gap-3 border-b border-[#A9C5DC]/15 px-5 py-3.5 shrink-0">
              <h2 className="font-display text-xl sm:text-2xl text-white truncate">
                {editingPost ? 'Modifier la publication' : 'Nouvelle publication anonyme'}
              </h2>
              <button
                type="button"
                onClick={closeComposer}
                aria-label="Fermer"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-[#A9C5DC] hover:bg-white/5 hover:text-white shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable body — Publish button stays RIGHT BELOW the textarea */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5 pb-6">
              {/* Category */}
              <div>
                <label className="block text-xs text-[#A9C5DC] mb-1">Catégorie</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as CommunityCategory)}
                  className="w-full min-h-[42px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                >
                  {COMMUNITY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {/* Anonymous wall pseudo field (different from real name) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs text-[#A9C5DC]">
                    Votre nom anonyme (différent de votre vrai prénom)
                  </label>
                  <span className="text-[11px] text-[#A9C5DC]/70 tabular-nums">
                    {composerPseudo.trim().length} / 32
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={32}
                  value={composerPseudo}
                  onChange={(e) => {
                    setComposerPseudo(e.target.value);
                    setComposerPseudoError(null);
                  }}
                  placeholder={`Ex. ColombeDePaix (défaut : ${fallbackTag})`}
                  className="w-full min-h-[42px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3 text-sm text-white placeholder-[#A9C5DC]/45 focus:border-[#D4AF37] focus:outline-none"
                />
                {composerPseudoError && (
                  <p className="mt-1 text-xs text-rose-300">{composerPseudoError}</p>
                )}
              </div>

              {/* Message box with live selected theme directly applied */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs text-[#A9C5DC]">
                    Votre message (affiché sous « {composerPseudo.trim() || fallbackTag} »)
                  </label>
                  <span className="text-[11px] text-[#A9C5DC]/70 tabular-nums">
                    {newContent.length} / 1200
                  </span>
                </div>
                <textarea
                  rows={4}
                  required
                  minLength={5}
                  maxLength={1200}
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder="Partagez un témoignage, une pensée ou un encouragement…"
                  className={`w-full rounded-2xl border border-[#A9C5DC]/25 p-4 text-sm sm:text-[15px] leading-relaxed focus:border-[#D4AF37] focus:outline-none resize-none transition ${activeWallpaper.styleClass} ${activeWallpaper.textColorClass} ${
                    isLightWallpaper
                      ? 'placeholder-slate-500 font-medium'
                      : 'placeholder-white/55'
                  } ${activeWallpaper.id !== 'solid-midnight' ? 'text-center font-semibold' : ''}`}
                />
              </div>

              {/* DIRECTLY UNDER THE MESSAGE BOX: Thème button + Publier button */}
              <div className="flex items-center gap-2.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => setThemePickerOpen((v) => !v)}
                  className={`inline-flex min-h-[46px] items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition shrink-0 ${
                    themePickerOpen
                      ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E5CA70]'
                      : 'border-[#A9C5DC]/25 bg-[#0A1633] text-white hover:border-[#D4AF37]/60'
                  }`}
                >
                  <Palette className="h-4 w-4 text-[#D4AF37]" />
                  <span>Thème</span>
                  <span
                    aria-hidden="true"
                    className={`h-3.5 w-3.5 rounded-full border border-white/40 ${activeWallpaper.styleClass}`}
                  />
                </button>

                <button
                  type="submit"
                  disabled={submitting || newContent.trim().length < 5}
                  className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-4 text-sm font-bold text-[#0A1633] shadow-lg transition hover:bg-[#E5CA70] disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Publication…</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      <span>{editingPost ? 'Enregistrer' : 'Publier'}</span>
                    </>
                  )}
                </button>
              </div>

              {/* Collapsible Theme Picker (opened only when tapping "Thème") */}
              {themePickerOpen && (
                <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0A1633]/90 p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#E5CA70]">
                      Choisir un thème · {activeWallpaper.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setThemePickerOpen(false)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#D4AF37]/20 px-2.5 py-1 text-[11px] font-semibold text-[#E5CA70] hover:bg-[#D4AF37]/30"
                    >
                      <Check className="h-3.5 w-3.5" />
                      OK
                    </button>
                  </div>

                  <div className="max-h-56 overflow-y-auto space-y-3 pr-1">
                    {WALLPAPER_COLLECTIONS.map((col) => (
                      <div key={col.title} className="space-y-1.5">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#A9C5DC]/80">
                          {col.title}
                        </p>
                        <div className="grid grid-cols-3 gap-2">
                          {col.items.map((wp) => {
                            const isSelected = selectedWallpaperId === wp.id;
                            return (
                              <button
                                key={wp.id}
                                type="button"
                                onClick={() => setSelectedWallpaperId(wp.id)}
                                className={`flex min-h-[44px] items-center justify-center rounded-xl border px-2 py-2 text-center transition ${wp.styleClass} ${wp.textColorClass} ${
                                  isSelected
                                    ? 'border-[#D4AF37] ring-2 ring-[#D4AF37]'
                                    : 'border-white/20 hover:border-[#D4AF37]/60'
                                }`}
                              >
                                <span className="text-[11px] font-medium leading-tight truncate">
                                  {wp.name}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <p className="text-center text-[11px] text-[#A9C5DC]/65">
                Les propos inappropriés sont automatiquement modérés pour préserver la paix de la communauté.
              </p>
            </div>
          </form>
        </div>
      )}

      {/* Comments Bottom Sheet Drawer (Instagram / Facebook / Yolli style) */}
      {activeCommentPost && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-[#060D20]/75 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveCommentPostId(null);
          }}
        >
          <div className="w-full max-w-xl h-[82dvh] sm:h-[78dvh] flex flex-col rounded-t-3xl border-t border-x border-[#A9C5DC]/25 bg-[#0F2142] shadow-2xl overflow-hidden">
            {/* Drag handle */}
            <div className="flex justify-center pt-2.5 pb-1 shrink-0">
              <div className="h-1 w-10 rounded-full bg-[#A9C5DC]/35" />
            </div>

            {/* Sheet Header: reaction emojis + count on left, comments count + close on right */}
            <div className="flex items-center justify-between border-b border-[#A9C5DC]/15 px-4 py-2.5 shrink-0">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
                {getTopReactionEmojis(activeCommentPost.reactionCounts).map((em, i) => (
                  <span key={`sheet-em-${i}`} className="text-base leading-none">
                    {em}
                  </span>
                ))}
                <span className="tabular-nums text-[#E5CA70]">
                  {activeCommentPost.reactionCount}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs font-medium text-[#A9C5DC] tabular-nums">
                  {activeCommentPost.commentCount}{' '}
                  {activeCommentPost.commentCount > 1 ? 'commentaires' : 'commentaire'}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveCommentPostId(null)}
                  aria-label="Fermer les commentaires"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#A9C5DC] hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Scrollable comments list */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
              {loadingComments ? (
                <div className="flex h-full items-center justify-center text-[#A9C5DC]">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              ) : (commentsByPost[activeCommentPost.id] || []).length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center px-6 py-10">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#A9C5DC]/20 bg-[#142B50] text-[#D4AF37] mb-3">
                    <MessageCircle className="h-7 w-7" />
                  </div>
                  <p className="text-sm font-semibold text-white">
                    Aucun commentaire pour l’instant
                  </p>
                  <p className="mt-1 text-xs text-[#A9C5DC]/80 max-w-xs">
                    Sois la première personne à réagir, en tout anonymat.
                  </p>
                </div>
              ) : (
                (commentsByPost[activeCommentPost.id] || []).map((c) => {
                  const isMyComment = c.authorId === currentUid;
                  return (
                    <div key={c.id} className="flex items-start gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#A9C5DC]/25 bg-[#0A1633] text-[#A9C5DC] mt-0.5">
                        <UserRound className="h-4 w-4" />
                      </div>
                      <div className="flex-1 rounded-2xl rounded-tl-sm border border-[#A9C5DC]/12 bg-[#142B50] px-3.5 py-2.5">
                        <div className="flex items-center gap-1.5 text-[11px] text-[#A9C5DC]/80">
                          <span className="font-semibold text-white">
                            {c.authorPseudo || getAnonymousTag(c.authorId)}
                          </span>
                          {isMyComment && (
                            <span className="rounded-full bg-[#D4AF37]/20 px-1.5 py-0.5 text-[9px] font-semibold text-[#E5CA70]">
                              Moi
                            </span>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>{formatRelativeDate(c.createdAtMs)}</span>
                        </div>
                        <p className="mt-1 text-sm leading-relaxed text-white/95 whitespace-pre-wrap break-words">
                          {c.content}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Fixed bottom comment composer (never hidden by nav bar) */}
            <form
              onSubmit={(e) => void handleSendComment(e)}
              className="shrink-0 border-t border-[#A9C5DC]/15 bg-[#0A1633] px-3.5 py-3 pb-safe"
            >
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={commentDraft}
                  onChange={(e) => setCommentDraft(e.target.value)}
                  maxLength={500}
                  placeholder={`Commenter en tant que ${activeWallDisplayName}…`}
                  className="flex-1 min-h-[44px] rounded-full border border-[#A9C5DC]/25 bg-[#142B50] px-4 text-sm text-white placeholder-[#A9C5DC]/60 focus:border-[#D4AF37] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!commentDraft.trim() || sendingComment}
                  aria-label="Publier le commentaire"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#D4AF37] text-[#0A1633] shadow-md transition hover:bg-[#E5CA70] disabled:opacity-40"
                >
                  {sendingComment ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Wall Pseudo Modal */}
      {pseudoModalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#060D20]/80 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPseudoModalOpen(false);
          }}
        >
          <form
            onSubmit={handleSavePseudoModal}
            className="w-full max-w-sm rounded-3xl border border-[#A9C5DC]/25 bg-[#142B50] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl text-white">Pseudo anonyme du mur</h2>
              <button
                type="button"
                onClick={() => setPseudoModalOpen(false)}
                aria-label="Fermer"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#A9C5DC] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-[#A9C5DC] leading-relaxed">
              Choisissez un nom anonyme pour vos publications et commentaires sur le mur. Il doit
              être différent de votre vrai prénom.
            </p>
            <div>
              <input
                type="text"
                maxLength={32}
                value={pseudoDraft}
                onChange={(e) => {
                  setPseudoDraft(e.target.value);
                  setPseudoError(null);
                }}
                placeholder={`Ex. ÉtoileDuMatin (défaut : ${fallbackTag})`}
                className="w-full min-h-[44px] rounded-xl border border-[#A9C5DC]/25 bg-[#0A1633] px-3.5 text-sm text-white placeholder-[#A9C5DC]/45 focus:border-[#D4AF37] focus:outline-none"
              />
              {pseudoError && <p className="mt-1.5 text-xs text-rose-300">{pseudoError}</p>}
            </div>
            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setPseudoModalOpen(false)}
                className="flex-1 min-h-[44px] rounded-xl border border-[#A9C5DC]/25 text-xs font-medium text-[#A9C5DC] hover:text-white"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={savingPseudo}
                className="flex-1 min-h-[44px] rounded-xl bg-[#D4AF37] text-xs font-bold text-[#0A1633] hover:bg-[#E5CA70] disabled:opacity-50"
              >
                {savingPseudo ? 'Enregistrement…' : 'Enregistrer'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
