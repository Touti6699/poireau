/* Garde l'application sur le téléphone pour l'ouvrir sans réseau.
   Réseau d'abord : une mise à jour sur GitHub arrive toute seule à la prochaine ouverture. */
const CACHE = 'poireau-1';
const FICHIERS = ['./', 'index.html', 'manifest.webmanifest', 'icone-180.png', 'icone-192.png', 'icone-512.png', 'icone-masque-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('poireau-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;   // les échanges avec Google ne passent jamais par le cache
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const x = r.clone(); caches.open(CACHE).then(c => c.put(e.request, x)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
