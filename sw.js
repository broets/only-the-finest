// Keeps a copy of each page and its parts so they still open with no signal. The network always goes first.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== location.origin || !(q.mode === 'navigate' || ['script', 'style'].includes(q.destination) || /\/data\/places\.json$/.test(u.pathname))) return;
  e.respondWith((async () => {
    const box = await caches.open('finest-2'), saved = await box.match(u.pathname);
    const net = fetch(q).then(r => { if (r.ok) e.waitUntil(box.put(u.pathname, r.clone())); return r; });
    if (!saved) return net;
    net.catch(() => {});
    return Promise.race([net.catch(() => saved), new Promise(ok => setTimeout(() => ok(saved), 6000))]);
  })());
});
