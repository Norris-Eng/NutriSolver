/* Service worker. The build fills in the version and file list (see vite.config.js). */
const CACHE = `app-${'__VERSION__'}`;
const FILES = [/* FILES */];
const PATIENCE = 2000; // milliseconds

// "no-cache" checks every file with the site first. A browser may hold on to a page for a while (GitHub
// Pages allows ten minutes), and the last version's page saved beside this version's files won't open.
self.addEventListener('install', (event) => {
  const files = FILES.map((file) => new Request(file, { cache: 'no-cache' }));
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(files)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('app-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/**
 * The page as the site has it now, so updates arrive. If the site is in trouble, or a weak signal
 * keeps it waiting, the saved copy opens instead: a shopping list has to open inside the store.
 */
async function page(url) {
  const saved = await caches.match('./', { ignoreVary: true });
  const asked = fetch(url, { cache: 'no-cache', redirect: 'manual' }); // the browser follows a redirect itself
  if (!saved) return asked;
  const late = new Promise((open) => { setTimeout(open, PATIENCE, saved); });
  return Promise.race([late, asked.then((answer) => (answer.status === 429 || answer.status >= 500 ? saved : answer), () => saved)]);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(page(request.url));
    return;
  }
  // The other files have their contents in their names, so a saved copy is always the right copy, even
  // if the server says answers vary by request header.
  event.respondWith(caches.match(request, { ignoreVary: true }).then((hit) => hit ?? fetch(request)));
});
