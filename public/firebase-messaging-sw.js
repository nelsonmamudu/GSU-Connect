/* Firebase Cloud Messaging background worker, and the installability worker.
 *
 * One worker, two jobs:
 *
 *   1. Push. The app registers this file as
 *        /firebase-messaging-sw.js?apiKey=…&projectId=…
 *      so the (public) Firebase web config arrives in the query string and no
 *      build step has to rewrite this file. Nothing secret is ever placed here.
 *   2. Installability. Chrome will only offer "Add to home screen" for a site
 *      whose service worker handles `fetch`, so that is the one thing this file
 *      must also do.
 *
 * It deliberately does NOT cache anything. A navigation is passed straight to
 * the network, so a new deploy is picked up on the next load instead of serving
 * yesterday's index.html out of a cache. There is no offline shell: the app's
 * own offline handling is in the page, and a cached app shell would go stale
 * silently. The install prompt itself is a window event (`beforeinstallprompt`)
 * and is handled in src/components/PwaInstallGate.tsx; the worker only makes
 * the site installable.
 */
/* global importScripts, firebase, clients */

const params = new URLSearchParams(self.location.search);
const config = {
  apiKey: params.get('apiKey') || '',
  authDomain: params.get('authDomain') || '',
  projectId: params.get('projectId') || '',
  storageBucket: params.get('storageBucket') || '',
  messagingSenderId: params.get('messagingSenderId') || '',
  appId: params.get('appId') || '',
};

const targetFor = (link) => {
  if (!link) return self.location.origin + '/';
  return self.location.origin + '/' + String(link).replace(/^\/+/, '');
};

// The Firebase compat scripts are only fetched when this worker was registered
// with a config. A build with no VITE_FIREBASE_* values (or a plain static
// preview) then registers a worker that costs nothing but the installability
// fetch handler below.
if (config.apiKey && config.projectId && config.messagingSenderId && config.appId) {
  importScripts('https://www.gstatic.com/firebasejs/11.0.2/firebase-app-compat.js');
  importScripts('https://www.gstatic.com/firebasejs/11.0.2/firebase-messaging-compat.js');

  firebase.initializeApp(config);
  const messaging = firebase.messaging();

  messaging.onBackgroundMessage((payload) => {
    const note = payload.notification || {};
    const data = payload.data || {};
    self.registration.showNotification(note.title || data.title || 'GSU Connect', {
      body: note.body || data.body || '',
      icon: '/favicon.ico',
      badge: '/favicon.ico',
      tag: data.entity_id || undefined,
      data: { link: data.link || '' },
    });
  });
}

// Take control on the first load so push works without a reload, and so the
// fetch handler below is live for the navigation that is already in flight.
self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// The installability fetch handler, and nothing more. Navigations go to the
// network: no cache is read and no response is stored, so a deploy is live the
// moment a student reloads. Other requests (assets, API calls) are left to the
// browser entirely — this worker must never become a cache.
self.addEventListener('fetch', (event) => {
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request));
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const link = (event.notification.data && event.notification.data.link) || '';
  const target = targetFor(link);

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      for (const client of windows) {
        if (client.url.startsWith(self.location.origin)) {
          client.focus();
          if (link && 'navigate' in client) return client.navigate(target);
          return undefined;
        }
      }
      return clients.openWindow(target);
    })
  );
});
