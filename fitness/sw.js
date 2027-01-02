// Keeps the whole app on the phone, so it opens without internet. VERSION is stamped by claude/scripts/publish_site.py:
// a new version is fetched as a whole, and shows the next time the app opens.
const VERSION = 'b98ef32', CACHE = 'fitness-' + VERSION;
const FILES = ['./', 'app.css', 'app.js', 'data.js', 'store.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'fonts/antonio-500.woff2', 'fonts/figtree-400.woff2', 'fonts/figtree-600.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
// Only this app's own caches: the website shares its address with other apps.
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('fitness-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const scope = self.registration.scope;
  if (e.request.method !== 'GET' || !e.request.url.startsWith(scope)) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request.mode === 'navigate' ? scope : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
