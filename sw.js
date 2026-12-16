var CACHE_NAME = 'heads-up-cache-v27';
var NETWORK_FIRST_FILES = ['./', './index.html', './css/style.css', './js/app.js', './js/state.js', './js/gist.js', './js/data.js', './js/iq.js', './js/iq-content.js', './js/iq-plays.js', './js/field.js', './js/voice.js', './js/voice-manifest.js', './js/cast.js', './js/cards.js', './manifest.json'];

var SHELL_FILES = NETWORK_FIRST_FILES.concat([
  './icons/icon-180.png',
  './icons/icon-512.png',
  './icons/icon-192.png',
  './img/logo.webp',
  './img/reward-glove.webp',
  './img/skip/head-happy.webp',
  './img/skip/head-excited.webp',
  './img/skip/head-laughing.webp',
  './img/skip/head-wink.webp',
  './img/skip/head-cool.webp',
  './img/skip/head-surprised.webp',
  './img/skip/head-gameface.webp',
  './img/skip/head-determined.webp',
  './img/skip/head-thinking.webp',
  './img/skip/head-mini.webp',
  './img/cast/bomber/head-talk.webp',
  './img/cast/bomber/head-right.webp',
  './img/cast/bomber/head-laugh.webp',
  './img/cast/bomber/head-oops.webp',
  './img/cast/rally/head-talk.webp',
  './img/cast/rally/head-right.webp',
  './img/cast/rally/head-laugh.webp',
  './img/cast/rally/head-oops.webp',
  './img/cast/moss/head-talk.webp',
  './img/cast/moss/head-right.webp',
  './img/cast/moss/head-laugh.webp',
  './img/cast/moss/head-oops.webp',
  './img/cast/frank/head-talk.webp',
  './img/cast/frank/head-right.webp',
  './img/cast/frank/head-laugh.webp',
  './img/cast/frank/head-oops.webp',
  './img/cast/pop/head-talk.webp',
  './img/cast/pop/head-right.webp',
  './img/cast/pop/head-laugh.webp',
  './img/cast/pop/head-oops.webp',
  './img/cast/stretch/head-talk.webp',
  './img/cast/stretch/head-right.webp',
  './img/cast/stretch/head-laugh.webp',
  './img/cast/stretch/head-oops.webp',
  './img/cast/sunny/head-talk.webp',
  './img/cast/sunny/head-right.webp',
  './img/cast/sunny/head-laugh.webp',
  './img/cast/sunny/head-oops.webp',
  './img/skip/pose-batting.webp',
  './img/skip/pose-coaching.webp',
  './img/skip/pose-fielding.webp',
  './img/skip/pose-running.webp',
  './img/skip/pose-throwing.webp',
  './img/skip/pose-primary.webp',
  './img/skip/pose-celebrate.webp',
  './img/skip/pose-thumbsup.webp',
  './img/cards/bomber-pose.webp',
  './img/cards/bomber.webp',
  './img/cards/frank-pose.webp',
  './img/cards/frank.webp',
  './img/cards/moss-pose.webp',
  './img/cards/moss.webp',
  './img/cards/pop-pose.webp',
  './img/cards/pop.webp',
  './img/cards/rally-pose.webp',
  './img/cards/rally.webp',
  './img/cards/skip.webp',
  './img/cards/stretch-pose.webp',
  './img/cards/stretch.webp',
  './img/cards/sunny-pose.webp',
  './img/cards/sunny.webp',
  './img/badges/rookie.webp',
  './img/badges/streak.webp',
  './img/badges/headsup.webp',
  './img/badges/stealer.webp',
  './img/badges/goldglove.webp',
  './img/badges/rulebook.webp',
  './img/badges/thinker.webp',
  './img/badges/iqmaster.webp',
  './fonts/barlow-500.woff2',
  './fonts/barlow-600.woff2',
  './fonts/barlow-700.woff2',
  './fonts/barlow-condensed-700.woff2',
  './fonts/barlow-condensed-800.woff2',
  './fonts/barlow-condensed-900.woff2',
  './fonts/barlow-condensed-800i.woff2',
  './fonts/barlow-condensed-900i.woff2'
]);

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.all(
        SHELL_FILES.map(function (url) {
          // no-store forces a real network hit for the precache — cache.add() alone can be
          // silently satisfied by the browser's own HTTP cache (same gap as the fetch handler
          // below), which would defeat "always precache the current version".
          return cache.add(new Request(url, { cache: 'no-store' })).catch(function (err) {
            console.warn('Heads Up SW: could not precache', url, err);
          });
        })
      );
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (key) { return key !== CACHE_NAME; })
          .map(function (key) { return caches.delete(key); })
      );
    }).then(function () { return self.clients.claim(); })
  );
});

function isNetworkFirst(url) {
  var path = new URL(url).pathname;
  return NETWORK_FIRST_FILES.some(function (f) {
    var name = f.replace(/^\.\//, '');
    return name === '' ? path.slice(-1) === '/' : path.slice(-name.length) === name;
  });
}

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;

  var url = new URL(event.request.url);
  // Never intercept the GitHub Gist API or YouTube embeds — those always need a real
  // network round-trip and shouldn't be cached or offline-substituted.
  if (url.origin !== self.location.origin) return;

  var networkFirst = isNetworkFirst(event.request.url);

  if (networkFirst) {
    event.respondWith(
      fetch(event.request.url, { cache: 'no-store' })
        .then(function (response) {
          if (response && response.ok) {
            var copy = response.clone();
            caches.open(CACHE_NAME).then(function (cache) { cache.put(event.request, copy); });
          }
          return response;
        })
        .catch(function () { return caches.match(event.request); })
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then(function (cached) {
      var networkFetch = fetch(event.request.url, { cache: 'no-store' })
        .then(function (response) {
          if (response && response.ok) {
            var copy = response.clone();
            caches.open(CACHE_NAME).then(function (cache) { cache.put(event.request, copy); });
          }
          return response;
        })
        .catch(function () { return cached; });

      return cached || networkFetch;
    })
  );
});
