import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  Download,
  Globe,
  HeartHandshake,
  HelpCircle,
  LayoutGrid,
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
  onOpenCreations?: () => void;
}

const PRIORITY_LANGS: LanguageCode[] = ['fr', 'en', 'zh', 'pt', 'ar', 'es'];

export const AppMenuDrawer: React.FC<AppMenuDrawerProps> = ({
  isOpen,
  onClose,
  user,
  isAdmin,
  currentLang,
  onSelectLang,
  onNavigate,
  hasActiveEncounter,
  openReportsCount = 0,
  onSignOut,
  onShareApp,
  onOpenSettings,
  onOpenInstall,
  onOpenHelp,
  onOpenAdmin,
  onOpenCreations,
}) => {
  const t = TRANSLATIONS[currentLang] || TRANSLATIONS.fr;
  const { ui, x } = useUI();
  const [langMenuOpen, setLangMenuOpen] = useState(false);

  if (!isOpen) return null;

  const activeLangInfo =
    SUPPORTED_LANGUAGES.find((l) => l.code === currentLang) || SUPPORTED_LANGUAGES[0];
  const orderedLangs = [
    ...PRIORITY_LANGS.map((code) => SUPPORTED_LANGUAGES.find((l) => l.code === code)).filter(Boolean),
    ...SUPPORTED_LANGUAGES.filter((l) => !PRIORITY_LANGS.includes(l.code)),
  ] as typeof SUPPORTED_LANGUAGES;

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
                <span className="flex-1 text-[15px] font-medium text-white group-hover:text-[#D4AF37] transition-colors truncate">
                  {ui.navActiveEncounter}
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
                  {x.shareApp}
                </p>
                <p className="text-[11px] text-[#A9C5DC]/65 truncate">
                  {x.inviteFriends}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 text-[#A9C5DC]/40 group-hover:text-[#D4AF37] transition-colors" />
            </button>
          </div>

          <hr className="border-[#A9C5DC]/12 mx-2" />

          {/* Section: COMPTE */}
          <div className="space-y-1">
            <h3 className="px-3 text-[11px] font-bold uppercase tracking-wider text-[#A9C5DC]/65 mb-2">
              {x.accountSection}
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

          {/* Section: LANGUE (compact collapsible dropdown) */}
          <div className="px-2">
            <button
              type="button"
              onClick={() => setLangMenuOpen((v) => !v)}
              aria-expanded={langMenuOpen}
              className="flex w-full min-h-[46px] items-center justify-between gap-3 rounded-2xl border border-[#A9C5DC]/18 bg-white/[0.05] px-3.5 text-left transition hover:border-[#D4AF37]/45"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Globe className="h-4.5 w-4.5 text-[#D4AF37] shrink-0" />
                <span className="text-sm font-medium text-white truncate">
                  {x.languageSection} : {activeLangInfo.flag} {activeLangInfo.nativeName}
                </span>
              </span>
              <ChevronDown
                className={`h-4 w-4 text-[#D4AF37] shrink-0 transition-transform duration-200 ${
                  langMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {langMenuOpen && (
              <div className="mt-2 max-h-56 overflow-y-auto rounded-2xl border border-[#D4AF37]/25 bg-[#08132B] p-1.5 space-y-0.5">
                {orderedLangs.map((info) => {
                  const active = currentLang === info.code;
                  return (
                    <button
                      type="button"
                      key={info.code}
                      onClick={() => {
                        onSelectLang(info.code);
                        setLangMenuOpen(false);
                      }}
                      className={`flex w-full min-h-[40px] items-center justify-between gap-2 rounded-xl px-3 text-left text-xs font-medium transition ${
                        active
                          ? 'bg-[#D4AF37]/20 text-[#F2CE5B]'
                          : 'text-[#A9C5DC] hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <span className="text-base leading-none">{info.flag}</span>
                        <span className="truncate">{info.nativeName}</span>
                      </span>
                      {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {onOpenCreations && (
            <div className="px-2">
              <button
                type="button"
                onClick={() => handleItemClick(onOpenCreations)}
                className="flex w-full min-h-[46px] items-center justify-between gap-3 rounded-2xl border border-[#A9C5DC]/18 bg-white/[0.05] px-3.5 text-left transition hover:border-[#D4AF37]/45 group"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <LayoutGrid className="h-4.5 w-4.5 text-[#D4AF37] shrink-0" />
                  <span className="text-sm font-medium text-white group-hover:text-[#D4AF37] transition-colors truncate">
                    Mes créations
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 text-[#A9C5DC]/50 group-hover:text-[#D4AF37] shrink-0 transition-colors" />
              </button>
            </div>
          )}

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
