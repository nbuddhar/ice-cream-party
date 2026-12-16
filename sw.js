// Service worker: keeps a copy of the game on the device so it works without internet.
//
// How updates stay fresh (so old art or old code never gets stuck):
//  * Pictures are loaded as "name.svg?v=<VERSION>". Those addresses never change content, so
//    they are served from the saved copy straight away (fast, works offline).
//  * Everything else (the page, code, manifest) is fetched from the internet first, with a short
//    time limit; the saved copy is used only when offline or too slow. So a new version shows up
//    on the next start whenever there is internet.
// Change CACHE only if this file's strategy changes; old caches are deleted on activate.
const CACHE = 'icp-cache-1';
const NETWORK_TIMEOUT_MS = 3500;

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n !== CACHE).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

// Only keep good, plain answers from our own site (not redirects, errors or other sites).
function worthKeeping(req, res) {
  return res && res.ok && !res.redirected && res.type === 'basic' && new URL(req.url).origin === self.location.origin;
}

async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (worthKeeping(req, res)) cache.put(req, res.clone());
  return res;
}

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await Promise.race([
      fetch(req),
      new Promise((_, reject) => setTimeout(() => reject(new Error('slow')), NETWORK_TIMEOUT_MS)),
    ]);
    if (worthKeeping(req, res)) cache.put(req, res.clone());
    return res;
  } catch (e) {
    const hit = (await cache.match(req)) || (req.mode === 'navigate' && (await cache.match('./', { ignoreSearch: true })));
    if (hit) return hit;
    throw e;
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // never touch other sites
  if (url.pathname.includes('/assets/voice/')) return; // voice clips: let the browser handle them
  const versioned = url.searchParams.has('v');
  event.respondWith(versioned ? cacheFirst(req) : networkFirst(req));
});
