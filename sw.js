/* KGT Studio Tools Service Worker - Network-first for HTML/CSS/JS with offline fallback */
const CACHE_NAME = 'kgt-studio-tools-v8';

const LOCAL_ASSETS = [
  './',
  './index.html',
  './style.css',
  './script.js',
  './manifest.json',
  './logo.png',
  './insta.png'
];

const CDN_ASSETS = [
  'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.2/jspdf.umd.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
  'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js',
  'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js',
  'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js',
  'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js',
  'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1/tesseract-core.wasm.js'
];

const OCR_LANG_HOSTS = ['tessdata.projectnaptha.com', 'storage.googleapis.com'];

function isValidAssetResponse(urlStr, res) {
  if (!res || !res.ok) return false;
  var ct = (res.headers.get('content-type') || '').toLowerCase();
  if (/\.css(\?|$)/i.test(urlStr)) return ct.indexOf('text/css') >= 0;
  if (/\.js(\?|$)/i.test(urlStr)) return ct.indexOf('javascript') >= 0;
  if (/\.json(\?|$)/i.test(urlStr)) return ct.indexOf('json') >= 0;
  if (/\.png(\?|$)/i.test(urlStr)) return ct.indexOf('image/') >= 0;
  return true;
}

function isCoreCodeAsset(pathname) {
  return pathname.endsWith('/') || /\.(html|css|js)$/i.test(pathname);
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.allSettled(
        LOCAL_ASSETS.map(async (url) => {
          try {
            var headers = /\.css$/i.test(url) ? { Accept: 'text/css' } : undefined;
            var res = await fetch(new Request(url, { cache: 'reload', headers: headers }));
            if (isValidAssetResponse(url, res)) {
              await cache.put(url, res);
            }
          } catch (e) {}
        })
      );
      await Promise.allSettled(
        CDN_ASSETS.map((url) =>
          cache.add(new Request(url, { mode: 'cors' })).catch(() => {})
        )
      );
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  const isSameOrigin = url.origin === self.location.origin;

  // Network-first for HTML navigation requests
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match('./')))
    );
    return;
  }

  // Network-first for same-origin HTML, CSS, and JS so updates always apply immediately
  if (isSameOrigin && isCoreCodeAsset(url.pathname)) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (isValidAssetResponse(url.pathname, res)) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() =>
          caches.match(req).then((cached) => {
            if (cached && isValidAssetResponse(url.pathname, cached)) return cached;
            return new Response('', { status: 503, statusText: 'Offline' });
          })
        )
    );
    return;
  }

  const isTrustedCdn =
    url.hostname === 'cdn.jsdelivr.net' ||
    url.hostname === 'cdnjs.cloudflare.com' ||
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com' ||
    OCR_LANG_HOSTS.indexOf(url.hostname) >= 0;

  // Cache-first for static images, fonts, and pinned CDN libraries
  if (isSameOrigin || isTrustedCdn) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached && (!isSameOrigin || isValidAssetResponse(url.pathname, cached))) {
          return cached;
        }
        return fetch(req).then((res) => {
          if (res && (res.type === 'opaque' || (res.ok && (!isSameOrigin || isValidAssetResponse(url.pathname, res))))) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        });
      })
    );
  }
});

// Allow app to request caching of OCR language packs and background removal model files for offline use
self.addEventListener('message', (event) => {
  if (!event.data) return;
  if (event.data.type !== 'CACHE_OCR_LANGS' && event.data.type !== 'CACHE_EXTRA_ASSETS') return;
  const urls = Array.isArray(event.data.urls) ? event.data.urls : [];
  const replyType = event.data.type === 'CACHE_EXTRA_ASSETS' ? 'EXTRA_ASSETS_CACHED' : 'OCR_LANGS_CACHED';
  const tag = event.data.tag || '';
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        urls.map((u) => fetch(u, { mode: 'cors' }).then((r) => {
          if (r && r.ok) return cache.put(u, r);
        }))
      )
    ).then(() => {
      if (event.source && event.source.postMessage) {
        event.source.postMessage({ type: replyType, tag: tag, count: urls.length });
      }
    })
  );
});
