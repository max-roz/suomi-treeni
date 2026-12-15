const CACHE_NAME = 'suomi-treeni-v157';
const ASSETS = [
  './',
  './index.html',
  './sanasto.html',
  './verbit.html',
  './sijamuodot.html',
  './kpt.html',
  './numerot.html',
  './paikallissijat.html',
  './sanatyypit.html',
  './rektiot.html',
  './imperatiivi.html',
  './style.css',
  './core.js',
  './manifest.json?v=2',
  './icon-v2.svg',
  './icon-192.png?v=2'
];


self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(ASSETS.map((url) => cache.add(url)))
    )
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  if (e.request.url.includes('mc.yandex.ru')) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});









