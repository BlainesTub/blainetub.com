// Everyday reading (M3a, D-275): short real-life texts (signs, labels, short lists) that stay on
// screen while he answers. Listen per line, text size − / + as in stories. Content: content/everyday.json.
import { EVERYDAY } from './content.js';
import { picture } from './picture.js';
import { icon } from './icons.js';
import { speak, speechAvailable } from './speech.js';
import { recordResult, recordEvent } from './stats.js';
import { getStoryIndex, setStoryIndex, getStoryDone, markStoryDone } from './progress.js';
import { getSettings } from './settings.js';
import { el, button, guardedButton, shuffle, choiceGroup, speakerButton } from './ui.js';

let ctx = null;   // { show, home, textSizeControl, showNextLater, showRatingLater } from main.js
export const setEverydayContext = c => { ctx = c; };

export const BANDS = [
  { id: 'E1', name: 'Signs and labels', note: 'one or two lines' },
  { id: 'E2', name: 'Short lists', note: 'a menu, a list, a schedule, a card' },
];

// Where a document stands: 0 = not started, 1..n = at question n, n+1 = done screen.
function docState(doc) {
  const n = doc.questions.length;
  const at = Math.min(getStoryIndex(doc.id), n + 1);
  const done = Boolean(getStoryDone(doc.id));
  const label = at > 0 && at <= n ? `Question ${at} of ${n}` : done ? 'Read' : '';
  return { at, done, label, started: at > 0 && at <= n };
}

// The document itself. kinds: sign (a coloured plate), label (a jar or box label), list (a paper list),
// card (a small printed card). Each line: { text, right?, head?, size?, say? }; `right` sits at the far end
// (a price, a time). Every line has its own Listen button.
function docView(doc, { source = [] } = {}) {
  const lines = doc.lines.map((ln, i) => {
    const say = ln.say || [ln.text, ln.right].filter(Boolean).join(', ');
    const sp = speechAvailable ? button('listen', 'Listen', () => speak(say), 'btn-small line-listen') : '';
    if (sp) sp.setAttribute('aria-label', `Listen: ${say}`);
    return el('div', { class: `doc-line${ln.head ? ' is-head' : ''}${ln.size ? ` size-${ln.size}` : ''}${source.includes(i) ? ' source' : ''}`,
      'data-i': i },
      sp,
      el('span', { class: 'doc-text' }, ln.text),
      ln.right ? el('span', { class: 'doc-leader', 'aria-hidden': 'true' }) : '',
      ln.right ? el('span', { class: 'doc-right' }, ln.right) : '');
  });
  const look = doc.look || {};
  return el('div', { class: `doc doc-${doc.kind}`, role: 'region', 'aria-label': doc.title,
    style: [look.plate && `--plate:${look.plate}`, look.ink && `--plate-ink:${look.ink}`].filter(Boolean).join(';') },
    doc.picture ? el('div', { class: 'doc-pic' }, picture([doc.picture])) : '',
    el('div', { class: 'doc-lines' }, ...lines));
}

function topbar(doc, meta) {
  return el('div', { class: 'topbar story-top' },
    button('pause', 'Pause', () => ctx.home(), 'btn-small'),
    el('h1', { class: 'story-title' }, doc.title),
    el('div', { class: 'story-meta' }, el('span', {}, meta), ctx.textSizeControl()));
}

export function everydayScreen(doc, at = docState(doc).at) {
  const n = doc.questions.length;
  if (at > n) return doneScreen(doc);
  if (at > 0) return questionScreen(doc, at - 1);
  // First: the document alone. He reads it, may listen, then goes on to the questions.
  const actions = el('div', { class: 'action-slot' },
    guardedButton('next', 'Questions', () => questionScreen(doc, 0), 'btn-primary'));
  ctx.show([
    topbar(doc, `${n} questions`),
    el('div', { class: 'text-panel doc-panel', tabindex: '0' }, docView(doc)),
    el('div', { class: 'task-panel' },
      el('div', { class: 'placeholder' }, icon('book'), el('span', { tabindex: '-1', 'data-focus': '' }, 'Read it. Then press Questions.'))),
    el('div', { class: 'action-bar' }, el('div', { class: 'action-slot' }), actions),
  ], { mode: 'story-mode doc-mode' });
}

function questionScreen(doc, qi) {
  const q = doc.questions[qi], n = doc.questions.length;
  setStoryIndex(doc.id, qi + 1);
  const practice = Boolean(getStoryDone(doc.id));   // read before: answers are practice
  const settings = getSettings();
  let options;
  if (q.type === 'yesno') {
    options = [['yes', 'check', 'Yes'], ['no', 'cross', 'No']].map(([value, ic, label]) => ({
      value, correct: q.answer === value, node: el('span', { class: 'answer-label' }, icon(ic), label) }));
  } else if (q.type === 'picture') {
    options = shuffle(q.options.map(o => ({ value: o, correct: o.join() === q.answer.join(), node: picture(o) })));
  } else {
    options = shuffle(q.options.map(o => ({ value: o, correct: o === q.answer, node: el('span', { class: 'answer-label' }, o) })));
  }
  let listened = false;
  const next = () => (qi + 1 < n ? questionScreen(doc, qi + 1) : finish(doc));
  const actions = el('div', { class: 'action-slot' },
    el('div', { class: 'slot-hint', 'aria-hidden': 'true' }, icon('pointer'), 'Choose an answer'));
  const { area, feedback } = choiceGroup(options, {
    label: 'Answers. Choose one.',
    cls: q.type === 'picture' ? 'choices choices-3' : `answers answers-${q.type}`,
    rightText: 'That is right.',
    onFinish: r => {
      recordResult({ story: doc.id, everyday: true, question: true, qtype: q.type, level: q.level, itemId: q.id,
        ...r, listened, ...(practice ? { practice: true } : {}) });
      setStoryIndex(doc.id, qi + 2);
      // A rating after each question, as in stories (owner, D-293: to gauge each question type); none when read before.
      if (practice) return ctx.showNextLater(actions, qi + 1 < n ? 'Next' : 'Finish', next);
      ctx.showRatingLater(actions, rating => {
        recordEvent({ event: 'rating', story: doc.id, everyday: true, itemId: q.id, level: q.level, rating });
        next();
      });
    },
  });
  const spoken = q.type === 'word' ? `${q.text} ${q.options.slice(0, -1).join(', ')}, or ${q.options.at(-1)}?` : q.text;
  const speaker = speechAvailable ? speakerButton(() => { listened = true; speak(spoken); }) : '';
  ctx.show([
    topbar(doc, `Question ${qi + 1} / ${n}`),
    el('div', { class: 'text-panel doc-panel', tabindex: '0' }, docView(doc, { source: settings.sources !== 'hide' ? (q.source || []) : [] })),
    el('div', { class: 'task-panel' },
      el('div', { class: 'read-row question-card' }, speaker,
        el('p', { class: 'question-text', tabindex: '-1', 'data-focus': '' }, q.text)),
      area, feedback),
    el('div', { class: 'action-bar' }, el('div', { class: 'action-slot' }), actions),
  ], { mode: 'story-mode question-mode doc-mode' });
}

function finish(doc) {
  markStoryDone(doc.id);
  setStoryIndex(doc.id, doc.questions.length + 1);
  doneScreen(doc);
}

// The end: Home or the next text (the ratings came after each question).
function doneScreen(doc) {
  const nextDoc = nextDocument(doc);
  const actions = el('div', { class: 'action-slot' });
  const go = () => { setStoryIndex(doc.id, 0); nextDoc ? everydayScreen(nextDoc, 0) : ctx.home(); };
  ctx.show([
    topbar(doc, 'Done'),
    el('div', { class: 'text-panel doc-panel', tabindex: '0' }, docView(doc)),
    el('div', { class: 'task-panel' },
      el('div', { class: 'placeholder' }, icon('check'),
        el('span', { tabindex: '-1', 'data-focus': '' }, 'All questions done.'))),
    el('div', { class: 'action-bar' },
      el('div', { class: 'action-slot' }, button('home', 'Home', () => { setStoryIndex(doc.id, 0); ctx.home(); })), actions),
  ], { mode: 'story-mode doc-mode' });
  actions.append(guardedButton('next', nextDoc ? 'Next text' : 'Home', go, 'btn-primary'));
}

export function nextDocument(after = null) {
  const all = EVERYDAY;
  const start = after ? all.indexOf(after) + 1 : 0;
  const order = [...all.slice(start), ...all.slice(0, start)].filter(d => d !== after);
  return order.find(d => !getStoryDone(d.id)) || null;
}

// Home: one row of small cards per band. Each card shows the document's first line in its own look.
export function everydaySection() {
  if (!EVERYDAY.length) return [];
  return [
    el('h2', { class: 'section-title' }, 'Everyday reading'),
    el('p', { class: 'muted section-note' }, 'Signs, labels and short lists. The text stays on screen while you answer.'),
    ...BANDS.map(b => {
      const docs = EVERYDAY.filter(d => d.band === b.id);
      if (!docs.length) return '';
      return el('section', { class: 'doc-band', 'aria-label': b.name },
        el('h3', { class: 'sub-title' }, b.name, el('span', { class: 'band-range' }, b.note)),
        el('div', { class: 'doc-row' }, ...docs.map(docCard)));
    }),
  ];
}

function docCard(doc) {
  const st = docState(doc);
  const look = doc.look || {};
  const first = doc.lines.find(l => l.head) || doc.lines[0];
  return el('button', { type: 'button', class: `story-card doc-tile${st.done ? ' is-read' : ''}`, onclick: () => everydayScreen(doc) },
    el('span', { class: `doc-thumb doc-${doc.kind}`, 'aria-hidden': 'true',
      style: [look.plate && `--plate:${look.plate}`, look.ink && `--plate-ink:${look.ink}`].filter(Boolean).join(';') }, first.text),
    el('span', { class: 'story-card-body' },
      el('span', { class: 'story-card-title' }, doc.title, st.done ? icon('check') : ''),
      st.label ? el('span', { class: 'story-card-sub' }, st.label) : ''));
}
