import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  Layers,
  Lock,
  Megaphone,
  MessageCircle,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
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
  createAdminNoticeAdmin,
  deleteAdminNoticeAdmin,
  deleteBottleAdmin,
  deleteCommunityPost,
  deletePrayerRequestAdmin,
  deleteReportAdmin,
  fetchAdminActiveEncounters,
  fetchAdminBottlesOverview,
  fetchAdminNoticesAdmin,
  fetchAdminReports,
  fetchAdminReportTarget,
  fetchAdminUsers,
  fetchCommunityPosts,
  fetchPrayerRequests,
  moderateUserStatus,
  requeueDeclinedBottleAdmin,
  subscribeAdminUsers,
  updateReportStatus,
  type AdminReportTargetPreview,
} from '../services/destinaService';
import type { BibleResourceDoc, BibleResourceType } from '../types/bible';
import {
  BOTTLE_CATEGORIES,
  COMMUNITY_CATEGORIES,
  HOURS_168_MS,
  formatCountdownDuration,
  formatRelativeDate,
  getCountdownState,
  getGenderSymbol,
  PRAYER_CATEGORIES,
  USER_STATUS_LABELS,
  type AdminBottleOverview,
  type AdminNotice,
  type AdminNoticeCategory,
  type AdminNoticeScope,
  type CommunityCategory,
  type CommunityPost,
  type DestinaUser,
  type EncounterRecord,
  type PrayerCategory,
  type PrayerRequest,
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
  onEncounterClosedAdmin?: (encounterId: string) => void;
  onOpenReportsCountChange?: (openCount: number) => void;
  onNotify?: (text: string, tone?: 'gold' | 'info') => void;
}

type AdminTab = 'moderation' | 'bottles' | 'content' | 'notices' | 'bible';
type BottleGroupMode = 'by_user' | 'by_theme' | 'chronological';
type ContentSubTab = 'encounters' | 'community' | 'prayers';
type UserFilterStatus = 'all' | 'active' | 'restricted';

const NOTICE_CATEGORY_META: Record<
  AdminNoticeCategory,
  { label: string; badgeClass: string }
> = {
  announcement: {
    label: 'Annonce générale',
    badgeClass: 'border-[#D4AF37]/40 bg-[#D4AF37]/15 text-[#E5CA70]',
  },
  congratulation: {
    label: 'Félicitations',
    badgeClass: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
  },
  warning: {
    label: 'Avertissement',
    badgeClass: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
  },
};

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
  onEncounterClosedAdmin,
  onOpenReportsCountChange,
  onNotify,
}) => {
  const [tab, setTab] = useState<AdminTab>('bottles');
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [users, setUsers] = useState<DestinaUser[]>([]);
  const [bottles, setBottles] = useState<AdminBottleOverview[]>([]);
  const [bottlesLoading, setBottlesLoading] = useState(false);

  // Classification & Filtering for Bottles & Relations
  const [bottleGroupMode, setBottleGroupMode] = useState<BottleGroupMode>('by_user');
  const [bottlesStatusFilter, setBottlesStatusFilter] = useState<
    'all' | 'waiting' | 'accepted' | 'declined'
  >('all');
  const [bottlesThemeFilter, setBottlesThemeFilter] = useState<string>('all');
  const [bottlesUserFilter, setBottlesUserFilter] = useState<string>('all');
  const [bottlesSearch, setBottlesSearch] = useState('');
  const [expandedUserGroups, setExpandedUserGroups] = useState<Record<string, boolean>>({});
  const [expandedThemeGroups, setExpandedThemeGroups] = useState<Record<string, boolean>>({});

  const [confirmBottleAction, setConfirmBottleAction] = useState<{
    kind: 'close' | 'delete';
    id: string;
  } | null>(null);
  const [busyBottleId, setBusyBottleId] = useState<string | null>(null);
  const [requeuingAllDeclined, setRequeuingAllDeclined] = useState(false);

  // Content & Active Chats management state
  const [contentSubTab, setContentSubTab] = useState<ContentSubTab>('encounters');
  const [activeEncountersList, setActiveEncountersList] = useState<EncounterRecord[]>([]);
  const [wallPostsList, setWallPostsList] = useState<CommunityPost[]>([]);
  const [prayerList, setPrayerList] = useState<PrayerRequest[]>([]);
  const [contentLoading, setContentLoading] = useState(false);
  const [contentSearch, setContentSearch] = useState('');
  const [wallCategoryFilter, setWallCategoryFilter] = useState<'all' | CommunityCategory>('all');
  const [prayerCategoryFilter, setPrayerCategoryFilter] = useState<'all' | PrayerCategory>('all');
  const [confirmContentAction, setConfirmContentAction] = useState<{
    kind: 'encounter' | 'post' | 'prayer';
    id: string;
  } | null>(null);
  const [busyContentId, setBusyContentId] = useState<string | null>(null);

  // Moderation & Members state
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reportFilter, setReportFilter] = useState<'all' | ReportRecord['status']>('all');
  const [userSearch, setUserSearch] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState<UserFilterStatus>('all');
  const [expandedReportId, setExpandedReportId] = useState<string | null>(null);
  const [targetPreviews, setTargetPreviews] = useState<
    Record<string, AdminReportTargetPreview | undefined>
  >({});
  const [loadingPreviewId, setLoadingPreviewId] = useState<string | null>(null);
  const [busyReportId, setBusyReportId] = useState<string | null>(null);
  const [confirmReportDeleteId, setConfirmReportDeleteId] = useState<string | null>(null);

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
  const [resFilterType, setResFilterType] = useState<'all' | BibleResourceType>('all');
  const [confirmDeleteResId, setConfirmDeleteResId] = useState<string | null>(null);

  // Ephemeral admin notices state (Broadcast & Individual)
  const [noticesList, setNoticesList] = useState<AdminNotice[]>([]);
  const [noticesLoading, setNoticesLoading] = useState(false);
  const [noticeScope, setNoticeScope] = useState<AdminNoticeScope>('broadcast');
  const [noticeTargetUid, setNoticeTargetUid] = useState('');
  const [noticeCategory, setNoticeCategory] = useState<AdminNoticeCategory>('announcement');
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [noticeSending, setNoticeSending] = useState(false);
  const [noticeError, setNoticeError] = useState<string | null>(null);
  const [confirmDeleteNoticeId, setConfirmDeleteNoticeId] = useState<string | null>(null);

  // Live clock tick for countdown displays (every 30s)
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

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

  const loadContentAndChats = async () => {
    setContentLoading(true);
    try {
      const [encs, posts, prayers] = await Promise.all([
        fetchAdminActiveEncounters(),
        fetchCommunityPosts(),
        fetchPrayerRequests(),
      ]);
      setActiveEncountersList(encs);
      setWallPostsList(posts);
      setPrayerList(prayers);
    } catch (err) {
      onNotify?.(
        err instanceof Error
          ? err.message
          : 'Impossible de charger les contenus et discussions.',
        'info'
      );
    } finally {
      setContentLoading(false);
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

  const loadNotices = async () => {
    setNoticesLoading(true);
    try {
      const list = await fetchAdminNoticesAdmin();
      setNoticesList(list);
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : 'Impossible de charger les messages envoyés.',
        'info'
      );
    } finally {
      setNoticesLoading(false);
    }
  };

  useEffect(() => {
    void load();
    const unsubUsers = subscribeAdminUsers((liveUsers) => {
      setUsers(liveUsers);
    });
    return () => {
      unsubUsers();
    };
  }, []);

  useEffect(() => {
    if (tab === 'bottles') {
      void loadBottles();
    } else if (tab === 'content') {
      void loadContentAndChats();
    } else if (tab === 'notices') {
      void loadNotices();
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

  // Bottle stats per user for member directory & classification
  const userBottleCounts = useMemo(() => {
    const counts: Record<string, { sent: number; received: number; active: number }> = {};
    bottles.forEach((b) => {
      if (!counts[b.senderId]) counts[b.senderId] = { sent: 0, received: 0, active: 0 };
      counts[b.senderId].sent += 1;
      if (b.status === 'accepted') counts[b.senderId].active += 1;

      if (b.recipientId) {
        if (!counts[b.recipientId]) counts[b.recipientId] = { sent: 0, received: 0, active: 0 };
        counts[b.recipientId].received += 1;
        if (b.status === 'accepted') counts[b.recipientId].active += 1;
      }
    });
    return counts;
  }, [bottles]);

  const filteredReports = useMemo(() => {
    if (reportFilter === 'all') return reports;
    return reports.filter((r) => r.status === reportFilter);
  }, [reports, reportFilter]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users
      .filter((u) => {
        if (userStatusFilter === 'active') {
          return u.status !== 'suspended' && u.status !== 'banned';
        }
        if (userStatusFilter === 'restricted') {
          return u.status === 'suspended' || u.status === 'banned';
        }
        return true;
      })
      .filter((u) => {
        if (!q) return true;
        return (
          u.firstName.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.country.toLowerCase().includes(q) ||
          (u.wallPseudo || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.firstName.localeCompare(b.firstName, 'fr'));
  }, [users, userSearch, userStatusFilter]);

  const bottleStats = useMemo(() => {
    const total = bottles.length;
    const waiting = bottles.filter((b) => b.status === 'waiting').length;
    const accepted = bottles.filter((b) => b.status === 'accepted').length;
    const closed = bottles.filter((b) => b.status === 'declined' || b.status === 'expired').length;
    const requeueable = bottles.filter(
      (b) => (b.status === 'declined' || b.status === 'expired') && !b.encounter
    ).length;
    return { total, waiting, accepted, closed, requeueable };
  }, [bottles]);

  // Distinct themes and participants available in bottles for dropdown selectors
  const availableBottleThemes = useMemo(() => {
    const map = new Map<string, number>();
    BOTTLE_CATEGORIES.forEach((c) => map.set(c, 0));
    bottles.forEach((b) => {
      map.set(b.category, (map.get(b.category) || 0) + 1);
    });
    return Array.from(map.entries())
      .filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1]);
  }, [bottles]);

  const availableBottleUsers = useMemo(() => {
    const uidSet = new Set<string>();
    bottles.forEach((b) => {
      uidSet.add(b.senderId);
      if (b.recipientId) uidSet.add(b.recipientId);
    });
    return Array.from(uidSet)
      .map((uid) => ({
        uid,
        label: usersById[uid]
          ? `${usersById[uid].firstName}${usersById[uid].wallPseudo ? ` (@${usersById[uid].wallPseudo})` : ''}`
          : uid.slice(0, 10),
        total:
          (userBottleCounts[uid]?.sent || 0) + (userBottleCounts[uid]?.received || 0),
      }))
      .sort((a, b) => b.total - a.total || a.label.localeCompare(b.label, 'fr'));
  }, [bottles, usersById, userBottleCounts]);

  const filteredBottles = useMemo(() => {
    let list = bottles;
    if (bottlesStatusFilter === 'waiting') {
      list = list.filter((b) => b.status === 'waiting');
    } else if (bottlesStatusFilter === 'accepted') {
      list = list.filter((b) => b.status === 'accepted');
    } else if (bottlesStatusFilter === 'declined') {
      list = list.filter((b) => b.status === 'declined' || b.status === 'expired');
    }
    if (bottlesThemeFilter !== 'all') {
      list = list.filter((b) => b.category === bottlesThemeFilter);
    }
    if (bottlesUserFilter !== 'all') {
      list = list.filter(
        (b) => b.senderId === bottlesUserFilter || b.recipientId === bottlesUserFilter
      );
    }
    const q = bottlesSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter((b) => {
      const sUser = usersById[b.senderId];
      const rUser = b.recipientId ? usersById[b.recipientId] : undefined;
      return (
        b.id.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        (b.content || '').toLowerCase().includes(q) ||
        (sUser &&
          (sUser.firstName.toLowerCase().includes(q) ||
            sUser.email.toLowerCase().includes(q) ||
            (sUser.wallPseudo || '').toLowerCase().includes(q))) ||
        (rUser &&
          (rUser.firstName.toLowerCase().includes(q) ||
            rUser.email.toLowerCase().includes(q) ||
            (rUser.wallPseudo || '').toLowerCase().includes(q)))
      );
    });
  }, [
    bottles,
    bottlesStatusFilter,
    bottlesThemeFilter,
    bottlesUserFilter,
    bottlesSearch,
    usersById,
  ]);

  // Grouped by User (Par utilisateur)
  const bottlesGroupedByUser = useMemo(() => {
    const groups = new Map<
      string,
      {
        uid: string;
        user?: DestinaUser;
        items: Array<{ bottle: AdminBottleOverview; role: 'sender' | 'recipient' }>;
        sentCount: number;
        receivedCount: number;
        activeCount: number;
      }
    >();

    const ensureGroup = (uid: string) => {
      let g = groups.get(uid);
      if (!g) {
        g = {
          uid,
          user: usersById[uid],
          items: [],
          sentCount: 0,
          receivedCount: 0,
          activeCount: 0,
        };
        groups.set(uid, g);
      }
      return g;
    };

    filteredBottles.forEach((b) => {
      if (bottlesUserFilter === 'all' || bottlesUserFilter === b.senderId) {
        const sg = ensureGroup(b.senderId);
        sg.items.push({ bottle: b, role: 'sender' });
        sg.sentCount += 1;
        if (b.status === 'accepted') sg.activeCount += 1;
      }
      if (b.recipientId && (bottlesUserFilter === 'all' || bottlesUserFilter === b.recipientId)) {
        const rg = ensureGroup(b.recipientId);
        rg.items.push({ bottle: b, role: 'recipient' });
        rg.receivedCount += 1;
        if (b.status === 'accepted') rg.activeCount += 1;
      }
    });

    return Array.from(groups.values()).sort(
      (a, b) =>
        b.activeCount - a.activeCount ||
        b.items.length - a.items.length ||
        (a.user?.firstName || a.uid).localeCompare(b.user?.firstName || b.uid, 'fr')
    );
  }, [filteredBottles, bottlesUserFilter, usersById]);

  // Grouped by Theme (Par thème)
  const bottlesGroupedByTheme = useMemo(() => {
    const groups = new Map<
      string,
      {
        theme: string;
        items: AdminBottleOverview[];
        activeCount: number;
        waitingCount: number;
      }
    >();

    filteredBottles.forEach((b) => {
      const key = b.category || 'Autre';
      let g = groups.get(key);
      if (!g) {
        g = { theme: key, items: [], activeCount: 0, waitingCount: 0 };
        groups.set(key, g);
      }
      g.items.push(b);
      if (b.status === 'accepted') g.activeCount += 1;
      if (b.status === 'waiting') g.waitingCount += 1;
    });

    return Array.from(groups.values()).sort(
      (a, b) => b.activeCount - a.activeCount || b.items.length - a.items.length
    );
  }, [filteredBottles]);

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
      setConfirmReportDeleteId(null);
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
        onEncounterClosedAdmin?.(r.targetId);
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

  const handleCloseEncounterDirect = async (encounterId: string) => {
    setBusyBottleId(encounterId);
    setBusyContentId(encounterId);
    try {
      await closeEncounterAdmin(encounterId);
      setConfirmBottleAction(null);
      setConfirmContentAction(null);
      setActiveEncountersList((prev) => prev.filter((e) => e.id !== encounterId));
      onEncounterClosedAdmin?.(encounterId);
      void loadBottles();
      onNotify?.('Discussion interrompue par l’administration.');
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : 'Impossible d’interrompre cette discussion.',
        'info'
      );
    } finally {
      setBusyBottleId(null);
      setBusyContentId(null);
    }
  };

  const handleDeleteBottleDirect = async (b: AdminBottleOverview) => {
    setBusyBottleId(b.id);
    try {
      await deleteBottleAdmin(b.id, b.encounter?.id);
      setConfirmBottleAction(null);
      setBottles((prev) => prev.filter((item) => item.id !== b.id));
      if (b.encounter?.id) {
        setActiveEncountersList((prev) => prev.filter((e) => e.id !== b.encounter!.id));
        onEncounterClosedAdmin?.(b.encounter.id);
      }
      onNotify?.('Bouteille supprimée par l’administration.', 'info');
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : 'Impossible de supprimer cette bouteille.',
        'info'
      );
    } finally {
      setBusyBottleId(null);
    }
  };

  const handleRequeueBottleDirect = async (b: AdminBottleOverview) => {
    setBusyBottleId(b.id);
    try {
      await requeueDeclinedBottleAdmin(b.id);
      setBottles((prev) =>
        prev.map((item) =>
          item.id === b.id ? { ...item, status: 'waiting', recipientId: '' } : item
        )
      );
      onNotify?.('Bouteille renvoyée en mer avec succès.');
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : 'Impossible de renvoyer cette bouteille en mer.',
        'info'
      );
    } finally {
      setBusyBottleId(null);
    }
  };

  const handleRequeueAllDeclined = async () => {
    const targets = bottles.filter(
      (b) => (b.status === 'declined' || b.status === 'expired') && !b.encounter
    );
    if (targets.length === 0) return;
    setRequeuingAllDeclined(true);
    let successCount = 0;
    const restoredIds = new Set<string>();
    try {
      for (const b of targets) {
        try {
          await requeueDeclinedBottleAdmin(b.id);
          restoredIds.add(b.id);
          successCount += 1;
        } catch {
          // Continue processing remaining bottles
        }
      }
      if (restoredIds.size > 0) {
        setBottles((prev) =>
          prev.map((item) =>
            restoredIds.has(item.id) ? { ...item, status: 'waiting', recipientId: '' } : item
          )
        );
      }
      onNotify?.(
        successCount > 0
          ? `${successCount} bouteille${successCount > 1 ? 's' : ''} renvoyée${successCount > 1 ? 's' : ''} en mer.`
          : 'Aucune bouteille n’a pu être renvoyée en mer.',
        successCount > 0 ? 'gold' : 'info'
      );
    } finally {
      setRequeuingAllDeclined(false);
    }
  };

  const handleDeleteWallPostDirect = async (postId: string) => {
    setBusyContentId(postId);
    try {
      await deleteCommunityPost(postId);
      setConfirmContentAction(null);
      setWallPostsList((prev) => prev.filter((p) => p.id !== postId));
      onPostDeletedAdmin?.(postId);
      onNotify?.('Publication du mur supprimée.', 'info');
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : 'Impossible de supprimer cette publication.',
        'info'
      );
    } finally {
      setBusyContentId(null);
    }
  };

  const handleDeletePrayerDirect = async (requestId: string) => {
    setBusyContentId(requestId);
    try {
      await deletePrayerRequestAdmin(requestId);
      setConfirmContentAction(null);
      setPrayerList((prev) => prev.filter((r) => r.id !== requestId));
      onPrayerDeletedAdmin?.(requestId);
      onNotify?.('Sujet de prière supprimé.', 'info');
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : 'Impossible de supprimer cette prière.',
        'info'
      );
    } finally {
      setBusyContentId(null);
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
      setConfirmDeleteResId(null);
      setResources((prev) => prev.filter((r) => r.id !== id));
      onResourcesChanged?.();
    } catch (err) {
      setResError(err instanceof Error ? err.message : 'Impossible de supprimer ce contenu.');
    }
  };

  const handleCreateNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminUid) {
      setNoticeError('Identifiant administrateur manquant.');
      return;
    }
    setNoticeError(null);
    setNoticeSending(true);
    try {
      await createAdminNoticeAdmin(adminUid, {
        scope: noticeScope,
        targetUid: noticeScope === 'individual' ? noticeTargetUid : '',
        category: noticeCategory,
        title: noticeTitle,
        body: noticeBody,
      });
      setNoticeTitle('');
      setNoticeBody('');
      onNotify?.(
        noticeScope === 'broadcast'
          ? 'Message éphémère diffusé à tous les membres.'
          : 'Message éphémère individuel envoyé.'
      );
      await loadNotices();
    } catch (err) {
      setNoticeError(err instanceof Error ? err.message : 'Impossible d’envoyer ce message.');
    } finally {
      setNoticeSending(false);
    }
  };

  const handleDeleteNotice = async (noticeId: string) => {
    try {
      await deleteAdminNoticeAdmin(noticeId);
      setConfirmDeleteNoticeId(null);
      setNoticesList((prev) => prev.filter((n) => n.id !== noticeId));
      onNotify?.('Message supprimé.', 'info');
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : 'Impossible de supprimer ce message.',
        'info'
      );
    }
  };

  const formatAuthorLabel = (uid?: string, fallbackName?: string) => {
    if (!uid) return fallbackName || 'Inconnu';
    const found = usersById[uid];
    if (found) return `${found.firstName} (${found.email})`;
    return fallbackName ? `${fallbackName} · ${uid.slice(0, 8)}…` : uid;
  };

  const formatMemberShort = (uid?: string, fallback = 'Plume Anonyme') => {
    if (!uid) return fallback;
    const found = usersById[uid];
    if (!found) return `${fallback} · ${uid.slice(0, 6)}`;
    return `${found.firstName}${found.wallPseudo ? ` (@${found.wallPseudo})` : ''}`;
  };

  const openReportsCount = reports.filter((r) => r.status === 'open').length;

  const renderBottleStatusText = (b: AdminBottleOverview) => {
    if (b.status === 'accepted') {
      return <span className="text-emerald-300 font-medium">En relation</span>;
    }
    if (b.status === 'waiting') {
      return <span className="text-sky-300 font-medium">En mer (en attente)</span>;
    }
    if (b.status === 'declined') {
      return <span className="text-amber-300/85 font-medium">Refusée (hors mer)</span>;
    }
    return <span className="text-[#A9C5DC]/70">Clôturée / Expirée</span>;
  };

  // Reusable clean single-elevation bottle & relation row component
  const renderBottleCard = (
    b: AdminBottleOverview,
    options?: { perspectiveRole?: 'sender' | 'recipient'; hideThemeLabel?: boolean }
  ) => {
    const sUser = usersById[b.senderId];
    const rUser = b.recipientId ? usersById[b.recipientId] : undefined;
    const isAccepted = b.status === 'accepted';
    const isWaiting = b.status === 'waiting';

    return (
      <article
        key={`${options?.perspectiveRole || 'all'}-${b.id}`}
        className="rounded-xl border border-[#A9C5DC]/14 bg-[#0B1838]/85 p-4 transition-colors hover:border-[#A9C5DC]/28"
      >
        {/* Unboxed 1-line metadata bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs pb-2.5 border-b border-[#A9C5DC]/10">
          <div className="flex flex-wrap items-center gap-2 text-[#A9C5DC]">
            <span className="font-mono tabular-nums text-[11px] text-[#A9C5DC]/75">
              #{b.id.slice(0, 8)}
            </span>
            {!options?.hideThemeLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-white">{b.category}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="text-[#E5CA70]">
              {b.targetGender === 'tous' ? 'Ouverte à tous' : 'Sexe opposé'}
            </span>
            {options?.perspectiveRole && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-white/90 font-medium">
                  {options.perspectiveRole === 'sender' ? 'Lancée par ce membre' : 'Reçue par ce membre'}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2.5 tabular-nums">
            {renderBottleStatusText(b)}
            <span aria-hidden="true" className="text-[#A9C5DC]/35">
              ·
            </span>
            <span className="text-[#A9C5DC]/75">{formatRelativeDate(b.createdAtMs)}</span>
          </div>
        </div>

        {/* Clean 2-column Relation Row (Expéditeur -> Destinataire) without nested box clutter */}
        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="flex items-start gap-2.5 rounded-lg bg-[#08132B]/75 px-3 py-2.5 border border-[#A9C5DC]/10">
            <span className="text-base leading-none mt-0.5 shrink-0" aria-hidden="true">
              {getGenderSymbol(b.senderGender) || '👤'}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] text-[#D4AF37] font-medium">
                Expéditeur · {b.senderGender === 'homme' ? 'Homme' : 'Femme'}
              </p>
              <p className="text-sm font-medium text-white truncate mt-0.5">
                {formatMemberShort(b.senderId)}
              </p>
              <p className="text-[11px] text-[#A9C5DC]/75 truncate">
                {sUser?.email || b.senderId}
                {sUser?.country ? ` · ${sUser.country}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-lg bg-[#08132B]/75 px-3 py-2.5 border border-[#A9C5DC]/10">
            <span className="text-base leading-none mt-0.5 shrink-0" aria-hidden="true">
              {rUser ? getGenderSymbol(rUser.gender) : '🌊'}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] text-[#A9C5DC] font-medium">
                Destinataire{rUser?.gender ? ` · ${rUser.gender === 'homme' ? 'Homme' : 'Femme'}` : ''}
              </p>
              {isAccepted && rUser ? (
                <>
                  <p className="text-sm font-medium text-white truncate mt-0.5">
                    {formatMemberShort(b.recipientId)}
                  </p>
                  <p className="text-[11px] text-[#A9C5DC]/75 truncate">
                    {rUser.email || b.recipientId}
                    {rUser.country ? ` · ${rUser.country}` : ''}
                  </p>
                </>
              ) : isWaiting ? (
                <p className="text-xs text-sky-200/80 mt-1">En attente d’un lecteur sur l’océan</p>
              ) : (
                <p className="text-xs text-[#A9C5DC]/65 mt-1">Non acceptée / Clôturée</p>
              )}
            </div>
          </div>
        </div>

        {/* Bottle Content */}
        <div className="mt-2.5 rounded-lg bg-[#08132B]/90 border border-[#D4AF37]/18 px-3.5 py-2.5">
          <p className="text-[11px] text-[#D4AF37] font-medium mb-1">Contenu de la bouteille</p>
          <p className="text-xs text-white/95 leading-relaxed whitespace-pre-wrap break-words">
            {b.content ? `« ${b.content} »` : 'Contenu non renseigné'}
          </p>
        </div>

        {/* Live Countdown for Active Encounters */}
        {isAccepted && b.encounter && b.encounter.status === 'active' && (() => {
          const cycleStartMs =
            (b.encounter.round || 1) > 1
              ? Math.max(b.encounter.startedAtMs, b.encounter.endsAtMs - HOURS_168_MS)
              : b.encounter.startedAtMs;
          const cd = getCountdownState(
            cycleStartMs,
            b.encounter.endsAtMs,
            nowMs,
            b.encounter.revealOpensAtMs
          );
          return (
            <div className="mt-2.5 rounded-lg border border-emerald-400/25 bg-[#08132B]/95 px-3.5 py-2.5 space-y-1.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 tabular-nums">
                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-300">
                  <Clock className="h-3.5 w-3.5" />
                  <span>
                    Fin du délai ({cd.totalDays}j) : {formatCountdownDuration(cd.remainingMs)}
                  </span>
                </span>
                <span className="text-[11px] text-[#E5CA70]">
                  {cd.isExpired
                    ? 'Échéance atteinte'
                    : cd.isRevealWindow
                    ? 'Choix de dévoilement ouvert'
                    : `Choix dans ${formatCountdownDuration(cd.msUntilReveal)}`}
                </span>
              </div>
              <div className="h-1 w-full rounded-full bg-[#142B50] overflow-hidden">
                <div
                  className="h-full bg-[#D4AF37] transition-all duration-500"
                  style={{ width: `${cd.progressPct}%` }}
                />
              </div>
              <p className="text-[11px] text-[#A9C5DC]/80 tabular-nums">
                Jour {cd.dayNumber}/{cd.totalDays} · Cycle #{b.encounter.round || 1}
              </p>
            </div>
          );
        })()}

        {/* Footer Actions */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#A9C5DC]/10 text-xs">
          <div className="text-[11px] text-[#A9C5DC]/80 tabular-nums">
            {isAccepted && b.encounter ? (
              <span>
                Rencontre ouverte {formatRelativeDate(b.encounter.startedAtMs)} · Statut :{' '}
                <strong className="text-[#E5CA70]">
                  {b.encounter.status === 'active'
                    ? 'Active'
                    : b.encounter.status === 'revealed'
                    ? 'Révélée'
                    : 'Clôturée'}
                </strong>
              </span>
            ) : (
              <span>
                Confession : {b.confession || sUser?.confession || 'Libre'}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAccepted && b.encounter && b.encounter.status === 'active' && (
              confirmBottleAction?.kind === 'close' &&
              confirmBottleAction.id === b.encounter.id ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busyBottleId === b.encounter.id}
                    onClick={() => void handleCloseEncounterDirect(b.encounter!.id)}
                    className="min-h-[34px] rounded-lg bg-rose-500 px-3 text-xs font-semibold text-white hover:bg-rose-400 disabled:opacity-50 whitespace-nowrap"
                  >
                    Confirmer l’interruption
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmBottleAction(null)}
                    className="min-h-[34px] rounded-lg border border-[#A9C5DC]/25 px-2.5 text-xs text-[#A9C5DC] hover:text-white whitespace-nowrap"
                  >
                    Annuler
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmBottleAction({ kind: 'close', id: b.encounter!.id })}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-500/10 px-3 text-xs font-medium text-amber-200 hover:bg-amber-500/20 whitespace-nowrap"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Interrompre la discussion</span>
                </button>
              )
            )}

            {(b.status === 'declined' || b.status === 'expired') && !b.encounter && (
              <button
                type="button"
                disabled={busyBottleId === b.id}
                onClick={() => void handleRequeueBottleDirect(b)}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-sky-400/35 bg-sky-500/10 px-3 text-xs font-medium text-sky-200 hover:bg-sky-500/20 disabled:opacity-50 whitespace-nowrap"
              >
                <RotateCcw className={`h-3.5 w-3.5 ${busyBottleId === b.id ? 'animate-spin' : ''}`} />
                <span>Renvoyer à la mer</span>
              </button>
            )}

            {confirmBottleAction?.kind === 'delete' && confirmBottleAction.id === b.id ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={busyBottleId === b.id}
                  onClick={() => void handleDeleteBottleDirect(b)}
                  className="min-h-[34px] rounded-lg bg-rose-500 px-3 text-xs font-semibold text-white hover:bg-rose-400 disabled:opacity-50 whitespace-nowrap"
                >
                  Confirmer suppression
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmBottleAction(null)}
                  className="min-h-[34px] rounded-lg border border-[#A9C5DC]/25 px-2.5 text-xs text-[#A9C5DC] hover:text-white whitespace-nowrap"
                >
                  Annuler
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmBottleAction({ kind: 'delete', id: b.id })}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-rose-400/30 px-3 text-xs text-rose-300 hover:bg-rose-500/15 whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Supprimer</span>
              </button>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Clean Admin Top Bar */}
      <header className="space-y-4 border-b border-[#A9C5DC]/14 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              aria-label="Retour"
              className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-[#A9C5DC]/20 bg-[#0F2142]/70 text-[#A9C5DC] hover:text-white transition"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl text-white flex items-center gap-2 text-balance">
                <Shield className="h-5 w-5 text-[#D4AF37] shrink-0" />
                <span>Espace Administration</span>
              </h1>
              <p className="text-xs text-[#A9C5DC]">
                Supervision ordonnée · Relations, modération, publications et ressources bibliques
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              void load();
              if (tab === 'content') void loadContentAndChats();
              if (tab === 'notices') void loadNotices();
              if (tab === 'bible') void loadResources();
            }}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#A9C5DC]/20 bg-[#0F2142]/80 px-3.5 text-xs font-medium text-[#A9C5DC] hover:text-white whitespace-nowrap shrink-0 transition"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                loading || contentLoading || bottlesLoading || noticesLoading
                  ? 'animate-spin text-[#D4AF37]'
                  : ''
              }`}
            />
            <span>Actualiser</span>
          </button>
        </div>

        {/* Single-line Primary Navigation Tabs */}
        <nav
          aria-label="Sections d'administration"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar"
        >
          {(
            [
              {
                id: 'bottles',
                label: `Bouteilles & Relations (${bottleStats.total})`,
                icon: Waves,
              },
              {
                id: 'content',
                label: 'Mur, Prières & Chats',
                icon: MessageCircle,
              },
              {
                id: 'notices',
                label: 'Messages & Diffusion',
                icon: Megaphone,
              },
              {
                id: 'moderation',
                label:
                  openReportsCount > 0
                    ? `Signalements & Membres (${openReportsCount})`
                    : 'Signalements & Membres',
                icon: Shield,
              },
              {
                id: 'bible',
                label: 'Contenus Bible',
                icon: BookOpen,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 text-xs font-medium transition whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#D4AF37] text-[#0A1633] font-semibold'
                    : 'border border-[#A9C5DC]/16 bg-[#0F2142]/65 text-[#A9C5DC] hover:text-white hover:border-[#A9C5DC]/30'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Global Overview Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Membres inscrits', val: users.length },
          { label: 'Bouteilles en mer', val: bottleStats.waiting },
          { label: 'Relations actives', val: bottleStats.accepted },
          { label: 'Signalements ouverts', val: openReportsCount },
        ].map((metric) => (
          <div
            key={metric.label}
            className="rounded-xl border border-[#A9C5DC]/14 bg-[#0F2142]/65 px-4 py-3.5"
          >
            <p className="text-xs text-[#A9C5DC]">{metric.label}</p>
            <p className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-white tabular-nums">
              {metric.val}
            </p>
          </div>
        ))}
      </section>

      {error && (
        <div className="rounded-xl border border-rose-400/35 bg-rose-500/15 p-4 text-xs text-rose-100">
          {error}
        </div>
      )}

      {/* TAB 1: BOTTLES & RELATIONS (ORDERED BY USER / THEME / CHRONOLOGICAL) */}
      {tab === 'bottles' && (
        <div className="space-y-5">
          {/* Structured Classification & Filter Control Panel */}
          <section className="rounded-2xl border border-[#A9C5DC]/16 bg-[#0F2142]/75 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Grouping Mode Segmented Control */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-[#A9C5DC] mr-1">Classer par :</span>
                <div className="inline-flex items-center gap-1 rounded-xl border border-[#A9C5DC]/18 bg-[#0A1633]/80 p-1">
                  <button
                    type="button"
                    onClick={() => setBottleGroupMode('by_user')}
                    className={`inline-flex items-center gap-1.5 min-h-[34px] rounded-lg px-3 text-xs font-medium transition whitespace-nowrap ${
                      bottleGroupMode === 'by_user'
                        ? 'bg-[#D4AF37] text-[#0A1633] font-semibold'
                        : 'text-[#A9C5DC] hover:text-white'
                    }`}
                  >
                    <Users className="h-3.5 w-3.5" />
                    <span>Par utilisateur</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBottleGroupMode('by_theme')}
                    className={`inline-flex items-center gap-1.5 min-h-[34px] rounded-lg px-3 text-xs font-medium transition whitespace-nowrap ${
                      bottleGroupMode === 'by_theme'
                        ? 'bg-[#D4AF37] text-[#0A1633] font-semibold'
                        : 'text-[#A9C5DC] hover:text-white'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>Par thème</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBottleGroupMode('chronological')}
                    className={`inline-flex items-center gap-1.5 min-h-[34px] rounded-lg px-3 text-xs font-medium transition whitespace-nowrap ${
                      bottleGroupMode === 'chronological'
                        ? 'bg-[#D4AF37] text-[#0A1633] font-semibold'
                        : 'text-[#A9C5DC] hover:text-white'
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    <span>Chronologique</span>
                  </button>
                </div>
              </div>

              {/* Status Segmented Filter */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[#A9C5DC]/18 bg-[#0A1633]/80 p-1">
                  {[
                    { id: 'all', label: `Toutes (${bottleStats.total})` },
                    { id: 'accepted', label: `En relation (${bottleStats.accepted})` },
                    { id: 'waiting', label: `En mer (${bottleStats.waiting})` },
                    { id: 'declined', label: `Refusées / Clôturées (${bottleStats.closed})` },
                  ].map((f) => (
                    <button
                      type="button"
                      key={f.id}
                      onClick={() =>
                        setBottlesStatusFilter(f.id as typeof bottlesStatusFilter)
                      }
                      className={`min-h-[32px] rounded-lg px-2.5 text-xs font-medium transition whitespace-nowrap tabular-nums ${
                        bottlesStatusFilter === f.id
                          ? 'bg-[#1B3766] text-[#E5CA70] border border-[#D4AF37]/40'
                          : 'text-[#A9C5DC] hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {bottleStats.requeueable > 0 && (
                  <button
                    type="button"
                    disabled={requeuingAllDeclined}
                    onClick={() => void handleRequeueAllDeclined()}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/15 px-3.5 text-xs font-medium text-sky-200 hover:bg-sky-500/25 disabled:opacity-50 transition whitespace-nowrap tabular-nums"
                  >
                    <RotateCcw className={`h-3.5 w-3.5 ${requeuingAllDeclined ? 'animate-spin' : ''}`} />
                    <span>Renvoyer les refusées à la mer ({bottleStats.requeueable})</span>
                  </button>
                )}
              </div>
            </div>

            {/* Filter by Theme + Filter by User + Search */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#A9C5DC]/10">
              <label className="block space-y-1 text-xs text-[#A9C5DC]">
                <span>Filtrer par thème</span>
                <select
                  value={bottlesThemeFilter}
                  onChange={(e) => setBottlesThemeFilter(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                >
                  <option value="all">Tous les thèmes ({bottles.length})</option>
                  {availableBottleThemes.map(([theme, count]) => (
                    <option key={theme} value={theme}>
                      {theme} ({count})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1 text-xs text-[#A9C5DC]">
                <span>Filtrer par utilisateur</span>
                <select
                  value={bottlesUserFilter}
                  onChange={(e) => setBottlesUserFilter(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                >
                  <option value="all">Tous les membres ({availableBottleUsers.length})</option>
                  {availableBottleUsers.map((u) => (
                    <option key={u.uid} value={u.uid}>
                      {u.label} ({u.total})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1 text-xs text-[#A9C5DC]">
                <span>Recherche rapide</span>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#A9C5DC]/60" />
                  <input
                    type="text"
                    value={bottlesSearch}
                    onChange={(e) => setBottlesSearch(e.target.value)}
                    placeholder="Nom, e-mail, mot-clé, ID…"
                    className="w-full min-h-[40px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] pl-8 pr-3 text-xs text-white placeholder-[#A9C5DC]/45 focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </label>
            </div>
          </section>

          {/* Main Ordered Content Area */}
          {bottlesLoading && bottles.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#A9C5DC]">
              <RefreshCw className="mx-auto h-6 w-6 text-[#D4AF37] animate-spin mb-2" />
              Chargement des bouteilles et relations…
            </div>
          ) : filteredBottles.length === 0 ? (
            <div className="rounded-2xl border border-[#A9C5DC]/16 bg-[#0F2142]/60 p-8 text-center space-y-3">
              <p className="text-sm text-[#A9C5DC]">
                Aucune bouteille ou relation ne correspond à ces filtres.
              </p>
              {(bottlesStatusFilter !== 'all' ||
                bottlesThemeFilter !== 'all' ||
                bottlesUserFilter !== 'all' ||
                bottlesSearch) && (
                <button
                  type="button"
                  onClick={() => {
                    setBottlesStatusFilter('all');
                    setBottlesThemeFilter('all');
                    setBottlesUserFilter('all');
                    setBottlesSearch('');
                  }}
                  className="min-h-[36px] rounded-xl border border-[#D4AF37]/40 px-4 text-xs font-medium text-[#E5CA70] hover:bg-[#D4AF37]/15"
                >
                  Réinitialiser les filtres
                </button>
              )}
            </div>
          ) : bottleGroupMode === 'by_user' ? (
            /* GROUPED BY USER */
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#A9C5DC]">
                <span className="tabular-nums">
                  {bottlesGroupedByUser.length} utilisateur(s) · {filteredBottles.length} bouteille(s)
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const next: Record<string, boolean> = {};
                      bottlesGroupedByUser.forEach((g) => {
                        next[g.uid] = true;
                      });
                      setExpandedUserGroups(next);
                    }}
                    className="text-[#E5CA70] hover:underline"
                  >
                    Tout déplier
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpandedUserGroups({})}
                    className="text-[#A9C5DC] hover:text-white hover:underline"
                  >
                    Tout replier
                  </button>
                </div>
              </div>

              {bottlesGroupedByUser.map((group) => {
                const isExpanded =
                  expandedUserGroups[group.uid] ??
                  (bottlesUserFilter !== 'all' || bottlesGroupedByUser.length <= 2);
                const u = group.user;
                return (
                  <section
                    key={group.uid}
                    className="rounded-2xl border border-[#A9C5DC]/16 bg-[#0F2142]/75 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedUserGroups((prev) => ({
                          ...prev,
                          [group.uid]: !isExpanded,
                        }))
                      }
                      className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 sm:px-5 py-3.5 text-left hover:bg-[#142B50]/65 transition"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4 text-[#D4AF37] shrink-0" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-[#A9C5DC] shrink-0" />
                        )}
                        <span className="text-base shrink-0" aria-hidden="true">
                          {getGenderSymbol(u?.gender) || '👤'}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">
                            {u?.firstName || 'Membre'}
                            {u?.wallPseudo ? ` (@${u.wallPseudo})` : ''}
                          </p>
                          <p className="text-xs text-[#A9C5DC]/75 truncate">
                            {u?.email || group.uid}
                            {u?.country ? ` · ${u.country}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums pl-7 sm:pl-0 shrink-0">
                        <span className="text-[#D4AF37] font-medium">
                          {group.sentCount} lancée{group.sentCount > 1 ? 's' : ''}
                        </span>
                        <span aria-hidden="true" className="text-[#A9C5DC]/35">
                          ·
                        </span>
                        <span className="text-[#A9C5DC]">
                          {group.receivedCount} reçue{group.receivedCount > 1 ? 's' : ''}
                        </span>
                        {group.activeCount > 0 && (
                          <>
                            <span aria-hidden="true" className="text-[#A9C5DC]/35">
                              ·
                            </span>
                            <span className="text-emerald-300 font-semibold">
                              {group.activeCount} active{group.activeCount > 1 ? 's' : ''}
                            </span>
                          </>
                        )}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="border-t border-[#A9C5DC]/12 p-4 space-y-3 bg-[#0A1633]/40">
                        {group.items.map(({ bottle, role }) =>
                          renderBottleCard(bottle, { perspectiveRole: role })
                        )}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          ) : bottleGroupMode === 'by_theme' ? (
            /* GROUPED BY THEME */
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#A9C5DC]">
                <span className="tabular-nums">
                  {bottlesGroupedByTheme.length} thème(s) · {filteredBottles.length} bouteille(s)
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const next: Record<string, boolean> = {};
                      bottlesGroupedByTheme.forEach((g) => {
                        next[g.theme] = true;
                      });
                      setExpandedThemeGroups(next);
                    }}
                    className="text-[#E5CA70] hover:underline"
                  >
                    Tout déplier
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpandedThemeGroups({})}
                    className="text-[#A9C5DC] hover:text-white hover:underline"
                  >
                    Tout replier
                  </button>
                </div>
              </div>

              {bottlesGroupedByTheme.map((group) => {
                const isExpanded =
                  expandedThemeGroups[group.theme] ??
                  (bottlesThemeFilter !== 'all' || bottlesGroupedByTheme.length <= 2);
                return (
                  <section
                    key={group.theme}
                    className="rounded-2xl border border-[#A9C5DC]/16 bg-[#0F2142]/75 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedThemeGroups((prev) => ({
                          ...prev,
                          [group.theme]: !isExpanded,
                        }))
                      }
                      className="w-full flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3.5 text-left hover:bg-[#142B50]/65 transition"
                    >
                      <div className="flex items-center gap-2.5">
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4 text-[#D4AF37] shrink-0" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-[#A9C5DC] shrink-0" />
                        )}
                        <span className="font-display text-lg text-white font-medium">
                          {group.theme}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-xs tabular-nums">
                        <span className="text-white font-semibold">
                          {group.items.length} bouteille{group.items.length > 1 ? 's' : ''}
                        </span>
                        {group.activeCount > 0 && (
                          <>
                            <span aria-hidden="true" className="text-[#A9C5DC]/35">
                              ·
                            </span>
                            <span className="text-emerald-300">
                              {group.activeCount} en relation
                            </span>
                          </>
                        )}
                        {group.waitingCount > 0 && (
                          <>
                            <span aria-hidden="true" className="text-[#A9C5DC]/35">
                              ·
                            </span>
                            <span className="text-sky-300">{group.waitingCount} en mer</span>
                          </>
                        )}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="border-t border-[#A9C5DC]/12 p-4 space-y-3 bg-[#0A1633]/40">
                        {group.items.map((bottle) =>
                          renderBottleCard(bottle, { hideThemeLabel: true })
                        )}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          ) : (
            /* CHRONOLOGICAL FLAT STREAM */
            <div className="space-y-3">
              <p className="px-1 text-xs text-[#A9C5DC] tabular-nums">
                {filteredBottles.length} bouteille(s) classée(s) du plus récent au plus ancien
              </p>
              {filteredBottles.map((b) => renderBottleCard(b))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MUR, PRIÈRES & CHATS (WITH CLEAN SUB-NAVIGATION) */}
      {tab === 'content' && (
        <div className="space-y-5">
          {/* Sub-navigation & Search */}
          <div className="rounded-2xl border border-[#A9C5DC]/16 bg-[#0F2142]/75 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#A9C5DC]/18 bg-[#0A1633]/80 p-1">
              {[
                {
                  id: 'encounters',
                  label: `Discussions en cours (${activeEncountersList.length})`,
                },
                {
                  id: 'community',
                  label: `Mur communautaire (${wallPostsList.length || totalCommunityPosts})`,
                },
                {
                  id: 'prayers',
                  label: `Mur de prière (${prayerList.length || totalPrayerRequests})`,
                },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setContentSubTab(s.id as ContentSubTab)}
                  className={`min-h-[34px] rounded-lg px-3 text-xs font-medium transition whitespace-nowrap tabular-nums ${
                    contentSubTab === s.id
                      ? 'bg-[#D4AF37] text-[#0A1633] font-semibold'
                      : 'text-[#A9C5DC] hover:text-white'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {contentSubTab === 'community' && (
                <select
                  value={wallCategoryFilter}
                  onChange={(e) =>
                    setWallCategoryFilter(e.target.value as 'all' | CommunityCategory)
                  }
                  className="min-h-[38px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                >
                  <option value="all">Tous les thèmes</option>
                  {COMMUNITY_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              )}

              {contentSubTab === 'prayers' && (
                <select
                  value={prayerCategoryFilter}
                  onChange={(e) =>
                    setPrayerCategoryFilter(e.target.value as 'all' | PrayerCategory)
                  }
                  className="min-h-[38px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                >
                  <option value="all">Toutes catégories</option>
                  {PRAYER_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              )}

              <div className="relative flex-1 sm:w-60">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#A9C5DC]/60" />
                <input
                  type="text"
                  value={contentSearch}
                  onChange={(e) => setContentSearch(e.target.value)}
                  placeholder="Filtrer auteur, titre, texte…"
                  className="w-full min-h-[38px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] pl-8 pr-3 text-xs text-white placeholder-[#A9C5DC]/45 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {contentLoading ? (
            <div className="py-12 text-center text-sm text-[#A9C5DC]">
              <RefreshCw className="mx-auto h-6 w-6 text-[#D4AF37] animate-spin mb-2" />
              Chargement des données…
            </div>
          ) : contentSubTab === 'encounters' ? (
            <div className="space-y-3">
              {activeEncountersList.length === 0 ? (
                <div className="rounded-2xl border border-[#A9C5DC]/16 bg-[#0F2142]/60 p-8 text-center text-sm text-[#A9C5DC]">
                  Aucune discussion active actuellement.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {activeEncountersList
                    .filter((enc) => {
                      const q = contentSearch.trim().toLowerCase();
                      if (!q) return true;
                      const uA = usersById[enc.participantA];
                      const uB = usersById[enc.participantB];
                      return (
                        enc.openingMessage.toLowerCase().includes(q) ||
                        enc.category.toLowerCase().includes(q) ||
                        (uA?.firstName || '').toLowerCase().includes(q) ||
                        (uB?.firstName || '').toLowerCase().includes(q)
                      );
                    })
                    .map((enc) => {
                      const uA = usersById[enc.participantA];
                      const uB = usersById[enc.participantB];
                      const cycleStartMs =
                        (enc.round || 1) > 1
                          ? Math.max(enc.startedAtMs, enc.endsAtMs - HOURS_168_MS)
                          : enc.startedAtMs;
                      const cd = getCountdownState(
                        cycleStartMs,
                        enc.endsAtMs,
                        nowMs,
                        enc.revealOpensAtMs
                      );
                      return (
                        <article
                          key={enc.id}
                          className="rounded-xl border border-[#A9C5DC]/16 bg-[#0F2142]/75 p-4 space-y-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2 text-[#A9C5DC] tabular-nums">
                            <span className="font-semibold text-[#D4AF37]">
                              {enc.category} · Cycle #{enc.round || 1}
                            </span>
                            <span>Débutée {formatRelativeDate(enc.startedAtMs)}</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-sm text-white font-medium">
                            <span>
                              {getGenderSymbol(uA?.gender)} {uA ? uA.firstName : enc.participantA.slice(0, 8)}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5 text-[#D4AF37]" />
                            <span>
                              {getGenderSymbol(uB?.gender)} {uB ? uB.firstName : enc.participantB.slice(0, 8)}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#A9C5DC]/75 truncate">
                            {uA?.email || enc.participantA} · {uB?.email || enc.participantB}
                          </p>
                          <div className="rounded-lg border border-emerald-400/25 bg-[#08132B]/90 px-3 py-2 space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 tabular-nums">
                              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-300">
                                <Clock className="h-3.5 w-3.5" />
                                <span>Fin du délai : {formatCountdownDuration(cd.remainingMs)}</span>
                              </span>
                              <span className="text-[11px] text-[#E5CA70]">
                                {cd.isExpired
                                  ? 'Temps écoulé'
                                  : cd.isRevealWindow
                                  ? 'Dévoilement ouvert'
                                  : `Dévoilement dans ${formatCountdownDuration(cd.msUntilReveal)}`}
                              </span>
                            </div>
                            <div className="h-1 w-full rounded-full bg-[#142B50] overflow-hidden">
                              <div
                                className="h-full bg-[#D4AF37] transition-all duration-500"
                                style={{ width: `${cd.progressPct}%` }}
                              />
                            </div>
                            <p className="text-[11px] text-[#A9C5DC]/80 tabular-nums">
                              Jour {cd.dayNumber}/{cd.totalDays}
                            </p>
                          </div>
                          <p className="rounded-lg border border-[#A9C5DC]/12 bg-[#08132B] p-3 text-white/90 leading-relaxed line-clamp-3">
                            « {enc.openingMessage} »
                          </p>
                          <div className="flex justify-end pt-1">
                            {confirmContentAction?.kind === 'encounter' &&
                            confirmContentAction.id === enc.id ? (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={busyContentId === enc.id}
                                  onClick={() => void handleCloseEncounterDirect(enc.id)}
                                  className="min-h-[34px] rounded-lg bg-rose-500 px-3 font-semibold text-white hover:bg-rose-400 disabled:opacity-50"
                                >
                                  Confirmer l’interruption
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmContentAction(null)}
                                  className="min-h-[34px] rounded-lg border border-[#A9C5DC]/25 px-2.5 text-[#A9C5DC]"
                                >
                                  Annuler
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmContentAction({ kind: 'encounter', id: enc.id })
                                }
                                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-rose-400/35 bg-rose-500/10 px-3 font-medium text-rose-200 hover:bg-rose-500/20"
                              >
                                <Lock className="h-3.5 w-3.5" />
                                <span>Interrompre cette discussion</span>
                              </button>
                            )}
                          </div>
                        </article>
                      );
                    })}
                </div>
              )}
            </div>
          ) : contentSubTab === 'community' ? (
            <div className="space-y-3">
              {wallPostsList
                .filter((p) => wallCategoryFilter === 'all' || p.category === wallCategoryFilter)
                .filter((p) => {
                  const q = contentSearch.trim().toLowerCase();
                  if (!q) return true;
                  const author = formatAuthorLabel(p.authorId, p.authorPseudo).toLowerCase();
                  return (
                    p.content.toLowerCase().includes(q) ||
                    p.category.toLowerCase().includes(q) ||
                    author.includes(q)
                  );
                })
                .map((p) => (
                  <article
                    key={p.id}
                    className="rounded-xl border border-[#A9C5DC]/16 bg-[#0F2142]/75 p-4 space-y-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[#A9C5DC] tabular-nums">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[#D4AF37]">{p.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-white">
                          {formatAuthorLabel(p.authorId, p.authorPseudo)}
                        </span>
                      </div>
                      <span>
                        {p.reactionCount} réactions · {p.commentCount} comm. ·{' '}
                        {formatRelativeDate(p.createdAtMs)}
                      </span>
                    </div>

                    <p className="text-sm text-white/95 leading-relaxed whitespace-pre-wrap">
                      {p.content}
                    </p>

                    <div className="flex justify-end pt-1">
                      {confirmContentAction?.kind === 'post' &&
                      confirmContentAction.id === p.id ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyContentId === p.id}
                            onClick={() => void handleDeleteWallPostDirect(p.id)}
                            className="min-h-[34px] rounded-lg bg-rose-500 px-3 font-semibold text-white hover:bg-rose-400 disabled:opacity-50"
                          >
                            Confirmer suppression
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmContentAction(null)}
                            className="min-h-[34px] rounded-lg border border-[#A9C5DC]/25 px-2.5 text-[#A9C5DC]"
                          >
                            Annuler
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmContentAction({ kind: 'post', id: p.id })}
                          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-rose-400/30 px-3 text-rose-300 hover:bg-rose-500/15"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Supprimer la publication</span>
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              {wallPostsList.length === 0 && (
                <div className="rounded-2xl border border-[#A9C5DC]/16 bg-[#0F2142]/60 p-8 text-center text-sm text-[#A9C5DC]">
                  Aucune publication enregistrée.
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {prayerList
                .filter((r) => prayerCategoryFilter === 'all' || r.category === prayerCategoryFilter)
                .filter((r) => {
                  const q = contentSearch.trim().toLowerCase();
                  if (!q) return true;
                  const author = formatAuthorLabel(r.authorId, r.displayName).toLowerCase();
                  return (
                    r.title.toLowerCase().includes(q) ||
                    r.content.toLowerCase().includes(q) ||
                    r.category.toLowerCase().includes(q) ||
                    author.includes(q)
                  );
                })
                .map((r) => (
                  <article
                    key={r.id}
                    className="rounded-xl border border-[#A9C5DC]/16 bg-[#0F2142]/75 p-4 space-y-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[#A9C5DC] tabular-nums">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[#D4AF37]">{r.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-white">
                          {formatAuthorLabel(r.authorId, r.displayName)}
                        </span>
                      </div>
                      <span>
                        {r.prayerCount} prières · {r.commentCount} comm. ·{' '}
                        {formatRelativeDate(r.createdAtMs)}
                      </span>
                    </div>

                    {r.title && (
                      <p className="text-sm font-semibold text-[#E5CA70]">{r.title}</p>
                    )}
                    <p className="text-sm text-white/95 leading-relaxed whitespace-pre-wrap">
                      {r.content}
                    </p>

                    <div className="flex justify-end pt-1">
                      {confirmContentAction?.kind === 'prayer' &&
                      confirmContentAction.id === r.id ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyContentId === r.id}
                            onClick={() => void handleDeletePrayerDirect(r.id)}
                            className="min-h-[34px] rounded-lg bg-rose-500 px-3 font-semibold text-white hover:bg-rose-400 disabled:opacity-50"
                          >
                            Confirmer suppression
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmContentAction(null)}
                            className="min-h-[34px] rounded-lg border border-[#A9C5DC]/25 px-2.5 text-[#A9C5DC]"
                          >
                            Annuler
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmContentAction({ kind: 'prayer', id: r.id })}
                          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-rose-400/30 px-3 text-rose-300 hover:bg-rose-500/15"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Supprimer la prière</span>
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              {prayerList.length === 0 && (
                <div className="rounded-2xl border border-[#A9C5DC]/16 bg-[#0F2142]/60 p-8 text-center text-sm text-[#A9C5DC]">
                  Aucune demande de prière enregistrée.
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SIGNALEMENTS & MEMBRES */}
      {tab === 'moderation' && (
        <>
          {loading ? (
            <p className="text-sm text-[#A9C5DC]">Chargement des signalements et comptes…</p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Reports Queue */}
              <section className="lg:col-span-6 rounded-2xl border border-[#A9C5DC]/16 bg-[#0F2142]/75 p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-xl text-white">Signalements & Retours</h2>
                  <div className="flex flex-wrap gap-1 rounded-xl border border-[#A9C5DC]/18 bg-[#0A1633]/80 p-1">
                    {(
                      [
                        { id: 'all', label: `Tous (${reports.length})` },
                        { id: 'open', label: `Ouverts (${openReportsCount})` },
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
                        className={`min-h-[30px] rounded-lg px-2.5 text-[11px] font-medium transition tabular-nums ${
                          reportFilter === f.id
                            ? 'bg-[#D4AF37] text-[#0A1633] font-semibold'
                            : 'text-[#A9C5DC] hover:text-white'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredReports.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#A9C5DC]/75">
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
                        <article
                          key={r.id}
                          className="rounded-xl border border-[#A9C5DC]/14 bg-[#0A1633]/75 p-4 space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[#D4AF37]">
                              {REPORT_TYPE_LABELS[r.targetType] || r.targetType}
                            </span>
                            <div className="flex items-center gap-2 text-[11px] text-[#A9C5DC]/80 tabular-nums">
                              <span>{formatRelativeDate(r.createdAtMs)}</span>
                              {confirmReportDeleteId === r.id ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleDeleteReport(r.id)}
                                    className="rounded bg-rose-500 px-2 py-0.5 text-[11px] font-semibold text-white"
                                  >
                                    Supprimer
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmReportDeleteId(null)}
                                    className="text-[#A9C5DC] hover:text-white"
                                  >
                                    Annuler
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setConfirmReportDeleteId(r.id)}
                                  aria-label="Supprimer le ticket"
                                  className="p-1 rounded-lg text-[#A9C5DC]/60 hover:bg-rose-500/15 hover:text-rose-300"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          <p className="text-sm font-semibold text-white">{r.reason}</p>
                          {r.details && (
                            <p className="text-xs text-[#A9C5DC] leading-relaxed whitespace-pre-wrap">
                              {r.details}
                            </p>
                          )}

                          <p className="text-[11px] text-[#A9C5DC]/75">
                            Envoyé par :{' '}
                            {reporter
                              ? `${reporter.firstName} (${reporter.email})`
                              : r.reporterId}
                          </p>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => void handleInspectReport(r)}
                              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/12 px-3 text-xs font-semibold text-[#E5CA70] hover:bg-[#D4AF37]/20"
                            >
                              {isExpanded ? (
                                <EyeOff className="h-3.5 w-3.5" />
                              ) : (
                                <Eye className="h-3.5 w-3.5" />
                              )}
                              <span>
                                {isExpanded ? 'Masquer' : 'Voir le contenu & agir'}
                              </span>
                            </button>

                            <div className="flex items-center gap-1">
                              {(['open', 'reviewed', 'resolved'] as ReportRecord['status'][]).map(
                                (st) => (
                                  <button
                                    key={st}
                                    type="button"
                                    onClick={() => void handleReportStatus(r.id, st)}
                                    className={`min-h-[30px] rounded-lg px-2 text-[11px] border transition ${
                                      r.status === st
                                        ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E5CA70] font-semibold'
                                        : 'border-[#A9C5DC]/18 text-[#A9C5DC] hover:text-white'
                                    }`}
                                  >
                                    {REPORT_STATUS_LABELS[st]}
                                  </button>
                                )
                              )}
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="mt-2 rounded-xl border border-[#D4AF37]/25 bg-[#08132B]/90 p-3.5 space-y-3 text-xs">
                              {isLoadingPreview ? (
                                <p className="text-[#A9C5DC]">Chargement du contenu signalé…</p>
                              ) : !preview || !preview.exists ? (
                                <div className="flex items-center justify-between gap-2 text-[#A9C5DC]/85">
                                  <span className="inline-flex items-center gap-1.5">
                                    <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />
                                    Ce contenu a déjà été supprimé.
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
                                  <p className="rounded-lg border border-[#A9C5DC]/14 bg-[#0A1633] p-3 text-white leading-relaxed whitespace-pre-wrap">
                                    {preview.content}
                                  </p>
                                  <div className="flex flex-wrap gap-2">
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => void handleDeleteTargetContent(r)}
                                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-rose-500 px-3 text-xs font-semibold text-white hover:bg-rose-400 disabled:opacity-50"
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
                                          className="min-h-[34px] rounded-lg border border-amber-400/35 px-3 text-amber-200 hover:bg-amber-500/15"
                                        >
                                          Suspendre auteur
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void handleUserStatus(preview.authorId!, 'banned')
                                          }
                                          className="min-h-[34px] rounded-lg border border-rose-400/35 px-3 text-rose-200 hover:bg-rose-500/15"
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
                                  <div className="rounded-lg border border-[#A9C5DC]/14 bg-[#0A1633] p-3 space-y-1">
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
                                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-rose-500 px-3 text-xs font-semibold text-white hover:bg-rose-400 disabled:opacity-50"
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
                                          className="min-h-[34px] rounded-lg border border-amber-400/35 px-3 text-amber-200 hover:bg-amber-500/15"
                                        >
                                          Suspendre auteur
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void handleUserStatus(preview.authorId!, 'banned')
                                          }
                                          className="min-h-[34px] rounded-lg border border-rose-400/35 px-3 text-rose-200 hover:bg-rose-500/15"
                                        >
                                          Bannir auteur
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </div>
                              ) : preview.kind === 'encounter' ? (
                                <div className="space-y-2.5">
                                  <div className="text-[11px] text-[#A9C5DC]">
                                    Rencontre · {preview.category} · {preview.status}
                                  </div>
                                  <div className="rounded-lg border border-[#A9C5DC]/14 bg-[#0A1633] p-2.5 space-y-1">
                                    <p className="text-[11px] text-[#D4AF37]">
                                      Bouteille d’origine :
                                    </p>
                                    <p className="text-white leading-relaxed">
                                      {preview.openingMessage}
                                    </p>
                                  </div>
                                  {preview.messages && preview.messages.length > 0 && (
                                    <div className="max-h-40 overflow-y-auto space-y-1.5 rounded-lg border border-[#A9C5DC]/12 bg-[#0A1633] p-2.5">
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
                                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-rose-500 px-3 text-xs font-semibold text-white hover:bg-rose-400 disabled:opacity-50"
                                      >
                                        <Lock className="h-3.5 w-3.5" />
                                        <span>Interrompre la rencontre</span>
                                      </button>
                                    )}
                                    {preview.participantA && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          void handleUserStatus(preview.participantA!, 'suspended')
                                        }
                                        className="min-h-[34px] rounded-lg border border-amber-400/35 px-2.5 text-[11px] text-amber-200 hover:bg-amber-500/15"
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
                                        className="min-h-[34px] rounded-lg border border-amber-400/35 px-2.5 text-[11px] text-amber-200 hover:bg-amber-500/15"
                                      >
                                        Suspendre{' '}
                                        {usersById[preview.participantB]?.firstName || 'B'}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              ) : (
                                <div className="space-y-2.5">
                                  <div className="rounded-lg border border-[#A9C5DC]/14 bg-[#0A1633] p-3 space-y-1">
                                    <p className="font-semibold text-white">
                                      {preview.firstName} · {preview.email}
                                    </p>
                                    <p className="text-[#A9C5DC]">
                                      {preview.country} · {preview.confession} ·{' '}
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
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Ordered Members Directory */}
              <section className="lg:col-span-6 rounded-2xl border border-[#A9C5DC]/16 bg-[#0F2142]/75 p-4 sm:p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h2 className="font-display text-xl text-white tabular-nums">
                    Répertoire membres ({filteredUsers.length})
                  </h2>
                  <div className="flex items-center gap-1 rounded-xl border border-[#A9C5DC]/18 bg-[#0A1633]/80 p-1">
                    {(
                      [
                        { id: 'all', label: 'Tous' },
                        { id: 'active', label: 'Actifs' },
                        { id: 'restricted', label: 'Restreints' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setUserStatusFilter(f.id)}
                        className={`min-h-[30px] rounded-lg px-2.5 text-[11px] font-medium transition ${
                          userStatusFilter === f.id
                            ? 'bg-[#D4AF37] text-[#0A1633] font-semibold'
                            : 'text-[#A9C5DC] hover:text-white'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#A9C5DC]/60" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Rechercher par prénom, pseudo, e-mail ou pays…"
                    className="w-full min-h-[38px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] pl-8 pr-3 text-xs text-white placeholder-[#A9C5DC]/45 focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                <div className="space-y-2 max-h-[640px] overflow-y-auto pr-0.5">
                  {filteredUsers.map((u) => {
                    const isRestricted = u.status === 'suspended' || u.status === 'banned';
                    const isOnboarding = u.status === 'onboarding';
                    const bCounts = userBottleCounts[u.uid];
                    const displayName = u.firstName?.trim() || u.email.split('@')[0] || 'Nouveau membre';
                    const displayCountry = u.country?.trim() || 'Pays non renseigné';
                    return (
                      <div
                        key={u.uid}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-[#A9C5DC]/12 bg-[#0A1633]/70 px-4 py-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white truncate">
                            {u.gender ? `${getGenderSymbol(u.gender)} ` : '👤 '}
                            {displayName}
                            {u.wallPseudo ? ` (@${u.wallPseudo})` : ''} · {displayCountry}
                          </p>
                          <p className="text-[11px] text-[#A9C5DC]/75 truncate">{u.email}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] tabular-nums">
                            <span
                              className={`font-medium ${
                                isRestricted
                                  ? 'text-rose-300'
                                  : isOnboarding
                                  ? 'text-amber-300'
                                  : 'text-[#E5CA70]'
                              }`}
                            >
                              {isRestricted && (
                                <AlertTriangle className="inline h-3 w-3 mr-1 -mt-0.5" />
                              )}
                              {USER_STATUS_LABELS[u.status]}
                            </span>
                            {bCounts && (
                              <>
                                <span aria-hidden="true" className="text-[#A9C5DC]/35">
                                  ·
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setBottlesUserFilter(u.uid);
                                    setBottleGroupMode('by_user');
                                    setTab('bottles');
                                  }}
                                  className="text-[#A9C5DC] hover:text-[#D4AF37] hover:underline"
                                >
                                  {bCounts.sent} lancée(s), {bCounts.received} reçue(s)
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isOnboarding ? (
                            <span className="min-h-[32px] inline-flex items-center rounded-lg border border-amber-400/25 px-2.5 text-[11px] text-amber-200/85">
                              En attente
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleUserStatus(u.uid, 'available')}
                              className="min-h-[32px] rounded-lg border border-emerald-400/30 px-2.5 text-emerald-200 hover:bg-emerald-500/15"
                            >
                              Actif
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleUserStatus(u.uid, 'suspended')}
                            className="min-h-[32px] rounded-lg border border-amber-400/30 px-2.5 text-amber-200 hover:bg-amber-500/15"
                          >
                            Suspendre
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleUserStatus(u.uid, 'banned')}
                            className="min-h-[32px] rounded-lg border border-rose-400/30 px-2.5 text-rose-200 hover:bg-rose-500/15"
                          >
                            Bannir
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {filteredUsers.length === 0 && (
                    <p className="py-8 text-center text-xs text-[#A9C5DC]/70">
                      Aucun compte ne correspond à cette recherche.
                    </p>
                  )}
                </div>
              </section>
            </div>
          )}
        </>
      )}

      {/* TAB 3B: MESSAGES ÉPHÉMÈRES & DIFFUSION */}
      {tab === 'notices' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateNotice}
            className="lg:col-span-5 rounded-2xl border border-[#A9C5DC]/16 bg-[#0F2142]/75 p-5 space-y-4"
          >
            <div>
              <h2 className="font-display text-xl text-white flex items-center gap-2">
                <Megaphone className="h-4.5 w-4.5 text-[#D4AF37]" />
                <span>Envoyer un message éphémère</span>
              </h2>
              <p className="mt-1 text-xs text-[#A9C5DC] leading-relaxed">
                Le message s’affiche au destinataire puis disparaît définitivement dès qu’il l’a ouvert et fermé.
              </p>
            </div>

            {noticeError && (
              <div className="rounded-xl border border-rose-400/35 bg-rose-500/15 p-3 text-xs text-rose-100">
                {noticeError}
              </div>
            )}

            <div className="space-y-1.5 text-xs">
              <span className="text-[#A9C5DC] block">Destinataire</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNoticeScope('broadcast')}
                  className={`min-h-[40px] rounded-xl border px-3 font-medium transition ${
                    noticeScope === 'broadcast'
                      ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E5CA70]'
                      : 'border-[#A9C5DC]/20 bg-[#0A1633] text-[#A9C5DC] hover:text-white'
                  }`}
                >
                  Diffusion à tous
                </button>
                <button
                  type="button"
                  onClick={() => setNoticeScope('individual')}
                  className={`min-h-[40px] rounded-xl border px-3 font-medium transition ${
                    noticeScope === 'individual'
                      ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E5CA70]'
                      : 'border-[#A9C5DC]/20 bg-[#0A1633] text-[#A9C5DC] hover:text-white'
                  }`}
                >
                  Membre individuel
                </button>
              </div>
            </div>

            {noticeScope === 'individual' && (
              <label className="block space-y-1 text-xs text-[#A9C5DC]">
                <span>Choisir un membre *</span>
                <select
                  required
                  value={noticeTargetUid}
                  onChange={(e) => setNoticeTargetUid(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-[#A9C5DC]/25 bg-[#0A1633] px-3 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                >
                  <option value="">Sélectionner un utilisateur…</option>
                  {[...users]
                    .sort((a, b) => a.firstName.localeCompare(b.firstName, 'fr'))
                    .map((u) => (
                      <option key={u.uid} value={u.uid}>
                        {u.firstName} ({u.email})
                      </option>
                    ))}
                </select>
              </label>
            )}

            <label className="block space-y-1 text-xs text-[#A9C5DC]">
              <span>Type de message</span>
              <select
                value={noticeCategory}
                onChange={(e) => setNoticeCategory(e.target.value as AdminNoticeCategory)}
                className="w-full min-h-[40px] rounded-xl border border-[#A9C5DC]/25 bg-[#0A1633] px-3 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
              >
                <option value="announcement">Annonce générale</option>
                <option value="congratulation">Félicitations</option>
                <option value="warning">Avertissement</option>
              </select>
            </label>

            <label className="block space-y-1 text-xs text-[#A9C5DC]">
              <div className="flex items-center justify-between gap-2">
                <span>Objet *</span>
                <span className="text-[11px] text-[#A9C5DC]/65 tabular-nums">
                  {noticeTitle.length} / 200
                </span>
              </div>
              <input
                type="text"
                required
                value={noticeTitle}
                onChange={(e) => setNoticeTitle(e.target.value)}
                maxLength={200}
                placeholder={
                  noticeCategory === 'congratulation'
                    ? 'Ex. Bravo pour votre bienveillance !'
                    : noticeCategory === 'warning'
                    ? 'Ex. Rappel de la charte de respect'
                    : 'Ex. Information importante DESTINA'
                }
                className="w-full min-h-[40px] rounded-xl border border-[#A9C5DC]/25 bg-[#0A1633] px-3 text-xs text-white"
              />
            </label>

            <label className="block space-y-1 text-xs text-[#A9C5DC]">
              <div className="flex items-center justify-between gap-2">
                <span>Message *</span>
                <span className="text-[11px] text-[#A9C5DC]/65 tabular-nums">
                  {noticeBody.length} / 10 000
                </span>
              </div>
              <textarea
                required
                rows={7}
                value={noticeBody}
                onChange={(e) => setNoticeBody(e.target.value)}
                maxLength={10000}
                placeholder="Rédigez votre message de diffusion, félicitation ou avertissement…"
                className="w-full rounded-xl border border-[#A9C5DC]/25 bg-[#0A1633] px-3 py-2.5 text-xs text-white resize-y min-h-[140px]"
              />
            </label>

            <button
              type="submit"
              disabled={noticeSending}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-4 text-xs font-semibold text-[#0A1633] transition hover:bg-[#E5CA70] disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{noticeSending ? 'Envoi…' : 'Envoyer le message éphémère'}</span>
            </button>
          </form>

          <section className="lg:col-span-7 rounded-2xl border border-[#A9C5DC]/16 bg-[#0F2142]/75 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl text-white tabular-nums">
                Messages envoyés ({noticesList.length})
              </h2>
            </div>

            {noticesLoading ? (
              <p className="text-xs text-[#A9C5DC]">Chargement…</p>
            ) : noticesList.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#A9C5DC]/80">
                Aucun message éphémère envoyé pour le moment.
              </p>
            ) : (
              <div className="space-y-3">
                {noticesList.map((n) => {
                  const meta = NOTICE_CATEGORY_META[n.category];
                  const targetUser = n.targetUid ? usersById[n.targetUid] : undefined;
                  return (
                    <article
                      key={n.id}
                      className="rounded-xl border border-[#A9C5DC]/14 bg-[#0A1633]/75 p-4 space-y-2 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}
                          >
                            {n.category === 'congratulation' ? (
                              <Award className="h-3 w-3" />
                            ) : n.category === 'warning' ? (
                              <AlertTriangle className="h-3 w-3" />
                            ) : (
                              <Megaphone className="h-3 w-3" />
                            )}
                            <span>{meta.label}</span>
                          </span>
                          <span className="text-[#A9C5DC] font-medium">
                            {n.scope === 'broadcast'
                              ? 'Tous les membres'
                              : targetUser
                              ? `${targetUser.firstName} (${targetUser.email})`
                              : n.targetUid}
                          </span>
                        </div>
                        <span className="text-[#A9C5DC]/75 tabular-nums">
                          {formatRelativeDate(n.createdAtMs)}
                        </span>
                      </div>

                      <p className="text-sm font-semibold text-white break-words">{n.title}</p>
                      <p className="text-xs text-[#E8EEF5]/90 leading-relaxed whitespace-pre-wrap break-words max-h-60 overflow-y-auto pr-1">
                        {n.body}
                      </p>

                      <div className="flex justify-end pt-1">
                        {confirmDeleteNoticeId === n.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleDeleteNotice(n.id)}
                              className="min-h-[32px] rounded-lg bg-rose-500 px-3 text-xs font-semibold text-white"
                            >
                              Supprimer
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteNoticeId(null)}
                              className="min-h-[32px] rounded-lg border border-[#A9C5DC]/25 px-2.5 text-xs text-[#A9C5DC]"
                            >
                              Annuler
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteNoticeId(n.id)}
                            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-rose-400/25 px-2.5 text-xs text-rose-300 hover:bg-rose-500/15"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Retirer</span>
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 4: CONTENUS BIBLE */}
      {tab === 'bible' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateResource}
            className="lg:col-span-5 rounded-2xl border border-[#A9C5DC]/16 bg-[#0F2142]/75 p-5 space-y-4"
          >
            <div>
              <h2 className="font-display text-xl text-white flex items-center gap-2">
                <Plus className="h-4 w-4 text-[#D4AF37]" />
                <span>Ajouter une ressource biblique</span>
              </h2>
              <p className="mt-1 text-xs text-[#A9C5DC] leading-relaxed">
                Publiez uniquement des textes originaux, du domaine public ou avec autorisation explicite.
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
                  className="w-full min-h-[40px] rounded-xl border border-[#A9C5DC]/25 bg-[#0A1633] px-3 text-xs text-white"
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
                  className="w-full min-h-[40px] rounded-xl border border-[#A9C5DC]/25 bg-[#0A1633] px-3 text-xs text-white"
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
                className="w-full min-h-[40px] rounded-xl border border-[#A9C5DC]/25 bg-[#0A1633] px-3 text-xs text-white"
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
                  className="w-full min-h-[40px] rounded-xl border border-[#A9C5DC]/25 bg-[#0A1633] px-3 text-xs text-white"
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
                  className="w-full min-h-[40px] rounded-xl border border-[#A9C5DC]/25 bg-[#0A1633] px-3 text-xs text-white"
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
                  resType === 'daily_verse' ? '2026-12-18' : 'Source ou sous-titre'
                }
                className="w-full min-h-[40px] rounded-xl border border-[#A9C5DC]/25 bg-[#0A1633] px-3 text-xs text-white"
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
                placeholder="Méditation, explication, extrait autorisé ou résumé…"
                className="w-full rounded-xl border border-[#A9C5DC]/25 bg-[#0A1633] px-3 py-2.5 text-xs text-white"
              />
            </label>

            <label className="block space-y-1 text-xs text-[#A9C5DC]">
              <span>Complément (prière, question ou lien)</span>
              <textarea
                rows={2}
                value={resExtra}
                onChange={(e) => setResExtra(e.target.value)}
                maxLength={2000}
                placeholder="Ex. Prière courte, question de réflexion…"
                className="w-full rounded-xl border border-[#A9C5DC]/25 bg-[#0A1633] px-3 py-2 text-xs text-white"
              />
            </label>

            <button
              type="submit"
              disabled={resSaving}
              className="w-full min-h-[44px] rounded-xl bg-[#D4AF37] px-4 text-xs font-semibold text-[#0A1633] transition hover:bg-[#E5CA70] disabled:opacity-50"
            >
              {resSaving ? 'Enregistrement…' : 'Enregistrer le contenu'}
            </button>
          </form>

          <section className="lg:col-span-7 rounded-2xl border border-[#A9C5DC]/16 bg-[#0F2142]/75 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl text-white tabular-nums">
                Contenus enregistrés ({resources.length})
              </h2>
              <select
                value={resFilterType}
                onChange={(e) => setResFilterType(e.target.value as 'all' | BibleResourceType)}
                className="min-h-[36px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3 text-xs text-white"
              >
                <option value="all">Tous les types</option>
                {(Object.keys(RESOURCE_TYPE_LABELS) as BibleResourceType[]).map((k) => (
                  <option key={k} value={k}>
                    {RESOURCE_TYPE_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>

            {resLoading ? (
              <p className="text-xs text-[#A9C5DC]">Chargement…</p>
            ) : resources.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#A9C5DC]/80">
                Aucun contenu personnalisé ajouté. Les ressources intégrées restent actives par défaut.
              </p>
            ) : (
              <div className="space-y-2.5">
                {resources
                  .filter((r) => resFilterType === 'all' || r.type === resFilterType)
                  .map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl border border-[#A9C5DC]/14 bg-[#0A1633]/70 p-4 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="text-[#D4AF37] font-medium">
                            {RESOURCE_TYPE_LABELS[r.type] || r.type}
                          </span>
                          <span aria-hidden="true" className="text-[#A9C5DC]/35">
                            ·
                          </span>
                          <span
                            className={
                              r.status === 'published' ? 'text-emerald-300' : 'text-amber-300'
                            }
                          >
                            {r.status === 'published' ? 'Publié' : 'Brouillon'}
                          </span>
                          {r.reference && (
                            <>
                              <span aria-hidden="true" className="text-[#A9C5DC]/35">
                                ·
                              </span>
                              <span className="text-[#A9C5DC]">{r.reference}</span>
                            </>
                          )}
                        </div>
                        <p className="text-sm font-medium text-white truncate">{r.title}</p>
                        <p className="text-xs text-[#A9C5DC] line-clamp-2">{r.content}</p>
                      </div>

                      {confirmDeleteResId === r.id ? (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => void handleDeleteResource(r.id)}
                            className="min-h-[32px] rounded-lg bg-rose-500 px-2.5 text-xs font-semibold text-white"
                          >
                            Supprimer
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteResId(null)}
                            className="min-h-[32px] rounded-lg border border-[#A9C5DC]/25 px-2 text-xs text-[#A9C5DC]"
                          >
                            Annuler
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteResId(r.id)}
                          aria-label="Supprimer"
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-rose-400/25 text-rose-300 hover:bg-rose-500/15 shrink-0"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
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
