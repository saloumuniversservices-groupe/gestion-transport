/* Gestion Transport Pro — démarrage instantané : les fichiers du logiciel (avec leur numéro de version) sont gardés dans l'appareil ;
   la page d'accueil est toujours redemandée au réseau d'abord, pour recevoir chaque nouvelle version. Les données ne passent jamais par ici. */
var CACHE = 'gtp-v1';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (n) { return n !== CACHE; }).map(function (n) { return caches.delete(n); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  var same = u.origin === self.location.origin, fb = u.hostname === 'www.gstatic.com' && /\/firebasejs\//.test(u.pathname);
  if (!same && !fb) return; /* base de données, connexion, cartes : jamais touchées */
  if (same && /version\.json$/.test(u.pathname)) return;
  if (r.mode === 'navigate' || (same && /\/(index\.html)?$/.test(u.pathname))) {
    /* seule la vraie page d'accueil est gardée pour ouvrir sans réseau (v58 : merci.html prenait sa place) */
    var accueil = /\/(index\.html)?$/.test(u.pathname);
    /* une adresse neuve à chaque fois : le serveur ne rend jamais une ancienne page gardée (mise à jour rapide, v35) */
    e.respondWith(fetch(u.origin + u.pathname + (u.search ? u.search + '&' : '?') + 't=' + Date.now(), { cache: 'no-store', credentials: 'same-origin' }).then(function (res) { var c = res.clone(); if (res.ok && accueil) caches.open(CACHE).then(function (ca) { ca.put('/', c); }); return res; }).catch(function () { return caches.match('/').then(function (m) { return m || caches.match(r); }); }));
    return;
  }
  if (fb || u.search.indexOf('v=') >= 0 || /\.(png|jpg|jpeg|svg|webp|ico|woff2?)$/.test(u.pathname)) {
    e.respondWith(caches.match(r).then(function (m) { return m || fetch(r).then(function (res) { if (res.ok || res.type === 'opaque') { var c = res.clone(); caches.open(CACHE).then(function (ca) { ca.put(r, c); }); } return res; }); }));
  }
});
