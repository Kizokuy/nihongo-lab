const APP_VERSION = "0.26.0";
const CACHE_NAME = `nihongo-lab-${APP_VERSION}`;
const ASSETS = [
  "./",
  "./index.html",
  "./theme-studio.css",
  "./app.js",
  "./manifest.webmanifest",
  "./icon.svg",
  "./favicon-32.png",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png",
  "./assets/yuu.jpg",
  "./assets/mai.jpg",
  "./data.js",
  "./extra-content.js",
  "./kanji-more.js",
  "./kanji-extra-100.js",
  "./kanji-sentences.js",
  "./kanji-sentences-more.js",
  "./vocab-more.js",
  "./lessons-n5.js",
  "./lessons-expanded.js",
  "./lessons-n4-full.js",
  "./lessons-n4-deep-1.js",
  "./lessons-n4-deep-2.js",
  "./lessons-n3.js",
  "./lessons-n3-deep.js",
  "./lessons-n2.js",
  "./lessons-n1.js",
  "./lessons-n2-n1-more.js",
  "./lessons-n2-deep.js",
  "./lessons-n1-deep.js",
  "./lessons-n3-n2-n1-v16.js",
  "./lessons-v17.js",
  "./lessons-v18.js",
  "./lessons-v19.js",
  "./lessons-v20.js",
  "./lessons-v21.js",
  "./lessons-v22.js",
  "./lessons-v23.js",
  "./lessons-v26.js",
  "./lessons-pack-v12.js",
  "./lesson-stories.js",
  "./lessons-deep-upgrade.js",
  "./grammar-db.js",
  "./grammar-db-part2.js",
  "./grammar-n5-mega.js",
  "./grammar-more-v15.js",
  "./grammar-n5-finish.js",
  "./grammar-n5-100pct.js",
  "./grammar-n4-mega.js",
  "./grammar-n2-n1-mega.js",
  "./grammar-n3-n2-more.js",
  "./grammar-n1-n3-mega.js",
  "./grammar-more-v16.js",
  "./grammar-more-v17.js",
  "./grammar-more-v18.js",
  "./grammar-more-v19.js",
  "./grammar-more-v20.js",
  "./grammar-more-v21.js",
  "./grammar-more-v22.js",
  "./grammar-more-v23.js",
  "./theory-data.js",
  "./counters-detail.js",
  "./counters-higher.js",
  "./theory-more-v11.js",
  "./theory-more-v25.js",
  "./lesson-grammar-links.js",
  "./lesson-kanji-reading-links.js",
  "./anime-data.js",
  "./manga-data.js",
  "./reading-breakdowns.js",
  "./readings-more-v40.js",
  "./readings-more-v41.js",
  "./readings-more-v42.js",
  "./readings-more-v43.js",
  "./readings-more-v44.js",
  "./readings-more-v45.js",
  "./readings-more-v46.js",
  "./readings-more-v47.js",
  "./readings-more-v48.js",
  "./readings-more-v49.js",
  "./readings-more-v50.js",
  "./readings-more-v51.js"
];

// Do NOT call skipWaiting() unconditionally — wait for explicit SKIP_WAITING
// or natural cold restart so the update banner is always honest.
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(ASSETS.map((url) => cache.add(url)))
    )
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") {
    self.skipWaiting();
    return;
  }
  if (event.data && event.data.type === "GET_VERSION" && event.ports && event.ports[0]) {
    event.ports[0].postMessage({ version: APP_VERSION });
  }
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith("/version.json")) return;

  // Network-first so fresh deploys arrive immediately on reload
  event.respondWith(
    fetch(req, { cache: "no-cache" })
      .then((res) => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match("./index.html")))
  );
});
