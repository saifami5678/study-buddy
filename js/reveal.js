// Shows a finished reply a few words at a time. The whole reply is already on the page for screen readers.
let stop = null;
export const finish = () => stop?.();
export function reveal(root, follow) {
  finish(); if (!root || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const parts = [], blocks = [...root.querySelectorAll('.worked li, .worked>strong, .body>*')], foot = [...root.children].filter((e) => !e.matches('.worked, .body'));
  for (const b of blocks) {
    const texts = []; const w = document.createTreeWalker(b, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.nodeType === 1 ? (n.closest('.katex') ? (n.matches('.katex') && !n.parentElement.closest('.katex') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) : NodeFilter.FILTER_SKIP) : n.parentElement.closest('.katex') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
    while (w.nextNode()) texts.push(w.currentNode);
    for (const n of texts) { if (n.nodeType === 1) { n.classList.add('later'); parts.push([b, n]); continue; } if (!n.data.trim()) continue; const f = document.createDocumentFragment(); for (const s of n.data.match(/\s*\S+\s*/g)) { const e = document.createElement('span'); e.className = 'later'; e.textContent = s; f.append(e); parts.push([b, e]); } n.replaceWith(f); }
  }
  if (parts.length < 6) { parts.forEach(([, e]) => e.classList.remove('later')); return; }
  const worked = root.querySelector('.worked'), later = [...blocks, ...foot]; later.forEach((e) => e.classList.add('unborn')); worked?.classList.remove('unborn');
  const ms = Math.min(2600, 350 + parts.length * 22), t0 = performance.now(); let i = 0, live = true;
  const show = (n) => { for (; i < n; i++) { parts[i][0].classList.remove('unborn'); parts[i][1].classList.remove('later'); } };
  stop = () => { live = false; stop = null; show(parts.length); later.forEach((e) => e.classList.remove('unborn')); follow?.(); };
  const tick = (t) => { if (!live) return; if (!root.isConnected) { stop = null; return; } const n = Math.ceil(Math.min(1, (t - t0) / ms) * parts.length); show(n); follow?.(); if (n >= parts.length) finish(); else requestAnimationFrame(tick); };
  requestAnimationFrame(tick); setTimeout(() => live && root.isConnected && performance.now() - t0 > ms && finish(), ms + 400);
}
