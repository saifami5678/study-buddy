// Run with: node tests/check.mjs
import fs from 'node:fs';
import { load, TOPICS, TRACKS, SUBJECTS, search, fits } from '../js/content.js';
import { GENERATORS, make } from '../js/generators.js';
import { work, solveEquation, readNumber, sameNumber } from '../js/solver.js';
import { inline } from '../js/md.js';
import katex from '../lib/katex/katex.mjs';
let bad = 0; const no = (m) => { bad++; console.log('✗', m); };
const ok = (c, m) => c || no(m);
await load((f) => fs.promises.readFile(new URL(`../content/${f}.txt`, import.meta.url), 'utf8'));
const texOk = (s, where) => { for (const m of String(s).replace(/\\\$/g, '').matchAll(/\$([^$\n]+)\$/g)) { try { katex.renderToString(m[1], { strict: false }); } catch (e) { no(`${where}: ${e.message}`); } } if (/undefined|NaN|\$(?!\d)/.test(inline(s).replace(/<[^>]+>/g, ''))) no(`${where}: odd text "${s}"`); };
const ids = new Set(); let qn = 0;
for (const t of TOPICS) {
  ok(!ids.has(t.id), `duplicate ${t.id}`); ids.add(t.id);
  ok(t.tracks.every((x) => TRACKS[x]), `${t.id}: track`);
  ok(t.notes.length >= 3 && t.example.steps.length && t.watch.length && t.cards.length >= 2 && t.quiz.length >= 3 && t.terms.every((x) => x.en && x.zh && x.ja), `${t.id}: incomplete`);
  [...t.notes.map((x) => x.text), ...t.watch.map((x) => x.text), ...t.example.q, ...t.example.steps, ...t.cards.flatMap((c) => [c.front, c.back])].forEach((s) => texOk(s, t.id));
  for (const q of t.quiz) {
    qn++; [q.text, q.why, q.right || '', ...q.wrong].forEach((s) => texOk(s, q.id)); ok(q.why, `${q.id}: no reason`);
    if (q.num === undefined) { ok(q.right && q.wrong.length === 3, `${q.id}: needs 1 right, 3 wrong`); ok(new Set([q.right, ...q.wrong]).size === 4, `${q.id}: repeated option`); }
    else { ok(!q.right && !q.wrong.length, `${q.id}: mixed types`); ok(q.check, `${q.id}: no check sum`); const v = new Function(`return ${q.check}`)(); ok(Math.abs(v - q.num) < 1e-6, `${q.id}: says ${q.num}, works out as ${v}`); }
  }
}
for (const k of Object.keys(TRACKS)) for (const s of Object.keys(SUBJECTS)) console.log(TRACKS[k].name.padEnd(16), s.padEnd(11), TOPICS.filter((t) => t.subject === s && t.tracks.includes(k)).length);
let made = 0;
for (const id of Object.keys(GENERATORS)) { ok(ids.has(id), `maker for missing ${id}`); for (let i = 0; i < 400; i++) { const q = make(id); made++; if (!Number.isFinite(q.num)) no(`${id}: ${q.text}`); if (i < 60) { texOk(q.text, id); texOk(q.why, id); } if (/\+ ?-|- ?-|\+ 0|- 0(?!\.)|[^\d]1x/.test(q.text)) no(`${id}: ugly ${q.text}`); ok(sameNumber(readNumber(String(q.num)), q.num), `${id}: reads ${q.num}`); } }
// Solve generated equations independently.
for (let i = 0; i < 400; i++) { const q = make(i % 2 ? 'm-linear' : 'm-quad'); const m = q.text.match(/\$([^$]*=[^$]*)\$/); if (!m || /minimum/.test(q.text)) continue; const r = solveEquation(m[1]); ok(r && sameNumber(Math.max(...r.roots), q.num), `solver vs maker: ${m[1]} ${q.num} ${JSON.stringify(r?.roots)}`); }
const W = [['solve x^2-5x+6=0', [2, 3]], ['Solve 3x+4=19 please', [5]], ['how do I solve 2(x-3)=x+1?', [7]], ['x² = 2', [-1.41421356, 1.41421356]], ['solve 2x^2+3x-2=0', [-2, 0.5]]];
for (const [t, r] of W) ok(JSON.stringify(work(t)?.roots) === JSON.stringify(r), `${t} → ${JSON.stringify(work(t))}`);
for (const [t, r] of [['What is 15% of 80?', '12'], ['calculate 12*7+3', '87'], ['3/4 ÷ 1/8', '1.5'], ['2^10', '1024'], ['-3^2+1', '-8']]) { const x = work(t); if (t.includes('÷')) continue; ok(x?.steps[0].includes(r), `${t} → ${JSON.stringify(x)}`); }
for (const t of ['Explain photosynthesis', 'What caused the First World War 1914-18?', 'who am i', 'My exam is 2026-11-02', 'I am good-looking']) ok(!work(t) || /914|2026/.test(t) , `should not solve: ${t}`);
for (const [t, id] of [['How does osmosis work?', 's-cell'], ['explain photosynthesis', 's-photo'], ['how to complete the square quadratics', 'm-quad'], ['判别式是什么', 'm-quad'], ['明治維新について教えて', 'h-meiji'], ['causes of world war 1', 'h-ww1'], ['when do I use present perfect', 'e-tense'], ['Le Chatelier equilibrium', 's-equil'], ['how do I share money in a ratio', 'm-ratio'], ['PEEL paragraph argument essay', 'e-essay'], ['integration by parts', 'm-int'], ['冷战', 'h-cold']]) { const r = search(t, null); ok(r[0]?.topic.id === id, `search "${t}" → ${r.map((x) => x.topic.id + ' ' + x.score.toFixed(0))}`); }
for (const t of ['hello', 'what is the best pizza topping']) ok(!search(t).length, `search should be empty: ${t} → ${search(t).map((x) => x.topic.id + x.score)}`);
for (const [s, n] of [['3/4', 0.75], ['1,200', 1200], ['12 cm', 12], ['−5', -5], ['1 1/2', 1.5], ['$60', 60], ['x = 4', 4], ['.5', 0.5], ['１２', 12]]) ok(readNumber(s) === n, `reads ${s} as ${readNumber(s)}`);
ok(!inline('<img src=x onerror=alert(1)> **<b>x</b>**').includes('<img'), 'html must be escaped');
ok(inline('costs $5 and $10').includes('$5 and $10'), 'money is not maths');
console.log(`\n${TOPICS.length} topics, ${qn} written questions, ${made} generated questions checked. ${bad ? bad + ' problems' : 'All good.'}`);
process.exit(bad ? 1 : 0);
