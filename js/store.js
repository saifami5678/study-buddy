// Everything the learner does is kept on their own device.
const KEY = 'study-buddy-v1';
const fresh = () => ({
  v: 1, name: '', tracks: [], subjects: ['math', 'science', 'english', 'humanities'], goal: 10, lang: '', theme: 'auto',
  exam: null, topics: {}, qs: {}, cards: {}, days: {}, marks: [], mocks: [], chat: [], read: {}, opts: {}, plan: null, myCards: [], micOk: false, taught: [], facts: [], missed: [], noweb: [],
});
let memory = null;
function read() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.v === 1 ? { ...fresh(), ...s } : fresh(); } catch { return memory || fresh(); }
}
export const state = read();
export let saveFailed = false;
export function save() {
  memory = state;
  try { localStorage.setItem(KEY, JSON.stringify(state)); saveFailed = false; } catch { saveFailed = true; }
}
export function replace(next) {
  if (!next || next.v !== 1 || !Array.isArray(next.tracks) || typeof next.topics !== 'object') throw new Error('This is not a Study Buddy backup file.');
  const base = fresh(); const clean = {};
  for (const k of Object.keys(base)) clean[k] = k in next && (base[k] === null || typeof next[k] === typeof base[k]) ? next[k] : base[k];
  Object.keys(state).forEach((k) => delete state[k]); Object.assign(state, clean); save();
}
export const reset = () => replace(fresh());

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (n, d = new Date()) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

// Spaced review: each success waits longer before the next check.
export const GAPS = [1, 3, 7, 16, 35];
const step = (r, ok) => {
  const box = ok ? Math.min((r?.box ?? -1) + 1, GAPS.length - 1) : 0;
  return { ...(r || {}), box, due: dayKey(addDays(ok ? GAPS[box] : 1)) };
};
export function recordAnswer(q, ok) {
  const t = (state.topics[q.topic] ||= { n: 0, right: 0, m: 0 });
  t.n++; if (ok) t.right++;
  t.m = t.n === 1 ? (ok ? 0.5 : 0.1) : t.m * 0.8 + (ok ? 0.2 : 0);
  t.last = dayKey();
  if (!q.made) {
    const old = state.qs[q.id];
    const r = { ...(old || { right: 0, wrong: 0 }) };
    ok ? r.right++ : r.wrong++;
    // Only mistakes enter the review queue. They leave after the last gap.
    if (!ok || r.due) { Object.assign(r, step(ok ? old : null, ok)); if (ok && old?.box === GAPS.length - 1) { delete r.due; delete r.box; } }
    r.ok = ok; state.qs[q.id] = r;
  }
  const d = (state.days[dayKey()] ||= { n: 0, right: 0 });
  d.n++; if (ok) d.right++;
  save();
}
export function recordCard(id, ok) {
  state.cards[id] = step(state.cards[id], ok);
  const d = (state.days[dayKey()] ||= { n: 0, right: 0 }); d.cards = (d.cards || 0) + 1;
  save();
}
export function level(id) {
  const t = state.topics[id];
  if (!t || !t.n) return { k: 0, name: 'Not started', pct: 0 };
  const pct = Math.round(t.m * 100);
  if (t.n >= 5 && t.m >= 0.78) return { k: 3, name: 'Strong', pct };
  if (t.m >= 0.5 && t.n >= 3) return { k: 2, name: 'Getting there', pct };
  return { k: 1, name: 'Needs work', pct };
}
export function streak() {
  let n = 0;
  const met = (d) => (state.days[dayKey(d)]?.n || 0) >= state.goal;
  if (met(new Date())) n++;
  for (let i = 1; met(addDays(-i)); i++) n++;
  return n;
}
