import React from 'react';
import {
  BookOpen,
  Compass,
  HeartHandshake,
  Home,
  Menu,
  MessageCircle,
  MoreHorizontal,
  Shield,
  Users,
} from 'lucide-react';
import type { AppScreen } from '../types/destina';
import type { LanguageCode } from '../data/translations';
import { TRANSLATIONS } from '../data/translations';
import { useUI } from '../context/LanguageContext';

interface NavigationBarProps {
  currentScreen: AppScreen;
  hasActiveEncounter: boolean;
  hideMobileBar?: boolean;
  unreadBottleCount?: number;
  unreadCommunityCount?: number;
  unreadPrayerCount?: number;
  openReportsCount?: number;
  isAdmin: boolean;
  currentLang: LanguageCode;
  onSelectLang?: (lang: LanguageCode) => void;
  onNavigate: (screen: AppScreen) => void;
  onOpenMenu?: () => void;
}

export const NavigationBar: React.FC<NavigationBarProps> = ({
  currentScreen,
  hasActiveEncounter,
  hideMobileBar = false,
  unreadBottleCount = 0,
  unreadCommunityCount = 0,
  unreadPrayerCount = 0,
  openReportsCount = 0,
  isAdmin,
  currentLang,
  onNavigate,
  onOpenMenu,
}) => {
  const t = TRANSLATIONS[currentLang] || TRANSLATIONS.fr;
  const { ui, x } = useUI();

  const NAV_ITEMS: { id: AppScreen; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'home', label: t.home, icon: Home },
    { id: 'bottle', label: t.bottles, icon: Compass },
    { id: 'community', label: t.community, icon: Users },
    { id: 'prayers', label: t.prayers, icon: HeartHandshake },
    { id: 'space', label: ui.spaceTitle || 'Plus', icon: MoreHorizontal },
  ];

  const isBottleContext =
    currentScreen === 'bottle' || currentScreen === 'chat' || currentScreen === 'revelation';

  const getBadgeCount = (id: AppScreen) => {
    if (id === 'bottle') return unreadBottleCount;
    if (id === 'community') return unreadCommunityCount;
    if (id === 'prayers') return unreadPrayerCount;
    if (id === 'space' && isAdmin) return openReportsCount;
    return 0;
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:flex-col border-r border-[#A9C5DC]/14 bg-[#08132B]/94 backdrop-blur-md z-30 px-4 py-6">
        <div className="px-2">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="text-left font-display text-3xl font-semibold tracking-[0.16em] text-[#D4AF37]"
            >
              {t.appName}
            </button>
            {onOpenMenu && (
              <button
                type="button"
                onClick={onOpenMenu}
                aria-label={x.openMenu}
                title={x.menuLabel}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#A9C5DC]/18 bg-[#102244]/85 text-[#A9C5DC] transition hover:border-[#D4AF37]/45 hover:text-white active:scale-95"
              >
                <Menu className="h-4.5 w-4.5" />
              </button>
            )}
          </div>
          <p className="mt-1 text-xs text-[#A9C5DC]/75 leading-snug">
            {t.slogan}
          </p>
        </div>

        <nav className="mt-8 flex-1 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.id === 'bottle' ? isBottleContext : currentScreen === item.id;
            const badgeCount = getBadgeCount(item.id);
            return (
              <button
                type="button"
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`relative flex w-full min-h-[44px] items-center justify-between gap-3 rounded-xl px-3.5 text-sm font-medium transition ${
                  active
                    ? 'bg-[#142B50] text-[#D4AF37]'
                    : 'text-[#A9C5DC] hover:bg-[#142B50]/45 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="h-5 w-5 shrink-0" />
                  <span className="whitespace-nowrap truncate">{item.label}</span>
                </span>
                {badgeCount > 0 ? (
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#D4AF37] px-1.5 text-[10px] font-bold text-[#0A1633] tabular-nums shrink-0">
                    {badgeCount > 9 ? '9+' : badgeCount}
                  </span>
                ) : (
                  item.id === 'bottle' &&
                  hasActiveEncounter && (
                    <span className="h-2 w-2 rounded-full bg-[#D4AF37] shrink-0" />
                  )
                )}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => onNavigate('bible')}
            className={`flex w-full min-h-[44px] items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition ${
              currentScreen === 'bible'
                ? 'bg-[#142B50] text-[#D4AF37]'
                : 'text-[#A9C5DC] hover:bg-[#142B50]/45 hover:text-white'
            }`}
          >
            <BookOpen className="h-5 w-5 shrink-0" />
            <span className="whitespace-nowrap">{ui.navBible}</span>
          </button>

          {hasActiveEncounter && (
            <button
              type="button"
              onClick={() => onNavigate('chat')}
              className={`mt-4 flex w-full min-h-[44px] items-center gap-3 rounded-xl border px-3.5 text-sm font-medium transition ${
                currentScreen === 'chat' || currentScreen === 'revelation'
                  ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E5CA70]'
                  : 'border-[#D4AF37]/30 bg-[#D4AF37]/10 text-[#E5CA70] hover:bg-[#D4AF37]/18'
              }`}
            >
              <MessageCircle className="h-5 w-5 shrink-0" />
              <span className="whitespace-nowrap">{ui.navActiveEncounter}</span>
            </button>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className={`mt-2 flex w-full min-h-[44px] items-center justify-between gap-2 rounded-xl px-3.5 text-sm font-medium transition ${
                currentScreen === 'admin'
                  ? 'bg-[#142B50] text-[#D4AF37]'
                  : 'text-[#A9C5DC]/80 hover:bg-[#142B50]/45 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Shield className="h-5 w-5 shrink-0" />
                <span className="whitespace-nowrap">{ui.navModeration}</span>
              </span>
              {openReportsCount > 0 && (
                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#D4AF37] px-1.5 text-[11px] font-bold text-[#0A1633] tabular-nums">
                  {openReportsCount > 99 ? '99+' : openReportsCount}
                </span>
              )}
            </button>
          )}
        </nav>

        <p className="px-3 text-[11px] text-[#A9C5DC]/55 leading-relaxed">
          {ui.navTagline}
        </p>
      </aside>

      {/* Mobile Bottom Tab Bar (hidden inside chat so mobile keyboard + composer breathe) */}
      {!hideMobileBar && currentScreen !== 'chat' && (
        <nav
          aria-label={x.menuLabel}
          className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-[#A9C5DC]/16 bg-[#08132B]/96 backdrop-blur-md pb-safe overflow-visible"
        >
          <div className="grid grid-cols-5 h-16 items-center overflow-visible">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                item.id === 'bottle' ? isBottleContext : currentScreen === item.id;
              const badgeCount = getBadgeCount(item.id);
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`destina-nav-btn relative flex flex-col items-center justify-center min-h-[48px] select-none focus-visible:outline-none ${
                    active
                      ? 'destina-nav-btn-active text-[#F2CE5B]'
                      : 'text-[#8FA5BF]/55 hover:text-[#C4D5E8]'
                  }`}
                >
                  <span
                    className={`relative flex items-center justify-center rounded-2xl p-1.5 transition-all duration-200 ${
                      active ? 'bg-[#D4AF37]/16 destina-nav-glow' : ''
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 transition-colors duration-200 ${
                        active ? 'text-[#F2CE5B] drop-shadow-[0_0_8px_rgba(242,206,91,0.55)]' : ''
                      }`}
                    />
                    {badgeCount > 0 ? (
                      <span className="absolute -top-1 -right-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#D4AF37] px-1 text-[9px] font-bold text-[#0A1633] tabular-nums">
                        {badgeCount > 9 ? '9+' : badgeCount}
                      </span>
                    ) : (
                      item.id === 'bottle' &&
                      hasActiveEncounter && (
                        <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-[#D4AF37]" />
                      )
                    )}
                  </span>
                  <span
                    className={`mt-0.5 text-[10px] whitespace-nowrap transition-all duration-200 ${
                      active
                        ? 'font-bold text-[#F2CE5B] drop-shadow-[0_2px_6px_rgba(212,175,55,0.45)]'
                        : 'font-medium text-[#8FA5BF]/55'
                    }`}
                  >
                    {item.label}
                  </span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="mt-0.5 h-1 w-4 rounded-full bg-[#F2CE5B] shadow-[0_0_10px_rgba(242,206,91,0.85)]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </>
  );
};
