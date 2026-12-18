// Minimal service worker so phones offer "Install". It stores nothing; every request goes to the network.
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  if (new URL(e.request.url).origin === self.location.origin) e.respondWith(fetch(e.request));
});
