// The neural network. It was trained from zero for this app with ai/train.py, and it runs here in plain JavaScript.
// Question -> pieces of words -> learned vectors -> attention -> hidden layer -> topic, intent and meaning.
export const SIZE = 32768;
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) % SIZE; };
export const words = (s) => (s.toLowerCase().normalize('NFKC').replace(/['’`]/g, '').match(/[a-z]+|\d+|[\u3040-\u30ff\u4e00-\u9fff]+/g) || []);
export function features(text) {
  const out = new Set(), w = words(text).slice(0, 160); let prev = '^';
  for (const x of w) {
    if (/^[\u3040-\u9fff]/.test(x)) { for (let i = 0; i < x.length; i++) { out.add(hash(`c${x[i]}`)); if (i + 1 < x.length) out.add(hash(`c${x.slice(i, i + 2)}`)); if (i + 2 < x.length) out.add(hash(`c${x.slice(i, i + 3)}`)); } prev = 'cjk'; continue; }
    if (/^\d/.test(x)) { out.add(hash(x.length === 4 ? `y${x}` : '#')); prev = '#'; continue; }
    out.add(hash(`w${x}`)); out.add(hash(`b${prev}_${x}`)); prev = x;
    if (x.length > 3) { const y = `<${x}>`; for (let n = 3; n <= 5; n++) for (let i = 0; i + n <= y.length; i++) out.add(hash(`g${y.slice(i, i + n)}`)); }
  }
  out.add(hash(`b${prev}_$`)); return [...out];
}
export class Net {
  constructor(buffer, meta) {
    this.meta = meta; let at = 0; this.t = {};
    for (const [name, shape, scale] of meta.tensors) { const n = shape.reduce((a, b) => a * b, 1), raw = new Int8Array(buffer, at, n), f = new Float32Array(n), row = shape.at(-1); for (let i = 0; i < n; i++) f[i] = raw[i] * (Array.isArray(scale) ? scale[Math.floor(i / row)] : scale); this.t[name] = f; at += n; }
    this.d = meta.d; this.h = meta.h;
  }
  read(text) {
    const { E, A, W, b, T, tb, I, ib, Z } = this.t, d = this.d, h = this.h, ids = features(text); let top = -1e9; for (const i of ids) top = Math.max(top, A[i]); let sum = 0; const x = new Float32Array(d), a = ids.map((i) => { const v = Math.exp(A[i] - top); sum += v; return v; });
    ids.forEach((id, k) => { const g = a[k] / sum; for (let j = 0; j < d; j++) x[j] += g * E[id * d + j]; });
    const y = new Float32Array(h); for (let i = 0; i < h; i++) { let s = b[i]; for (let j = 0; j < d; j++) s += x[j] * W[j * h + i]; y[i] = Math.tanh(s); }
    const head = (M, bias) => { const n = bias.length, o = new Float32Array(n); let m = -1e9; for (let i = 0; i < n; i++) { let s = bias[i]; for (let j = 0; j < h; j++) s += y[j] * M[j * n + i]; o[i] = s; m = Math.max(m, s); } let t = 0; for (let i = 0; i < n; i++) t += o[i] = Math.exp(o[i] - m); return o.map((v) => v / t); };
    const z = new Float32Array(d); let n = 0; for (let i = 0; i < d; i++) { let s = 0; for (let j = 0; j < d; j++) s += x[j] * Z[j * d + i]; z[i] = s; n += s * s; } n = Math.sqrt(n) || 1; for (let i = 0; i < d; i++) z[i] /= n;
    return { topic: head(T, tb), intent: head(I, ib), z };
  }
}
export const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
