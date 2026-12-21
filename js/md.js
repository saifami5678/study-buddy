import katex from '../lib/katex/katex.mjs';
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const math = (tex, big) => { try { return katex.renderToString(tex, { displayMode: big, throwOnError: false, strict: false, trust: false, maxSize: 20, maxExpand: 200 }); } catch { return `<code>${esc(tex)}</code>`; } };

export function inline(src) {
  const keep = []; const hold = (h) => `\u0001${keep.push(h) - 1}\u0002`;
  let s = String(src).replace(/[\u0001\u0002]/g, '')
    .replace(/\\\$/g, () => hold('$'))
    .replace(/\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]/g, (_, a, b) => hold(math(a ?? b, true)))
    .replace(/\\\(([\s\S]+?)\\\)/g, (_, a) => hold(math(a, false)))
    .replace(/\$(?!\s)([^$\n]*?[^\s$])\$(?!\d)/g, (_, a) => hold(math(a, false)))
    .replace(/`([^`\n]+)`/g, (_, a) => hold(`<code>${esc(a)}</code>`));
  s = esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*\w])\*([^*\s](?:[^*\n]*[^*\s])?)\*(?![*\w])/g, '$1<em>$2</em>');
  for (let i = 0; i < 3 && s.includes('\u0001'); i++) s = s.replace(/\u0001(\d+)\u0002/g, (_, n) => keep[n]);
  return s;
}
export function block(src) {
  const out = []; let list = null, para = [];
  const end = () => { if (para.length) { out.push(`<p>${inline(para.join('\n')).replace(/\n/g, '<br>')}</p>`); para = []; } };
  const close = () => { if (list) { out.push(`</${list}>`); list = null; } };
  const text = String(src).replace(/\r/g, '').replace(/\$\$([\s\S]+?)\$\$/g, (m) => m.replace(/\n/g, ' ')).replace(/\\\[([\s\S]+?)\\\]/g, (m) => m.replace(/\n/g, ' '));
  let code = null;
  for (const line of text.split('\n')) {
    if (/^\s*```/.test(line)) { if (code) { out.push(`<pre>${esc(code.join('\n'))}</pre>`); code = null; } else { end(); close(); code = []; } continue; }
    if (code) { code.push(line); continue; }
    const h = line.match(/^#{1,6}\s+(.*)/), u = line.match(/^\s*[-*•]\s+(.*)/), o = line.match(/^\s*(\d+)[.)]\s+(.*)/);
    if (h) { end(); close(); out.push(`<h4>${inline(h[1].replace(/\*\*/g, ''))}</h4>`); }
    else if (u || o) { end(); const k = u ? 'ul' : 'ol'; if (list !== k) { close(); out.push(o ? `<ol start="${Number(o[1])}">` : '<ul>'); list = k; } out.push(`<li>${inline(u ? u[1] : o[2])}</li>`); }
    else if (!line.trim() || /^\s*[-*_]{3,}\s*$/.test(line)) { end(); if (!line.trim() && list) { /* keep numbered lists together */ } else close(); }
    else { close(); para.push(line.trim()); }
  }
  if (code) out.push(`<pre>${esc(code.join('\n'))}</pre>`);
  end(); close(); return out.join('');
}
