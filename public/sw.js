const CACHE_NAME = 'focusflow-pwa-v3';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/offline.html',
  '/manifest.webmanifest',
  '/logo.png',
  '/icons/icon48.png',
  '/icons/icon128.png',
  '/icons/icon192.png',
  '/icons/icon512.png',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) => {
            if (key !== CACHE_NAME) return caches.delete(key);
            return undefined;
          }),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

function networkFirst(request, fallbackUrl) {
  return fetch(request)
    .then((res) => {
      if (res && res.status === 200 && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
      }
      return res;
    })
    .catch(() =>
      caches.match(request).then((c) => c || (fallbackUrl ? caches.match(fallbackUrl) : undefined)),
    );
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  // Never cache cross-origin, auth, or API responses in shared SW cache
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.includes('auth')) return;

  if (event.request.mode === 'navigate') {
    event.respondWith(networkFirst(event.request, '/offline.html'));
    return;
  }

  // Only content-hashed chunks/assets are safe for cache-first
  const isHashedAsset =
    url.pathname.startsWith('/chunks/') || url.pathname.startsWith('/assets/');

  if (!isHashedAsset) {
    event.respondWith(networkFirst(event.request));
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        const contentType = response.headers.get('content-type') || '';
        if (
          !response ||
          response.status !== 200 ||
          response.type !== 'basic' ||
          contentType.includes('text/html')
        ) {
          return response;
        }
        const responseToCache = response.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });
        return response;
      });
    }),
  );
});
