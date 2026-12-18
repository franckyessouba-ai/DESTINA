import React from 'react';
import {
  BookOpen,
  ChevronRight,
  Compass,
  Download,
  HeartHandshake,
  HelpCircle,
  LogOut,
  MessageCircle,
  Share2,
  Shield,
  Sliders,
  Users,
  X,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES, TRANSLATIONS, type LanguageCode } from '../data/translations';
import { useUI } from '../context/LanguageContext';
import type { AppScreen, DestinaUser } from '../types/destina';

interface AppMenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  user: DestinaUser;
  isAdmin: boolean;
  currentLang: LanguageCode;
  onSelectLang: (lang: LanguageCode) => void;
  onNavigate: (screen: AppScreen) => void;
  hasActiveEncounter: boolean;
  activeEncounterCount?: number;
  openReportsCount?: number;
  onSignOut: () => Promise<void>;
  onShareApp?: () => void;
  onOpenSettings?: () => void;
  onOpenInstall?: () => void;
  onOpenHelp?: () => void;
  onOpenAdmin?: () => void;
}

const PRIMARY_LANGS: LanguageCode[] = ['fr', 'en', 'es', 'pt'];

export const AppMenuDrawer: React.FC<AppMenuDrawerProps> = ({
  isOpen,
  onClose,
  user,
  isAdmin,
  currentLang,
  onSelectLang,
  onNavigate,
  hasActiveEncounter,
  activeEncounterCount = 0,
  openReportsCount = 0,
  onSignOut,
  onShareApp,
  onOpenSettings,
  onOpenInstall,
  onOpenHelp,
  onOpenAdmin,
}) => {
  const t = TRANSLATIONS[currentLang] || TRANSLATIONS.fr;
  const { ui } = useUI();

  if (!isOpen) return null;

  const handleItemClick = (action: () => void) => {
    action();
    onClose();
  };

  const handleShare = () => {
    if (onShareApp) {
      onShareApp();
    } else if (typeof navigator !== 'undefined' && navigator.share) {
      navigator
        .share({
          title: 'DESTINA',
          text: 'Rejoins DESTINA · Laisse Dieu écrire la rencontre.',
          url: window.location.href,
        })
        .catch(() => {});
    } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex justify-start">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <aside
        aria-label="Menu principal"
        className="relative z-10 w-full max-w-[340px] sm:max-w-sm h-full bg-[#0A1633] text-white flex flex-col shadow-2xl border-r border-[#A9C5DC]/15 overflow-hidden"
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between px-5 pt-5 pb-4 border-b border-[#A9C5DC]/12">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-[0.14em] text-[#D4AF37]">
              DESTINA
            </h2>
            <p className="text-[11px] text-[#A9C5DC]/70 truncate">
              {user.firstName}
              {user.email ? ` · ${user.email}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le menu"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/18 text-white transition active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {/* Navigation principale */}
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => handleItemClick(() => onNavigate('bible'))}
              className="flex w-full items-center gap-3.5 px-3 py-2.5 rounded-2xl hover:bg-white/[0.06] transition text-left group"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-500/18 text-amber-300 border border-amber-500/25">
                <BookOpen className="h-5 w-5" />
              </div>
              <span className="flex-1 text-[15px] font-medium text-white group-hover:text-[#D4AF37] transition-colors truncate">
                {ui.navBible || 'Lire la Bible'}
              </span>
              <ChevronRight className="h-4 w-4 text-[#A9C5DC]/40 group-hover:text-[#D4AF37] transition-colors" />
            </button>

            <button
              type="button"
              onClick={() => handleItemClick(() => onNavigate('bottle'))}
              className="flex w-full items-center gap-3.5 px-3 py-2.5 rounded-2xl hover:bg-white/[0.06] transition text-left group"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cyan-500/18 text-cyan-300 border border-cyan-500/25">
                <Compass className="h-5 w-5" />
              </div>
              <span className="flex-1 text-[15px] font-medium text-white group-hover:text-[#D4AF37] transition-colors truncate">
                {t.bottles || 'Bouteilles à la mer'}
              </span>
              <ChevronRight className="h-4 w-4 text-[#A9C5DC]/40 group-hover:text-[#D4AF37] transition-colors" />
            </button>

            {hasActiveEncounter && (
              <button
                type="button"
                onClick={() => handleItemClick(() => onNavigate('chat'))}
                className="flex w-full items-center gap-3.5 px-3 py-2.5 rounded-2xl hover:bg-white/[0.06] transition text-left group"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sky-500/18 text-sky-300 border border-sky-500/25">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <span className="flex-1 flex items-center gap-2 text-[15px] font-medium text-white group-hover:text-[#D4AF37] transition-colors truncate">
                  <span>{ui.navActiveEncounter || 'Rencontre active'}</span>
                  {activeEncounterCount > 0 && (
                    <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#D4AF37] px-1.5 text-[10px] font-bold text-[#0A1633] tabular-nums">
                      {activeEncounterCount}
                    </span>
                  )}
                </span>
                <ChevronRight className="h-4 w-4 text-[#A9C5DC]/40 group-hover:text-[#D4AF37] transition-colors" />
              </button>
            )}

            <button
              type="button"
              onClick={() => handleItemClick(() => onNavigate('community'))}
              className="flex w-full items-center gap-3.5 px-3 py-2.5 rounded-2xl hover:bg-white/[0.06] transition text-left group"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-500/18 text-blue-300 border border-blue-500/25">
                <Users className="h-5 w-5" />
              </div>
              <span className="flex-1 text-[15px] font-medium text-white group-hover:text-[#D4AF37] transition-colors truncate">
                {t.community || 'Communauté'}
              </span>
              <ChevronRight className="h-4 w-4 text-[#A9C5DC]/40 group-hover:text-[#D4AF37] transition-colors" />
            </button>

            <button
              type="button"
              onClick={() => handleItemClick(() => onNavigate('prayers'))}
              className="flex w-full items-center gap-3.5 px-3 py-2.5 rounded-2xl hover:bg-white/[0.06] transition text-left group"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-purple-500/18 text-purple-300 border border-purple-500/25">
                <HeartHandshake className="h-5 w-5" />
              </div>
              <span className="flex-1 text-[15px] font-medium text-white group-hover:text-[#D4AF37] transition-colors truncate">
                {t.prayers || 'Mur de prière'}
              </span>
              <ChevronRight className="h-4 w-4 text-[#A9C5DC]/40 group-hover:text-[#D4AF37] transition-colors" />
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="flex w-full items-center gap-3.5 px-3 py-2.5 rounded-2xl hover:bg-white/[0.06] transition text-left group"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#D4AF37]/20 text-[#E5CA70] border border-[#D4AF37]/30">
                <Share2 className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[15px] font-medium text-white group-hover:text-[#D4AF37] transition-colors truncate">
                  Partager l’application
                </p>
                <p className="text-[11px] text-[#A9C5DC]/65 truncate">
                  Inviter des amis sur DESTINA
                </p>
              </div>
              <ChevronRight className="h-4 w-4 text-[#A9C5DC]/40 group-hover:text-[#D4AF37] transition-colors" />
            </button>
          </div>

          <hr className="border-[#A9C5DC]/12 mx-2" />

          {/* Section: COMPTE */}
          <div className="space-y-1">
            <h3 className="px-3 text-[11px] font-bold uppercase tracking-wider text-[#A9C5DC]/65 mb-2">
              Compte
            </h3>

            <button
              type="button"
              onClick={() =>
                handleItemClick(() => {
                  if (onOpenSettings) onOpenSettings();
                  else onNavigate('space');
                })
              }
              className="flex w-full items-center gap-3.5 px-3 py-2.5 rounded-2xl hover:bg-white/[0.06] transition text-left group"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/90 group-hover:bg-[#D4AF37]/20 group-hover:text-[#D4AF37] transition-colors">
                <Sliders className="h-4.5 w-4.5" />
              </div>
              <span className="flex-1 text-sm font-medium text-white group-hover:text-[#D4AF37] transition-colors truncate">
                {ui.plusProfileItem || 'Profil & préférences'}
              </span>
              <ChevronRight className="h-4 w-4 text-[#A9C5DC]/40 group-hover:text-[#D4AF37] transition-colors" />
            </button>

            <button
              type="button"
              onClick={() =>
                handleItemClick(() => {
                  if (onOpenInstall) onOpenInstall();
                  else onNavigate('space');
                })
              }
              className="flex w-full items-center gap-3.5 px-3 py-2.5 rounded-2xl hover:bg-white/[0.06] transition text-left group"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/90 group-hover:bg-[#D4AF37]/20 group-hover:text-[#D4AF37] transition-colors">
                <Download className="h-4.5 w-4.5" />
              </div>
              <span className="flex-1 text-sm font-medium text-white group-hover:text-[#D4AF37] transition-colors truncate">
                {ui.plusInstallItem || 'Installer l’application'}
              </span>
              <ChevronRight className="h-4 w-4 text-[#A9C5DC]/40 group-hover:text-[#D4AF37] transition-colors" />
            </button>

            <button
              type="button"
              onClick={() =>
                handleItemClick(() => {
                  if (onOpenHelp) onOpenHelp();
                  else onNavigate('space');
                })
              }
              className="flex w-full items-center gap-3.5 px-3 py-2.5 rounded-2xl hover:bg-white/[0.06] transition text-left group"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/90 group-hover:bg-[#D4AF37]/20 group-hover:text-[#D4AF37] transition-colors">
                <HelpCircle className="h-4.5 w-4.5" />
              </div>
              <span className="flex-1 text-sm font-medium text-white group-hover:text-[#D4AF37] transition-colors truncate">
                {ui.plusHelpItem || 'Aide & fonctionnement'}
              </span>
              <ChevronRight className="h-4 w-4 text-[#A9C5DC]/40 group-hover:text-[#D4AF37] transition-colors" />
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() =>
                  handleItemClick(() => {
                    if (onOpenAdmin) onOpenAdmin();
                    else onNavigate('admin');
                  })
                }
                className="flex w-full items-center gap-3.5 px-3 py-2.5 mt-1 rounded-2xl hover:bg-[#D4AF37]/15 transition text-left group border border-[#D4AF37]/30 bg-[#D4AF37]/10"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#D4AF37] text-[#0A1633]">
                  <Shield className="h-4.5 w-4.5" />
                </div>
                <div className="flex-1 min-w-0 flex items-center gap-2">
                  <span className="text-sm font-semibold text-[#E5CA70] truncate">
                    {ui.spaceOpenAdmin || 'Administration'}
                  </span>
                  {openReportsCount > 0 && (
                    <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white tabular-nums">
                      {openReportsCount}
                    </span>
                  )}
                </div>
                <ChevronRight className="h-4 w-4 text-[#E5CA70]" />
              </button>
            )}
          </div>

          <hr className="border-[#A9C5DC]/12 mx-2" />

          {/* Section: LANGUE */}
          <div className="px-1">
            <h3 className="px-2 text-[11px] font-bold uppercase tracking-wider text-[#A9C5DC]/65 mb-2.5">
              Langue
            </h3>
            <div className="grid grid-cols-4 gap-2">
              {PRIMARY_LANGS.map((code) => {
                const info = SUPPORTED_LANGUAGES.find((l) => l.code === code);
                const active = currentLang === code;
                return (
                  <button
                    type="button"
                    key={code}
                    onClick={() => onSelectLang(code)}
                    className={`flex flex-col items-center justify-center py-2.5 px-1 rounded-2xl border transition active:scale-95 ${
                      active
                        ? 'border-[#D4AF37] bg-[#D4AF37] text-[#0A1633] shadow-md font-bold'
                        : 'border-[#A9C5DC]/18 bg-white/[0.05] text-white hover:bg-white/[0.09]'
                    }`}
                  >
                    <span className="text-xl leading-none mb-1" aria-hidden="true">
                      {info?.flag}
                    </span>
                    <span className="text-[11px] font-bold uppercase tracking-wider">
                      {code}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <hr className="border-[#A9C5DC]/12 mx-2" />

          {/* Déconnexion */}
          <div className="pb-4">
            <button
              type="button"
              onClick={() => handleItemClick(() => void onSignOut())}
              className="flex w-full items-center gap-3.5 px-3 py-2.5 rounded-2xl hover:bg-rose-500/12 text-rose-300 transition text-left"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/25">
                <LogOut className="h-4.5 w-4.5" />
              </div>
              <span className="text-sm font-semibold text-rose-200 truncate">
                {t.signOut || 'Déconnexion'}
              </span>
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};
