/* Hypatia app shell.
   Network first for the page, the bundle and the stylesheet; the cache is only the
   offline fallback, so a new deploy always wins on the next load.
   Bump CACHE whenever this file changes: activation purges every older cache. */
const CACHE = 'hypatia-v10';
const SHELL = './index.html';

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const c = await caches.open(CACHE);
    try { await c.add(new Request(SHELL, { cache: 'reload' })); } catch (e) {}
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

const RECOVER = `try{if(!sessionStorage.getItem('hypatia.recover')){sessionStorage.setItem('hypatia.recover','1');location.reload();}}catch(e){}`;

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
        if (fresh && fresh.ok) {
          const c = await caches.open(CACHE);
          c.put(SHELL, fresh.clone());
          return fresh;
        }
      } catch (e) {}
      const c = await caches.open(CACHE);
      const hit = (await c.match(SHELL)) || (await c.match(req));
      return hit || new Response('<h1>Hypatia is offline</h1><p>Reconnect and reload.</p>', { headers: { 'content-type': 'text/html; charset=utf-8' } });
    })());
    return;
  }

  event.respondWith((async () => {
    let res = null;
    try {
      res = await fetch(req, { cache: 'no-store' });
      if (res && res.ok) {
        const c = await caches.open(CACHE);
        c.put(req, res.clone());
        return res;
      }
    } catch (e) {}

    const c = await caches.open(CACHE);
    const hit = await c.match(req);
    if (hit) return hit;

    // A stale shell asking for a bundle that no longer exists: reload into the
    // current shell once instead of leaving a blank page.
    const dest = req.destination;
    if (dest === 'script') {
      return new Response(RECOVER, { headers: { 'content-type': 'text/javascript; charset=utf-8' } });
    }
    if (dest === 'style') {
      return new Response('', { headers: { 'content-type': 'text/css; charset=utf-8' } });
    }
    return res || Response.error();
  })());
});

// deploy trigger: ce25 publish (no behaviour change)
// deploy trigger: ce26 publish
// deploy trigger: ce30 publish
// deploy trigger: ce31 publish
// deploy trigger: ce33 publish
// deploy trigger: ce34 publish
// deploy trigger: ce35 publish
// deploy trigger: ce36 publish
// deploy trigger: ce37 publish
