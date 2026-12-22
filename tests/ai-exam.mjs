// Marks the network on the hand-written exam. Run: node tests/ai-exam.mjs
import fs from 'node:fs';
import { Net } from '../js/brain/net.js';
const at = (p) => new URL(p, import.meta.url), meta = JSON.parse(fs.readFileSync(at('../ai/model.json'))), buf = fs.readFileSync(at('../ai/model.bin')), net = new Net(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length), meta);
let n = 0, T = 0, T3 = 0, I = 0; const names = [...meta.topics, 'none'];
for (const l of fs.readFileSync(at('ai-exam.txt'), 'utf8').split('\n')) { if (!l.trim() || l.startsWith('//')) continue; const [q, t, i] = l.split('|').map((s) => s.trim()), r = net.read(q), top = [...r.topic].map((p, k) => [p, names[k]]).sort((a, b) => b[0] - a[0]), int = [...r.intent].map((p, k) => [p, meta.intents[k]]).sort((a, b) => b[0] - a[0]); n++; const ok = t.split(',').includes(top[0][1]), io = i.split(',').includes(int[0][1]); T += ok; T3 += top.slice(0, 3).some((x) => t.split(',').includes(x[1])); I += io; if (process.argv[2] && (!ok || !io)) console.log(`${ok ? '  ' : 'T '}${io ? '  ' : 'I '} ${q}  → ${top.slice(0, 3).map((x) => `${x[1]} ${x[0].toFixed(2)}`).join(', ')} | ${int[0][1]} ${int[0][0].toFixed(2)}`); }
console.log(`${n} unseen questions: right topic ${T} (${Math.round((T / n) * 100)}%), in the top three ${T3} (${Math.round((T3 / n) * 100)}%), right kind of request ${I} (${Math.round((I / n) * 100)}%)`);
