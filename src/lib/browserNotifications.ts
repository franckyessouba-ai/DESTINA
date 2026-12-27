// Helper for browser / PWA OS notifications and lightweight local unread tracking (0 extra Firestore writes)

export type BrowserNotifPermission = NotificationPermission | 'unsupported';

export function getBrowserNotifPermission(): BrowserNotifPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotifPermission(): Promise<BrowserNotifPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    const perm = await Notification.requestPermission();
    return perm;
  } catch {
    return Notification.permission;
  }
}

export async function showDeviceNotification(
  title: string,
  body: string,
  tag?: string,
  onClickUrl?: string
): Promise<void> {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const options: NotificationOptions = {
    body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag,
    data: { url: onClickUrl || window.location.href },
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, options);
        return;
      }
    }
  } catch {
    // Fallback below
  }

  try {
    const notif = new Notification(title, options);
    if (onClickUrl) {
      notif.onclick = () => {
        window.focus();
        window.location.href = onClickUrl;
        notif.close();
      };
    }
  } catch {
    // Ignore restricted environments
  }
}

export function getLocalSeenMs(key: string, defaultMs = 0): number {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return defaultMs;
    const n = Number(raw);
    return Number.isFinite(n) ? n : defaultMs;
  } catch {
    return defaultMs;
  }
}

export function setLocalSeenMs(key: string, ms: number): void {
  try {
    localStorage.setItem(key, String(ms));
  } catch {
    // Ignore storage quota errors
  }
}
