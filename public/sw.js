/*
 * Vision Designers service worker.
 *
 * - Pages: network first (with a time limit on slow connections), saved copy when offline,
 *   then the /offline page. The main public pages are saved when the app is installed;
 *   dashboard tabs are saved when staff open the dashboard (see "warm" below).
 * - App files (/_next/static): saved once, never change.
 * - Photos: shown from the saved copy and refreshed in the background.
 * - API calls and sign-in pages always go to the network. Data and changes made offline are
 *   handled by the app itself (saved copy in IndexedDB, outbox that syncs later).
 *
 * Bump VERSION when this file changes so old caches are cleared.
 */
const VERSION = 'v2';
const PAGES = `vd-pages-${VERSION}`;
const STATIC = `vd-static-${VERSION}`;
const IMAGES = `vd-images-${VERSION}`;
const KEEP = [PAGES, STATIC, IMAGES];
const OFFLINE_URL = '/offline';
const PRECACHE = ['/offline', '/', '/collections', '/gallery', '/services', '/book', '/track', '/contact', '/faq', '/journal', '/about', '/weddings'];
const NETWORK_ONLY = ['/api/', '/auth/', '/login', '/reset-password', '/sw.js'];
const PAGE_TIMEOUT_MS = 6000;
const MAX_IMAGES = 250;
const MAX_STATIC = 400;

/** Save a page only if it is a real, final page (not an error or a redirect to sign-in). */
const savable = (res) => res && res.ok && res.type === 'basic' && !res.redirected;

/** The styles and scripts a page needs, so a page saved ahead of time also works offline. */
async function saveAssetsOf(html) {
  const urls = [...new Set(html.match(/\/_next\/static\/[^"'\s)\\]+/g) || [])].slice(0, 120);
  const cache = await caches.open(STATIC);
  await Promise.all(
    urls.map(async (u) => {
      try {
        if (await cache.match(u)) return;
        const res = await fetch(u);
        if (res.ok) await cache.put(u, res);
      } catch {
        /* next time */
      }
    }),
  );
}

async function savePage(url) {
  try {
    const res = await fetch(url, { credentials: 'same-origin', cache: 'no-store' });
    if (!savable(res)) return;
    await saveAssetsOf(await res.clone().text());
    await (await caches.open(PAGES)).put(url, res);
  } catch {
    /* offline or failed: try again next time */
  }
}

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      await savePage(OFFLINE_URL);
      await Promise.all(PRECACHE.slice(1).map(savePage));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (!KEEP.includes(key)) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

/** The app asks us to save pages ahead of time, e.g. every dashboard tab. */
self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'warm' && Array.isArray(data.urls)) {
    const urls = data.urls.filter((u) => typeof u === 'string' && u.startsWith('/') && !u.startsWith('//')).slice(0, 40);
    event.waitUntil(Promise.all(urls.map(savePage)));
  }
});

async function pageFirstNetwork(event) {
  const { request } = event;
  const cache = await caches.open(PAGES);
  const network = fetch(request).then(async (res) => {
    if (savable(res)) await cache.put(request, res.clone());
    return res;
  });
  // Slow connection: show the saved copy after a few seconds; the network answer still updates it.
  const timeout = new Promise((resolve) => setTimeout(resolve, PAGE_TIMEOUT_MS, 'timeout'));
  event.waitUntil(network.catch(() => undefined));
  try {
    const first = await Promise.race([network, timeout]);
    if (first !== 'timeout') return first;
    const saved = await cache.match(request, { ignoreSearch: true });
    return saved || (await network);
  } catch {
    const saved = (await cache.match(request)) || (await cache.match(request, { ignoreSearch: true }));
    return saved || (await cache.match(OFFLINE_URL)) || new Response('You are offline.', { status: 503, headers: { 'Content-Type': 'text/plain' } });
  }
}

async function cacheFirst(request, cacheName, max) {
  const cache = await caches.open(cacheName);
  const saved = await cache.match(request);
  if (saved) return saved;
  const res = await fetch(request);
  if (res.ok) {
    await cache.put(request, res.clone());
    void trim(cacheName, max);
  }
  return res;
}

async function staleWhileRevalidate(event, cacheName, max) {
  const { request } = event;
  const cache = await caches.open(cacheName);
  const saved = await cache.match(request);
  const network = fetch(request)
    .then(async (res) => {
      // Photos from other sites come back "opaque" (status 0); they are still fine to show.
      if (res.ok || res.type === 'opaque') {
        await cache.put(request, res.clone());
        void trim(cacheName, max);
      }
      return res;
    })
    .catch(() => undefined);
  if (saved) {
    event.waitUntil(network);
    return saved;
  }
  return (await network) || new Response('', { status: 504 });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;

  if (sameOrigin) {
    if (NETWORK_ONLY.some((p) => url.pathname.startsWith(p))) return;
    // Next.js page data for in-app navigation: when it fails offline, Next.js loads the full
    // page instead, which we serve below.
    if (request.headers.get('RSC') === '1' || url.searchParams.has('_rsc')) return;
    if (request.mode === 'navigate') return event.respondWith(pageFirstNetwork(event));
    if (url.pathname.startsWith('/_next/static/')) return event.respondWith(cacheFirst(request, STATIC, MAX_STATIC));
    if (request.destination === 'image' || url.pathname.startsWith('/_next/image')) return event.respondWith(staleWhileRevalidate(event, IMAGES, MAX_IMAGES));
    return event.respondWith(staleWhileRevalidate(event, STATIC, MAX_STATIC));
  }

  // Photos from Supabase Storage and other sites.
  if (request.destination === 'image') return event.respondWith(staleWhileRevalidate(event, IMAGES, MAX_IMAGES));
});
