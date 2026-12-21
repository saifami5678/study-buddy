// The AI runs on the learner's own device with WebLLM. Nothing typed here is sent to a server.
export const MODELS = [
  { id: 'gemma3-1b-it-q4f16_1-MLC', name: 'Pocket', real: 'Gemma 3 1B by Google', dl: 0.6, mem: 0.7, f16: true, for: 'Phones. Quick, simple explanations.' },
  { id: 'Qwen2.5-0.5B-Instruct-q4f32_1-MLC', name: 'Tiny', real: 'Qwen2.5 0.5B by Alibaba', dl: 0.3, mem: 1.1, for: 'Older devices. The smallest download and the weakest answers.' },
  { id: 'Qwen3.5-0.8B-q4f16_1-MLC', name: 'Quick', real: 'Qwen3.5 0.8B by Alibaba', dl: 0.5, mem: 1.6, think: true, for: 'Newer phones and light laptops. Can think before answering.' },
  { id: 'Qwen2.5-Math-1.5B-Instruct-q4f16_1-MLC', name: 'Maths helper', real: 'Qwen2.5-Math 1.5B by Alibaba', dl: 0.9, mem: 1.6, for: 'Maths working only. Weak at other subjects.' },
  { id: 'Qwen3.5-2B-q4f16_1-MLC', name: 'Everyday', real: 'Qwen3.5 2B by Alibaba', dl: 1.2, mem: 2.3, think: true, for: 'Most laptops. Good at every subject, in English, Chinese and Japanese.' },
  { id: 'Qwen3.5-4B-q4f16_1-MLC', name: 'Strong', real: 'Qwen3.5 4B by Alibaba', dl: 2.5, mem: 3.9, think: true, for: 'Laptops with 16 GB of memory. Better reasoning and essay feedback.' },
  { id: 'DeepSeek-R1-Distill-Qwen-7B-q4f16_1-MLC', name: 'Deep thinker', real: 'DeepSeek-R1 Distill 7B', dl: 4.3, mem: 5.1, think: 'always', for: 'Hard maths and science on a strong computer. Always thinks first, so it is slow.' },
  { id: 'Qwen3.5-9B-q4f16_1-MLC', name: 'Expert', real: 'Qwen3.5 9B by Alibaba', dl: 5.2, mem: 6.5, think: true, for: 'Gaming PCs with 8 GB or more of graphics memory. The best answers here.' },
];
export const byId = (id) => MODELS.find((m) => m.id === id);
const f32 = (id) => id.replace('q4f16', 'q4f32');

export const ai = { status: 'off', model: null, text: '', pct: 0, error: '', speed: 0, long: false };
const subs = new Set(); export const onChange = (f) => (subs.add(f), () => subs.delete(f));
const tell = (x) => { Object.assign(ai, x); subs.forEach((f) => f(ai)); };

export const isPhone = () => /Android|iPhone|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)) || (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 600);
let dev = null;
export async function device() {
  if (dev) return dev;
  const d = { ok: false, f16: false, phone: isPhone(), why: '' };
  if (!window.isSecureContext) d.why = 'The AI needs a secure (https) address.';
  else if (!navigator.gpu) d.why = 'This browser cannot run the AI yet. Use an up-to-date Chrome or Edge, or Safari on iOS 26 or later.';
  else {
    try {
      const a = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
      if (!a) d.why = 'No graphics chip is available to the browser. Check that hardware acceleration is on in your browser settings.';
      else { d.ok = true; d.f16 = a.features.has('shader-f16'); d.big = (a.limits?.maxStorageBufferBindingSize || 0) >= 1 << 30; }
    } catch (e) { d.why = 'The browser could not start the graphics chip.'; }
  }
  const mem = navigator.deviceMemory || 8;
  d.best = !d.f16 && d.phone ? MODELS[1].id : d.phone ? MODELS[0].id : mem >= 8 ? MODELS[4].id : MODELS[2].id;
  if (d.ok) dev = d; return d;
}

let kill = null;
let lib = null, engine = null, worker = null, ticket = 0, busy = false;
const getLib = () => (lib ||= import('../lib/web-llm/index.js').catch((e) => { lib = null; throw e; }));
const realId = async (id) => { const d = await device(); return d.f16 || byId(id)?.f16 ? id : f32(id); };

export async function downloaded(id) { try { const l = await getLib(); return await l.hasModelInCache(await realId(id)); } catch { return false; } }
export async function remove(id) { const l = await getLib(); if (ai.model === id) await unload(); await l.deleteModelAllInfoInCache(await realId(id)); }

export async function unload() {
  ticket++; busy = false; kill?.(new Error('The AI was turned off.')); kill = null; const w = worker; engine = null; worker = null; w?.terminate();
  tell({ status: 'off', model: null, text: '', pct: 0 });
}
const plain = (e) => {
  const m = String(e?.message || e);
  if (/quota|storage/i.test(m)) return 'There is not enough free storage for this AI. Free some space or choose a smaller one.';
  if (/shader-f16/i.test(m)) return 'This device cannot run that AI. Choose Tiny or Quick instead.';
  if (/device.*lost|out of memory|OOM|allocation|exceeds|disposed/i.test(m)) return 'The device ran out of memory. Close other tabs or choose a smaller AI.';
  if (/fetch|network|cache.*add|load failed|import/i.test(m)) return navigator.onLine === false ? 'You are offline. Connect to the internet to download the AI once. After that it works offline.' : 'The download was interrupted. Try again. It carries on from where it stopped.';
  return `The AI could not start. ${m.slice(0, 160)}`;
};
export async function load(id, long = false) {
  const m = byId(id); if (!m) return false;
  if (ai.status === 'ready' && ai.model === id && ai.long === long) return true;
  await unload(); const mine = ++ticket;
  tell({ status: 'loading', model: id, pct: 0, text: 'Starting…', error: '', long });
  try {
    const d = await device(); if (!d.ok) throw Object.assign(new Error(d.why), { plain: d.why });
    if (m.f16 && !d.f16) throw new Error('shader-f16');
    navigator.storage?.persist?.().catch(() => {});
    const l = await getLib(); if (mine !== ticket) return false;
    worker = new Worker(new URL('./ai-worker.js', import.meta.url), { type: 'module' });
    const died = new Promise((_, no) => { worker.onerror = (e) => { e.preventDefault?.(); no(new Error(e.message || 'import failed')); }; });
    const made = l.CreateWebWorkerMLCEngine(worker, await realId(id), {
      logLevel: 'ERROR',
      initProgressCallback: (r) => {
        if (mine !== ticket) return;
        const t = r.text || ''; const mb = t.match(/(\d+)MB/);
        const text = /fetch/i.test(t) ? `Downloading${mb ? `: ${mb[1]} MB so far` : '…'}` : /load.*(cache|GPU)|shader/i.test(t) ? 'Getting the AI ready…' : 'Starting…';
        tell({ pct: Math.round((r.progress || 0) * 100), text });
      },
    }, long ? { context_window_size: 8192 } : undefined);
    const e = await Promise.race([made, died]);
    if (mine !== ticket) return false;
    engine = e; tell({ status: 'ready', pct: 100, text: '' }); return true;
  } catch (e) {
    if (mine !== ticket) return false;
    worker?.terminate(); worker = null; engine = null;
    tell({ status: 'error', error: e.plain || plain(e), pct: 0 }); return false;
  }
}

export const est = (s) => { let n = 0; for (const c of String(s)) n += c.charCodeAt(0) > 0x2e7f ? 1 : 0.29; return Math.ceil(n); };
export const room = () => (ai.long ? 8192 : 4096);

function split(text, always) {
  if (always && !text.includes('<think>') && !text.includes('</think>')) return { think: text, text: '' };
  const m = text.match(/^\s*(?:<think>)?([\s\S]*?)<\/think>([\s\S]*)$/);
  if (m) return { think: m[1].trim(), text: m[2].trimStart() };
  if (/^\s*<think>/.test(text)) return { think: text.replace(/^\s*<think>/, '').trimStart(), text: '' };
  return { think: '', text };
}
export async function chat(messages, { temperature = 0.5, max = 900, think = false, schema = null, onText } = {}) {
  if (!engine) throw new Error('The AI is not on.');
  if (busy) throw new Error('The AI is still answering.');
  busy = true; const mine = ticket, m = byId(ai.model), always = m.think === 'always';
  const killed = new Promise((_, no) => { kill = no; }); killed.catch(() => {});
  let raw = '', usage = null, end = '';
  try {
    const req = { messages, stream: true, stream_options: { include_usage: true }, temperature, top_p: 0.9, max_tokens: max };
    if (m.think === true) req.extra_body = { enable_thinking: think && !schema };
    if (schema && !always) req.response_format = { type: 'json_object', schema: JSON.stringify(schema) };
    if (!schema) req.frequency_penalty = 0.2;
    const s = await Promise.race([engine.chat.completions.create(req), killed]);
    const it = s[Symbol.asyncIterator]();
    for (;;) {
      const { value: c, done } = await Promise.race([it.next(), killed]); if (done) break;
      if (mine !== ticket) throw new Error('The AI was turned off.');
      const d = c.choices?.[0]; if (d?.delta?.content) { raw += d.delta.content; onText?.(split(raw, always)); }
      if (d?.finish_reason) end = d.finish_reason; if (c.usage) usage = c.usage;
    }
    const speed = usage?.extra?.decode_tokens_per_s; if (speed) tell({ speed: Math.round(speed) });
    return { ...split(raw, always), end };
  } catch (e) {
    if (/lost|disposed|memory/i.test(String(e?.message))) { await unload(); tell({ status: 'error', error: plain(e) }); }
    throw e;
  } finally { if (mine === ticket) busy = false; }
}
export const stop = () => { try { engine?.interruptGenerate(); } catch { /* already finished */ } };
export const isBusy = () => busy;

export function readJson(text) {
  const t = text.replace(/```(?:json)?/g, ''); const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('no json');
  return JSON.parse(t.slice(a, b + 1));
}
