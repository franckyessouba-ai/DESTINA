import React, { useEffect, useState } from 'react';
import { ArrowLeft, Shield } from 'lucide-react';
import {
  fetchAdminReports,
  fetchAdminUsers,
  moderateUserStatus,
  updateReportStatus,
} from '../services/destinaService';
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
}

export const AdminScreen: React.FC<AdminScreenProps> = ({
  onBack,
  totalCommunityPosts,
  totalPrayerRequests,
}) => {
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [users, setUsers] = useState<DestinaUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  useEffect(() => {
    void load();
  }, []);

  const handleReportStatus = async (id: string, status: ReportRecord['status']) => {
    await updateReportStatus(id, status);
    setReports((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
  };

  const handleUserStatus = async (uid: string, status: DestinaUser['status']) => {
    await moderateUserStatus(uid, status);
    setUsers((prev) => prev.map((u) => (u.uid === uid ? { ...u, status } : u)));
  };

  return (
    <div className="space-y-6 pb-8">
      <header className="flex items-center gap-3">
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
            <span>Modération DESTINA</span>
          </h1>
          <p className="text-xs text-[#A9C5DC]">
            Signalements, gestion des comptes et statistiques générales.
          </p>
        </div>
      </header>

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
    </div>
  );
};
