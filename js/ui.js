import { esc } from './md.js';
export const actions = {}, routes = {}, changes = {};
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const go = (h) => { if (location.hash === h) render(); else location.hash = h; };
let hooks = [];
export const onLeave = (f) => hooks.push(f);
export async function render(keep = false) {
  const [name, ...rest] = (location.hash.replace(/^#\/?/, '') || 'today').split('/').map(decodeURIComponent);
  if (!keep) { hooks.forEach((f) => f()); hooks = []; }
  const r = routes[name] || routes.today; const y = scrollY;
  const html = await r.view(...rest);
  if (html === null) return;
  const main = $('#main'); main.innerHTML = html; main.className = `view-${name}`;
  document.title = `${r.title || 'Study Buddy'} | Study Buddy`;
  $$('[data-nav]').forEach((a) => a.toggleAttribute('aria-current', a.dataset.nav === (r.nav || name)));
  document.body.classList.toggle('bare', !!r.bare);
  if (!keep) { scrollTo(0, 0); if (render.ran) $('h1', main)?.focus({ preventScroll: true }); render.ran = true; } else scrollTo(0, y);
  r.after?.(...rest);
}
const P = {
  today: '<path d="M4 5h16v15H4zM4 10h16M8 3v4M16 3v4"/>', learn: '<path d="M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12M9 8h6"/>',
  practice: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>', tutor: '<path d="M4 5h16v11H11l-5 4v-4H4zM8 9h8M8 12h5"/>', progress: '<path d="M4 20h16M7 16v-4M12 16V6M17 16V9"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', send: '<path d="M4 12l16-8-6 16-3-7z"/>', stop: '<path d="M7 7h10v10H7z"/>', mic: '<path d="M9 4h6v9H9zM6 11a6 6 0 0 0 12 0M12 17v4"/>',
  photo: '<path d="M4 8h4l2-3h4l2 3h4v11H4z"/><circle cx="12" cy="13" r="3.2"/>', notes: '<path d="M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7"/>', plus: '<path d="M12 5v14M5 12h14"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
  tune: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', chats: '<path d="M4 6h16M4 12h16M4 18h10"/>', bin: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>', chip: '<path d="M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/>',
};
export const icon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
export const btn = (label, act, o = {}) => `<button type="button" class="b ${o.k || ''}" data-do="${act}"${o.v !== undefined ? ` data-v="${esc(o.v)}"` : ''}${o.off ? ' disabled' : ''}${o.t ? ` aria-label="${esc(o.t)}" title="${esc(o.t)}"` : ''}>${o.i ? icon(o.i) : ''}${label ? `<span>${label}</span>` : ''}</button>`;
let timer;
export function toast(text) { const t = $('#toast'); t.textContent = text; t.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => t.classList.remove('on'), 3600); }
export function sheet(title, body) {
  let d = $('#sheet'); if (!d) { d = document.createElement('dialog'); d.id = 'sheet'; document.body.append(d); d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); }
  d.innerHTML = `<div class="sheet"><header><h2>${title}</h2>${btn('', 'close-sheet', { i: 'close', t: 'Close', k: 'icon' })}</header>${body}</div>`;
  if (!d.open) d.showModal(); return d;
}
actions['close-sheet'] = () => $('#sheet')?.close();
export function ask(title, text, yes, danger = false) {
  return new Promise((ok) => {
    const d = sheet(title, `<p>${text}</p><div class="row end">${btn('Cancel', 'close-sheet')}<button type="button" class="b ${danger ? 'danger' : 'main'}" id="yes">${yes}</button></div>`);
    let done = false; $('#yes', d).onclick = () => { done = true; d.close(); }; d.addEventListener('close', () => ok(done), { once: true });
  });
}
export function download(name, text, type = 'text/plain') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
export const plural = (n, w, ws = w + 's') => `${n} ${n === 1 ? w : ws}`;
export const choice = (name, opts, val) => `<div class="seg" role="radiogroup" aria-label="${esc(name)}">${Object.entries(opts).map(([k, l]) => `<label><input type="radio" name="${esc(name)}" value="${esc(k)}" ${k === String(val) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>`;
export const pick = (name, opts, val) => `<select name="${esc(name)}">${Object.entries(opts).map(([k, l]) => `<option value="${esc(k)}" ${k === String(val) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;

document.addEventListener('click', (e) => { const el = e.target.closest('[data-do]'); if (el && !el.disabled) actions[el.dataset.do]?.(el, e); });
document.addEventListener('change', (e) => { const f = e.target.closest('[data-change]'); if (f) changes[f.dataset.change]?.(e.target, e); });
document.addEventListener('submit', (e) => { const f = e.target.closest('[data-submit]'); if (f) { e.preventDefault(); actions[f.dataset.submit]?.(f, e); } });
addEventListener('hashchange', () => { $('#sheet')?.close(); render(); });
