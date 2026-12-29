const STRONG_PRAYER_VIBRATION = [
  1000, 120, 1000, 120, 1000, 150, 600, 100, 600, 100, 1200,
];

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

function showStrongPrayerNotification(payload) {
  const title =
    typeof payload?.title === 'string' && payload.title.trim()
      ? payload.title.slice(0, 120)
      : '🔔🔔 اصحَ! حان وقت الصلاة — أستر';
  const body =
    typeof payload?.body === 'string' ? payload.body.slice(0, 320) : '';
  const prayerKey =
    typeof payload?.prayerKey === 'string' ? payload.prayerKey : 'Prayer';
  const offsetMinutes =
    typeof payload?.offsetMinutes === 'number' ? payload.offsetMinutes : 0;
  const knockIndex =
    typeof payload?.knockIndex === 'number' ? payload.knockIndex : 1;

  // Unique tag per knock so every follow-up knock re-triggers sound, vibration & wake-up banner!
  return self.registration.showNotification(title, {
    body,
    icon: '/icon.svg',
    badge: '/icon.svg',
    tag: `aster-prayer-${prayerKey}-${offsetMinutes}-k${knockIndex}`,
    renotify: true,
    requireInteraction: true,
    silent: false,
    vibrate: STRONG_PRAYER_VIBRATION,
    data: {
      url: '/',
      prayerKey,
      offsetMinutes,
      knockIndex,
    },
    actions: [
      { action: 'ack', title: 'صحيت / أوقف الرنّ' },
      { action: 'open', title: 'افتح أستر' },
    ],
  });
}

async function ackAndClosePrayerNotifications() {
  try {
    const notifications = await self.registration.getNotifications();
    for (const n of notifications) {
      if (n.tag && n.tag.startsWith('aster-prayer-')) {
        n.close();
      }
    }
  } catch {
    // ignore
  }
  try {
    const sub = await self.registration.pushManager.getSubscription();
    if (sub?.endpoint) {
      await fetch('/api/prayer-push/ack', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint: sub.endpoint }),
      });
    }
  } catch {
    // ignore
  }
}

// Background Web Push listener — fires even when the website/tab is completely closed
self.addEventListener('push', (event) => {
  let payload = {};
  if (event.data) {
    try {
      payload = event.data.json();
    } catch {
      payload = { body: event.data.text() };
    }
  }
  event.waitUntil(showStrongPrayerNotification(payload));
});

self.addEventListener('message', (event) => {
  if (event.origin && event.origin !== self.location.origin) return;
  const data = event.data;
  if (!data || typeof data !== 'object') return;

  if (data.type === 'SHOW_STRONG_PRAYER_NOTIFICATION') {
    event.waitUntil(showStrongPrayerNotification(data));
    return;
  }

  if (
    data.type === 'SHOW_TIMER_NOTIFICATION' ||
    data.type === 'SHOW_URGENT_LIVE_NOTIFICATION'
  ) {
    const isUrgent = data.type === 'SHOW_URGENT_LIVE_NOTIFICATION';
    const title =
      typeof data.title === 'string'
        ? data.title.slice(0, 120)
        : 'Tahady Elmzakra Aster';
    const body = typeof data.body === 'string' ? data.body.slice(0, 300) : '';
    event.waitUntil(
      self.registration.showNotification(title, {
        body,
        tag: isUrgent ? 'tahady-live-checkin-urgent' : 'tahady-session-done',
        renotify: true,
        requireInteraction: true,
        silent: false,
        vibrate: isUrgent
          ? [500, 120, 500, 120, 700, 150, 500]
          : [250, 120, 250, 120, 400],
      })
    );
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const isPrayer = event.notification.tag?.startsWith('aster-prayer-');

  if (event.action === 'ack') {
    event.waitUntil(ackAndClosePrayerNotifications());
    return;
  }

  event.waitUntil(
    (async () => {
      if (isPrayer) {
        await ackAndClosePrayerNotifications();
      }
      const clientList = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });
      for (const client of clientList) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow('/');
      }
      return undefined;
    })()
  );
});
