import React, { useEffect, useState } from 'react';
import { ArrowLeft, BookOpen, Plus, Shield, Trash2 } from 'lucide-react';
import {
  createBibleResourceAdmin,
  deleteBibleResourceAdmin,
  fetchAllBibleResourcesAdmin,
} from '../services/bibleFirestoreService';
import {
  fetchAdminReports,
  fetchAdminUsers,
  moderateUserStatus,
  updateReportStatus,
} from '../services/destinaService';
import type { BibleResourceDoc, BibleResourceType } from '../types/bible';
import {
  formatRelativeDate,
  USER_STATUS_LABELS,
  type DestinaUser,
  type ReportRecord,
} from '../types/destina';

interface AdminScreenProps {
  onBack: () => void;
  totalCommunityPosts: number;
  totalPrayerRequests: number;
  adminUid?: string;
  onResourcesChanged?: () => void;
}

const RESOURCE_TYPE_LABELS: Record<BibleResourceType, string> = {
  daily_verse: 'Verset du jour',
  meditation: 'Méditation',
  bible_study: 'Étude biblique',
  reading_plan: 'Plan de lecture',
  sabbath_lesson: 'Leçon École du sabbat',
  egw_resource: 'Ressource Ellen G. White / doc',
};

export const AdminScreen: React.FC<AdminScreenProps> = ({
  onBack,
  totalCommunityPosts,
  totalPrayerRequests,
  adminUid = '',
  onResourcesChanged,
}) => {
  const [tab, setTab] = useState<'moderation' | 'bible'>('moderation');
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [users, setUsers] = useState<DestinaUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [r, u] = await Promise.all([fetchAdminReports(), fetchAdminUsers()]);
      setReports(r);
      setUsers(u);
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
    if (tab === 'bible') {
      void loadResources();
    }
  }, [tab]);

  const handleReportStatus = async (id: string, status: ReportRecord['status']) => {
    await updateReportStatus(id, status);
    setReports((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
  };

  const handleUserStatus = async (uid: string, status: DestinaUser['status']) => {
    await moderateUserStatus(uid, status);
    setUsers((prev) => prev.map((u) => (u.uid === uid ? { ...u, status } : u)));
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
              Modération de la communauté et gestion des contenus Espace Bible.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-2xl border border-[#A9C5DC]/18 bg-[#0A1633]/70 p-1">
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
            onClick={() => setTab('bible')}
            className={`inline-flex items-center gap-1.5 min-h-[38px] rounded-xl px-3.5 text-xs font-medium transition ${
              tab === 'bible'
                ? 'bg-[#D4AF37] text-[#0A1633] font-semibold'
                : 'text-[#A9C5DC] hover:text-white'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Contenus Bible & Études</span>
          </button>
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
              {/* Reports */}
              <section className="rounded-3xl border border-[#A9C5DC]/16 bg-[#142B50]/70 p-5 space-y-3">
                <h2 className="font-display text-2xl text-white">Signalements</h2>
                {reports.length === 0 ? (
                  <p className="text-xs text-[#A9C5DC]/75">Aucun signalement enregistré.</p>
                ) : (
                  reports.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-2xl border border-[#A9C5DC]/15 bg-[#0A1633]/65 p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs text-[#A9C5DC]">
                        <span className="text-[#D4AF37]">{r.targetType}</span>
                        <span>{formatRelativeDate(r.createdAtMs)}</span>
                      </div>
                      <p className="text-sm font-medium text-white">{r.reason}</p>
                      {r.details && <p className="text-xs text-[#A9C5DC]">{r.details}</p>}
                      <div className="flex items-center gap-2 pt-1">
                        {(['open', 'reviewed', 'resolved'] as ReportRecord['status'][]).map((st) => (
                          <button
                            key={st}
                            onClick={() => void handleReportStatus(r.id, st)}
                            className={`min-h-[34px] rounded-lg px-2.5 text-[11px] border ${
                              r.status === st
                                ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E5CA70]'
                                : 'border-[#A9C5DC]/20 text-[#A9C5DC]'
                            }`}
                          >
                            {st === 'open' ? 'Ouvert' : st === 'reviewed' ? 'En cours' : 'Résolu'}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </section>

              {/* Users */}
              <section className="rounded-3xl border border-[#A9C5DC]/16 bg-[#142B50]/70 p-5 space-y-3">
                <h2 className="font-display text-2xl text-white">Comptes membres</h2>
                <div className="space-y-2">
                  {users.map((u) => (
                    <div
                      key={u.uid}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[#A9C5DC]/12 bg-[#0A1633]/60 px-4 py-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="text-sm text-white truncate">{u.firstName} · {u.country}</p>
                        <p className="text-[#A9C5DC] truncate">{USER_STATUS_LABELS[u.status]}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => void handleUserStatus(u.uid, 'available')}
                          className="min-h-[34px] rounded-lg border border-emerald-400/30 px-2 text-emerald-200 hover:bg-emerald-500/15"
                        >
                          Actif
                        </button>
                        <button
                          onClick={() => void handleUserStatus(u.uid, 'suspended')}
                          className="min-h-[34px] rounded-lg border border-amber-400/30 px-2 text-amber-200 hover:bg-amber-500/15"
                        >
                          Suspendre
                        </button>
                        <button
                          onClick={() => void handleUserStatus(u.uid, 'banned')}
                          className="min-h-[34px] rounded-lg border border-rose-400/30 px-2 text-rose-200 hover:bg-rose-500/15"
                        >
                          Bannir
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </>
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
