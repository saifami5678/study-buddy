// Keeps the app working offline. The app's code is stored as one complete version, so old and new files never mix.
// Lesson files try the internet first, so edits to them arrive by themselves. After changing code or the AI, change this name.
const CACHE = 'study-buddy-app-t4';
// The first version downloaded AI models. This version does not, so it frees that space.
const OWN = new URL('./', location).pathname.startsWith('/study-buddy/');
const CORE = ['./', 'index.html', 'css/app.css', 'manifest.webmanifest', ...['start', 'app', 'ui', 'content', 'store', 'session', 'generators', 'solver', 'md', 'db', 'notes', 'reveal', 'tutor', 'modes', 'brain/brain', 'brain/net', 'brain/library', 'brain/skills', 'brain/problems', 'brain/algebra', 'brain/words', 'brain/talk'].map((f) => `js/${f}.js`), ...['math', 'science', 'english', 'humanities', 'glossary', 'simple', 'answers', 'general', 'web'].map((f) => `content/${f}.txt`), 'ai/model.json', 'ai/model.bin',
  'lib/katex/katex.mjs', 'lib/katex/katex.min.css', ...['Main-Regular', 'Main-Bold', 'Main-Italic', 'Main-BoldItalic', 'Math-Italic', 'Math-BoldItalic', 'AMS-Regular', 'Size1-Regular', 'Size2-Regular', 'Size3-Regular', 'Size4-Regular'].map((f) => `lib/katex/fonts/KaTeX_${f}.woff2`),
  'fonts/atkinson-hyperlegible-next-latin-wght-normal.woff2', 'fonts/klee-one-latin-600-normal.woff2', 'icons/icon.svg', 'icons/icon-192.png'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: 'reload' }))))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => (k.startsWith('study-buddy-app-') && k !== CACHE) || (OWN && k.startsWith('webllm/'))).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location).pathname)) return;
  const lesson = /\/content\/[\w-]+\.txt$/.test(u.pathname);
  e.respondWith((async () => {
    const c = await caches.open(CACHE); const old = await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' ? await c.match('index.html') : undefined);
    if (old && !lesson) return old;
    const net = fetch(e.request, e.request.mode === 'navigate' ? {} : { cache: 'no-cache' }).then((r) => { if (r.ok && r.status === 200) c.put(e.request, r.clone()); return r; });
    if (!old) return net;
    const slow = new Promise((ok) => setTimeout(ok, 3000, old));
    return Promise.race([net.then((r) => (r.ok ? r : old), () => old), slow]);
  })());
});
