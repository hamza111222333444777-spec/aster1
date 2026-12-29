export type AlertPermissionStatus = NotificationPermission | 'unsupported';

let swRegistrationPromise: Promise<ServiceWorkerRegistration | null> | null = null;

export function registerAlertServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return Promise.resolve(null);
  }
  if (!swRegistrationPromise) {
    swRegistrationPromise = navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => reg)
      .catch(() => null);
  }
  return swRegistrationPromise;
}

export function getAlertPermissionStatus(): AlertPermissionStatus {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestAlertPermission(): Promise<AlertPermissionStatus> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission !== 'default') {
    return Notification.permission;
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export async function sendSessionCompleteNotification(
  title: string,
  body: string
): Promise<void> {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const options: NotificationOptions & Record<string, unknown> = {
    body,
    tag: 'tahady-session-done',
    renotify: true,
    requireInteraction: true,
    vibrate: [250, 120, 250, 120, 400],
  };

  try {
    const reg = await registerAlertServiceWorker();
    if (reg && typeof reg.showNotification === 'function') {
      await reg.showNotification(title, options);
      return;
    }
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: 'SHOW_TIMER_NOTIFICATION',
        title,
        body,
      });
      return;
    }
  } catch {
    // Fall back to standard Notification constructor below
  }

  try {
    new Notification(title, {
      body,
      tag: 'tahady-session-done',
    });
  } catch {
    // Ignore on mobile browsers where Notification constructor is disallowed without SW
  }
}

export async function sendMotivationNotification(
  title: string,
  body: string
): Promise<void> {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const options: NotificationOptions & Record<string, unknown> = {
    body,
    tag: 'tahady-near-hour',
    renotify: true,
    requireInteraction: false,
    vibrate: [150, 80, 150],
  };

  try {
    const reg = await registerAlertServiceWorker();
    if (reg && typeof reg.showNotification === 'function') {
      await reg.showNotification(title, options);
      return;
    }
  } catch {
    // Fall back below
  }

  try {
    new Notification(title, {
      body,
      tag: 'tahady-near-hour',
    });
  } catch {
    // Ignore on mobile browsers without SW
  }
}

export async function sendUrgentLiveCheckInNotification(
  title: string,
  body: string
): Promise<void> {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const options: NotificationOptions & Record<string, unknown> = {
    body,
    tag: 'tahady-live-checkin-urgent',
    renotify: true,
    requireInteraction: true,
    silent: false,
    vibrate: [500, 120, 500, 120, 700, 150, 500],
  };

  try {
    const reg = await registerAlertServiceWorker();
    if (reg && typeof reg.showNotification === 'function') {
      await reg.showNotification(title, options);
      return;
    }
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: 'SHOW_URGENT_LIVE_NOTIFICATION',
        title,
        body,
      });
      return;
    }
  } catch {
    // Fall back below
  }

  try {
    new Notification(title, {
      body,
      tag: 'tahady-live-checkin-urgent',
      requireInteraction: true,
      silent: false,
    });
  } catch {
    // Ignore on mobile browsers without SW
  }
}
