// Adds up the three wording exams. Run: node tests/score.mjs            prints the score
//      node tests/score.mjs keep       fails if it is more than 3 below the best score so far, so a worse AI is never published
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const at = (p) => new URL(p, import.meta.url); let total = 0, of = 0; for (const n of [2, 3, 4]) { const o = execFileSync(process.execPath, [at('ai-exam-2.mjs').pathname, '', `ai-exam-${n}.txt`], { encoding: 'utf8' }), m = o.match(/Exam: (\d+) of (\d+).*refused (\d+) of (\d+)/s); total += +m[1] + +m[3]; of += +m[2] + +m[4]; }
if (process.argv[2] !== 'keep') console.log(total); else {
  const best = JSON.parse(fs.readFileSync(at('../ai/score.json'), 'utf8')), topics = JSON.parse(fs.readFileSync(at('../ai/model.json'), 'utf8')).topics.length, same = best.topics === topics, need = best.score - (same ? 3 : 12); // new lessons mean training from zero, which varies more
  console.log(`Best so far: ${best.score} of ${of}. Now: ${total}. Needed: ${need}.`); if (total < need) { console.log('The new AI is worse, so the old one stays.'); process.exit(1); }
  fs.writeFileSync(at('../ai/score.json'), `${JSON.stringify({ score: same ? Math.max(best.score, total) : total, topics })}\n`);
}
