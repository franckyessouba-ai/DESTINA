import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Eye,
  EyeOff,
  HeartHandshake,
  Lock,
  Mail,
  MailOpen,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  Users,
  Waves,
} from 'lucide-react';
import {
  createBibleResourceAdmin,
  deleteBibleResourceAdmin,
  fetchAllBibleResourcesAdmin,
} from '../services/bibleFirestoreService';
import {
  closeEncounterAdmin,
  deleteCommunityPost,
  deletePrayerRequestAdmin,
  deleteReportAdmin,
  fetchAdminBottlesOverview,
  fetchAdminReports,
  fetchAdminReportTarget,
  fetchAdminUsers,
  moderateUserStatus,
  updateReportStatus,
  type AdminReportTargetPreview,
} from '../services/destinaService';
import type { BibleResourceDoc, BibleResourceType } from '../types/bible';
import {
  formatRelativeDate,
  getGenderSymbol,
  USER_STATUS_LABELS,
  type AdminBottleOverview,
  type DestinaUser,
  type ReportRecord,
} from '../types/destina';

interface AdminScreenProps {
  onBack: () => void;
  totalCommunityPosts: number;
  totalPrayerRequests: number;
  adminUid?: string;
  onResourcesChanged?: () => void;
  onPostDeletedAdmin?: (postId: string) => void;
  onPrayerDeletedAdmin?: (requestId: string) => void;
  onOpenReportsCountChange?: (openCount: number) => void;
  onNotify?: (text: string, tone?: 'gold' | 'info') => void;
}

const RESOURCE_TYPE_LABELS: Record<BibleResourceType, string> = {
  daily_verse: 'Verset du jour',
  meditation: 'Méditation',
  bible_study: 'Étude biblique',
  reading_plan: 'Plan de lecture',
  sabbath_lesson: 'Leçon École du sabbat',
  egw_resource: 'Ressource Ellen G. White / doc',
};

const REPORT_TYPE_LABELS: Record<ReportRecord['targetType'], string> = {
  community_post: 'Mur communautaire',
  prayer_request: 'Mur de prière',
  encounter: 'Rencontre / Chat',
  message: 'Message privé',
  user: 'Retour / Compte membre',
};

const REPORT_STATUS_LABELS: Record<ReportRecord['status'], string> = {
  open: 'Ouvert',
  reviewed: 'En cours',
  resolved: 'Résolu',
};

export const AdminScreen: React.FC<AdminScreenProps> = ({
  onBack,
  totalCommunityPosts,
  totalPrayerRequests,
  adminUid = '',
  onResourcesChanged,
  onPostDeletedAdmin,
  onPrayerDeletedAdmin,
  onOpenReportsCountChange,
  onNotify,
}) => {
  const [tab, setTab] = useState<'moderation' | 'bottles' | 'bible'>('moderation');
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [users, setUsers] = useState<DestinaUser[]>([]);
  const [bottles, setBottles] = useState<AdminBottleOverview[]>([]);
  const [bottlesLoading, setBottlesLoading] = useState(false);
  const [bottlesFilter, setBottlesFilter] = useState<'all' | 'waiting' | 'accepted' | 'declined'>('all');
  const [bottlesSearch, setBottlesSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reportFilter, setReportFilter] = useState<'all' | ReportRecord['status']>('all');
  const [userSearch, setUserSearch] = useState('');
  const [expandedReportId, setExpandedReportId] = useState<string | null>(null);
  const [targetPreviews, setTargetPreviews] = useState<
    Record<string, AdminReportTargetPreview | undefined>
  >({});
  const [loadingPreviewId, setLoadingPreviewId] = useState<string | null>(null);
  const [busyReportId, setBusyReportId] = useState<string | null>(null);

  // Bible resources admin state
  const [resources, setResources] = useState<BibleResourceDoc[]>([]);
  const [resLoading, setResLoading] = useState(false);
  const [resError, setResError] = useState<string | null>(null);
  const [resMsg, setResMsg] = useState<string | null>(null);
  const [resType, setResType] = useState<BibleResourceType>('meditation');
  const [resTitle, setResTitle] = useState('');
  const [resSubtitle, setResSubtitle] = useState('');
  const [resRef, setResRef] = useState('');
  const [resTheme, setResTheme] = useState('');
  const [resContent, setResContent] = useState('');
  const [resExtra, setResExtra] = useState('');
  const [resStatus, setResStatus] = useState<'published' | 'draft'>('published');
  const [resSaving, setResSaving] = useState(false);

  const loadBottles = async () => {
    setBottlesLoading(true);
    try {
      const data = await fetchAdminBottlesOverview();
      setBottles(data);
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : 'Impossible de charger les bouteilles.',
        'info'
      );
    } finally {
      setBottlesLoading(false);
    }
  };

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [r, u, b] = await Promise.all([
        fetchAdminReports(),
        fetchAdminUsers(),
        fetchAdminBottlesOverview().catch(() => []),
      ]);
      setReports(r);
      setUsers(u);
      if (b) setBottles(b);
      onOpenReportsCountChange?.(r.filter((item) => item.status === 'open').length);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Accès réservé aux administrateurs vérifiés.'
      );
    } finally {
      setLoading(false);
    }
  };

  const loadResources = async () => {
    setResLoading(true);
    setResError(null);
    try {
      const list = await fetchAllBibleResourcesAdmin();
      setResources(list);
    } catch (err) {
      setResError(
        err instanceof Error
          ? err.message
          : 'Impossible de charger les contenus bibliques.'
      );
    } finally {
      setResLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  useEffect(() => {
    if (tab === 'bottles') {
      void loadBottles();
    } else if (tab === 'bible') {
      void loadResources();
    }
  }, [tab]);

  const usersById = useMemo(() => {
    const map: Record<string, DestinaUser> = {};
    users.forEach((u) => {
      map[u.uid] = u;
    });
    return map;
  }, [users]);

  const filteredReports = useMemo(() => {
    if (reportFilter === 'all') return reports;
    return reports.filter((r) => r.status === reportFilter);
  }, [reports, reportFilter]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.firstName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.country.toLowerCase().includes(q) ||
        (u.wallPseudo || '').toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  const bottleStats = useMemo(() => {
    const total = bottles.length;
    const waiting = bottles.filter((b) => b.status === 'waiting').length;
    const accepted = bottles.filter((b) => b.status === 'accepted').length;
    const closed = bottles.filter((b) => b.status === 'declined' || b.status === 'expired').length;
    return { total, waiting, accepted, closed };
  }, [bottles]);

  const filteredBottles = useMemo(() => {
    let list = bottles;
    if (bottlesFilter === 'waiting') {
      list = list.filter((b) => b.status === 'waiting');
    } else if (bottlesFilter === 'accepted') {
      list = list.filter((b) => b.status === 'accepted');
    } else if (bottlesFilter === 'declined') {
      list = list.filter((b) => b.status === 'declined' || b.status === 'expired');
    }
    const q = bottlesSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter((b) => {
      const sUser = usersById[b.senderId];
      const rUser = b.recipientId ? usersById[b.recipientId] : undefined;
      return (
        b.id.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        (sUser && (
          sUser.firstName.toLowerCase().includes(q) ||
          sUser.email.toLowerCase().includes(q) ||
          (sUser.wallPseudo || '').toLowerCase().includes(q)
        )) ||
        (rUser && (
          rUser.firstName.toLowerCase().includes(q) ||
          rUser.email.toLowerCase().includes(q) ||
          (rUser.wallPseudo || '').toLowerCase().includes(q)
        ))
      );
    });
  }, [bottles, bottlesFilter, bottlesSearch, usersById]);

  const syncOpenCount = (nextReports: ReportRecord[]) => {
    onOpenReportsCountChange?.(nextReports.filter((r) => r.status === 'open').length);
  };

  const handleReportStatus = async (id: string, status: ReportRecord['status']) => {
    await updateReportStatus(id, status);
    setReports((prev) => {
      const next = prev.map((r) => (r.id === id ? { ...r, status } : r));
      syncOpenCount(next);
      return next;
    });
  };

  const handleDeleteReport = async (id: string) => {
    setBusyReportId(id);
    try {
      await deleteReportAdmin(id);
      setReports((prev) => {
        const next = prev.filter((r) => r.id !== id);
        syncOpenCount(next);
        return next;
      });
      onNotify?.('Ticket de signalement supprimé.', 'info');
    } finally {
      setBusyReportId(null);
    }
  };

  const handleUserStatus = async (uid: string, status: DestinaUser['status']) => {
    await moderateUserStatus(uid, status);
    setUsers((prev) => prev.map((u) => (u.uid === uid ? { ...u, status } : u)));
    // Keep any opened user preview in sync
    setTargetPreviews((prev) => {
      const copy = { ...prev };
      Object.keys(copy).forEach((rid) => {
        const item = copy[rid];
        if (item?.kind === 'user' && item.uid === uid) {
          copy[rid] = { ...item, status };
        }
      });
      return copy;
    });
    onNotify?.(`Statut du compte mis à jour : ${USER_STATUS_LABELS[status]}.`);
  };

  const handleInspectReport = async (r: ReportRecord) => {
    if (expandedReportId === r.id) {
      setExpandedReportId(null);
      return;
    }
    setExpandedReportId(r.id);
    setLoadingPreviewId(r.id);
    try {
      const preview = await fetchAdminReportTarget(r.targetType, r.targetId);
      setTargetPreviews((prev) => ({ ...prev, [r.id]: preview }));
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : 'Impossible de charger le contenu signalé.',
        'info'
      );
    } finally {
      setLoadingPreviewId(null);
    }
  };

  const handleDeleteTargetContent = async (r: ReportRecord) => {
    setBusyReportId(r.id);
    try {
      if (r.targetType === 'community_post') {
        await deleteCommunityPost(r.targetId);
        onPostDeletedAdmin?.(r.targetId);
        setTargetPreviews((prev) => ({
          ...prev,
          [r.id]: { kind: 'community_post', exists: false },
        }));
      } else if (r.targetType === 'prayer_request') {
        await deletePrayerRequestAdmin(r.targetId);
        onPrayerDeletedAdmin?.(r.targetId);
        setTargetPreviews((prev) => ({
          ...prev,
          [r.id]: { kind: 'prayer_request', exists: false },
        }));
      } else if (r.targetType === 'encounter' || r.targetType === 'message') {
        await closeEncounterAdmin(r.targetId);
        setTargetPreviews((prev) => {
          const cur = prev[r.id];
          return cur && cur.kind === 'encounter'
            ? { ...prev, [r.id]: { ...cur, status: 'closed' } }
            : prev;
        });
      }
      await handleReportStatus(r.id, 'resolved');
      onNotify?.('Action appliquée et signalement marqué comme résolu.');
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : 'Impossible d’appliquer cette action.',
        'info'
      );
    } finally {
      setBusyReportId(null);
    }
  };

  const handleCreateResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminUid) {
      setResError('Identifiant administrateur manquant.');
      return;
    }
    if (resTitle.trim().length < 2 || resContent.trim().length < 5) {
      setResError('Veuillez saisir un titre (2+ caractères) et un contenu (5+ caractères).');
      return;
    }
    setResSaving(true);
    setResError(null);
    setResMsg(null);
    try {
      await createBibleResourceAdmin(adminUid, {
        type: resType,
        title: resTitle,
        subtitle: resSubtitle,
        reference: resRef,
        content: resContent,
        extra: resExtra,
        theme: resTheme,
        status: resStatus,
      });
      setResTitle('');
      setResSubtitle('');
      setResRef('');
      setResTheme('');
      setResContent('');
      setResExtra('');
      setResMsg('Contenu enregistré dans Firestore.');
      await loadResources();
      onResourcesChanged?.();
    } catch (err) {
      setResError(err instanceof Error ? err.message : 'Erreur lors de la création.');
    } finally {
      setResSaving(false);
    }
  };

  const handleDeleteResource = async (id: string) => {
    try {
      await deleteBibleResourceAdmin(id);
      setResources((prev) => prev.filter((r) => r.id !== id));
      onResourcesChanged?.();
    } catch (err) {
      setResError(err instanceof Error ? err.message : 'Impossible de supprimer ce contenu.');
    }
  };

  const formatAuthorLabel = (uid?: string, fallbackName?: string) => {
    if (!uid) return fallbackName || 'Inconnu';
    const found = usersById[uid];
    if (found) return `${found.firstName} (${found.email})`;
    return fallbackName ? `${fallbackName} · ${uid.slice(0, 8)}…` : uid;
  };

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            aria-label="Retour"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#A9C5DC]/20 text-[#A9C5DC] hover:text-white"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="font-display text-3xl text-white flex items-center gap-2">
              <Shield className="h-6 w-6 text-[#D4AF37]" />
              <span>Administration DESTINA</span>
            </h1>
            <p className="text-xs text-[#A9C5DC]">
              Modération directe des signalements, comptes et contenus Espace Bible.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void load()}
            aria-label="Actualiser"
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633]/70 text-[#A9C5DC] hover:text-white"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-[#D4AF37]' : ''}`} />
          </button>
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#A9C5DC]/18 bg-[#0A1633]/70 p-1">
            <button
              type="button"
              onClick={() => setTab('moderation')}
              className={`min-h-[38px] rounded-xl px-3.5 text-xs font-medium transition ${
                tab === 'moderation'
                  ? 'bg-[#D4AF37] text-[#0A1633] font-semibold'
                  : 'text-[#A9C5DC] hover:text-white'
              }`}
            >
              Modération
            </button>
            <button
              type="button"
              onClick={() => setTab('bottles')}
              className={`inline-flex items-center gap-1.5 min-h-[38px] rounded-xl px-3.5 text-xs font-medium transition ${
                tab === 'bottles'
                  ? 'bg-[#D4AF37] text-[#0A1633] font-semibold'
                  : 'text-[#A9C5DC] hover:text-white'
              }`}
            >
              <Waves className="h-3.5 w-3.5" />
              <span>Bouteilles & Relations ({bottleStats.total})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('bible')}
              className={`inline-flex items-center gap-1.5 min-h-[38px] rounded-xl px-3.5 text-xs font-medium transition ${
                tab === 'bible'
                  ? 'bg-[#D4AF37] text-[#0A1633] font-semibold'
                  : 'text-[#A9C5DC] hover:text-white'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Contenus Bible</span>
            </button>
          </div>
        </div>
      </header>

      {tab === 'moderation' && (
        <>
          {/* General Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Membres', val: users.length },
              { label: 'Signalements ouverts', val: reports.filter((r) => r.status === 'open').length },
              { label: 'Publications', val: totalCommunityPosts },
              { label: 'Prières', val: totalPrayerRequests },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-2xl border border-[#A9C5DC]/16 bg-[#142B50]/65 p-4"
              >
                <p className="text-xs text-[#A9C5DC]">{s.label}</p>
                <p className="mt-1 font-display text-3xl text-[#D4AF37] tabular-nums">{s.val}</p>
              </div>
            ))}
          </div>

          {error && (
            <div className="rounded-2xl border border-rose-400/35 bg-rose-500/15 p-4 text-xs text-rose-100">
              {error}
            </div>
          )}

          {loading ? (
            <p className="text-sm text-[#A9C5DC]">Chargement des données de modération…</p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Reports & Feedback */}
              <section className="rounded-3xl border border-[#A9C5DC]/16 bg-[#142B50]/70 p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-2xl text-white">Signalements & Retours</h2>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'all', label: `Tous (${reports.length})` },
                        {
                          id: 'open',
                          label: `Ouverts (${reports.filter((x) => x.status === 'open').length})`,
                        },
                        {
                          id: 'reviewed',
                          label: `En cours (${reports.filter((x) => x.status === 'reviewed').length})`,
                        },
                        {
                          id: 'resolved',
                          label: `Résolus (${reports.filter((x) => x.status === 'resolved').length})`,
                        },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setReportFilter(f.id)}
                        className={`min-h-[32px] rounded-lg px-2.5 text-[11px] font-medium border transition ${
                          reportFilter === f.id
                            ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E5CA70]'
                            : 'border-[#A9C5DC]/18 text-[#A9C5DC] hover:text-white'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredReports.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#A9C5DC]/75">
                    Aucun signalement dans cette catégorie.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {filteredReports.map((r) => {
                      const reporter = usersById[r.reporterId];
                      const isExpanded = expandedReportId === r.id;
                      const preview = targetPreviews[r.id];
                      const isLoadingPreview = loadingPreviewId === r.id;
                      const isBusy = busyReportId === r.id;

                      return (
                        <div
                          key={r.id}
                          className="rounded-2xl border border-[#A9C5DC]/16 bg-[#0A1633]/72 p-4 space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[#D4AF37]">
                              {REPORT_TYPE_LABELS[r.targetType] || r.targetType}
                            </span>
                            <div className="flex items-center gap-2 text-[11px] text-[#A9C5DC]/80">
                              <span>{formatRelativeDate(r.createdAtMs)}</span>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleDeleteReport(r.id)}
                                aria-label="Supprimer le ticket"
                                className="p-1 rounded-lg text-[#A9C5DC]/60 hover:bg-rose-500/15 hover:text-rose-300"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <p className="text-sm font-semibold text-white">{r.reason}</p>
                          {r.details && (
                            <p className="text-xs text-[#A9C5DC] leading-relaxed whitespace-pre-wrap">
                              {r.details}
                            </p>
                          )}

                          <p className="text-[11px] text-[#A9C5DC]/70">
                            Envoyé par :{' '}
                            {reporter
                              ? `${reporter.firstName} (${reporter.email})`
                              : r.reporterId}
                          </p>

                          {/* Action row: Inspect + Status */}
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => void handleInspectReport(r)}
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/12 px-3 text-xs font-semibold text-[#E5CA70] hover:bg-[#D4AF37]/20"
                            >
                              {isExpanded ? (
                                <EyeOff className="h-3.5 w-3.5" />
                              ) : (
                                <Eye className="h-3.5 w-3.5" />
                              )}
                              <span>
                                {isExpanded ? 'Masquer le contenu' : 'Voir le contenu & agir'}
                              </span>
                            </button>

                            <div className="flex items-center gap-1.5">
                              {(['open', 'reviewed', 'resolved'] as ReportRecord['status'][]).map(
                                (st) => (
                                  <button
                                    key={st}
                                    type="button"
                                    onClick={() => void handleReportStatus(r.id, st)}
                                    className={`min-h-[32px] rounded-lg px-2.5 text-[11px] border transition ${
                                      r.status === st
                                        ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E5CA70] font-semibold'
                                        : 'border-[#A9C5DC]/20 text-[#A9C5DC] hover:text-white'
                                    }`}
                                  >
                                    {REPORT_STATUS_LABELS[st]}
                                  </button>
                                )
                              )}
                            </div>
                          </div>

                          {/* Inspected Target Content + Direct Moderation Actions */}
                          {isExpanded && (
                            <div className="mt-2 rounded-2xl border border-[#D4AF37]/25 bg-[#08132B]/90 p-3.5 space-y-3 text-xs">
                              {isLoadingPreview ? (
                                <p className="text-[#A9C5DC]">Chargement du contenu signalé…</p>
                              ) : !preview || !preview.exists ? (
                                <div className="flex items-center justify-between gap-2 text-[#A9C5DC]/85">
                                  <span className="inline-flex items-center gap-1.5">
                                    <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />
                                    Ce contenu a déjà été supprimé ou n’est plus présent.
                                  </span>
                                  {r.status !== 'resolved' && (
                                    <button
                                      type="button"
                                      onClick={() => void handleReportStatus(r.id, 'resolved')}
                                      className="rounded-lg bg-[#D4AF37] px-2.5 py-1.5 text-[11px] font-semibold text-[#0A1633] shrink-0"
                                    >
                                      Marquer résolu
                                    </button>
                                  )}
                                </div>
                              ) : preview.kind === 'community_post' ? (
                                <div className="space-y-2.5">
                                  <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-[#A9C5DC]/85">
                                    <span>
                                      Auteur :{' '}
                                      <strong className="text-white">
                                        {formatAuthorLabel(preview.authorId, preview.authorPseudo)}
                                      </strong>
                                    </span>
                                    <span>{preview.category}</span>
                                  </div>
                                  <p className="rounded-xl border border-[#A9C5DC]/14 bg-[#0A1633] p-3 text-white leading-relaxed whitespace-pre-wrap">
                                    {preview.content}
                                  </p>
                                  <div className="flex flex-wrap gap-2">
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => void handleDeleteTargetContent(r)}
                                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-rose-500 px-3 text-xs font-semibold text-white hover:bg-rose-400 disabled:opacity-50"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                      <span>Supprimer la publication</span>
                                    </button>
                                    {preview.authorId && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void handleUserStatus(preview.authorId!, 'suspended')
                                          }
                                          className="min-h-[36px] rounded-xl border border-amber-400/35 px-3 text-amber-200 hover:bg-amber-500/15"
                                        >
                                          Suspendre auteur
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void handleUserStatus(preview.authorId!, 'banned')
                                          }
                                          className="min-h-[36px] rounded-xl border border-rose-400/35 px-3 text-rose-200 hover:bg-rose-500/15"
                                        >
                                          Bannir auteur
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </div>
                              ) : preview.kind === 'prayer_request' ? (
                                <div className="space-y-2.5">
                                  <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-[#A9C5DC]/85">
                                    <span>
                                      Auteur :{' '}
                                      <strong className="text-white">
                                        {formatAuthorLabel(preview.authorId, preview.displayName)}
                                      </strong>
                                    </span>
                                    <span>{preview.category}</span>
                                  </div>
                                  <div className="rounded-xl border border-[#A9C5DC]/14 bg-[#0A1633] p-3 space-y-1">
                                    {preview.title && (
                                      <p className="font-semibold text-[#E5CA70]">
                                        {preview.title}
                                      </p>
                                    )}
                                    <p className="text-white leading-relaxed whitespace-pre-wrap">
                                      {preview.content}
                                    </p>
                                  </div>
                                  <div className="flex flex-wrap gap-2">
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => void handleDeleteTargetContent(r)}
                                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-rose-500 px-3 text-xs font-semibold text-white hover:bg-rose-400 disabled:opacity-50"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                      <span>Supprimer la prière</span>
                                    </button>
                                    {preview.authorId && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void handleUserStatus(preview.authorId!, 'suspended')
                                          }
                                          className="min-h-[36px] rounded-xl border border-amber-400/35 px-3 text-amber-200 hover:bg-amber-500/15"
                                        >
                                          Suspendre auteur
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void handleUserStatus(preview.authorId!, 'banned')
                                          }
                                          className="min-h-[36px] rounded-xl border border-rose-400/35 px-3 text-rose-200 hover:bg-rose-500/15"
                                        >
                                          Bannir auteur
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </div>
                              ) : preview.kind === 'encounter' ? (
                                <div className="space-y-2.5">
                                  <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-[#A9C5DC]">
                                    <span>
                                      Rencontre · {preview.category} ({preview.status})
                                    </span>
                                  </div>
                                  <div className="rounded-xl border border-[#A9C5DC]/14 bg-[#0A1633] p-2.5 space-y-1">
                                    <p className="text-[11px] text-[#D4AF37]">
                                      Bouteille d’origine :
                                    </p>
                                    <p className="text-white leading-relaxed">
                                      {preview.openingMessage}
                                    </p>
                                  </div>
                                  {preview.messages && preview.messages.length > 0 && (
                                    <div className="max-h-44 overflow-y-auto space-y-1.5 rounded-xl border border-[#A9C5DC]/12 bg-[#0A1633] p-2.5">
                                      <p className="text-[11px] text-[#A9C5DC]/75">
                                        Derniers messages ({preview.messages.length}) :
                                      </p>
                                      {preview.messages.map((m) => (
                                        <div
                                          key={m.id}
                                          className="text-[11px] leading-snug text-white/95"
                                        >
                                          <span className="font-semibold text-[#E5CA70]">
                                            {usersById[m.senderId]?.firstName ||
                                              m.senderId.slice(0, 6)}
                                            :{' '}
                                          </span>
                                          <span>{m.text}</span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                  <div className="flex flex-wrap gap-2">
                                    {preview.status === 'active' && (
                                      <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => void handleDeleteTargetContent(r)}
                                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-rose-500 px-3 text-xs font-semibold text-white hover:bg-rose-400 disabled:opacity-50"
                                      >
                                        <Lock className="h-3.5 w-3.5" />
                                        <span>Clôturer la rencontre</span>
                                      </button>
                                    )}
                                    {preview.participantA && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          void handleUserStatus(preview.participantA!, 'suspended')
                                        }
                                        className="min-h-[36px] rounded-xl border border-amber-400/35 px-2.5 text-[11px] text-amber-200 hover:bg-amber-500/15"
                                      >
                                        Suspendre{' '}
                                        {usersById[preview.participantA]?.firstName || 'A'}
                                      </button>
                                    )}
                                    {preview.participantB && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          void handleUserStatus(preview.participantB!, 'suspended')
                                        }
                                        className="min-h-[36px] rounded-xl border border-amber-400/35 px-2.5 text-[11px] text-amber-200 hover:bg-amber-500/15"
                                      >
                                        Suspendre{' '}
                                        {usersById[preview.participantB]?.firstName || 'B'}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              ) : (
                                <div className="space-y-2.5">
                                  <div className="rounded-xl border border-[#A9C5DC]/14 bg-[#0A1633] p-3 space-y-1">
                                    <p className="font-semibold text-white">
                                      {preview.firstName} · {preview.email}
                                    </p>
                                    <p className="text-[#A9C5DC]">
                                      {preview.country} · {preview.confession} · Statut :{' '}
                                      <span className="text-[#E5CA70]">
                                        {preview.status ? USER_STATUS_LABELS[preview.status] : '—'}
                                      </span>
                                    </p>
                                  </div>
                                  {preview.uid && (
                                    <div className="flex flex-wrap gap-2">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          void handleUserStatus(preview.uid!, 'available')
                                        }
                                        className="min-h-[34px] rounded-lg border border-emerald-400/30 px-2.5 text-emerald-200 hover:bg-emerald-500/15"
                                      >
                                        Activer
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          void handleUserStatus(preview.uid!, 'suspended')
                                        }
                                        className="min-h-[34px] rounded-lg border border-amber-400/30 px-2.5 text-amber-200 hover:bg-amber-500/15"
                                      >
                                        Suspendre
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          void handleUserStatus(preview.uid!, 'banned')
                                        }
                                        className="min-h-[34px] rounded-lg border border-rose-400/30 px-2.5 text-rose-200 hover:bg-rose-500/15"
                                      >
                                        Bannir
                                      </button>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Users */}
              <section className="rounded-3xl border border-[#A9C5DC]/16 bg-[#142B50]/70 p-4 sm:p-5 space-y-3 h-fit">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h2 className="font-display text-2xl text-white">
                    Comptes membres ({users.length})
                  </h2>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#A9C5DC]/60" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Prénom, e-mail, pays…"
                      className="w-full sm:w-52 min-h-[38px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] pl-8 pr-3 text-xs text-white placeholder-[#A9C5DC]/45 focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-2 max-h-[640px] overflow-y-auto pr-0.5">
                  {filteredUsers.map((u) => {
                    const isRestricted = u.status === 'suspended' || u.status === 'banned';
                    return (
                      <div
                        key={u.uid}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-2xl border border-[#A9C5DC]/12 bg-[#0A1633]/65 px-4 py-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white truncate">
                            {u.firstName} · {u.country}
                          </p>
                          <p className="text-[11px] text-[#A9C5DC]/75 truncate">{u.email}</p>
                          <p
                            className={`mt-0.5 text-[11px] font-medium truncate ${
                              isRestricted ? 'text-rose-300' : 'text-[#E5CA70]'
                            }`}
                          >
                            {isRestricted && (
                              <AlertTriangle className="inline h-3 w-3 mr-1 -mt-0.5" />
                            )}
                            {USER_STATUS_LABELS[u.status]}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => void handleUserStatus(u.uid, 'available')}
                            className="min-h-[34px] rounded-lg border border-emerald-400/30 px-2.5 text-emerald-200 hover:bg-emerald-500/15"
                          >
                            Actif
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleUserStatus(u.uid, 'suspended')}
                            className="min-h-[34px] rounded-lg border border-amber-400/30 px-2.5 text-amber-200 hover:bg-amber-500/15"
                          >
                            Suspendre
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleUserStatus(u.uid, 'banned')}
                            className="min-h-[34px] rounded-lg border border-rose-400/30 px-2.5 text-rose-200 hover:bg-rose-500/15"
                          >
                            Bannir
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {filteredUsers.length === 0 && (
                    <p className="py-6 text-center text-xs text-[#A9C5DC]/70">
                      Aucun compte ne correspond à cette recherche.
                    </p>
                  )}
                </div>
              </section>
            </div>
          )}
        </>
      )}

      {tab === 'bottles' && (
        <div className="space-y-6">
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              {
                label: 'Bouteilles voyagées en mer',
                val: bottleStats.total,
                desc: 'Total confié aux flots',
                icon: Waves,
                color: 'text-[#D4AF37]',
              },
              {
                label: 'En voyage en mer',
                val: bottleStats.waiting,
                desc: 'En attente d’un écho',
                icon: Compass,
                color: 'text-sky-300',
              },
              {
                label: 'Relations en cours (96h)',
                val: bottleStats.accepted,
                desc: 'Discussions ouvertes',
                icon: HeartHandshake,
                color: 'text-emerald-300',
              },
              {
                label: 'Clôturées / Reparties',
                val: bottleStats.closed,
                desc: 'Non retenues ou finies',
                icon: Clock,
                color: 'text-[#A9C5DC]',
              },
            ].map((s) => {
              const Icon = s.icon;
              return (
                <div
                  key={s.label}
                  className="rounded-2xl border border-[#A9C5DC]/16 bg-[#142B50]/65 p-4 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-[#A9C5DC] font-medium">{s.label}</p>
                    <Icon className={`h-4 w-4 ${s.color}`} />
                  </div>
                  <div className="mt-3">
                    <p className="font-display text-2xl sm:text-3xl font-semibold text-white">
                      {s.val}
                    </p>
                    <p className="text-[11px] text-[#A9C5DC]/70 mt-0.5">{s.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Privacy Notice Banner */}
          <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0A1633]/85 p-4 flex items-start gap-3 text-xs text-[#A9C5DC]">
            <Lock className="h-5 w-5 text-[#D4AF37] shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-semibold text-white">
                Supervision du flux & Confidentialité absolue des messages
              </p>
              <p className="leading-relaxed">
                Vous visualisez ici qui communique avec qui (expéditeur, destinataire, date de départ, statut de la relation),
                sans jamais afficher le contenu privé de la lettre ni les messages échangés.
              </p>
            </div>
          </div>

          {/* Filter Bar & Search */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#A9C5DC]/18 bg-[#0A1633]/70 p-1">
              {[
                { id: 'all', label: `Toutes (${bottleStats.total})` },
                { id: 'waiting', label: `En voyage (${bottleStats.waiting})` },
                { id: 'accepted', label: `En relation (${bottleStats.accepted})` },
                { id: 'declined', label: `Clôturées (${bottleStats.closed})` },
              ].map((f) => (
                <button
                  type="button"
                  key={f.id}
                  onClick={() => setBottlesFilter(f.id as typeof bottlesFilter)}
                  className={`min-h-[34px] rounded-xl px-3 text-xs font-medium transition ${
                    bottlesFilter === f.id
                      ? 'bg-[#D4AF37] text-[#0A1633] font-semibold shadow-sm'
                      : 'text-[#A9C5DC] hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative flex-1 sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A9C5DC]/60" />
              <input
                type="text"
                value={bottlesSearch}
                onChange={(e) => setBottlesSearch(e.target.value)}
                placeholder="Rechercher membre, email, ID…"
                className="w-full min-h-[40px] rounded-xl border border-[#A9C5DC]/20 bg-[#102244]/80 pl-9 pr-3 text-xs text-white placeholder-[#A9C5DC]/50 focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          {/* List of Bottles & Relations */}
          <div className="space-y-3.5">
            {bottlesLoading && bottles.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#A9C5DC]">
                <RefreshCw className="mx-auto h-6 w-6 text-[#D4AF37] animate-spin mb-2" />
                Chargement des bouteilles en mer…
              </div>
            ) : filteredBottles.length === 0 ? (
              <div className="rounded-2xl border border-[#A9C5DC]/16 bg-[#102244]/60 p-8 text-center text-sm text-[#A9C5DC]">
                Aucune bouteille ne correspond à ces critères.
              </div>
            ) : (
              filteredBottles.map((b) => {
                const sUser = usersById[b.senderId];
                const rUser = b.recipientId ? usersById[b.recipientId] : undefined;
                const isAccepted = b.status === 'accepted';
                const isWaiting = b.status === 'waiting';

                return (
                  <div
                    key={b.id}
                    className={`rounded-2xl border p-4 sm:p-5 transition shadow-sm ${
                      isAccepted
                        ? 'border-[#D4AF37]/35 bg-[#10264C]/80'
                        : isWaiting
                        ? 'border-sky-500/25 bg-[#0c1c38]/80'
                        : 'border-[#A9C5DC]/14 bg-[#0a1633]/60 opacity-80'
                    }`}
                  >
                    {/* Header bar of the bottle card */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#A9C5DC]/10 pb-3 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] text-[#A9C5DC]/80 font-semibold">
                          #{b.id.slice(0, 10)}
                        </span>
                        <span className="text-[#A9C5DC]/40">·</span>
                        <span className="font-semibold text-white">{b.category}</span>
                        <span className="text-[#A9C5DC]/40">·</span>
                        <span className="text-[#E5CA70]">
                          {b.targetGender === 'tous' ? 'Ouverte à tous' : 'Sexe opposé'}
                        </span>
                        {b.targetReason && (
                          <span className="hidden sm:inline text-[11px] text-[#A9C5DC]/70 italic">
                            ({b.targetReason})
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[#A9C5DC]/70">
                          {formatRelativeDate(b.createdAtMs)}
                        </span>
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                            isAccepted
                              ? 'bg-[#D4AF37]/20 text-[#E5CA70] border border-[#D4AF37]/30'
                              : isWaiting
                              ? 'bg-sky-500/20 text-sky-200 border border-sky-400/30'
                              : 'bg-white/5 text-[#A9C5DC] border border-white/10'
                          }`}
                        >
                          {isAccepted
                            ? '🤝 En relation (96h)'
                            : isWaiting
                            ? '🌊 En voyage en mer'
                            : '🔒 Clôturée / Repartie'}
                        </span>
                      </div>
                    </div>

                    {/* Who communicates with whom (Qui communique avec qui) */}
                    <div className="mt-3.5 grid grid-cols-1 md:grid-cols-11 gap-3 items-center">
                      {/* Sender Box */}
                      <div className="md:col-span-5 rounded-xl border border-[#A9C5DC]/14 bg-[#08132B]/80 p-3.5 flex items-start gap-3">
                        <div className="h-9 w-9 shrink-0 rounded-xl bg-[#142B50] flex items-center justify-center text-sm font-bold text-[#D4AF37] border border-[#D4AF37]/30">
                          {getGenderSymbol(b.senderGender) || '👤'}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                              Expéditeur (A lancé)
                            </p>
                            <span className="text-[10px] text-[#A9C5DC]/60">
                              {b.senderGender === 'homme' ? 'Homme ♂️' : 'Femme ♀️'}
                            </span>
                          </div>
                          <p className="font-medium text-white truncate text-sm mt-0.5">
                            {sUser?.firstName || 'Plume Anonyme'}
                            {sUser?.wallPseudo ? ` (@${sUser.wallPseudo})` : ''}
                          </p>
                          <p className="text-[11px] text-[#A9C5DC]/75 truncate">{sUser?.email || b.senderId}</p>
                          <p className="text-[10px] text-[#A9C5DC]/60 mt-0.5 truncate">
                            {sUser?.country || 'Pays non précisé'} · {b.confession || sUser?.confession || 'Confession libre'}
                          </p>
                        </div>
                      </div>

                      {/* Direction / Relationship indicator */}
                      <div className="md:col-span-1 flex flex-col items-center justify-center text-center py-1">
                        {isAccepted ? (
                          <div className="flex md:flex-col items-center gap-1 text-[#E5CA70]">
                            <HeartHandshake className="h-4 w-4 animate-pulse" />
                            <span className="text-[9px] font-bold uppercase tracking-wider">
                              En lien
                            </span>
                          </div>
                        ) : isWaiting ? (
                          <div className="flex md:flex-col items-center gap-1 text-sky-300">
                            <Waves className="h-4 w-4 animate-destina-float" />
                            <span className="text-[9px] uppercase tracking-wider">
                              Flotte
                            </span>
                          </div>
                        ) : (
                          <div className="flex md:flex-col items-center gap-1 text-[#A9C5DC]/60">
                            <Lock className="h-3.5 w-3.5" />
                            <span className="text-[9px] uppercase">Fin</span>
                          </div>
                        )}
                      </div>

                      {/* Recipient Box */}
                      <div className="md:col-span-5 rounded-xl border border-[#A9C5DC]/14 bg-[#08132B]/80 p-3.5 flex items-start gap-3">
                        <div className="h-9 w-9 shrink-0 rounded-xl bg-[#142B50] flex items-center justify-center text-sm font-bold text-[#E5CA70] border border-[#A9C5DC]/20">
                          {rUser ? getGenderSymbol(rUser.gender) : '🌊'}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A9C5DC]">
                              Destinataire (A ouvert)
                            </p>
                            {rUser?.gender && (
                              <span className="text-[10px] text-[#A9C5DC]/60">
                                {rUser.gender === 'homme' ? 'Homme ♂️' : 'Femme ♀️'}
                              </span>
                            )}
                          </div>
                          {isAccepted && rUser ? (
                            <>
                              <p className="font-medium text-white truncate text-sm mt-0.5">
                                {rUser.firstName}
                                {rUser.wallPseudo ? ` (@${rUser.wallPseudo})` : ''}
                              </p>
                              <p className="text-[11px] text-[#A9C5DC]/75 truncate">{rUser.email || b.recipientId}</p>
                              <p className="text-[10px] text-[#A9C5DC]/60 mt-0.5 truncate">
                                {rUser.country || 'Pays non précisé'} · {rUser.confession || 'Confession libre'}
                              </p>
                            </>
                          ) : isWaiting ? (
                            <p className="text-xs text-sky-200/80 italic mt-2">
                              En attente sur l’océan (aucun destinataire n’a encore ouvert)
                            </p>
                          ) : (
                            <p className="text-xs text-[#A9C5DC]/60 italic mt-2">
                              Non acceptée / retournée aux flots
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Encounter live status details & admin close action */}
                    {isAccepted && b.encounter && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#D4AF37]/20 pt-2.5 text-[11px] text-[#E5CA70]">
                        <span className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5" />
                          <span>
                            Rencontre anonyme : débutée {formatRelativeDate(b.encounter.startedAtMs)} · Dévoilement : {b.encounter.decisionA !== 'pending' || b.encounter.decisionB !== 'pending' ? 'Décision(s) en cours' : 'En cours'}
                          </span>
                        </span>
                        {b.encounter.status === 'active' && (
                          <button
                            type="button"
                            onClick={async () => {
                              if (confirm('Voulez-vous clôturer cette conversation par mesure de modération ?')) {
                                await closeEncounterAdmin(b.encounter!.id);
                                void loadBottles();
                                onNotify?.('Conversation clôturée par modération.');
                              }
                            }}
                            className="text-rose-300 hover:text-rose-200 underline text-[11px]"
                          >
                            Clôturer la conversation (Modération)
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {tab === 'bible' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateResource}
            className="lg:col-span-5 rounded-3xl border border-[#A9C5DC]/18 bg-[#142B50]/75 p-5 space-y-4 h-fit"
          >
            <div>
              <h2 className="font-display text-2xl text-white flex items-center gap-2">
                <Plus className="h-5 w-5 text-[#D4AF37]" />
                <span>Ajouter un contenu</span>
              </h2>
              <p className="mt-1 text-xs text-[#A9C5DC] leading-relaxed">
                Publiez uniquement des textes originaux, du domaine public ou avec autorisation explicite (pas de citations inventées ni d’extraits protégés sans licence).
              </p>
            </div>

            {resError && (
              <div className="rounded-xl border border-rose-400/35 bg-rose-500/15 p-3 text-xs text-rose-100">
                {resError}
              </div>
            )}
            {resMsg && (
              <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/15 p-3 text-xs text-emerald-100">
                {resMsg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1 text-xs text-[#A9C5DC]">
                <span>Type</span>
                <select
                  value={resType}
                  onChange={(e) => setResType(e.target.value as BibleResourceType)}
                  className="w-full min-h-[42px] rounded-xl border border-[#A9C5DC]/25 bg-[#0A1633] px-3 text-sm text-white"
                >
                  {(Object.keys(RESOURCE_TYPE_LABELS) as BibleResourceType[])
                    .filter((k) => k !== 'sabbath_lesson')
                    .map((k) => (
                      <option key={k} value={k}>
                        {RESOURCE_TYPE_LABELS[k]}
                      </option>
                    ))}
                </select>
              </label>

              <label className="block space-y-1 text-xs text-[#A9C5DC]">
                <span>Statut</span>
                <select
                  value={resStatus}
                  onChange={(e) => setResStatus(e.target.value as 'published' | 'draft')}
                  className="w-full min-h-[42px] rounded-xl border border-[#A9C5DC]/25 bg-[#0A1633] px-3 text-sm text-white"
                >
                  <option value="published">Publié</option>
                  <option value="draft">Brouillon</option>
                </select>
              </label>
            </div>

            <label className="block space-y-1 text-xs text-[#A9C5DC]">
              <span>
                {resType === 'daily_verse' ? 'Texte du verset' : 'Titre'} *
              </span>
              <input
                type="text"
                required
                value={resTitle}
                onChange={(e) => setResTitle(e.target.value)}
                maxLength={160}
                placeholder={
                  resType === 'daily_verse'
                    ? 'Ex. L’Éternel est mon berger…'
                    : 'Titre de la méditation ou étude'
                }
                className="w-full min-h-[42px] rounded-xl border border-[#A9C5DC]/25 bg-[#0A1633] px-3 text-sm text-white"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1 text-xs text-[#A9C5DC]">
                <span>Référence biblique</span>
                <input
                  type="text"
                  value={resRef}
                  onChange={(e) => setResRef(e.target.value)}
                  maxLength={120}
                  placeholder="Ex. Psaume 23:1"
                  className="w-full min-h-[42px] rounded-xl border border-[#A9C5DC]/25 bg-[#0A1633] px-3 text-sm text-white"
                />
              </label>

              <label className="block space-y-1 text-xs text-[#A9C5DC]">
                <span>Thème / catégorie</span>
                <input
                  type="text"
                  value={resTheme}
                  onChange={(e) => setResTheme(e.target.value)}
                  maxLength={80}
                  placeholder="Ex. Espérance, Sabbat"
                  className="w-full min-h-[42px] rounded-xl border border-[#A9C5DC]/25 bg-[#0A1633] px-3 text-sm text-white"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs text-[#A9C5DC]">
              <span>
                {resType === 'daily_verse'
                  ? 'Date (YYYY-MM-JJ, optionnel)'
                  : 'Sous-titre / source'}
              </span>
              <input
                type="text"
                value={resSubtitle}
                onChange={(e) => setResSubtitle(e.target.value)}
                maxLength={200}
                placeholder={
                  resType === 'daily_verse' ? '2026-12-16' : 'Source ou sous-titre'
                }
                className="w-full min-h-[42px] rounded-xl border border-[#A9C5DC]/25 bg-[#0A1633] px-3 text-sm text-white"
              />
            </label>

            <label className="block space-y-1 text-xs text-[#A9C5DC]">
              <span>Contenu principal *</span>
              <textarea
                required
                rows={4}
                value={resContent}
                onChange={(e) => setResContent(e.target.value)}
                maxLength={6000}
                placeholder="Méditation, explication, extrait autorisé ou résumé de la leçon…"
                className="w-full rounded-xl border border-[#A9C5DC]/25 bg-[#0A1633] px-3 py-2.5 text-sm text-white"
              />
            </label>

            <label className="block space-y-1 text-xs text-[#A9C5DC]">
              <span>Complément (prière, question de réflexion ou lien officiel)</span>
              <textarea
                rows={2}
                value={resExtra}
                onChange={(e) => setResExtra(e.target.value)}
                maxLength={2000}
                placeholder="Ex. Prière courte, question de réflexion, URL m.egwwritings.org…"
                className="w-full rounded-xl border border-[#A9C5DC]/25 bg-[#0A1633] px-3 py-2 text-sm text-white"
              />
            </label>

            <button
              type="submit"
              disabled={resSaving}
              className="w-full min-h-[46px] rounded-xl bg-[#D4AF37] px-4 text-sm font-semibold text-[#0A1633] transition hover:bg-[#E5CA70] disabled:opacity-50"
            >
              {resSaving ? 'Enregistrement…' : 'Enregistrer le contenu'}
            </button>
          </form>

          <section className="lg:col-span-7 rounded-3xl border border-[#A9C5DC]/18 bg-[#142B50]/70 p-5 space-y-3">
            <h2 className="font-display text-2xl text-white">
              Contenus enregistrés ({resources.length})
            </h2>
            {resLoading ? (
              <p className="text-xs text-[#A9C5DC]">Chargement…</p>
            ) : resources.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#A9C5DC]/80">
                Aucun contenu personnalisé ajouté. Les 28 études, 12 méditations, 8 plans et leçons intégrés restent actifs par défaut.
              </p>
            ) : (
              <div className="space-y-3">
                {resources.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-2xl border border-[#A9C5DC]/15 bg-[#0A1633]/65 p-4 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="text-[#D4AF37] font-medium">
                          {RESOURCE_TYPE_LABELS[r.type] || r.type}
                        </span>
                        <span className={r.status === 'published' ? 'text-emerald-300' : 'text-amber-300'}>
                          {r.status === 'published' ? 'Publié' : 'Brouillon'}
                        </span>
                        {r.reference && <span className="text-[#A9C5DC]">{r.reference}</span>}
                      </div>
                      <p className="text-sm font-medium text-white truncate">{r.title}</p>
                      <p className="text-xs text-[#A9C5DC] line-clamp-2">{r.content}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteResource(r.id)}
                      aria-label="Supprimer"
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-rose-400/25 text-rose-300 hover:bg-rose-500/15 shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
