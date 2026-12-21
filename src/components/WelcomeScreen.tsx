import React from 'react';
import { ArrowRight, BookOpen, Compass, LogIn } from 'lucide-react';
import { getDailyVerse } from '../types/destina';
import type { LegalPageKind } from './LegalPages';
import { OceanBackdrop } from './OceanBackdrop';
import { PWAInstallButton } from './PWAInstallButton';

interface WelcomeScreenProps {
  onStartAuth: (intent: 'launch' | 'receive' | 'general') => void;
  onEnterDemo: () => void;
  onEnterOfflineHome: (targetScreen?: 'home' | 'bible') => void;
  onOpenLegal?: (kind: LegalPageKind) => void;
  onOpenCreations?: () => void;
}

const OCEAN_IMG = '/src/assets/images/destina_ocean_night_1797354531528.jpg';
const BOTTLE_IMG = '/src/assets/images/destina_bottle_floating_1797354529437.jpg';

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onStartAuth,
  onEnterDemo,
  onEnterOfflineHome,
  onOpenLegal,
  onOpenCreations,
}) => {
  const verse = getDailyVerse();

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#0A1633] text-white flex flex-col">
      <OceanBackdrop imageSrc={OCEAN_IMG} intensity="hero" />

      {/* Top minimal bar */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-6 py-5">
        <span className="font-display text-2xl font-semibold tracking-[0.18em] text-[#D4AF37] whitespace-nowrap shrink-0">
          DESTINA
        </span>
        <div className="flex items-center gap-3 shrink-0">
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={() => onStartAuth('general')}
            className="min-h-[44px] px-4 py-2 text-sm font-medium text-[#A9C5DC] transition hover:text-white whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] rounded-lg"
          >
            Connexion
          </button>
        </div>
      </header>

      {/* Main split hero */}
      <main className="relative z-10 mx-auto flex flex-1 w-full max-w-6xl flex-col lg:flex-row lg:items-center gap-10 lg:gap-16 px-6 pb-12 pt-4 lg:pt-8">
        {/* Left: Philosophy, slogan & the 2 clear choices (Cases 2 & 4) */}
        <section className="flex-1 flex flex-col justify-center">
          <p className="text-xs tracking-[0.16em] text-[#D4AF37]/90 uppercase">
            Une bouteille · Une rencontre · Une histoire
          </p>
          <h1
            className="mt-4 font-display text-5xl sm:text-6xl font-semibold leading-[1.06] text-white"
            style={{ textWrap: 'balance' }}
          >
            Laisse Dieu écrire la rencontre.
          </h1>
          <p className="mt-5 max-w-xl text-base text-[#A9C5DC] leading-relaxed">
            Tu ne choisis pas qui rencontrer. Tu confies tes mots à la mer et tu laisses une
            rencontre sincère se produire, dans la foi, la pudeur et le respect.
          </p>

          {/* The 2 explicit primary actions for both online & offline unauthenticated users */}
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => onEnterOfflineHome('bible')}
              className="inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-xl bg-[#D4AF37] px-6 py-3 text-sm font-semibold text-[#0A1633] transition hover:bg-[#E5CA70] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Continuer sans compte - Lire la Bible en offline</span>
            </button>
            <button
              type="button"
              onClick={() => onStartAuth('general')}
              className="inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-xl border border-[#A9C5DC]/35 bg-[#142B50]/75 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:border-[#D4AF37]/70 hover:bg-[#142B50] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
            >
              <LogIn className="h-4 w-4 shrink-0 text-[#D4AF37]" aria-hidden="true" />
              <span>Se connecter / S’inscrire</span>
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
            <button
              type="button"
              onClick={onEnterDemo}
              className="inline-flex min-h-[44px] w-fit items-center gap-2 text-sm text-[#A9C5DC] transition hover:text-[#D4AF37] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] rounded-lg"
            >
              <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Explorer en mode démonstration</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>

          {/* 3 foundational rules */}
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-5 border-t border-[#A9C5DC]/15 pt-6">
            <div>
              <span className="text-xs font-semibold text-[#D4AF37] tabular-nums">01</span>
              <p className="mt-1 text-sm text-white/95 leading-snug">
                Pas de photo au début, juste les mots.
              </p>
            </div>
            <div>
              <span className="text-xs font-semibold text-[#D4AF37] tabular-nums">02</span>
              <p className="mt-1 text-sm text-white/95 leading-snug">
                Pas de swipe, c’est la mer qui rapproche.
              </p>
            </div>
            <div>
              <span className="text-xs font-semibold text-[#D4AF37] tabular-nums">03</span>
              <p className="mt-1 text-sm text-white/95 leading-snug">
                D’abord la foi et le respect mutuel (7 jours).
              </p>
            </div>
          </div>
        </section>

        {/* Right: Floating glass bottle & Verse of the day */}
        <section className="flex-1 flex flex-col items-center lg:items-end justify-center gap-6">
          <div className="relative w-full max-w-md animate-destina-float">
            <div className="overflow-hidden rounded-3xl border border-[#D4AF37]/25 bg-[#142B50]/60 shadow-2xl shadow-black/40">
              <img
                src={BOTTLE_IMG}
                alt="Bouteille en verre contenant un message flottant sur un océan nocturne"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="aspect-[4/3] w-full object-cover"
              />
              <div className="p-5 bg-gradient-to-t from-[#0A1633] via-[#142B50]/95 to-[#142B50]/90">
                <p className="text-xs text-[#D4AF37] tracking-wide">Verset du jour · {verse.reference}</p>
                <p className="mt-2 font-display text-xl italic leading-snug text-white/95">
                  « {verse.text} »
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 mx-auto w-full max-w-6xl px-6 pb-6 pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#A9C5DC]/75">
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <button
            type="button"
            onClick={() => onOpenLegal?.('mentions-legales')}
            className="hover:text-[#E5CA70] underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] rounded"
          >
            Mentions légales
          </button>
          <button
            type="button"
            onClick={() => onOpenLegal?.('confidentialite')}
            className="hover:text-[#E5CA70] underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] rounded"
          >
            Confidentialité
          </button>
          <button
            type="button"
            onClick={() => onOpenLegal?.('cgu')}
            className="hover:text-[#E5CA70] underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] rounded"
          >
            CGU
          </button>
          {onOpenCreations && (
            <button
              type="button"
              onClick={onOpenCreations}
              className="hover:text-[#E5CA70] underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] rounded"
            >
              Mes créations
            </button>
          )}
        </div>
        <div className="flex items-center gap-2.5">
          <span>Une création</span>
          <img
            src="/seilah-logo.png"
            alt="SEILAH — marque déposée"
            loading="lazy"
            className="h-4.5 w-auto object-contain opacity-70 mix-blend-screen"
          />
        </div>
      </footer>
    </div>
  );
};
