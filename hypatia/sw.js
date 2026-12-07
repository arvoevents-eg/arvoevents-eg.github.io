/* Hypatia app shell. Network first, cache only as the offline fallback, so a new deploy always wins. */
const CACHE = 'hypatia-v3';

self.addEventListener('install', () => { self.skipWaiting(); });

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  const isPage = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');

  if (isPage) {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req, { cache: 'no-store' });
        const c = await caches.open(CACHE);
        c.put('./index.html', fresh.clone());
        return fresh;
      } catch {
        const c = await caches.open(CACHE);
        return (await c.match('./index.html')) || (await c.match(req)) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    try {
      const fresh = await fetch(req, { cache: 'no-store' });
      const c = await caches.open(CACHE);
      c.put(req, fresh.clone());
      return fresh;
    } catch {
      const c = await caches.open(CACHE);
      return (await c.match(req)) || Response.error();
    }
  })());
});
