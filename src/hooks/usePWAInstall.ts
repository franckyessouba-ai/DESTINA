import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type IOSBrowserType = 'safari' | 'chrome' | 'inapp' | 'other';

function detectIOSInfo(): { isIOS: boolean; iosBrowser: IOSBrowserType } {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { isIOS: false, iosBrowser: 'other' };
  }
  const ua = navigator.userAgent.toLowerCase();
  const isIOSDevice =
    /iphone|ipad|ipod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  if (!isIOSDevice) {
    return { isIOS: false, iosBrowser: 'other' };
  }

  // Detect common in-app browsers on iOS where "Add to Home Screen" is missing
  const isInApp =
    /fban|fbav|instagram|whatsapp|tiktok|snapchat|linkedinapp|line\/|twitter|micromessenger|messenger/.test(
      ua
    );
  if (isInApp) {
    return { isIOS: true, iosBrowser: 'inapp' };
  }

  if (/crios/.test(ua)) {
    return { isIOS: true, iosBrowser: 'chrome' };
  }

  if (/fxios|edgios|opios|duckduckgo/.test(ua)) {
    return { isIOS: true, iosBrowser: 'other' };
  }

  if (/safari/.test(ua)) {
    return { isIOS: true, iosBrowser: 'safari' };
  }

  return { isIOS: true, iosBrowser: 'other' };
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [iosBrowser, setIosBrowser] = useState<IOSBrowserType>('other');

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const iosInfo = detectIOSInfo();
    setIsIOS(iosInfo.isIOS);
    setIosBrowser(iosInfo.iosBrowser);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    iosBrowser,
    install,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}
