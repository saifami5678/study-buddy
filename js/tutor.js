import { MODES, GROUPS, OPTIONS, SWITCHES, defaults, inCrisis, CRISIS_REPLY } from './modes.js';
import { wake } from './brain/brain.js';
import { converse, ideas } from './brain/talk.js';
import { reveal, finish } from './reveal.js';
import { BY_ID, TOPICS, SUBJECTS, fits } from './content.js';
import { state, save, level, dayKey, recordAnswer } from './store.js';
import { block, inline, esc } from './md.js';
import * as db from './db.js';
import { saveNote, photoSheet } from './notes.js';
import { start, current, topicSet, dueQs, mine } from './session.js';
import { actions, routes, changes, go, render, btn, icon, $, sheet, toast, ask, plural, download, choice, pick, onLeave } from './ui.js';

export const opts = () => { const o = { ...defaults(), ...(state.opts || {}) }; for (const [k, d] of Object.entries(OPTIONS)) if (!(o[k] in d.values)) o[k] = d.start; return (state.opts = o); };
const blank = (mode = 'ask') => ({ id: db.uid(), title: '', at: Date.now(), mode, msgs: [], ctx: {} });
let C = null, attach = null, queued = null, busy = false, brain = null;
const can = { speak: 'speechSynthesis' in window, hear: window.SpeechRecognition || window.webkitSpeechRecognition };
const title = (id) => esc(BY_ID[id].title);
async function me(extra = {}) {
  const o = opts(), tracks = o.level === 'auto' ? state.tracks : [o.level], weak = Object.keys(state.topics).filter((id) => BY_ID[id] && level(id).k === 1).sort((a, b) => state.topics[a].m - state.topics[b].m);
  return { mode: C?.mode || 'ask', tracks, subjects: state.subjects, name: state.name, setName: (n) => { state.name = n; save(); }, length: o.length, style: o.style, words: o.words, weak, due: dueQs().length, noweb: state.noweb, today: state.days[dayKey()]?.n || 0, taught: state.taught, facts: state.facts, notes: o.notes ? await db.all('notes') : [], record: (q, ok) => recordAnswer(q, ok), ...extra };
}

const SITE = { 'simple.wikipedia.org': 'Simple English Wikipedia', 'en.wikipedia.org': 'Wikipedia' }, CC = '<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>';
const webLink = (w) => (SITE[w.site] ? `<a href="https://${w.site}/wiki/${encodeURIComponent(w.title.replace(/ /g, '_'))}" target="_blank" rel="noopener">${esc(w.title)}</a>, ${SITE[w.site]}` : '');
const usedLine = (m) => [m.web?.length ? `From ${m.web.map(webLink).filter(Boolean).join('; ')}, edited (${CC})` : '', m.used?.length ? `From the lesson${m.used.length > 1 ? 's' : ''} ${m.used.filter((id) => BY_ID[id]).map((id) => `<a href="#/topic/${id}">${title(id)}</a>`).join(', ')}` : '', m.notes?.length ? `From your notes: ${m.notes.map(esc).join(', ')}` : ''].filter(Boolean).join('. ');
function madeCard(m, i) {
  const d = m.made; if (!d) return '';
  if (d.kind === 'topic') return `<div class="made"><h3>${esc(d.title)}</h3><p>Ten questions from the lesson, with new numbers where possible.</p>${btn('Start the quiz', 'made-quiz', { v: i, k: 'main' })}</div>`;
  if (d.kind === 'quiz') return `<div class="made"><h3>${esc(d.title)}</h3><p>${plural(d.items.length, 'question')} made from the text. Check any that look odd.</p>${btn('Start the quiz', 'made-quiz', { v: i, k: 'main' })}</div>`;
  if (d.kind === 'cards') return `<div class="made"><h3>${esc(d.title)}</h3><dl>${d.items.map((c) => `<dt>${inline(c.front)}</dt><dd>${inline(c.back)}</dd>`).join('')}</dl>${d.saved ? '<p>Saved to My own cards. <a href="#/practice">Practise them</a></p>' : btn(`Save ${plural(d.items.length, 'card')}`, 'made-cards', { v: i, k: 'main' })}</div>`;
  return `<div class="made map"><h3>${inline(d.title)}</h3><ul>${d.items.map((b) => `<li><b>${inline(b.title)}</b><ul>${b.points.map((p) => `<li>${inline(p)}</li>`).join('')}</ul></li>`).join('')}</ul>${btn('Save to my notes', 'made-map', { v: i })}</div>`;
}
const howBox = (m) => (!opts().how || !m.how ? '' : `<details class="think"><summary>How I decided</summary><p>${m.how.taught ? 'You corrected a question like this before, so I followed you. ' : ''}The network read this as <b>${esc(m.how.intent.id)}</b> (${Math.round(m.how.intent.p * 100)}% sure).</p><ul class="bars">${m.how.topics.map((t) => `<li><span>${t.id === 'none' ? 'Not a lesson topic' : title(t.id)}</span><i><b style="width:${Math.round(t.p * 100)}%"></b></i><small>${Math.round(t.p * 100)}%</small></li>`).join('')}</ul></details>`);
function bubble(m, i) {
  if (m.role === 'user') return `<article class="msg you">${m.note ? `<small>With your note: ${esc(m.note)}</small>` : ''}<div>${(m.show || m.text).split('\n').map(inline).join('<br>')}</div></article>`;
  const last = i === C.msgs.length - 1, u = usedLine(m), alts = (m.alts || []).filter((id) => BY_ID[id]);
  const next = last && !m.fixed && !m.asking && !m.unknown && !m.made ? [m.worked && ['why', 'Why?'], m.used?.length && ['simple', 'Make it simpler'], m.used?.length && ['more', 'Tell me more'], m.used?.length && ['example', m.worked ? 'Another example' : 'Show an example'], m.used?.length && ['quiz', 'Test me on this']].filter(Boolean) : m.asking && last ? [['hint', 'Hint'], ['skip', 'Skip'], ['stop', 'Stop']] : [];
  return `<article class="msg ai">${m.worked ? `<div class="worked"><strong>Worked out exactly</strong><ol>${m.worked.map((s) => `<li>${inline(s)}</li>`).join('')}</ol></div>` : ''}<div class="body">${m.text ? block(m.text) : ''}</div>${madeCard(m, i)}
  ${m.links ? `<div class="row">${m.links.map((l) => `<a class="b" href="#/${l}">${{ plan: 'Make a study plan', practice: 'Go to practice' }[l]}</a>`).join('')}</div>` : ''}${u ? `<p class="soft">${u}.</p>` : ''}${howBox(m)}
  ${last && alts.length ? `<p class="soft">${m.unknown ? '' : 'Not what you meant? '}Choose the topic and I will remember it:</p><div class="chips">${alts.map((id) => btn(title(id), 'fix-topic', { v: id })).join('')}${btn('Another topic', 'fix-pick')}</div>` : ''}
  ${last && m.unknown ? `<div class="row">${alts.length ? '' : btn('Choose a topic', 'fix-pick')}${btn('Teach me the answer', 'teach-fact')}</div>` : ''}
  ${!m.fixed && !m.unknown && m.text ? `<div class="tools">${btn('Copy', 'm-copy', { v: i })}${can.speak ? btn('Read aloud', 'm-say', { v: i }) : ''}${btn('Save', 'm-note', { v: i, t: 'Save to my notes' })}${m.asking ? '' : m.rated ? `<span class="soft">${m.rated > 0 ? 'Marked helpful' : 'Marked not helpful'}</span>` : `${btn('Helpful', 'm-good', { v: i })}${btn('Not helpful', 'm-bad', { v: i })}`}</div>` : ''}${next.length ? `<div class="chips">${next.map(([k, l]) => btn(l, 'm-follow', { v: k })).join('')}</div>` : ''}</article>`;
}
const hello = () => { const h = new Date().getHours(), part = h < 5 ? 'Hello' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; return `${part}${state.name ? `, ${esc(state.name)}` : ''}`; };
let tips = null; const greet = () => `<div class="hello"><h2>${hello()}</h2><p class="lead">What are we working on?</p><div class="tips" id="tips">${tips ? tipList() : ''}</div><details class="fold more"><summary>Other ways I can help</summary>${modeGrid()}</details></div>`;
const tipList = () => tips.map((t) => `<button type="button" data-do="tip" data-v="${esc(t)}"><span>${inline(t)}</span></button>`).join('');
const modeGrid = () => GROUPS.map((g) => `<fieldset class="modes"><legend>${g}</legend>${Object.entries(MODES).filter(([, m]) => m.group === g).map(([k, m]) => `<button type="button" class="mode ${C.mode === k ? 'on' : ''}" data-do="mode" data-v="${k}" aria-pressed="${C.mode === k}"><b>${m.name}</b><small>${m.hint}</small></button>`).join('')}</fieldset>`).join('');

routes.tutor = { title: 'Tutor', async view() {
  if (!C) { const [last] = await db.all('chats'); C = last && !queued ? { ...last, ctx: last.ctx || {} } : blank(); brain?.reset(C.ctx); } const m = MODES[C.mode] || MODES[(C.mode = 'ask')];
  return `<div class="tutor"><header class="bar"><h1 tabindex="-1">Tutor</h1><div class="row">${btn('About the AI', 'ai-page', { i: 'chip' })}${btn('Options', 'options', { i: 'tune' })}${btn('Chats', 'chats', { i: 'chats' })}${btn('New', 'chat-new', { i: 'plus' })}</div></header>
  <div class="log" id="log">${C.msgs.length ? C.msgs.map(bubble).join('') : greet()}${busy ? '<p class="wait">Thinking<span>…</span></p>' : ''}</div>
  <form class="ask" data-submit="send"><div class="row between"><button type="button" class="b now-mode" data-do="modes"><span>${m.name}</span></button><span id="attached">${attached()}</span></div>
  <div class="box"><textarea id="msg" rows="1" aria-label="Your message" placeholder="${esc(C.mode === 'ask' ? 'Ask a study question' : m.hint)}">${esc(C.draft || '')}</textarea><div class="row">${btn('', 'photo', { i: 'photo', t: 'Read a photo', k: 'icon' })}${btn('', 'attach', { i: 'notes', t: 'Use one of my notes', k: 'icon' })}${can.hear ? btn('', 'mic', { i: 'mic', t: 'Speak your question', k: 'icon' }) : ''}<button class="b icon main" aria-label="Send" title="Send">${icon('send')}</button></div></div><small class="soft">This AI knows the lessons, not everything. Check important answers with your teacher or textbook.</small></form><p class="sr" id="say" role="status"></p></div>`;
}, after() {
  const t = $('#msg'); if (!t) return; const grow = () => { t.style.height = 'auto'; t.style.height = `${Math.min(t.scrollHeight, 220)}px`; }; grow();
  t.oninput = () => { C.draft = t.value; grow(); }; t.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !/teach|essay/.test(C.mode) && matchMedia('(pointer:fine)').matches) { e.preventDefault(); actions.send(); } };
  $('#log').onclick = finish; end(); onLeave(() => { finish(); if (can.speak) speechSynthesis.cancel(); }); wake().then(async (b) => { if (!brain) { brain = b; b.reset(C.ctx); } if (!C.msgs.length && $('#tips')) { tips ||= ideas(b, await me()); $('#tips').innerHTML = tipList(); } }).catch(() => {});
  if (queued) { const q = queued; queued = null; send(q.text, q); }
} };
const attached = () => (attach ? `<span class="tag">${esc(attach.title)} ${btn('', 'detach', { i: 'close', t: 'Remove this note', k: 'icon small' })}</span>` : '');
// Shows the start of a long reply, or the end of a short one
const end = () => { const l = $('#log'); if (!l || !C.msgs.length) return; const last = l.querySelector('.msg.ai:last-of-type'); l.scrollTop = last && last.offsetHeight > l.clientHeight - 80 ? last.offsetTop - l.offsetTop - 70 : l.scrollHeight; };
const keep = async () => { C.at = Date.now(); const { draft, ...c } = C; await db.put('chats', c); };

export function open(mode, text = '', extra = {}) { C = blank(mode); brain?.reset(C.ctx); attach = extra.note || null; queued = text || (extra.note && /summary|quiz|cards|map/.test(mode)) ? { text, ...extra } : null; if (location.hash === '#/tutor') render(); else go('#/tutor'); }
actions['ask-ai'] = () => { const S = current(), q = S.items[S.i], a = S.log[S.i]; open('ask', q.text, { show: `Explain this question: ${q.text}`, q: { text: q.text, topic: q.topic, num: q.num, unit: q.unit, right: q.right, why: q.why }, given: a.ok ? '' : a.val === null ? '' : q.opts ? q.opts[a.val].text : a.val }); };
actions['note-use'] = async (el) => { const n = await db.get('notes', location.hash.split('/')[2]); if (!n?.text.trim()) { toast('Write something in the note first.'); return; } open(el.dataset.v === 'explain' ? 'ask' : el.dataset.v, '', { note: n }); };
actions['topic-ask'] = (el) => open('ask', `Explain ${BY_ID[el.dataset.v].title.toLowerCase()}`, { topic: el.dataset.v });

async function send(text, x = {}) {
  if (busy) return; finish(); text = text.trim(); const note = attach, m = MODES[C.mode]; if (!text && note && /summary|quiz|cards|map|essay|teach/.test(C.mode)) text = `${m.name}: ${note.title}`; if (!text) { toast(note ? 'Type a question about your note.' : 'Type a message first.'); return; }
  C.draft = ''; C.title ||= (x.show || text).replace(/\$|\*\*/g, '').replace(/\s+/g, ' ').slice(0, 60); C.msgs.push({ role: 'user', text, show: x.show, note: note?.title }); const mineChat = C;
  if (inCrisis(text)) { C.msgs.push({ role: 'ai', text: CRISIS_REPLY, fixed: true }); await keep(); render(); return; }
  busy = true; let r;
  try {
    if (!brain) { await render(true); end(); brain = await wake(); brain.reset(C.ctx); } const who = await me({ mode: C.mode, ...(x.topic ? { taught: [{ text, topic: x.topic }] } : {}), ...(note ? { source: note } : {}) });
    r = x.q ? brain.explain(x.q, x.given, who) : converse(brain, text, who); C.ctx = brain.ctx;
  } catch (e) { console.warn(e); r = /model|content|fetch/i.test(e.message) ? { text: 'The AI could not load. Check your internet connection and try again. It works offline after the first time.', fixed: true } : { text: 'Something went wrong with that one. Try asking in another way.', fixed: true }; }
  busy = false; if (C !== mineChat) return; const { topic, exact, soft, taught, guess, score, quote, title: _t, plain, ...msg } = r; msg.used = (msg.used || []).filter((id) => BY_ID[id]); if (msg.unknown) msg.used = []; C.msgs.push({ role: 'ai', ...msg }); if (r.unknown || r.guess) miss(text, r.unknown ? 'no answer' : 'unsure', r.topic); await keep(); await render(true); end(); if (opts().type) { const l = $('#log'), a = [...l.querySelectorAll('.msg.ai')].at(-1), room = l.clientHeight - 80; reveal(a, () => { if (a.offsetHeight < room) l.scrollTop = l.scrollHeight; }); if (a.offsetHeight >= room) l.scrollTop = a.offsetTop - l.offsetTop - 70; } $('#say').textContent = 'The tutor has replied.'; if (matchMedia('(pointer:fine)').matches) $('#msg')?.focus({ preventScroll: true }); if (opts().speak) speak(`${(r.worked || []).join('\n')}\n${r.text}`);
}
actions.tip = (el) => { tips = null; send(el.dataset.v); };
// Questions it could not answer are kept on this device, so they can become training later
const miss = (q, why, topic) => { state.missed = [{ q: q.slice(0, 300), why, topic: topic || '', at: dayKey() }, ...(state.missed || []).filter((m) => m.q !== q.slice(0, 300))].slice(0, 200); save(); };
const lastQ = () => C.msgs.filter((m) => m.role === 'user').at(-1)?.text || '';
actions['m-good'] = (el) => { C.msgs[el.dataset.v].rated = 1; keep(); render(true); toast('Thanks.'); };
actions['m-bad'] = (el) => { const i = +el.dataset.v; C.msgs[i].rated = -1; let j = i; while (j > 0 && C.msgs[j].role !== 'user') j--; miss(C.msgs[j].text, 'not helpful', C.msgs[i].used?.[0]); keep(); render(true); const last = i === C.msgs.length - 1; sheet('What was wrong?', `<p>I have added this question to the list of things to improve.</p><div class="stack">${last ? btn('You answered about the wrong topic', 'fix-pick') : ''}${btn('The answer is wrong or missing something', 'teach-fact', { v: j })}${last ? btn('It was too hard to follow', 'too-hard') : ''}</div>`); };
actions['too-hard'] = () => { $('#sheet').close(); C.mode = 'ask'; send('Make it simpler'); };
actions.send = () => send($('#msg').value);
const FOLLOW = { why: 'Why?', simple: 'Make it simpler', more: 'Tell me more', example: 'Another example', quiz: 'Test me on this', hint: 'Hint', skip: 'Skip', stop: 'Stop' };
actions['m-follow'] = (el) => { const k = el.dataset.v, last = C.msgs.at(-1); if (k === 'quiz') { start(BY_ID[last.used[0]].title, topicSet(last.used[0]), { back: '#/tutor' }); return; } if (!['hint', 'skip', 'stop'].includes(k)) C.mode = 'ask'; if (k !== 'hint' && k !== 'skip' && k !== 'stop' && brain) { brain.ctx.topic = last.used?.[0] || brain.ctx.topic; brain.ctx.pending = null; } send(FOLLOW[k]); };
// Corrections: the learner says which topic was meant, and the AI remembers it
async function correct(topic) { $('#sheet')?.close(); let i = C.msgs.length - 1; while (i >= 0 && C.msgs[i].role !== 'user') i--; if (i < 0) return; const u = C.msgs[i]; state.taught = [{ text: u.text.slice(0, 300), topic }, ...(state.taught || []).filter((t) => t.text !== u.text)].slice(0, 300); save(); C.msgs.splice(i); if (brain) { brain.ctx.topic = undefined; brain.ctx.last = null; brain.ctx.log = []; brain.ctx.offer = null; brain.ctx.pending = null; } state.missed = (state.missed || []).filter((m) => m.q !== u.text.slice(0, 300)); save(); toast('Thanks. I will remember that.'); send(u.text, { show: u.show }); }
actions['fix-topic'] = (el) => correct(el.dataset.v);
actions['fix-pick'] = () => sheet('Which topic did you mean?', Object.entries(SUBJECTS).map(([k, s]) => { const ts = TOPICS.filter((t) => t.subject === k && fits(t.tracks, state.tracks)); return ts.length ? `<details class="fold"><summary>${s.name}</summary><ul class="list">${ts.map((t) => `<li><button type="button" data-do="fix-topic" data-v="${t.id}"><span>${title(t.id)}</span></button></li>`).join('')}</ul></details>` : ''; }).join(''));
const factForm = (q = '', a = '', i = '') => `<p>I will use your answer when you ask this again. Check it first, because I believe what you teach me.</p><form data-submit="fact-save" data-i="${i}"><label class="field"><b>Question</b><input name="q" required maxlength="300" value="${esc(q)}"></label><label class="field"><b>Answer</b><textarea name="a" rows="4" required maxlength="2000">${esc(a)}</textarea></label><div class="row end"><button class="b main">Save</button></div></form>`;
actions['teach-fact'] = (el) => sheet('Teach me', factForm(el?.dataset.v ? C.msgs[el.dataset.v].text : lastQ()));
actions['fact-new'] = () => sheet('Teach me', factForm()); actions['fact-edit'] = (el) => { const f = state.facts[el.dataset.v]; sheet('Teach me', factForm(f.q, f.a, el.dataset.v)); };
actions['fact-save'] = (f) => { const x = { q: f.q.value.trim(), a: f.a.value.trim() }; if (!x.q || !x.a) return; state.facts ||= []; if (f.dataset.i !== '') state.facts[f.dataset.i] = x; else state.facts.unshift(x); state.missed = (state.missed || []).filter((m) => m.q !== x.q); save(); $('#sheet').close(); toast('Learned. Ask me and see.'); if (location.hash === '#/ai') render(true); };
actions['fact-del'] = (el) => { state.facts.splice(el.dataset.v, 1); save(); render(true); }; actions['taught-del'] = (el) => { state.taught.splice(el.dataset.v, 1); save(); render(true); };

const bare = (s) => s.replace(/\$+/g, '').replace(/\\(?:frac|dfrac)\{([^}]*)\}\{([^}]*)\}/g, '$1 over $2').replace(/\\times/g, ' times ').replace(/\\[a-zA-Z]+/g, ' ').replace(/[*_#`{}\\]/g, '');
function speak(s) { if (!can.speak) return; speechSynthesis.cancel(); for (const part of bare(s).split(/\n+/).filter((p) => p.trim())) { const u = new SpeechSynthesisUtterance(part); u.lang = /[\u3040-\u30ff]/.test(part) ? 'ja-JP' : /[\u4e00-\u9fff]/.test(part) ? 'zh-CN' : 'en-GB'; speechSynthesis.speak(u); } }
const whole = (m) => [...(m.worked || []).map((s, i) => `${i + 1}. ${s}`), m.text].filter(Boolean).join('\n');
actions['m-copy'] = async (el) => { try { await navigator.clipboard.writeText(whole(C.msgs[el.dataset.v])); toast('Copied.'); } catch { toast('Copying is blocked in this browser.'); } };
actions['m-say'] = (el) => { if (speechSynthesis.speaking) { speechSynthesis.cancel(); return; } speak(whole(C.msgs[el.dataset.v])); };
actions['m-note'] = async (el) => { await saveNote(C.title || 'From the tutor', whole(C.msgs[el.dataset.v]).replace(/\*\*/g, '')); toast('Saved to My notes.'); };
actions['made-quiz'] = (el) => { const d = C.msgs[el.dataset.v].made; if (d.kind === 'topic') start(d.title, topicSet(d.topic), { back: '#/tutor' }); else start(d.title, d.items.map((q) => ({ ...q, id: db.uid(), topic: '', ai: true })), { ai: true, back: '#/tutor' }); };
actions['made-cards'] = async (el) => { const d = C.msgs[el.dataset.v].made; (state.myCards ||= []).push(...d.items.map((c) => ({ id: `my:${db.uid()}`, deck: d.title, front: c.front, back: c.back }))); save(); d.saved = true; await keep(); render(true); toast('Cards saved.'); };
actions['made-map'] = async (el) => { const d = C.msgs[el.dataset.v].made; await saveNote(`Mind map: ${d.title}`, d.items.map((b) => `${b.title}\n${b.points.map((p) => `- ${p}`).join('\n')}`).join('\n\n').replace(/\*\*/g, '')); toast('Saved to My notes.'); };
actions.modes = () => sheet('Choose what the tutor does', modeGrid());
actions.mode = (el) => { C.mode = el.dataset.v; if (brain) brain.ctx.pending = null; $('#sheet')?.close(); render(true).then(() => { if (C.mode === 'coach' && !C.msgs.length) send('What should I study next?'); else $('#msg')?.focus(); }); };
actions['chat-new'] = () => { C = blank(); tips = null; attach = null; brain?.reset(C.ctx); render(); };
actions.photo = () => photoSheet((t) => { C.draft = [C.draft, t].filter(Boolean).join('\n'); render(true); });
actions.attach = async () => { const ns = await db.all('notes'); sheet('Use one of my notes', ns.length ? `<ul class="list">${ns.map((n) => `<li><button type="button" data-do="attach-this" data-v="${esc(n.id)}"><span>${esc(n.title)}</span></button></li>`).join('')}</ul>` : '<p>You have no notes yet.</p><a class="b main" href="#/notes">Add notes</a>'); };
actions['attach-this'] = async (el) => { attach = await db.get('notes', el.dataset.v); $('#sheet').close(); $('#attached').innerHTML = attached(); $('#msg').focus(); };
actions.detach = () => { attach = null; $('#attached').innerHTML = ''; };
let ear = null;
actions.mic = async () => {
  if (ear) { ear.stop(); return; }
  if (!state.micOk) { if (!(await ask('Speak your question', 'Your browser turns speech into text. Some browsers, such as Chrome, send the sound to their own servers to do this. The rest of Study Buddy stays on your device.', 'Use the microphone'))) return; state.micOk = true; save(); }
  ear = new can.hear(); ear.lang = { zh: 'zh-CN', ja: 'ja-JP' }[opts().words] || 'en-GB'; ear.interimResults = true; const before = C.draft ? C.draft + ' ' : '';
  ear.onresult = (e) => { const t = $('#msg'); if (!t) return; C.draft = t.value = before + [...e.results].map((r) => r[0].transcript).join(''); t.oninput(); };
  ear.onerror = (e) => toast(e.error === 'not-allowed' ? 'The microphone is blocked. Allow it in your browser settings.' : 'I could not hear that. Try again.');
  ear.onend = () => { ear = null; $('[data-do="mic"]')?.classList.remove('hot'); }; ear.start(); $('[data-do="mic"]')?.classList.add('hot');
};
actions.chats = async () => { const cs = await db.all('chats'); sheet('Your chats', cs.length ? `<ul class="list chats">${cs.map((c) => `<li><button type="button" data-do="chat-open" data-v="${esc(c.id)}"><span>${esc(c.title || 'New chat')}</span><small>${new Date(c.at).toLocaleDateString()}</small></button>${btn('', 'chat-del', { v: c.id, i: 'bin', t: `Delete ${c.title}`, k: 'icon' })}</li>`).join('')}</ul><div class="row">${C.msgs.length ? btn('Download this chat', 'chat-save') : ''}</div>` : '<p>Your chats will appear here.</p>'); };
actions['chat-open'] = async (el) => { C = await db.get('chats', el.dataset.v); C.ctx ||= {}; brain?.reset(C.ctx); $('#sheet').close(); render(); };
actions['chat-del'] = async (el) => { await db.del('chats', el.dataset.v); if (C.id === el.dataset.v) { C = blank(); brain?.reset(C.ctx); render(); } actions.chats(); };
actions['chat-save'] = () => download('Study Buddy chat.txt', C.msgs.map((m) => `${m.role === 'user' ? 'You' : 'Tutor'}:\n${whole(m)}`).join('\n\n'));
actions.options = () => { const o = opts(); sheet('Tutor options', `<form class="options" data-change="opt">${Object.entries(OPTIONS).map(([k, d]) => Object.keys(d.values).length > 5 ? `<label class="field"><b>${d.name}</b>${pick(k, d.values, o[k])}</label>` : `<fieldset><legend>${d.name}</legend>${choice(k, d.values, o[k])}</fieldset>`).join('')}
  ${Object.entries(SWITCHES).map(([k, d]) => `<label class="switch"><input type="checkbox" name="${k}" ${o[k] ? 'checked' : ''}><span><b>${d.name}</b><small>${d.note}</small></span></label>`).join('')}</form><div class="row between">${btn('Reset options', 'opt-reset')}${btn('Done', 'opt-done', { k: 'main' })}</div>`); };
changes.opt = (el) => { const o = opts(); o[el.name] = el.type === 'checkbox' ? el.checked : el.value; save(); };
actions['opt-reset'] = () => { state.opts = defaults(); save(); actions.options(); }; actions['opt-done'] = () => { $('#sheet').close(); render(true); };

actions['ai-page'] = () => go('#/ai');
routes.ai = { title: 'About the AI', nav: 'tutor', async view() {
  let b = null; try { b = await wake(); } catch { /* shown below */ } const M = b?.meta, F = state.facts || [], T = (state.taught || []).filter((t) => BY_ID[t.topic]), X = state.missed || [], N = state.noweb || [], G = b?.web || [], n = F.length + T.length + X.length + N.length;
  return `<a class="up" href="#/tutor">${icon('back')}Tutor</a><h1 tabindex="-1">About the AI</h1><p class="lead">Study Buddy's AI was built from scratch for this app. It is not ChatGPT or any other company's model, and there is nothing to download or pay for.</p>${b ? '' : '<div class="notice bad"><strong>The AI could not load.</strong> Check your internet connection, then reload the page.</div>'}
  <h2>Make it better</h2><p>Teach it here and it learns at once on this device. To teach it for everyone, send what it learned back to its training.</p><div class="row">${btn('Teach it a new answer', 'fact-new', { k: 'main', i: 'plus' })}${n ? btn('Save training file', 'train-save') : ''}</div>
  ${n ? `<details class="fold"><summary>How to train it for everyone</summary><ol><li>Check the lists below and delete anything private, because the training files on GitHub are public.</li><li>Press <strong>Save training file</strong>.</li><li>Open the <a href="https://github.com/saifami5678/study-buddy/upload/main/ai/inbox" target="_blank" rel="noopener">training inbox on GitHub</a>, add the file and choose <strong>Commit changes</strong>. Only the owner of the app can do this.</li><li>The guide in <a href="https://github.com/saifami5678/study-buddy/blob/main/ai/README.md" target="_blank" rel="noopener">ai/README.md</a> explains what happens next.</li></ol></details>` : ''}
  <h2>Questions it needs help with</h2>${X.length ? `<p>It could not answer these, was unsure, or you marked the answer as not helpful.</p><ul class="list missed">${X.map((m, i) => `<li><div><span>${esc(m.q.slice(0, 120))}</span><small>${{ unsure: 'Unsure', 'no answer': 'No answer', 'not helpful': 'Not helpful' }[m.why] || ''}</small></div>${btn('Teach', 'miss-teach', { v: i })}${btn('', 'miss-del', { v: i, i: 'bin', t: 'Remove this question', k: 'icon' })}</li>`).join('')}</ul>` : '<p class="soft">None yet. Questions it cannot answer will be listed here.</p>'}
  ${F.length ? `<h2>Answers you taught it</h2><ul class="list">${F.map((f, i) => `<li><button type="button" data-do="fact-edit" data-v="${i}"><span>${esc(f.q)}</span><small>Edit</small></button>${btn('', 'fact-del', { v: i, i: 'bin', t: `Forget ${f.q}`, k: 'icon' })}</li>`).join('')}</ul>` : ''}${T.length ? `<h2>Corrections you gave</h2><ul class="list plain">${state.taught.map((t, i) => (BY_ID[t.topic] ? `<li><div><span>${esc(t.text.slice(0, 80))}</span><small>${title(t.topic)}</small></div>${btn('', 'taught-del', { v: i, i: 'bin', t: 'Forget this', k: 'icon' })}</li>` : '')).join('')}</ul>` : ''}
  <h2>What it learned from Wikipedia</h2><p>Each week it looks for new facts about the lesson topics. Every fact is checked before the AI is trained on it. Your lessons always come first.</p>${G.length ? `<details class="fold"><summary>${plural(G.length, 'fact')}</summary><ul class="list missed web">${G.map((w) => `<li><div><span><b>${esc(w.names[0])}</b> ${esc(w.text)}</span><small>${webLink(w)}</small></div>${N.includes(w.title) ? btn('Use again', 'web-on', { v: w.title }) : btn('Remove', 'web-off', { v: w.title })}</li>`).join('')}</ul><p class="soft">These texts are shortened and edited from the pages linked above, under ${CC}.</p></details>` : '<p class="soft">Nothing yet.</p>'}
  <h2>How it works</h2><ul class="keys"><li>A <strong>neural network</strong>${M ? ` with ${(M.parameters / 1e6).toFixed(1)} million numbers` : ''} reads your question and works out the topic and what you want. It started from random numbers and learned from ${(M?.questions || 0).toLocaleString('en')} practice questions made for this app.</li><li>It then <strong>finds the answer in the lessons</strong>, the glossary, your notes or its checked Wikipedia facts. It does not make facts up.</li><li>Its <strong>maths and science skills</strong> work sums out exactly, with steps.</li><li>Everything runs <strong>on your device</strong>, and it works offline.</li></ul>
  <h2>What it cannot do</h2><p>It knows ${TOPICS.length} topics and ${b ? b.general.length + b.web.length : 'some'} other facts, not the whole world. It cannot write essays for you or translate sentences like the big AI assistants. Unusual wording can confuse it. When it is unsure, it says so and lets you choose the topic.</p>`;
} };
actions['miss-del'] = (el) => { state.missed.splice(el.dataset.v, 1); save(); render(true); };
actions['miss-teach'] = (el) => sheet('Teach me', factForm(state.missed[el.dataset.v].q));
actions['web-off'] = (el) => { state.noweb = [...(state.noweb || []), el.dataset.v]; save(); render(true); toast('Removed on this device.'); }; actions['web-on'] = (el) => { state.noweb = (state.noweb || []).filter((t) => t !== el.dataset.v); save(); render(true); };
actions['train-save'] = () => download(`study-buddy-training-${dayKey()}.json`, JSON.stringify({ kind: 'study-buddy-training', v: 1, corrections: (state.taught || []).map((t) => ({ q: t.text, topic: t.topic })), answers: (state.facts || []).map((f) => ({ q: f.q, a: f.a })), missed: (state.missed || []).map((m) => ({ q: m.q, why: m.why })), remove: state.noweb || [] }, null, 1));
