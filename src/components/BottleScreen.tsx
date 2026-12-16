import React, { useEffect, useState } from 'react';
import {
  Anchor,
  BookOpen,
  CheckCircle2,
  MailOpen,
  RefreshCw,
  Send,
  Waves,
} from 'lucide-react';
import {
  BOTTLE_CATEGORIES,
  formatRelativeDate,
  GENDER_LABELS,
  PREFERRED_CONFESSIONS,
  type BottleCategory,
  type BottleRecord,
  type BottleViewMode,
  type DestinaUser,
  type IncomingBottle,
  type PreferredConfession,
} from '../types/destina';

interface BottleScreenProps {
  user: DestinaUser;
  initialTab?: BottleViewMode;
  hasActiveEncounter: boolean;
  myBottles: BottleRecord[];
  incomingBottle: IncomingBottle | null;
  loadingIncoming: boolean;
  isDemoMode: boolean;
  onLaunchBottle: (payload: {
    content: string;
    category: BottleCategory;
    shareConfession: boolean;
    preferredConfession: PreferredConfession;
  }) => Promise<void>;
  onSearchIncoming: () => Promise<void>;
  onAcceptBottle: (bottle: IncomingBottle) => Promise<void>;
  onDeclineBottle: (bottle: IncomingBottle) => Promise<void>;
  onGoToChat: () => void;
}

const SHORE_IMG = '/src/assets/images/destina_shore_arrival_1797354529896.jpg';
const BOTTLE_IMG = '/src/assets/images/destina_bottle_floating_1797354529437.jpg';

const MAX_LEN = 600;
const MIN_LEN = 10;

export const BottleScreen: React.FC<BottleScreenProps> = ({
  user,
  initialTab = 'write',
  hasActiveEncounter,
  myBottles,
  incomingBottle,
  loadingIncoming,
  isDemoMode,
  onLaunchBottle,
  onSearchIncoming,
  onAcceptBottle,
  onDeclineBottle,
  onGoToChat,
}) => {
  const [tab, setTab] = useState<'write' | 'receive' | 'log'>(
    initialTab === 'hub' ? 'write' : initialTab
  );
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<BottleCategory>('Amitié');
  const [preferredConfession, setPreferredConfession] = useState<PreferredConfession>(
    user.preferredConfession || 'Toutes'
  );
  const [shareConfession, setShareConfession] = useState<boolean>(user.shareConfessionDefault);
  const [launchingPhase, setLaunchingPhase] = useState<'idle' | 'animating' | 'sent'>('idle');
  const [bottleOpened, setBottleOpened] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [logFilter, setLogFilter] = useState<'all' | 'waiting' | 'accepted' | 'declined'>('all');

  useEffect(() => {
    if (initialTab && initialTab !== 'hub') {
      setTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    if (incomingBottle) {
      setBottleOpened(false);
    }
  }, [incomingBottle?.id]);

  const handleLaunch = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const trimmed = content.trim();
    if (trimmed.length < MIN_LEN) {
      setFormError(`Écrivez au moins ${MIN_LEN} caractères pour confier une pensée sincère.`);
      return;
    }
    setLaunchingPhase('animating');
    try {
      await onLaunchBottle({
        content: trimmed,
        category,
        shareConfession,
        preferredConfession,
      });
      window.setTimeout(() => {
        setLaunchingPhase('sent');
        setContent('');
      }, 1700);
    } catch (err) {
      setLaunchingPhase('idle');
      setFormError(err instanceof Error ? err.message : 'Impossible d’envoyer la bouteille.');
    }
  };

  const filteredLog = myBottles.filter((b) => {
    if (logFilter === 'all') return true;
    if (logFilter === 'waiting') return b.status === 'waiting';
    if (logFilter === 'accepted') return b.status === 'accepted';
    return b.status === 'declined' || b.status === 'expired';
  });

  const statusLabel = (s: BottleRecord['status']) => {
    if (s === 'waiting') return 'En attente';
    if (s === 'assigned') return 'Attribuée';
    if (s === 'accepted') return 'Rencontre ouverte';
    if (s === 'declined') return 'Repartie à la mer';
    return 'Expirée';
  };

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
            Les Bouteilles
          </h1>
          <p className="mt-1 text-sm text-[#A9C5DC]">
            Tu confies tes mots à la mer. Chaque bouteille est strictement remise entre un homme et
            une femme.
          </p>
        </div>

        {/* Interactive segmented control */}
        <div className="inline-flex rounded-xl bg-[#0A1633]/80 p-1 border border-[#A9C5DC]/15 self-start sm:self-auto">
          <button
            onClick={() => setTab('write')}
            className={`min-h-[40px] rounded-lg px-4 text-xs font-semibold transition whitespace-nowrap ${
              tab === 'write' ? 'bg-[#D4AF37] text-[#0A1633]' : 'text-[#A9C5DC] hover:text-white'
            }`}
          >
            Écrire
          </button>
          <button
            onClick={() => {
              setTab('receive');
              if (!incomingBottle && !hasActiveEncounter) {
                void onSearchIncoming();
              }
            }}
            className={`min-h-[40px] rounded-lg px-4 text-xs font-semibold transition whitespace-nowrap ${
              tab === 'receive' ? 'bg-[#D4AF37] text-[#0A1633]' : 'text-[#A9C5DC] hover:text-white'
            }`}
          >
            Recevoir
          </button>
          <button
            onClick={() => setTab('log')}
            className={`min-h-[40px] rounded-lg px-4 text-xs font-semibold transition whitespace-nowrap ${
              tab === 'log' ? 'bg-[#D4AF37] text-[#0A1633]' : 'text-[#A9C5DC] hover:text-white'
            }`}
          >
            Carnet
          </button>
        </div>
      </header>

      {/* --- WRITE TAB --- */}
      {tab === 'write' && (
        <section className="rounded-3xl border border-[#A9C5DC]/18 bg-[#142B50]/75 p-5 sm:p-7">
          {launchingPhase === 'animating' && (
            <div className="flex flex-col items-center justify-center py-12 text-center overflow-hidden">
              <div className="relative h-48 w-64 flex items-center justify-center">
                <div className="animate-destina-launch rounded-2xl overflow-hidden border border-[#D4AF37]/50 shadow-xl w-44 h-32">
                  <img
                    src={BOTTLE_IMG}
                    alt="Bouteille confiée aux vagues"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
              <p className="mt-4 font-display text-2xl text-[#D4AF37]">
                Les vagues emportent votre bouteille…
              </p>
              <p className="mt-1 text-xs text-[#A9C5DC]">
                Elle s’éloigne doucement vers l’horizon.
              </p>
            </div>
          )}

          {launchingPhase === 'sent' && (
            <div className="flex flex-col items-center justify-center py-12 text-center max-w-md mx-auto">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#D4AF37]/20 text-[#D4AF37]">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h2 className="mt-5 font-display text-3xl text-white">
                Ta bouteille est partie.
              </h2>
              <p className="mt-2 text-sm text-[#A9C5DC] leading-relaxed">
                Laisse maintenant le temps faire son chemin. Dès qu’un membre éligible l’ouvrira et
                acceptera d’échanger, ta rencontre de 96 heures commencera.
              </p>
              <div className="mt-6 flex flex-col sm:flex-row gap-3 w-full">
                <button
                  onClick={() => setLaunchingPhase('idle')}
                  className="flex-1 min-h-[44px] rounded-xl border border-[#A9C5DC]/25 px-4 py-2.5 text-sm font-medium text-white transition hover:border-[#D4AF37]/60"
                >
                  Écrire une autre
                </button>
                <button
                  onClick={() => setTab('log')}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#D4AF37] px-4 py-2.5 text-sm font-semibold text-[#0A1633] transition hover:bg-[#E5CA70]"
                >
                  Voir le carnet
                </button>
              </div>
            </div>
          )}

          {launchingPhase === 'idle' && (
            <form onSubmit={handleLaunch} className="space-y-5">
              <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0A1633]/55 px-4 py-2.5 text-xs text-[#E5CA70]">
                {user.gender === 'femme'
                  ? 'Votre bouteille sera remise exclusivement à un homme.'
                  : 'Votre bouteille sera remise exclusivement à une femme.'}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-white">
                    Votre message à la mer
                  </label>
                  <span className="text-xs text-[#A9C5DC] tabular-nums">
                    {content.length} / {MAX_LEN}
                  </span>
                </div>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value.slice(0, MAX_LEN))}
                  rows={5}
                  placeholder="Écrivez une pensée, une prière, un témoignage ou une question sincère… Aucune donnée personnelle (téléphone, e-mail)."
                  className="w-full rounded-2xl border border-[#A9C5DC]/20 bg-[#0A1633]/85 p-4 text-sm text-white placeholder-[#A9C5DC]/45 leading-relaxed focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-white mb-2">
                  Catégorie obligatoire
                </label>
                <div className="flex flex-wrap gap-2">
                  {BOTTLE_CATEGORIES.map((cat) => (
                    <button
                      type="button"
                      key={cat}
                      onClick={() => setCategory(cat)}
                      className={`min-h-[40px] rounded-xl px-3.5 text-xs font-medium transition border ${
                        category === cat
                          ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E5CA70]'
                          : 'border-[#A9C5DC]/20 bg-[#0A1633]/50 text-[#A9C5DC] hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <label className="block text-xs text-[#A9C5DC] mb-1.5">
                    Préférence confessionnelle (facultative)
                  </label>
                  <select
                    value={preferredConfession}
                    onChange={(e) => setPreferredConfession(e.target.value as PreferredConfession)}
                    className="w-full min-h-[44px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                  >
                    {PREFERRED_CONFESSIONS.map((c) => (
                      <option key={c} value={c}>
                        {c === 'Toutes' ? 'Toutes les confessions' : c}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="flex items-center gap-3 rounded-xl border border-[#A9C5DC]/15 bg-[#0A1633]/50 p-3.5 text-xs text-[#A9C5DC] cursor-pointer min-h-[44px] self-end">
                  <input
                    type="checkbox"
                    checked={shareConfession}
                    onChange={(e) => setShareConfession(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#D4AF37]"
                  />
                  <span>
                    Partager ma confession ({user.confession}) avec le destinataire
                  </span>
                </label>
              </div>

              {formError && (
                <p className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-100">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end pt-2">
                <button
                  type="submit"
                  className="inline-flex w-full sm:w-auto min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-7 py-3 text-sm font-semibold text-[#0A1633] transition hover:bg-[#E5CA70] active:scale-[0.98]"
                >
                  <Send className="h-4 w-4" />
                  <span>Confier au destin</span>
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {/* --- RECEIVE TAB --- */}
      {tab === 'receive' && (
        <section className="rounded-3xl border border-[#A9C5DC]/18 bg-[#142B50]/75 overflow-hidden">
          {hasActiveEncounter ? (
            <div className="p-8 text-center max-w-md mx-auto">
              <Anchor className="mx-auto h-10 w-10 text-[#D4AF37]" />
              <h2 className="mt-4 font-display text-3xl text-white">
                Une rencontre est déjà en cours
              </h2>
              <p className="mt-2 text-sm text-[#A9C5DC] leading-relaxed">
                Sur DESTINA, chaque membre vit une seule rencontre privée à la fois. Terminez votre
                échange actuel avant de recevoir une nouvelle bouteille.
              </p>
              <button
                onClick={onGoToChat}
                className="mt-6 min-h-[48px] rounded-xl bg-[#D4AF37] px-6 py-3 text-sm font-semibold text-[#0A1633] transition hover:bg-[#E5CA70]"
              >
                Revenir à ma conversation
              </button>
            </div>
          ) : loadingIncoming ? (
            <div className="py-16 text-center">
              <Waves className="mx-auto h-10 w-10 text-[#D4AF37] animate-destina-float" />
              <p className="mt-3 text-sm text-[#A9C5DC]">
                La mer cherche une bouteille qui vous est destinée…
              </p>
            </div>
          ) : !incomingBottle ? (
            <div className="p-8 text-center max-w-md mx-auto">
              <img
                src={SHORE_IMG}
                alt="Rivage nocturne paisible"
                referrerPolicy="no-referrer"
                className="mx-auto h-40 w-full rounded-2xl object-cover opacity-85"
              />
              <h2 className="mt-5 font-display text-2xl text-white">
                Aucune nouvelle bouteille pour l’instant
              </h2>
              <p className="mt-2 text-sm text-[#A9C5DC]">
                L’océan est calme pour l’instant. Seules les bouteilles écrites par{' '}
                {user.gender === 'femme' ? 'des hommes' : 'des femmes'} vous sont présentées.
              </p>
              <button
                onClick={() => void onSearchIncoming()}
                className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D4AF37]/50 bg-[#0A1633]/60 px-5 py-2.5 text-sm font-medium text-[#E5CA70] transition hover:bg-[#D4AF37]/15"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Observer le rivage</span>
              </button>
            </div>
          ) : (
            <div>
              <div className="relative h-48 sm:h-60 overflow-hidden">
                <img
                  src={SHORE_IMG}
                  alt="Une bouteille vient d'arriver sur le rivage"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#142B50] via-[#142B50]/25 to-transparent" />
                <div className="absolute bottom-4 left-6 right-6 flex items-center justify-between text-xs text-[#E5CA70]">
                  <span>
                    {incomingBottle.isDemo
                      ? 'Exemple de démonstration · Arrivée sur le rivage'
                      : 'Arrivée depuis la mer'}
                  </span>
                  <span className="text-[#A9C5DC]">
                    {formatRelativeDate(incomingBottle.createdAtMs)}
                  </span>
                </div>
              </div>

              <div className="p-6 sm:p-7 animate-destina-arrive">
                {!bottleOpened ? (
                  <div className="text-center py-4 max-w-md mx-auto">
                    <MailOpen className="mx-auto h-10 w-10 text-[#D4AF37]" />
                    <h2 className="mt-3 font-display text-3xl text-white">
                      {incomingBottle.senderGender === 'homme'
                        ? 'La bouteille d’un homme est arrivée'
                        : 'La bouteille d’une femme est arrivée'}
                    </h2>
                    <p className="mt-2 text-sm text-[#A9C5DC]">
                      Catégorie : {incomingBottle.category}
                      {incomingBottle.sharedConfession
                        ? ` · ${incomingBottle.sharedConfession}`
                        : ''}
                    </p>
                    <button
                      onClick={() => setBottleOpened(true)}
                      className="mt-6 min-h-[48px] rounded-xl bg-[#D4AF37] px-7 py-3 text-sm font-semibold text-[#0A1633] transition hover:bg-[#E5CA70]"
                    >
                      Ouvrir la bouteille
                    </button>
                  </div>
                ) : (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#A9C5DC]">
                      <span className="font-semibold text-[#D4AF37]">
                        Plume Anonyme · {GENDER_LABELS[incomingBottle.senderGender]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{incomingBottle.category}</span>
                      {incomingBottle.sharedConfession && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{incomingBottle.sharedConfession}</span>
                        </>
                      )}
                      {incomingBottle.isDemo && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Exemple</span>
                        </>
                      )}
                    </div>

                    <p className="font-display text-2xl sm:text-[26px] leading-snug text-white">
                      « {incomingBottle.content} »
                    </p>

                    <p className="text-xs text-[#A9C5DC] leading-relaxed">
                      Si vous répondez, une rencontre anonyme unique de 96 heures s’ouvrira. Vous
                      apparaîtrez tous les deux sous le nom « Anonymat ».
                    </p>

                    <div className="flex flex-col sm:flex-row gap-3 pt-2">
                      <button
                        onClick={() => void onAcceptBottle(incomingBottle)}
                        className="flex-1 min-h-[48px] rounded-xl bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#0A1633] transition hover:bg-[#E5CA70]"
                      >
                        Répondre
                      </button>
                      <button
                        onClick={() => void onDeclineBottle(incomingBottle)}
                        className="flex-1 min-h-[48px] rounded-xl border border-[#A9C5DC]/25 bg-[#0A1633]/50 px-5 py-3 text-sm font-medium text-[#A9C5DC] transition hover:text-white"
                      >
                        Laisser repartir à la mer
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* --- LOG TAB --- */}
      {tab === 'log' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: 'Toutes' },
              { id: 'waiting', label: 'En attente' },
              { id: 'accepted', label: 'Ouvertes' },
              { id: 'declined', label: 'Clôturées' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setLogFilter(f.id as typeof logFilter)}
                className={`min-h-[40px] rounded-xl px-3.5 text-xs font-medium transition border ${
                  logFilter === f.id
                    ? 'border-[#D4AF37] bg-[#D4AF37]/18 text-[#E5CA70]'
                    : 'border-[#A9C5DC]/18 bg-[#142B50]/50 text-[#A9C5DC] hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredLog.length === 0 ? (
            <div className="rounded-3xl border border-[#A9C5DC]/15 bg-[#142B50]/50 py-12 px-6 text-center">
              <BookOpen className="mx-auto h-8 w-8 text-[#A9C5DC]/60" />
              <p className="mt-3 text-sm text-[#A9C5DC]">
                Aucune bouteille dans cette catégorie pour le moment.
                {isDemoMode ? ' Lancez une bouteille pour tester le carnet.' : ''}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredLog.map((b) => {
                const isMine = b.senderId === user.uid;
                return (
                  <article
                    key={b.id}
                    className="rounded-2xl border border-[#A9C5DC]/16 bg-[#142B50]/65 p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A9C5DC]">
                      <div className="flex items-center gap-2">
                        <span className="text-[#D4AF37] font-medium">
                          {isMine ? 'Envoyée' : 'Reçue'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{b.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{statusLabel(b.status)}</span>
                      </div>
                      <span>{formatRelativeDate(b.createdAtMs)}</span>
                    </div>
                    <p className="mt-2.5 text-sm text-white/95 leading-relaxed">{b.content}</p>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
