import React, { useState } from 'react';
import {
  ArrowDown,
  Check,
  Copy,
  Download,
  ExternalLink,
  PlusSquare,
  Share,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { useOnlineStatus, usePWAInstall, type IOSBrowserType } from '../hooks/usePWAInstall';

const IOS_BANNER_DISMISS_KEY = 'destina_ios_install_banner_dismissed';

async function copyCurrentUrl(): Promise<boolean> {
  const url = window.location.href;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(url);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = url;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

interface IOSInstallGuideModalProps {
  open: boolean;
  iosBrowser: IOSBrowserType;
  onClose: () => void;
}

const IOSInstallGuideModal: React.FC<IOSInstallGuideModalProps> = ({
  open,
  iosBrowser,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleCopy = async () => {
    const ok = await copyCurrentUrl();
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 3000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-[#060D20]/82 p-0 sm:items-center sm:p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm rounded-t-3xl sm:rounded-3xl border border-[#D4AF37]/35 bg-[#102344] p-5 pb-safe text-white shadow-2xl">
        {/* Grab handle on mobile */}
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#A9C5DC]/30 sm:hidden" />

        {/* Header with DESTINA real Home Screen icon */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/apple-touch-icon.png"
              alt="Icône DESTINA"
              className="h-12 w-12 rounded-2xl border border-[#D4AF37]/40 shadow-md shrink-0"
            />
            <div>
              <h3 className="font-display text-2xl font-semibold text-[#D4AF37] leading-tight">
                Installer DESTINA
              </h3>
              <p className="text-xs text-[#A9C5DC]">
                En 3 gestes sur ton iPhone
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#A9C5DC] hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* In-app browser warning (WhatsApp / Instagram / Facebook / TikTok) */}
        {iosBrowser === 'inapp' && (
          <div className="mt-4 rounded-2xl border border-amber-400/40 bg-amber-500/15 p-3.5 text-xs text-amber-100 space-y-2.5">
            <div className="flex items-start gap-2">
              <ExternalLink className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
              <p className="leading-relaxed">
                Tu es dans un navigateur intégré (WhatsApp, Instagram, etc.). Pour
                installer l’app, <strong>ouvre d’abord ce lien dans Safari</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-3 text-xs font-bold text-[#0A1633] transition hover:bg-amber-300"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Lien copié ! Colle-le dans Safari</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Copier le lien pour Safari</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Chrome / other browser tip */}
        {(iosBrowser === 'chrome' || iosBrowser === 'other') && (
          <div className="mt-4 rounded-2xl border border-[#A9C5DC]/25 bg-[#0A1633]/75 p-3 text-xs text-[#A9C5DC] leading-relaxed flex items-center justify-between gap-2">
            <span>
              Sur <strong className="text-white">{iosBrowser === 'chrome' ? 'Chrome iPhone' : 'ce navigateur'}</strong>,
              le bouton <strong className="text-white">Partager</strong> se trouve en{' '}
              <strong className="text-[#E5CA70]">haut à droite</strong> (ou ouvre le lien dans Safari).
            </span>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-2.5 py-2 text-[11px] font-semibold text-[#E5CA70]"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copié' : 'Copier'}</span>
            </button>
          </div>
        )}

        {/* Visual 3-step guide matching exact iOS icons */}
        <ol className="mt-4 space-y-2.5">
          <li className="flex items-center gap-3 rounded-2xl border border-[#A9C5DC]/15 bg-[#0A1633]/75 p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/20 text-sky-300 border border-sky-400/30">
              <Share className="h-5 w-5" />
            </div>
            <div className="text-xs sm:text-sm leading-snug">
              <span className="font-bold text-[#E5CA70]">1.</span> Appuie sur{' '}
              <strong className="text-white">Partager</strong>{' '}
              <span className="text-[#A9C5DC]">
                ({iosBrowser === 'chrome' ? 'en haut à droite' : 'en bas de Safari'})
              </span>
            </div>
          </li>

          <li className="flex items-center gap-3 rounded-2xl border border-[#A9C5DC]/15 bg-[#0A1633]/75 p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white border border-white/20">
              <PlusSquare className="h-5 w-5" />
            </div>
            <div className="text-xs sm:text-sm leading-snug">
              <span className="font-bold text-[#E5CA70]">2.</span> Descends et touche{' '}
              <strong className="text-white">« Sur l’écran d’accueil »</strong>
            </div>
          </li>

          <li className="flex items-center gap-3 rounded-2xl border border-[#A9C5DC]/15 bg-[#0A1633]/75 p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/20 text-[#E5CA70] border border-[#D4AF37]/40 text-xs font-bold">
              Ajouter
            </div>
            <div className="text-xs sm:text-sm leading-snug">
              <span className="font-bold text-[#E5CA70]">3.</span> Appuie sur{' '}
              <strong className="text-white">« Ajouter »</strong> en haut à droite
            </div>
          </li>
        </ol>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full min-h-[46px] rounded-xl bg-[#D4AF37] px-4 text-sm font-bold text-[#0A1633] transition hover:bg-[#E5CA70]"
        >
          J’ai compris
        </button>

        {/* Pointer toward Safari bottom toolbar Share button */}
        {iosBrowser === 'safari' && (
          <div className="mt-3 flex flex-col items-center text-[#E5CA70] sm:hidden">
            <span className="text-[11px] font-medium">
              Le bouton Partager est juste en bas
            </span>
            <ArrowDown className="mt-0.5 h-5 w-5 animate-bounce" />
          </div>
        )}
      </div>
    </div>
  );
};

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, iosBrowser, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        onClick={() => void install()}
        className={`inline-flex items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/15 text-[#E5CA70] font-medium transition hover:bg-[#D4AF37]/25 whitespace-nowrap shrink-0 min-h-[44px] ${
          compact ? 'px-3 py-2 text-xs' : 'px-4 py-2.5 text-sm'
        }`}
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>Installer</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D4AF37]/45 bg-[#D4AF37]/15 text-[#E5CA70] font-semibold transition hover:bg-[#D4AF37]/25 whitespace-nowrap shrink-0 min-h-[44px] ${
            compact ? 'px-3 py-2 text-xs' : 'px-4 py-2.5 text-sm'
          }`}
        >
          <Share className="h-4 w-4 shrink-0" />
          <span>{compact ? 'Installer' : 'Installer sur iPhone'}</span>
        </button>

        <IOSInstallGuideModal
          open={showIOSGuide}
          iosBrowser={iosBrowser}
          onClose={() => setShowIOSGuide(false)}
        />
      </>
    );
  }

  return null;
};

export const IOSInstallBanner: React.FC = () => {
  const { isInstalled, isIOS, iosBrowser } = usePWAInstall();
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(IOS_BANNER_DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled || !isIOS || dismissed) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(IOS_BANNER_DISMISS_KEY, '1');
    } catch {
      // Ignore storage failures
    }
  };

  return (
    <>
      <div className="sm:hidden flex items-center gap-3 rounded-2xl border border-[#D4AF37]/35 bg-[#142B50]/90 p-3 shadow-lg">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#D4AF37]">
          <Smartphone className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-white truncate">
            Ajouter DESTINA sur l’iPhone
          </p>
          <p className="text-[11px] text-[#A9C5DC] truncate">
            Guide simple en 3 gestes
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className="min-h-[38px] shrink-0 rounded-xl bg-[#D4AF37] px-3 text-xs font-bold text-[#0A1633] hover:bg-[#E5CA70]"
        >
          Installer
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Masquer"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#A9C5DC]/70 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <IOSInstallGuideModal
        open={showGuide}
        iosBrowser={iosBrowser}
        onClose={() => setShowGuide(false)}
      />
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed top-3 left-1/2 z-50 -translate-x-1/2 inline-flex items-center gap-2 rounded-xl border border-amber-400/40 bg-[#142B50]/95 px-4 py-2 text-xs font-medium text-amber-200 backdrop-blur-md">
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>Mode hors ligne — Accueil &amp; Bible disponibles</span>
    </div>
  );
};
