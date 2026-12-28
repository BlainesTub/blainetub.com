// Small talk review (owner, D-320: "a better way to review them than a json file"): every talk as a chat on one page.
// Click any line to change it, or leave a note; "Copy my changes" makes the text to paste to Claude.
// Nothing here changes the app: drafts stay in this browser until they are cleared.
import { SMALLTALK, ITEMS } from './content.js';
import { picture } from './picture.js';
import { TALK_LEVELS } from './smalltalk.js';

const KEY = 'talks-review:v2';
let draft = {};
try { draft = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* storage blocked */ }
const root = document.getElementById('review');
const h = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const where = new Map();   // key -> { talk, was }

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(draft)); } catch { /* storage blocked */ }
  const n = Object.keys(draft).length;
  count.textContent = n ? `${n} change${n > 1 ? 's' : ''} or note${n > 1 ? 's' : ''}` : 'No changes yet';
  copy.disabled = clear.disabled = !n;
}

function say(key, talk, text, cls = '') {
  where.set(key, { talk, was: text });
  if (key in draft && draft[key].of !== text) delete draft[key];   // the line was rewritten since: an old change no longer applies
  const was = h('div', { className: 'was' });
  const box = h('div', { className: `say ${cls}`, spellcheck: true }, draft[key]?.t ?? text);
  box.setAttribute('contenteditable', 'plaintext-only');
  if (box.contentEditable !== 'plaintext-only') box.setAttribute('contenteditable', 'true');   // older browsers
  box.setAttribute('role', 'textbox');
  const mark = () => {
    const on = key in draft;
    box.classList.toggle('changed', on);
    was.textContent = on ? `was: ${text}` : '';
  };
  box.addEventListener('input', () => {
    const t = box.textContent.trim();
    if (!t || t === text) delete draft[key]; else draft[key] = { t, of: text };
    mark(); save();
  });
  box.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); box.blur(); } });
  box.addEventListener('blur', () => { if (!box.textContent.trim()) box.textContent = text; });
  mark();
  return [box, was];
}

function talkCard(sc) {
  const body = h('div', {}, h('h3', {}, sc.title, h('small', {}, TALK_LEVELS[sc.level]),
    h('a', { href: `./?open=talk:${sc.id}`, target: '_blank' }, 'Try it in the app'),
    h('a', { href: `./?open=lines:${sc.id}`, target: '_blank' }, 'My lines')));
  for (const ln of sc.lines) {
    const k = `${sc.id}:${ln.id}`, you = ln.who === 'you';
    const row = h('div', { className: `row${you ? ' you' : ''}` }, h('div', { className: 'who' }, you ? 'You' : ln.who), ...say(k, sc.title, ln.text));
    if (ln.plain) row.append(h('div', { className: 'or' }, 'if About me is empty:'), ...say(`${k}:plain`, sc.title, ln.plain));
    if (ln.choose) row.append(
      h('div', { className: 'or' }, 'doesn’t fit:', ...ln.choose.wrong.flatMap((w, i) => say(`${k}:wrong${i + 1}`, sc.title, w, 'bad'))));
    body.append(row);
  }
  const nk = `${sc.id}:note`;
  where.set(nk, { talk: sc.title });
  const note = h('textarea', { rows: 1, placeholder: 'A note on this talk', value: draft[nk] || '' });
  note.setAttribute('aria-label', `A note on ${sc.title}`);
  note.addEventListener('input', () => { if (note.value.trim()) draft[nk] = note.value.trim(); else delete draft[nk]; save(); });
  body.append(note);
  const id = `${sc.id}-cover`, cover = h('div', { className: 'cover' });
  if (ITEMS[id]) cover.append(picture([id]));
  return h('section', { className: 'chat', id: sc.id }, cover, body);
}

const asText = () => ['# Small talk review', '', 'Apply these in content/smalltalk.json, then show me the page again.', '',
  ...[...where].filter(([k]) => k in draft).map(([k, w]) => (k.endsWith(':note')
    ? `- ${w.talk} (${k.split(':')[0]}), note: ${draft[k]}`
    : `- ${w.talk} (${k}): “${w.was}” → “${draft[k].t}”`))].join('\n');

const count = h('span', { id: 'count' });
const copy = h('button', { className: 'btn btn-primary', type: 'button', onclick: async () => {
  const text = asText();
  try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied. Paste it to Claude'; } catch {
    if (!document.getElementById('out')) bar.append(h('textarea', { id: 'out', readOnly: true }));
    const out = document.getElementById('out'); out.value = text; out.select();
  }
  setTimeout(() => { copy.textContent = 'Copy my changes'; }, 3000);
} }, 'Copy my changes');
const clear = h('button', { className: 'btn', type: 'button', onclick: () => {
  if (confirm('Clear all your changes and notes on this page?')) { draft = {}; save(); location.reload(); }
} }, 'Clear');
const bar = h('div', { className: 'copy-bar' }, count, copy, clear);

root.append(h('h1', {}, 'Small talk review'),
  h('p', {}, 'Every talk as he reads it. Click any line to change the words, or leave a note under a talk. Then press Copy my changes and paste it to Claude. Nothing changes in the app until then.'),
  h('nav', { className: 'toc' }, ...SMALLTALK.places.map(p => h('a', { href: `#${p.id}` }, p.name))));
for (const p of SMALLTALK.places)
  root.append(h('h2', { id: p.id }, p.name), ...SMALLTALK.scripts.filter(s => s.place === p.id).map(talkCard));
root.append(bar);
save();
if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
