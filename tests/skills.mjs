// Every sum the AI chooses to answer must be right. Run: node tests/skills.mjs
import fs from 'node:fs';
import { load, TOPICS } from '../js/content.js';
import { GENERATORS, make } from '../js/generators.js';
import { solve } from '../js/brain/skills.js';
import * as A from '../js/brain/algebra.js';
await load((f) => fs.promises.readFile(new URL(`../content/${f}.txt`, import.meta.url), 'utf8'));
let right = 0, wrong = 0, silent = 0; const near = (a, b) => Math.abs(a - b) <= Math.abs(b) * 0.006 + 1e-6;
const mark = (q) => { const r = solve(q.text); if (!r) { silent++; return; } const v = r.num !== undefined ? [r.num] : r.nums || []; if (v.some((x) => near(x, q.num))) right++; else { wrong++; console.log('✗', q.text, '→', r.steps.at(-1), 'should be', q.num); } };
TOPICS.forEach((t) => t.quiz.filter((q) => q.num !== undefined).forEach(mark)); for (const id in GENERATORS) for (let i = 0; i < 200; i++) mark(make(id));
for (const s of ['3x^2-5x+2', '(3x-1)^4', 'x e^x', 'x^2 sin(x)', 'ln(x^2+1)', 'x/(x+1)', 'cos^2(x)', 'sqrt(3x+1)', '2^x']) { const e = A.read(s), d = A.value(A.diff(e, 'x'), { x: 1.3 }), n = (A.value(e, { x: 1.30001 }) - A.value(e, { x: 1.29999 })) / 0.00002; if (Math.abs(d - n) > 1e-3) { wrong++; console.log('✗ derivative of', s); } else right++; }
console.log(`${right} problems right, ${wrong} wrong, ${silent} left alone because it was not sure.`); process.exit(wrong ? 1 : 0);
