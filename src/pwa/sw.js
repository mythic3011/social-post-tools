'use strict';
const CACHE = 'social-post-tools-pwa-shell-v2';
const SHELL = [
  './', './index.html', './install.html', './settings.html', './link-lab.html', './share-target.html', './capture-handoff.html', './privacy.html', './404.html',
  './assets/app.css', './install-bootstrap.js', './provider-policy.js', './link-lab.js', './share-target-enhancements.js', './app.js', './social-post-core.js', './providers.data.js', './manifest.webmanifest',
  './js/components.js', './js/settings-store.js', './js/install-manager.js', './js/share-actions.js', './js/page-settings.js', './js/page-share-target.js', './js/page-capture-handoff.js',
  './icons/icon-192.png', './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response?.ok) await cache.put(request, response.clone());
    return response;
  } catch {
    return (await cache.match(request, { ignoreSearch: true }))
      || (request.mode === 'navigate' ? await cache.match('./404.html') : undefined)
      || Response.error();
  }
}

// Share and capture-handoff navigations carry private query data. Serve the
// cached shell instead of forwarding that query to the origin.
const PRIVATE_NAV = [
  ['./share-target.html', '/share-target.html'],
  ['./capture-handoff.html', '/capture-handoff.html'],
];

function cachedShell(path) {
  return caches.match(path).then((cached) => cached || fetch(path));
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;

  const privateNav = PRIVATE_NAV.find(([, suffix]) => event.request.mode === 'navigate' && url.pathname.endsWith(suffix));
  if (privateNav) {
    event.respondWith(cachedShell(privateNav[0]));
    return;
  }

  // Userscript install/update endpoints are deliberately network-only so a
  // service-worker cache cannot pin an old release.
  if (url.pathname.includes('/install/')) {
    event.respondWith(fetch(event.request));
    return;
  }

  // Navigations and install-critical metadata/code prefer the network, then
  // fall back to the precache. This reduces stale-install UI after a deploy
  // while preserving offline startup.
  if (
    event.request.mode === 'navigate'
    || /\.(?:js|css|webmanifest)$/i.test(url.pathname)
  ) {
    event.respondWith(networkFirst(event.request));
    return;
  }

  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request)));
});