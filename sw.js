/* Keeps a copy of the whole site on the device, so the installed app opens at once and works without the internet.
   The page asks for a fresh copy every time it opens. A new copy is kept only when every file arrived, and it is
   used the next time the app opens. New files must be added to this list; tests/files.mjs fails if one is missing. */
const BOX = 'sr-maths';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/style.css', 'fonts/lexend-latin.woff2', 'fonts/noto-sans-telugu.woff2',
  'js/lang.js', 'js/te.js', 'js/core.js', 'js/pictures.js', 'js/topics/shared.js', 'js/topics/start.js', 'js/topics/operations.js', 'js/topics/numbers.js', 'js/topics/using.js', 'js/topics/all.js',
  'js/slides/stage.js', 'js/slides/start.js', 'js/slides/operations.js', 'js/slides/numbers.js', 'js/slides/using.js', 'js/app.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png'];

async function refresh() {
  const got = await Promise.all(FILES.map(async f => { const r = await fetch(f, { cache: 'no-cache' }); if (!r.ok) throw Error(f); return [f, r]; }));
  const box = await caches.open(BOX);
  await Promise.all(got.map(([f, r]) => box.put(f, r)));
}
addEventListener('install', e => e.waitUntil(refresh().then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('message', e => { if (e.data === 'refresh') e.waitUntil(refresh().catch(() => { /* offline: keep the copy we have */ })); });
addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(BOX).then(box => box.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
