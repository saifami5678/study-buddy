// Learns from open sites. Run: node ai/web.mjs collect | approve | merge
//   collect  asks the sites in ai/web/sources.json for new facts and saves them in ai/web/pending.json
//   approve  moves suggestions marked "ok": true to ai/web/approved.txt, and "ok": false to ai/web/blocked.txt
//   merge    adds approved facts to content/web.txt, ready for training
import fs from 'node:fs';
import { load, TOPICS, BY_ID } from '../js/content.js';
import { Net } from '../js/brain/net.js';
import { terms } from '../js/brain/words.js';
const at = (p) => new URL(p, import.meta.url), txt = (p) => (fs.existsSync(at(p)) ? fs.readFileSync(at(p), 'utf8') : ''), json = (p) => JSON.parse(txt(p)), put = (p, o) => fs.writeFileSync(at(p), typeof o === 'string' ? o : `${JSON.stringify(o, null, 1)}\n`);
await load(async (f) => txt(`../content/${f}.txt`));
const lines = (p) => txt(p).split('\n').filter((l) => l.trim() && !l.startsWith('//')), cells = (l) => l.split('|').map((x) => x.trim()), key = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const SITES = json('web/sources.json'), PAGES = 100, WAIT = Number(process.env.WAIT ?? 1000), DAYS = 3;
const UA = 'StudyBuddy/3.1 (https://github.com/saifami5678/study-buddy; open study app) node-fetch';

// ---- What is never used
const BAD = /living people|\bsex|porn|genital|contracepti|\bdrugs?\b|narcotic|suicid|self-harm|murder|\brape|tortur|genocid|massacre|terroris|abuse|diseases?\b|disorder|medicine|medical|cancer|syndrome|pharma|explosive|weapon|racis|slurs?\b|conspiracy|cannabis|alcoholic|tobacco|gambling|disambiguation|\blists? of|years?$|decades|centuries|companies|brands|television|films?\b|songs|albums|video games|sportspeople/i;
const COMMON = new Set([...lines('everyday.txt'), ...lines('off-topic.txt')].join(' ').toLowerCase().match(/[a-z]+/g));
const known = new Set([...lines('../content/glossary.txt').flatMap((l) => cells(l)[1].split(' / ')), ...lines('../content/web.txt').flatMap((l) => cells(l)[1].split(' / ')), ...lines('web/approved.txt').flatMap((l) => cells(l)[1].split(' / ')), ...lines('../content/general.txt').map((l) => cells(l)[0]), ...lines('asking.txt').concat(lines('more-words.txt')).flatMap((l) => cells(l)[1].split(',')), ...TOPICS.flatMap((t) => [t.title, ...t.terms.flatMap((x) => x.en.split('/'))])].map(key));
const has = (s) => { const k = key(s); return known.has(k) || known.has(k.replace(/s$/, '')) || known.has(`${k}s`); };

export function tidy(s) {
  let t = s.replace(/\s+/g, ' ').replace(/^(?:This (?:article|page) is about [^.]*\. (?:Other [^.]*\. |For [^.]*\. )?)/, ''); for (let i = 0; i < 3; i++) t = t.replace(/\s?\((?=[^()]*(?:\/|ˈ|ː|listen|pronounc|IPA|;|:|Greek|Latin|French|German|Arabic|born))[^()]*\)/gi, '').replace(/\s?\(\s*[,;]?\s*\)/g, '');
  const parts = t.trim().split(/(?<=[.!?]["”’]?)\s+(?=[A-Z“"])/), out = []; for (const p of parts) { if (out.length && /(?:\b(?:St|Dr|Mr|Mrs|Ms|vs|etc|e\.g|i\.e|c|ca|No|approx|Jr|Sr)|\b[A-Z])\.$/.test(out.at(-1))) out[out.length - 1] += ` ${p}`; else out.push(p); }
  let r = ''; for (const p of out.slice(0, 3)) { if (r && (r.length + p.length > 360 || !/[.!?]["”’]?$/.test(p))) break; r = r ? `${r} ${p}` : p; } return r.replace(/\s+([,.;:])/g, '$1').replace(/\|/g, '/').trim();
}
export function reason(p, now = Date.now()) {
  if (p.missing || p.invalid) return 'missing'; if (p.pageprops && 'disambiguation' in p.pageprops) return 'list of meanings'; const bad = (p.categories || []).map((c) => c.title.replace(/^Category:/, '')).find((c) => BAD.test(c)); if (bad || BAD.test(p.title)) return `topic not used: ${bad || p.title}`;
  if (/^(?:List of|Timeline of|\d)|:/.test(p.title)) return 'not one idea'; const t = tidy(p.extract || ''); if (/displaystyle|may (?:also )?refer to|can (?:mean|refer to):|\{|\}/.test(t)) return 'cannot be shown as text'; if (t.length < 50 || t.length > 420 || !/[.!?]["”’]?$/.test(t)) return 'too short or too long';
  const when = Date.parse(p.revisions?.[0]?.timestamp || 0); if (now - when < DAYS * 864e5) return 'recent'; return '';
}
export function names(p) {
  const title = p.title.replace(/\s*\(.*?\)$/, ''), out = [title], seen = new Set([key(title), key(title).replace(/s$/, ''), `${key(title)}s`]);
  for (const r of p.redirects || []) { const n = r.title, k = key(n), w = k.split(' '); if (n.length < 5 || n.length > 32 || w.length > 3 || !/^[A-Za-z][A-Za-z' -]+$/.test(n) || seen.has(k) || seen.has(k.replace(/s$/, '')) || has(n) || /[a-z][A-Z]/.test(n) || w.every((x) => COMMON.has(x))) continue; seen.add(k); seen.add(`${k}s`); out.push(n); if (out.length > 4) break; } return out;
}

// ---- Polite requests: one at a time, with a name, and with a pause
let used = 0; const nap = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function api(site, q) {
  if (!SITES.some((s) => s.site === site)) throw new Error(`${site} is not an approved site`); const u = `https://${site}/w/api.php?${new URLSearchParams({ format: 'json', formatversion: '2', maxlag: '5', ...q })}`;
  for (let i = 0; i < 4; i++) { await nap(WAIT * (i ? 5 * i : 1)); const r = await fetch(u, { headers: { 'User-Agent': UA, 'Accept-Encoding': 'gzip' } }); if (r.status === 429 || r.status >= 500) { await nap(1000 * Math.min(120, Number(r.headers.get('retry-after')) || 20)); continue; } if (!r.ok) throw new Error(`${site} answered ${r.status}`); const j = await r.json(); if (j.error?.code === 'maxlag') continue; if (j.error) return { error: j.error.code }; return j; } throw new Error(`${site} is busy. Trying again next week.`);
}
async function pages(site, titles) {
  used += titles.length; const all = new Map(), from = {}, q = { action: 'query', titles: titles.join('|'), redirects: '1', prop: 'extracts|revisions|pageprops|categories|redirects', exintro: '1', explaintext: '1', exlimit: '20', rvprop: 'ids|timestamp', ppprop: 'disambiguation', cllimit: 'max', clshow: '!hidden', rdlimit: 'max', rdnamespace: '0' }; let more = {};
  for (let i = 0; i < 12; i++) { const j = await api(site, { ...q, ...more }); for (const x of [...(j.query?.normalized || []), ...(j.query?.redirects || [])]) from[x.to] = from[x.from] || x.from; for (const p of j.query?.pages || []) { const o = all.get(p.title) || { title: p.title, asked: from[p.title] || p.title }; for (const [k, v] of Object.entries(p)) o[k] = Array.isArray(v) ? [...(o[k] || []), ...v] : v; all.set(p.title, o); } if (!j.continue) break; more = j.continue; } return [...all.values()];
}

async function collect() {
  const S = json('web/state.json'), P = json('web/pending.json'), waiting = P.filter((x) => x.ok === null).length; if (waiting > 150) { console.log(`${waiting} suggestions are still waiting to be checked, so nothing new was collected.`); return; }
  const m = fs.readFileSync(at('model.bin')), meta = json('model.json'), net = new Net(m.buffer.slice(m.byteOffset, m.byteOffset + m.length), meta), ids = [...meta.topics, 'none'], guess = (t) => { const r = net.read(t).topic; return ids.map((id, i) => ({ id, p: r[i] })).sort((a, b) => b.p - a.p); };
  const blocked = new Set(lines('web/blocked.txt').map((l) => key(cells(l)[0]))), taken = new Set([...lines('../content/web.txt'), ...lines('web/approved.txt'), ...lines('web/hold.txt')].map((l) => key(cells(l)[3])).concat(P.map((x) => key(x.title)))), skip = (t) => { const k = key(t); return !k || blocked.has(k) || taken.has(k) || S.done[k] || has(t) || BAD.test(t) || /^(?:List of|\d)|[:#/]|\(identifier\)/.test(t); };
  const [main] = SITES, want = [];
  // Questions nobody could answer
  for (const q of lines('unanswered.txt').filter((q) => !S.asked.includes(key(q))).slice(0, 10)) { S.asked.push(key(q)); used++; const j = await api(main.site, { action: 'query', list: 'search', srsearch: q.slice(0, 200), srlimit: '3', srnamespace: '0' }), w = new Set(terms(q)); const hit = (j.query?.search || []).find((s) => terms(s.title).some((x) => w.has(x)) && !skip(s.title)); if (hit) want.push({ title: hit.title, topic: null, q }); }
  // Ideas that the pages about our own words lead to
  const seeds = lines('../content/glossary.txt').map(cells).sort((a, b) => (a[1].length * 7919 + a[1].charCodeAt(0) * 31) % 997 - (b[1].length * 7919 + b[1].charCodeAt(0) * 31) % 997);
  for (let i = 0; i < 20 && seeds.length; i++) { const [topic, n] = seeds[S.seeds++ % seeds.length]; used++; const j = await api(main.site, { action: 'parse', page: n.split(' / ')[0], prop: 'links|properties', section: '0', redirects: '1' }); const pr = j.parse?.properties; if (pr && (Array.isArray(pr) ? pr.some((x) => x.name === 'disambiguation') : 'disambiguation' in pr)) continue; for (const l of j.parse?.links || []) if (l.ns === 0 && l.exists !== false && !skip(l.title) && !S.queue.some((x) => key(x.title) === key(l.title))) S.queue.push({ title: l.title, topic, from: n.split(' / ')[0] }); }
  S.queue = S.queue.filter((x) => !skip(x.title)); const by = {}; for (const x of S.queue) (by[x.topic] ||= []).push(x); const room = Math.max(0, PAGES - used - want.length); const turn = Object.values(by); for (let i = 0; want.length < room && turn.some((t) => t[i]); i++) for (const t of turn) if (t[i] && want.length < room) want.push(t[i]);
  const why = {}, got = []; for (let i = 0; i < want.length; i += 20) {
    const part = want.slice(i, i + 20); for (const p of await pages(main.site, part.map((x) => x.title))) {
      const w = part.find((x) => key(x.title) === key(p.asked)) || part.find((x) => key(x.title) === key(p.title)); if (!w) continue; let r = reason(p); const text = r ? '' : tidy(p.extract); let topic = null;
      if (!r && (skip(p.title) || got.some((x) => x.title === p.title))) r = 'already known';
      let doubt = false; if (!r) { const g = guess(`${p.title}. ${text}`), mine = g.find((x) => x.id === w.topic); if (!mine) topic = g[0].id !== 'none' && g[0].p > 0.6 ? g[0].id : 'general'; else if (g[0].id !== 'none' && g[0].p > 0.7) topic = g[0].id; else { topic = w.topic; doubt = g.indexOf(mine) > 5; } }
      if (r !== 'recent') { S.done[key(w.title)] = r || 'suggested'; S.queue = S.queue.filter((x) => x !== w); } if (r) { why[r.split(':')[0]] = (why[r.split(':')[0]] || 0) + 1; continue; }
      got.push({ ok: null, topic, lesson: BY_ID[topic]?.title || 'General', title: p.title, names: names(p), text, site: main.site, ...(doubt ? { doubt } : {}), version: p.revisions[0].revid, edited: p.revisions[0].timestamp.slice(0, 10), ...(w.q ? { question: w.q } : { from: w.from }) });
    }
  }
  S.queue = S.queue.slice(-3000); put('web/state.json', S); put('web/pending.json', [...P, ...got]); console.log(`${used} pages asked, ${got.length} new suggestions, ${S.queue.length} pages waiting for another week. Not used: ${Object.entries(why).map(([k, n]) => `${n} ${k}`).join(', ') || 'none'}.`);
}
function approve() {
  const P = json('web/pending.json'), yes = P.filter((x) => x.ok === true), no = P.filter((x) => x.ok === false), c = (s) => String(s).replace(/[|\r\n<>]+/g, ' ').trim();
  for (const x of yes) if (!(x.topic === 'general' || BY_ID[x.topic]) || !x.names?.length || !x.text || !SITES.some((s) => s.site === x.site)) throw new Error(`Check the entry for ${x.title}`);
  put('web/approved.txt', txt('web/approved.txt') + yes.map((x) => `${x.topic} | ${x.names.map(c).join(' / ')} | ${c(x.text)} | ${c(x.title)} | ${x.site} | ${x.version}\n`).join('')); put('web/blocked.txt', txt('web/blocked.txt') + no.map((x) => `${c(x.title)} | ${c(x.why || 'not suitable')}\n`).join('')); put('web/pending.json', P.filter((x) => x.ok !== true && x.ok !== false)); console.log(`${yes.length} approved, ${no.length} refused, ${P.length - yes.length - no.length} still waiting.`);
}
function merge() { const have = new Set(lines('../content/web.txt').map((l) => key(cells(l)[3]))), add = lines('web/approved.txt').filter((l) => !have.has(key(cells(l)[3]))); if (add.length) put('../content/web.txt', `${txt('../content/web.txt').trimEnd()}\n${add.join('\n')}\n`); put('web/approved.txt', ''); console.log(`${add.length} checked facts added.`); }
const job = { collect, approve, merge }[process.argv[2]]; if (job) await job();
