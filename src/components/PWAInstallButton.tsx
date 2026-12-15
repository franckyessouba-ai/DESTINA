import React, { useState } from 'react';
import { Download, Share2, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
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
        <span>Installer DESTINA</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/35 bg-[#142B50]/80 text-[#E5CA70] font-medium transition hover:border-[#D4AF37]/60 whitespace-nowrap shrink-0 min-h-[44px] ${
            compact ? 'px-3 py-2 text-xs' : 'px-4 py-2.5 text-sm'
          }`}
        >
          <Share2 className="h-4 w-4 shrink-0" />
          <span>Installer sur iPhone</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060D20]/80 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-3xl border border-[#A9C5DC]/20 bg-[#142B50] p-6 text-white">
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-display text-2xl text-[#D4AF37]">Installer sur iOS</h3>
                <button
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Fermer"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#A9C5DC] hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm text-[#A9C5DC] leading-relaxed list-decimal list-inside">
                <li>Appuyez sur le bouton <strong className="text-white">Partager</strong> dans Safari.</li>
                <li>Sélectionnez <strong className="text-white">Sur l’écran d’accueil</strong>.</li>
                <li>Validez en appuyant sur <strong className="text-white">Ajouter</strong>.</li>
              </ol>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 w-full min-h-[44px] rounded-xl bg-[#D4AF37] px-4 py-2.5 text-sm font-semibold text-[#0A1633] transition hover:bg-[#E5CA70]"
              >
                Compris
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed top-3 left-1/2 z-50 -translate-x-1/2 inline-flex items-center gap-2 rounded-xl border border-amber-400/40 bg-[#142B50]/95 px-4 py-2 text-xs font-medium text-amber-200 backdrop-blur-md">
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>Mode hors ligne — affichage des données en cache</span>
    </div>
  );
};
