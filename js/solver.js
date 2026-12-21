// Exact working for sums and simple equations, so the tutor never has to guess them.
const FN = { sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos, tan: Math.tan, ln: Math.log, log: Math.log10, abs: Math.abs };

// A small parser. It never runs text as code.
export function compile(src) {
  const s = src.toLowerCase().replace(/\*\*/g, '^').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/²/g, '^2').replace(/³/g, '^3').replace(/π/g, 'pi').replace(/√/g, 'sqrt').replace(/,(?=\d{3}(\D|$))/g, '').replace(/\s+/g, ' ');
  const tok = s.match(/\d+\.?\d*|\.\d+|sqrt|sin|cos|tan|ln|log|abs|pi|[a-z]|[-+*/^()%]/g) || [];
  if (tok.join('') !== s.replace(/ /g, '')) return null;
  let i = 0, name = null;
  const fail = () => { throw 0; };
  const prim = () => {
    const t = tok[i++];
    if (t === undefined) fail();
    if (t === '(') { const e = add(); if (tok[i++] !== ')') fail(); return e; }
    if (/^[\d.]/.test(t)) { const v = Number(t); return () => v; }
    if (t === 'pi') return () => Math.PI;
    if (FN[t]) { const f = FN[t], a = tok[i] === '(' ? prim() : pow(); return (x) => f(a(x)); }
    if (/^[a-z]$/.test(t)) { if (name && name !== t) fail(); name = t; return (x) => x; }
    fail();
  };
  const post = () => { let a = prim(); while (tok[i] === '%') { i++; const b = a; a = (x) => b(x) / 100; } return a; };
  const pow = () => { const a = post(); if (tok[i] === '^') { i++; const b = una(); return (x) => a(x) ** b(x); } return a; };
  const una = () => { if (tok[i] === '-') { i++; const a = una(); return (x) => -a(x); } if (tok[i] === '+') { i++; return una(); } return pow(); };
  const mul = () => { let a = una();
    for (;;) { const t = tok[i];
      if (t === '*' || t === '/') { i++; const b = una(), c = a; a = t === '*' ? (x) => c(x) * b(x) : (x) => c(x) / b(x); }
      else if (t !== undefined && /^(\(|[a-z]|pi|sqrt)/.test(t)) { const b = pow(), c = a; a = (x) => c(x) * b(x); }
      else return a; } };
  const add = () => { let a = mul(); while (tok[i] === '+' || tok[i] === '-') { const t = tok[i++], b = mul(), c = a; a = t === '+' ? (x) => c(x) + b(x) : (x) => c(x) - b(x); } return a; };
  try { const f = add(); return i === tok.length ? { f, name } : null; } catch { return null; }
}

const near = (a, b) => Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));
const tidy = (x) => { const r = Math.round(x * 1e8) / 1e8; return Object.is(r, -0) ? 0 : r; };
export function show(x) {
  x = tidy(x);
  if (Number.isInteger(x) || !Number.isFinite(x)) return String(x);
  for (let d = 2; d <= 60; d++) { const n = x * d; if (Math.abs(n - Math.round(n)) < 1e-7) return `${x < 0 ? '-' : ''}\\frac{${Math.abs(Math.round(n))}}{${d}}`; }
  return String(Math.round(x * 10000) / 10000);
}
const term = (c, v, first) => { c = tidy(c); if (!c) return ''; const a = Math.abs(c); return `${c < 0 ? '-' : first ? '' : '+'}${v && a === 1 ? '' : show(a)}${v}`; };

export function solveEquation(text) {
  const side = text.split('='); if (side.length !== 2) return null;
  const L = compile(side[0]), R = compile(side[1]); if (!L || !R) return null;
  const v = L.name || R.name; if (!v || (L.name && R.name && L.name !== R.name)) return null;
  const f = (x) => L.f(x) - R.f(x);
  const c = f(0), a = (f(1) + f(-1)) / 2 - c, b = (f(1) - f(-1)) / 2;
  if (![a, b, c].every(Number.isFinite)) return null;
  for (const x of [2, -3, 5.5, 10, -7.25]) if (!near(f(x), a * x * x + b * x + c)) return null;
  const A = tidy(a), B = tidy(b), C = tidy(c);
  if (!A && !B) return { steps: [C ? 'The two sides are never equal, so there is **no solution**.' : `Both sides are always equal, so **every value of $${v}$ works**.`] };
  if (!A) return { steps: [`Collect the terms: $${term(B, v, true)}=${show(-C)}$.`, `Divide by $${show(B)}$: **$${v}=${show(-C / B)}$**.`], roots: [tidy(-C / B)] };
  const D = tidy(B * B - 4 * A * C);
  const steps = [`Make one side zero: $${term(A, v + '^2', true)}${term(B, v)}${term(C, '')}=0$.`, `Discriminant: $b^2-4ac=${show(D)}$.`];
  if (D < 0) return { steps: [...steps, 'It is negative, so there are **no real roots**.'], roots: [] };
  const r = [(-B - Math.sqrt(D)) / (2 * A), (-B + Math.sqrt(D)) / (2 * A)].map(tidy).sort((x, y) => x - y);
  steps.push(D === 0 ? `It is zero, so there is one repeated root: **$${v}=${show(r[0])}$**.` : `Use the formula: **$${v}=${show(r[0])}$ or $${v}=${show(r[1])}$**.`);
  return { steps, roots: D === 0 ? [r[0]] : r };
}

// Looks for a sum or an equation inside a typed message.
export function work(message) {
  const m = message.replace(/\$/g, '').replace(/\\times/g, '*').replace(/\\div/g, '/');
  const of = m.match(/(\d+(?:\.\d+)?)\s*%\s*of\s*\$?(\d[\d,]*(?:\.\d+)?)/i);
  if (of) { const p = Number(of[1]), n = Number(of[2].replace(/,/g, '')); return { steps: [`$${p}\\%\\times ${n}=\\frac{${p}}{100}\\times ${n}=$ **${tidy(p * n / 100)}**`] }; }
  const cut = m.split(/\b(?:and|for|where|when|what|please|to find|then)\b|[?;,\n:]|\.(?!\d)/i);
  for (const part of cut) {
    const s = part.replace(/^\s*(?:can you|could you|how do (?:i|you)|help me|please|solve|find|calculate|work out|evaluate|compute|simplify|is|the equation|\s)+/i, '').trim();
    if (s.length < 3 || s.length > 80) continue;
    if (s.includes('=')) { const r = solveEquation(s); if (r) return { ...r, of: s }; continue; }
    if (!/\d/.test(s) || !/[-+*/^×÷√²³]|sqrt/.test(s.slice(1))) continue;
    const e = compile(s); if (!e || e.name) continue;
    const x = e.f(0); if (!Number.isFinite(x)) continue;
    if (/sin|cos|tan/.test(s)) continue; // degrees or radians is unclear
    return { steps: [`The result is **$${show(x)}$**${Number.isInteger(tidy(x)) ? '' : ` ≈ ${Math.round(x * 10000) / 10000}`}.`], of: s };
  }
  return null;
}

// Reads a typed answer such as 3/4, 1,200, 50% or 12 cm.
export function readNumber(text) {
  let s = String(text).trim().replace(/[−–]/g, '-').replace(/[０-９．]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/,(?=\d{3}(\D|$))/g, '').replace(/^[$¥€£]|^[a-z]\s*=\s*/i, '');
  const mixed = s.match(/^(-?)(\d+)\s+(\d+)\s*\/\s*(\d+)/); if (mixed) return (mixed[1] ? -1 : 1) * (Number(mixed[2]) + mixed[3] / mixed[4]);
  const frac = s.match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/); if (frac) return frac[1] / frac[2];
  const n = s.match(/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/i); return n ? Number(n[0]) : NaN;
}
export const sameNumber = (x, want) => Number.isFinite(x) && Math.abs(x - want) <= (Number.isInteger(want) ? 1e-6 : Math.abs(want) * 0.006 + 1e-9);
