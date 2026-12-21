// こみち のオフライン用。アプリの部品はスマホに保存して、電波がなくても開けるようにする。
// 部品を直したら VERSION を上げる（上げると、次に開いた時に新しい部品に入れかわる）。
const VERSION = 'komichi-2026-12-21-2';
const SHELL = ['./', 'index.html', 'app.js', 'sync.js', 'config.js', 'data.js', 'engine.js', 'map.js', 'vendor/supabase.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  // 文字（Google Fonts）は一度読んだら保存して使う
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(VERSION + '-fonts').then(async c => (await c.match(req)) || fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; })));
    return;
  }
  if (url.origin !== self.location.origin) return; // Supabase などはそのまま通す
  // アプリの部品：保存してある分ですぐ開き、裏で新しいものを取ってくる
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => hit || c.match('index.html'));
    return hit || net;
  }));
});
