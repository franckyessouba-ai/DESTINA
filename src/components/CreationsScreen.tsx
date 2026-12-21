import React, { useState } from 'react';
import { ArrowLeft, ExternalLink, LayoutGrid } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
  CREATIONS_LIST,
  CREATION_STATUS_LABELS,
  type CreationAppItem,
} from '../data/creations';
import { OceanBackdrop } from './OceanBackdrop';

const OCEAN_IMG = '/src/assets/images/destina_ocean_night_1797354531528.jpg';

interface CreationsScreenProps {
  onBack: () => void;
}

const CreationCard: React.FC<{
  item: CreationAppItem;
  index: number;
  shouldReduceMotion: boolean;
}> = ({ item, index, shouldReduceMotion }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const isAvailable = item.status === 'disponible';
  const statusLabel = CREATION_STATUS_LABELS[item.status];

  return (
    <motion.article
      initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: shouldReduceMotion ? 0 : 0.32,
        delay: shouldReduceMotion ? 0 : index * 0.06,
        ease: [0.16, 1, 0.3, 1],
      }}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-[#A9C5DC]/18 bg-[#102244]/85 backdrop-blur-sm transition-colors duration-200 hover:border-[#D4AF37]/45"
    >
      {/* Visual header (4:3) with graceful fallback */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#08132B]">
        {!imgFailed ? (
          <img
            src={item.image}
            alt={item.imageAlt}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0E1E3F] via-[#0A1633] to-[#162C54] p-6 text-center">
            <LayoutGrid className="h-9 w-9 text-[#D4AF37]/75" aria-hidden="true" />
            <span className="mt-3 font-display text-xl text-white/90">{item.name}</span>
          </div>
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#102244] to-transparent"
        />
      </div>

      {/* Card body */}
      <div className="flex flex-1 flex-col p-6 pt-3">
        <p className="text-xs text-[#D4AF37]/90">
          {statusLabel}
          {item.isTemporaryIllustration && (
            <>
              <span aria-hidden="true"> · </span>
              <span className="text-[#A9C5DC]/75">Illustration temporaire</span>
            </>
          )}
        </p>

        <h2 className="mt-2 font-display text-2xl font-semibold leading-tight text-white">
          {item.name}
        </h2>

        <p className="mt-2.5 flex-1 text-sm leading-relaxed text-[#A9C5DC]">
          {item.description}
        </p>

        <div className="mt-6">
          {isAvailable ? (
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#0A1633] whitespace-nowrap transition-colors duration-200 hover:bg-[#E5CA70] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span>Découvrir</span>
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>
          ) : (
            <span className="inline-flex min-h-[46px] w-full cursor-not-allowed items-center justify-center rounded-xl border border-[#A9C5DC]/20 bg-white/[0.04] px-5 py-2.5 text-sm font-medium text-[#A9C5DC]/70 whitespace-nowrap">
              {statusLabel}
            </span>
          )}
        </div>
      </div>
    </motion.article>
  );
};

export const CreationsScreen: React.FC<CreationsScreenProps> = ({ onBack }) => {
  const shouldReduceMotion = Boolean(useReducedMotion());

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#0A1633] text-white">
      <OceanBackdrop imageSrc={OCEAN_IMG} intensity="subtle" />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <button
          type="button"
          onClick={onBack}
          className="mb-8 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#A9C5DC]/20 bg-[#102244]/80 px-4 text-sm font-medium text-[#E2EDF7] whitespace-nowrap transition-colors hover:border-[#D4AF37]/50 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Retour</span>
        </button>

        <header className="max-w-2xl">
          <p className="text-xs tracking-[0.16em] text-[#D4AF37]">Destina · Écosystème</p>
          <h1
            className="mt-2 font-display text-4xl font-semibold leading-[1.1] text-white sm:text-5xl"
            style={{ textWrap: 'balance' }}
          >
            Mes créations
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#A9C5DC]">
            Découvrez d’autres expériences numériques imaginées et développées par le créateur de
            Destina.
          </p>
        </header>

        <section
          aria-label="Applications disponibles"
          className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {CREATIONS_LIST.map((item, idx) => (
            <CreationCard
              key={item.id}
              item={item}
              index={idx}
              shouldReduceMotion={shouldReduceMotion}
            />
          ))}
        </section>

        <footer className="mt-12 border-t border-[#A9C5DC]/15 pt-6 text-xs leading-relaxed text-[#A9C5DC]/75">
          <p>
            Ces applications sont des créations numériques indépendantes de Destina. Elles s’ouvrent
            dans un nouvel onglet sur leurs adresses respectives et disposent de leur propre
            fonctionnement.
          </p>
        </footer>
      </div>
    </div>
  );
};
