// The learner's own notes, plus reading text from photos, PDFs and text files.
import * as db from './db.js';
import { state } from './store.js';
import { esc } from './md.js';
import { actions, routes, changes, go, render, btn, icon, $, sheet, toast, ask, plural, download, pick } from './ui.js';

const MAX = 200000;
export async function readPdf(file, say) {
  const pdf = await import('../lib/pdf/pdf.min.mjs');
  pdf.GlobalWorkerOptions.workerSrc = new URL('../lib/pdf/pdf.worker.min.mjs', import.meta.url).href;
  const job = pdf.getDocument({ data: await file.arrayBuffer(), cMapUrl: new URL('../lib/pdf/cmaps/', import.meta.url).href, cMapPacked: true, isEvalSupported: false });
  const doc = await job.promise;
  const pages = [];
  for (let i = 1; i <= Math.min(doc.numPages, 200); i++) {
    say?.(`Reading page ${i} of ${doc.numPages}…`);
    const c = await (await doc.getPage(i)).getTextContent(); let s = '', y = null;
    for (const it of c.items) { if (!('str' in it)) continue; if (y !== null && Math.abs(it.transform[5] - y) > 14) s += '\n'; s += it.str + (it.hasEOL ? '\n' : ''); y = it.transform[5]; }
    pages.push(s.trim());
  }
  await job.destroy(); return pages.join('\n\n').trim();
}
export async function readPhoto(file, lang, say) {
  const T = (await import('../lib/ocr/tesseract.esm.min.js')).default; const at = (p) => new URL(`../lib/ocr/${p}`, import.meta.url).href;
  const w = await T.createWorker(lang === 'eng' ? 'eng' : ['eng', lang], 1, { workerPath: at('worker.min.js'), corePath: at(''), langPath: at('').replace(/\/$/, ''), workerBlobURL: false, logger: (m) => say?.(m.status === 'recognizing text' ? `Reading the photo: ${Math.round(m.progress * 100)}%` : 'Getting ready to read…') });
  try { return (await w.recognize(await shrink(file))).data.text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(); } finally { await w.terminate(); }
}
async function shrink(file) {
  const im = await createImageBitmap(file, { imageOrientation: 'from-image' }); const k = Math.min(1, 2200 / Math.max(im.width, im.height));
  const c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c;
}
// Opens a sheet that turns a photo into text the learner can correct first.
export function photoSheet(use, label = 'Use this text') {
  const start = /zh/.test(state.opts?.lang) || state.lang === 'zh' ? 'chi_sim' : /ja/.test(state.opts?.lang) || state.lang === 'ja' ? 'jpn' : 'eng';
  const d = sheet('Read a photo', `<p>Take a clear, straight photo of printed text. Handwriting and complicated maths often come out wrong, so check the result.</p><div class="fields"><label>Language in the photo ${pick('ocr', { eng: 'English', chi_sim: 'Chinese and English', jpn: 'Japanese and English' }, start)}</label><label class="b main file">${icon('photo')}<span>Choose a photo</span><input type="file" accept="image/*" id="photo"></label></div><p id="ocr-say" role="status"></p><div id="ocr-out"></div>`);
  $('#photo', d).onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return; const say = (s) => { const x = $('#ocr-say'); if (x) x.textContent = s; };
    try { say('Getting ready to read…'); const text = await readPhoto(f, $('[name=ocr]', d).value, say); if (!d.open) return;
      if (!text) { say('No text was found. Try a closer photo with more light.'); return; }
      say('Check the text and correct any mistakes.'); $('#ocr-out').innerHTML = `<textarea id="ocr-text" rows="8" aria-label="Text from the photo">${esc(text)}</textarea><div class="row end"><button type="button" class="b main" id="ocr-use">${label}</button></div>`;
      $('#ocr-use').onclick = () => { const v = $('#ocr-text').value.trim(); d.close(); use(v); };
    } catch (x) { console.error(x); say('This photo could not be read. Try a JPG or PNG image. The first use needs the internet.'); }
  };
}
export const saveNote = async (title, text) => { const n = { id: db.uid(), title: title.trim().slice(0, 120) || 'Untitled note', text: text.slice(0, MAX), at: Date.now() }; await db.put('notes', n); return n; };

routes.notes = { title: 'My notes', nav: 'learn', async view() {
  const ns = await db.all('notes');
  return `<h1 tabindex="-1">My notes</h1><p class="lead">Add your class notes and the tutor can use them to explain, summarise and quiz you. They stay on this device.</p>
  <div class="row">${btn('Write a note', 'note-new', { k: 'main', i: 'plus' })}<label class="b file">${icon('notes')}<span>Add a PDF or text file</span><input type="file" accept=".pdf,.txt,.md,.csv,text/plain,application/pdf" data-change="note-file" multiple></label>${btn('From a photo', 'note-photo', { i: 'photo' })}</div><p id="note-say" role="status"></p>
  ${ns.length ? `<ul class="list">${ns.map((n) => `<li><a href="#/note/${esc(n.id)}"><span>${esc(n.title)}</span><small>${plural(Math.ceil(n.text.length / 1000), 'thousand character', 'thousand characters')}</small></a></li>`).join('')}</ul>` : '<p class="empty">You have no notes yet. Add one to start.</p>'}`;
} };
actions['note-new'] = async () => go(`#/note/${(await saveNote('New note', '')).id}`);
actions['note-photo'] = () => photoSheet(async (t) => go(`#/note/${(await saveNote('Note from a photo', t)).id}`), 'Save as a note');
changes['note-file'] = async (el) => {
  const say = (s) => { const x = $('#note-say'); if (x) x.textContent = s; }; let last = null;
  for (const f of [...el.files]) {
    try {
      if (f.size > 40e6) throw new Error('big');
      const text = /\.pdf$/i.test(f.name) || f.type === 'application/pdf' ? await readPdf(f, say) : await f.text();
      if (text.replace(/\s/g, '').length < 10) { say(`${f.name} has no text to read. If it is a scan, take photos of the pages instead.`); last = null; return; }
      last = await saveNote(f.name.replace(/\.\w+$/, ''), text); if (text.length > MAX) toast('That file is very long, so only the first part was kept.');
    } catch (e) { console.error(e); say(`${f.name} could not be opened. ${e.message === 'big' ? 'It is larger than 40 MB.' : 'It may be damaged or locked with a password.'}`); return; }
  }
  if (last) el.files.length > 1 ? render() : go(`#/note/${last.id}`);
};
let now = null;
routes.note = { title: 'Note', nav: 'learn', async view(id) {
  now = await db.get('notes', id); if (!now) { go('#/notes'); return null; }
  return `<a class="up" href="#/notes">${icon('back')}My notes</a><h1 tabindex="-1" class="sr">Edit note</h1><input class="title" id="n-title" aria-label="Title" value="${esc(now.title)}" maxlength="120">
  <div class="row">${btn('Summarise', 'note-use', { v: 'summary' })}${btn('Quiz me', 'note-use', { v: 'quiz' })}${btn('Make flashcards', 'note-use', { v: 'cards' })}${btn('Mind map', 'note-use', { v: 'map' })}${btn('Ask about it', 'note-use', { v: 'explain' })}</div>
  <textarea class="paper ruled" id="n-text" rows="18" aria-label="Note text" placeholder="Type or paste your notes here">${esc(now.text)}</textarea><div class="row between"><small id="n-saved" role="status">Saved</small><div class="row">${btn('Download', 'note-down')}${btn('Delete', 'note-del', { k: 'quiet-danger' })}</div></div>`;
}, after() {
  let t; const save = async () => { Object.assign(now, { title: $('#n-title').value.trim() || 'Untitled note', text: $('#n-text').value.slice(0, MAX), at: Date.now() }); await db.put('notes', now); const s = $('#n-saved'); if (s) s.textContent = 'Saved'; };
  if (!now) return; for (const s of ['#n-title', '#n-text']) { $(s).oninput = () => { $('#n-saved').textContent = 'Saving…'; clearTimeout(t); t = setTimeout(save, 400); }; $(s).onchange = () => { clearTimeout(t); save(); }; }
} };
actions['note-down'] = () => download(`${now.title.replace(/[^\p{L}\p{N} _-]/gu, '')}.txt`, now.text);
actions['note-del'] = async () => { if (await ask('Delete this note?', 'You cannot get it back.', 'Delete', true)) { await db.del('notes', now.id); go('#/notes'); toast('Note deleted.'); } };
