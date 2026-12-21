import React from 'react';
import { ArrowLeft, Compass, Shield, FileText, Scale, Cookie } from 'lucide-react';
import { requestOpenConsentBanner } from '../lib/consent';
import { OceanBackdrop } from './OceanBackdrop';

export type LegalPageKind = 'mentions-legales' | 'confidentialite' | 'cgu';

const OCEAN_IMG = '/src/assets/images/destina_ocean_night_1797354531528.jpg';

interface LegalPageViewProps {
  kind: LegalPageKind;
  onBack: () => void;
  onNavigateLegal: (kind: LegalPageKind) => void;
}

const META_BY_KIND: Record<
  LegalPageKind,
  { title: string; subtitle: string; icon: React.ComponentType<{ className?: string }> }
> = {
  'mentions-legales': {
    title: 'Mentions légales',
    subtitle: 'Informations légales, édition et hébergement de Destina.',
    icon: Scale,
  },
  confidentialite: {
    title: 'Politique de confidentialité',
    subtitle: 'Protection de vos données, fonctionnement de l’anonymat et droits utilisateurs.',
    icon: Shield,
  },
  cgu: {
    title: 'Conditions générales d’utilisation',
    subtitle: 'Règles de la communauté, conditions d’accès (18+) et engagements mutuels.',
    icon: FileText,
  },
};

const Placeholder: React.FC<{ label: string }> = ({ label }) => (
  <span className="rounded bg-[#D4AF37]/15 px-1.5 py-0.5 font-medium text-[#E5CA70]">
    [À compléter : {label}]
  </span>
);

export const LegalPageView: React.FC<LegalPageViewProps> = ({
  kind,
  onBack,
  onNavigateLegal,
}) => {
  const meta = META_BY_KIND[kind];
  const Icon = meta.icon;

  return (
    <div className="relative min-h-screen w-full bg-[#0A1633] text-white">
      <OceanBackdrop imageSrc={OCEAN_IMG} intensity="subtle" />

      <div className="relative z-10 mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <button
          type="button"
          onClick={onBack}
          className="mb-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#A9C5DC]/20 bg-[#142B50]/70 px-4 text-sm text-[#E2EDF7] transition hover:border-[#D4AF37]/50 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Retour</span>
        </button>

        <article className="rounded-3xl border border-[#A9C5DC]/20 bg-[#102244]/90 p-6 shadow-2xl backdrop-blur-md sm:p-8">
          <header className="border-b border-[#A9C5DC]/15 pb-5">
            <div className="flex items-center gap-3 text-[#D4AF37]">
              <Icon className="h-6 w-6 shrink-0" aria-hidden="true" />
              <span className="font-display text-xl tracking-[0.16em]">DESTINA</span>
            </div>
            <h1 className="mt-3 font-display text-3xl font-semibold text-white sm:text-4xl">
              {meta.title}
            </h1>
            <p className="mt-2 text-sm text-[#A9C5DC]">{meta.subtitle}</p>
            <p className="mt-2 text-xs text-[#A9C5DC]/75">
              Dernière mise à jour : <Placeholder label="Date de publication officielle" />
            </p>
          </header>

          <nav
            aria-label="Pages légales"
            className="mt-5 flex flex-wrap gap-2 border-b border-[#A9C5DC]/15 pb-5"
          >
            {(['mentions-legales', 'confidentialite', 'cgu'] as LegalPageKind[]).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => onNavigateLegal(item)}
                className={`min-h-[38px] rounded-xl px-3.5 text-xs font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] ${
                  kind === item
                    ? 'bg-[#D4AF37] text-[#0A1633] font-semibold'
                    : 'border border-[#A9C5DC]/20 bg-[#0A1633]/50 text-[#A9C5DC] hover:text-white'
                }`}
              >
                {META_BY_KIND[item].title}
              </button>
            ))}
          </nav>

          <div className="mt-6 space-y-6 text-sm leading-relaxed text-[#E2EDF7]">
            {kind === 'mentions-legales' && (
              <>
                <section className="space-y-2">
                  <h2 className="font-display text-xl text-[#E5CA70]">1. Éditeur de l’application</h2>
                  <p>
                    L’application <strong>Destina</strong> (« Laisse Dieu écrire la rencontre. ») est
                    éditée par :
                  </p>
                  <ul className="list-disc space-y-1.5 pl-5 text-[#A9C5DC]">
                    <li>
                      Nom / Raison sociale : <Placeholder label="Nom de l’éditeur ou de la société" />
                    </li>
                    <li>
                      Statut juridique : <Placeholder label="Entreprise individuelle / SARL / Association / etc." />
                    </li>
                    <li>
                      Adresse du siège : <Placeholder label="Adresse postale complète et pays" />
                    </li>
                    <li>
                      Numéro d’immatriculation : <Placeholder label="RCCM / SIRET / NIF" />
                    </li>
                    <li>
                      Directeur de la publication : <Placeholder label="Nom et prénom du responsable" />
                    </li>
                  </ul>
                </section>

                <section className="space-y-2">
                  <h2 className="font-display text-xl text-[#E5CA70]">2. Contact</h2>
                  <p className="text-[#A9C5DC]">
                    Pour toute question juridique, technique ou relative à vos données personnelles :{' '}
                    <Placeholder label="Adresse e-mail de contact dédiée" />
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="font-display text-xl text-[#E5CA70]">3. Hébergement &amp; infrastructure</h2>
                  <ul className="list-disc space-y-1.5 pl-5 text-[#A9C5DC]">
                    <li>
                      Hébergeur Web : <Placeholder label="Vercel Inc. et/ou Google Firebase Hosting — vérifier votre hébergeur actif et son adresse" />
                    </li>
                    <li>
                      Base de données &amp; authentification : Google Cloud Firebase (Authentication &amp;
                      Cloud Firestore) — <Placeholder label="Région de la base de données" />
                    </li>
                  </ul>
                </section>

                <section className="space-y-2">
                  <h2 className="font-display text-xl text-[#E5CA70]">4. Propriété intellectuelle</h2>
                  <p className="text-[#A9C5DC]">
                    La marque Destina, les éléments visuels originaux, l’interface et la structure de
                    l’application sont protégés par le droit d’auteur et de la propriété
                    intellectuelle. Les textes bibliques affichés proviennent d’éditions historiques
                    libres de diffusion (Louis Segond 1910, Darby 1890, David Martin 1744, World
                    English Bible, Reina Valera 1909, Almeida Atualizada).
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="font-display text-xl text-[#E5CA70]">5. Responsabilité</h2>
                  <p className="text-[#A9C5DC]">
                    Destina met en relation des adultes consentants dans un cadre chrétien. Malgré
                    les outils de modération automatique et de signalement mis en place, l’éditeur ne
                    peut garantir de manière absolue l’identité réelle ni le comportement hors ligne
                    des utilisateurs. Chaque membre demeure seul responsable des propos et contenus
                    qu’il publie ou échange.
                  </p>
                </section>
              </>
            )}

            {kind === 'confidentialite' && (
              <>
                <section className="space-y-2">
                  <h2 className="font-display text-xl text-[#E5CA70]">1. Données collectées</h2>
                  <p className="text-[#A9C5DC]">
                    Pour faire fonctionner Destina, nous collectons uniquement les données
                    nécessaires :
                  </p>
                  <ul className="list-disc space-y-1.5 pl-5 text-[#A9C5DC]">
                    <li>Compte et profil : adresse e-mail, prénom (privé jusqu’à révélation mutuelle), genre, date de naissance / âge (vérification 18+), pays, confession chrétienne (optionnelle), date d’acceptation des CGU.</li>
                    <li>Activité sur l’application : bouteilles déposées, conversations anonymes de 7 jours, choix de révélation, publications du mur communautaire, demandes de prière, signalements et comptes bloqués.</li>
                    <li>Lecture biblique : favoris, signets, surlignages, notes et progression enregistrés localement sur votre appareil et synchronisés lorsque vous êtes connecté.</li>
                    <li>Données techniques : identifiant technique Firebase, préférences de langue et de consentement aux statistiques.</li>
                  </ul>
                </section>

                <section className="space-y-2">
                  <h2 className="font-display text-xl text-[#E5CA70]">2. Finalités d’utilisation</h2>
                  <p className="text-[#A9C5DC]">
                    Ces données servent à : authentifier votre accès, vérifier que vous êtes majeur,
                    attribuer automatiquement les bouteilles anonymes, sécuriser les échanges et la
                    modération, afficher la Bible hors-ligne et, uniquement si vous l’acceptez,
                    mesurer l’audience globale de façon anonyme.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="font-display text-xl text-[#E5CA70]">3. Anonymat et limites de confidentialité</h2>
                  <p className="text-[#A9C5DC]">
                    Pendant les 7 jours d’une rencontre anonyme, votre prénom, votre adresse e-mail
                    et vos informations personnelles ne sont pas affichés à votre correspondant. La
                    révélation n’a lieu que si les deux participants l’acceptent indépendamment.
                  </p>
                  <p className="text-[#A9C5DC]">
                    <strong>Transparence importante :</strong> l’anonymat sur Destina est un anonymat
                    vis-à-vis des autres membres. Il n’est jamais absolu : des données techniques de
                    compte sont conservées chez nos prestataires techniques (Firebase) pour assurer
                    la sécurité, la lutte contre les abus, la modération des signalements et le
                    respect des obligations légales.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="font-display text-xl text-[#E5CA70]">4. Prestataires &amp; partage des données</h2>
                  <p className="text-[#A9C5DC]">
                    Destina ne vend jamais vos données. Les seuls prestataires susceptibles de traiter
                    des données techniques sont Google Firebase (authentification, Cloud Firestore et
                    Firebase Analytics uniquement après consentement), l’hébergeur web (Vercel ou
                    Firebase Hosting) et les API bibliques publiques (GetBible / Bolls.life) pour le
                    téléchargement des textes bibliques.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="font-display text-xl text-[#E5CA70]">5. Conservation &amp; suppression du compte</h2>
                  <p className="text-[#A9C5DC]">
                    Vos données sont conservées tant que votre compte est actif. Depuis « Mon espace »,
                    vous pouvez demander la suppression de votre compte : cela supprime votre profil,
                    vos bouteilles en attente, vos notifications, vos blocages, vos publications,
                    vos demandes de prière et vos données bibliques personnelles dans Firestore, puis
                    votre compte d’authentification.
                  </p>
                  <p className="text-[#A9C5DC]">
                    Par respect pour les autres membres et les obligations légales éventuelles, les
                    conversations déjà partagées avec un autre utilisateur ou les signalements de
                    sécurité en cours ne sont pas effacés unilatéralement du côté de l’autre
                    participant.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="font-display text-xl text-[#E5CA70]">6. Vos droits &amp; cookies</h2>
                  <p className="text-[#A9C5DC]">
                    Vous disposez d’un droit d’accès, de rectification, de suppression et
                    d’opposition concernant vos données personnelles. Contact :{' '}
                    <Placeholder label="Adresse e-mail DPO / confidentialité" />.
                  </p>
                  <button
                    type="button"
                    onClick={requestOpenConsentBanner}
                    className="mt-2 inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-4 text-xs font-semibold text-[#E5CA70] transition hover:bg-[#D4AF37]/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
                  >
                    <Cookie className="h-4 w-4" aria-hidden="true" />
                    <span>Modifier mes préférences cookies et statistiques</span>
                  </button>
                </section>
              </>
            )}

            {kind === 'cgu' && (
              <>
                <section className="space-y-2">
                  <h2 className="font-display text-xl text-[#E5CA70]">1. Accès réservé aux majeurs (18+)</h2>
                  <p className="text-[#A9C5DC]">
                    La création d’un compte et l’utilisation des fonctions de rencontre, de mur
                    communautaire et de mur de prière sont strictement réservées aux personnes âgées
                    de <strong>18 ans et plus</strong>. La lecture de la Bible reste accessible sans
                    compte et hors-ligne.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="font-display text-xl text-[#E5CA70]">2. Respect et bienveillance</h2>
                  <p className="text-[#A9C5DC]">
                    Destina repose sur la foi, la pudeur et le respect mutuel. Chaque membre s’engage
                    à échanger avec courtoisie et honnêteté.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="font-display text-xl text-[#E5CA70]">3. Comportements strictement interdits</h2>
                  <ul className="list-disc space-y-1.5 pl-5 text-[#A9C5DC]">
                    <li>Harcèlement, menaces, intimidations ou insultes.</li>
                    <li>Contenus sexuels explicites, sollicitations indécentes ou propos haineux.</li>
                    <li>Sollicitations financières, demandes d’argent, arnaques, transferts d’argent (Western Union, Mobile Money, crypto, etc.) et spam.</li>
                    <li>Partage forcé ou contournement de l’anonymat avant révélation mutuelle (numéros, WhatsApp, réseaux sociaux).</li>
                    <li>Tentative de contourner les protections, filtres de modération ou règles de sécurité de l’application.</li>
                  </ul>
                </section>

                <section className="space-y-2">
                  <h2 className="font-display text-xl text-[#E5CA70]">4. Fonctionnement des rencontres anonymes (7 jours)</h2>
                  <p className="text-[#A9C5DC]">
                    Il n’existe ni photo initiale, ni swipe, ni recherche manuelle. Une rencontre
                    anonyme dure 7 jours. À partir de la première heure du 7e jour, chaque participant
                    peut accepter ou refuser indépendamment la révélation. La révélation n’a lieu
                    que si les deux participants acceptent.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="font-display text-xl text-[#E5CA70]">5. Signalement, blocage et sanctions</h2>
                  <p className="text-[#A9C5DC]">
                    Tout membre peut signaler un contenu ou bloquer immédiatement un utilisateur dans
                    une conversation ou sur le mur de prière. En cas de non-respect des présentes CGU,
                    l’équipe de modération peut supprimer le contenu, avertir, suspendre ou supprimer
                    le compte concerné.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="font-display text-xl text-[#E5CA70]">6. Droit applicable &amp; juridiction</h2>
                  <p className="text-[#A9C5DC]">
                    Les présentes conditions sont régies par : <Placeholder label="Droit applicable et juridiction compétente" />.
                  </p>
                </section>
              </>
            )}
          </div>
        </article>
      </div>
    </div>
  );
};

interface NotFoundPageProps {
  onGoHome: () => void;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({ onGoHome }) => {
  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center bg-[#0A1633] px-6 text-center text-white">
      <OceanBackdrop imageSrc={OCEAN_IMG} intensity="subtle" />
      <div className="relative z-10 w-full max-w-md rounded-3xl border border-[#D4AF37]/25 bg-[#102244]/85 p-8 shadow-2xl backdrop-blur-md">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 text-[#D4AF37]">
          <Compass className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
          Erreur 404
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-white">
          Cette page dérive hors de vue
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#A9C5DC]">
          L’adresse demandée n’existe pas ou a été déplacée. Revenez vers le port principal pour
          poursuivre votre lecture ou vos échanges.
        </p>
        <button
          type="button"
          onClick={onGoHome}
          className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#D4AF37] px-6 text-sm font-semibold text-[#0A1633] transition hover:bg-[#E5CA70] focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          Retour à l’accueil
        </button>
      </div>
    </div>
  );
};
