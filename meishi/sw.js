// 名刺帳 Service Worker
// ★更新時はこの CACHE_VERSION の数字を上げてください（例 v1.0.0 -> v1.0.1）
// キャッシュ名にバージョンが含まれているので、古いキャッシュが自動で消えて更新が反映されます。
const CACHE_VERSION = 'meishi-v1.0.0';

const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

// インストール：必要ファイルをキャッシュ
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(ASSETS))
  );
  // 新しい SW をすぐ有効化
  self.skipWaiting();
});

// 有効化：古いバージョンのキャッシュを削除
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

// 取得：キャッシュ優先（オフラインでも起動できる）。無ければネットワーク。
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((res) => {
          // 同一オリジンのGETは取得したらキャッシュに保存
          if (res && res.status === 200 && req.url.startsWith(self.location.origin)) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => {
          // オフラインで未キャッシュのページ要求ならトップを返す
          if (req.mode === 'navigate') return caches.match('./index.html');
        });
    })
  );
});
