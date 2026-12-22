// Adds up the three wording exams. Run: node tests/score.mjs            prints the score
//      node tests/score.mjs 200        fails if the score is more than 3 below 200, so a worse AI is never published
import { execFileSync } from 'node:child_process';
let total = 0, of = 0; for (const n of [2, 3, 4]) { const o = execFileSync(process.execPath, [new URL('ai-exam-2.mjs', import.meta.url).pathname, '', `ai-exam-${n}.txt`], { encoding: 'utf8' }), m = o.match(/Exam: (\d+) of (\d+).*refused (\d+) of (\d+)/s); total += +m[1] + +m[3]; of += +m[2] + +m[4]; }
const before = Number(process.argv[2]); if (!process.argv[2]) console.log(total); else { console.log(`Before: ${before} of ${of}. Now: ${total} of ${of}.`); if (total < before - 3) { console.log('The new AI is worse, so the old one stays.'); process.exit(1); } }
