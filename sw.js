// The service worker: keeps a copy of the game, so that it opens without
// internet and always uses files of the same version.
//
// A new version is only used when all its files have arrived and match the
// list below. Do not edit the list: run "node scripts/update-files.js".

const FILES = {
  "index.html": "f9a633d4ee6bb334",
  "icon.svg": "9d25ea506069cfec",
  "manifest.webmanifest": "afa31d38df46b1ec",
  "css/style.css": "b3b1950b0cb3a650",
  "fonts/gabarito-latin-wght-normal.woff2": "780dd129f53815f2",
  "icons/icon-192.png": "d178f0ebd7f9a251",
  "icons/icon-512.png": "605eddbe544db0c5",
  "icons/icon-maskable-512.png": "5e00c95a7d0c23c7",
  "js/app.js": "35886171dbbc7795",
  "js/game.js": "520c6ecc3a78a15a",
  "js/levels.js": "7f4c4b40bd8ad1b9",
  "js/main.js": "dd11407242343fad",
  "js/saves.js": "a5c085ce6ef5ddf5",
  "js/sounds.js": "be0c200a36f60bd1",
  "js/view.js": "6a92148c2efca1d7",
};

const PREFIX = "bit-drop-";
// Any change in a file changes the name.
const CACHE = PREFIX + Object.values(FILES).map((hash) => hash.slice(0, 4)).join("");

async function hashOf(buffer) {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", buffer));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("").slice(0, 16);
}

async function fetchChecked([path, hash]) {
  const response = await fetch(path, { cache: "reload" }); // not an old copy
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  if (await hashOf(await response.clone().arrayBuffer()) !== hash) throw new Error(`${path} is another version`);
  return [path, response];
}

// If one file is wrong, nothing is saved. The browser tries again later.
async function install() {
  const answers = await Promise.all(Object.entries(FILES).map(fetchChecked));
  const cache = await caches.open(CACHE);
  await Promise.all(answers.map(([path, response]) => cache.put(path, response)));
}

async function removeOldVersions() {
  const names = await caches.keys();
  await Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== CACHE)
    .map((name) => caches.delete(name)));
}

async function answer(request) {
  const cache = await caches.open(CACHE);
  const url = new URL(request.url);
  const path = url.href === self.registration.scope + url.search ? "index.html" : request;
  // ignoreSearch: links can have something after the "?".
  return await cache.match(path, { ignoreSearch: true }) ?? fetch(request);
}

self.addEventListener("install", (event) => event.waitUntil(install()));
self.addEventListener("activate", (event) => event.waitUntil(removeOldVersions()));
self.addEventListener("fetch", (event) => {
  const isOurs = event.request.method === "GET" && event.request.url.startsWith(self.registration.scope);
  if (isOurs) event.respondWith(answer(event.request));
});
// The page asks for this when the player clicks "Update".
self.addEventListener("message", (event) => {
  if (event.data === "use new version") self.skipWaiting();
});
