// 앱 파일만 미리 담아 두는 서비스 워커. 앱 파일을 고치면 CACHE 의 버전도 올린다.
const CACHE = 'hansol-writer-v1.1.0';
const PREFIX = 'hansol-writer-'; // 같은 도메인의 다른 앱 캐시는 건드리지 않는다.
const ASSETS = [
  './index.html', './studio.html', './manifest.webmanifest',
  './css/archive.css', './css/studio.css',
  './js/archive.js', './js/studio.js', './js/dom.js',
  './js/data/archive.js', './js/data/samples.js',
  './js/core/diagnose.js', './js/core/lexicon.js', './js/core/markup.js', './js/core/diff.js',
  './js/core/library.js', './js/core/export.js', './js/core/storage.js', './js/core/format.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png',
];
const SCOPE = new URL('./', self.location.href).href;
const KNOWN = new Set(ASSETS.map((path) => new URL(path, SCOPE).href));

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE)
    .then((cache) => cache.addAll(ASSETS.map((path) => new Request(path, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  let key = url.origin + url.pathname;
  if (key === SCOPE) key = `${SCOPE}index.html`;
  if (!KNOWN.has(key)) return; // 목록에 없는 요청은 브라우저에 맡긴다.
  event.respondWith(caches.open(CACHE).then(async (cache) => {
    const hit = await cache.match(key);
    if (hit) return hit;
    await cache.add(key); // 캐시가 비워졌으면 같은 출처에서 다시 담는다.
    return cache.match(key);
  }));
});
