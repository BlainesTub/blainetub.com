// Everyday reading (M3a, D-275; in categories since D-324): short real-life texts (signs, labels, lists, cards).
// A category is read like a story: all its texts stay on screen, one is lit, its questions sit beside it.
// Content: content/everyday.json. Done / place are kept per text id (as before the categories), plus his place in the category.
import { EVERYDAY, EVERYDAY_CATEGORIES } from './content.js';
import { picture } from './picture.js';
import { icon } from './icons.js';
import { speak, speechAvailable } from './speech.js';
import { recordResult, recordEvent } from './stats.js';
import { getStoryIndex, setStoryIndex, getStoryDone, markStoryDone } from './progress.js';
import { getSettings } from './settings.js';
import { el, button, guardedButton, shuffle, choiceGroup, speakerButton } from './ui.js';

let ctx = null;   // { show, home, textSizeControl, showNextLater, showRatingLater } from main.js
export const setEverydayContext = c => { ctx = c; };

// ---------- where he is ----------
const docsOf = cat => EVERYDAY.filter(d => d.category === cat.id);
const placeKey = cat => `everyday-${cat.id}`;                                 // 0 = not started, 1..n = at text n, n+1 = the end
const answered = doc => getStoryIndex(doc.id) > doc.questions.length;         // every question answered in this run
const inProgress = doc => getStoryIndex(doc.id) > 0 && !answered(doc);
const settled = doc => answered(doc) || Boolean(getStoryDone(doc.id));        // nothing left he must do: answered now, or read before
const count = (n, unit) => `${n} ${unit}${n === 1 ? '' : 's'}`;
const capital = s => s[0].toUpperCase() + s.slice(1);

function resetRun(cat) {
  setStoryIndex(placeKey(cat), 0);
  docsOf(cat).forEach(d => setStoryIndex(d.id, 0));
}

// The text to open at: where he paused, else one he had begun, else the first he has not read.
function startAt(cat) {
  const docs = docsOf(cat), place = getStoryIndex(placeKey(cat));
  if (place > 0 && place <= docs.length) return place - 1;
  const begun = docs.findIndex(inProgress);
  return Math.max(0, begun >= 0 ? begun : docs.findIndex(d => !settled(d)));
}

function openCategory(cat) {
  const docs = docsOf(cat);
  if (getStoryIndex(placeKey(cat)) > docs.length || docs.every(answered)) resetRun(cat);   // he left at the end: start again
  textScreen(cat, startAt(cat));
}

// After the last question of text i: the next text not yet answered in this run, then any earlier one never read. null = the end.
function nextOpen(cat, i) {
  const docs = docsOf(cat);
  const after = docs.findIndex((d, j) => j > i && !answered(d));
  const at = after >= 0 ? after : docs.findIndex((d, j) => j !== i && !settled(d));
  return at >= 0 ? at : null;
}
const goOn = (cat, i) => { const at = nextOpen(cat, i); at === null ? endScreen(cat) : textScreen(cat, at); };

// ---------- the texts ----------
// kinds: sign (a coloured plate), label (a jar or box label), list (a paper list), card (a small printed card).
// Each line: { text, right?, head?, size?, say? }; `right` sits at the far end (a price, a time).
const firstLine = doc => (doc.lines.find(l => l.head) || doc.lines[0]).text;
const isGrid = cat => cat.unit === 'sign' || cat.unit === 'label';   // signs and labels: all full; lists and cards: only the lit one

// A pale version of a plate, for a dimmed sign: dark ink on it stays easy to read.
function pale(hex) {
  const at = i => parseInt(hex.slice(i, i + 2), 16);
  return `rgb(${[1, 3, 5].map((i, k) => Math.round(at(i) * .24 + [240, 238, 232][k] * .76)).join(',')})`;
}
function plateStyle(doc, lit) {
  const look = doc.look || {};
  if (!look.plate) return '';
  return lit ? `--plate:${look.plate};--plate-ink:${look.ink || 'var(--ink)'}` : `--plate:${pale(look.plate)}`;
}

function lineView(ln, i, { lit, source }) {
  const say = ln.say || [ln.text, ln.right].filter(Boolean).join(', ');
  let listen = '';
  if (speechAvailable && lit) {
    listen = guardedButton('listen', 'Listen', () => speak(say), 'btn-small line-listen');   // guarded: it appears where he tapped the dimmed text
    listen.setAttribute('aria-label', `Listen: ${say}`);
  } else if (speechAvailable) listen = el('span', { class: 'line-listen-room', 'aria-hidden': 'true' });   // same room, so lighting a text re-wraps nothing
  return el('span', { class: `doc-line${ln.head ? ' is-head' : ''}${ln.size ? ` size-${ln.size}` : ''}${source.includes(i) ? ' source' : ''}`, 'data-i': i },
    listen,
    el('span', { class: 'doc-text' }, ln.text),
    ln.right ? el('span', { class: 'doc-leader', 'aria-hidden': 'true' }) : '',
    ln.right ? el('span', { class: 'doc-right' }, ln.right) : '');
}

// state: 'lit' (gold ring, Listen on every line), 'dim' (pale, a tap lights it), 'small' (dimmed, heading only)
function docView(doc, state, { source = [], onTap } = {}) {
  const lit = state === 'lit';
  const attrs = { class: `doc doc-${doc.kind} doc-${state}`, 'data-doc': doc.id, style: plateStyle(doc, lit) };
  if (state === 'small') return el('button', { ...attrs, type: 'button', onclick: onTap }, el('span', { class: 'doc-text' }, firstLine(doc)));
  const inside = [
    doc.picture ? el('span', { class: 'doc-pic' }, picture([doc.picture])) : '',
    el('span', { class: 'doc-lines' }, ...doc.lines.map((ln, i) => lineView(ln, i, { lit, source: lit ? source : [] })))];
  return lit ? el('div', { ...attrs, role: 'region', 'aria-label': `${doc.title}, chosen` }, ...inside)
    : el('button', { ...attrs, type: 'button', onclick: onTap }, ...inside);
}

// The left panel. at = the lit text (null at the end: none lit).
function textsPanel(cat, at, source = []) {
  const docs = docsOf(cat), shownAt = Date.now();
  const tap = i => () => { if (Date.now() - shownAt >= 500) textScreen(cat, i); };   // a double tap cannot jump twice
  const others = (state, list) => list.map(i => docView(docs[i], state, { onTap: tap(i) }));
  const all = docs.map((d, i) => i);
  let body;
  if (isGrid(cat)) {
    body = el('div', { class: 'doc-grid' }, ...docs.map((d, i) => docView(d, i === at ? 'lit' : 'dim', { source, onTap: tap(i) })));
  } else {
    body = el('div', { class: 'doc-stack' },
      at === null ? '' : docView(docs[at], 'lit', { source }),
      el('div', { class: 'doc-others' }, ...others('small', all.filter(i => i !== at))));
  }
  return el('div', { class: 'text-panel doc-panel', tabindex: '0', 'data-category': cat.id }, body);
}

// Keep the lit text in view (large text or a small screen makes the panel scroll), and the line a question is about.
const EDGE = 32;   // the panel fades at its edges
function keepLitInView(panel) {
  const lit = panel.querySelector('.doc-lit');
  if (!lit) return;
  const bring = node => {
    const p = panel.getBoundingClientRect(), r = node.getBoundingClientRect();
    const over = r.bottom - (p.bottom - EDGE - 12), under = r.top - (p.top + EDGE);
    if (under < 0) panel.scrollTop += under;
    else if (over > 0) panel.scrollTop += Math.min(over, under);
  };
  bring(lit);
  const line = lit.querySelector('.doc-line.source');
  if (line) bring(line);
}

// ---------- the screen ----------
// Top bar, texts, task column, and an action bar where Back and Next never move or change; the middle holds the ratings.
function screen(cat, at, { meta, task, middle = '', source }) {
  const docs = docsOf(cat), n = docs.length, end = at === null;
  setStoryIndex(placeKey(cat), end ? n + 1 : at + 1);
  const old = document.querySelector('.doc-panel[data-category]');
  const top = old && old.dataset.category === cat.id ? old.scrollTop : 0;

  const back = guardedButton('back', 'Back', () => textScreen(cat, end ? n - 1 : at - 1));
  back.disabled = at === 0;
  // Next on the last text: to an earlier one still open, or to the end; off while only this text is open.
  const next = guardedButton('next', 'Next', () => (at + 1 < n ? textScreen(cat, at + 1) : goOn(cat, at)));
  next.disabled = end || (at + 1 === n && nextOpen(cat, at) === null && !settled(docs[at]));

  const panel = textsPanel(cat, at, source);
  ctx.show([
    el('div', { class: 'topbar story-top' },
      button('pause', 'Pause', () => leave(cat, end), 'btn-small'),
      el('h1', { class: 'story-title' }, cat.name),
      el('div', { class: 'story-meta' }, el('span', { class: 'cat-meta' }, ...meta.map(m => el('span', {}, m))), ctx.textSizeControl())),
    panel,
    el('div', { class: 'task-panel' }, ...task),
    el('div', { class: 'action-bar' },
      el('div', { class: 'action-slot' }, back), middle || el('div', { class: 'action-slot' }), el('div', { class: 'action-slot' }, next)),
  ], { mode: 'story-mode question-mode doc-mode cat-mode' });
  panel.scrollTop = top;
  keepLitInView(panel);
  if (window.ResizeObserver) new ResizeObserver(() => keepLitInView(panel)).observe(panel.firstElementChild);   // text size − / +
  return next;
}

function leave(cat, end) {
  if (end) resetRun(cat);
  ctx.home();
}

const note = (iconName, text) => el('div', { class: 'cat-note' }, icon(iconName), el('p', { tabindex: '-1', 'data-focus': '' }, text));

// Light text i: read it first, or carry on where its questions stopped.
function textScreen(cat, i) {
  const docs = docsOf(cat), doc = docs[i], n = doc.questions.length;
  const where = `${capital(cat.unit)} ${i + 1} of ${docs.length}`;
  if (answered(doc)) {
    screen(cat, i, { meta: [where, 'Done'], task: [note('check', `The questions for this ${cat.unit} are done.`)] });
  } else if (inProgress(doc)) {
    questionScreen(cat, i, getStoryIndex(doc.id) - 1);
  } else {
    screen(cat, i, { meta: [where, count(n, 'question')], task: [
      el('div', { class: 'cat-start' }, guardedButton('next', 'Questions', () => questionScreen(cat, i, 0), 'btn-primary')),
      note('book', `Read the ${cat.unit}. Then press Questions.`)] });
  }
}

function questionScreen(cat, i, qi) {
  const docs = docsOf(cat), doc = docs[i], q = doc.questions[qi], n = doc.questions.length;
  setStoryIndex(doc.id, qi + 1);
  const practice = Boolean(getStoryDone(doc.id));   // read before: answers are practice
  let options;
  if (q.type === 'yesno') {
    options = [['yes', 'check', 'Yes'], ['no', 'cross', 'No']].map(([value, ic, label]) => ({
      value, correct: q.answer === value, node: el('span', { class: 'answer-label' }, icon(ic), label) }));
  } else if (q.type === 'picture') {
    options = shuffle(q.options.map(o => ({ value: o, correct: o.join() === q.answer.join(), node: picture(o) })));
  } else {
    options = shuffle(q.options.map(o => ({ value: o, correct: o === q.answer, node: el('span', { class: 'answer-label' }, o) })));
  }
  let listened = false, nextText;
  const last = qi + 1 === n;
  const next = () => (last ? goOn(cat, i) : questionScreen(cat, i, qi + 1));
  const middle = el('div', { class: 'action-slot' },
    el('div', { class: 'slot-hint', 'aria-hidden': 'true' }, icon('pointer'), 'Choose an answer'));
  const { area, feedback } = choiceGroup(options, {
    label: 'Answers. Choose one.',
    cls: q.type === 'picture' ? 'choices choices-3' : `answers answers-${q.type}`,
    rightText: 'That is right.',
    onFinish: r => {
      recordResult({ story: doc.id, everyday: true, question: true, qtype: q.type, level: q.level, itemId: q.id,
        ...r, listened, ...(practice ? { practice: true } : {}) });
      // Saved now, not after the rating: Back, Next or Pause from here never asks (or records) this question again.
      setStoryIndex(doc.id, qi + 2);
      if (last) { markStoryDone(doc.id); nextText.disabled = false; }
      // A rating after each question, as in stories (owner, D-293: to gauge each question type); none when read before.
      if (practice) return ctx.showNextLater(middle, !last ? 'Next question' : nextOpen(cat, i) === null ? 'Finish' : 'Go on', next);
      ctx.showRatingLater(middle, rating => {
        recordEvent({ event: 'rating', story: doc.id, everyday: true, itemId: q.id, level: q.level, rating });
        if (middle.isConnected) next();   // he may have moved on in the moment after the tap
      });
    },
  });
  const spoken = q.type === 'word' ? `${q.text} ${q.options.slice(0, -1).join(', ')}, or ${q.options.at(-1)}?` : q.text;
  const speaker = speechAvailable ? speakerButton(() => { listened = true; speak(spoken); }) : '';
  nextText = screen(cat, i, {
    meta: [`${capital(cat.unit)} ${i + 1} of ${docs.length}`, `Question ${qi + 1} / ${n}`],
    source: getSettings().sources !== 'hide' ? (q.source || []) : [],
    middle,
    task: [
      el('div', { class: 'read-row question-card' }, speaker,
        el('p', { class: 'question-text', tabindex: '-1', 'data-focus': '' }, q.text)),
      area, feedback],
  });
}

// The end. Back still leads to the texts; Home starts the category afresh for next time.
function endScreen(cat) {
  screen(cat, null, { meta: ['Done'], task: [
    el('div', { class: 'cat-start' }, guardedButton('home', 'Home', () => leave(cat, true), 'btn-primary')),
    note('check', 'All questions done.')] });
}

// For review links (?open=everyday:<category id> in main.js): the category from its first text, or null.
export function openEveryday(kind, id) {
  const cat = kind === 'everyday' && EVERYDAY_CATEGORIES.find(c => c.id === id);
  return cat ? () => { resetRun(cat); textScreen(cat, 0); } : null;
}

// ---------- Home: one tile per category ----------
export function everydaySection() {
  if (!EVERYDAY.length) return [];
  return [
    el('h2', { class: 'section-title' }, 'Everyday reading'),
    el('p', { class: 'muted section-note' }, 'Signs, labels and short lists. The text stays on screen while you answer.'),
    el('div', { class: 'cat-row' }, ...EVERYDAY_CATEGORIES.map(categoryTile)),
  ];
}

function categoryTile(cat) {
  const docs = docsOf(cat);
  if (!docs.length) return '';
  const read = docs.filter(d => getStoryDone(d.id)).length;
  const place = getStoryIndex(placeKey(cat)), at = startAt(cat);
  const atEnd = place > docs.length || docs.every(answered);
  const started = !atEnd && (at > 0 || docs.some(d => getStoryIndex(d.id) > 0));
  return el('button', { type: 'button', class: `story-card cat-tile cat-${cat.unit}${read === docs.length ? ' is-read' : ''}`, onclick: () => openCategory(cat) },
    el('span', { class: 'story-card-title' }, cat.name, read === docs.length ? icon('check') : ''),
    el('span', { class: 'story-card-sub' }, `${count(docs.length, cat.unit)} · ${count(docs.reduce((n, d) => n + d.questions.length, 0), 'question')}`),
    el('span', { class: 'cat-chips', 'aria-hidden': 'true' }, ...docs.map(d => {
      const look = d.look || {};
      return el('span', { class: 'cat-chip', style: look.chip ? `background:${look.chip}` : look.plate ? `background:${look.plate};color:${look.ink}` : '' }, firstLine(d));
    })),
    started ? el('span', { class: 'cat-place' }, `${capital(cat.unit)} ${at + 1} of ${docs.length}`) : '');
}
