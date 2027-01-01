// Z2 Hub service worker. v48: shows phone alerts (Firebase Cloud Messaging, data messages) with Acknowledge / Resolved.
// It stores nothing; every page request still goes to the network.
var APP = 'https://script.google.com/macros/s/AKfycbyub0v3U57NyMoSHms3TYrI-B-wxQBsXa4lxUcHMssjlflzW6VCNCJie23DIFbeY-LAbw/exec';
var FRONT = 'https://ops.z2eats.com/';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  if (new URL(e.request.url).origin === self.location.origin) e.respondWith(fetch(e.request));
});

function dataOf(e) {
  var j = {};
  try { j = e.data ? e.data.json() : {}; } catch (x) { try { j = { data: { t: 'Z2 Hub', m: e.data.text() } }; } catch (y) { j = {}; } }
  return j.data || (j.notification ? { t: j.notification.title, m: j.notification.body } : j) || {};
}
self.addEventListener('push', function (e) {
  var d = dataOf(e), pr = Number(d.pr) || 3, acts = [];
  if (d.id && (d.a === 'ack' || d.a === 'ackresolve')) acts.push({ action: 'ack', title: d.a === 'ack' && pr >= 5 ? "I'm on it" : 'Acknowledge' });
  if (d.id && d.a === 'ackresolve') acts.push({ action: 'resolve', title: 'Resolved' });
  if (d.id && pr >= 5 && d.a === 'ack') acts.push({ action: 'open', title: 'Open' });
  var opt = {
    body: d.m || '', tag: d.id || ('z2-' + (d.ms || Date.now())), renotify: true, icon: 'icon-192.png', badge: 'favicon-32.png',
    data: d, actions: acts, silent: pr <= 2, requireInteraction: pr >= 5
  };
  // A silent alert must not name a vibration, not even an empty one: Chrome then refuses the alert and shows its own text
  // "This site has been updated in the background" (seen 30 Dec 2026).
  if (pr > 2) opt.vibrate = pr >= 5 ? [800, 200, 800, 200, 800, 200, 1200] : [300, 120, 300];
  var title = (pr >= 5 ? '🚨 ' : '') + (d.t || 'Z2 Hub');
  // Whatever a phone does not accept: the alert is shown in its plainest form, never lost.
  e.waitUntil(Promise.resolve().then(function () { return self.registration.showNotification(title, opt); })
    .catch(function () { return self.registration.showNotification(title, { body: opt.body, tag: opt.tag, data: d, icon: 'icon-192.png' }); }));
});

function openApp(q) {
  var url = FRONT + (q || '');
  return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].url.indexOf(FRONT) === 0 && 'focus' in list[i]) { if (q === '?open=wait') { list[i].postMessage({ z2: 'open' }); return list[i].focus(); } if (q && list[i].navigate) return list[i].navigate(url).then(function (c) { return c && c.focus(); }); return list[i].focus(); }
    }
    return self.clients.openWindow(url);
  });
}
self.addEventListener('notificationclick', function (e) {
  var n = e.notification, d = n.data || {};
  n.close();
  var who = '&by=' + encodeURIComponent(d.by || '');
  if (e.action === 'ack' && d.id) {
    // Same link as the old Telegram "Acknowledge" button: the app records who acknowledged.
    e.waitUntil(fetch(APP + '?ack=' +encodeURIComponent(d.id) + who, { mode: 'no-cors', credentials: 'omit' })
      .then(function () { return self.registration.showNotification('✓ Acknowledged by you', { body: (d.t || '') + ' · repeats stopped.', tag: d.id, silent: true, icon: 'icon-192.png', badge: 'favicon-32.png' }); })
      .catch(function () { return openApp('?ack=' + encodeURIComponent(d.id) + who); }));
    return;
  }
  if (e.action === 'resolve' && d.id) { e.waitUntil(openApp('?resolve=' + encodeURIComponent(d.id) + who)); return; }
  e.waitUntil(openApp(d.w === '1' ? '?open=wait' : ''));   // v136: a joined alert opens "Waiting for you"
});
