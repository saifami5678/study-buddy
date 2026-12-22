// Every fact the AI can use, taken from the lessons, the glossary and the simple explanations.
export const INTENTS = ['question', 'define', 'explain', 'why', 'how', 'example', 'compare', 'mistakes', 'formula', 'quiz', 'cards', 'summary', 'map', 'translate', 'simple', 'confused', 'more', 'greet', 'thanks', 'bye', 'about', 'study', 'feeling', 'other'];
const plain = (s) => s.replace(/\*\*/g, '').replace(/\\\$/g, '').replace(/\\(?:text|frac|dfrac|sqrt|times|div|left|right|begin|end|pmatrix)/g, ' ');
export const rows = (text) => text.trim().split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('//')).map((l) => l.split('|').map((x) => x.trim()));
export function library(topics, glossary, simple, answers) {
  const out = [], put = (o) => out.push({ ...o, text: plain(o.text) }), title = Object.fromEntries(topics.map((t) => [t.id, t.title]));
  for (const [topic, term, ...d] of rows(glossary)) { const def = d.join('|'), names = term.split(' / '); put({ kind: 'def', topic, names, show: def, text: `${names.join(' ')} ${names[0]} ${def}` }); }
  for (const [topic, ...d] of rows(simple)) put({ kind: 'simple', topic, show: d.join('|'), text: `${title[topic]} ${d.join(' ')}` });
  for (const [topic, ask, ...d] of rows(answers)) put({ kind: 'why', topic, ask, front: ask, show: d.join('|'), text: `${ask} ${d.join(' ')}` });
  for (const t of topics) {
    t.notes.forEach((n) => put({ kind: 'note', topic: t.id, tr: n.tr, show: n.text, text: `${n.text} ${t.title}` }));
    t.watch.forEach((n) => put({ kind: 'watch', topic: t.id, tr: n.tr, show: n.text, text: `mistake ${n.text} ${t.title}` }));
    t.cards.forEach((c) => put({ kind: 'card', topic: t.id, tr: c.tr, ask: plain(c.front), front: c.front, show: c.back, text: `${c.front} ${c.back}` }));
    put({ kind: 'example', topic: t.id, ask: plain(t.example.q.join(' ')), show: t.example.q.join(' '), steps: t.example.steps, text: `${t.example.q.join(' ')} ${t.title}` });
    t.quiz.forEach((q) => put({ kind: 'quiz', topic: t.id, tr: q.tr, ask: plain(q.text), front: q.text, show: q.num !== undefined ? `${q.num}${q.unit ? ` ${q.unit}` : ''}` : q.right, why: q.why, num: q.num, text: `${q.text} ${q.right || ''} ${q.why}` }));
  }
  return out;
}
