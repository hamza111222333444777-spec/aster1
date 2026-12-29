import { Lang } from '../types';
import { PrayerSettings } from './prayerTimes';

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isWebPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export function isStandalonePWA(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

async function getReadyRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    const existing = await navigator.serviceWorker.getRegistration('/sw.js');
    if (existing) {
      return await navigator.serviceWorker.ready;
    }
    await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    return await navigator.serviceWorker.ready;
  } catch {
    return null;
  }
}

export async function getActivePushSubscription(): Promise<PushSubscription | null> {
  if (!isWebPushSupported()) return null;
  try {
    const reg = await getReadyRegistration();
    if (!reg) return null;
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

function serializeSettingsForServer(settings: PrayerSettings, lang: Lang) {
  return {
    enabled: settings.enabled,
    city: settings.city,
    country: settings.country,
    method: settings.method,
    useCoords: settings.useCoords,
    lat: settings.lat,
    lng: settings.lng,
    minutesBefore: settings.minutesBefore,
    atTimeAlert: settings.atTimeAlert,
    strongKnock: settings.strongKnock,
    enabledPrayers: {
      Fajr: settings.enabledPrayers.Fajr,
      Dhuhr: settings.enabledPrayers.Dhuhr,
      Asr: settings.enabledPrayers.Asr,
      Maghrib: settings.enabledPrayers.Maghrib,
      Isha: settings.enabledPrayers.Isha,
    },
    lang,
  };
}

export async function subscribeToPrayerPush(
  settings: PrayerSettings,
  lang: Lang
): Promise<{ ok: true } | { ok: false; reason: 'unsupported' | 'denied' | 'error'; message?: string }> {
  if (!isWebPushSupported()) {
    return { ok: false, reason: 'unsupported' };
  }

  let permission = Notification.permission;
  if (permission !== 'granted') {
    try {
      permission = await Notification.requestPermission();
    } catch {
      return { ok: false, reason: 'denied' };
    }
  }
  if (permission !== 'granted') {
    return { ok: false, reason: 'denied' };
  }

  try {
    const reg = await getReadyRegistration();
    if (!reg) return { ok: false, reason: 'error', message: 'SW_UNAVAILABLE' };

    const keyRes = await fetch('/api/prayer-push/vapid-key');
    if (!keyRes.ok) return { ok: false, reason: 'error', message: 'VAPID_FETCH_FAILED' };
    const { publicKey } = (await keyRes.json()) as { publicKey?: string };
    if (!publicKey) return { ok: false, reason: 'error', message: 'VAPID_MISSING' };

    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });
    }

    const saveRes = await fetch('/api/prayer-push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: sub.toJSON(),
        settings: serializeSettingsForServer(settings, lang),
      }),
    });

    if (!saveRes.ok) {
      return { ok: false, reason: 'error', message: `HTTP_${saveRes.status}` };
    }
    return { ok: true };
  } catch {
    return { ok: false, reason: 'error' };
  }
}

export async function syncPrayerPushSettings(settings: PrayerSettings, lang: Lang): Promise<void> {
  try {
    const sub = await getActivePushSubscription();
    if (!sub) return;
    await fetch('/api/prayer-push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: sub.toJSON(),
        settings: serializeSettingsForServer(settings, lang),
      }),
    });
  } catch {
    // ignore transient sync issues
  }
}

export async function unsubscribeFromPrayerPush(): Promise<boolean> {
  try {
    const sub = await getActivePushSubscription();
    if (!sub) return true;
    const endpoint = sub.endpoint;
    await fetch('/api/prayer-push/unsubscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint }),
    }).catch(() => {});
    await sub.unsubscribe();
    return true;
  } catch {
    return false;
  }
}

export async function sendTestPrayerPush(
  settings: PrayerSettings,
  lang: Lang
): Promise<{ ok: boolean; reason?: string }> {
  try {
    const sub = await getActivePushSubscription();
    if (!sub) return { ok: false, reason: 'not_subscribed' };
    const res = await fetch('/api/prayer-push/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: sub.toJSON(),
        settings: serializeSettingsForServer(settings, lang),
        lang,
        knockBurst: settings.strongKnock,
      }),
    });
    if (!res.ok) return { ok: false, reason: `http_${res.status}` };
    return { ok: true };
  } catch {
    return { ok: false, reason: 'network' };
  }
}

export async function ackPrayerPush(): Promise<void> {
  try {
    const sub = await getActivePushSubscription();
    if (!sub) return;
    await fetch('/api/prayer-push/ack', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint: sub.endpoint }),
    });
  } catch {
    // ignore
  }
}

export async function showStrongLocalSwNotification(payload: {
  title: string;
  body: string;
  prayerKey: string;
  offsetMinutes: number;
  knockIndex?: number;
}): Promise<boolean> {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
    return false;
  }
  try {
    const reg = await getReadyRegistration();
    if (reg?.active) {
      reg.active.postMessage({
        type: 'SHOW_STRONG_PRAYER_NOTIFICATION',
        title: payload.title,
        body: payload.body,
        prayerKey: payload.prayerKey,
        offsetMinutes: payload.offsetMinutes,
        knockIndex: payload.knockIndex ?? 1,
      });
      return true;
    }
    if (reg) {
      await reg.showNotification(payload.title, {
        body: payload.body,
        icon: '/icon.svg',
        tag: `aster-prayer-${payload.prayerKey}-${payload.offsetMinutes}-k${payload.knockIndex ?? 1}`,
        requireInteraction: true,
        silent: false,
      });
      return true;
    }
    new Notification(payload.title, { body: payload.body, requireInteraction: true });
    return true;
  } catch {
    return false;
  }
}
