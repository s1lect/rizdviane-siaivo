// Сторінка відкривається й без інтернету. Зашифровані фото кешує сама сторінка (store.js).
const C = 'rs26-shell-4', SHELL = ['./', 'index.html', 'jury.css', 'motion.css', 'gallery.css', 'motion.js', 'store.js', 'jury.js', 'icon.svg', 'icon.png', 'app.webmanifest', 'vendor/docx.js', ...['cyrillic', 'latin'].flatMap(s => ['oranienbaum-' + s + '-400', ...[400, 600, 700].map(w => `golos-text-${s}-${w}`)]).map(f => `vendor/${f}-normal.woff2`), ...['frame', 'frame-s', 'panel', 'silk', 'lamp0', 'lamp1', 'cornice', 'dado', 'rail', 'floor', 'velvet', ...['lobby', 'hall-lystivka', 'hall-palitra', 'hall-dekor', 'hall-symvoly'].flatMap(n => [n, n + '-a', n + '-b'])].map(n => `a/${n}.webp`), 'd/users.json', 'd/ver.json', '../config.js'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(SHELL))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('rs26-shell') && n !== C).map(n => caches.delete(n)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), font = u.pathname.endsWith('.woff2') || u.pathname.includes('/jury/a/');
  if (e.request.method !== 'GET' || u.origin !== location.origin || (u.pathname.includes('/jury/d/') && !u.pathname.endsWith('.json'))) return;
  e.respondWith((async () => {
    const c = await caches.open(C), old = await c.match(e.request, { ignoreSearch: true });
    if (font && old) return old;
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!old) return net;
    // Повільний інтернет: чекаємо 4 секунди й показуємо збережене
    return Promise.race([net.catch(() => old), new Promise(r => setTimeout(r, 4000, old))]);
  })());
});
