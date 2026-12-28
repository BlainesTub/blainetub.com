// Small talk (M3c, D-315): short everyday conversations read one line at a time, like a text thread.
// The other person on the left, You on the right. At a few of his lines he first picks what he could say
// from 3 replies (one fits; first try counts, like a question). After the right one he, or a helper, may type another
// phrase he would rather say: it is saved and is the right reply from then on (D-325). "Your turn": his lines stay hidden until he
// taps Show my line (he says it his way first; never scored, never recorded).
// Content: content/smalltalk.json (format: docs/specs/2026-12-27-m3c-small-talk.md).
import { SMALLTALK, ITEMS } from './content.js';
import { picture } from './picture.js';
import { icon } from './icons.js';
import { speak, speechAvailable } from './speech.js';
import { recordResult, recordEvent } from './stats.js';
import { getStoryIndex, setStoryIndex, getStoryDone, markStoryDone } from './progress.js';
import { getSettings, setSetting, dataKey } from './settings.js';
import { el, button, guardedButton, shuffle, choiceGroup } from './ui.js';

let ctx = null;   // { show, home, textSizeControl, showRatingLater } from main.js
export const setSmalltalkContext = c => { ctx = c; };

// ---------- About me (owner: "Own answers: Sure"): his own answers, on this device only ----------
export const ABOUT = [
  ['name', 'What he likes to be called', 'Bob'],
  ['town', 'Where he lives', 'Dayton'],
  ['hobby', 'Something he likes', 'fishing'],
  ['team', 'His team', 'the Reds'],
];
const about = () => getSettings().about || {};
// A line with {fields}: filled from About me; if a field is empty, the plain line instead.
export function fill(line) {
  const a = about();
  let missing = false;
  const text = line.text.replace(/\{(\w+)\}/g, (_, k) => {
    const v = (a[k] || '').trim();
    if (!v) missing = true;
    return v;
  });
  return missing ? (line.plain || line.text.replace(/\{\w+\}/g, '…')) : text;
}

// ---------- his own wording (owner, D-322, D-325): typed after a right reply, or in "My lines"; on this device ----------
// Kept like About me, for both profiles: a helper can set it up.
const lineKey = (sc, ln) => `${sc.id}:${ln.id}`;
// `of` = the line it replaces: if we rewrite that line later, an old phrase no longer covers the new one.
const myLine = (sc, ln) => {
  const mine = (getSettings().myLines || {})[lineKey(sc, ln)];
  return mine?.t && mine.of === ln.text ? mine.t : fill(ln);
};
function setMyLine(sc, ln, text) {
  const all = { ...(getSettings().myLines || {}) }, t = text.trim();
  if (!t || t === fill(ln)) delete all[lineKey(sc, ln)]; else all[lineKey(sc, ln)] = { t, of: ln.text };
  setSetting('myLines', all);
}

// The choices already answered in this read, so Back and Next don't ask them twice.
const saidKey = sc => dataKey(`said:${sc.id}`);
const saidIn = sc => { try { return JSON.parse(localStorage.getItem(saidKey(sc))) || {}; } catch { return {}; } };
const setSaid = (sc, said) => { try { localStorage.setItem(saidKey(sc), JSON.stringify(said)); } catch { /* storage blocked */ } };

export function aboutMeRow() {
  const a = about();
  const inputs = ABOUT.map(([k, label, ex]) => {
    const input = el('input', { type: 'text', class: 'about-input', id: `about-${k}`, value: a[k] || '',
      placeholder: `e.g. ${ex}`, autocomplete: 'off' });
    input.addEventListener('change', () => setSetting('about', { ...about(), [k]: input.value.trim() }));
    return el('label', { class: 'about-field', for: `about-${k}` }, el('span', { class: 'about-label' }, label), input);
  });
  return el('div', { class: 'toggle-row about-row', role: 'group', 'aria-label': 'About me' },
    el('span', {}, 'About me (Small talk)',
      el('span', { class: 'toggle-hint' }, 'His own answers, used in the Small talk lines ("I live in …"). Stays on this device. Leave a box empty for a plain line.')),
    el('div', { class: 'about-fields' }, ...inputs));
}

// ---------- state ----------
// at = the current line (0..n-1); n = done. Stored like a story's place.
function scriptState(sc) {
  const n = sc.lines.length;
  const at = Math.min(getStoryIndex(sc.id), n);
  const done = Boolean(getStoryDone(sc.id));
  return { at, done, started: at > 0 && at < n, label: at > 0 && at < n ? `Line ${at + 1} of ${n}` : done ? 'Read' : '' };
}
const placeOf = sc => SMALLTALK.places.find(p => p.id === sc.place) || { id: sc.place, name: sc.place };
const scriptsOf = place => SMALLTALK.scripts.filter(s => s.place === place.id);
const coverId = sc => sc.cover || `${sc.id}-cover`;

function coverPic(sc) {
  if (!ITEMS[coverId(sc)]) return '';
  try { const p = picture([coverId(sc)]); p.setAttribute('aria-hidden', 'true'); return p; } catch { return ''; }
}

// ---------- the thread ----------
// shown: lines 0..at; `hide` = his line at `at` is not shown yet (a choice, or Your turn).
function threadView(sc, at, { hide = false, turn = false } = {}) {
  const rows = sc.lines.slice(0, at + 1).map((ln, i) => {
    const you = ln.who === 'you';
    const text = you ? myLine(sc, ln) : fill(ln);
    const hidden = you && i === at && hide;
    const sp = speechAvailable && !hidden ? button('listen', 'Listen', () => speak(text), 'btn-small line-listen') : '';
    if (sp) sp.setAttribute('aria-label', `Listen: ${text}`);
    return el('div', { class: `talk-line ${you ? 'is-you' : 'is-them'}${i === at ? ' current arrive' : ''}`, 'data-i': i },
      el('span', { class: 'talk-who' }, you ? 'You' : ln.who),
      el('div', { class: 'talk-bubble' },
        hidden ? el('span', { class: 'talk-text talk-hidden' }, turn ? 'Your turn' : 'What could you say?')
               : el('span', { class: 'talk-text' }, text),
        sp));
  });
  const pic = coverPic(sc);
  return el('div', { class: 'talk', role: 'log', 'aria-label': sc.title },
    pic ? el('div', { class: 'talk-pic' }, pic) : '', ...rows);
}

function topbar(sc, meta) {
  return el('div', { class: 'topbar story-top' },
    button('pause', 'Pause', () => placeScreen(placeOf(sc)), 'btn-small'),
    el('h1', { class: 'story-title' }, sc.title),
    el('div', { class: 'story-meta' }, el('span', {}, meta), ctx.textSizeControl()));
}

// Keep the newest line in view (the thread grows downward).
function scrollToCurrent() {
  requestAnimationFrame(() => {
    const panel = document.querySelector('.talk-panel'), cur = panel?.querySelector('.talk-line.current');
    if (panel && cur) panel.scrollTop = Math.max(0, cur.offsetTop + cur.offsetHeight - panel.clientHeight + 24);
  });
}

// Start (or go on with) a talk. A fresh start asks every choice again.
function openScript(sc, mode = 'read') {
  if (mode === 'turn') return scriptScreen(sc, 0, 'turn');
  const { at, started } = scriptState(sc);
  if (!started) setSaid(sc, {});
  scriptScreen(sc, started ? at : 0, 'read');
}

// One screen per line. mode: 'read' (choices at the marked lines) or 'turn' (his lines hidden until Show).
export function scriptScreen(sc, at = scriptState(sc).at, mode = 'read', shown = false) {
  const n = sc.lines.length;
  if (at >= n) return doneScreen(sc, mode);
  if (mode === 'read') setStoryIndex(sc.id, at);
  const ln = sc.lines[at];
  const you = ln.who === 'you';
  const choose = mode === 'read' && you && ln.choose && !shown && !saidIn(sc)[ln.id];   // answered already: not asked twice
  const hideTurn = mode === 'turn' && you && !shown;
  const left = el('div', { class: 'action-slot' },
    at > 0 ? button('back', 'Back', () => scriptScreen(sc, at - 1, mode, true), 'btn-small') : '');
  const actions = el('div', { class: 'action-slot' });
  const go = () => scriptScreen(sc, at + 1, mode);
  let task;
  if (choose) {
    task = replyTask(sc, ln, at, actions);
  } else if (hideTurn) {
    task = [el('div', { class: 'placeholder' }, icon('person'),
      el('span', { tabindex: '-1', 'data-focus': '' }, 'Say it your way. Then tap Show my line.'))];
    actions.append(button('eye', 'Show my line', () => {
      recordEvent({ event: 'turn-show', smalltalk: true, story: sc.id, itemId: `${sc.id}:${ln.id}` });
      scriptScreen(sc, at, mode, true);
    }, 'btn-primary'));
  } else {
    task = [el('div', { class: 'placeholder' }, icon('chat'),
      el('span', { tabindex: '-1', 'data-focus': '' }, at + 1 < n ? 'Read it. Then press Next.' : 'The last line. Press Finish.'))];
    // On the left, where Back comes later: under the text it lay over Next on a small iPad (owner, D-346)
    if (at === 0) left.append(button('edit', 'My lines', () => linesScreen(sc, () => scriptScreen(sc, 0, mode)), 'btn-small'));
    actions.append(guardedButton('next', at + 1 < n ? 'Next' : 'Finish', go, 'btn-primary'));
  }
  ctx.show([
    topbar(sc, mode === 'turn' ? 'Your turn' : `${placeOf(sc).name}`),
    el('div', { class: 'text-panel talk-panel', tabindex: '0' }, threadView(sc, at, { hide: choose || hideTurn, turn: hideTurn })),
    el('div', { class: 'task-panel' }, ...task),
    el('div', { class: 'action-bar' }, left, actions),
  ], { mode: 'story-mode doc-mode talk-mode' });
  scrollToCurrent();
}

// "What could you say?": his line and the two that don't fit, shuffled. First try counts (D-289 rules: practice on a re-read).
function replyTask(sc, ln, at, actions) {
  const practice = Boolean(getStoryDone(sc.id));
  const right = myLine(sc, ln);
  const options = shuffle([right, ...ln.choose.wrong.filter(w => w !== right)].map(t => ({ value: t, correct: t === right, say: t,
    node: el('span', { class: 'answer-label' }, t) })));
  const showThread = () => {
    const panel = document.querySelector('.talk-panel');
    if (panel && actions.isConnected) { panel.replaceChildren(threadView(sc, at)); scrollToCurrent(); }
  };
  const after = el('div', { class: 'talk-after' });   // empty until he has answered
  let listened = false;
  const prev = sc.lines[at - 1];
  const { area, feedback } = choiceGroup(options, {
    label: 'Replies. Choose one.',
    cls: 'answers answers-word answers-talk',
    rightText: 'That fits.',
    onListen: () => { listened = true; },
    onFinish: r => {
      recordResult({ smalltalk: true, story: sc.id, place: sc.place, talkLevel: sc.level, kind: ln.kind, itemId: `${sc.id}:${ln.id}`,
        ...r, listened, ...(practice ? { practice: true } : {}) });
      setSaid(sc, { ...saidIn(sc), [ln.id]: 1 });
      showThread();
      after.append(...ownPhrase(sc, ln, showThread));
      after.scrollIntoView({ block: 'nearest' });
      setTimeout(() => {
        if (!actions.isConnected) return;
        const b = guardedButton('next', at + 1 < sc.lines.length ? 'Next' : 'Finish', () => scriptScreen(sc, at + 1, 'read'), 'btn-primary');
        actions.replaceChildren(b);
        if (!after.contains(document.activeElement)) b.focus();
      }, 400);
    },
  });
  const cue = prev ? fill(prev) : '';
  const speaker = speechAvailable ? button('listen', 'Listen', () => {
    listened = true; speak(`${cue && prev.who !== 'you' ? `${prev.who}: ${cue} ` : ''}What could you say?`);
  }, 'speaker') : '';
  actions.append(el('div', { class: 'slot-hint', 'aria-hidden': 'true' }, icon('pointer'), 'Choose a reply'));
  // The question scrolls on its own if it gets tall (largest text, portrait), so nothing covers Back and Next.
  return [el('div', { class: 'talk-task' },
    el('div', { class: 'read-row question-card arrive' }, speaker,
      el('p', { class: 'question-text', tabindex: '-1', 'data-focus': '' }, 'What could you say?')),
    cue && prev.who !== 'you' ? el('p', { class: 'talk-cue muted' }, `${prev.who}: “${cue}”`) : '',
    area, after), feedback];
}

// After the right reply: "Would you rather say something else?" A box to type his own phrase, often with a helper.
// Saved as his line, shown in the talk at once. Never scored; leaving it alone is simply Next.
function ownPhrase(sc, ln, onChange) {
  const box = el('div', { class: 'talk-own' });
  const ask = () => box.replaceChildren(
    el('p', { class: 'talk-own-ask' }, 'Would you rather say something else?'),
    button('edit', 'Type it', type, 'talk-own-type'));
  const type = () => {
    const input = el('textarea', { class: 'talk-own-input', 'aria-label': 'What would you rather say?', rows: 2, enterkeyhint: 'done' });
    input.value = myLine(sc, ln);
    const start = myLine(sc, ln);
    const keep = () => {          // also when he leaves the box without Save (straight to Next)
      const before = myLine(sc, ln);
      setMyLine(sc, ln, input.value.replace(/\s+/g, ' '));   // an empty box brings the original line back
      if (myLine(sc, ln) === before) return;
      recordEvent({ event: 'own-phrase', smalltalk: true, story: sc.id, itemId: `${sc.id}:${ln.id}` });
      onChange();
    };
    const save = () => {
      keep();
      box.replaceChildren(
        el('p', { class: 'talk-own-ask', role: 'status' }, icon('check'), myLine(sc, ln) !== start ? 'Saved. You can say that.' : 'Kept as it was.'),
        button('edit', 'Change it', type, 'talk-own-type'));
    };
    input.addEventListener('change', keep);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); save(); } });
    box.replaceChildren(el('p', { class: 'talk-own-ask' }, 'What would you rather say?'),
      el('div', { class: 'talk-own-row' }, input, button('check', 'Save', save, 'btn-primary')));
    input.focus({ preventScroll: true }); input.select();
    box.scrollIntoView({ block: 'nearest' });
  };
  ask();
  return [box];
}

// The end: the whole thread, one rating for the conversation (none in Your turn or on a re-read), then on.
function doneScreen(sc, mode) {
  const first = mode === 'read' && !getStoryDone(sc.id);
  if (mode === 'read') { markStoryDone(sc.id); setStoryIndex(sc.id, sc.lines.length); }
  const place = placeOf(sc);
  const list = scriptsOf(place);
  const next = list[list.indexOf(sc) + 1];
  const actions = el('div', { class: 'action-slot' });
  const onward = () => {
    if (mode === 'read') setStoryIndex(sc.id, 0);
    next ? openScript(next, mode) : placeScreen(place);
  };
  ctx.show([
    topbar(sc, 'Done'),
    el('div', { class: 'text-panel talk-panel', tabindex: '0' }, threadView(sc, sc.lines.length - 1)),
    el('div', { class: 'task-panel' },
      el('div', { class: 'placeholder' }, icon('check'), el('span', { tabindex: '-1', 'data-focus': '' }, 'The end of the talk.'))),
    el('div', { class: 'action-bar' },
      el('div', { class: 'action-slot' }, button('back', place.name, () => { if (mode === 'read') setStoryIndex(sc.id, 0); placeScreen(place); }, 'btn-small')),
      actions),
  ], { mode: 'story-mode doc-mode talk-mode' });
  scrollToCurrent();
  const label = next ? 'Next talk' : 'Done';
  if (first) ctx.showRatingLater(actions, rating => {
    recordEvent({ event: 'rating', smalltalk: true, story: sc.id, rating });
    onward();
  });
  else actions.append(guardedButton('next', label, onward, 'btn-primary'));
}

// ---------- a place: its 3 talks, each a little harder: they match the 3 rows of story levels (owner, D-328) ----------
export const TALK_LEVELS = { 1: 'Easier sentences', 2: 'Harder sentences', 3: 'Hardest sentences' };
const levelMark = sc => el('span', { class: 'talk-level' },
  el('span', { class: 'units', 'aria-hidden': 'true' }, ...[1, 2, 3].map(n => el('span', { class: `sq ${n <= sc.level ? `sq-${8 + sc.level}` : 'sq-off'}` }))),
  TALK_LEVELS[sc.level]);
export function placeScreen(place) {
  const cards = scriptsOf(place).map(sc => {
    const st = scriptState(sc);
    const pic = coverPic(sc);
    return el('div', { class: `story-card talk-card${st.done ? ' is-read' : ''}` },
      pic ? el('span', { class: 'talk-card-pic' }, pic) : '',
      el('span', { class: 'story-card-body' },
        el('span', { class: 'story-card-title' }, sc.title, st.done ? icon('check') : ''),
        el('span', { class: 'story-card-sub' }, st.label || `With ${sc.with}`),
        levelMark(sc),
        el('span', { class: 'talk-card-buttons' },
          button('book', st.started ? 'Go on' : 'Read', () => openScript(sc), 'btn-small btn-primary'),
          button('person', 'Your turn', () => openScript(sc, 'turn'), 'btn-small'),
          button('edit', 'My lines', () => linesScreen(sc, () => placeScreen(place)), 'btn-small'))));
  });
  ctx.show([
    el('div', { class: 'topbar story-top' },
      button('home', 'Home', () => ctx.home(), 'btn-small'),
      el('h1', { class: 'story-title', tabindex: '-1', 'data-focus': '' }, place.name),
      el('span', { class: 'topbar-spacer', 'aria-hidden': 'true' })),
    el('div', { class: 'frame-main page-scroll', tabindex: '0', role: 'region', 'aria-label': place.name },
      el('p', { class: 'muted section-note talk-place-note' }, 'Read: you choose what you could say. Your turn: say your lines first, then check. My lines: change what you say.'),
      el('div', { class: 'talk-cards' }, ...cards)),
  ], { mode: 'frame-mode page-mode' });
}

// ---------- My lines: every line he says in this talk, to put in his own words ----------
function linesScreen(sc, back) {
  const field = ln => {
    const id = `mine-${ln.id}`;
    const input = el('textarea', { class: 'about-input', id, rows: 2, enterkeyhint: 'done' });
    input.value = myLine(sc, ln);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); input.blur(); } });
    const undo = button('again', 'Undo', () => { input.value = fill(ln); save(); input.focus(); }, 'btn-small');
    undo.setAttribute('aria-label', `Undo: ${fill(ln)}`);
    const save = () => {
      setMyLine(sc, ln, input.value);
      undo.style.visibility = myLine(sc, ln) === fill(ln) ? 'hidden' : 'visible';
    };
    input.addEventListener('input', save);
    input.addEventListener('change', () => { if (!input.value.trim()) input.value = fill(ln); });
    save();
    return el('div', { class: 'mine-field' }, el('label', { class: 'about-label', for: id }, 'You'), input, undo);
  };
  const rows = sc.lines.map(ln => {
    if (ln.who !== 'you') return el('p', { class: 'mine-cue' }, el('b', {}, `${ln.who}: `), fill(ln));
    return el('div', { class: 'mine-line' }, field(ln));
  });
  ctx.show([
    el('div', { class: 'topbar story-top' },
      button('back', 'Back', back, 'btn-small'),
      el('h1', { class: 'story-title', tabindex: '-1', 'data-focus': '' }, `My lines: ${sc.title}`),
      el('span', { class: 'topbar-spacer', 'aria-hidden': 'true' })),
    el('div', { class: 'frame-main page-scroll', tabindex: '0', role: 'region', 'aria-label': 'My lines' },
      el('p', { class: 'muted section-note talk-place-note' }, 'Tap a line and change the words. It is saved on this device.'),
      el('div', { class: 'toggle-row mine-list' }, ...rows)),
  ], { mode: 'frame-mode page-mode' });
}

// For review links (?open= in main.js): the screen to show, or null if there is no such place or talk.
export function openTalk(kind, id) {
  const place = kind === 'place' && SMALLTALK.places.find(p => p.id === id);
  if (place) return () => placeScreen(place);
  const sc = ['talk', 'turn', 'lines'].includes(kind) && SMALLTALK.scripts.find(s => s.id === id);
  if (!sc) return null;
  if (kind === 'lines') return () => linesScreen(sc, () => placeScreen(placeOf(sc)));
  return () => { if (kind === 'talk') { setStoryIndex(sc.id, 0); setSaid(sc, {}); } scriptScreen(sc, 0, kind === 'turn' ? 'turn' : 'read'); };
}

// ---------- Home: one tile per place ----------
export function smalltalkSection() {
  if (!SMALLTALK.scripts.length) return [];
  return [
    el('h2', { class: 'section-title' }, 'Small talk'),
    el('p', { class: 'muted section-note' }, 'Short everyday talks: what people ask, what you can say.'),
    el('div', { class: 'doc-row talk-row' }, ...SMALLTALK.places.map(place => {
      const list = scriptsOf(place);
      if (!list.length) return '';
      const read = list.filter(s => getStoryDone(s.id)).length;
      const pic = coverPic(list[0]);
      return el('button', { type: 'button', class: `story-card word-tile talk-tile${read === list.length ? ' is-read' : ''}`,
        onclick: () => placeScreen(place) },
        el('span', { class: 'word-pic' }, pic),
        el('span', { class: 'story-card-body' },
          el('span', { class: 'story-card-title' }, place.name, read === list.length ? icon('check') : ''),
          el('span', { class: 'story-card-sub' }, read ? `${read} of ${list.length} read` : `${list.length} talks`)));
    })),
  ];
}

// ---------- Progress: first-try replies by kind of line (practice and Your turn not counted) ----------
export const KINDS = [['open', 'Hello and goodbye'], ['close', 'Hello and goodbye'], ['ask', 'Questions you ask'],
  ['answer', 'Answering a question'], ['keep', 'Keeping it going']];
export function smalltalkSummary(records) {
  const rs = records.filter(r => r.smalltalk && !r.event && !r.practice);
  if (!rs.length) return null;
  const groups = {};
  for (const r of rs) {
    const name = (KINDS.find(([k]) => k === r.kind) || [0, 'Other'])[1];
    const g = groups[name] ||= { name, items: 0, right: 0 };
    g.items++; if (r.firstTry) g.right++;
  }
  return { items: rs.length, right: rs.filter(r => r.firstTry).length,
    rows: [...new Set(KINDS.map(k => k[1]))].map(n => groups[n]).filter(Boolean) };
}
