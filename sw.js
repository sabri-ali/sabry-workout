const CACHE = 'sabry-rules-v6';
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css?v=6",
  "./app.js?v=6",
  "./workout.json",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/icon-180.png",
  "./images/bg.jpg",
  "./images/cover.jpg",
  "./images/ex-calf-raise.jpg",
  "./images/ex-curl.jpg",
  "./images/ex-floor-press.jpg",
  "./images/ex-fly.jpg",
  "./images/ex-goblet-squat.jpg",
  "./images/ex-hanging-knee-raise.jpg",
  "./images/ex-lateral-raise.jpg",
  "./images/ex-overhead-triceps.jpg",
  "./images/ex-plank.jpg",
  "./images/ex-pullup.jpg",
  "./images/ex-pushup-plus.jpg",
  "./images/ex-pushup.jpg",
  "./images/ex-rdl.jpg",
  "./images/ex-rear-delt.jpg",
  "./images/ex-reverse-lunge.jpg",
  "./images/ex-row-db.jpg",
  "./images/ex-russian-twist.jpg",
  "./images/ex-shoulder-press.jpg",
  "./images/ex-split-squat.jpg"
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(ASSETS);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) { return key !== CACHE; }).map(function (key) {
        return caches.delete(key);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  const request = event.request;
  if (request.method !== 'GET') return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then(function (response) {
        const copy = response.clone();
        caches.open(CACHE).then(function (cache) { cache.put('./index.html', copy); });
        return response;
      }).catch(function () {
        return caches.match('./index.html');
      })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(function (hit) {
      if (hit) return hit;
      return fetch(request).then(function (response) {
        if (response && response.ok && new URL(request.url).origin === self.location.origin) {
          const copy = response.clone();
          caches.open(CACHE).then(function (cache) { cache.put(request, copy); });
        }
        return response;
      });
    })
  );
});
