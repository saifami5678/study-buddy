import { MODES, GROUPS, OPTIONS, SWITCHES, defaults, build, buildMake, fromNotes, inCrisis, CRISIS_REPLY, lessonText } from './prompts.js';
import { MODELS, byId, ai, onChange, device, load, unload, chat, stop, isBusy, downloaded, remove, readJson } from './ai.js';
import { search, BY_ID, TOPICS } from './content.js';
import { state, save } from './store.js';
import { work } from './solver.js';
import { block, inline, esc } from './md.js';
import * as db from './db.js';
import { saveNote, photoSheet } from './notes.js';
import { start, current } from './session.js';
import { actions, routes, changes, go, render, btn, icon, $, $$, sheet, toast, ask, plural, download, choice, pick, onLeave } from './ui.js';

export const opts = () => (state.opts = { ...defaults(), ...(state.opts || {}) });
const blank = (mode = 'explain') => ({ id: db.uid(), title: '', at: Date.now(), mode, msgs: [] });
let C = null, attach = null, live = null, queued = null;
const can = { speak: 'speechSynthesis' in window, hear: window.SpeechRecognition || window.webkitSpeechRecognition };

const statusLine = () => ai.status === 'ready' ? `${byId(ai.model).name} is on` : ai.status === 'loading' ? `Loading ${ai.pct}%` : 'Turn on the AI';
const usedLine = (m) => [m.used?.length ? `Used the lesson ${m.used.map((id) => BY_ID[id] ? `<a href="#/topic/${id}">${esc(BY_ID[id].title)}</a>` : '').join(', ')}` : '', m.notes?.length ? `Used your notes: ${m.notes.map(esc).join(', ')}` : ''].filter(Boolean).join('. ');

function madeCard(m, i) {
  const d = m.made; if (!d) return '';
  if (d.kind === 'quiz') return `<div class="made"><h3>${esc(d.title)}</h3><p>${plural(d.items.length, 'question')}. The AI wrote these, so an answer could be wrong. Tell your teacher if one looks odd.</p>${btn('Start this quiz', 'made-quiz', { v: i, k: 'main' })}</div>`;
  if (d.kind === 'cards') return `<div class="made"><h3>${esc(d.title)}</h3><dl>${d.items.map((c) => `<dt>${inline(c.front)}</dt><dd>${inline(c.back)}</dd>`).join('')}</dl>${d.saved ? '<p>Saved to My own cards. <a href="#/practice">Practise them</a></p>' : btn(`Save ${plural(d.items.length, 'card')}`, 'made-cards', { v: i, k: 'main' })}</div>`;
  return `<div class="made map"><h3>${inline(d.title)}</h3><ul>${d.items.map((b) => `<li><b>${inline(b.title)}</b><ul>${b.points.map((p) => `<li>${inline(p)}</li>`).join('')}</ul></li>`).join('')}</ul>${btn('Save to my notes', 'made-map', { v: i })}</div>`;
}
function bubble(m, i) {
  if (m.role === 'user') return `<article class="msg you" data-i="${i}">${m.note ? `<small>With your note: ${esc(m.note)}</small>` : ''}<div>${inline(m.show || m.text).replace(/\n/g, '<br>')}</div></article>`;
  const last = i === C.msgs.length - 1 && !live, u = usedLine(m);
  return `<article class="msg ai" data-i="${i}">${m.worked ? `<div class="worked"><strong>Worked out exactly by the app</strong>${m.worked.map((s) => `<div>${inline(s)}</div>`).join('')}</div>` : ''}
  <details class="think" ${m.think ? '' : 'hidden'}><summary>How it worked this out</summary><div>${block(m.think || '')}</div></details><div class="body">${m.text ? block(m.text) : live && i === C.msgs.length - 1 ? '<p class="wait">Thinking<span>…</span></p>' : ''}</div>${madeCard(m, i)}
  ${m.cut ? '<p class="soft">The reply reached its length limit. Ask it to continue, or choose Detailed in Options.</p>' : ''}${u ? `<p class="soft">${u}.</p>` : ''}
  ${m.offline ? `<div class="row">${btn('Turn on the AI', 'ai-page', { k: 'main', i: 'chip' })}${m.used?.[0] ? btn('Practise this', 'topic-practice', { v: m.used[0] }) : ''}</div>` : ''}
  ${!m.offline && !m.fixed && !m.made && m.text && !(live && i === C.msgs.length - 1) ? `<div class="tools">${btn('Copy', 'm-copy', { v: i })}${can.speak ? btn('Read aloud', 'm-say', { v: i }) : ''}${btn('Save to notes', 'm-note', { v: i })}${last ? btn('Try again', 'm-again') : ''}</div>${last ? `<div class="chips">${[['simpler', 'Make it simpler'], ['more', 'Go deeper'], ['example', 'Another example'], ['check', 'Double-check this'], ['test', 'Test me on this']].map(([k, l]) => btn(l, 'm-follow', { v: k })).join('')}</div>` : ''}` : ''}</article>`;
}
const modeGrid = () => GROUPS.map((g) => `<fieldset class="modes"><legend>${g}</legend>${Object.entries(MODES).filter(([, m]) => m.group === g).map(([k, m]) => `<button type="button" class="mode ${C.mode === k ? 'on' : ''}" data-do="mode" data-v="${k}" aria-pressed="${C.mode === k}"><b>${m.name}</b><small>${m.hint}</small></button>`).join('')}</fieldset>`).join('');

routes.tutor = { title: 'Tutor', async view() {
  C ||= (await db.all('chats'))[0] && !queued ? { ...(await db.all('chats'))[0] } : blank(); const m = MODES[C.mode] || MODES[C.mode = 'explain'];
  return `<div class="tutor"><header class="bar"><h1 tabindex="-1">Tutor</h1><div class="row"><button type="button" class="b ai-state ${ai.status}" data-do="ai-page" id="ai-state">${icon('chip')}<span>${statusLine()}</span></button>${btn('Options', 'options', { i: 'tune' })}${btn('Chats', 'chats', { i: 'chats' })}${btn('New', 'chat-new', { i: 'plus' })}</div></header>
  <div class="log" id="log" aria-live="off">${C.msgs.length ? C.msgs.map(bubble).join('') : `<div class="hello"><p class="lead">What would you like to do?</p>${modeGrid()}</div>`}</div>
  <form class="ask" data-submit="send"><div class="row between"><button type="button" class="b now-mode" data-do="modes"><span>${m.name}</span></button><span id="attached">${attached()}</span></div>
  <div class="box"><textarea id="msg" rows="2" aria-label="Your message" placeholder="${esc(m.hint)}">${esc(C.draft || '')}</textarea><div class="row">${btn('', 'photo', { i: 'photo', t: 'Read a photo', k: 'icon' })}${btn('', 'attach', { i: 'notes', t: 'Use one of my notes', k: 'icon' })}${can.hear ? btn('', 'mic', { i: 'mic', t: 'Speak your question', k: 'icon' }) : ''}${live ? btn('', 'halt', { i: 'stop', t: 'Stop the reply', k: 'icon main' }) : `<button class="b icon main" aria-label="Send" title="Send">${icon('send')}</button>`}</div></div><small class="soft">The AI can make mistakes. Check important answers with your teacher or textbook.</small></form><p class="sr" id="say" role="status"></p></div>`;
}, after() {
  const t = $('#msg'); if (!t) return; const grow = () => { t.style.height = 'auto'; t.style.height = `${Math.min(t.scrollHeight, 220)}px`; }; grow();
  t.oninput = () => { C.draft = t.value; grow(); }; t.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer:fine)').matches) { e.preventDefault(); actions.send(); } };
  end(); const off = onChange(() => { const b = $('#ai-state'); if (b) { b.className = `b ai-state ${ai.status}`; $('span', b).textContent = statusLine(); } }); onLeave(off); onLeave(() => can.speak && speechSynthesis.cancel());
  if (queued) { const q = queued; queued = null; send(q.text, q); } else if (ai.status === 'off' && state.model && !routes.tutor.tried) { routes.tutor.tried = true; downloaded(state.model).then((y) => y && ai.status === 'off' && load(state.model, opts().long)); }
} };
const attached = () => (attach ? `<span class="tag">${esc(attach.title)} ${btn('', 'detach', { i: 'close', t: 'Remove this note', k: 'icon small' })}</span>` : '');
const end = () => { const l = $('#log'); if (l && C.msgs.length) l.scrollTop = l.scrollHeight; };
const keepChat = async () => { C.at = Date.now(); const { draft, ...c } = C; await db.put('chats', c); };

// Opens the tutor with something to do straight away. Used all over the app.
export function open(mode, text = '', extra = {}) { if (live) { toast('Wait for the current reply to finish.'); return; } C = blank(mode); attach = extra.note || null; queued = text || extra.note && MODES[mode].make || (extra.note && mode === 'summary') ? { text: text || '', ...extra } : null; if (location.hash === '#/tutor') render(); else go('#/tutor'); }
actions['ask-ai'] = () => {
  const S = current(), q = S.items[S.i], a = S.log[S.i];
  const right = q.opts ? q.right : `${q.num} ${q.unit || ''}`.trim(), got = a.val === null ? 'I did not know.' : `My answer: ${q.opts ? q.opts[a.val].text : a.val}`;
  open('explain', `Explain how to answer this question.\n\n${q.text}\n\nCorrect answer: ${right}\nReason: ${q.why}\n${got}`, { show: `Explain this question: ${q.text}`, ask: BY_ID[q.topic] ? `${BY_ID[q.topic].title} ${q.text}` : q.text, topic: q.topic, noWork: true });
};
actions['note-use'] = async (el) => { const id = location.hash.split('/')[2]; const n = await db.get('notes', id); if (!n?.text.trim()) { toast('Write something in the note first.'); return; } open(el.dataset.v, '', { note: n }); };
actions['topic-ask'] = (el) => { const t = BY_ID[el.dataset.v]; open(el.dataset.m || 'explain', el.dataset.m === 'explain' || !el.dataset.m ? `Teach me ${t.title.toLowerCase()}. Start with the most important idea.` : t.title, { topic: t.id }); };

function lessonReply(text, topic) {
  const hits = topic && BY_ID[topic] ? [{ topic: BY_ID[topic] }] : search(text, state.tracks, 2);
  if (!hits.length) return { text: 'I could not find a lesson that matches. Try the name of a topic, such as **photosynthesis** or **quadratics**.\n\nTurn on the AI to ask about anything.', used: [] };
  const t = hits[0].topic;
  return { text: `This comes from the lesson **${t.title}**.\n\n${t.notes.map((n) => `- ${n.text}`).join('\n')}\n\n**Example:** ${t.example.q.join(' ')}\n${t.example.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`, used: hits.filter((h) => !h.score || h.score > hits[0].score * 0.6).map((h) => h.topic.id) };
}
function cleanMade(kind, d) {
  const s = (x) => String(x ?? '').trim(); const title = s(d.title).slice(0, 100) || 'Untitled';
  if (kind === 'quiz') { const items = (d.questions || []).map((q) => ({ id: db.uid(), topic: '', ai: true, text: s(q.question), right: s(q.correct), wrong: [...new Set((q.wrong || []).map(s))].filter((w) => w && w !== s(q.correct)).slice(0, 3), why: s(q.why) })).filter((q) => q.text && q.right && q.wrong.length >= 2); return items.length && { kind, title, items }; }
  if (kind === 'cards') { const items = (d.cards || []).map((c) => ({ front: s(c.front), back: s(c.back) })).filter((c) => c.front && c.back); return items.length && { kind, title, items }; }
  const items = (d.branches || []).map((b) => ({ title: s(b.title), points: (b.points || []).map(s).filter(Boolean) })).filter((b) => b.title); return items.length && { kind, title, items };
}
async function send(text, x = {}) {
  if (live || isBusy()) { toast('Wait for the current reply, or press stop.'); return; }
  const o = opts(), m = MODES[C.mode], note = attach; text = text.trim();
  if (!text && note) text = m.make || C.mode === 'summary' ? `${m.name}: ${note.title}` : '';
  if (!text) { toast('Type a message first.'); return; }
  C.draft = ''; attach = null;
  const history = C.msgs.filter((h) => !h.offline && !h.fixed && h.text).map((h) => ({ role: h.role === 'user' ? 'user' : 'assistant', text: h.text }));
  C.title ||= (x.show || text).replace(/\$|\*\*/g, '').replace(/\s+/g, ' ').slice(0, 60);
  C.msgs.push({ role: 'user', text, show: x.show, note: note?.title });
  if (inCrisis(text)) { C.msgs.push({ role: 'ai', text: CRISIS_REPLY, fixed: true }); await keepChat(); render(); return; }
  const w = m.secret || m.essay || m.make || x.noWork ? null : work(text), reply = { role: 'ai', text: '', worked: w?.steps };
  C.msgs.push(reply); live = reply; await render();
  const stay = C, paint = painter(reply);
  try {
    if (ai.status !== 'ready') {
      const have = state.model && (ai.status === 'loading' || await downloaded(state.model));
      if (have) { if (ai.status !== 'loading') load(state.model, o.long); await new Promise((ok) => { const off = onChange(() => { if (ai.status !== 'loading') { off(); ok(); } else paint.wait(`${ai.text} ${ai.pct}%`); }); if (ai.status !== 'loading') { off(); ok(); } }); }
      if (live !== reply) return;
      if (ai.status !== 'ready') {
        if (m.make || m.essay || note || C.mode === 'talk' || C.mode === 'translate') Object.assign(reply, { text: `**${m.name}** needs the AI. Turn it on once and it works offline after that.${ai.error ? `\n\n${ai.error}` : ''}`, offline: true });
        else if (w) Object.assign(reply, { text: 'Turn on the AI if you want this explained in words.', offline: true });
        else Object.assign(reply, lessonReply(x.ask || text, x.topic), { offline: true });
        return;
      }
    }
    if (ai.long !== o.long) toast('Long memory changes the next time the AI is turned on.');
    const notes = note ? pieces(note, m) : o.notes ? fromNotes(await db.all('notes'), text) : [];
    if (m.make) {
      const b = buildMake(m.make, note ? note.text : text, o, note ? [] : notes); let made = null;
      for (let k = 0; k < 2 && !made && live; k++) { paint.wait(k ? 'Trying once more…' : 'Writing…'); const r = await chat(b.messages, { ...b, onText: (t) => paint.wait(`Writing… ${t.text.length} characters`) }); try { made = cleanMade(m.make, readJson(r.text)); } catch { /* try again */ } }
      if (!made) { reply.text = 'That did not come out properly. Try again with a shorter or clearer topic, or choose a stronger AI.'; return; }
      reply.made = made; reply.text = { quiz: 'Here is your quiz.', cards: 'Here are your flashcards.', map: 'Here is your mind map.' }[m.make]; reply.used = b.used.map((t) => t.id); if (b.cut) reply.text += ' The text was long, so I used the first part of it.';
      return;
    }
    const b = build({ mode: C.mode, opts: o, history, text, notes, worked: w, ask: x.ask });
    if (b.tooLong) { reply.text = 'That is too long for me to read at once. Send it in parts, or turn on **Long memory** in Options.'; return; }
    reply.used = b.used.map((t) => t.id); reply.notes = [...new Set(notes.map((n) => n.title))];
    const r = await chat(b.messages, { ...b, think: o.think, onText: (t) => { reply.text = t.text; reply.think = t.think; paint.text(); } });
    reply.text = r.text || (r.think ? 'I used all my space on thinking. Ask again with a simpler question, or turn off **Think before answering**.' : 'I have no answer for that. Try asking in another way.'); reply.think = r.think; reply.cut = r.end === 'length' && !!r.text;
  } catch (e) { console.warn(e); reply.text ||= `The reply stopped. ${ai.error || 'Try again, or choose a smaller AI if this keeps happening.'}`; }
  finally { if (live !== reply) return; live = null; C === stay && await keepChat(); if (location.hash === '#/tutor' || location.hash.startsWith('#/tutor')) { await render(true); end(); } const s = $('#say'); if (s) s.textContent = 'The tutor has replied.'; if (o.speak && reply.text && !reply.offline) speak(reply.text); }
}
const pieces = (n, m) => { const f = m.essay ? [] : [{ title: n.title, id: n.id, text: n.text.slice(0, opts().long ? 9000 : 3000) }]; return f; };
function painter(reply) {
  let due = 0; const el = () => $('#log .msg.ai:last-child');
  const draw = () => { due = 0; const e = el(); if (!e || !live) return; const l = $('#log'), low = l.scrollHeight - l.scrollTop - l.clientHeight < 90; if (reply.text) $('.body', e).innerHTML = block(reply.text); const t = $('.think', e); if (reply.think) { t.hidden = false; $('div', t).innerHTML = block(reply.think); if (!reply.text) $('.body', e).innerHTML = '<p class="wait">Thinking it through<span>…</span></p>'; } if (low) end(); };
  return { text: () => { due ||= setTimeout(draw, 90); }, wait: (s) => { const e = el(); if (e && live) $('.body', e).innerHTML = `<p class="wait">${esc(s)}</p>`; } };
}
actions.send = () => { const t = $('#msg'); send(t.value); };
actions.halt = () => { stop(); if (live && !live.text && ai.status === 'loading') { live = null; C.msgs.splice(-2); render(); } };
actions['m-follow'] = (el) => {
  const last = [...C.msgs].reverse().find((m) => m.role === 'ai'), k = el.dataset.v, first = C.msgs.filter((m) => m.role === 'user').at(-1);
  if (k === 'test') { const topic = last.used?.[0]; if (topic) { actions['topic-practice']({ dataset: { v: topic } }); return; } open('quiz', last.text.slice(0, 1500), { show: `Quiz me on: ${C.title}` }); return; }
  const T = { simpler: 'Explain your last answer again in much simpler words, with a comparison from daily life.', more: 'Go deeper into your last answer. Add the reasons behind it and one harder point that exams like to test.', example: 'Give one more worked example that is different from the last one.', check: `Re-read your last answer as a careful checker. Test each fact and each calculation against the question: "${first.text.slice(0, 500)}". List any mistake and correct it. If everything is right, say so in one sentence.` };
  send(T[k], { show: el.textContent.trim(), noWork: true, ask: C.title });
};
actions['m-again'] = () => { let i = C.msgs.length - 1; while (i >= 0 && C.msgs[i].role !== 'user') i--; const u = C.msgs[i]; if (u.note) { toast('Attach the note again to repeat this.'); return; } C.msgs.splice(i); send(u.text, { show: u.show }); };
const bare = (s) => s.replace(/\$+/g, '').replace(/\\(?:frac|dfrac)\{([^}]*)\}\{([^}]*)\}/g, '$1 over $2').replace(/\\times/g, ' times ').replace(/\\[a-zA-Z]+/g, ' ').replace(/[*_#`{}\\]/g, '');
function speak(s) { if (!can.speak) return; speechSynthesis.cancel(); for (const part of bare(s).split(/\n+/).filter((p) => p.trim())) { const u = new SpeechSynthesisUtterance(part); u.lang = /[\u3040-\u30ff]/.test(part) ? 'ja-JP' : /[\u4e00-\u9fff]/.test(part) ? 'zh-CN' : 'en-GB'; speechSynthesis.speak(u); } }
actions['m-copy'] = async (el) => { try { await navigator.clipboard.writeText(C.msgs[el.dataset.v].text); toast('Copied.'); } catch { toast('Copying is blocked in this browser.'); } };
actions['m-say'] = (el) => { if (speechSynthesis.speaking) { speechSynthesis.cancel(); return; } speak(C.msgs[el.dataset.v].text); };
actions['m-note'] = async (el) => { await saveNote(C.title || 'From the tutor', C.msgs[el.dataset.v].text); toast('Saved to My notes.'); };
actions['made-quiz'] = (el) => { const d = C.msgs[el.dataset.v].made; start(d.title, d.items, { ai: true, back: '#/tutor' }); };
actions['made-cards'] = async (el) => { const d = C.msgs[el.dataset.v].made; (state.myCards ||= []).push(...d.items.map((c) => ({ id: `my:${db.uid()}`, deck: d.title, front: c.front, back: c.back }))); save(); d.saved = true; await keepChat(); render(true); toast('Cards saved.'); };
actions['made-map'] = async (el) => { const d = C.msgs[el.dataset.v].made; await saveNote(`Mind map: ${d.title}`, d.items.map((b) => `${b.title}\n${b.points.map((p) => `- ${p}`).join('\n')}`).join('\n\n')); toast('Saved to My notes.'); };
actions.modes = () => sheet('Choose what the tutor does', modeGrid());
actions.mode = (el) => { if (live) return; C.mode = el.dataset.v; $('#sheet')?.close(); render(true).then(() => $('#msg')?.focus()); };
actions['chat-new'] = () => { if (live) { toast('Wait for the current reply to finish.'); return; } C = blank(); attach = null; render(); };
actions.photo = () => photoSheet((t) => { C.draft = [C.draft, t].filter(Boolean).join('\n'); render(true); });
actions.attach = async () => { const ns = await db.all('notes'); sheet('Use one of my notes', ns.length ? `<ul class="list">${ns.map((n) => `<li><button type="button" data-do="attach-this" data-v="${esc(n.id)}"><span>${esc(n.title)}</span></button></li>`).join('')}</ul>` : '<p>You have no notes yet.</p><a class="b main" href="#/notes">Add notes</a>'); };
actions['attach-this'] = async (el) => { attach = await db.get('notes', el.dataset.v); $('#sheet').close(); $('#attached').innerHTML = attached(); $('#msg').focus(); };
actions.detach = () => { attach = null; $('#attached').innerHTML = ''; };
let ear = null;
actions.mic = async (el) => {
  if (ear) { ear.stop(); return; }
  if (!state.micOk) { if (!(await ask('Speak your question', 'Your browser turns speech into text. Some browsers, such as Chrome, send the sound to their own servers to do this. The rest of Study Buddy stays on your device.', 'Use the microphone'))) return; state.micOk = true; save(); }
  ear = new can.hear(); ear.lang = { zh: 'zh-CN', enzh: 'zh-CN', ja: 'ja-JP', enja: 'ja-JP' }[opts().lang] || 'en-GB'; ear.interimResults = true; const before = C.draft ? C.draft + ' ' : '';
  ear.onresult = (e) => { const t = $('#msg'); if (!t) return; C.draft = t.value = before + [...e.results].map((r) => r[0].transcript).join(''); t.oninput(); };
  ear.onerror = (e) => toast(e.error === 'not-allowed' ? 'The microphone is blocked. Allow it in your browser settings.' : 'I could not hear that. Try again.');
  ear.onend = () => { ear = null; $('[data-do="mic"]')?.classList.remove('hot'); }; ear.start(); $('[data-do="mic"]')?.classList.add('hot');
};
actions.chats = async () => { const cs = await db.all('chats'); sheet('Your chats', cs.length ? `<ul class="list chats">${cs.map((c) => `<li><button type="button" data-do="chat-open" data-v="${esc(c.id)}"><span>${esc(c.title || 'New chat')}</span><small>${MODES[c.mode]?.name || ''}, ${new Date(c.at).toLocaleDateString()}</small></button>${btn('', 'chat-del', { v: c.id, i: 'bin', t: `Delete ${c.title}`, k: 'icon' })}</li>`).join('')}</ul><div class="row">${C.msgs.length ? btn('Download this chat', 'chat-save') : ''}</div>` : '<p>Your chats will appear here.</p>'); };
actions['chat-open'] = async (el) => { if (live) { toast('Wait for the current reply to finish.'); return; } C = await db.get('chats', el.dataset.v); $('#sheet').close(); render(); };
actions['chat-del'] = async (el) => { await db.del('chats', el.dataset.v); if (C.id === el.dataset.v) { C = blank(C.mode); render(); } actions.chats(); };
actions['chat-save'] = () => download('Study Buddy chat.txt', C.msgs.map((m) => `${m.role === 'user' ? 'You' : 'Tutor'}:\n${m.text}`).join('\n\n'));
actions.options = () => { const o = opts(); sheet('Tutor options', `<form class="options" data-change="opt">${Object.entries(OPTIONS).map(([k, d]) => Object.keys(d.values).length > 5 ? `<label class="field"><b>${d.name}</b>${pick(k, d.values, o[k])}</label>` : `<fieldset><legend>${d.name}</legend>${choice(k, d.values, o[k])}</fieldset>`).join('')}
  ${Object.entries(SWITCHES).map(([k, d]) => `<label class="switch"><input type="checkbox" name="${k}" ${o[k] ? 'checked' : ''}><span><b>${d.name}</b><small>${d.note}</small></span></label>`).join('')}
  <label class="field"><b>Your own instructions</b><textarea name="own" rows="3" maxlength="400" placeholder="For example: use football examples, or quiz me at the end">${esc(o.own || '')}</textarea></label></form><div class="row between">${btn('Reset options', 'opt-reset')}${btn('Done', 'close-sheet', { k: 'main' })}</div>`); };
changes.opt = (el) => { const o = opts(); o[el.name] = el.type === 'checkbox' ? el.checked : el.value; save(); if (el.name === 'think' && el.checked && ai.model && !byId(ai.model).think) toast(`${byId(ai.model).name} cannot think first. Choose Quick, Everyday, Strong or Expert.`); };
actions['opt-reset'] = () => { state.opts = defaults(); save(); actions.options(); };

actions['ai-page'] = () => go('#/ai');
routes.ai = { title: 'AI', nav: 'tutor', async view() {
  const d = await device(); const have = d.ok ? Object.fromEntries(await Promise.all(MODELS.map(async (m) => [m.id, await downloaded(m.id)]))) : {};
  return `<a class="up" href="#/tutor">${icon('back')}Tutor</a><h1 tabindex="-1">Choose your AI</h1><p class="lead">The AI runs on your device. You download it once, it is free, and it works offline afterwards. What you type stays with you.</p>
  ${d.ok ? '' : `<div class="notice"><strong>The AI cannot run here.</strong> ${esc(d.why)} Lessons, practice and lesson answers in the tutor still work.</div>`}<div id="ai-now">${nowBox()}</div>
  <p>Bigger AIs give better answers but need a stronger device. Use Wi-Fi for the download.</p>
  <ul class="models">${[...MODELS].sort((a, b) => (b.id === d.best) - (a.id === d.best)).map((m) => { const no = !d.ok || (m.f16 && !d.f16) || (d.phone && m.mem > 2); return `<li class="${m.id === d.best && d.ok ? 'best' : ''}"><div><h2>${m.name}${m.id === d.best && d.ok ? ' <em>Best for this device</em>' : ''}</h2><p>${m.for}</p><small>${m.real}. Download about ${m.dl} GB, uses about ${m.mem} GB of memory.</small></div><div class="row">${ai.model === m.id && ai.status === 'ready' ? btn('Turn off', 'ai-off') : btn(have[m.id] ? 'Turn on' : `Download ${m.dl} GB`, 'ai-on', { v: m.id, k: m.id === d.best ? 'main' : '', off: no })}${have[m.id] ? btn('Delete', 'ai-del', { v: m.id, k: 'quiet-danger' }) : ''}</div>${no && d.ok ? '<small class="soft">Too big for this device.</small>' : ''}</li>`; }).join('')}</ul>`;
}, after() { let was = ai.status; onLeave(onChange(() => { const n = $('#ai-now'); if (n) n.innerHTML = nowBox(); if (was !== ai.status) { was = ai.status; if (ai.status === 'ready' || ai.status === 'off') render(true); } })); } };
const nowBox = () => ai.status === 'loading' ? `<div class="notice" role="status"><strong>${byId(ai.model).name}</strong> ${esc(ai.text)} ${ai.pct}%<progress max="100" value="${ai.pct}"></progress><p>Keep this page open. You can use other parts of the app while you wait.</p>${btn('Cancel', 'ai-off')}</div>` : ai.status === 'error' ? `<div class="notice bad" role="alert"><strong>That did not work.</strong> ${esc(ai.error)}</div>` : ai.status === 'ready' ? `<div class="notice good" role="status"><strong>${byId(ai.model).name} is on.</strong> ${ai.speed ? `It last wrote about ${ai.speed} word pieces a second. ` : ''}<a href="#/tutor">Go to the tutor</a></div>` : '';
actions['ai-on'] = async (el) => { const m = byId(el.dataset.v); if (!(await downloaded(m.id)) && !(await ask(`Download ${m.name}?`, `This downloads about ${m.dl} GB from Hugging Face, a public library of AI models. Use Wi-Fi if you can.`, 'Download'))) return; state.model = m.id; save(); scrollTo({ top: 0 }); load(m.id, opts().long); };
actions['ai-off'] = () => { if (live) stop(); unload(); };
actions['ai-del'] = async (el) => { const m = byId(el.dataset.v); if (await ask(`Delete ${m.name}?`, `This frees about ${m.dl} GB. You can download it again later.`, 'Delete', true)) { await remove(m.id); if (state.model === m.id) { state.model = ''; save(); } render(true); } };
