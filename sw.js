// بيخلي الأبلكيشن يفتح من غير نت. غيّر الرقم مع كل تحديث.
const CACHE = 'masareefi-4';
const FILES = ['./', 'index.html', 'style.css', 'config.js', 'logic.js', 'sync.js', 'icons.js', 'app.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('masareefi-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // لو الموبايل فضّى الكاش، بيتملي تاني لوحده
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(n => {
    if (n.ok) e.waitUntil(c.put(e.request, n.clone()));
    return n;
  }))));
});
