/* Firebase Cloud Messaging background worker.
 *
 * A plain static file: the app registers it as
 *   /firebase-messaging-sw.js?apiKey=…&projectId=…
 * so the (public) Firebase web config arrives in the query string and no build step
 * has to rewrite this file. Nothing secret is ever placed here.
 */
/* global importScripts, firebase, clients */

importScripts('https://www.gstatic.com/firebasejs/11.0.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.0.2/firebase-messaging-compat.js');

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

if (config.apiKey && config.projectId && config.messagingSenderId && config.appId) {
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
