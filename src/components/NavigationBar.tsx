import React from 'react';
import {
  BookOpen,
  Compass,
  HeartHandshake,
  Home,
  MessageCircle,
  Shield,
  User,
  Users,
} from 'lucide-react';
import type { AppScreen } from '../types/destina';
import type { LanguageCode } from '../data/translations';
import { TRANSLATIONS } from '../data/translations';
import { LanguageSelector } from './LanguageSelector';

interface NavigationBarProps {
  currentScreen: AppScreen;
  hasActiveEncounter: boolean;
  isAdmin: boolean;
  currentLang: LanguageCode;
  onSelectLang: (lang: LanguageCode) => void;
  onNavigate: (screen: AppScreen) => void;
}

export const NavigationBar: React.FC<NavigationBarProps> = ({
  currentScreen,
  hasActiveEncounter,
  isAdmin,
  currentLang,
  onSelectLang,
  onNavigate,
}) => {
  const t = TRANSLATIONS[currentLang] || TRANSLATIONS.fr;

  const NAV_ITEMS: { id: AppScreen; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'home', label: t.home, icon: Home },
    { id: 'bottle', label: t.bottles, icon: Compass },
    { id: 'community', label: t.community, icon: Users },
    { id: 'prayers', label: t.prayers, icon: HeartHandshake },
    { id: 'space', label: t.space, icon: User },
  ];

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:flex-col border-r border-[#A9C5DC]/15 bg-[#0A1633]/92 backdrop-blur-md z-30 px-4 py-6">
        <div className="flex items-center justify-between">
          <button
            onClick={() => onNavigate('home')}
            className="text-left font-display text-3xl font-semibold tracking-[0.16em] text-[#D4AF37]"
          >
            {t.appName}
          </button>
        </div>
        <p className="mt-1 px-3 text-xs text-[#A9C5DC]/80">
          {t.slogan}
        </p>

        <div className="mt-4 px-3">
          <LanguageSelector currentLang={currentLang} onSelectLang={onSelectLang} compact />
        </div>

        <nav className="mt-8 flex-1 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              currentScreen === item.id ||
              (item.id === 'home' && (currentScreen === 'chat' || currentScreen === 'revelation'));
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`flex w-full min-h-[44px] items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition ${
                  active
                    ? 'bg-[#142B50] text-[#D4AF37]'
                    : 'text-[#A9C5DC] hover:bg-[#142B50]/50 hover:text-white'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}

          <button
            onClick={() => onNavigate('bible')}
            className={`flex w-full min-h-[44px] items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition ${
              currentScreen === 'bible'
                ? 'bg-[#142B50] text-[#D4AF37]'
                : 'text-[#A9C5DC] hover:bg-[#142B50]/50 hover:text-white'
            }`}
          >
            <BookOpen className="h-5 w-5 shrink-0" />
            <span className="whitespace-nowrap">Ma Bible</span>
          </button>

          {hasActiveEncounter && (
            <button
              onClick={() => onNavigate('chat')}
              className={`mt-4 flex w-full min-h-[44px] items-center gap-3 rounded-xl border px-3.5 text-sm font-medium transition ${
                currentScreen === 'chat' || currentScreen === 'revelation'
                  ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E5CA70]'
                  : 'border-[#D4AF37]/35 bg-[#D4AF37]/10 text-[#E5CA70] hover:bg-[#D4AF37]/20'
              }`}
            >
              <MessageCircle className="h-5 w-5 shrink-0" />
              <span className="whitespace-nowrap">Rencontre active</span>
            </button>
          )}

          {isAdmin && (
            <button
              onClick={() => onNavigate('admin')}
              className={`mt-2 flex w-full min-h-[44px] items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition ${
                currentScreen === 'admin'
                  ? 'bg-[#142B50] text-[#D4AF37]'
                  : 'text-[#A9C5DC]/80 hover:bg-[#142B50]/50 hover:text-white'
              }`}
            >
              <Shield className="h-5 w-5 shrink-0" />
              <span className="whitespace-nowrap">Modération</span>
            </button>
          )}
        </nav>

        <p className="px-3 text-[11px] text-[#A9C5DC]/60 leading-relaxed">
          Aucune recherche de profil. Une seule rencontre à la fois.
        </p>
      </aside>

      {/* Mobile Bottom Tab Bar (strictly compact <= 15% cap) */}
      <nav
        aria-label="Navigation principale"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[#A9C5DC]/18 bg-[#0A1633]/94 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = currentScreen === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`relative flex flex-col items-center justify-center min-h-[48px] transition ${
                  active ? 'text-[#D4AF37]' : 'text-[#A9C5DC]/80 hover:text-white'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="mt-1 text-[10px] font-medium whitespace-nowrap">
                  {item.label}
                </span>
                {item.id === 'home' && hasActiveEncounter && (
                  <span className="absolute top-2 right-[28%] h-2 w-2 rounded-full bg-[#D4AF37]" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
