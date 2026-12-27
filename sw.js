// Keeps one copy of the page so it still opens with no signal. The network always goes first.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith((async () => {
    const box = await caches.open('finest'), saved = await box.match('page');
    const net = fetch(e.request).then(r => { if (r.ok) e.waitUntil(box.put('page', r.clone())); return r; });
    if (!saved) return net;
    net.catch(() => {});
    return Promise.race([net.catch(() => saved), new Promise(ok => setTimeout(() => ok(saved), 6000))]);
  })());
});
