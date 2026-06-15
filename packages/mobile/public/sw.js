/// Service Worker for AgentBridge PWA
/// Handles push notifications and offline caching

const CACHE_NAME = 'agentbridge-v1';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/icon.svg',
  '/manifest.json',
];

// Install — pre-cache shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

// Activate — clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

// Fetch — network-first, fall back to cache
self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Skip API calls and non-GET requests
  if (request.url.includes('/api/') || request.method !== 'GET') {
    return;
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        return response;
      })
      .catch(() => caches.match(request))
  );
});

// Push notifications
self.addEventListener('push', (event) => {
  let data = {
    title: 'AgentBridge',
    body: 'New event requires your attention',
    type: 'approval_request',
    eventId: null,
    source: 'Unknown Agent',
  };

  if (event.data) {
    try {
      const payload = event.data.json();
      data = { ...data, ...payload };
    } catch {
      data.body = event.data.text();
    }
  }

  const options = {
    body: data.body,
    icon: '/icon-192.svg',
    badge: '/icon-192.svg',
    tag: data.eventId || 'agentbridge-notification',
    renotify: true,
    vibrate: [200, 100, 200],
    data: {
      eventId: data.eventId,
      type: data.type,
      url: '/',
    },
    actions: [],
  };

  // Add approve/deny actions for approval requests
  if (data.type === 'approval_request') {
    options.actions = [
      { action: 'approve', title: '✓ Approve' },
      { action: 'deny', title: '✗ Deny' },
    ];
    options.requireInteraction = true;
  }

  event.waitUntil(self.registration.showNotification(data.title, options));
});

// Notification click handling
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const { eventId, type } = event.notification.data || {};

  // Handle approve/deny actions directly from notification
  if (event.action === 'approve' || event.action === 'deny') {
    if (eventId) {
      event.waitUntil(
        respondToEvent(eventId, event.action === 'approve' ? 'approved' : 'denied')
      );
    }
    return;
  }

  // Default click — open/focus the app
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      // Focus existing window
      for (const client of clients) {
        if (client.url.includes(self.location.origin)) {
          client.focus();
          if (eventId) {
            client.postMessage({ type: 'FOCUS_EVENT', eventId });
          }
          return;
        }
      }
      // Open new window
      return self.clients.openWindow('/');
    })
  );
});

// Helper to respond to events from notification actions
async function respondToEvent(eventId, decision) {
  try {
    const response = await fetch(`/api/events/${eventId}/respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventId,
        timestamp: new Date().toISOString(),
        decision,
      }),
    });

    if (!response.ok) {
      console.error('Failed to respond to event:', response.status);
    }
  } catch (err) {
    console.error('Error responding to event:', err);
  }
}
