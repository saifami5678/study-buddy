// A small algebra system: reads expressions, simplifies, expands, differentiates and integrates.
import { show } from '../solver.js';
const FNS = ['sqrt', 'sin', 'cos', 'tan', 'ln', 'log', 'abs', 'exp'];
const N = (v) => ({ t: 'n', v }), op = (t, a, b) => ({ t, a, b }), fn = (f, a) => ({ t: 'f', f, a });
export const clean = (s) => String(s).replace(/\\left|\\right|\\,|\$/g, '').replace(/\\d?frac\{([^{}]*)\}\{([^{}]*)\}/g, '(($1)/($2))').replace(/\\times|\\cdot|[×·⋅]/g, '*').replace(/\\div|÷/g, '/').replace(/\\sqrt\{([^{}]*)\}/g, 'sqrt($1)').replace(/\\(sin|cos|tan|ln|log|pi)/g, '$1').replace(/\{/g, '(').replace(/\}/g, ')').replace(/\*\*/g, '^').replace(/[−–]/g, '-').replace(/π/g, 'pi').replace(/√/g, 'sqrt')
  .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, (m) => '^(' + [...m].map((c) => (c === '⁻' ? '-' : '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c))).join('') + ')');

export function read(src) {
  const s = clean(src).toLowerCase().replace(/\bto the power (?:of )?/g, '^').replace(/\bsquared\b/g, '^2').replace(/\bcubed\b/g, '^3').replace(/\s+/g, ' ');
  const tok = s.match(/\d+\.?\d*|\.\d+|sqrt|sin|cos|tan|ln|log|abs|exp|pi|[a-z]|[-+*/^()]/g) || [];
  if (!tok.length || tok.join('') !== s.replace(/ /g, '')) return null;
  if (/[a-z]{3,}/.test(s.replace(/sqrt|sin|cos|tan|ln|log|abs|exp|pi|xyz|abc/g, ' '))) return null; // these are words, not letters in a sum
  let i = 0; const bad = () => { throw 0; };
  const prim = () => {
    const t = tok[i++]; if (t === undefined) bad();
    if (t === '(') { const e = add(); if (tok[i++] !== ')') bad(); return e; }
    if (/^[\d.]/.test(t)) return N(Number(t));
    if (t === 'pi') return { t: 'k', v: 'π', x: Math.PI };
    if (FNS.includes(t)) { let p = null; if (tok[i] === '^') { i++; p = prim(); } const a = tok[i] === '(' ? prim() : loose(); const r = t === 'exp' ? op('^', { t: 'k', v: 'e', x: Math.E }, a) : t === 'sqrt' ? op('^', a, op('/', N(1), N(2))) : fn(t, a); return p ? op('^', r, p) : r; }
    if (t === 'e') return { t: 'k', v: 'e', x: Math.E };
    if (/^[a-z]$/.test(t)) return { t: 'v', v: t };
    return bad();
  };
  const loose = () => { let a = pow(); while (tok[i] !== undefined && (tok[i] === 'pi' || (/^[a-z]$/.test(tok[i]) && tok[i] !== 'e'))) a = op('*', a, pow()); return a; };
  const pow = () => { const a = prim(); if (tok[i] === '^') { i++; return op('^', a, una()); } return a; };
  const una = () => { if (tok[i] === '-') { i++; return op('*', N(-1), una()); } if (tok[i] === '+') { i++; return una(); } return pow(); };
  const mul = () => { let a = una(); for (;;) { const t = tok[i]; if (t === '*' || t === '/') { i++; a = op(t, a, una()); } else if (t !== undefined && /^[(a-z]/.test(t)) a = op('*', a, pow()); else return a; } };
  const add = () => { let a = mul(); while (tok[i] === '+' || tok[i] === '-') { const t = tok[i++], b = mul(); a = op('+', a, t === '-' ? op('*', N(-1), b) : b); } return a; };
  try { const e = add(); return i === tok.length ? e : null; } catch { return null; }
}
export const letters = (e, out = new Set()) => { if (!e) return out; if (e.t === 'v') out.add(e.v); letters(e.a, out); letters(e.b, out); return out; };
export function value(e, at = {}) {
  switch (e.t) {
    case 'n': return e.v; case 'k': return e.x; case 'v': return at[e.v] ?? NaN;
    case '+': return value(e.a, at) + value(e.b, at); case '*': return value(e.a, at) * value(e.b, at); case '/': return value(e.a, at) / value(e.b, at); case '^': return value(e.a, at) ** value(e.b, at);
    default: { const x = value(e.a, at); return { sin: Math.sin, cos: Math.cos, tan: Math.tan, ln: Math.log, log: Math.log10, abs: Math.abs }[e.f](x); }
  }
}
// Two expressions are the same if they agree at several points.
export function same(a, b) {
  const v = [...new Set([...letters(a), ...letters(b)])]; let n = 0;
  for (const s of [0.37, 1.41, 2.23, 3.7, -0.81, 5.13]) { const at = Object.fromEntries(v.map((x, i) => [x, s + i * 0.61])); const p = value(a, at), q = value(b, at); if (!Number.isFinite(p) || !Number.isFinite(q)) continue; n++; if (Math.abs(p - q) > 1e-6 * Math.max(1, Math.abs(p), Math.abs(q))) return false; }
  return n > 0;
}

// Normal form: a sum of terms, each a number times powers of simple parts.
const R = (x) => { const r = Math.round(x * 1e9) / 1e9; return Object.is(r, -0) ? 0 : r; };
const key = (f) => Object.keys(f).sort().map((k) => `${k}^${R(f[k].p)}`).join('*');
const gather = (ts) => { const m = new Map(); for (const t of ts) { const k = key(t.f), o = m.get(k); o ? (o.c += t.c) : m.set(k, { c: t.c, f: t.f }); } return [...m.values()].map((t) => ({ ...t, c: R(t.c) })).filter((t) => t.c); };
const atom = (k, node, p = 1) => [{ c: 1, f: { [k]: { node, p } } }];
const mulT = (a, b) => { const f = { ...a.f }; for (const k in b.f) { const p = (f[k]?.p || 0) + b.f[k].p; if (Math.abs(p) < 1e-9) delete f[k]; else f[k] = { node: b.f[k].node, p }; } return { c: a.c * b.c, f }; };
const mulS = (A, B) => { let out = []; for (const a of A) for (const b of B) { const t = mulT(a, b); const k = Object.keys(t.f).find((x) => t.f[x].node.sum && t.f[x].p === 1); if (k && Object.keys(t.f).length) { const s = t.f[k].node.sum; delete t.f[k]; out.push(...mulS([t], s)); } else out.push(t); } return gather(out); };
export function norm(e, big = false) {
  switch (e.t) {
    case 'n': return e.v ? [{ c: e.v, f: {} }] : [];
    case 'k': case 'v': return atom(e.v, e);
    case '+': return gather([...norm(e.a, big), ...norm(e.b, big)]);
    case '*': return mulS(norm(e.a, big), norm(e.b, big));
    case '/': return norm(op('*', e.a, op('^', e.b, N(-1))), big);
    case '^': {
      const b = norm(e.a, big), p = norm(e.b, big);
      if (!p.length) return [{ c: 1, f: {} }];
      if (p.length === 1 && !Object.keys(p[0].f).length) {
        const n = p[0].c; if (!b.length) return [];
        if (b.length === 1) { const c = b[0].c ** n; if (Number.isFinite(c) && (Number.isInteger(n) || (b[0].c > 0 && Math.abs(c * 60 - Math.round(c * 60)) < 1e-9))) return [{ c, f: Object.fromEntries(Object.entries(b[0].f).map(([k, x]) => [k, { node: x.node, p: x.p * n }])) }]; if (!Object.keys(b[0].f).length) return atom(`#${b[0].c}`, N(b[0].c), n); }
        if (n === 1) return b; if (big && Number.isInteger(n) && n > 1 && n <= 10) { let r = b; for (let i = 1; i < n; i++) r = mulS(r, b); return r; }
        return atom(`(${text(b)})`, { sum: b }, n);
      }
      return atom(`${text(b)}^(${text(p)})`, { base: b, exp: p });
    }
    default: { const a = norm(e.a, big); if (e.f === 'ln' && a.length === 1 && a[0].c === 1 && Object.keys(a[0].f).join() === 'e') return [{ c: a[0].f.e.p, f: {} }]; if (e.f === 'ln' && a.length === 1 && a[0].c === 1 && !Object.keys(a[0].f).length) return []; if (e.f === 'sin' && !a.length) return []; if (e.f === 'cos' && !a.length) return [{ c: 1, f: {} }]; return atom(`${e.f}(${text(a)})`, { fn: e.f, arg: a }); }
  }
}
const text = (s) => s.map((t) => `${R(t.c)}*${key(t.f)}`).sort().join('+');
const degree = (t) => { let d = 0; for (const k in t.f) if (/^[a-z]$/.test(k) && k !== 'e') d += t.f[k].p; return d; };
function partTex(node, p) {
  let b, wrap = false;
  if (node.sum) { b = `(${tex(node.sum)})`; } else if (node.fn) { const a = tex(node.arg); if (node.fn === 'abs') b = `|${a}|`; else { const h = `\\${node.fn}`, g = node.arg.length > 1 || /[+-]|frac/.test(a) ? `\\left(${a}\\right)` : ` ${a}`; return p === 1 ? h + g : `${h}^{${show(p)}}${g}`; } }
  else if (node.base) { b = `${node.base.length > 1 || node.base[0].c !== 1 && Object.keys(node.base[0].f).length ? `(${tex(node.base)})` : tex(node.base)}^{${tex(node.exp)}}`; wrap = p !== 1; }
  else b = node.t === 'n' ? show(node.v) : node.v === 'π' ? '\\pi' : node.v;
  if (wrap) b = `(${b})`; if (p === 1) return b; if (p === 0.5) return `\\sqrt{${node.sum ? tex(node.sum) : b}}`;
  return `${b}^{${show(p).replace(/\\frac\{(\d+)\}\{(\d+)\}/, '$1/$2')}}`;
}
export function tex(s) {
  if (!s.length) return '0';
  return [...s].sort((a, b) => degree(b) - degree(a) || key(a.f).localeCompare(key(b.f))).map((t, i) => {
    const up = [], down = []; const ks = Object.keys(t.f).sort((a, b) => (a.length > 1) - (b.length > 1) || a.localeCompare(b)); for (const k of ks) { const { node, p } = t.f[k]; (p < 0 ? down : up).push(partTex(node, Math.abs(p))); }
    let c = Math.abs(t.c), den = 1; for (let d = 1; d <= 60; d++) if (Math.abs(c * d - Math.round(c * d)) < 1e-7) { den = d; c = Math.round(c * d); break; }
    if (den === 1 && !Number.isInteger(c)) c = Math.round(c * 1e4) / 1e4;
    const top = (c === 1 && up.length ? '' : c) + up.join(' '), bot = (den === 1 && down.length ? '' : den) + down.join(' ');
    return `${t.c < 0 ? (i ? ' - ' : '-') : i ? ' + ' : ''}${down.length || den > 1 ? (up.length && !down.length && den > 1 ? `\\frac{${c}}{${den}}${up.join(' ')}` : `\\frac{${top}}{${bot}}`) : top}`;
  }).join('');
}
export const pretty = (e, big) => tex(norm(e, big));

export function diff(e, x) {
  if (!letters(e).has(x)) return N(0);
  switch (e.t) {
    case 'v': return N(1); case '+': return op('+', diff(e.a, x), diff(e.b, x));
    case '*': return op('+', op('*', diff(e.a, x), e.b), op('*', e.a, diff(e.b, x)));
    case '/': return op('/', op('+', op('*', diff(e.a, x), e.b), op('*', N(-1), op('*', e.a, diff(e.b, x)))), op('^', e.b, N(2)));
    case '^': if (!letters(e.b).has(x)) return op('*', op('*', e.b, op('^', e.a, op('+', e.b, N(-1)))), diff(e.a, x));
      if (!letters(e.a).has(x)) return op('*', op('*', e, fn('ln', e.a)), diff(e.b, x));
      return op('*', e, op('+', op('*', diff(e.b, x), fn('ln', e.a)), op('/', op('*', e.b, diff(e.a, x)), e.a)));
    default: { const d = diff(e.a, x), a = e.a; const g = { sin: () => fn('cos', a), cos: () => op('*', N(-1), fn('sin', a)), tan: () => op('/', N(1), op('^', fn('cos', a), N(2))), ln: () => op('/', N(1), a), log: () => op('/', N(1), op('*', a, fn('ln', N(10)))), abs: () => op('/', a, e) }[e.f]; if (!g) throw 0; return op('*', g(), d); }
  }
}
export function rulesUsed(e, x, out = new Set()) {
  if (!e || !letters(e).has(x)) return out; const has = (k) => k && letters(k).has(x);
  if (e.t === '*' && has(e.a) && has(e.b)) out.add('product rule'); if (e.t === '/' && has(e.a) && has(e.b)) out.add('quotient rule');
  if ((e.t === '^' && has(e.a) && e.a.t !== 'v') || (e.t === '^' && has(e.b) && e.b.t !== 'v') || (e.t === 'f' && e.a.t !== 'v')) out.add('chain rule');
  rulesUsed(e.a, x, out); rulesUsed(e.b, x, out); return out;
}
// Integrates sums of standard forms. Returns null when it is not sure.
export function integrate(e, x) {
  const line = (s) => { let a = 0, b = 0; for (const t of s) { const k = Object.keys(t.f); if (!k.length) b = t.c; else if (k.length === 1 && k[0] === x && t.f[x].p === 1) a = t.c; else return null; } return a ? { a, b } : null; };
  const X = { t: 'v', v: x }; const parts = []; const mk = (s) => s.length === 1 && s[0].c === 1 && Object.keys(s[0].f)[0] === x ? X : op('+', op('*', N(line(s).a), X), N(line(s).b));
  for (const t of norm(e)) {
    const ks = Object.keys(t.f).filter((k) => { const n = t.f[k].node; return !(n.t === 'n' || n.t === 'k' || (n.t === 'v' && k !== x)); }); const rest = Object.keys(t.f).filter((k) => !ks.includes(k)); if (rest.some((k) => t.f[k].node.t === 'v')) return null;
    const c = t.c * rest.reduce((s, k) => s * (t.f[k].node.x ?? t.f[k].node.v) ** t.f[k].p, 1);
    if (!ks.length) { parts.push(op('*', N(c), X)); continue; } if (ks.length > 1) return null;
    const { node, p } = t.f[ks[0]];
    if (ks[0] === x) parts.push(p === -1 ? op('*', N(c), fn('ln', fn('abs', X))) : op('*', N(c / (p + 1)), op('^', X, N(p + 1))));
    else if (node.sum && line(node.sum)) { const l = line(node.sum), u = mk(node.sum); parts.push(p === -1 ? op('*', N(c / l.a), fn('ln', fn('abs', u))) : op('*', N(c / (l.a * (p + 1))), op('^', u, N(p + 1)))); }
    else if (node.base && p === 1 && line(node.exp) && text(node.base) === '1*e^1') parts.push(op('*', N(c / line(node.exp).a), op('^', { t: 'k', v: 'e', x: Math.E }, mk(node.exp))));
    else if (node.fn && p === 1 && line(node.arg) && /^(sin|cos)$/.test(node.fn)) { const l = line(node.arg); parts.push(op('*', N((node.fn === 'sin' ? -c : c) / l.a), fn(node.fn === 'sin' ? 'cos' : 'sin', mk(node.arg)))); }
    else return null;
  }
  return parts.length ? parts.reduce((a, b) => op('+', a, b)) : N(0);
}
export function poly(e, x) { const c = []; for (const t of norm(e, true)) { const k = Object.keys(t.f); if (k.length > 1 || (k.length && k[0] !== x)) return null; const p = k.length ? t.f[x].p : 0; if (!Number.isInteger(p) || p < 0 || p > 8) return null; c[p] = t.c; } for (let i = 0; i < c.length; i++) c[i] ||= 0; return c; }
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
export function factorise(e, x) {
  let c = poly(e, x); if (!c || c.length < 2 || !c.every(Number.isInteger)) return null;
  let g = c.reduce((a, b) => gcd(a, b), 0); if (c.at(-1) < 0) g = -g; c = c.map((v) => v / g); const f = [];
  const at = (p, v) => p.reduceRight((s, k) => s * v + k, 0); const facs = (n) => { n = Math.abs(n); const o = []; for (let i = 1; i <= n && i <= 500; i++) if (n % i === 0) o.push(i); return o; };
  while (c.length > 1 && c[0] === 0) { c.shift(); f.push([1, 0]); }
  for (let go = true; go && c.length > 2;) { go = false; scan: for (const q of facs(c.at(-1))) for (const p of facs(c[0])) for (const s of [p, -p]) if (gcd(p, q) === 1 && Math.abs(at(c, s / q)) < 1e-9) { const d = []; let r = 0; for (let i = c.length - 1; i > 0; i--) { r = c[i] + r * (s / q); d[i - 1] = r / q; } c = d.map((v) => Math.round(v * 1e6) / 1e6); f.push([q, -s]); go = true; break scan; } }
  const seen = new Map(); if (c.length === 2) f.push([c[1], c[0]]);
  for (const [a, b] of f) { const k = b ? `(${a === 1 ? '' : a}${x} ${b < 0 ? '-' : '+'} ${Math.abs(b)})` : x; seen.set(k, (seen.get(k) || 0) + 1); }
  const left = c.length > 2 ? `(${c.map((v, i) => [v, i]).reverse().filter(([v]) => v).map(([v, i], j) => `${v < 0 ? (j ? ' - ' : '-') : j ? ' + ' : ''}${Math.abs(v) === 1 && i ? '' : Math.abs(v)}${i ? x : ''}${i > 1 ? `^${i}` : ''}`).join('')})` : c.length === 1 && c[0] !== 1 ? String(c[0]) : '';
  if (!f.length && Math.abs(g) === 1) return { done: false };
  return { done: true, tex: `${g === 1 ? '' : g === -1 ? '-' : g}${[...seen].map(([k, n]) => (n > 1 ? `${k}^${n}` : k)).join('')}${left}`, whole: c.length <= 2 };
}
