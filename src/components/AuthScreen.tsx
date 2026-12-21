import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
} from 'firebase/auth';
import { ArrowLeft, BookOpen, CheckCircle2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import { auth, googleProvider } from '../lib/firebase';
import { assertHoneypotEmpty } from '../lib/spamGuard';
import { createPendingUserProfile, createUserProfile, updateUserProfile } from '../services/destinaService';
import { calculateAge, CONFESSIONS, GENDER_LABELS, GENDERS, type Confession, type Gender } from '../types/destina';
import type { LegalPageKind } from './LegalPages';
import { OceanBackdrop } from './OceanBackdrop';

interface AuthScreenProps {
  mode: 'login' | 'register' | 'complete-profile' | 'complete-gender';
  firebaseUid?: string;
  firebaseEmail?: string;
  initialDisplayName?: string;
  onBack: () => void;
  onAuthenticated: () => void;
  onEnterOfflineHome?: () => void;
  onOpenLegal?: (kind: LegalPageKind) => void;
}

const OCEAN_IMG = '/src/assets/images/destina_ocean_night_1797354531528.jpg';

export const AuthScreen: React.FC<AuthScreenProps> = ({
  mode: initialMode,
  firebaseUid,
  firebaseEmail,
  initialDisplayName = '',
  onBack,
  onAuthenticated,
  onEnterOfflineHome,
  onOpenLegal,
}) => {
  const isOnline = useOnlineStatus();
  const [tab, setTab] = useState<'login' | 'register' | 'forgot' | 'complete-profile' | 'complete-gender'>(initialMode);
  const [email, setEmail] = useState(firebaseEmail || '');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState(initialDisplayName.split(' ')[0] || '');
  const [gender, setGender] = useState<Gender | null>(null);
  const [birthDate, setBirthDate] = useState('1998-05-15');
  const [country, setCountry] = useState('France');
  const [confession, setConfession] = useState<Confession>('Je préfère ne pas préciser');
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [websiteTrap, setWebsiteTrap] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const mapAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    const host = typeof window !== 'undefined' ? window.location.hostname : '';
    if (code === 'auth/unauthorized-domain') {
      return `Connexion Google bloquée : le domaine « ${host} » n’est pas encore autorisé dans Firebase Console (Authentication > Paramètres > Domaines autorisés). Ajoutez « ${host} » dans votre console Firebase, ou connectez-vous par e-mail et mot de passe ci-dessous.`;
    }
    if (code === 'auth/popup-blocked' || code === 'auth/cancelled-popup-request') {
      return 'La fenêtre pop-up Google a été bloquée par le navigateur. Tentative de redirection en cours...';
    }
    if (code === 'auth/operation-not-allowed') {
      return "La connexion par e-mail n'est pas encore activée dans la console Firebase.";
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'Adresse e-mail ou mot de passe incorrect. Si vous vous êtes inscrit avec Google, veuillez utiliser le bouton « Continuer avec Google ».';
    }
    if (code === 'auth/email-already-in-use') {
      return 'Un compte existe déjà avec cette adresse e-mail. Veuillez vous connecter.';
    }
    if (code === 'auth/weak-password') {
      return 'Choisissez un mot de passe d’au moins 6 caractères.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return 'Fenêtre de connexion fermée avant validation.';
    }
    return err instanceof Error ? err.message : 'Une erreur est survenue lors de la connexion.';
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onAuthenticated();
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-blocked' || code === 'auth/cancelled-popup-request' || code === 'auth/popup-closed-by-user') {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          setError(mapAuthError(redirectErr));
        }
      } else {
        setError(mapAuthError(err));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      onAuthenticated();
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setInfo('Un lien de réinitialisation a été envoyé à votre adresse e-mail. Pensez à vérifier votre dossier Spam ou Courrier indésirable si vous ne le voyez pas dans votre boîte de réception.');
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const validateOnboarding = (): { age: number; gender: Gender } | null => {
    if (!firstName.trim()) {
      setError('Veuillez indiquer votre prénom (il restera privé jusqu’à une révélation mutuelle).');
      return null;
    }
    if (!gender) {
      setError('Veuillez préciser si vous êtes une femme ou un homme (nécessaire pour l’orientation des bouteilles).');
      return null;
    }
    const age = calculateAge(birthDate);
    if (age < 18) {
      setError('DESTINA est strictement réservé aux personnes majeures (18 ans minimum).');
      return null;
    }
    if (country.trim().length < 2) {
      setError('Veuillez indiquer votre pays (2 caractères minimum).');
      return null;
    }
    if (!acceptedPrivacy) {
      setError('Veuillez confirmer que vous avez 18 ans ou plus et accepter la politique de confidentialité.');
      return null;
    }
    return { age, gender };
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const validated = validateOnboarding();
    if (!validated) return;
    setLoading(true);
    let createdUid: string | null = null;
    try {
      assertHoneypotEmpty(websiteTrap);
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      createdUid = cred.user.uid;
      void sendEmailVerification(cred.user).catch(() => {});
      await createUserProfile(cred.user.uid, {
        firstName,
        email: email.trim(),
        gender: validated.gender,
        birthDate,
        age: validated.age,
        country,
        confession,
        termsAccepted: true,
        ageConfirmed18Plus: true,
      });
      onAuthenticated();
    } catch (err) {
      if (createdUid) {
        await createPendingUserProfile(createdUid, email.trim(), firstName).catch(() => {});
      }
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const validated = validateOnboarding();
    if (!validated || !firebaseUid) return;
    setLoading(true);
    try {
      assertHoneypotEmpty(websiteTrap);
      await createUserProfile(firebaseUid, {
        firstName,
        email: firebaseEmail || email.trim(),
        gender: validated.gender,
        birthDate,
        age: validated.age,
        country,
        confession,
        termsAccepted: true,
        ageConfirmed18Plus: true,
      });
      onAuthenticated();
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteGender = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!gender || !firebaseUid) {
      setError('Veuillez préciser si vous êtes une femme ou un homme.');
      return;
    }
    setLoading(true);
    try {
      await updateUserProfile(firebaseUid, { gender });
      onAuthenticated();
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex flex-col justify-center bg-[#0A1633] text-white px-4 py-8">
      <OceanBackdrop imageSrc={OCEAN_IMG} intensity="subtle" />

      <div className="relative z-10 mx-auto w-full max-w-md">
        <button
          onClick={onBack}
          className="mb-4 inline-flex min-h-[44px] items-center gap-2 text-sm text-[#A9C5DC] transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Retour</span>
        </button>

        <div className="rounded-3xl border border-[#A9C5DC]/20 bg-[#142B50]/85 p-6 sm:p-8 backdrop-blur-md">
          <div className="text-center">
            <span className="font-display text-3xl font-semibold tracking-[0.16em] text-[#D4AF37]">
              DESTINA
            </span>
            <p className="mt-1 text-xs text-[#A9C5DC]">
              {tab === 'complete-gender'
                ? 'Mise à jour requise pour l’orientation intelligente des bouteilles'
                : tab === 'complete-profile'
                ? 'Dernière étape pour préserver votre confidentialité'
                : 'Vos informations personnelles restent strictement privées.'}
            </p>
          </div>

          {!isOnline && onEnterOfflineHome && (
            <div className="mt-4 rounded-2xl border border-[#D4AF37]/40 bg-[#D4AF37]/12 p-3.5 text-center space-y-2.5">
              <p className="text-xs text-[#E5CA70] leading-relaxed">
                Vous êtes actuellement hors ligne. Vous pouvez tout de même accéder à l’Accueil et lire la Bible.
              </p>
              <button
                type="button"
                onClick={onEnterOfflineHome}
                className="inline-flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#0A1633] transition hover:bg-[#E5CA70]"
              >
                <BookOpen className="h-4 w-4 shrink-0" />
                <span>Accéder à l’Accueil &amp; à la Bible (hors ligne)</span>
              </button>
            </div>
          )}

          {tab !== 'complete-profile' && tab !== 'complete-gender' && (
            <>
              <button
                type="button"
                onClick={() => void handleGoogleSignIn()}
                disabled={loading}
                className="mt-6 flex w-full min-h-[48px] items-center justify-center gap-3 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-[#0A1633] transition hover:bg-slate-100 disabled:opacity-60"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>Continuer avec Google</span>
              </button>

              <div className="my-5 flex items-center gap-3 text-xs text-[#A9C5DC]/70">
                <div className="h-px flex-1 bg-[#A9C5DC]/15" />
                <span>ou par e-mail</span>
                <div className="h-px flex-1 bg-[#A9C5DC]/15" />
              </div>

              <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#0A1633]/70 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setTab('login');
                    setError(null);
                  }}
                  className={`min-h-[40px] rounded-lg text-xs font-semibold transition ${
                    tab === 'login' ? 'bg-[#142B50] text-white' : 'text-[#A9C5DC] hover:text-white'
                  }`}
                >
                  Connexion
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('register');
                    setError(null);
                  }}
                  className={`min-h-[40px] rounded-lg text-xs font-semibold transition ${
                    tab === 'register' ? 'bg-[#142B50] text-white' : 'text-[#A9C5DC] hover:text-white'
                  }`}
                >
                  Inscription
                </button>
              </div>
            </>
          )}

          {error && (
            <div className="mt-4 rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-100 leading-relaxed">
              {error}
            </div>
          )}
          {info && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-2.5 text-xs text-emerald-100">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{info}</span>
            </div>
          )}

          {tab === 'login' && (
            <form onSubmit={handleLogin} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs text-[#A9C5DC]">Adresse e-mail</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A9C5DC]/60" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="prenom@exemple.fr"
                    className="w-full min-h-[44px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] pl-10 pr-3.5 text-sm text-white placeholder-[#A9C5DC]/40 focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-[#A9C5DC]">Mot de passe</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A9C5DC]/60" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full min-h-[44px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] pl-10 pr-3.5 text-sm text-white placeholder-[#A9C5DC]/40 focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] rounded-xl bg-[#D4AF37] px-4 py-3 text-sm font-semibold text-[#0A1633] transition hover:bg-[#E5CA70] disabled:opacity-60"
              >
                {loading ? 'Connexion...' : 'Se connecter'}
              </button>
              <button
                type="button"
                onClick={() => setTab('forgot')}
                className="w-full min-h-[40px] text-center text-xs text-[#A9C5DC] transition hover:text-[#D4AF37]"
              >
                Mot de passe oublié ?
              </button>
            </form>
          )}

          {tab === 'forgot' && (
            <form onSubmit={handleForgot} className="mt-5 space-y-4">
              <p className="text-xs text-[#A9C5DC]">
                Entrez votre adresse e-mail pour recevoir un lien de réinitialisation.
              </p>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="prenom@exemple.fr"
                className="w-full min-h-[44px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] rounded-xl bg-[#D4AF37] px-4 py-3 text-sm font-semibold text-[#0A1633] transition hover:bg-[#E5CA70]"
              >
                {loading ? 'Envoi...' : 'Envoyer le lien'}
              </button>
              <button
                type="button"
                onClick={() => setTab('login')}
                className="w-full text-xs text-[#A9C5DC] hover:text-white"
              >
                Retour à la connexion
              </button>
            </form>
          )}

          {tab === 'complete-gender' && (
            <form onSubmit={handleCompleteGender} className="mt-5 space-y-4">
              <p className="text-xs text-[#A9C5DC] leading-relaxed">
                Sur DESTINA, les thèmes sentimentaux sont orientés vers le sexe opposé
                (<strong className="text-white">Femme ↔ Homme</strong>), tandis que les sujets
                ouverts (conseil, prière, partage) peuvent réunir tout le monde. Veuillez préciser
                votre sexe pour continuer.
              </p>
              <div>
                <label className="mb-1.5 block text-xs text-[#A9C5DC]">Je suis</label>
                <div className="grid grid-cols-2 gap-2.5">
                  {GENDERS.map((g) => (
                    <button
                      type="button"
                      key={g}
                      onClick={() => setGender(g)}
                      className={`min-h-[48px] rounded-xl border text-sm font-semibold transition ${
                        gender === g
                          ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E5CA70]'
                          : 'border-[#A9C5DC]/20 bg-[#0A1633] text-[#A9C5DC] hover:text-white'
                      }`}
                    >
                      {GENDER_LABELS[g]}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-[#A9C5DC]/70">
                  Ce choix est définitif et ne peut plus être modifié après validation.
                </p>
              </div>
              <button
                type="submit"
                disabled={loading || !gender}
                className="w-full min-h-[48px] rounded-xl bg-[#D4AF37] px-4 py-3 text-sm font-semibold text-[#0A1633] transition hover:bg-[#E5CA70] disabled:opacity-50"
              >
                {loading ? 'Enregistrement...' : 'Valider et continuer'}
              </button>
            </form>
          )}

          {(tab === 'register' || tab === 'complete-profile') && (
            <form
              onSubmit={tab === 'register' ? handleRegister : handleCompleteProfile}
              className="mt-5 space-y-3.5"
            >
              <div>
                <label className="mb-1 block text-xs text-[#A9C5DC]">Prénom (privé jusqu’à la révélation)</label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Ex : Claire"
                  className="w-full min-h-[44px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#A9C5DC]">Je suis (requis · définitif)</label>
                <div className="grid grid-cols-2 gap-2.5">
                  {GENDERS.map((g) => (
                    <button
                      type="button"
                      key={g}
                      onClick={() => setGender(g)}
                      className={`min-h-[44px] rounded-xl border text-sm font-medium transition ${
                        gender === g
                          ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E5CA70]'
                          : 'border-[#A9C5DC]/20 bg-[#0A1633] text-[#A9C5DC] hover:text-white'
                      }`}
                    >
                      {GENDER_LABELS[g]}
                    </button>
                  ))}
                </div>
                <p className="mt-1 text-[11px] text-[#A9C5DC]/70">
                  Utilisé pour les bouteilles destinées au sexe opposé selon le thème et le message.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-[#A9C5DC]">Date de naissance (18+)</label>
                  <input
                    type="date"
                    required
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#A9C5DC]">Pays</label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="France"
                    className="w-full min-h-[44px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#A9C5DC]">Confession (facultative)</label>
                <select
                  value={confession}
                  onChange={(e) => setConfession(e.target.value as Confession)}
                  className="w-full min-h-[44px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                >
                  {CONFESSIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {tab === 'register' && (
                <>
                  <div>
                    <label className="mb-1 block text-xs text-[#A9C5DC]">Adresse e-mail</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="prenom@exemple.fr"
                      className="w-full min-h-[44px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-[#A9C5DC]">Mot de passe</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="6 caractères minimum"
                      className="w-full min-h-[44px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </>
              )}

              {/* Invisible anti-spam honeypot field */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="destina-website-trap">Ne pas remplir</label>
                <input
                  id="destina-website-trap"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={websiteTrap}
                  onChange={(e) => setWebsiteTrap(e.target.value)}
                />
              </div>

              <label className="flex items-start gap-2.5 pt-1 text-xs text-[#A9C5DC] leading-relaxed cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedPrivacy}
                  onChange={(e) => setAcceptedPrivacy(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-[#A9C5DC]/40 bg-[#0A1633] accent-[#D4AF37]"
                />
                <span>
                  Je certifie avoir <strong className="text-white">18 ans et plus</strong> et accepter
                  les{' '}
                  {onOpenLegal ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenLegal('cgu');
                      }}
                      className="text-[#E5CA70] underline underline-offset-2 hover:text-white"
                    >
                      CGU
                    </button>
                  ) : (
                    <span className="text-[#E5CA70]">CGU</span>
                  )}{' '}
                  et la{' '}
                  {onOpenLegal ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenLegal('confidentialite');
                      }}
                      className="text-[#E5CA70] underline underline-offset-2 hover:text-white"
                    >
                      politique de confidentialité
                    </button>
                  ) : (
                    <span className="text-[#E5CA70]">politique de confidentialité</span>
                  )}
                  .
                </span>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] rounded-xl bg-[#D4AF37] px-4 py-3 text-sm font-semibold text-[#0A1633] transition hover:bg-[#E5CA70] disabled:opacity-60"
              >
                {loading
                  ? 'Enregistrement...'
                  : tab === 'register'
                  ? 'Créer mon compte'
                  : 'Commencer l’aventure'}
              </button>
            </form>
          )}

          <div className="mt-5 flex items-center justify-center gap-2 text-[11px] text-[#A9C5DC]/70">
            <ShieldCheck className="h-3.5 w-3.5 text-[#D4AF37]" />
            <span>Anonymat garanti · Aucun catalogue public de profils</span>
          </div>
        </div>
      </div>
    </div>
  );
};
