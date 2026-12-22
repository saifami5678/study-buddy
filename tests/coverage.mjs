// Every topic needs an explanation, search phrases and glossary words. Run: node tests/coverage.mjs
import fs from 'node:fs';
import { load, TOPICS } from '../js/content.js';
const txt = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'); await load(async (f) => txt(`content/${f}.txt`));
const ids = new Set(TOPICS.map((t) => t.id)); let bad = 0; const no = (m) => { bad++; console.log('✗', m); };
for (const [f, parts, need] of [['content/simple.txt', 2, 1], ['content/glossary.txt', 3, 1], ['content/answers.txt', 3, 0], ['ai/asking.txt', 2, 1], ['ai/everyday.txt', 2, 1]]) {
  const n = {}; txt(f).split('\n').forEach((l, i) => { if (!l.trim() || l.startsWith('//')) return; const p = l.split('|').map((x) => x.trim()); if (p.length < parts || p.slice(0, parts - 1).some((x) => !x)) no(`${f} line ${i + 1}: needs ${parts} parts`); if (!ids.has(p[0])) no(`${f} line ${i + 1}: there is no topic "${p[0]}"`); n[p[0]] = (n[p[0]] || 0) + 1; });
  if (need) for (const id of ids) if (!n[id]) no(`${f}: nothing for ${id}`);
}
txt('content/web.txt').split('\n').forEach((l, i) => { if (!l.trim() || l.startsWith('//')) return; const p = l.split('|').map((x) => x.trim()); if (p.length !== 6 || p.some((x) => !x)) no(`content/web.txt line ${i + 1}: needs 6 parts`); if (!ids.has(p[0]) && p[0] !== 'general') no(`content/web.txt line ${i + 1}: there is no topic "${p[0]}"`); if (!/^(?:simple|en)\.wikipedia\.org$/.test(p[4])) no(`content/web.txt line ${i + 1}: ${p[4]} is not an approved site`); });
console.log(bad ? `${bad} problems` : `${ids.size} topics are complete.`); process.exit(bad ? 1 : 0);
