// Có mạng thì lấy bản mới nhất, mất mạng thì dùng bản đã lưu.
const CACHE = 'tu-do-v1';
const FILES = ['./', 'index.html', 'style.css', 'rules.js', 'looks.js', 'trip.js', 'buy.js', 'taste.js', 'mix.js', 'db.js', 'app.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // no-cache: luôn hỏi máy chủ có bản mới không, khỏi kẹt file cũ 10 phút.
  e.respondWith(fetch(e.request.url, { cache: 'no-cache' }).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
