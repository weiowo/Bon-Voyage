/* eslint-env serviceworker */
/* eslint-disable no-restricted-globals -- `self` is the worker's global scope. */
/* Bon Voyage service worker.
 *
 * - Pages: network first, so people always get the latest deploy; when the
 *   network is down, the last copy of that page, then /offline.html.
 * - Next.js build assets (/_next/static, hashed and immutable), images and
 *   icons: cache first.
 * - Everything else (Firebase, Google Maps, /api, other origins) is not
 *   touched: those need the network and handle their own caching.
 *
 * Bump VERSION to drop old caches after changing this file.
 */
const VERSION = 'v1';
const PRECACHE = `bv-precache-${VERSION}`;
const PAGES = `bv-pages-${VERSION}`;
const ASSETS = `bv-assets-${VERSION}`;
const KEEP = [PRECACHE, PAGES, ASSETS];
const OFFLINE_URL = '/offline.html';
const MAX_PAGES = 40;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(PRECACHE).then((cache) => cache.addAll([
      OFFLINE_URL,
      '/icons/icon-192.png',
      '/icons/icon-512.png',
    ])),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    const stale = names.filter((n) => n.startsWith('bv-') && !KEEP.includes(n));
    await Promise.all(stale.map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

// The page asks a waiting worker to take over when the user accepts an update.
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

async function trimPages() {
  const cache = await caches.open(PAGES);
  const keys = await cache.keys();
  // Oldest entries come first; keep only the newest MAX_PAGES.
  const old = keys.slice(0, Math.max(0, keys.length - MAX_PAGES));
  await Promise.all(old.map((k) => cache.delete(k)));
}

async function pageFromNetwork(request) {
  try {
    const response = await fetch(request);
    if (response.ok && response.type === 'basic') {
      const cache = await caches.open(PAGES);
      await cache.put(request, response.clone());
      trimPages();
    }
    return response;
  } catch {
    // Same route with other query params still works (e.g. another trip's
    // /schedule?id=…): the page reads the id in the browser.
    const cached = await caches.match(request)
      ?? await caches.match(request, { ignoreSearch: true })
      ?? await caches.match(OFFLINE_URL);
    return cached ?? Response.error();
  }
}

async function assetFromCache(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok && response.type === 'basic') {
    const cache = await caches.open(ASSETS);
    cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(pageFromNetwork(request));
    return;
  }
  if (
    url.pathname.startsWith('/_next/static/')
    || url.pathname.startsWith('/images/')
    || url.pathname.startsWith('/icons/')
  ) {
    event.respondWith(assetFromCache(request));
  }
});
