// If the app does not open, for example because an update arrived halfway, this fetches a clean copy once.
(() => {
  const stuck = () => document.querySelector('.boot'), key = 'study-buddy-retry'; let done = false;
  const fresh = async () => { try { for (const k of await caches.keys()) if (k.startsWith('study-buddy-app-')) await caches.delete(k); for (const f of ['app', 'tutor', 'modes', 'store', 'reveal', 'ui', 'notes', 'session', 'content', 'generators', 'solver', 'md', 'db', 'brain/brain', 'brain/talk', 'brain/library', 'brain/skills', 'brain/words', 'brain/net', 'brain/problems', 'brain/algebra']) await fetch(`js/${f}.js`, { cache: 'reload' }); } catch { /* offline */ } location.reload(); };
  const check = () => {
    if (done || !stuck()) return; done = true; let tried = false; try { tried = !!sessionStorage.getItem(key); sessionStorage.setItem(key, '1'); } catch { tried = true; }
    if (!tried && navigator.onLine) { fresh(); return; }
    const p = stuck(); p.textContent = 'Study Buddy could not open. Check your internet connection, then try again. '; const b = document.createElement('button'); b.className = 'b main'; b.textContent = 'Try again'; b.onclick = fresh; p.append(b);
  };
  addEventListener('error', () => setTimeout(check, 400), true); setTimeout(check, 15000);
  addEventListener('load', () => setTimeout(() => { if (!stuck()) try { sessionStorage.removeItem(key); } catch { /* private window */ } }, 5000));
})();
