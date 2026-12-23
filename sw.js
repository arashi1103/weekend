const CACHE = 'hk-weekend-v2';
const PRECACHE = [
  '/weekend/',
  '/weekend/index.html',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
  'https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.css',
  'https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.Default.css',
  'https://unpkg.com/leaflet.markercluster@1.5.3/dist/leaflet.markercluster.js',
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Copy the response before the browser starts reading it: a used body can't be cloned
function store(e, r) {
  const copy = r.clone();
  e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {}));
}

// Network-first for index.html (always get fresh map data), cache-first for assets
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // Map tiles are not stored: they would fill the cache without limit
  const canStore = e.request.method === 'GET' &&
    (url.origin === self.location.origin || url.hostname === 'unpkg.com');
  const isPage = url.pathname.endsWith('/') || url.pathname.endsWith('.html');

  if (isPage) {
    e.respondWith(
      fetch(e.request)
        .then(r => { if (canStore && r.ok) store(e, r); return r; })
        .catch(() => caches.match(e.request))
    );
  } else {
    e.respondWith(
      caches.match(e.request).then(r => r || fetch(e.request).then(r2 => {
        if (canStore && (r2.ok || r2.type === 'opaque')) store(e, r2);
        return r2;
      }))
    );
  }
});
