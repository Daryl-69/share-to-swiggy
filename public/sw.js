// Minimal service worker: Android only offers "Install app" (and so the share menu entry) when one exists.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return; // shares are POSTs: let them go straight to the server
  event.respondWith(fetch(event.request));
});
