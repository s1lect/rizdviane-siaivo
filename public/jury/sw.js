// Сторінка відкривається й без інтернету. Зашифровані фото кешує сама сторінка (store.js).
const C = 'rs26-shell-1', SHELL = ['./', 'index.html', 'jury.css', 'store.js', 'jury.js', 'icon.svg', 'icon.png', 'app.webmanifest', 'vendor/docx.js', ...['400', '600', '700'].flatMap(w => ['cyrillic', 'latin'].map(s => `vendor/commissioner-${s}-${w}-normal.woff2`)), 'vendor/dela-gothic-one-cyrillic-400-normal.woff2', 'vendor/dela-gothic-one-latin-400-normal.woff2', '../config.js', '../art.js'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(SHELL))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('rs26-shell') && n !== C).map(n => caches.delete(n)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), font = u.pathname.endsWith('.woff2');
  if (e.request.method !== 'GET' || u.origin !== location.origin || (u.pathname.includes('/jury/d/') && !u.pathname.endsWith('ver.json'))) return;
  e.respondWith((async () => {
    const c = await caches.open(C), old = await c.match(e.request, { ignoreSearch: true });
    if (font && old) return old;
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!old) return net;
    // Повільний інтернет: чекаємо 4 секунди й показуємо збережене
    return Promise.race([net.catch(() => old), new Promise(r => setTimeout(r, 4000, old))]);
  })());
});
