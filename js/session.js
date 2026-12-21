// Practice, reviews, mock tests and flashcards.
import { TOPICS, BY_ID, SUBJECTS, TRACKS, band, fits } from './content.js';
import { state, save, recordAnswer, recordCard, dayKey, level } from './store.js';
import { GENERATORS, make } from './generators.js';
import { readNumber, sameNumber } from './solver.js';
import { inline, esc } from './md.js';
import { actions, routes, changes, go, render, btn, icon, $, $$, plural, onLeave, toast, ask } from './ui.js';

const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const mine = () => TOPICS.filter((t) => state.subjects.includes(t.subject) && fits(t.tracks, state.tracks));
const questions = (t, tracks = state.tracks) => t.quiz.filter((q) => fits(q.tr, tracks));
const ready = (q) => ({ ...q, opts: q.num === undefined ? shuffle([{ text: q.right, ok: true }, ...q.wrong.map((text) => ({ text }))]) : null });

let S = null, C = null;
export const current = () => S;
export function start(title, items, extra = {}) {
  if (!items.length) { toast('There are no questions for this yet.'); return; }
  S = { title, items: items.map(ready), i: 0, log: [], shown: false, ...extra }; go('#/session');
}
export function topicSet(id, n = 10) {
  const t = BY_ID[id]; const rank = (q) => { const r = state.qs[q.id]; return !r ? 0 : r.ok ? 2 : -1; };
  const fixed = shuffle(questions(t)).sort((a, b) => rank(a) - rank(b)); const fresh = [];
  if (GENERATORS[id]) { const seen = new Set(); for (let k = 0; k < 40 && fresh.length < Math.max(3, n - fixed.length); k++) { const q = make(id); if (!seen.has(q.text)) { seen.add(q.text); fresh.push(q); } } }
  return shuffle([...fixed.slice(0, n - Math.min(fresh.length, 3)), ...fresh]).slice(0, n);
}
export function mixedSet(n, topics = mine()) {
  const w = topics.map((t) => ({ t, k: Math.random() ** (1 / (level(t.id).k === 1 ? 4 : level(t.id).k === 3 ? 0.7 : 1.6)) })).sort((a, b) => b.k - a.k).map((x) => x.t);
  const out = [], seen = new Set();
  for (let r = 0; r < 12 && out.length < n; r++) for (const t of w) {
    if (out.length >= n) break;
    const pool = questions(t).filter((q) => !seen.has(q.id)); const q = GENERATORS[t.id] && (Math.random() < 0.4 || !pool.length) ? make(t.id) : shuffle(pool)[0];
    if (q && !seen.has(q.text)) { seen.add(q.id); seen.add(q.text); out.push(q); }
  }
  return shuffle(out);
}
export const dueQs = () => TOPICS.flatMap((t) => t.quiz).filter((q) => state.qs[q.id]?.due && state.qs[q.id].due <= dayKey());
export const allCards = () => [...mine().flatMap((t) => t.cards.filter((c) => fits(c.tr, state.tracks))), ...(state.myCards || [])];
export const dueCards = () => allCards().filter((c) => state.cards[c.id]?.due <= dayKey());

const done = (q, val) => (q.num === undefined ? !!q.opts[val]?.ok : sameNumber(readNumber(val), q.num));
const tick = '<svg class="pen" viewBox="0 0 40 34" aria-hidden="true"><path d="M4 18c4 3 7 7 9 12C17 19 25 9 37 3"/></svg>';
const cross = '<svg class="pen" viewBox="0 0 34 34" aria-hidden="true"><path d="M6 5c7 8 14 16 23 24"/><path d="M28 5C20 12 12 21 5 30"/></svg>';
export const ring = '<svg class="ring" viewBox="0 0 120 80" aria-hidden="true"><path d="M70 8C34 2 6 18 7 42c1 22 28 32 58 30 30-2 50-16 48-36C111 16 86 4 52 10"/></svg>';
const show = (q) => `${inline(q.num < 0 ? `−${-q.num}` : String(q.num))}${q.unit ? ` ${esc(q.unit)}` : ''}`;

function answerBox(q, a, locked) {
  if (q.opts) return `<div class="opts" role="group" aria-label="Choices">${q.opts.map((o, i) => { const st = !locked ? (a?.val === i ? ' chosen' : '') : o.ok ? ' right' : a?.val === i ? ' wrong' : ' dim';
    return `<button type="button" class="opt${st}" data-do="answer" data-v="${i}" ${locked ? 'disabled' : ''}><kbd>${i + 1}</kbd><span>${inline(o.text)}</span>${locked && a?.val === i ? (o.ok ? tick : cross) : ''}${locked && o.ok ? '<span class="sr">Correct answer</span>' : ''}</button>`; }).join('')}</div>`;
  return `<form class="num" data-submit="answer-num"><label for="num">Your answer${q.unit ? ` in ${esc(q.unit)}` : ''}</label><div class="row"><input id="num" autocomplete="off" inputmode="${/−|-/.test(String(q.num)) ? 'text' : 'decimal'}" value="${esc(a?.val ?? '')}" ${locked ? 'disabled' : ''}>${locked ? (a.ok ? tick : cross) : `<button class="b main">${S.mock ? 'Save' : 'Check'}</button>`}</div>${locked && !a.ok ? `<p>Correct answer: <strong>${show(q)}</strong></p>` : ''}</form>`;
}
routes.session = { title: 'Practice', nav: 'practice', bare: true, view() {
  if (!S) { go('#/practice'); return null; }
  if (S.over) return result();
  const q = S.items[S.i], a = S.log[S.i], locked = !S.mock && !!a, t = BY_ID[q.topic];
  const paper = t?.subject === 'math' || t?.subject === 'science' ? 'squared' : 'ruled';
  return `<div class="quiz"><header class="row between"><h1 tabindex="-1">${esc(S.title)}</h1>${S.mock ? '<strong class="clock" id="clock" role="timer"></strong>' : ''}${btn(S.mock ? 'Finish test' : 'Stop', 'end-session')}</header>
  <div class="dots" role="img" aria-label="Question ${S.i + 1} of ${S.items.length}">${S.items.map((_, i) => `<i class="${i === S.i ? 'now' : ''} ${!S.log[i] ? '' : S.mock ? 'set' : S.log[i].ok ? 'ok' : 'no'}"></i>`).join('')}</div>
  <article class="paper ${paper}"><p class="meta">Question ${S.i + 1} of ${S.items.length}${t ? `, ${esc(t.title)}` : ''}${S.ai ? ', made by the AI' : ''}</p><div class="qtext">${inline(q.text)}</div>${answerBox(q, a, locked)}
  ${locked ? `<div class="why ${a.ok ? 'ok' : 'no'}" role="status"><strong>${a.ok ? 'Correct.' : 'Not quite.'}</strong> ${inline(q.why)}</div>` : ''}</article>
  <footer class="row between">${S.mock ? btn('Back', 'q-back', { i: 'back', off: S.i === 0 }) : locked ? btn('Explain this', 'ask-ai', { i: 'tutor' }) : btn("I don't know", 'skip')}
  ${S.mock ? (S.i < S.items.length - 1 ? btn('Next', 'q-next', { k: 'main' }) : btn('Finish test', 'end-session', { k: 'main' })) : locked ? btn(S.i < S.items.length - 1 ? 'Next question' : 'See my result', 'q-next', { k: 'main' }) : ''}</footer></div>`;
}, after() {
  if (!S || S.over) return; const q = S.items[S.i];
  if (!q.opts && !S.log[S.i] && matchMedia('(pointer:fine)').matches) $('#num')?.focus();
  if (S.mock) { const run = () => { const c = $('#clock'); if (!c || !S) return; const s = Math.max(0, Math.round((S.ends - Date.now()) / 1000)); c.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; c.classList.toggle('low', s < 60); if (!s) finish(); }; run(); clearInterval(S.t); S.t = setInterval(run, 500); onLeave(() => clearInterval(S?.t)); }
} };
function put(val) {
  const q = S.items[S.i]; if (S.log[S.i] && !S.mock) return;
  const ok = val === null ? false : done(q, val); S.log[S.i] = { val, ok };
  if (!S.mock) note(q, ok);
  if (S.mock && S.i < S.items.length - 1 && q.opts) { render(true); return; }
  render(true).then?.(() => $('[data-do="q-next"]')?.focus({ preventScroll: true }));
}
function note(q, ok) {
  if (q.ai) { const d = (state.days[dayKey()] ||= { n: 0, right: 0 }); d.n++; if (ok) d.right++; save(); } else recordAnswer(q, ok);
}
actions.answer = (el) => put(Number(el.dataset.v));
actions['answer-num'] = (f) => { const v = $('#num', f).value; if (!Number.isFinite(readNumber(v))) { toast('Type a number, such as 12, 0.5 or 3/4.'); return; } put(v); if (S.mock && S.i < S.items.length - 1) { S.i++; render(); } };
actions.skip = () => put(null);
actions['q-next'] = () => { if (S.i < S.items.length - 1) { S.i++; render(); } else finish(); };
actions['q-back'] = () => { S.i--; render(); };
actions['end-session'] = async () => { const left = S.items.length - S.log.filter(Boolean).length; if (S.mock && left && !(await ask('Finish the test?', `You have ${plural(left, 'question')} without an answer.`, 'Finish test'))) return; if (!S.log.filter(Boolean).length) { S = null; go('#/practice'); return; } finish(); };
function finish() {
  if (!S || S.over) return; clearInterval(S.t);
  if (S.mock) { S.items.forEach((q, i) => { S.log[i] ||= { val: null, ok: false }; note(q, S.log[i].ok); });
    const right = S.log.filter((x) => x.ok).length; state.mocks.unshift({ at: dayKey(), title: S.title, right, of: S.items.length, track: S.track, subject: S.subject }); state.mocks.length = Math.min(state.mocks.length, 50); save(); }
  else { S.items = S.items.filter((_, i) => S.log[i]); S.log = S.log.filter(Boolean); }
  S.over = true; go('#/session');
}
function result() {
  const n = S.items.length, r = S.log.filter((x) => x.ok).length, pct = Math.round((r / n) * 100), g = S.mock && band(S.track, pct);
  const by = {}; S.items.forEach((q, i) => { const k = q.topic || 'x'; (by[k] ||= [0, 0])[1]++; if (S.log[i].ok) by[k][0]++; });
  const weak = Object.entries(by).filter(([k, [a, b]]) => BY_ID[k] && a / b < 0.7).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]);
  const wrong = S.items.map((q, i) => [q, S.log[i]]).filter(([, a]) => !a.ok);
  return `<div class="quiz done"><h1 tabindex="-1">${esc(S.title)}</h1><div class="score">${ring}<b>${r}/${n}</b></div>
  <p class="lead">${pct >= 90 ? 'Excellent work.' : pct >= 70 ? 'Good work. A little more practice will make it stick.' : pct >= 40 ? 'You are getting there. Look at the corrections below.' : 'This one is hard for now. Read the lesson, then try again.'}</p>
  ${g ? `<p>${pct}% is around <strong>${g}</strong> for ${TRACKS[S.track].name}. This is only a guide. Exam boards set the official grades.</p>` : S.mock ? `<p>You scored <strong>${pct}%</strong>.</p>` : ''}
  ${weak.length ? `<h2>Work on these next</h2><ul class="list">${weak.slice(0, 4).map(([k, [a, b]]) => `<li><a href="#/topic/${k}"><span>${esc(BY_ID[k].title)}</span><small>${a} of ${b} correct</small></a></li>`).join('')}</ul>` : ''}
  ${wrong.length ? `<h2>Corrections</h2>${wrong.map(([q, a]) => `<div class="fix"><div>${inline(q.text)}</div><p>Correct answer: <strong>${q.opts ? inline(q.right) : show(q)}</strong>${a.val === null ? '' : `<br><small>You answered: ${q.opts ? inline(q.opts[a.val].text) : esc(a.val)}</small>`}</p><p>${inline(q.why)}</p></div>`).join('')}${S.ai ? '' : '<p class="soft">Written questions you missed will come back for review tomorrow.</p>'}` : ''}
  <div class="row">${btn('Done', 'leave-session', { k: 'main' })}${wrong.length ? btn('Try these again', 'redo') : ''}</div></div>`;
}
actions['leave-session'] = () => { const b = S?.back || '#/today'; S = null; go(b); };
actions.redo = () => { const w = S.items.filter((_, i) => !S.log[i].ok); start(S.title, w, { ai: S.ai, back: S.back }); };
document.addEventListener('keydown', (e) => {
  if (!location.hash.startsWith('#/session') || !S || S.over || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || $('#sheet')?.open || e.metaKey || e.ctrlKey || e.altKey) return;
  const q = S.items[S.i]; if (q.opts && /^[1-4]$/.test(e.key) && (S.mock || !S.log[S.i])) put(Number(e.key) - 1);
});

routes.practice = { title: 'Practice', view() {
  const dq = dueQs().length, dc = dueCards().length, unseen = allCards().filter((c) => !state.cards[c.id]).length;
  const subs = Object.fromEntries(state.subjects.map((s) => [s, SUBJECTS[s].name]));
  return `<h1 tabindex="-1">Practice</h1>
  <section class="two"><div class="block"><h2>Mixed practice</h2><p>Ten questions from all your topics, with more from the ones you find hard.</p><div class="row">${btn('Start 10 questions', 'mixed', { k: 'main', v: 10 })}${btn('Quick 5', 'mixed', { v: 5 })}</div></div>
  <div class="block"><h2>Review mistakes</h2><p>${dq ? `${plural(dq, 'question')} you missed ${dq === 1 ? 'is' : 'are'} ready to try again.` : 'Nothing to review today. Questions you miss come back here after 1, 3, 7, 16 and 35 days.'}</p>${btn('Review now', 'review', { k: dq ? 'main' : '', off: !dq })}</div></section>
  <section class="block"><h2>Mock test</h2><p>A timed test with no help until the end.</p><form data-submit="mock" class="fields"><label>Subject ${`<select name="subject"><option value="all">All my subjects</option>${Object.entries(subs).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>`}</label><label>Exam <select name="track">${state.tracks.map((k) => `<option value="${k}">${TRACKS[k].name}</option>`).join('')}</select></label><label>Length <select name="n"><option value="10">10 questions, 15 min</option><option value="20">20 questions, 30 min</option><option value="30">30 questions, 45 min</option></select></label><button class="b main">Start test</button></form></section>
  <section class="block"><h2>Flashcards</h2><p>${dc ? `${plural(dc, 'card')} to review and ` : ''}${plural(unseen, 'new card')}.</p><div class="row">${btn('Start cards', 'cards', { k: dc ? 'main' : '', off: !dc && !unseen })}${state.myCards?.length ? btn(`My own cards (${state.myCards.length})`, 'cards-mine') : ''}</div></section>
  <h2>Practise one topic</h2>${state.subjects.map((s) => `<details class="fold"><summary>${SUBJECTS[s].name}</summary><ul class="list">${mine().filter((t) => t.subject === s).map((t) => `<li><button type="button" data-do="topic-practice" data-v="${t.id}"><span>${esc(t.title)}</span><small>${level(t.id).name}</small></button></li>`).join('')}</ul></details>`).join('')}`;
} };
actions.mixed = (el) => start('Mixed practice', mixedSet(Number(el.dataset.v)), { back: '#/practice' });
actions.review = () => start('Review mistakes', shuffle(dueQs()).slice(0, 20), { back: '#/today' });
actions['topic-practice'] = (el) => start(BY_ID[el.dataset.v].title, topicSet(el.dataset.v), { back: `#/topic/${el.dataset.v}` });
actions.mock = (f) => {
  const { subject, track, n } = Object.fromEntries(new FormData(f)); const N = Number(n);
  const ts = TOPICS.filter((t) => t.tracks.includes(track) && (subject === 'all' ? state.subjects.includes(t.subject) : t.subject === subject));
  if (!ts.length) { toast(`There are no ${SUBJECTS[subject].name} topics for ${TRACKS[track].name}.`); return; }
  const items = mixedSet(N, ts).filter((q) => fits(q.tr, [track]));
  start(`${TRACKS[track].name} mock test`, items, { mock: true, track, subject, ends: Date.now() + items.length * 90000, back: '#/progress' });
};

// Flashcards
const startCards = (list, title) => { C = { list, title, i: 0, open: false, ok: 0 }; go('#/cards'); };
actions.cards = () => { const d = shuffle(dueCards()); startCards([...d, ...shuffle(allCards().filter((c) => !state.cards[c.id]))].slice(0, 15), 'Flashcards'); };
actions['cards-mine'] = () => startCards(shuffle(state.myCards), 'My own cards');
actions['cards-topic'] = (el) => startCards(shuffle(BY_ID[el.dataset.v].cards.filter((c) => fits(c.tr, state.tracks))), BY_ID[el.dataset.v].title);
routes.cards = { title: 'Flashcards', nav: 'practice', bare: true, view() {
  if (!C?.list.length) { go('#/practice'); return null; }
  if (C.i >= C.list.length) return `<div class="quiz done"><h1 tabindex="-1">Cards finished</h1><div class="score">${ring}<b>${C.ok}/${C.list.length}</b></div><p class="lead">Cards you knew will wait longer before they come back. The others return tomorrow.</p><div class="row"><a class="b main" href="#/practice">Done</a></div></div>`;
  const c = C.list[C.i], t = BY_ID[c.topic];
  return `<div class="quiz"><header class="row between"><h1 tabindex="-1">${esc(C.title)}</h1><a class="b" href="#/practice">Stop</a></header><p class="meta">Card ${C.i + 1} of ${C.list.length}${t ? `, ${esc(t.title)}` : c.deck ? `, ${esc(c.deck)}` : ''}</p>
  <button type="button" class="card ${C.open ? 'open' : ''}" data-do="flip" aria-expanded="${C.open}"><span>${inline(c.front)}</span>${C.open ? `<b>${inline(c.back)}</b>` : '<small>Tap to see the answer</small>'}</button>
  <footer class="row between">${C.open ? btn('Show me again', 'card-rate', { v: 0 }) + btn('I knew it', 'card-rate', { v: 1, k: 'main' }) : btn('Show answer', 'flip', { k: 'main' })}</footer></div>`;
} };
actions.flip = () => { C.open = true; render(true); };
actions['card-rate'] = (el) => { const ok = el.dataset.v === '1'; recordCard(C.list[C.i].id, ok); if (ok) C.ok++; C.i++; C.open = false; render(); };
