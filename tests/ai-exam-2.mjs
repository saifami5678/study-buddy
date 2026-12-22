// Marks the finished AI on a second exam it was never trained on. Run: node tests/ai-exam-2.mjs
import fs from 'node:fs';
import { load } from '../js/content.js';
import { Brain } from '../js/brain/brain.js';
const at = (p) => new URL(p, import.meta.url), txt = (p) => fs.readFileSync(at(p), 'utf8'); await load(async (f) => txt(`../content/${f}.txt`));
const b = fs.readFileSync(at('../ai/model.bin')), B = new Brain(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), JSON.parse(txt('../ai/model.json')), txt('../content/glossary.txt'), txt('../content/simple.txt'), txt('../content/answers.txt'));
const me = { mode: 'ask', tracks: ['p', 's', 'o', 'a', 'i', 'g', 'j'], subjects: ['math', 'science', 'english', 'humanities'], length: 'normal', style: 'friendly', words: 'none', notes: [], weak: [] }; let n = 0, ok = 0, own = 0, near = 0, no = 0, noOk = 0;
for (const l of txt(process.argv[3] || 'ai-exam-2.txt').split('\n')) { if (!l.trim() || l.startsWith('//')) continue; const [q, w] = l.split('|').map((s) => s.trim()), want = w.split(','); B.reset(); const a = B.reply(q, me), got = a.unknown ? 'none' : a.topic || 'none', good = want.includes(got); if (want[0] === 'none') { no++; noOk += good; } else { n++; ok += good; if (!good && (got === 'none' || a.guess)) own++; if (!good && (a.alts || []).some((x) => want.includes(x))) near++; } if (!good && process.argv[2]) console.log(`  ${q} → ${got} (${a.how.topics.map((t) => `${t.id} ${t.p.toFixed(2)}`)})`); }
console.log(`Exam: ${ok} of ${n} study questions answered from the right lesson (${Math.round((ok / n) * 100)}%). Of the ${n - ok} misses, it said it was unsure in ${own}, and offered the right topic as a choice in ${near}. It correctly refused ${noOk} of ${no} off-topic questions.`); process.exit(ok / n > 0.6 ? 0 : 1);
