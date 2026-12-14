/* Service Worker：缓存本站静态资源，断网也可打开应用外壳。
   CDN 资源（OCR 引擎/字体）与云识别接口仅在线使用，不做缓存。 */
const CACHE = 'kp-v1';
const ASSETS = ['./', './index.html', './manifest.webmanifest',
  './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  /* 云 OCR 接口与跨域请求：直连不缓存 */
  if (url.origin !== self.location.origin) return;
  /* 同源静态资源：缓存优先，网络回填 */
  e.respondWith(
    caches.match(e.request).then(hit => {
      if (hit) return hit;
      return fetch(e.request).then(resp => {
        if (resp && resp.ok) {
          const cp = resp.clone();
          caches.open(CACHE).then(c => c.put(e.request, cp));
        }
        return resp;
      }).catch(() => caches.match('./index.html'));
    })
  );
});