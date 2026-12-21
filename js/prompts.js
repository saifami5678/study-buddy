// What the tutor is asked to do in each mode, and how replies are shaped.
import { TRACKS, SUBJECTS, search, BY_ID } from './content.js';
import { state, level } from './store.js';
import { est, room } from './ai.js';

export const MODES = {
  explain: { name: 'Explain', group: 'Understand', hint: 'Ask about any topic or question', say: 'Explain the idea clearly. Start with the key point in one sentence, then build it up, then give one short example.' },
  simple: { name: 'Explain simply', group: 'Understand', hint: 'What should I explain in simple words?', say: 'Explain it as if to a curious ten-year-old. Use everyday words, one comparison from daily life and short sentences.' },
  steps: { name: 'Step by step', group: 'Understand', hint: 'Paste a problem to work through', say: 'Solve the problem in numbered steps. Give the reason for each step. Finish with a line that starts "**Answer:**", then a quick way to check it.' },
  compare: { name: 'Compare', group: 'Understand', hint: 'Which two things? For example: mitosis and meiosis', say: 'Compare the things named. List what they share, then their differences as pairs on matching points, then one sentence on how to remember which is which.' },
  hint: { name: 'Hints only', group: 'Think for yourself', hint: 'Paste a problem you are stuck on', secret: true, say: 'Give ONE small hint that helps with the next step only. Never give the final answer or the full method, even if asked. End with a short question for the student to try.' },
  socratic: { name: 'Question me', group: 'Think for yourself', hint: 'Which topic should I question you on?', secret: true, say: 'Teach only by asking. Ask one short question at a time. When the student replies, say whether it is right and why in one sentence, then ask the next, slightly harder question.' },
  teach: { name: 'Teach it back', group: 'Think for yourself', hint: 'Explain a topic in your own words', say: 'The student is explaining a topic to you. Say what they got right, correct anything wrong, name the most important missing point, then ask one follow-up question.' },
  check: { name: 'Check my answer', group: 'Exam practice', hint: 'Paste the question and your answer', say: 'Check the student\'s answer. Work out the correct answer yourself first. Say whether theirs is correct, find the exact place where it goes wrong, and show how to fix it.' },
  model: { name: 'Model answer', group: 'Exam practice', hint: 'Paste an exam question, with its marks if you know them', say: 'Write a model exam answer that would score full marks. Then list, as bullets, the points a marker would look for.' },
  essay: { name: 'Mark my essay', group: 'Exam practice', hint: 'Paste the question and your essay', essay: true, say: 'Give feedback on the student\'s writing under these headings: What works, Ideas and argument, Organisation, Language. Quote short phrases from the essay as evidence. Then give the three changes that would raise the mark most, and rewrite ONE sentence as an example. Do not rewrite the whole essay. Do not give an official grade.' },
  summary: { name: 'Summarise', group: 'Make something', hint: 'Paste text, or name one of your notes', say: 'Summarise the text for revision: one sentence for the main idea, then 4 to 7 bullets with the key facts, then the key terms with short meanings. Use only what is in the text.' },
  quiz: { name: 'Make a quiz', group: 'Make something', hint: 'Topic or pasted text for the quiz', make: 'quiz' },
  cards: { name: 'Make flashcards', group: 'Make something', hint: 'Topic or pasted text for the cards', make: 'cards' },
  map: { name: 'Make a mind map', group: 'Make something', hint: 'Topic or pasted text for the mind map', make: 'map' },
  talk: { name: 'Conversation practice', group: 'Languages', hint: 'Say hello, or name a situation such as "at the airport"', say: 'Hold a natural conversation to practise the target language. Reply in 1 to 3 short sentences and end with a question. If the student made a mistake, add one line at the end that starts "Better:" with the corrected sentence.' },
  translate: { name: 'Translate and explain', group: 'Languages', hint: 'Paste a sentence to translate', say: 'Translate the text between English and the student\'s other language. Then explain the grammar and the two or three most useful words in it.' },
};
export const GROUPS = [...new Set(Object.values(MODES).map((m) => m.group))];

export const OPTIONS = {
  length: { name: 'Answer length', values: { short: 'Short', normal: 'Normal', long: 'Detailed' }, start: 'normal' },
  level: { name: 'Level', values: { auto: 'Match my exams', ...Object.fromEntries(Object.entries(TRACKS).map(([k, t]) => [k, t.name])) }, start: 'auto' },
  lang: { name: 'Reply in', values: { en: 'English', zh: '中文', ja: '日本語', enzh: 'English + 中文', enja: 'English + 日本語' }, start: 'en' },
  style: { name: 'Teacher style', values: { friendly: 'Friendly', coach: 'Coach', strict: 'Strict examiner', calm: 'Calm and patient' }, start: 'friendly' },
  temp: { name: 'Creativity', values: { low: 'Exact', mid: 'Balanced', high: 'Creative' }, start: 'low' },
};
export const SWITCHES = {
  think: { name: 'Think before answering', note: 'Slower, but better on hard problems. Works with Quick, Everyday, Strong and Expert.', start: false },
  lessons: { name: 'Use the app\'s lessons', note: 'Gives the AI checked facts from the closest lesson.', start: true },
  notes: { name: 'Use my notes', note: 'Lets the AI quote notes you have added.', start: true },
  weak: { name: 'Know my weak topics', note: 'Lets the AI pay attention to topics you find hard.', start: true },
  speak: { name: 'Read replies aloud', note: 'Speaks each reply when it is finished.', start: false },
  long: { name: 'Long memory', note: 'Remembers about twice as much of the chat. Needs more device memory.', start: false },
};
export const defaults = () => Object.fromEntries([...Object.entries(OPTIONS), ...Object.entries(SWITCHES)].map(([k, o]) => [k, o.start]));

const LEN = { short: 'Keep the reply under 80 words.', normal: 'Keep the reply under 220 words.', long: 'Give a full, detailed reply of up to 500 words.' };
const STYLE = { friendly: 'Be warm and encouraging.', coach: 'Be an energetic coach: praise effort and push for the next step.', strict: 'Be a strict but fair examiner: precise, brief, and clear about lost marks.', calm: 'Be calm and patient. Go slowly and reassure.' };
const LANG = { en: 'Reply in English.', zh: '请用简体中文回答。Reply in Simplified Chinese.', ja: '日本語で答えてください。Reply in Japanese.', enzh: 'Reply in English, then give the key points again in Simplified Chinese.', enja: 'Reply in English, then give the key points again in Japanese.' };

export const lessonText = (t, cap = 1500) => {
  const s = [`${t.title}`, ...t.notes.map((n) => `- ${n.text}`), 'Common mistakes:', ...t.watch.map((n) => `- ${n.text}`)].join('\n').replace(/\*\*/g, '');
  return s.length > cap ? s.slice(0, cap) : s;
};
export function weakTopics(n = 4) {
  return Object.keys(state.topics).filter((id) => BY_ID[id] && level(id).k === 1).sort((a, b) => state.topics[a].m - state.topics[b].m).slice(0, n).map((id) => BY_ID[id]);
}
export const maxFor = (o, mode) => (o.length === 'short' ? 320 : o.length === 'long' || mode.essay ? 1100 : 700) + (o.lang.length > 2 ? 250 : 0);

export function build({ mode, opts: o, history, text, notes, worked, ask }) {
  const m = MODES[mode]; const mine = o.level === 'auto' ? state.tracks : [o.level];
  const sys = ['You are Study Buddy, a tutor for school students. Be accurate. If you are not sure, say so. Never invent facts, quotations or sources.',
    `The student is preparing for: ${mine.map((k) => TRACKS[k]?.long).filter(Boolean).join(', ') || 'school exams'}. Match that level.`,
    `Your task now: ${m.say}`, STYLE[o.style], mode === 'talk' || mode === 'translate' ? `The student's other language: ${{ zh: 'Chinese', enzh: 'Chinese', ja: 'Japanese', enja: 'Japanese' }[o.lang] || 'the one they write in; practise English if unsure'}.` : LANG[o.lang], LEN[o.length],
    'Put the most important words in **bold**. Write maths in LaTeX between $ signs.'];
  if (o.own) sys.push(`The student also asks: ${o.own.slice(0, 400)}`);
  if (o.weak && !m.essay) { const w = weakTopics(); if (w.length) sys.push(`Topics the student finds hard: ${w.map((t) => t.title).join(', ')}. Mention one only if it is relevant.`); }
  const used = [];
  if (o.lessons && !m.essay && mode !== 'talk') { const hit = search(ask || text, mine, 1)[0]; if (hit) { sys.push(`Checked facts from the lesson. Prefer these to your own memory:\n${lessonText(hit.topic)}`); used.push(hit.topic); } }
  if (notes?.length) sys.push(`From the student's own notes:\n${notes.map((n) => `[${n.title}] ${n.text}`).join('\n')}`);
  if (worked && !m.secret) sys.push(`Exact result, already calculated and correct. Explain it and do not change it:\n${worked.steps.join('\n')}`);
  const system = sys.filter(Boolean).join('\n\n');
  const max = maxFor(o, m) + (o.think ? 900 : 0);
  let left = room() - max - est(system) - est(text) - 80;
  if (left < 0) return { tooLong: true };
  const past = [];
  for (let i = history.length - 1; i >= 0; i--) { const h = history[i]; const c = h.text.slice(0, 3000); left -= est(c) + 8; if (left < 0 || past.length >= 12) break; past.unshift({ role: h.role, content: c }); }
  while (past.length && past[0].role !== 'user') past.shift();
  return { messages: [{ role: 'system', content: system }, ...past, { role: 'user', content: text }], max, used, temperature: { low: 0.25, mid: 0.6, high: 0.9 }[o.temp] };
}

const str = { type: 'string' };
const arr = (items, n, m) => ({ type: 'array', items, minItems: n, maxItems: m });
const obj = (p) => ({ type: 'object', properties: p, required: Object.keys(p), additionalProperties: false });
export const MAKERS = {
  quiz: { schema: obj({ title: str, questions: arr(obj({ question: str, correct: str, wrong: arr(str, 3, 3), why: str }), 5, 5) }), say: 'Write a quiz of 5 multiple-choice questions. For each give the question, the one correct answer, three wrong but believable answers, and a one-sentence reason. Test understanding, not trivia.' },
  cards: { schema: obj({ title: str, cards: arr(obj({ front: str, back: str }), 6, 10) }), say: 'Write 6 to 10 flashcards. The front is a short question or term. The back is a short answer of at most 20 words.' },
  map: { schema: obj({ title: str, branches: arr(obj({ title: str, points: arr(str, 2, 4) }), 3, 6) }), say: 'Make a mind map: a central title, 3 to 6 main branches, and 2 to 4 short points on each branch, of at most 10 words each.' },
};
export function buildMake(kind, text, o, notes) {
  const mk = MAKERS[kind], mine = o.level === 'auto' ? state.tracks : [o.level];
  const sys = ['You make accurate revision material for school students.', `Level: ${mine.map((k) => TRACKS[k]?.long).filter(Boolean).join(', ') || 'secondary school'}.`, mk.say, LANG[o.lang.length > 2 ? 'en' : o.lang], 'Reply with JSON only. Write maths in LaTeX between $ signs.'];
  const hit = o.lessons && text.length < 400 ? search(text, mine, 1)[0] : null;
  if (hit) sys.push(`Use these checked facts:\n${lessonText(hit.topic)}`);
  if (notes?.length) sys.push(`Use the student's notes:\n${notes.map((n) => `[${n.title}] ${n.text}`).join('\n')}`);
  const system = sys.join('\n\n'); const max = 1500;
  const spare = Math.max(300, (room() - max - est(system) - 80) * 3);
  return { messages: [{ role: 'system', content: system }, { role: 'user', content: `Topic or text:\n${text.slice(0, spare)}` }], schema: mk.schema, max, temperature: 0.4, used: hit ? [hit.topic] : [], cut: text.length > spare };
}

// A small AI is the wrong helper for a crisis, so these messages get a fixed, human answer.
const CRISIS = /\b(kill(ing)? myself|end(ing)? my life|suicid(e|al)|want(ed)? to die|(hurt(ing)?|harm(ing)?|cut(ting)?) myself|self[- ]?harm|better off dead)\b|自杀|自殺|不想活|想死|死にたい|消えたい|自傷|自残/i;
export const inCrisis = (s) => CRISIS.test(s);
export const CRISIS_REPLY = 'I\'m really glad you said something, and I\'m sorry it feels this heavy. I\'m only a study app, so I can\'t give you the help you deserve here, but a person can.\n\n**If you might be in danger now, call your local emergency number.**\n\nPlease tell someone you trust today: a parent, a relative, a teacher or a school counsellor. You can say, "I\'m not okay and I need help."\n\nYou can find a free helpline for your country at **findahelpline.com**. Studying can wait.';

// Picks the parts of the learner's notes that match a question.
const bits = (s) => { const t = s.toLowerCase(); const out = new Set((t.match(/[a-z0-9]{3,}/g) || []).map((w) => w.replace(/(ing|ed|es|s)$/, ''))); const c = t.replace(/[^\u3040-\u30ff\u4e00-\u9fff]/g, ''); for (let i = 0; i < c.length - 1; i++) out.add(c.slice(i, i + 2)); return out; };
const DULL = new Set('the and for are was were what how why when with that this from can you explain about does have not but tell give make note notes quiz card my'.split(' '));
export function fromNotes(notes, query, cap = 1500) {
  const q = [...bits(query)].filter((w) => !DULL.has(w)); if (!q.length) return [];
  const parts = [];
  for (const n of notes) {
    const named = n.title.length > 2 && query.toLowerCase().includes(n.title.toLowerCase());
    const paras = n.text.split(/\n{2,}/).flatMap((p) => p.match(/[\s\S]{1,600}(?=\s|$)|[\s\S]{1,600}/g) || []);
    paras.forEach((p, i) => { const b = bits(p + ' ' + n.title); const hits = q.filter((w) => b.has(w)).length; const s = hits / Math.sqrt(q.length) + (named ? 3 - i * 0.01 : 0); if (named || hits >= Math.min(2, q.length)) parts.push({ title: n.title, id: n.id, text: p.trim(), s }); });
  }
  const out = []; let used = 0;
  for (const p of parts.sort((a, b) => b.s - a.s)) { if (used + p.text.length > cap) { if (!out.length) out.push({ ...p, text: p.text.slice(0, cap) }); break; } out.push(p); used += p.text.length; }
  return out;
}
