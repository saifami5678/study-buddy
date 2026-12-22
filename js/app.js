import { load, TOPICS, BY_ID, SUBJECTS, TRACKS, band, fits, search } from './content.js';
import { state, save, reset, replace, level, streak, dayKey, addDays } from './store.js';
import { mine, dueQs, dueCards } from './session.js';
import './notes.js';
import './tutor.js';
import { MODES } from './modes.js';
import { GENERATORS } from './generators.js';
import { esc, inline } from './md.js';
import * as db from './db.js';
import { actions, routes, changes, go, render, btn, icon, $, $$, toast, ask, plural, download, sheet, pick } from './ui.js';

const flower = '<svg class="stamp" viewBox="0 0 60 60" aria-hidden="true"><path d="M30 30c3-5 9 0 5 5-5 6-15 2-14-6 1-10 14-13 20-5 7 9 1 23-12 23-14 0-22-14-16-26 6-11 22-14 32-5"/><path d="M12 14c-6-1-9 5-6 9-6 3-5 11 1 12-2 6 3 11 8 9 1 6 8 9 12 5 4 5 12 3 13-3 6 1 10-5 8-10 6-3 6-10 1-13 2-6-2-11-8-10-2-6-9-7-13-3-5-4-13-2-16 4z"/></svg>';
const dateText = (k, o = { day: 'numeric', month: 'long' }) => new Date(k + 'T12:00').toLocaleDateString('en-GB', o);
const daysTo = (k) => Math.round((new Date(k + 'T12:00') - new Date(dayKey() + 'T12:00')) / 864e5);
const nextTopic = () => {
  const ts = mine(); const weak = ts.filter((t) => level(t.id).k === 1).sort((a, b) => state.topics[a.id].m - state.topics[b.id].m)[0]; if (weak) return [weak, 'You found this hard last time.'];
  const n = (s) => ts.filter((t) => t.subject === s && level(t.id).k).length; const fresh = ts.filter((t) => !level(t.id).k).sort((a, b) => n(a.subject) - n(b.subject))[0];
  return fresh ? [fresh, 'You have not started this one.'] : [ts.sort((a, b) => (state.topics[a.id]?.m || 0) - (state.topics[b.id]?.m || 0))[0], 'Keep it fresh.'];
};

routes.today = { title: 'Today', view() {
  if (!state.tracks.length) { go('#/welcome'); return null; }
  const d = state.days[dayKey()] || { n: 0 }, due = dueQs().length, dc = dueCards().length, [t, why] = nextTopic(), left = Math.max(0, state.goal - d.n), run = streak();
  const mon = addDays(-((new Date().getDay() + 6) % 7)); const week = [...Array(7)].map((_, i) => dayKey(addDays(i, mon)));
  const plan = state.plan?.days.find((x) => x.date === dayKey());
  const ex = state.exam && daysTo(state.exam) >= 0;
  return `<div class="row between hi"><h1 tabindex="-1">${state.name ? `Hello, ${esc(state.name)}` : 'Hello'}</h1><a class="b icon" href="#/settings" aria-label="Settings" title="Settings">${icon('gear')}</a></div>
  <p class="lead">${left ? `${plural(left, 'more question')} to reach today's goal.` : 'You reached today\'s goal. Well done.'}${ex ? ` <strong>${daysTo(state.exam) ? plural(daysTo(state.exam), 'day') + ' to your exam.' : 'Your exam is today. Good luck!'}</strong>` : ''}</p>
  <section class="week" aria-label="This week">${week.map((k) => { const n = state.days[k]?.n || 0, ok = n >= state.goal; return `<div class="${k === dayKey() ? 'now' : ''}" title="${plural(n, 'question')}"><small>${dateText(k, { weekday: 'short' })}</small><span>${ok ? flower : n || (k > dayKey() ? '' : '0')}</span><span class="sr">${ok ? 'goal reached' : 'questions'}</span></div>`; }).join('')}</section>${run > 1 ? `<p class="soft">${run} days in a row.</p>` : ''}
  <section class="paper ruled next"><p class="meta">Next for you, ${SUBJECTS[t.subject].name}</p><h2>${esc(t.title)}</h2><p>${why}</p><div class="row"><a class="b main" href="#/topic/${t.id}">Open the lesson</a>${btn('Practise', 'topic-practice', { v: t.id })}</div></section>
  ${plan ? `<section><h2>Today's plan</h2>${planDay(plan)}</section>` : ''}
  <ul class="list big">${due ? `<li>${`<button type="button" data-do="review">`}<span>Review your mistakes</span><small>${plural(due, 'question')} ready</small></button></li>` : ''}${dc ? `<li><button type="button" data-do="cards"><span>Review flashcards</span><small>${dc} due</small></button></li>` : ''}
  <li><button type="button" data-do="mixed" data-v="10"><span>Mixed practice</span><small>10 questions</small></button></li><li><a href="#/tutor"><span>Ask the tutor</span><small>${Object.keys(MODES).length} ways to help</small></a></li>${plan ? '' : '<li><a href="#/plan"><span>Make a study plan</span><small>Built around your weak topics</small></a></li>'}<li><a href="#/notes"><span>My notes</span><small>PDFs, photos and text</small></a></li></ul>`;
} };

routes.learn = { title: 'Learn', view(sub) {
  if (!state.tracks.length) { go('#/welcome'); return null; }
  if (sub && SUBJECTS[sub]) {
    const ts = TOPICS.filter((t) => t.subject === sub && fits(t.tracks, state.tracks)); const by = {}; ts.forEach((t) => (by[t.strand] ||= []).push(t));
    return `<a class="up" href="#/learn">${icon('back')}Learn</a><h1 tabindex="-1">${SUBJECTS[sub].name}</h1>${ts.length ? Object.entries(by).map(([s, a]) => `<h2>${s}</h2><ul class="list">${a.map((t) => row(t)).join('')}</ul>`).join('') : '<p class="empty">Your exams have no lessons in this subject. You can change your exams in Settings.</p>'}`;
  }
  return `<h1 tabindex="-1">Learn</h1><form class="find" data-submit="find"><input type="search" id="find" aria-label="Search lessons" placeholder="Search lessons in English, 中文 or 日本語"><button class="b">Search</button></form><div id="found" role="status"></div>
  <div class="shelf">${Object.entries(SUBJECTS).map(([k, s]) => { const ts = TOPICS.filter((t) => t.subject === k && fits(t.tracks, state.tracks)), strong = ts.filter((t) => level(t.id).k === 3).length; return `<a class="book ${k}" href="#/learn/${k}"><span class="plate"><b>${s.name}</b><small>${esc(state.name) || 'Study Buddy'}</small></span><span class="count">${plural(ts.length, 'lesson')}${strong ? `<br>${strong} strong` : ''}</span></a>`; }).join('')}</div><p><a class="b" href="#/notes">${icon('notes')}<span>My notes</span></a></p>`;
}, after() { const f = $('#find'); if (f) f.oninput = () => find(f.value); } };
const row = (t) => `<li><a href="#/topic/${t.id}"><span>${esc(t.title)}</span><small class="lv${level(t.id).k}">${level(t.id).name}</small></a></li>`;
const find = (q) => { $('#found').innerHTML = q.trim().length < 2 ? '' : ((r) => r.length ? `<ul class="list">${r.map((x) => row(x.topic)).join('')}</ul>` : `<p class="empty">No lesson matches. <a href="#/tutor">Ask the tutor instead</a>.</p>`)([...new Map([...TOPICS.filter((t) => t.title.toLowerCase().includes(q.trim().toLowerCase())).map((topic) => ({ topic })), ...search(q, state.tracks, 5)].map((x) => [x.topic.id, x])).values()].slice(0, 6)); };
actions.find = () => find($('#find').value);

routes.topic = { title: 'Lesson', nav: 'learn', view(id) {
  const t = BY_ID[id]; if (!t) { go('#/learn'); return null; }
  state.read[id] = dayKey(); save(); const ok = (x) => fits(x.tr, state.tracks), l = level(id), lang = state.lang, paper = t.subject === 'math' || t.subject === 'science' ? 'squared' : 'ruled';
  return `<a class="up" href="#/learn/${t.subject}">${icon('back')}${SUBJECTS[t.subject].name}</a><div class="lesson ${t.subject}"><h1 tabindex="-1">${esc(t.title)}</h1><p class="other">${lang !== 'ja' ? `<span lang="zh">${esc(t.zh)}</span>` : ''} ${lang !== 'zh' ? `<span lang="ja">${esc(t.ja)}</span>` : ''}</p>
  <p class="soft">For ${t.tracks.map((k) => TRACKS[k].name).join(', ')}. ${l.name}${l.k ? `, ${l.pct}%` : ''}.</p>
  <ul class="keys">${t.notes.filter(ok).map((n) => `<li>${inline(n.text)}</li>`).join('')}</ul>
  <h2>Worked example</h2><div class="paper ${paper}">${t.example.q.map((q) => `<p>${inline(q)}</p>`).join('')}<ol>${t.example.steps.map((s) => `<li>${inline(s)}</li>`).join('')}</ol></div>
  <h2>Common mistakes</h2><ul class="slips">${t.watch.filter(ok).map((n) => `<li>${inline(n.text)}</li>`).join('')}</ul>
  <h2>Key words</h2><table><thead><tr><th>English</th>${lang !== 'ja' ? '<th>中文</th>' : ''}${lang !== 'zh' ? '<th>日本語</th>' : ''}</tr></thead><tbody>${t.terms.map((x) => `<tr><td>${esc(x.en)}</td>${lang !== 'ja' ? `<td lang="zh">${esc(x.zh)}</td>` : ''}${lang !== 'zh' ? `<td lang="ja">${esc(x.ja)}</td>` : ''}</tr>`).join('')}</tbody></table>
  <div class="row stick">${btn('Practise', 'topic-practice', { v: id, k: 'main' })}${btn('Flashcards', 'cards-topic', { v: id })}${btn('Ask the tutor', 'topic-ask', { v: id, i: 'tutor' })}</div>${GENERATORS[id] ? '<p class="soft">This topic makes new number questions every time you practise.</p>' : ''}</div>`;
} };

// Study plan
const KIND = { learn: 'Read the lesson, then practise', practise: 'Practise', review: 'Review mistakes and flashcards', mock: 'Mixed practice' };
function planDay(d) { return `<ul class="tasks">${d.items.map((x, i) => `<li class="${x.done ? 'done' : ''}"><label><input type="checkbox" data-change="plan-tick" data-d="${d.date}" data-i="${i}" ${x.done ? 'checked' : ''}><span>${x.id && BY_ID[x.id] ? `<b>${esc(BY_ID[x.id].title)}</b><small>${KIND[x.kind]}, ${x.min} min</small>` : `<b>${KIND[x.kind]}</b><small>${x.min} min</small>`}</span></label>${x.id ? `<a class="b" href="#/topic/${x.id}" aria-label="Open ${esc(BY_ID[x.id]?.title)}">Open</a>` : btn('Start', x.kind === 'review' ? (dueQs().length ? 'review' : 'cards') : 'mixed', { v: 10 })}</li>`).join('')}</ul>`; }
export function makePlan(days, min, subjects) {
  const ts = mine().filter((t) => subjects.includes(t.subject)); const by = (k) => ts.filter((t) => level(t.id).k === k);
  const mixUp = (a) => { const g = {}; a.forEach((t) => (g[t.subject] ||= []).push(t)); const out = []; while (Object.values(g).some((x) => x.length)) for (const x of Object.values(g)) if (x.length) out.push(x.shift()); return out; };
  const queue = [...by(1).sort((a, b) => state.topics[a.id].m - state.topics[b.id].m), ...mixUp(by(0)), ...by(2), ...by(3)].map((t) => ({ id: t.id, kind: level(t.id).k > 1 ? 'practise' : 'learn' }));
  const out = [], again = {};
  for (let i = 0; i < days; i++) {
    const items = []; let left = min; const add = (x) => { items.push({ ...x, done: false }); left -= x.min; };
    if (i % 7 === 6) add({ kind: 'mock', min: Math.min(left, 30) }); else if (min >= 30) add({ kind: 'review', min: 10 });
    for (const x of again[i] || []) if (left >= 10) add({ ...x, min: 10 });
    while (left >= 15 && queue.length) { const x = queue.shift(); add({ ...x, min: Math.min(left, 20) }); (again[i + 3] ||= []).push({ id: x.id, kind: 'practise' }); }
    if (!items.length || left >= 10) add({ kind: 'mock', min: Math.min(left, 15) });
    out.push({ date: dayKey(addDays(i)), items });
  }
  return { made: dayKey(), days: out };
}
routes.plan = { title: 'Study plan', nav: 'progress', view() {
  const max = state.exam && daysTo(state.exam) > 0 ? daysTo(state.exam) : 0;
  return `<h1 tabindex="-1">Study plan</h1><p class="lead">Weak topics come first, each one comes back after three days, and every seventh day is mixed practice.</p><form class="fields block" data-submit="plan-make"><label>Length ${pick('days', { 7: '1 week', 14: '2 weeks', 28: '4 weeks', ...(max && max <= 90 ? { [max]: `Until my exam (${max} days)` } : {}) }, 7)}</label><label>Time each day ${pick('min', { 15: '15 minutes', 30: '30 minutes', 45: '45 minutes', 60: '1 hour', 90: '1½ hours' }, 30)}</label><label>Focus ${pick('sub', { all: 'All my subjects', ...Object.fromEntries(state.subjects.map((s) => [s, SUBJECTS[s].name])) }, 'all')}</label><button class="b main">${state.plan ? 'Make a new plan' : 'Make my plan'}</button></form>
  ${state.plan ? state.plan.days.filter((d) => d.date >= dayKey()).map((d) => `<h2>${d.date === dayKey() ? 'Today' : dateText(d.date, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>${planDay(d)}`).join('') || '<p class="empty">This plan is finished. Make a new one.</p>' : ''}`;
} };
actions['plan-make'] = (f) => { const x = Object.fromEntries(new FormData(f)); state.plan = makePlan(Number(x.days), Number(x.min), x.sub === 'all' ? state.subjects : [x.sub]); save(); render(true); toast('Your plan is ready.'); };
changes['plan-tick'] = (el) => { state.plan.days.find((d) => d.date === el.dataset.d).items[el.dataset.i].done = el.checked; el.closest('li').classList.toggle('done', el.checked); save(); };

routes.progress = { title: 'Progress', view() {
  const ts = mine(), days = Object.values(state.days), n = days.reduce((s, d) => s + d.n, 0), r = days.reduce((s, d) => s + (d.right || 0), 0), k = (x) => ts.filter((t) => level(t.id).k === x);
  const marks = {}; state.marks.forEach((m) => (marks[m.subject] ||= []).push(m));
  return `<h1 tabindex="-1">Progress</h1><p class="lead">${n ? `You have answered <strong>${plural(n, 'question')}</strong> and got <strong>${Math.round((r / n) * 100)}%</strong> right. ${plural(k(3).length, 'topic')} of ${ts.length} ${k(3).length === 1 ? 'is' : 'are'} strong.` : 'Your progress will show here after your first practice.'}</p>
  ${k(1).length ? `<h2>Work on these</h2><ul class="list">${k(1).slice(0, 6).map(row).join('')}</ul>` : ''}
  <h2>School marks</h2><p>Add marks from school to see whether they are going up.</p><form class="fields block" data-submit="mark"><label>Subject ${pick('subject', Object.fromEntries(Object.entries(SUBJECTS).map(([a, b]) => [a, b.name])), 'math')}</label><label>Exam ${pick('track', Object.fromEntries(state.tracks.map((k) => [k, TRACKS[k].name])), state.tracks[0])}</label><label>Test <input name="name" maxlength="60" placeholder="Mid-year test"></label><label>Mark <input name="got" type="number" step="any" min="0" required></label><label>Out of <input name="of" type="number" step="any" min="1" value="100" required></label><label>Date <input name="date" type="date" value="${dayKey()}" max="${dayKey()}" required></label><button class="b main">Add mark</button></form>
  ${Object.entries(marks).map(([s, ms]) => { ms = [...ms].sort((a, b) => a.date.localeCompare(b.date)); const p = ms.map((m) => Math.round((m.got / m.of) * 100)), diff = p.at(-1) - p[0]; return `<h3>${SUBJECTS[s].name}</h3><p>${ms.length > 1 ? (diff ? `${diff > 0 ? 'Up' : 'Down'} ${plural(Math.abs(diff), 'percentage point')} since ${dateText(ms[0].date)}.` : 'No change since your first mark.') : 'Add another mark to see the change.'}</p><ul class="marks ${s}">${ms.slice(-8).map((m, i, a) => { const v = p[p.length - a.length + i], g = band(m.track, v); return `<li><span>${esc(m.name || 'Test')}<small>${dateText(m.date)}</small></span><i><b style="width:${v}%"></b></i><strong>${v}%${g ? `<small>${g}</small>` : ''}</strong>${btn('', 'mark-del', { v: m.id, i: 'close', t: `Delete ${m.name || 'mark'}`, k: 'icon small' })}</li>`; }).join('')}</ul>`; }).join('')}
  ${state.marks.some((m) => band(m.track, 50)) ? '<p class="soft">Grades are a guide from the usual mark bands. Exam boards set the official ones.</p>' : ''}
  ${state.mocks.length ? `<h2>Mock tests</h2><ul class="list plain">${state.mocks.slice(0, 8).map((m) => `<li><div><span>${esc(m.title)}${m.subject !== 'all' && SUBJECTS[m.subject] ? `, ${SUBJECTS[m.subject].name}` : ''}</span><small>${m.right}/${m.of} on ${dateText(m.at)}</small></div></li>`).join('')}</ul>` : ''}
  <h2>All topics</h2>${state.subjects.map((s) => { const a = ts.filter((t) => t.subject === s); return a.length ? `<details class="fold"><summary>${SUBJECTS[s].name}, ${a.filter((t) => level(t.id).k === 3).length} of ${a.length} strong</summary><ul class="list">${a.map(row).join('')}</ul></details>` : ''; }).join('')}<div class="row"><a class="b" href="#/plan">Study plan</a><a class="b" href="#/settings">Settings and backup</a></div>`;
} };
actions.mark = (f) => { const x = Object.fromEntries(new FormData(f)); const got = Number(x.got), of = Number(x.of); if (!(of > 0) || got > of) { toast('The mark cannot be more than the total.'); return; } state.marks.push({ id: db.uid(), subject: x.subject, track: x.track, name: x.name.trim(), got, of, date: x.date }); save(); render(true); toast('Mark added.'); };
actions['mark-del'] = (el) => { state.marks = state.marks.filter((m) => m.id !== el.dataset.v); save(); render(true); };

const form = () => `<label class="field"><b>Your name</b><input name="name" maxlength="30" value="${esc(state.name)}" autocomplete="given-name" placeholder="Optional"></label>
  <fieldset><legend>Which exams are you studying for?</legend><div class="checks">${Object.entries(TRACKS).map(([k, t]) => `<label><input type="checkbox" name="track" value="${k}" ${state.tracks.includes(k) ? 'checked' : ''}><span><b>${t.name}</b><small>${t.long}</small></span></label>`).join('')}</div></fieldset>
  <fieldset><legend>Subjects</legend><div class="checks">${Object.entries(SUBJECTS).map(([k, s]) => `<label><input type="checkbox" name="subject" value="${k}" ${state.subjects.includes(k) ? 'checked' : ''}><span><b>${s.name}</b></span></label>`).join('')}</div></fieldset>
  <div class="fields"><label>Questions each day ${pick('goal', { 5: '5', 10: '10', 20: '20', 30: '30', 50: '50' }, state.goal)}</label><label>Exam date <input type="date" name="exam" value="${esc(state.exam || '')}"></label><label>Key words also in ${pick('lang', { '': 'Chinese and Japanese', zh: 'Chinese', ja: 'Japanese' }, state.lang)}</label></div>`;
function take(f) {
  const d = new FormData(f), tr = d.getAll('track'), su = d.getAll('subject'); if (!tr.length || !su.length) { toast(tr.length ? 'Choose at least one subject.' : 'Choose at least one exam.'); return false; }
  Object.assign(state, { name: d.get('name').trim(), tracks: tr, subjects: su, goal: Number(d.get('goal')), exam: d.get('exam') || null, lang: d.get('lang') }); save(); return true;
}
routes.welcome = { title: 'Welcome', bare: true, view: () => `<div class="welcome"><h1 tabindex="-1">Study Buddy</h1><p class="lead">Lessons, practice and a home-made AI tutor. Free, with no account.</p><form data-submit="begin">${form()}<button class="b main large">Start studying</button></form></div>` };
actions.begin = (f) => { if (take(f)) { navigator.storage?.persist?.().catch(() => {}); go('#/today'); } };

let install = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); install = e; if (location.hash === '#/settings') render(true); });
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
routes.settings = { title: 'Settings', view() {
  const notes = state.tracks.map((k) => TRACKS[k].note).filter(Boolean);
  return `<h1 tabindex="-1">Settings</h1>${notes.map((n) => `<div class="notice">${n}</div>`).join('')}<form data-submit="save-set">${form()}<fieldset><legend>Colours</legend><div class="fields">${pick('theme', { auto: 'Same as my device', light: 'Light', dark: 'Blackboard (dark)' }, state.theme)}</div></fieldset><button class="b main">Save settings</button></form>
  <h2>Install the app</h2>${standalone() ? '<p>Study Buddy is installed on this device.</p>' : `${install ? `<p>${btn('Install Study Buddy', 'install', { k: 'main' })}</p>` : ''}<ul class="keys"><li><strong>iPhone and iPad:</strong> open this page in Safari, tap Share, then Add to Home Screen.</li><li><strong>Android:</strong> open it in Chrome, tap the ⋮ menu, then Add to Home screen or Install app.</li><li><strong>Windows and Linux:</strong> open it in Chrome or Edge and choose the install icon in the address bar.</li></ul>`}
  <h2>AI tutor</h2><p><a class="b" href="#/ai">${icon('chip')}<span>About the AI and what you taught it</span></a></p>
  <h2>Backup</h2><p>Everything is saved only on this device. Download a backup before you change phones or clear your browser.</p><div class="row">${btn('Download backup', 'backup')}<label class="b file"><span>Restore a backup</span><input type="file" accept=".json,application/json" data-change="restore"></label>${btn('Delete all my data', 'wipe', { k: 'quiet-danger' })}</div>`;
} };
actions['save-set'] = (f) => { if (take(f)) { state.theme = f.theme.value; save(); theme(); render(true); toast('Settings saved.'); } };
actions.install = async () => { install.prompt(); await install.userChoice; install = null; render(true); };
actions.backup = async () => download(`study-buddy-${dayKey()}.json`, JSON.stringify({ ...state, notesBackup: await db.all('notes'), chatsBackup: await db.all('chats') }), 'application/json');
changes.restore = async (el) => {
  const f = el.files[0]; if (!f) return; try { const d = JSON.parse(await f.text()); if (!(await ask('Restore this backup?', 'It replaces the progress on this device.', 'Restore'))) return; replace(d);
    for (const s of ['notes', 'chats']) for (const x of Array.isArray(d[`${s}Backup`]) ? d[`${s}Backup`] : []) if (typeof x?.id === 'string' && (s === 'notes' ? typeof x.text === 'string' && typeof x.title === 'string' : Array.isArray(x.msgs))) await db.put(s, x);
    theme(); toast('Backup restored.'); go('#/today'); } catch (e) { toast(e.message.startsWith('This') ? e.message : 'This file is not a Study Buddy backup.'); } finally { el.value = ''; }
};
actions.wipe = async () => { if (await ask('Delete everything?', 'This removes your progress, notes and chats from this device.', 'Delete all my data', true)) { reset(); await db.clear('notes'); await db.clear('chats'); location.hash = '#/welcome'; location.reload(); } };
const theme = () => { document.documentElement.dataset.theme = state.theme; };

theme();
try { await load(async (f) => { const r = await fetch(`content/${f}.txt`); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.text(); }); await render(); } catch (e) { console.error(e); $('#main').innerHTML = `<h1>The lessons could not be loaded</h1><p>Check your internet connection, then reload the page.</p>${/content\//.test(e.message) ? `<pre>${esc(e.message)}</pre>` : ''}`; }
if ('serviceWorker' in navigator) {
  // When a new version has been stored, show it straight away, unless the learner is already busy
  const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) return; if (performance.now() < 20000 && /^#?\/?(?:today)?$/.test(location.hash)) location.reload(); else toast('Study Buddy has been updated. You will see it when you next open the app.'); });
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
