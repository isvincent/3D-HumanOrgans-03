// 人體生理觀測中心 PWA Service Worker
// 支援離線瀏覽、核心解剖模組預快取與 CDN 套件動態快取（嚴格校驗 CSS MIME 型別，完美相容 Vite 與靜態部署）

const CACHE_VERSION = 'bio-observatory-pwa-v1.2.1';
const RUNTIME_CACHE = 'bio-observatory-runtime-v1.2.1';

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './src/style.css',
  './src/main.js',
  './src/data/educationalContent.js',
  './src/simulation/PhysiologyEngine.js',
  './src/audio/BioAudioEngine.js',
  './src/scene/HumanBodyBuilder.js',
  './src/scene/ObservatoryWorldBuilder.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then(async (cache) => {
        await Promise.allSettled(
          PRECACHE_ASSETS.map(async (url) => {
            const isCss = url.endsWith('.css');
            const res = await fetch(url, {
              cache: 'reload',
              headers: isCss ? { Accept: 'text/css,*/*;q=0.1' } : undefined
            });
            if (!res.ok) return null;
            const cType = res.headers.get('content-type') || '';
            // 防止開發伺服器將 HMR JS 包裝腳本誤存為樣式表快取
            if (isCss && !cType.includes('text/css')) return null;
            return cache.put(url, res);
          })
        );
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CACHE_VERSION && k !== RUNTIME_CACHE)
            .map((oldKey) => caches.delete(oldKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (!url.protocol.startsWith('http')) return;
  // 略過 Vite HMR 內部開發請求
  if (
    url.pathname.includes('/@vite') ||
    url.pathname.includes('/node_modules/.vite') ||
    url.search.includes('import') ||
    url.search.includes('t=')
  ) {
    return;
  }

  // 1. 頁面導覽請求：優先嘗試網路，離線時回退至快取的 index.html
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((networkRes) => {
          if (networkRes && networkRes.ok) {
            const copy = networkRes.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put('./index.html', copy));
          }
          return networkRes;
        })
        .catch(async () => {
          return (
            (await caches.match(request)) ||
            (await caches.match('./index.html')) ||
            (await caches.match('./'))
          );
        })
    );
    return;
  }

  // 2. 靜態資源、JavaScript 模組、字型與圖示：校驗型別後採用 Stale-While-Revalidate
  event.respondWith(
    caches.match(request).then((cachedRes) => {
      const validCached =
        cachedRes &&
        !(
          request.destination === 'style' &&
          !(cachedRes.headers.get('content-type') || '').includes('text/css')
        )
          ? cachedRes
          : null;

      const fetchPromise = fetch(request)
        .then((networkRes) => {
          if (networkRes && (networkRes.status === 200 || networkRes.type === 'opaque')) {
            const cType = networkRes.headers.get('content-type') || '';
            const styleMismatch = request.destination === 'style' && !cType.includes('text/css');
            if (!styleMismatch) {
              const copy = networkRes.clone();
              caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
            }
          }
          return networkRes;
        })
        .catch(() => validCached);

      return validCached || fetchPromise;
    })
  );
});
