// Loads the lesson files in /content and turns them into topics.
// The file format is explained in content/README.md.
export const SUBJECTS = {
  math: { name: 'Mathematics', file: 'math' },
  science: { name: 'Sciences', file: 'science' },
  english: { name: 'English', file: 'english' },
  humanities: { name: 'Humanities', file: 'humanities' },
};

export const TRACKS = {
  p: { name: 'PSLE', long: 'Singapore PSLE (primary)' },
  s: { name: 'Lower secondary', long: 'Lower secondary / middle school' },
  o: { name: 'O-Level / SEC', long: 'Singapore O-Level (SEC G3 from 2027)',
       note: '2026 was the last year of the O-Level. From 2027 it becomes the SEC, and the G3 papers keep the same standard and format.' },
  a: { name: 'A-Level', long: 'Singapore A-Level' },
  i: { name: 'IBDP', long: 'IB Diploma Programme' },
  g: { name: 'Gaokao', long: 'China Gaokao (高考)', lang: 'zh' },
  j: { name: 'Common Test', long: 'Japan Common Test (大学入学共通テスト)', lang: 'ja' },
};

// Guide bands only. Official grades are set by each exam board.
export const BANDS = {
  p: [[90, 'AL1'], [85, 'AL2'], [80, 'AL3'], [75, 'AL4'], [65, 'AL5'], [45, 'AL6'], [20, 'AL7'], [0, 'AL8']],
  o: [[75, 'A1'], [70, 'A2'], [65, 'B3'], [60, 'B4'], [55, 'C5'], [50, 'C6'], [45, 'D7'], [40, 'E8'], [0, 'F9']],
  a: [[70, 'A'], [60, 'B'], [55, 'C'], [50, 'D'], [45, 'E'], [40, 'S'], [0, 'U']],
};
export const band = (track, pct) => (BANDS[track] || []).find(([min]) => pct >= min)?.[1] || null;

const only = (text) => {
  const m = text.match(/^\{([a-z ]+)\}\s*/);
  return m ? [text.slice(m[0].length), m[1].split(' ')] : [text, null];
};

export function parse(text, subject) {
  const topics = [];
  let t = null, sec = '', q = null;
  text.split(/\r?\n/).forEach((line, n) => {
    if (!line.trim()) return;
    const bad = (why) => { throw new Error(`content/${subject}.txt line ${n + 1}: ${why}`); };
    if (line.startsWith('# ')) {
      const f = line.slice(2).split('|').map((x) => x.trim());
      if (f.length !== 6) bad('a topic line needs 6 parts');
      t = { id: f[0], strand: f[1], title: f[2], zh: f[3], ja: f[4], tracks: f[5].split(' '), subject,
        notes: [], example: { q: [], steps: [] }, watch: [], cards: [], terms: [], quiz: [] };
      topics.push(t); sec = ''; q = null; return;
    }
    if (!t) bad('text before the first topic');
    if (line.startsWith('## ')) { sec = line.slice(3).trim(); q = null; return; }
    const item = line.replace(/^- /, '');
    if (sec === 'notes' || sec === 'watch') {
      const [x, tr] = only(item); t[sec].push({ text: x, tr });
    } else if (sec === 'example') {
      const m = line.match(/^\d+\.\s+(.*)/);
      m ? t.example.steps.push(m[1]) : t.example.q.push(line);
    } else if (sec === 'cards') {
      const i = line.lastIndexOf(' :: '); if (i < 0) bad('a card needs " :: "');
      const [x, tr] = only(line.slice(0, i));
      t.cards.push({ id: `${t.id}:c${t.cards.length}`, topic: t.id, front: x, back: line.slice(i + 4), tr });
    } else if (sec === 'terms') {
      const [en, zh, ja] = line.split('|').map((x) => x.trim()); t.terms.push({ en, zh, ja });
    } else if (sec === 'quiz') {
      const body = line.slice(2).trim();
      if (line[0] === '?') {
        const m = line.slice(1).trim(); const [x, tr] = only(m);
        q = { id: `${t.id}:q${t.quiz.length}`, topic: t.id, text: x, tr, wrong: [], why: '' }; t.quiz.push(q);
      } else if (!q) bad('an answer without a question');
      else if (line[0] === '=') q.right = body;
      else if (line[0] === '-') q.wrong.push(body);
      else if (line[0] === '!') q.why = body;
      else if (line[0] === '~') {
        const [a, unit, check] = body.split('|').map((x) => (x || '').trim());
        q.num = Number(a); q.unit = unit; q.check = check;
        if (!Number.isFinite(q.num)) bad('the answer after ~ must be a number');
      } else bad('unknown quiz line');
    } else bad('text outside a section');
  });
  return topics;
}

export let TOPICS = [];
export let BY_ID = {};
export async function load(getText) {
  const sets = await Promise.all(Object.entries(SUBJECTS).map(async ([k, s]) => parse(await getText(s.file), k)));
  TOPICS = sets.flat();
  BY_ID = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
  return TOPICS;
}

export const fits = (tr, mine) => !tr || tr.some((x) => mine.includes(x));

// Finds the lessons closest to a question, in English, Chinese or Japanese.
const STOP = new Set('a an the is are was were be to of in on at for and or what how why when which who does do did i me my you your it this that with can could please explain help tell about give find solve between from as if not have has question answer example using use make'.split(' '));
const stem = (w) => w.replace(/(ations?|ings?|ies|es|s|ed)$/, '');
const words = (s) => s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w)).map(stem).filter((w) => w.length > 1);
let index = null;
export function search(query, mine, limit = 3) {
  index ||= TOPICS.map((t) => {
    const w = new Map(); const add = (s, k) => words(s).forEach((x) => w.set(x, Math.max(w.get(x) || 0, k)));
    add(t.quiz.map((x) => x.text).join(' '), 1); add(t.notes.map((x) => x.text).join(' '), 2);
    add(t.cards.map((x) => x.front + ' ' + x.back).join(' '), 2);
    add(t.terms.map((x) => x.en).join(' '), 5); add(t.title + ' ' + t.strand, 6);
    const cjk = [t.zh, t.ja, ...t.terms.flatMap((x) => [x.zh, x.ja])].flatMap((x) => x.split(/[、・与和とのへ：／/（）\s]+/)).filter((x) => x.length > 1);
    return { t, w, cjk };
  });
  const df = {}; const qs = [...new Set(words(query))];
  qs.forEach((x) => { df[x] = index.filter((e) => e.w.has(x)).length; });
  return index.map((e) => {
    let s = 0;
    qs.forEach((x) => { if (e.w.has(x)) s += e.w.get(x) * Math.log(1 + TOPICS.length / df[x]); });
    e.cjk.forEach((x) => { if (query.includes(x)) s += 12; });
    if (s && mine && fits(e.t.tracks, mine)) s *= 1.25;
    return { topic: e.t, score: s };
  }).filter((x) => x.score > 7).sort((a, b) => b.score - a.score).slice(0, limit);
}
