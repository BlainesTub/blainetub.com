// The reading check: a one-off benchmark of the sentence ladder (steps 1-19).
// Designed by the aphasia expert (2026-12-22, see docs/assessment.md):
// 3 items per step (picture choice, build the picture, word question), in parts
// that can be done on different days. No right / wrong during the check: one answer,
// then Next. Skip is always there (stored as skipped, never as wrong). Listen is free.
import { sceneSVG } from './scenes/index.js';
import { icon } from './icons.js';
import { el, button, guardedButton, shuffle, speakerButton, choiceGroup, ensureVisible, placeSpeaker } from './ui.js';
import { getSettings, dataKey } from './settings.js';
import { speak, stopSpeaking, speechAvailable } from './speech.js';
import { buildTask } from './build.js';
import { anyStepInfo } from './info.js';

const KEY = () => dataKey('assessment:v2');   // v2: the story version (v1 was the silent check)
let ctx = { show: () => {}, home: () => {} };
export const setCheckContext = c => { ctx = c; };

let DATA = null;
async function load() {
  if (!DATA) DATA = await (await fetch('content/assessment.json', { cache: 'no-cache' })).json();
  return DATA;
}

// ---------- storage ----------
// { form, answers: { itemId: { correct, skipped, chose, picks, listened, at } },
//   ratings: { step: 'easy'|'medium'|'hard' } (none when the step's last item was skipped),
//   stopOffered: [partId], stopped: { partId: step } }
export function loadCheck() {
  try { return JSON.parse(localStorage.getItem(KEY())) || null; } catch { return null; }
}
function saveCheck(c) { try { localStorage.setItem(KEY(), JSON.stringify(c)); } catch { /* carry on */ } }
const blank = () => ({ form: DATA.form, answers: {}, ratings: {}, stopOffered: [], stopped: {} });   // stopOffered: part ids
const state = () => loadCheck() || blank();
function update(fn) { const c = state(); fn(c); saveCheck(c); return c; }

// ---------- scoring ----------
// Per step: first answers right of 3. 3 = managing, 2 = nearly, 0-1 = not yet.
export const STEP_STATUS = {
  managing: 'Managing', nearly: 'Nearly there', notyet: 'Not yet', skipped: 'Skipped', untried: 'Not tried yet',
};
export function stepResults(c = loadCheck(), data = DATA) {
  if (!c || !data) return [];
  const steps = [...new Set(data.items.map(i => i.step))].sort((a, b) => a - b);
  return steps.map(step => {
    const its = data.items.filter(i => i.step === step);
    const ans = its.map(i => c.answers[i.id]).filter(Boolean);
    const right = ans.filter(a => a.correct).length;
    const skipped = ans.filter(a => a.skipped).length;
    let status = 'untried';
    if (ans.length === its.length) {
      if (skipped === its.length) status = 'skipped';
      else status = right === its.length ? 'managing' : right === its.length - 1 ? 'nearly' : 'notyet';
    }
    const traps = ans.filter(a => !a.correct && !a.skipped && a.chose).map(a => a.chose);
    return { step, total: its.length, answered: ans.length, right, skipped, status, rating: c.ratings[step] || null, traps };
  });
}

// The highest step reached in a run of "managing" / "nearly" from the bottom of
// what was tried (for the Progress screen).
export function checkSummary() {
  const c = loadCheck();
  if (!c || !DATA) return null;
  const res = stepResults(c);
  const tried = res.filter(r => r.status !== 'untried');
  if (!tried.length) return null;
  const managing = res.filter(r => r.status === 'managing').map(r => r.step);
  return { res, tried: tried.length, managing, top: managing.length ? Math.max(...managing) : 0 };
}
// For the Home card: the story's title and where he is in it.
export function checkStory() {
  if (!DATA) return null;
  const c = state();
  const parts = DATA.parts.filter(p => !p.extra);
  const st = parts.map(p => partStatus(p, c));
  const at = st.findIndex(x => !x.finished);
  const label = at < 0 ? 'Finished' : st[at].started ? `${parts[at].name}: ${st[at].label}` : (at ? `${parts[at].name} next` : '');
  return { title: DATA.title, label, started: st.some(x => x.started || x.finished), done: at < 0 };
}
export async function initCheck() { try { await load(); } catch { /* no check content */ } }

// ---------- parts ----------
const partItems = part => [
  ...(part.warmup ? [DATA.warmups.find(w => w.id === part.warmup)] : []),
  ...DATA.items.filter(i => part.steps.includes(i.step)),
];
function partStatus(part, c = state()) {
  const list = partItems(part);
  const done = list.filter(i => c.answers[i.id]).length;
  if (c.stopped[part.id] && done < list.length) return { label: 'Stopped (you can go on)', done, total: list.length, started: true };
  if (done === list.length) return { label: 'Done', done, total: list.length, finished: true };
  if (done) return { label: `${done} of ${list.length} done`, done, total: list.length, started: true };
  return { label: 'Not started', done, total: list.length };
}
const stepRange = steps => steps.length > 1 ? `Steps ${steps[0]} to ${steps.at(-1)}` : `Step ${steps[0]}`;

// ---------- screens ----------
function pageShell(title, topButton, body) {
  ctx.show([
    el('div', { class: 'topbar story-top' }, topButton,
      el('h1', { class: 'story-title', tabindex: '-1', 'data-focus': '' }, title),
      el('span', { class: 'topbar-spacer', 'aria-hidden': 'true' })),
    el('div', { class: 'frame-main page-scroll', tabindex: '0', role: 'region', 'aria-label': title }, ...body),
  ], { mode: 'frame-mode page-mode' });
}

export async function checkHome() {
  try { await load(); } catch {
    return pageShell('Story', button('home', 'Home', ctx.home, 'btn-small'),
      [el('p', { class: 'feedback' }, 'Sorry, the story could not be loaded. Please reload the page.')]);
  }
  const c = state();
  const res = stepResults(c);
  const low = res.some(r => (r.step === 4 || r.step === 5) && (r.status === 'notyet' || r.status === 'skipped'));
  const parts = DATA.parts.filter(p => !p.extra);
  const extra = DATA.parts.find(p => p.extra);
  const partButton = p => {
    const st = partStatus(p, c);
    const b = button(st.finished ? 'check' : st.started ? 'next' : 'test', p.name, () => startPart(p),
      `btn-large${st.finished ? ' is-read' : ''}`);
    const range = stepRange(p.steps);
    b.querySelector('.btn-label').append(el('span', { class: 'btn-sub' }, range === p.name ? st.label : `${range}  ·  ${st.label}`));
    return b;
  };
  const anyAnswered = Object.keys(c.answers).length > 0;
  pageShell(DATA.title, button('home', 'Home', ctx.home, 'btn-small'), [
    el('div', { class: 'card check-intro' }, ...DATA.intro.map(t => el('p', {}, t))),
    el('div', { class: 'level-list' }, ...parts.map(partButton)),
    extra ? el('h2', { class: 'section-title' }, 'Easier sentences') : '',
    extra && low ? el('p', { class: 'muted' }, 'Chapter 1 started hard. This easy start has shorter sentences.') : '',
    extra ? el('div', { class: 'level-list' }, partButton(extra)) : '',
    anyAnswered ? el('div', { class: 'level-list check-results-link' },
      button('chart', 'How it went', () => checkResults(), 'btn-large')) : '',
  ]);
}

function startPart(part) {
  const c = state();
  const list = partItems(part);
  const i = list.findIndex(it => !c.answers[it.id]);
  if (i < 0) return checkResults();
  if (c.stopped[part.id]) update(x => { delete x.stopped[part.id]; });
  itemScreen(part, list, i);
}

// One sentence of the story: the chapter so far on the left (earlier sentences grey,
// this one highlighted), its task on the right. Like the stories: a wrong answer is
// dimmed ("Not quite. Try again.") and he goes on only once it is right. The first
// try is what is recorded (the reading). Skip on the left, Next on the right.
function itemScreen(part, list, index) {
  const item = list[index];
  const warm = !item.step;
  const sameStep = list.filter(i => i.step === item.step);
  const nInStep = sameStep.indexOf(item) + 1;
  let listened = false;

  const right = el('div', { class: 'action-slot' });
  const left = el('div', { class: 'action-slot' });
  const hint = text => el('div', { class: 'slot-hint strong', 'aria-hidden': 'true' }, icon('pointer'), text);

  let left_ = false;            // this sentence is finished (a late rating or Skip can't record twice)
  let locked = false;           // a rating was tapped: nothing else counts now
  let record = null;            // the first-try result, once answered
  const finish = rec => {
    if (left_ || !right.isConnected) return;
    left_ = true;
    stopSpeaking();
    update(c => { c.answers[item.id] = { ...rec, listened, step: item.step || 0, at: new Date().toISOString() }; });
    afterItem(part, list, index);
  };
  // Answered (right in the end): Easy / Medium / Hard appear, every time, and any of
  // them goes on (owner: as in the stories; one habit, no Next-or-rating guessing).
  const answered = rec => {
    record = rec;
    left.replaceChildren();     // nothing to skip now
    const shownAt = Date.now();
    const group = el('div', { class: 'rating', role: 'group', tabindex: '-1',
      'aria-label': 'How hard was it? Choose one to go on.' },
      el('span', { class: 'rating-caption', 'aria-hidden': 'true' }, 'How hard was it?'),
      el('div', { class: 'rating-buttons' }, ...RATINGS.map(([value, label]) =>
        button(value, label, e => {
          if (locked || left_ || Date.now() - shownAt < 600) return;   // no double tap from the answer
          locked = true;
          e.currentTarget.classList.add('chosen');
          setTimeout(() => finish({ ...record, felt: value }), 150);
        }, `btn-rating rate-${value}`))));
    right.replaceChildren(group);
    group.focus({ preventScroll: true });
  };
  // Skip appears only after a first wrong try (a stray tap can't skip an untried sentence).
  const skipBtn = guardedButton('skip', 'Skip', () => { if (!locked && !record) finish({ correct: false, skipped: true }); });
  const offerSkip = () => { if (!record && !left.contains(skipBtn)) left.replaceChildren(skipBtn); };

  // ---- the task
  let area, feedback, question = '', wordOpts = [];
  if (item.type === 'pic' || item.type === 'word') {
    const pic = item.type === 'pic';
    const opts = shuffle(pic ? [{ trap: 'answer', scene: item.answer }, ...item.foils]
      : [{ trap: 'answer', text: item.answer }, ...item.foils]);
    if (!pic) { question = item.q; wordOpts = opts.map(o => o.text); }
    const g = choiceGroup(opts.map((o, n) => ({ value: o.trap, correct: o.trap === 'answer',
      node: pic ? scenePicture(o.scene, n + 1) : el('span', { class: 'answer-label' }, o.text) })), {
      label: pic ? 'Pictures. Choose the one that matches.' : 'Answers. Choose one.',
      cls: pic ? 'choices' : `answers answers-word${item.kind === 'same' || item.kind === 'true' ? ' answers-long' : ''}`,
      rightText: 'That is right.', reveal: false,
      onFinish: r => answered({ correct: r.firstTry, attempts: r.attempts, chose: r.wrongPicks[0] || 'answer' }),
    });
    area = g.area; feedback = g.feedback;
    area.addEventListener('click', () => { if (g.state.wrongPicks.length) offerSkip(); });
    right.append(hint(pic ? 'Tap a picture' : 'Tap an answer'));
  } else {
    // Check is in the corner from the start: outlined until every row has a pick.
    const checkBtn = button('check', 'Check', () => task.check(), 'btn-outline-primary');
    const task = buildTask(item, {
      reveal: false,
      onChange: () => {
        checkBtn.className = `btn ${task.isFilled() ? 'btn-primary' : 'btn-outline-primary'}`;
        if (task.state.attempts) offerSkip();
      },
      onFinish: r => answered({ correct: r.firstTry, attempts: r.attempts,
        chose: r.wrongPicks.length ? wrongSlots(item, r.wrongPicks[0]) : 'answer' }),
    });
    area = task.area; feedback = task.feedback;
    right.append(checkBtn);
  }

  // Listen sits next to the text it reads: the sentence (gutter), the question and its answers.
  const speaker = speechAvailable ? speakerButton(() => { listened = true; speak(item.text); }) : '';
  const qSpeaker = speechAvailable && question ? speakerButton(() => {
    listened = true; speak(`${item.text} ${question} ${wordOpts.slice(0, -1).join(', ')}, or ${wordOpts.at(-1)}?`);
  }) : '';

  // The chapter so far, as a story.
  const settings = getSettings();
  const cur = el('span', { class: 'story-s current', 'aria-current': 'true', tabindex: '-1', 'data-focus': '' }, item.text);
  const text = el('div', { class: 'story-text check-story' },
    DATA.cast ? el('p', { class: 'story-para' }, el('span', { class: 'story-s earlier check-cast' }, DATA.cast)) : '',
    el('p', { class: 'story-para' }, ...list.slice(0, index).flatMap(i => [el('span', { class: 'story-s earlier' }, i.text), ' ']), cur));
  const textPanel = el('div', { class: 'text-panel story-panel check-text' + (settings.highlight === 'subtle' ? ' hl-subtle' : ''),
    tabindex: '0', role: 'region', 'aria-label': 'Story' }, text);

  ctx.show([
    el('div', { class: 'topbar story-top' },
      button('pause', 'Pause', () => { if (locked) return; left_ = true; stopSpeaking(); checkHome(); }, 'btn-small'),
      el('h1', { class: 'story-title' }, `${DATA.title}  ·  ${part.name}`),
      el('p', { class: 'story-meta' }, `${index + 1} / ${list.length}`)),
    textPanel,
    el('div', { class: `task-panel check-task check-${item.type}` },
      question ? el('div', { class: 'read-row check-ask' }, qSpeaker, el('p', { class: 'question-text check-question' }, question)) : '',
      area, feedback),
    el('div', { class: 'action-bar' }, left, right),
  ], { mode: `story-mode check-mode check-mode-${item.type}` });
  // Listen sits in the left gutter beside the current sentence, as in the stories.
  if (speaker) text.prepend(speaker);
  const place = () => { if (textPanel.isConnected) { ensureVisible(textPanel, cur); placeSpeaker(speaker, cur, false); } };
  place();
  if (window.ResizeObserver) new ResizeObserver(place).observe(text);
  document.fonts?.ready.then(place);
}

const wrongSlots = (item, picks) => item.slots.filter(s => picks[s.key] !== item.answer[s.key]).map(s => s.key).join('+');

function scenePicture(desc, n) {
  const wrap = el('span', { class: 'picture picture-scene', role: 'img', 'aria-label': `Picture ${n}` });
  try { wrap.innerHTML = sceneSVG(desc.time === 'night' ? { ...desc, dimBehind: true } : desc); } catch (e) { console.error(e); }
  wrap.firstElementChild?.setAttribute('aria-hidden', 'true');
  return wrap;
}

const RATINGS = [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']];

function afterItem(part, list, index) {
  const item = list[index];
  const c = state();
  // Stop rule (expert): two steps in a row at 0-1 of 3: offer to stop, never force.
  // Once per part (after Keep going it is not asked again), and only steps of this part count.
  if (item.step && list.filter(i => i.step === item.step).at(-1) === item && !c.stopOffered.includes(part.id)) {
    const res = stepResults(c);
    const at = s => res.find(r => r.step === s);
    const pi = part.steps.indexOf(item.step);
    const hard = r => r && (r.status === 'notyet' || r.status === 'skipped');
    if (pi > 0 && hard(at(item.step)) && hard(at(part.steps[pi - 1])) && index + 1 < list.length) {
      update(x => { x.stopOffered.push(part.id); });
      return stopOffer(part, list, index + 1);
    }
  }
  if (index + 1 < list.length) return itemScreen(part, list, index + 1);
  partDone(part);
}

function stopOffer(part, list, nextIndex) {
  ctx.show([
    el('div', { class: 'topbar story-top' }, el('span', { class: 'topbar-spacer', 'aria-hidden': 'true' }),
      el('h1', { class: 'story-title', tabindex: '-1', 'data-focus': '' }, DATA.title),
      el('span', { class: 'topbar-spacer', 'aria-hidden': 'true' })),
    el('div', { class: 'frame-main' },
      el('div', { class: 'card check-pause' },
        el('p', { class: 'end-title' }, 'These are getting hard.'),
        el('p', {}, 'Stop here for today? You can go on another day.'))),
    el('div', { class: 'action-bar' },
      el('div', { class: 'action-slot' }, guardedButton('stop', 'Stop', () => {
        update(c => { c.stopped[part.id] = list[nextIndex].step; });
        checkResults();
      })),
      el('div', { class: 'action-slot' }, guardedButton('next', 'Keep going', () => itemScreen(part, list, nextIndex), 'btn-primary'))),
  ], { mode: 'frame-mode' });
}

function partDone(part) {
  const next = DATA.parts.find(p => !p.extra && !partStatus(p).finished);
  ctx.show([
    el('div', { class: 'topbar story-top' }, el('span', { class: 'topbar-spacer', 'aria-hidden': 'true' }),
      el('h1', { class: 'story-title', tabindex: '-1', 'data-focus': '' }, `${part.name} done`),
      el('span', { class: 'topbar-spacer', 'aria-hidden': 'true' })),
    el('div', { class: 'frame-main' },
      el('div', { class: 'card check-pause' },
        el('p', { class: 'end-title' }, `${part.name} is done.`),
        el('p', {}, next ? `${next.name} is next, another day if you like.` : 'That is the whole story.'))),
    el('div', { class: 'action-bar' },
      el('div', { class: 'action-slot' }, guardedButton('home', 'Home', ctx.home)),
      el('div', { class: 'action-slot' }, guardedButton('chart', 'How it went', () => checkResults(), 'btn-primary'))),
  ], { mode: 'frame-mode' });
}

const FELT_WORD = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
const GROUP_ICON = { managing: 'check', nearly: 'medium', notyet: 'next', skipped: 'skip' };
// [1,2,3,9,10] -> "steps 1 to 3, 9 and 10"
function ranges(nums) {
  const runs = [];
  for (const n of nums) {
    const r = runs.at(-1);
    if (r && n === r[1] + 1) r[1] = n; else runs.push([n, n]);
  }
  const parts = runs.map(([a, b]) => a === b ? `${a}` : b === a + 1 ? `${a} and ${b}` : `${a} to ${b}`);
  return `step${nums.length > 1 ? 's' : ''} ${parts.join(', ')}`;
}

// Results in plain words (expert): what reads well, what is nearly there, what is
// still being worked on, each with an example. No percentages, never "failed".
export async function checkResults({ back = checkHome } = {}) {
  await load();
  const c = state();
  const res = stepResults(c);
  const group = (status, title) => {
    const rows = res.filter(r => r.status === status);
    if (!rows.length) return '';
    return el('section', { class: `card check-group check-${status}` },
      el('h2', {}, icon(GROUP_ICON[status]), title),
      el('ul', { class: 'check-steps' }, ...rows.map(r => {
        const info = anyStepInfo(r.step);
        // Each of the step's own sentences, with how it went (owner: the real ones, not an example).
        const sentences = DATA.items.filter(i => i.step === r.step).map(i => {
          const ans = c.answers[i.id];
          const [cls, mark, word] = !ans ? ['untried', 'info', 'not read yet']
            : ans.skipped ? ['skipped', 'skip', 'skipped']
            : ans.correct ? ['right', 'check', 'right first try'] : ['retry', 'again', 'took another try'];
          return el('li', { class: `check-sentence ${cls}` }, icon(mark),
            el('span', {}, i.text, i.q ? el('span', { class: 'check-q' }, ` ${i.q}`) : ''),
            el('span', { class: 'check-mark-word' }, word,
              ans?.felt ? el('span', { class: `felt-chip rate-${ans.felt}` }, FELT_WORD[ans.felt]) : ''));
        });
        return el('li', {},
          el('span', { class: 'check-step-name' }, `Step ${r.step}: ${info?.name || ''}`),
          el('ul', { class: 'check-sentences' }, ...sentences),
          '');
      })));
  };
  const tried = res.filter(r => r.status !== 'untried').length;
  pageShell('How it went', button('back', 'Back', () => back(), 'btn-small'), [
    tried ? '' : el('p', {}, 'No results yet.'),
    ...DATA.parts.filter(p => c.chapterRatings?.[p.id]).map(p => el('p', { class: 'check-felt' },
      icon(c.chapterRatings[p.id]), `${p.name}: you said ${c.chapterRatings[p.id]}`)),
    group('managing', 'You read these well'),
    group('nearly', 'Nearly there'),
    group('notyet', 'Still working on'),
    group('skipped', 'Skipped'),
    res.some(r => r.status === 'untried') && tried
      ? el('p', { class: 'muted' }, `Not tried yet: ${ranges(res.filter(r => r.status === 'untried').map(r => r.step))}.`) : '',
    el('p', { class: 'muted' }, 'Each step has 3 sentences. Read well = all 3 right on the first try. Listen is never counted.'),
  ]);
}
