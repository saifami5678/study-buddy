// Turns training files saved from the app into training. Run: node ai/improve.mjs
// It reads every .json file in ai/inbox, adds what it finds to the plain text files, and removes the file.
import fs from 'node:fs';
import { load, TOPICS } from '../js/content.js';
const at = (p) => new URL(p, import.meta.url), txt = (p) => (fs.existsSync(at(p)) ? fs.readFileSync(at(p), 'utf8') : '');
await load(async (f) => txt(`../content/${f}.txt`)); const ids = new Set(TOPICS.map((t) => t.id));
const tidy = (s, n) => String(s ?? '').replace(/[|\r\n\t<>]+/g, ' ').replace(/^\s*\/\/+/, '').replace(/\s+/g, ' ').trim().slice(0, n), key = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const box = at('./inbox/'), files = fs.existsSync(box) ? fs.readdirSync(box).filter((f) => f.endsWith('.json')) : [];
const have = new Set(`${txt('./everyday.txt')}\n${txt('../content/general.txt')}\n${txt('../content/answers.txt')}`.split(/[|\n]/).map(key)), asked = new Set(txt('./unanswered.txt').split('\n').map(key));
const gone = []; const phrases = {}, facts = [], open = []; let bad = 0;
for (const f of files) {
  let d; try { d = JSON.parse(fs.readFileSync(new URL(encodeURIComponent(f), box), 'utf8')); if (d.kind !== 'study-buddy-training' || d.v !== 1) throw 0; } catch { bad++; console.log(`✗ ${f} is not a training file from the app, so it was left alone.`); continue; }
  for (const c of [].concat(d.corrections || [])) { const q = tidy(c.q, 200), k = key(q); if (q && ids.has(c.topic) && !have.has(k)) { have.add(k); (phrases[c.topic] ||= []).push(q); } }
  for (const c of [].concat(d.answers || [])) { const q = tidy(c.q, 200), a = tidy(c.a, 1200), k = key(q); if (q && a && !have.has(k)) { have.add(k); facts.push(`${q} | ${a}`); } }
  for (const c of [].concat(d.missed || [])) { const q = tidy(c.q, 200), k = key(q); if (q && !have.has(k) && !asked.has(k)) { asked.add(k); open.push(q); } }
  for (const t of [].concat(d.remove || [])) { const k = key(tidy(t, 200)); if (k) gone.push([k, tidy(t, 200)]); }
  fs.rmSync(new URL(encodeURIComponent(f), box));
}
const add = (p, lines) => { if (!lines.length) return; const old = txt(p); fs.writeFileSync(at(p), `${old}${old && !old.endsWith('\n') ? '\n' : ''}${lines.join('\n')}\n`); };
if (gone.length) { const w = '../content/web.txt', all = new Set(gone.map(([k]) => k)); fs.writeFileSync(at(w), txt(w).split('\n').filter((l) => l.startsWith('//') || !all.has(key(l.split('|')[3] || ''))).join('\n')); add('./web/blocked.txt', gone.map(([, t]) => `${t} | removed by a learner`)); }
const n = Object.values(phrases).flat().length;
add('./everyday.txt', Object.entries(phrases).map(([t, q]) => `${t} | ${q.join(' | ')}`)); add('../content/general.txt', facts); add('./unanswered.txt', open);
console.log(`${files.length - bad} files read: ${n} new phrases, ${facts.length} new answers, ${open.length} questions still without an answer (listed in ai/unanswered.txt).`);
process.exit(bad && bad === files.length ? 1 : 0);
