// Keeps the app working offline. Pages and lessons try the internet first, so edits on GitHub arrive by themselves.
const CACHE = 'study-buddy-app-1';
const CORE = ['./', 'index.html', 'css/app.css', 'manifest.webmanifest', ...['app', 'ui', 'content', 'store', 'session', 'generators', 'solver', 'md', 'db', 'notes', 'tutor', 'prompts', 'ai', 'ai-worker'].map((f) => `js/${f}.js`), ...['math', 'science', 'english', 'humanities'].map((f) => `content/${f}.txt`),
  'lib/katex/katex.mjs', 'lib/katex/katex.min.css', ...['Main-Regular', 'Main-Bold', 'Main-Italic', 'Main-BoldItalic', 'Math-Italic', 'Math-BoldItalic', 'AMS-Regular', 'Size1-Regular', 'Size2-Regular', 'Size3-Regular', 'Size4-Regular'].map((f) => `lib/katex/fonts/KaTeX_${f}.woff2`),
  'fonts/atkinson-hyperlegible-next-latin-wght-normal.woff2', 'fonts/klee-one-latin-600-normal.woff2', 'icons/icon.svg', 'icons/icon-192.png'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: 'reload' }))))); });
// Only this app's own old caches are removed. The downloaded AI has separate ones.
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('study-buddy-app-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location).pathname)) return;
  const fixed = /\/(lib|fonts|icons)\//.test(u.pathname);
  e.respondWith((async () => {
    const c = await caches.open(CACHE); const old = await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' ? await c.match('index.html') : undefined);
    if (fixed && old) return old;
    const net = fetch(e.request).then((r) => { if (r.ok && r.status === 200) c.put(e.request, r.clone()); return r; });
    if (!old) return net;
    const slow = new Promise((ok) => setTimeout(ok, 3000, old));
    return Promise.race([net.then((r) => (r.ok ? r : old), () => old), slow]);
  })());
});
