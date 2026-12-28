import { picture } from './picture.js';
import { objectSVG } from './scenes/index.js';
import { icon } from './icons.js';
import { LEVELS, STORIES, ITEMS } from './content.js';
import { speak, speakSequence, stopSpeaking, speechAvailable } from './speech.js';
import { recordResult, recordEvent, summarize, loadStats } from './stats.js';
import { getStoryIndex, setStoryIndex, getStoryDone, markStoryDone, storiesFinished } from './progress.js';
import { insights, exportData, parseCopy, restoreData, REACH, meetsBar } from './insights.js';
import { STEPS, stepInfo, anyStepInfo, MINI_STORY, QUESTION_LEVELS, levelInfo } from './info.js';
import { getSettings, setSetting, isTester, dataKey, PROFILES, TEXT_SIZES, applyTextSize } from './settings.js';
import { startSync, cloudStatus, saveNow, markCleared, markRestored, shouldAskPin, skipPin, connectWithPin } from './sync.js';
import { el, button, guardedButton, shuffle, choiceGroup, speakerButton, ensureVisible, placeSpeaker } from './ui.js';
import { setCheckContext, initCheck, checkHome, checkResults, checkSummary, checkStory } from './assessment.js';
import { buildTask } from './build.js';
import { lockPage } from './touch.js';
import { setEverydayContext, everydaySection, openEveryday } from './everyday.js';
import { setSmalltalkContext, smalltalkSection, aboutMeRow, smalltalkSummary, openTalk } from './smalltalk.js';

const app = document.getElementById('app');

// Re-run on resize / rotation / late font load (set by the story screen).
let reanchor = null;
const runReanchor = () => reanchor && reanchor();
window.addEventListener('resize', runReanchor);
window.addEventListener('orientationchange', runReanchor);
document.fonts?.ready.then(runReanchor);

// The story text's scroll position, carried from one screen of a story to the next
// (story <-> inline question <-> settings), so the text never jumps back to the top.
let carried = { story: null, top: 0 };
const carriedTop = story => (carried.story === story.id ? carried.top : null);

// Text size − / + (owner: like browser zoom, for the reading text). Same place on
// every story and question screen, beside Settings. Remembered on this device.
function textSizeControl() {
  const at = () => Math.max(0, TEXT_SIZES.indexOf(getSettings().textSize));
  const minus = button('minus', 'Smaller', () => change(-1), 'btn-small');
  const plus = button('plus', 'Bigger', () => change(1), 'btn-small');
  minus.setAttribute('aria-label', 'Smaller text'); plus.setAttribute('aria-label', 'Bigger text');
  const sync = () => { minus.disabled = at() === 0; plus.disabled = at() === TEXT_SIZES.length - 1; };
  function change(d) {
    const i = Math.min(TEXT_SIZES.length - 1, Math.max(0, at() + d));
    applyTextSize(setSetting('textSize', TEXT_SIZES[i]).textSize);
    sync();
    requestAnimationFrame(runReanchor);
  }
  sync();
  return el('div', { class: 'text-size', role: 'group', 'aria-label': 'Text size' }, minus, plus);
}

function show(nodes, { mode = '' } = {}) {
  stopSpeaking();
  const panel = app.querySelector('.text-panel[data-story]');
  if (panel) carried = { story: panel.dataset.story, top: panel.scrollTop };
  reanchor = null;
  app.className = mode ? `app ${mode}` : 'app';
  lockPage(/story-mode|frame-mode/.test(mode));   // only the text scrolls, never the window (D-346)
  delete app.dataset.screen;
  app.replaceChildren(...nodes);
  // Tester mode: a tag on every screen, so tests are never mistaken for his attempts.
  document.body.classList.toggle('tester-mode', isTester());
  window.scrollTo(0, 0);
  app.scrollTop = 0;
  // Put keyboard / screen-reader focus on the main text of the new screen.
  const focusTarget = app.querySelector('[data-focus]');
  if (focusTarget) focusTarget.focus({ preventScroll: true });
}

// The standard frame: back/home button top-left, title, content, and the action
// bar (left and right slots) at the bottom, in the same place on every screen.
function frameScreen({ topButton, title, body = [], left = '', right = '' }) {
  show([
    el('div', { class: 'topbar story-top' }, topButton,
      el('h1', { class: 'story-title', tabindex: '-1', 'data-focus': '' }, title),
      el('span', { class: 'topbar-spacer', 'aria-hidden': 'true' })),
    el('div', { class: 'frame-main' }, ...body),
    el('div', { class: 'action-bar' },
      el('div', { class: 'action-slot' }, left), el('div', { class: 'action-slot' }, right)),
  ], { mode: 'frame-mode' });
}

const sameScene = (a, b) => a.length === b.length && a.every(i => b.includes(i));

// After an answer: a short pause, then Next appears in the right slot.
function showNextLater(actions, nextLabel, onNext) {
  setTimeout(() => {
    if (!actions.isConnected) return; // user already left this screen
    const nextBtn = guardedButton('next', nextLabel, onNext, 'btn-primary');
    actions.replaceChildren(nextBtn);
    nextBtn.focus();
  }, 400);
}

// After a question is answered: three Next buttons that also say how hard it felt.
// Any of them moves on (no extra tap). Taps are ignored for a moment after they
// appear, so a fast double tap on the answer can't land on a rating.
const RATINGS = [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']];
function showRatingLater(actions, onRate) {
  setTimeout(() => {
    if (!actions.isConnected) return;
    const shownAt = Date.now();
    let fired = false;                       // one rating only, even on a double tap
    const group = el('div', { class: 'rating', role: 'group', tabindex: '-1',
      'aria-label': 'How hard was it? Choose one to go on.' },
      el('span', { class: 'rating-caption', 'aria-hidden': 'true' }, 'How hard was it?'),
      el('div', { class: 'rating-buttons' }, ...RATINGS.map(([value, label]) =>
        button(value, label, e => {
          if (fired || Date.now() - shownAt < 600) return;
          fired = true;
          e.currentTarget.classList.add('chosen');
          setTimeout(() => onRate(value), 150);
        }, `btn-rating rate-${value}`))));
    actions.replaceChildren(group);
    group.focus({ preventScroll: true });
  }, 400);
}


// ---------- shared picture task ----------
// 4 picture choices + feedback. Shown at once, or (setting "Pictures: After Ready")
// only after the reader presses Ready. Records the result in the stats.
function pictureTask(item, { context, listened, onAnswered, answered = false, practice = false }) {
  const options = shuffle([
    { value: item.scene, correct: true },
    ...item.distractors.map(d => ({ value: d, correct: false })),
  ]).map(o => ({ ...o, node: picture(o.value) }));
  const task = { revealed: answered || practice || getSettings().pictures !== 'ready' };
  const group = choiceGroup(options, {
    label: 'Pictures. Choose the one that matches.', cls: 'choices', answered,
    onFinish: r => {
      recordResult({
        ...context, itemId: item.id, task: 'picture', ...r, listened: listened(),
        nearMiss: r.wrongPicks.some(w => (item.nearMiss || []).some(n => sameScene(n, w))),
      });
      onAnswered();
    },
  });
  return Object.assign(task, { area: group.area, feedback: group.feedback, isDone: () => group.state.done });
}

// Build the picture inside a story (M2, D-262): tap one tile per row, then Check. Tap only.
function storyBuildTask(item, { context, listened, onAnswered, practice = false }) {
  const task = { revealed: practice || getSettings().pictures !== 'ready' };
  let b = null;
  const checkBtn = button('check', 'Check', () => b.check(), 'btn-outline-primary build-check');
  b = buildTask(item, {
    onChange: () => { checkBtn.className = `btn ${b.isFilled() ? 'btn-primary' : 'btn-outline-primary'} build-check`; },
    onFinish: r => {
      checkBtn.hidden = true;
      recordResult({ ...context, itemId: item.id, task: 'build', firstTry: r.firstTry, attempts: r.attempts,
        revealed: r.revealed, wrongPicks: r.wrongPicks, listened: listened() });
      onAnswered();
    },
  });
  const area = el('div', { class: 'story-build' }, el('div', { class: 'story-build-box' }, b.area), checkBtn);
  return Object.assign(task, { area, feedback: b.feedback, isDone: b.isDone });
}

const readPlaceholder = (ready) => el('div', { class: 'placeholder' }, icon('book'),
  el('span', {}, ready ? 'Read the sentence. Then press Ready.' : 'Read'));

// ---------- home ----------
// Where a story stands: { at, label (second line), started }.
function storyState(story) {
  const total = story.sentences.length;
  const nq = normalQuestions(story).length;
  const saved = getStoryIndex(story.id);
  const at = saved <= total + nq ? saved : 0;  // past `total` = in the questions; total+nq = end screen
  const done = getStoryDone(story.id);
  let label = '';
  if (at === total + nq && at) label = 'All questions done';
  else if (at >= total) label = getSettings().questions === 'inline' ? 'Questions at the end' : `Questions ${at - total + 1} of ${nq}`;
  else if (at) label = `Sentence ${at + 1} of ${total}`;
  else if (done) label = done.count > 1 ? `Read ${done.count} times` : 'Read';
  return { at, label, started: at > 0, done: Boolean(done) };
}

// The story to offer next: the one in progress, else the first unread after `after`.
// Reading order for "Next story": the grid follows the flat tire; "Longer reads" come last.
const isLonger = s => s.group === 'longer';
const isLegacy = s => s.group === 'legacy';      // kept for reference (owner: gym stories), listed last
const gridOrder = s => (s.grid ? s.grid[0] * 100 + s.grid[1] : 0);
// A level's older story (no season) is its bonus story once the level has a season (owner, D-304): it stays in the
// level, after the season's stories.
const sameCell = (a, b) => a.grid && b.grid && a.grid[0] === b.grid[0] && a.grid[1] === b.grid[1];
const isBonus = s => !!s.grid && !s.season && STORIES.some(o => o.season && sameCell(o, s));
const byLevel = (a, b) => (gridOrder(a) - gridOrder(b)) || (isBonus(a) - isBonus(b));
const ORDERED = () => [...STORIES.filter(s => !isLonger(s) && !isLegacy(s) && !s.grid),
  ...STORIES.filter(s => s.grid).sort(byLevel), ...STORIES.filter(isLonger), ...STORIES.filter(isLegacy)];

function nextStory(after = null) {
  const all = ORDERED();
  const inProgress = all.find(s => s !== after && storyState(s).started);
  if (inProgress) return inProgress;
  const start = after ? all.indexOf(after) + 1 : 0;
  const order = [...all.slice(start), ...all.slice(0, start)].filter(s => s !== after);
  // A level that went well (cellReached) hands on to the next one: its unread stories wait at the end
  // of the order (still open on the level page; nothing is locked).
  const wentWell = s => s.grid && cellReached(STORIES.filter(o => o.grid && o.grid[0] === s.grid[0] && o.grid[1] === s.grid[1]));
  const unread = order.filter(s => !getStoryDone(s.id));
  return unread.find(s => !wentWell(s)) || unread[0] || order[0] || null;
}

function storyButton(story, cls = 'btn-large') {
  const st = storyState(story);
  const b = button(st.started ? 'next' : st.done ? 'check' : 'book', story.title,
    () => storyScreen(story, st.at), `${cls}${st.done && !st.started ? ' is-read' : ''}`);
  const levelTag = story.steps?.max ? `Up to step ${story.steps.max}` : '';
  const sub = [levelTag, st.label].filter(Boolean).join('  ·  ');
  if (sub) b.querySelector('.btn-label').append(el('span', { class: 'btn-sub' }, sub));
  return b;
}

// Stories grouped by how hard their sentences get (the highest step they use,
// see docs/difficulty.md), easiest first. Each group shows a little step bar.
const STORY_BANDS = [
  { upTo: 3, name: 'Short sentences' },
  { upTo: 8, name: 'Everyday sentences' },
  { upTo: 10, name: 'Longer sentences' },
  { upTo: Infinity, name: 'Complex sentences' },
];
const LADDER_TOP = 10;   // steps shown in the bar (the ladder in js/info.js)

function storyGroups() {
  const bandOf = s => STORY_BANDS.find(b => (s.steps?.max || 1) <= b.upTo);
  return STORY_BANDS.map((band, n) => {
    const stories = STORIES.filter(s => bandOf(s) === band && !s.grid && !isLonger(s) && !isLegacy(s) && s.id !== BENCHMARK);
    if (!stories.length) return '';
    const top = Math.max(...stories.map(s => s.steps?.max || 1));
    const low = n === 0 ? 1 : STORY_BANDS[n - 1].upTo + 1;
    const range = top > low ? `Steps ${low} to ${top}` : `Step ${top}`;
    const bar = el('span', { class: 'band-bar', 'aria-hidden': 'true' },
      ...Array.from({ length: Math.max(LADDER_TOP, top) }, (_, i) =>
        el('span', { class: i < top ? 'on' : '', style: `height:${8 + i * 2}px` })));
    const headId = `band-${n}`;
    return el('section', { class: `story-group band-${n}`, 'aria-labelledby': headId },
      el('div', { class: 'story-group-head' },
        el('h3', { id: headId }, band.name, el('span', { class: 'band-range' }, range)), bar),
      el('div', { class: 'level-list' }, ...stories.map(story => storyButton(story))));
  });
}

// ---------- story grid (owner 2026-12-24) ----------
// Each card shows its mix: one teal square per sentence, grouped by step (darker = harder,
// the step number under each group), and one amber mark per question (dots = facts to link).
const BENCHMARK = 's5-2';
const stepShade = n => (n <= 8 ? 'sq-8' : n >= 12 ? 'sq-12' : `sq-${n}`);
const countBy = (list, f) => list.reduce((m, x) => m.set(f(x), (m.get(f(x)) || 0) + 1), new Map());
// Question abstraction (docs/difficulty.md, Scale B): 4 bands of the levels Q1-Q7.
const bandOf = lvl => ({ Q1: 1, Q2: 1, Q3: 2, Q4: 2, Q5: 3, Q6: 3, Q7: 4 })[lvl] || 1;
const qDot = lvl => el('span', { class: `qd a${bandOf(lvl)}` });
const absMeter = lvl => el('span', { class: 'abs-meter' },
  ...[1, 2, 3, 4].map(n => el('span', { class: n <= bandOf(lvl) ? `on a${bandOf(lvl)}` : '' })));

function storyMix(story) {
  const steps = [...countBy(story.sentences, s => (s.step <= 8 ? 8 : Math.min(s.step, 12)))].sort((a, b) => a[0] - b[0]);
  const levels = [...countBy(story.questions || [], q => q.level || 'Q1')].sort((a, b) => a[0].localeCompare(b[0]));
  const stepText = steps.map(([n, c]) => `${c} at step ${n <= 8 ? 'up to 8' : n >= 12 ? '12 or more' : n}`).join(', ');
  const qText = levels.map(([l, c]) => `${c} at level ${l.slice(1)}`).join(', ');
  return el('div', { class: 'mix', role: 'img', 'aria-label': `Sentences: ${stepText}. Questions: ${qText}.` },
    el('div', { class: 'mix-row' }, ...steps.map(([n, c]) => el('span', { class: 'mix-grp' },
      el('span', { class: 'units' }, ...Array.from({ length: c }, () => el('span', { class: `sq ${stepShade(n)}` }))),
      el('span', { class: 'mix-n' }, n <= 8 ? '≤8' : n >= 12 ? '12+' : String(n))))),
    levels.length ? el('div', { class: 'mix-row' }, ...levels.map(([l, c]) => el('span', { class: 'mix-grp' },
      el('span', { class: 'units' }, ...Array.from({ length: c }, () => qDot(l))),
      el('span', { class: 'mix-n' }, l)))) : '');
}

// Cover "spine" on each card (owner 2026-12-24): one object from our own picture library on a
// soft tint, from the story's "cover": { object, tint } in stories.json.
// People covers (owner, D-311): the cover is a picture of the story's people that matches its title: "cover": { "scene" }
// when set by hand (or a cover-only scene such as corner-2-cover), else the picture task sharing most words with the title.
const PEOPLE_COVERS = new URLSearchParams(location.search).get('covers') !== 'objects';
function coverScene(story) {
  if (story.cover?.scene && ITEMS[story.cover.scene]) return story.cover.scene;
  const words = t => new Set(t.toLowerCase().match(/[a-z']{3,}/g) || []);
  const title = words(story.title.replace(/^the /i, ''));
  const tasks = story.sentences.filter(x => x.task === 'choose' && x.scene?.length === 1 && ITEMS[x.scene[0]]?.scene?.people?.length);
  let best = null, bestN = -1;
  for (const x of tasks) { const n = [...words(x.text)].filter(w => title.has(w) || title.has(w.replace(/s$/, ''))).length; if (n > bestN) { best = x; bestN = n; } }
  return best?.scene[0] || null;
}
function coverSpine(story) {
  const { object: kind, tint } = story.cover || {};
  if (PEOPLE_COVERS && coverScene(story)) {
    const spine = el('span', { class: 'cover cover-people', style: `background:${tint || '#EEE'}`, 'aria-hidden': 'true' });
    spine.append(picture([coverScene(story)]));
    return spine;
  }
  if (!kind) return '';
  const spine = el('span', { class: 'cover', style: `background:${tint}`, 'aria-hidden': 'true' });
  try { spine.innerHTML = objectSVG(kind, {}, { colour: true }); } catch { return ''; }
  requestAnimationFrame(() => {                       // fit the drawing once it is on screen
    const svgEl = spine.querySelector('svg'); if (!svgEl?.isConnected) return;
    try {
      const bb = svgEl.querySelector(':scope > g').getBBox(); if (!bb.width) return;
      const m = Math.max(bb.width, bb.height) * 0.14, size = Math.max(bb.width, bb.height) + 2 * m;
      svgEl.setAttribute('viewBox', `${bb.x + bb.width / 2 - size / 2} ${bb.y + bb.height / 2 - size / 2} ${size} ${size}`);
    } catch { /* not rendered */ }
  });
  return spine;
}

// A read story's card: his % and one dot per question (filled = right first try), and how many are left to try again.
function cardScore(story) {
  const sc = storyScore(story);
  if (!sc) return [];
  return [el('span', { class: 'card-score', 'aria-label': `${sc.pct}% right first try` },
      el('span', { class: 'score-pct' }, `${sc.pct}%`), scoreDots(sc.dots)),
    sc.wrong.length ? el('span', { class: 'redo-chip' }, icon('again'), `${sc.wrong.length} to try again`) : ''];
}

function storyCard(story, cls = '') {
  const st = storyState(story);
  const cover = coverSpine(story);
  const b = el('button', { type: 'button', class: `story-card ${cls}${st.done ? ' is-read' : ''}${cover ? ' has-cover' : ''}`,
    onclick: () => storyScreen(story, st.at) },
    cover,
    el('span', { class: 'story-card-body' },
      el('span', { class: 'story-card-title' }, story.title, st.done ? icon('check') : ''),
      st.label ? el('span', { class: 'story-card-sub' }, st.label) : '',
      ...cardScore(story),
      storyMix(story)));
  return b;
}

// The story a stack offers: the one in progress, else the first unread, else the first.
const topOf = list => list.find(s => storyState(s).started) || list.find(s => !getStoryDone(s.id)) || list[0];

// A cell is reached when its stories are read (2, or all if fewer) and its first tries are mostly right
// (REACH / meetsBar in insights.js: the latest 10 first tries meet the bar, D-283). Q6 (everyday knowledge) is left out: a right answer
// there says little about the text (brain/clinical/comprehension-questions.md).
function cellReached(list) {
  if (!list.length) return false;
  const ids = new Set(list.map(s => s.id));
  const recs = loadStats().filter(r => !r.event && !r.practice && ids.has(r.story) && r.level !== 'Q6');
  const read = list.filter(s => getStoryDone(s.id)).length;
  return read >= Math.min(REACH.minStories, list.length) && meetsBar(recs.map(r => !!r.firstTry));   // latest answers (D-283)
}

// ---------- Home as levels (M3a, owner D-277, D-279, D-280) ----------
// Today's 3 x 3 grid becomes 9 levels in reading order: along a row, then down. Each tile is a soft
// coloured card (one tint per row, a touch deeper per column), a big number and a picture from the level's
// stories, picked so it differs from the tiles beside and above it. Tapping opens the level page.
const LEVEL_ROWS = [['Two-part sentences', 'and, but, so, because'], ['Longer two-part sentences', 'more of them in each story'],
  ['New sentence patterns', 'before / after, "was fixed by", "the man who"']];
const LEVEL_COLS = [['Easy questions', 'the answer is written in the story'], ['Medium questions', 'link two facts from the story'],
  ['Hard questions', 'read between the lines: why, feelings']];

function gridLevels() {
  const cells = STORIES.filter(s => s.grid);
  const rows = Math.max(0, ...cells.map(s => s.grid[0])), cols = Math.max(0, ...cells.map(s => s.grid[1]));
  const out = [];
  for (let r = 1; r <= rows; r++) for (let c = 1; c <= cols; c++) {
    const stories = cells.filter(s => s.grid[0] === r && s.grid[1] === c).sort(byLevel);
    if (stories.length) out.push({ n: (r - 1) * cols + c, r, c, stories });
  }
  const levelPictures = pickLevelPictures(out);
  out.forEach(L => { L.picture = levelPictures.get(L); });
  return out;
}
const levelOf = story => story?.grid && gridLevels().find(L => L.stories.includes(story));

// D-279, D-296: the place (background), main person and pose differ from every tile picked so far (all 9, not only
// the neighbours; the tiles left and above count double). A candidate is any one-scene picture task of the level's
// season stories (the bonus story's people never stand for a level, D-304). Lowest clash wins, story order on ties.
function pickLevelPictures(levels) {
  const picked = new Map(), at = new Map();
  const key = id => { const sc = ITEMS[id].scene, p = sc.people?.[0] || {}; return { bg: sc.bg, who: p.who || null, pose: p.pose || p.does || null }; };
  for (const L of levels) {
    const own = L.stories.filter(s => !isBonus(s));
    const cands = own.flatMap(s => s.sentences.filter(x => x.task === 'choose' && x.scene?.length === 1
      && ITEMS[x.scene[0]]?.scene?.people?.length).map(x => x.scene[0]));
    const nb = new Set([`${L.r},${L.c - 1}`, `${L.r - 1},${L.c}`]);
    const near = [...at].map(([pos, id]) => ({ w: nb.has(pos) ? 2 : 1, ...key(id) }));
    const clash = id => { const k = key(id); return near.reduce((n, o) => n + o.w * ((o.bg === k.bg ? 2 : 0) + (o.who === k.who ? 2 : 0) + (o.pose && o.pose === k.pose ? 1 : 0)), 0); };
    let best = null;
    for (const id of cands) if (best === null || clash(id) < clash(best)) best = id;
    picked.set(L, best); if (best) at.set(`${L.r},${L.c}`, best);
  }
  return picked;
}

function levelTile(L, { here = false } = {}) {
  const read = L.stories.filter(s => getStoryDone(s.id)).length;
  const pic = L.picture ? picture([L.picture]) : '';
  if (pic) pic.setAttribute('aria-hidden', 'true');
  return el('button', { type: 'button', class: `level-tile row-${Math.min(L.r, 3)} col-${Math.min(L.c, 3)}${here ? ' is-here' : ''}`,
    style: `--r:${L.r + 2};--c:${L.c + 1}`, onclick: () => levelScreen(L),
    'aria-label': `Level ${L.n}: ${L.stories.length} ${L.stories.length > 1 ? 'stories' : 'story'}, ${read} read${here ? '. You are here' : ''}` },
    here ? el('span', { class: 'here-tag' }, 'You are here') : '',
    el('span', { class: 'level-tile-text' },
      el('span', { class: 'level-num' }, String(L.n)),
      el('span', { class: 'level-name' }, `Level ${L.n}`),
      el('span', { class: 'level-count' }, `${L.stories.length} ${L.stories.length > 1 ? 'stories' : 'story'}`),
      el('span', { class: 'level-dots', 'aria-hidden': 'true' }, ...L.stories.map(s => el('span', { class: getStoryDone(s.id) ? 'on' : '' })))),
    el('span', { class: 'level-pic' }, pic));
}

function levelsSection() {
  const levels = gridLevels();
  if (!levels.length) return [];
  // "You are here": the level of the grid story in progress, else the first unread one (older stories may come first).
  const gridNext = ORDERED().filter(s => s.grid);
  const hereS = gridNext.find(s => storyState(s).started) || gridNext.find(s => !getStoryDone(s.id));
  const hereL = levels.find(L => L.stories.includes(hereS));
  const cols = Math.max(...levels.map(L => L.c)), rows = Math.max(...levels.map(L => L.r));
  const pos = (node, r, c) => { node.style.setProperty('--r', r); node.style.setProperty('--c', c); return node; };
  return [
    el('h2', { class: 'section-title' }, 'Stories'),
    el('p', { class: 'muted section-note' }, 'Go along each row, then down to the next. Every level is open.'),
    el('section', { class: 'level-grid', 'aria-label': 'Story levels' },
      pos(el('div', { class: 'level-arrow' }, 'Questions get harder →'), 1, `2 / span ${cols}`),
      ...Array.from({ length: cols }, (_, c) => pos(el('div', { class: `level-col-head c${c + 1}` },
        el('span', { class: 'lc-marks', 'aria-hidden': 'true' }, ...[1, 2, 3].map(n => el('span', { class: n <= c + 1 ? 'on' : '' }))),
        el('b', {}, LEVEL_COLS[c]?.[0] || `Questions ${c + 1}`), el('span', {}, LEVEL_COLS[c]?.[1] || '')), 2, c + 2)),
      ...Array.from({ length: rows }, (_, r) => pos(el('div', { class: `level-row-head row-${r + 1}` },
        el('b', {}, LEVEL_ROWS[r]?.[0] || `Sentences ${r + 1}`), el('span', {}, LEVEL_ROWS[r]?.[1] || '')), r + 3, 1)),
      ...levels.map(L => levelTile(L, { here: L === hereL }))),
  ];
}

// The level page: its stories as cards with covers, read ones ticked, the next one outlined; the level's
// sentence / question mix once at the top (its stories share it). Grouped by season when stories carry one (M3b).
function levelScreen(L) {
  const top = topOf(L.stories);
  const read = L.stories.filter(s => getStoryDone(s.id)).length;
  const seasons = [...new Set(L.stories.filter(s => !isBonus(s)).map(s => s.season || ''))];
  const bonus = L.stories.filter(isBonus);
  const cards = list => el('div', { class: 'shelf-row' }, ...list.map(s => storyCard(s, s === top && !getStoryDone(s.id) ? 'is-next' : '')));
  const seasonName = s => s.seasonTitle || s.season.replace(/-/g, ' ').replace(/^./, c => c.toUpperCase());
  const group = name => {
    const list = L.stories.filter(s => !isBonus(s) && (s.season || '') === name);
    return [name ? el('h3', { class: 'season-head' }, seasonName(list[0])) : '', cards(list)];
  };
  // The bonus story (D-304): set apart below the season, with the people he knows.
  const who = [...new Set(bonus.flatMap(s => (s.characters || []).map(c => c.name)).filter(n => n !== 'Max'))].slice(0, 2);
  const bonusPart = bonus.length ? [el('h3', { class: 'season-head bonus-head' },
    el('span', { class: 'bonus-tag' }, icon('star'), 'Bonus'), who.length ? `with ${who.join(' and ')}` : ''), cards(bonus)] : [];
  pageScreen(`Level ${L.n}`, button('home', 'Home', homeScreen, 'btn-small'), [
    el('p', { class: 'muted level-sub' }, [LEVEL_ROWS[L.r - 1]?.[0], LEVEL_COLS[L.c - 1]?.[0], `${read} of ${L.stories.length} read`].filter(Boolean).join('  ·  '),
      levelScore(L.stories) !== null ? el('strong', { class: 'level-score' }, `  ·  ${levelScore(L.stories)}% right`) : ''),
    el('div', { class: 'level-mix' }, storyMix(L.stories[0]), mixLegend()),
    ...seasons.flatMap(group),
    ...bonusPart,
  ]);
}

function mixLegend() {
  return el('div', { class: 'mix-legend', 'aria-hidden': 'true' },
    el('span', {}, el('span', { class: 'units' }, ...[9, 10, 11, 12].map(n => el('span', { class: `sq ${stepShade(n)}` }))),
      'one square per sentence; the number is its step, darker is harder'),
    el('span', {}, el('span', { class: 'units' }, ...['Q1', 'Q3', 'Q5', 'Q7'].map(qDot)),
      'one dot per question; Q1 find it → Q7 the big picture, darker is more abstract'));
}

// Stories outside the levels: the benchmark and the longer reads (listed under "More stories").
function moreStoriesSection() {
  const bench = STORIES.find(s => s.id === BENCHMARK);
  const longer = STORIES.filter(isLonger);
  return [
    bench ? el('div', { class: 'grid-bench' }, el('span', { class: 'grid-bench-k' }, 'Just right: the benchmark'), storyCard(bench, 'bench')) : '',
    longer.length ? el('h3', { class: 'sub-title' }, 'Longer reads') : '',
    longer.length ? el('p', { class: 'muted section-note' }, 'The same steps, with longer sentences and harder words.') : '',
    longer.length ? el('div', { class: 'longer-row' }, ...longer.map(s => storyCard(s))) : '',
  ];
}
function legacySection() {
  const old = STORIES.filter(isLegacy);
  return old.length ? [el('h2', { class: 'section-title' }, 'Legacy'),
    el('p', { class: 'muted section-note' }, 'Earlier stories, kept for reference.'),
    el('div', { class: 'longer-row' }, ...old.map(s => storyCard(s)))] : [];
}

// The all-steps story (js/assessment.js): one story from step 1 to 19, in chapters.
// His first tries give a reading of where he stands (shown on Progress).
function allStepsGroup() {
  const cs = checkStory();
  if (!cs) return '';
  const b = button(cs.done ? 'check' : cs.started ? 'next' : 'book', cs.title, checkHome, `btn-large${cs.done ? ' is-read' : ''}`);
  b.querySelector('.btn-label').append(el('span', { class: 'btn-sub' }, ['Steps 1 to 19', cs.label].filter(Boolean).join('  ·  ')));
  return el('section', { class: 'story-group band-all', 'aria-labelledby': 'band-all' },
    el('div', { class: 'story-group-head' },
      el('h3', { id: 'band-all' }, 'All the steps', el('span', { class: 'band-range' }, 'Easy to hard, in three chapters'))),
    el('div', { class: 'level-list' }, b));
}

// ---------- home ----------
// A big "Continue" card first (the story in progress, or the next unread one),
// then all stories, then sentence practice.
function homeScreen() {
  const next = nextStory();
  const st = next && storyState(next);
  show([
    el('h1', { tabindex: '-1', 'data-focus': '' }, 'Reading Practice'),
    el('div', { class: 'home-tools' },
      profileChip(),
      button('chart', 'Progress', progressScreen, 'btn-small'),
      button('settings', 'Settings', settingsScreen, 'btn-small')),
    next ? el('div', { class: 'level-list' },
      el('h2', { class: 'section-title' }, st.started ? 'Continue' : 'Next story'),
      storyButton(next, 'btn-large btn-continue')) : '',
    ...levelsSection(),
    ...everydaySection(),
    ...smalltalkSection(),
    ...wordsSection(),
    el('h2', { class: 'section-title' }, 'More stories'),
    ...moreStoriesSection(),
    ...storyGroups(),
    allStepsGroup(),
    ...legacySection(),
    el('h2', { class: 'section-title' }, 'Sentence practice'),
    el('div', { class: 'level-list' },
      ...LEVELS.filter(l => !isWordSet(l)).map(level =>
        button(`#${level.id}`, level.name, () => startLevel(level), 'btn-large'))),
  ]);
  app.dataset.screen = 'home';
}

// ---------- the word row (M3a): 3 sets of 12 single words and short phrases, each with a picture ----------
// In levels.json as sets with "row": "words"; they play in the sentence-practice screen (read, then choose a picture).
const isWordSet = level => level.row === 'words';
function wordsSection() {
  const sets = LEVELS.filter(isWordSet);
  if (!sets.length) return [];
  return [
    el('h2', { class: 'section-title' }, 'Words'),
    el('p', { class: 'muted section-note' }, 'Single words and short phrases, each with a picture.'),
    el('div', { class: 'doc-row word-row' }, ...sets.map(set => {
      const done = getStoryDone(`words-${set.id}`);
      const first = set.items[0];
      let pic = '';
      try { pic = picture(first.scene); pic.setAttribute('aria-hidden', 'true'); } catch { pic = ''; }
      return el('button', { type: 'button', class: `story-card word-tile${done ? ' is-read' : ''}`, onclick: () => startLevel(set) },
        el('span', { class: 'word-pic' }, pic),
        el('span', { class: 'story-card-body' },
          el('span', { class: 'story-card-title' }, set.name, done ? icon('check') : ''),
          el('span', { class: 'story-card-sub' }, `${set.items.length} words`)));
    })),
  ];
}

// ---------- who is reading (profiles) ----------
// Shown at every start (UX): one tap, no password. The last one used is outlined, not
// pre-chosen. Progress, answers and stats are kept per profile (dataKey); settings are shared.
const currentProfile = () => PROFILES.find(p => p.id === getSettings().reader) || PROFILES[0];
function profileBadge(p, cls) {
  return el('span', { class: cls, style: `background:${p.tint}`, 'aria-hidden': 'true' }, p.name[0]);
}
function profileChip() {
  const p = currentProfile();
  const b = el('button', { class: 'btn btn-small profile-chip', type: 'button', onclick: () => profileScreen({ fromHome: true }) },
    profileBadge(p, 'profile-dot'), el('span', { class: 'btn-label' }, p.name));
  b.setAttribute('aria-label', `${p.name} is reading. Change`);
  return b;
}
function profileScreen({ fromHome = false } = {}) {
  const last = getSettings().reader;
  show([
    fromHome ? el('div', { class: 'home-tools' }, button('home', 'Home', homeScreen, 'btn-small')) : '',
    el('h1', { tabindex: '-1', 'data-focus': '' }, 'Who is reading?'),
    el('div', { class: 'profile-cards' }, ...PROFILES.map(p => {
      const b = el('button', { class: `btn profile-card${p.id === last ? ' last' : ''}`, type: 'button',
        onclick: () => {
          setSetting('reader', p.id);
          if (p.id === 'patient' && shouldAskPin()) pinScreen(p, () => { skipPin(); homeScreen(); }); else homeScreen(); } },
        profileBadge(p, 'profile-initial'), el('span', { class: 'profile-name' }, p.name),
        p.note ? el('span', { class: 'profile-note' }, p.note) : '',
        // "Last time": a small chip, not an outline (an outline looks like the focus ring)
        p.id === last ? el('span', { class: 'profile-last' }, icon('time'), 'Last time') : '');
      return b;
    })),
  ]);
}

// His PIN, typed once per device by a helper: brings his progress here and keeps it saved (D-345).
// "Not now" always works: the app is never locked.
function pinScreen(p, leave) {
  let pin = '', busy = false;
  const dots = el('div', { class: 'pin-dots', role: 'img' }), note = el('p', { class: 'pin-note', 'aria-live': 'polite' }, '');
  const draw = () => {
    dots.replaceChildren(...[0, 1, 2, 3].map(i => el('span', { class: i < pin.length ? 'on' : '' })));
    dots.setAttribute('aria-label', `${pin.length} of 4 numbers`);
  };
  const type = async d => {
    if (busy) return;
    pin += d; note.textContent = ''; draw();
    if (pin.length < 4) return;
    busy = true; note.textContent = 'One moment…';
    let ok = false, failed = false;
    try { ok = await connectWithPin(pin); } catch { failed = true; }
    if (ok) return;                                    // the page opens again, connected
    busy = false; pin = ''; draw();
    note.textContent = failed ? 'That did not work here. Use the private link instead.' : 'That PIN does not match. Try again.';
  };
  const key = d => el('button', { class: 'btn pin-key', type: 'button', onclick: () => type(d) }, d);
  const erase = button('back', 'Erase', () => { if (!busy) { pin = pin.slice(0, -1); draw(); } }, 'btn-small pin-erase');
  draw();
  show([
    el('div', { class: 'home-tools' }, button('next', 'Not now', leave, 'btn-small')),
    el('h1', { tabindex: '-1', 'data-focus': '' }, `PIN for ${p.name}`),
    el('p', { class: 'muted' }, 'Only once on this device.'),
    dots, note,
    el('div', { class: 'pin-pad' }, ...'123456789'.split('').map(key), el('span'), key('0'), erase),
  ]);
}

// ---------- progress ----------
// Save a copy (for the owner / therapist). Inside the Claude app the page sits in a
// frame that may block downloads silently, so the data is also shown as text with Copy.
function saveCopyScreen({ back }) {
  const json = JSON.stringify(exportData());
  const name = `reading-progress-${new Date().toISOString().slice(0, 10)}.json`;
  const box = el('textarea', { class: 'copy-box', readonly: '', rows: '6', 'aria-label': 'Progress data' });
  box.value = json;
  const note = el('p', { class: 'muted', 'aria-live': 'polite' }, '');
  const download = button('save', 'Download file', () => {
    const a = el('a', { href: URL.createObjectURL(new Blob([json], { type: 'application/json' })), download: name });
    document.body.append(a); a.click(); a.remove();
    note.textContent = 'If no file appeared, use Copy instead.';
  }, 'btn-small');
  const copy = button('check', 'Copy', async () => {
    let ok = false;
    try { await navigator.clipboard.writeText(json); ok = true; } catch { /* blocked in a frame */ }
    if (!ok) { box.focus(); box.select(); try { ok = document.execCommand('copy'); } catch { /* old browser */ } }
    note.textContent = ok ? 'Copied. Paste it into a message or a note.' : 'Select the text above and copy it.';
  }, navigator.canShare ? 'btn-small' : 'btn-small btn-primary');
  // Send: the tablet's own share sheet (Mail, Messages, Files). Safari may refuse .json, so .txt is the second try.
  const files = [[name, 'application/json'], [name.replace('.json', '.txt'), 'text/plain']]
    .map(([n, type]) => new File([json], n, { type })).filter(f => navigator.canShare?.({ files: [f] }));
  const send = files.length ? button('next', 'Send', async () => {
    try { await navigator.share({ files: [files[0]], title: 'Reading progress' }); note.textContent = 'Done.'; }
    catch (e) { note.textContent = e.name === 'AbortError' ? 'Not sent.' : 'That did not work. Use Copy instead.'; }
  }, 'btn-small btn-primary') : '';
  const answers = (exportData().data[dataKey('stats:v1')] || []).filter(r => !r.event).length;
  pageScreen('Save a copy', button('back', 'Back', back, 'btn-small'), [
    el('section', { class: 'p-card' },
      el('p', {}, `${answers} answers on this device, for this reader.`),
      el('p', { class: 'muted' }, send ? 'Send it by email or message, download the file, or copy the text.' : 'Download the file, or copy the text and paste it into a message to send it.'),
      el('div', { class: 'copy-actions' }, send, copy, download), note, box),
    restoreCard()]);
}

// Cloud save on the Progress screen: is it saved, when, and a button to do it now.
function cloudCard() {
  const line = el('p', { 'aria-live': 'polite' });
  const b = button('save', 'Save now', saveNow, 'btn-small');
  const connect = button('save', 'Connect with PIN', () => pinScreen(PROFILES[0], progressScreen), 'btn-small');
  const draw = () => {
    const { status, lastSaved } = cloudStatus();
    const d = lastSaved && new Date(lastSaved);
    const when = d ? `${d.toDateString() === new Date().toDateString() ? 'today' : d.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })} at ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}` : '';
    const last = when ? ` Last saved ${when}.` : '';
    line.textContent = {
      saving: 'Saving…',
      saved: `Everything is saved. Last saved ${when}.`,
      waiting: `Not saved online yet. It will try again by itself.${last}`,
      refused: `The save link does not work. Progress is still on this device.${last}`,
    }[status] || 'Progress is saved on this device only.';
    b.setAttribute('aria-disabled', String(status === 'saving'));
    b.style.display = status === 'off' ? 'none' : '';
    connect.style.display = status === 'off' && getSettings().reader === 'patient' ? '' : 'none';
  };
  const onStatus = () => { if (line.isConnected) draw(); else window.removeEventListener('cloudstatus', onStatus); };
  draw();
  setTimeout(() => { draw(); window.addEventListener('cloudstatus', onStatus); });
  return card('Cloud save', '', line, el('div', { class: 'copy-actions' }, b, connect));
}

// Restore a saved copy: pick the file, see what it holds, then confirm on the page (no popup).
function restoreCard() {
  const status = el('div', { 'aria-live': 'polite' });
  const input = el('input', { type: 'file', accept: '.json,.txt,application/json,text/plain', hidden: '' });
  input.addEventListener('change', async () => {
    const file = input.files[0]; input.value = '';
    if (!file) return;
    const copy = parseCopy(await file.text());
    if (!copy) { status.replaceChildren(el('p', {}, 'This file is not a saved copy from this app. Nothing was changed.')); return; }
    const when = copy.exported ? new Date(copy.exported).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'an unknown day';
    const stats = copy.data[dataKey('stats:v1')];
    const answers = Array.isArray(stats) ? stats.filter(r => !r.event).length : 0;
    const replace = button('check', 'Replace', () => {
      const ok = restoreData(copy.data);
      if (ok) markRestored();
      status.replaceChildren(el('p', {}, ok
        ? 'Restored. The progress from the copy is on this device now.'
        : 'This device would not save it. Nothing was changed.'));
    }, 'btn-small btn-primary');
    const cancel = button('cross', 'Cancel', () => status.replaceChildren(el('p', { class: 'muted' }, 'Nothing was changed.')), 'btn-small');
    status.replaceChildren(
      el('p', {}, `Copy from ${when}: ${answers} answers for this reader. Replace the progress on this device with it?`),
      el('div', { class: 'copy-actions' }, replace, cancel));
  });
  return el('section', { class: 'p-card' },
    el('h2', {}, 'Restore a copy'),
    el('p', { class: 'muted' }, 'Put progress back from a file saved with Download file, for example on a new device.'),
    el('div', { class: 'copy-actions' }, button('again', 'Choose file', () => input.click(), 'btn-small')),
    input, status);
}

// A long page: topbar + scrolling column (frame layout, content from the top).
function pageScreen(title, topButton, body) {
  show([
    el('div', { class: 'topbar story-top' }, topButton,
      el('h1', { class: 'story-title', tabindex: '-1', 'data-focus': '' }, title),
      el('span', { class: 'topbar-spacer', 'aria-hidden': 'true' })),
    el('div', { class: 'frame-main page-scroll', tabindex: '0', role: 'region', 'aria-label': title }, ...body),
  ], { mode: 'frame-mode page-mode' });
}

const card = (title, info, ...children) => el('section', { class: 'p-card' },
  el('div', { class: 'p-card-head' }, el('h2', {}, title), info || ''), ...children);

const FELT = { easy: 'Easy', medium: 'Medium', hard: 'Hard', mixed: 'mixed' };
const srOnly = text => el('span', { class: 'visually-hidden' }, text);
// Question groups: named by what the question asks, so they don't clash with
// his own Easy / Medium / Hard ratings.
const Q_GROUPS = [['Find and check', ['Q1', 'Q2']], ['Connect', ['Q3', 'Q4']], ['Why, and the big picture', ['Q5', 'Q6', 'Q7']]];
const STATUS_TEXT = { reached: 'reached', working: 'working on', tried: 'tried', 'not-yet': 'not yet' };

// What he can do now, what's next, and how it has gone. All visible to him
// (owner: "he'll see errors reduce"). No praise words, no streaks; never red;
// a level, once reached, never goes down. Listen is never shown as a rate.
// The main view is short; the rest is behind "More details".
function progressScreen({ details = false } = {}) {
  navigator.storage?.persist?.();
  const d = insights();
  const now = anyStepInfo(d.now);
  const next = nextStory();
  const nextSt = next && anyStepInfo(next.steps?.max);

  // 1. The horizon: one plain line, its example, and the next story.
  const horizon = el('section', { class: 'p-card horizon' },
    el('p', { class: 'horizon-now' }, `You are on step ${now.n}: ${now.name.toLowerCase()}`),
    el('p', { class: 'horizon-ex' }, now.ex[0], el('mark', {}, now.ex[1]), now.ex[2]),
    d.top ? el('p', { class: 'muted' }, `Reached: step ${d.top}.`) : '',
    next ? el('div', { class: 'horizon-next' },
      el('span', {}, `Next story: ${next.title}`,
        nextSt ? el('span', { class: 'btn-sub' }, `Up to step ${nextSt.n}: ${nextSt.name.toLowerCase()}`) : ''),
      button('next', 'Start', () => storyScreen(next, storyState(next).at), 'btn-small btn-primary')) : '');

  // 2. Reading steps 1-10. Status by shape as well as colour (check = reached).
  const cells = el('div', { class: 'step-cells', role: 'list', 'aria-label': `Reading steps 1 to ${d.steps.length}` },
    ...d.steps.map(s => {
      const score = s.items >= 3 ? `${s.right} of ${s.items}` : s.items ? `${s.items} so far` : '';
      return el('div', { class: `step-cell ${s.status}`, role: 'listitem' },
        srOnly(`Step ${s.n}, ${anyStepInfo(s.n).name}: ${STATUS_TEXT[s.status]}${score ? `, ${score} right first try` : ''}.`),
        el('span', { class: 'step-n', 'aria-hidden': 'true' }, String(s.n)),
        s.status === 'reached' ? el('span', { class: 'step-mark', 'aria-hidden': 'true' }, icon('check'))
          : el('span', { class: 'step-score', 'aria-hidden': 'true' }, s.status === 'working' ? 'now' : s.items >= 3 ? `${s.right}/${s.items}` : ''));
    }));
  const legend = el('p', { class: 'p-legend', 'aria-hidden': 'true' },
    el('span', { class: 'swatch reached' }), 'reached', el('span', { class: 'swatch working' }), 'working on',
    el('span', { class: 'swatch tried' }), 'tried', el('span', { class: 'swatch not-yet' }), 'not yet');

  // 3. Questions by kind; his own rating in its own column ("You said").
  const qRows = Q_GROUPS.map(([group, lv]) => el('div', { class: 'q-band' },
    el('span', { class: 'q-band-name' }, group),
    ...lv.map(l => {
      const x = d.levels.find(v => v.level === l);
      return el('div', { class: 'q-row' },
        el('span', { class: 'q-name' }, levelInfo(l).name),
        el('span', { class: 'bar', 'aria-hidden': 'true' }, el('span', { class: 'bar-fill', style: `width:${x.pct || 0}%` })),
        el('span', { class: 'q-score' }, x.items ? `${x.right} of ${x.items} right` : 'not tried'),
        el('span', { class: 'q-felt' }, ...(x.felt
          ? [x.felt !== 'mixed' ? icon(x.felt) : '', `You said: ${FELT[x.felt]}`] : [])));
    })));

  // 4. Details: story by story, how it felt vs how it went, the rule.
  const detailNodes = [];
  if (details) {
    const stories = d.byStory.length
      ? el('div', { class: 'story-bars' }, ...d.byStory.map(s => el('div', { class: `story-bar${s.harder ? ' harder' : ''}` },
          el('span', { class: 'story-bar-col', 'aria-hidden': 'true' }, el('span', { class: 'bar-fill', style: `height:${s.pct}%` })),
          el('span', { class: 'story-bar-label' }, s.title, s.harder ? srOnly(' (a harder story)') : ''),
          el('span', { class: 'story-bar-pct' }, `${s.right} of ${s.items}`))))
      : el('p', { class: 'muted' }, 'Finish a story to see it here.');
    detailNodes.push(
      card('Right first try, story by story', '', stories,
        d.byStory.some(s => s.harder) ? el('p', { class: 'p-legend' }, el('span', { class: 'harder-mark', 'aria-hidden': 'true' }, '▲'), 'a harder story started here') : ''),
      card('What you said, and how it went', '',
        ...['easy', 'medium', 'hard'].map(k => el('p', { class: 'felt-line' }, icon(k),
          `You said ${FELT[k]}: ${d.felt[k].right} right first try, ${d.felt[k].wrong} not first try.`))),
      el('div', { class: 'p-counts' },
        ...[[storiesFinished(id => STORIES.some(s => s.id === id)), 'stories finished'], [d.counts.questions, 'questions answered'],
            [d.counts.pictures, 'pictures chosen']].map(([n, l]) =>
          el('div', { class: 'p-count' }, el('span', { class: 'p-num' }, String(n)), el('span', {}, l)))),
      el('p', { class: 'p-rule' }, `A step is reached at 8 out of 10 right first try. Practice answers (re-reads) are not counted: ${d.counts.practice} so far.`));
  }

  const save = button('save', 'Save a copy', () => saveCopyScreen({ back: () => progressScreen({ details }) }), 'btn-small');

  // The reading check (a benchmark of steps 1-19), when one was done.
  const chk = checkSummary();
  const list = st => chk.res.filter(r => r.status === st).map(r => r.step);
  const checkCard = chk ? card('Elm Street story: first tries', button('chart', 'How it went', () => checkResults({ back: () => progressScreen() }), 'btn-small'),
    ...[['managing', 'Read well'], ['nearly', 'Nearly there'], ['notyet', 'Still working on']]
      .filter(([st]) => list(st).length)
      .map(([st, label]) => el('p', { class: 'felt-line' }, `${label}: step${list(st).length > 1 ? 's' : ''} ${list(st).join(', ')}`))) : '';

  // Small talk (M3c): first-try replies by kind of line.
  const talk = smalltalkSummary(loadStats());
  const talkCard = talk ? card('Small talk', '', ...talk.rows.map(g => el('div', { class: 'q-row' },
    el('span', { class: 'q-name' }, g.name),
    el('span', { class: 'bar', 'aria-hidden': 'true' }, el('span', { class: 'bar-fill', style: `width:${Math.round(100 * g.right / g.items)}%` })),
    el('span', { class: 'q-score' }, `${g.right} of ${g.items} right`)))) : '';

  pageScreen('Progress', button('home', 'Home', homeScreen, 'btn-small'), [
    horizon,
    card('Reading steps', button('info', 'How it works', stepsInfoScreen, 'btn-small'), cells, legend),
    checkCard,
    card('Questions', button('info', 'How it works', questionsInfoScreen, 'btn-small'), ...qRows),
    talkCard,
    ...detailNodes,
    cloudCard(),
    el('div', { class: 'p-foot' },
      details ? button('back', 'Fewer details', () => progressScreen(), 'btn-small')
              : button('chart', 'More details', () => progressScreen({ details: true }), 'btn-small'),
      save),
  ]);
  if (details) app.scrollTop = app.scrollHeight;
}

// ---------- how it works ----------
function stepsInfoScreen() {
  const d = insights();
  pageScreen('Reading steps', button('back', 'Back', progressScreen, 'btn-small'), [
    el('p', { class: 'info-lead' }, 'Each step adds one thing. The new part is marked. Stories go up one step at a time.'),
    el('ol', { class: 'ladder' }, ...STEPS.map(s => {
      const st = d.steps.find(x => x.n === s.n);
      return el('li', { class: `ladder-row ${st.status}${s.n === d.now ? ' now' : ''}` },
        el('span', { class: 'ladder-n' }, String(s.n)),
        el('span', { class: 'ladder-text' }, s.ex[0], el('mark', {}, s.ex[1]), s.ex[2]),
        el('span', { class: 'ladder-tag' }, s.n === d.now ? 'You are here' : `+ ${s.name.toLowerCase()}`),
        st.status === 'reached' ? srOnly(' (reached)') : '');
    })),
  ]);
}

function questionsInfoScreen() {
  const dots = from => el('span', { class: 'src-dots' },
    srOnly(from === 'know' ? 'Answer from what you know.' : from === 'all' ? 'Answer from the whole story.'
      : `Answer from sentence ${from.join(', ')}.`),
    ...(from === 'know' ? [el('span', { class: 'src-know', 'aria-hidden': 'true' }, 'what you know')]
      : MINI_STORY.map((_, i) => el('span', { class: `src-dot${from === 'all' || from.includes(i + 1) ? ' on' : ''}`, 'aria-hidden': 'true' }))));
  pageScreen('Question levels', button('back', 'Back', progressScreen, 'btn-small'), [
    el('ol', { class: 'mini-story' }, ...MINI_STORY.map(t => el('li', {}, t))),
    el('p', { class: 'info-lead' }, 'The dots show which sentences the answer comes from. Going down, the answer is harder to find.'),
    ...Q_GROUPS.map(([group, lv]) => el('div', { class: 'q-band info' },
      el('span', { class: 'q-band-name' }, group),
      ...QUESTION_LEVELS.filter(x => lv.includes(x.level)).map(x => el('div', { class: 'info-q' },
        el('span', { class: 'q-name' }, x.name, el('span', { class: 'q-code' }, x.level)),
        el('span', { class: 'info-qa' }, el('span', {}, x.q), el('strong', {}, x.a), el('span', { class: 'muted' }, x.how)),
        dots(x.from))))),
  ]);
}

// ---------- settings ----------
// A row of big option buttons (icon-free words, aria-pressed), one per choice.
function optionRow(title, hint, name, choices) {
  const current = getSettings()[name];
  const hintId = `hint-${name}`;
  const buttons = choices.map(([value, label]) => {
    const b = el('button', { class: 'btn option', type: 'button', 'aria-pressed': String(current === value),
      'aria-describedby': hintId }, label);
    b.addEventListener('click', () => {
      setSetting(name, value);
      if (name === 'textSize') applyTextSize(value);
      buttons.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      document.body.classList.toggle('tester-mode', isTester());
    });
    return b;
  });
  return el('div', { class: 'toggle-row', role: 'group', 'aria-label': title },
    el('span', {}, title, el('span', { class: 'toggle-hint', id: hintId }, hint)),
    el('span', { class: 'option-group' }, ...buttons));
}

// Erase all progress and answers (settings are kept). Two taps: the first only asks.
function startFreshRow() {
  const status = el('span', { class: 'toggle-hint', 'aria-live': 'polite' }, `Erase ${currentProfile().name}'s progress, answers and ratings. Settings stay.`);
  let armed = false;
  const b = button('again', 'Start fresh', () => {
    if (!armed) {
      armed = true;
      b.querySelector('.btn-label').textContent = 'Yes, erase';
      status.textContent = `Tap "Yes, erase" to erase ${currentProfile().name}'s progress. This cannot be undone.`;
      return;
    }
    // Only the current reader's data (the patient's, or the tester's copy).
    const prefix = dataKey('');
    for (const k of Object.keys(localStorage))
      if (k.startsWith(prefix) && !k.startsWith('reading-therapy:settings') &&
          (isTester() || !k.startsWith('reading-therapy:tester:'))) localStorage.removeItem(k);
    markCleared(isTester() ? 'tester' : 'patient');
    homeScreen();
  }, 'btn-small');
  return el('div', { class: 'toggle-row' }, el('span', {}, 'Progress', status), el('span', { class: 'option-group' }, b));
}

// From a story, `back` returns to the same place in it (the story keeps its state).
function settingsScreen({ back = null } = {}) {
  // A scrolling page (fix 2026-12-26: as a frame, the rows were squashed and the top ones cut off on a landscape tablet).
  pageScreen('Settings', back ? button('book', 'Story', back, 'btn-small') : button('home', 'Home', homeScreen, 'btn-small'), [
      optionRow('Rest of the story', 'Show upcoming sentences in grey, or hide them until you reach them.',
        'showRest', [[true, 'Show'], [false, 'Hide']]),
      optionRow('Highlight', 'Strong: a clear band. Subtle: the sentence is just dark blue, for reading in context.',
        'highlight', [['strong', 'Strong'], ['subtle', 'Subtle']]),
      optionRow('Layout', 'Lines: one sentence per line. Paragraph: the story as normal paragraphs (smaller tap areas: Back and Next always work).',
        'layout', [['lines', 'Lines'], ['paragraph', 'Paragraph']]),
      optionRow('Pictures', 'At once: the pictures show with the sentence. After Ready: read first, then press Ready to see them.',
        'pictures', [['now', 'At once'], ['ready', 'After Ready']]),
      optionRow('Questions', 'With each sentence: a question comes right after the sentences it is about. At the end: all questions after the story.',
        'questions', [['inline', 'With each sentence'], ['end', 'At the end']]),
      optionRow('Question sentences', 'Highlight the sentences a question is about, for every question (with each sentence, at the end, and the harder ones).',
        'sources', [['show', 'Show'], ['hide', 'Hide']]),
      optionRow('Difficulty marks', 'On a question: a small amber meter (more filled, a more abstract question), and its sentences get a teal edge (darker, a harder sentence). Same colours as the story grid.',
        'marks', [['show', 'Show'], ['hide', 'Hide']]),
      optionRow('Text size', 'The − and + buttons beside Settings change it too.',
        'textSize', [[0.85, 'Small'], [1, 'Normal'], [1.15, 'Large'], [1.3, 'Larger'], [1.5, 'Largest']]),
      aboutMeRow(),
      startFreshRow(),
      // Quick skim of every story, its pictures and questions, without playing them (owner, D-312)
      el('div', { class: 'toggle-row' },
        el('span', {}, 'Review all stories', el('span', { class: 'toggle-hint' }, 'Every story on one page: sentences, picture choices and questions, with the answers marked. For checking, not for reading practice.')),
        el('a', { class: 'btn', href: 'story-review.html', target: '_blank', rel: 'noopener' }, icon('book'), el('span', { class: 'btn-label' }, 'Open'))),
      el('div', { class: 'toggle-row' },
        el('span', {}, 'Review the small talk', el('span', { class: 'toggle-hint' }, 'Every talk on one page. Change any line, then copy your changes.')),
        el('a', { class: 'btn', href: 'talks-review.html', target: '_blank', rel: 'noopener' }, icon('chat'), el('span', { class: 'btn-label' }, 'Open'))),
  ]);
}

// ---------- levels ----------
function startLevel(level) {
  readScreen({ level, queue: level.items, index: 0 });
}

function readScreen(session) {
  const item = session.queue[session.index];
  let listened = false;
  const actions = el('div', { class: 'action-slot' });
  const hint = () => el('div', { class: 'slot-hint', 'aria-hidden': 'true' }, icon('pointer'), 'Choose a picture');
  const task = pictureTask(item, {
    context: { level: session.level.id },
    listened: () => listened,
    onAnswered: () => showNextLater(actions, 'Next', () => nextInLevel(session)),
  });
  const taskPanel = el('div', { class: 'task-panel' });
  if (task.revealed) {
    taskPanel.append(task.area, task.feedback);
    actions.append(hint());
  } else {
    const placeholder = readPlaceholder(true);
    taskPanel.append(placeholder);
    actions.append(guardedButton('check', 'Ready', () => {
      task.revealed = true;
      taskPanel.replaceChildren(task.area, task.feedback);
      actions.replaceChildren(hint());
      task.area.querySelector('.choice')?.focus();
    }, 'btn-primary'));
  }
  const speaker = speechAvailable ? speakerButton(() => { listened = true; speak(item.text); }) : '';

  // Same split layout as stories, so controls are always in the same place.
  show([
    el('div', { class: 'topbar story-top' },
      button('home', 'Home', homeScreen, 'btn-small'),
      el('h1', { class: 'story-title' }, isWordSet(session.level) ? `Words: ${session.level.name}` : `Level ${session.level.id}: ${session.level.name}`),
      el('p', { class: 'story-meta' }, `${session.index + 1} / ${session.queue.length}`)),
    el('div', { class: 'text-panel level-panel' },
      el('div', { class: 'read-row' }, speaker,
        el('p', { class: 'sentence', tabindex: '-1', 'data-focus': '' }, item.text))),
    taskPanel,
    el('div', { class: 'action-bar' }, el('div', { class: 'action-slot' }), actions),
  ], { mode: 'story-mode' });
}

function nextInLevel(session) {
  session.index++;
  if (session.index < session.queue.length) readScreen(session);
  else levelDoneScreen(session);
}

function levelDoneScreen(session) {
  if (isWordSet(session.level)) markStoryDone(`words-${session.level.id}`);
  frameScreen({
    topButton: button('home', 'Home', homeScreen, 'btn-small'),
    title: isWordSet(session.level) ? 'Set done' : 'Level complete',
    body: [el('p', { class: 'muted big' }, `You finished “${session.level.name}”.`)],
    right: guardedButton('again', 'Again', () => startLevel(session.level), 'btn-primary'),
  });
}

// ---------- stories ----------
// Split screen: the whole story on the left, the picture task on the right.
// The screen stays put while the reader moves: only the highlight (and the Listen
// button beside it) moves. Tap any sentence read so far to go back to it; tap the
// next one (or Next) to go on. You can never skip past an unanswered picture.
//   furthest: the furthest sentence reached (saved, so Pause / resume work)
//   view:     the highlighted sentence (screen only)

function storyText(story, current, { showRest }) {
  const text = el('div', { class: 'story-text' });
  story.paragraphs.forEach(para => {
    const p = el('p', { class: 'story-para' });
    for (const s of para) {
      const i = story.sentences.findIndex(x => x.id === s.id);
      let cls = 'story-s';
      const attrs = { 'data-i': String(i) };
      if (i < current) cls += ' earlier';
      else if (i === current) cls += ' current';
      else {
        cls += showRest ? ' upcoming' : ' hidden';
        if (!showRest) attrs['aria-hidden'] = 'true';
      }
      p.append(el('span', { class: cls, ...attrs }, s.text), ' ');
    }
    text.append(p);
  });
  return text;
}

// Scrolling: the text stays still. The panel only scrolls when the current
// sentence is (partly) out of view, and then brings it to one third down.

function storyScreen(story, startIndex) {
  const total = story.sentences.length;
  if (startIndex >= total) {
    const qi = startIndex - total;
    return qi < normalQuestions(story).length ? questionScreen(story, qi) : storyEndScreen(story);
  }
  if (startIndex === 0) clearAsked(story);                // a fresh reading asks every question
  let settings = getSettings();
  let furthest = startIndex, view = startIndex, lastMove = 0, rereadTimer;
  setStoryIndex(story.id, furthest);
  const tasks = new Map();         // sentence index -> picture task (kept while the story is open)
  const listened = new Set();      // sentence indexes the reader listened to

  const panelCls = () => 'text-panel story-panel' + (settings.highlight === 'subtle' ? ' hl-subtle' : '') +
    (settings.layout === 'paragraph' ? ' layout-para' : '');
  const textEl = storyText(story, view, settings);
  const textPanel = el('div', { class: panelCls(), 'data-story': story.id,
    tabindex: '0', role: 'region', 'aria-label': 'Story. Tap a sentence, or use the arrow keys, to move.' }, textEl);
  const spans = [...textEl.querySelectorAll('.story-s')];
  const speaker = speechAvailable ? speakerButton(() => {
    listened.add(view);
    ensureVisible(textPanel);
    speak(story.sentences[view].text);
  }) : null;
  if (speaker) textEl.prepend(speaker);

  const counter = el('span', {});
  const dots = story.paragraphs.map(() => el('span', { class: 'dot', 'aria-hidden': 'true' }));
  const top = el('div', { class: 'topbar story-top' },
    button('pause', 'Pause', homeScreen, 'btn-small'),
    el('h1', { class: 'story-title' }, story.title),
    el('div', { class: 'story-meta' }, ...dots, counter, textSizeControl(),
      button('settings', 'Settings', () => { stopSpeaking(); settingsScreen({ back: resume }); }, 'btn-small btn-settings')));
  const taskPanel = el('div', { class: 'task-panel' });
  const status = el('p', { class: 'visually-hidden', 'aria-live': 'polite' }, '');
  const leftSlot = el('div', { class: 'action-slot' });
  const rightSlot = el('div', { class: 'action-slot' });

  const item = i => story.sentences[i];
  // Tasks answered before where this visit started: shown fresh, optional (practice).
  // A story finished before (Read again): every task is practice and optional.
  const reread = Boolean(getStoryDone(story.id));
  const answeredBefore = new Set();
  for (let i = 0; i < (reread ? total : startIndex); i++) answeredBefore.add(i);
  const taskFor = (i, { fresh = false } = {}) => {
    if (!item(i).hasTask) return null;
    // Answered in an earlier visit: fresh pictures, to try again as practice.
    // Answered in this visit: stays answered (a redo right away would be pointless).
    if (fresh && answeredBefore.has(i) && tasks.get(i)?.isDone()) tasks.delete(i);
    if (!tasks.has(i)) {
      const practice = answeredBefore.has(i);
      tasks.set(i, (item(i).isBuild ? storyBuildTask : pictureTask)(item(i), {
        context: { story: story.id, ...(practice ? { practice: true } : {}) },
        listened: () => listened.has(i),
        practice,
        onAnswered: () => {
          // Save as soon as it is answered, so Pause then resume doesn't repeat it.
          if (i === furthest) setStoryIndex(story.id, i + 1);
          setTimeout(() => { if (view === i && rightSlot.isConnected) renderActions(true); }, 400);
          paint();
        },
      }));
    }
    return tasks.get(i);
  };
  const answered = i => !item(i).hasTask || answeredBefore.has(i) || taskFor(i).isDone();
  // Tester profile: every sentence counts as done, so Skip / Next always work (nothing recorded).
  const isDone = i => isTester() || answered(i);
  // Which sentences a tap can move to.
  const canGo = i => i >= 0 && i < total && i !== view &&
    (i <= furthest || (i === furthest + 1 && isDone(furthest) && settings.showRest));

  function paint() {
    spans.forEach((sp, j) => {
      let cls = 'story-s';
      if (j === view) cls += ' current';
      else if (j <= furthest) cls += ' earlier';
      else cls += settings.showRest ? ' upcoming' : ' hidden';
      if (canGo(j)) cls += ' tappable';
      if (j === view && sp.classList.contains('arrive')) cls += ' arrive';
      sp.className = cls;
      if (j === view) sp.setAttribute('aria-current', 'true'); else sp.removeAttribute('aria-current');
      if (j > furthest && !settings.showRest) sp.setAttribute('aria-hidden', 'true');
      else sp.removeAttribute('aria-hidden');
    });
    counter.textContent = `${view + 1} / ${total}`;
    dots.forEach((d, p) => d.classList.toggle('done', p < item(furthest).para));
  }

  function renderTask() {
    const t = taskFor(view);
    if (!t) return taskPanel.replaceChildren(readPlaceholder(false));
    if (!t.revealed) return taskPanel.replaceChildren(readPlaceholder(true));
    taskPanel.replaceChildren(t.area, t.feedback);
  }

  function renderActions(focusNext = false) {
    const back = button('back', 'Back', () => moveTo(view - 1));
    if (view === 0) back.style.visibility = 'hidden';   // keeps its place: nothing shifts
    leftSlot.replaceChildren(back);
    const t = taskFor(view);
    if (t && !t.revealed) {
      rightSlot.replaceChildren(button('check', 'Ready', () => {
        if (Date.now() - lastMove < 400) return;
        t.revealed = true; renderTask(); renderActions();
        t.area.querySelector('.choice')?.focus();
      }, 'btn-primary'));
    } else if (t && !isDone(view)) {
      rightSlot.replaceChildren(el('div', { class: 'slot-hint', 'aria-hidden': 'true' },
        icon('pointer'), 'Choose a picture'));
    } else {
      const skipping = t && !answered(view);           // tester, picture not answered
      const next = button(skipping ? 'skip' : 'next', skipping ? 'Skip' : view === total - 1 ? 'Finish' : 'Next', goNext, 'btn-primary');
      rightSlot.replaceChildren(next);
      if (focusNext) next.focus();
    }
  }

  function goNext() {
    if (Date.now() - lastMove < 400 || !isDone(view)) return;
    // Questions with each sentence (setting): ask the ones about this sentence first.
    // Only on new ground (QA): a question passed without asking (older progress, a setting
    // change) waits for the end, so going Back and Next never sets progress back.
    if (view === furthest && pendingInline(story, view).length) { stopSpeaking(); return askInline(story, view); }
    if (view === total - 1) {
      setStoryIndex(story.id, total);
      return storyScreen(story, total);   // questions (if any), then the end screen
    }
    moveTo(view + 1, { force: true });
  }

  function moveTo(i, { force = false } = {}) {
    if (Date.now() - lastMove < 400) return;              // a double tap moves one step only
    if (!(canGo(i) || (force && i === view + 1 && isDone(view)))) return;
    const hadFocus = document.activeElement;
    const backHadFocus = leftSlot.contains(hadFocus);
    stopSpeaking();
    // Log a re-read only if the reader stays there a moment (not a mis-tap).
    clearTimeout(rereadTimer);
    if (i < view) rereadTimer = setTimeout(() => { if (view === i && textPanel.isConnected)
      recordEvent({ event: 'reread', story: story.id, sentence: i }); }, 1500);
    const prev = spans[view];
    prev.classList.remove('arrive');
    view = i;
    if (view > furthest) { furthest = view; setStoryIndex(story.id, furthest); }
    taskFor(view, { fresh: true });                       // an answered task can be tried again
    paint();
    const cur = spans[view];
    glow();
    renderTask();
    renderActions();
    ensureVisible(textPanel, cur, true);
    placeSpeaker(speaker, cur, true);
    lastMove = Date.now();
    status.textContent = `Sentence ${view + 1} of ${total}`;
    // Keep keyboard focus somewhere sensible if its button was replaced.
    // Keep keyboard focus somewhere sensible if its button was replaced:
    // Back stays on Back; otherwise Next (or the first picture of a new task).
    if (hadFocus && !hadFocus.isConnected) {
      const back = leftSlot.querySelector('button');
      const target = backHadFocus
        ? (view > 0 ? back : textPanel)
        : (rightSlot.querySelector('button') || taskPanel.querySelector('.choice:not([aria-disabled="true"])') || textPanel);
      target.focus();
    }
  }

  // Tapping a sentence: press and release on the same sentence, little movement,
  // and no scrolling in between (forgiving for a shaky or non-dominant hand).
  // A tap in the gap between sentences counts for the nearest one (within 24px),
  // so every sentence has a tall target without moving any text.
  const sentenceAt = e => {
    const hit = e.target.closest('.story-s');
    if (hit) return hit;
    let best = null, bestD = 24;
    for (const sp of spans) {
      if (sp.classList.contains('hidden')) continue;
      for (const r of sp.getClientRects()) {
        if (e.clientX < r.left - 24 || e.clientX > r.right + 24) continue;
        const d = e.clientY < r.top ? r.top - e.clientY : e.clientY > r.bottom ? e.clientY - r.bottom : 0;
        if (d < bestD) { bestD = d; best = sp; }
      }
    }
    return best;
  };
  let press = null;
  textPanel.addEventListener('pointerdown', e => {
    const sp = sentenceAt(e);
    press = sp && !e.target.closest('.speaker')
      ? { sp, x: e.clientX, y: e.clientY, scroll: textPanel.scrollTop } : null;
  });
  textPanel.addEventListener('pointercancel', () => { press = null; });
  textPanel.addEventListener('pointerup', e => {
    const p = press; press = null;
    if (!p || sentenceAt(e) !== p.sp) return;
    if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 16 || Math.abs(textPanel.scrollTop - p.scroll) > 4) return;
    const i = Number(p.sp.dataset.i);
    if (i === furthest + 1 && i === view + 1) goNext(); else moveTo(i);
  });
  textPanel.addEventListener('keydown', e => {
    if (e.target !== textPanel) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      if (view < furthest) moveTo(view + 1);
      else if (view < total - 1) goNext();   // the last sentence needs the Finish button
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); moveTo(view - 1); }
  });

  const actionBar = el('div', { class: 'action-bar' }, leftSlot, rightSlot);
  const reAnchor = () => { ensureVisible(textPanel); placeSpeaker(speaker, spans[view], false); };
  function glow() {                                        // one soft pulse on the sentence he has arrived at
    const cur = spans[view];
    cur.classList.remove('arrive');
    void cur.offsetWidth;                                  // restarts it
    cur.classList.add('arrive');
  }
  function display() {
    paint();
    renderTask();
    renderActions();
    const keep = carriedTop(story);
    show([top, textPanel, taskPanel, actionBar, status], { mode: 'story-mode' });
    if (keep !== null) textPanel.scrollTop = keep;
    textPanel.focus({ preventScroll: true });
    reanchor = reAnchor;
    reAnchor();
  }
  // Back from Settings: same sentence, same answers, the new settings applied.
  function resume() {
    settings = getSettings();
    textPanel.className = panelCls();
    const t = tasks.get(view);
    if (t && !t.revealed && settings.pictures !== 'ready') t.revealed = true;
    lastMove = 0;
    display();
  }
  display();
  glow();                                                  // also after a question, when the story comes back (D-335)
  // The story font may arrive after the screen is shown and re-wrap the text
  // (or the layout setting changes it): keep the Listen button on its sentence.
  // (A detached panel reports no resizes, so the observer is simply idle on other screens.)
  const ro = window.ResizeObserver && new ResizeObserver(() => {
    if (textPanel.isConnected) placeSpeaker(speaker, spans[view], false);
  });
  ro?.observe(textEl);
  document.fonts?.load('400 1.75rem "Atkinson Hyperlegible Next"').then(() => textPanel.isConnected && reAnchor());
}

// ---------- comprehension questions ----------
// One set: hard questions ("why", Q5 / Q6, and 3+ facts) are asked with the story like the rest,
// no longer an opt-in set at the end (owner, D-305: "he is going up through his skill level anyways").
// The harder-set code below stays dormant (never offered while isHarder is false).
const isHarder = () => false;
const normalQuestions = story => (story.questions || []).filter(q => !isHarder(q));
const harderQuestions = story => (story.questions || []).filter(isHarder);

// Story scores (owner idea D-289, sketch D-300): his first try at each question of his first reading. A question he
// got wrong stays "to try again" until a redo gets it right first try. Redo answers are practice: never scored.
function storyScore(story) {
  const qs = story.questions || [];
  if (!qs.length) return null;
  const recs = loadStats().filter(r => r.story === story.id && r.question && !r.event);
  const first = new Map(), fixed = new Set();
  for (const r of recs) {
    if (r.redo) { if (r.firstTry) fixed.add(r.itemId); continue; }
    if (!r.practice && !first.has(r.itemId)) first.set(r.itemId, !!r.firstTry);
  }
  const done = qs.filter(q => first.has(q.id));
  if (!done.length) return null;
  const right = done.filter(q => first.get(q.id)).length;
  return { pct: Math.round(100 * right / done.length), right, n: done.length,
    dots: qs.filter(q => first.has(q.id)).map(q => first.get(q.id)),
    wrong: done.filter(q => !first.get(q.id) && !fixed.has(q.id)).map(q => q.id) };
}
const scoreDots = dots => el('span', { class: 'q-dots', 'aria-hidden': 'true' }, ...dots.map(ok => el('span', { class: ok ? 'ok' : '' })));
function levelScore(stories) {
  const all = stories.map(storyScore).filter(Boolean);
  const n = all.reduce((t, x) => t + x.n, 0);
  return n ? Math.round(100 * all.reduce((t, x) => t + x.right, 0) / n) : null;
}

// Questions with each sentence (owner + aphasia expert, 2026-12-23): a normal question
// is asked right after the last sentence it is about; big-picture questions (Q7) and
// any without sources wait for the end. Answered ones are remembered for this reading,
// so moving back and forth never asks twice; the end only asks what is left.
const askedKey = story => dataKey(`asked:${story.id}`);
const askedSet = story => { try { return new Set(JSON.parse(localStorage.getItem(askedKey(story))) || []); } catch { return new Set(); } };
const markAsked = (story, id) => { const a = askedSet(story); a.add(id);
  try { localStorage.setItem(askedKey(story), JSON.stringify([...a])); } catch { /* storage blocked */ } };
const clearAsked = story => { try { localStorage.removeItem(askedKey(story)); } catch { /* storage blocked */ } };
function inlineAt(story, q) {
  if (q.level === 'Q7' || !q.source?.length) return -1;
  return Math.max(...q.source.map(id => story.sentences.findIndex(x => x.id === id)));
}
function pendingInline(story, sentence) {
  if (getSettings().questions !== 'inline') return [];
  const asked = askedSet(story);
  return normalQuestions(story).map((q, qi) => ({ q, qi }))
    .filter(({ q }) => !asked.has(q.id) && inlineAt(story, q) === sentence).map(({ qi }) => qi);
}
function askInline(story, sentence) {
  const [qi] = pendingInline(story, sentence);
  if (qi === undefined) return storyScreen(story, sentence + 1);
  questionScreen(story, qi, { inlineAfter: sentence });
}

// This sitting's first-try results, for the end screen summary.
// readBefore: how often the story was finished before this sitting (0 = first reading).
let tally = { story: null, normal: [], harder: [], readBefore: 0 };
const tallyFor = (story, { reset = false } = {}) => {
  if (reset || tally.story !== story.id)
    tally = { story: story.id, normal: [], harder: [], readBefore: getStoryDone(story.id)?.count || 0 };
  return tally;
};

// After the last sentence. The whole story stays visible on the left (aphasia
// expert: answering is about understanding, not memory). Answers are chosen:
// 3 words, Yes / No, or 3 pictures. Progress index = total + question number.
function questionScreen(story, qi, { harder = false, inlineAfter = null, redo = null } = {}) {
  const total = story.sentences.length;
  // Redo (D-300): only the questions given, like the old harder set: skippable, practice, then the end screen.
  if (redo) harder = true;
  const list = redo ? redo.map(id => story.questions.find(q => q.id === id)).filter(Boolean)
    : harder ? harderQuestions(story) : normalQuestions(story);
  const q = list[qi];
  const nq = list.length;
  const inline = inlineAfter !== null;
  // At the end: a question already asked with its sentence is not asked again.
  if (!harder && !inline && askedSet(story).has(q.id)) return storyScreen(story, total + qi + 1);
  if (!harder && !inline) setStoryIndex(story.id, total + qi);
  const settings = getSettings();
  const next = harder
    ? () => (qi + 1 < nq ? questionScreen(story, qi + 1, { harder, redo }) : storyEndScreen(story, { afterHarder: true, afterRedo: !!redo }))
    : inline ? () => askInline(story, inlineAfter)
    : () => storyScreen(story, total + qi + 1);
  // A story read before: answers are practice (only the first reading counts), no rating.
  const practice = !!redo || tallyFor(story, { reset: !harder && askedSet(story).size === 0 }).readBefore > 0;

  // Inline: the story up to here, with the sentences the question is about highlighted.
  // (storyText highlights index `current`: inlineAfter + 0.5 greys the story so far and highlights none.)
  const storyEl = storyText(story, inline ? inlineAfter + 0.5 : total, settings);
  // Every question (with each sentence, at the end, harder): its sentences highlighted, unless
  // Settings -> Question sentences is Hide (owner 2026-12-24).
  if (settings.sources !== 'hide') storyEl.querySelectorAll('.story-s').forEach(sp => {
    const sn = story.sentences[+sp.dataset.i];
    if ((q.source || []).includes(sn?.id)) {
      sp.classList.add('source'); sp.setAttribute('aria-current', 'true');
      if (settings.marks !== 'hide') sp.classList.add(`sq-mark-${sn.step <= 8 ? 8 : Math.min(sn.step, 12)}`);
    }
  });
  const textPanel = el('div', { class: `text-panel${settings.layout === 'paragraph' ? ' layout-para' : ''}`, 'data-story': story.id,
    tabindex: '0', role: 'region', 'aria-label': 'Story' }, storyEl);

  let options;
  if (q.type === 'yesno') {
    options = [['yes', 'check', 'Yes'], ['no', 'cross', 'No']].map(([value, ic, label]) => ({
      value, correct: q.answer === value, say: label,
      node: el('span', { class: 'answer-label' }, icon(ic), label),
    }));                                  // Yes / No keep a fixed order
  } else if (q.type === 'picture') {
    options = shuffle(q.options.map(o => ({ value: o, correct: sameScene(o, q.answer), node: picture(o) })));
  } else {
    options = shuffle(q.options.map(o => ({ value: o, correct: o === q.answer, say: o,
      node: el('span', { class: 'answer-label' }, o) })));
  }

  let listened = false;
  const actions = el('div', { class: 'action-slot' },
    el('div', { class: 'slot-hint', 'aria-hidden': 'true' }, icon('pointer'), 'Choose an answer'));
  // Harder questions can be skipped (logged as skipped, never as wrong).
  // Tester profile: Skip on every question (not recorded), to look through a story quickly.
  const skipSlot = el('div', { class: 'action-slot' }, harder || isTester() ? guardedButton('skip', 'Skip', () => {
    if (!isTester()) recordEvent({ event: 'skipped', story: story.id, itemId: q.id, level: q.level });
    else if (!harder) markAsked(story, q.id);
    if (isTester() && !harder && !inline) setStoryIndex(story.id, total + qi + 1);
    next();
  }) : '');
  const { area, feedback } = choiceGroup(options, {
    label: 'Answers. Choose one.',
    cls: q.type === 'picture' ? 'choices choices-3' : `answers answers-${q.type}`,
    rightText: 'That is right.',
    onListen: () => { listened = true; },
    onFinish: r => {
      recordResult({ story: story.id, question: true, qtype: q.type, kind: q.kind, level: q.level, hops: q.hops,
        harder, inline, itemId: q.id, ...r, listened, ...(practice ? { practice: true } : {}), ...(redo ? { redo: true } : {}) });
      tallyFor(story)[harder ? 'harder' : 'normal'].push(r.firstTry);
      if (!harder) markAsked(story, q.id);
      if (!harder && !inline) setStoryIndex(story.id, total + qi + 1);
      skipSlot.replaceChildren();
      if (practice) return showNextLater(actions, qi === nq - 1 && !inline ? 'Finish' : 'Next', next);
      showRatingLater(actions, rating => {
        recordEvent({ event: 'rating', story: story.id, itemId: q.id, level: q.level, rating });
        next();
      });
    },
  });

  // Listen reads the question only; each answer has its own Listen (D-334).
  const speaker = speechAvailable ? speakerButton(() => { listened = true; speak(q.text); }) : '';

  show([
    el('div', { class: 'topbar story-top' },
      button('pause', 'Pause', homeScreen, 'btn-small'),
      el('h1', { class: 'story-title' }, story.title),
      el('div', { class: 'story-meta' }, el('span', {}, inline || (!harder && settings.questions === 'inline') ? 'Question'
        : `${redo ? 'Try again' : harder ? 'Harder question' : 'Question'} ${qi + 1} / ${nq}`), textSizeControl())),
    textPanel,
    el('div', { class: 'task-panel' },
      el('div', { class: 'read-row question-card arrive' }, speaker,
        el('p', { class: 'question-text', tabindex: '-1', 'data-focus': '' }, q.text),
        settings.marks !== 'hide' ? el('span', { class: 'q-mark', 'aria-hidden': 'true' }, absMeter(q.level)) : ''),
      area, feedback),
    el('div', { class: 'action-bar' }, skipSlot, actions),
  ], { mode: 'story-mode question-mode' });
  // Keep the text where it was; scroll only if the sentences it asks about are out of view.
  const keep = carriedTop(story);
  if (keep !== null) textPanel.scrollTop = keep;
  ensureVisible(textPanel, textPanel.querySelector('.source') || textPanel.querySelector('.story-s.earlier:last-of-type'));
}

function storyEndScreen(story, { afterHarder = false, afterRedo = false } = {}) {
  setStoryIndex(story.id, 0);
  clearAsked(story);
  if (!afterHarder) markStoryDone(story.id);
  const lines = [];
  const text = el('div', { class: `end-text${getSettings().layout === 'paragraph' ? ' layout-para' : ''}` },
    ...story.paragraphs.map(para => el('p', { class: 'story-para' },
      ...para.flatMap(s => { const sp = el('span', { class: 'story-s' }, s.text); lines.push(sp); return [sp, ' ']; }))));

  let listenBtn = '';
  if (speechAvailable) {
    const setPlaying = playing => {
      listenBtn.replaceChildren(...button(playing ? 'stop' : 'listen', playing ? 'Stop' : 'Listen to the story').childNodes);
    };
    const stopped = () => {
      delete listenBtn.dataset.playing;
      lines.forEach(l => l.classList.remove('speaking'));
      setPlaying(false);
    };
    listenBtn = button('listen', 'Listen to the story', () => {
      if (listenBtn.dataset.playing) { stopSpeaking(); stopped(); return; }
      listenBtn.dataset.playing = '1';
      setPlaying(true);
      speakSequence(story.sentences.map(sn => sn.text), i => {
        if (i === -1) return stopped();
        lines.forEach((l, n) => l.classList.toggle('speaking', n === i));
      });
    }, 'listen-quiet');
  }

  // Bottom right (where Next has been all story) goes ON to the next story;
  // Read again is the quieter choice on the left.
  const following = nextStory(story);
  const nq = normalQuestions(story).length;
  const t = tallyFor(story);
  const firstTry = list => list.filter(Boolean).length;
  // Summary: his score (D-300): the % of his first tries, one dot per question (Listen is never counted).
  const sc = storyScore(story);
  const summary = sc ? el('span', { class: 'end-score' }, el('span', { class: 'score-pct' }, `${sc.pct}%`),
    el('span', {}, `${sc.right} of ${sc.n} questions right first try`), scoreDots(sc.dots))
    : nq && t.normal.length === nq ? `${firstTry(t.normal)} of ${nq} questions right first try` : nq ? `${nq} questions done` : '';
  // The harder questions: an extra he can choose. Not taking them is simply finishing.
  const hq = harderQuestions(story);
  let offer = '';
  if (sc?.wrong.length) {          // redo only the wrong ones (D-289); skipping it is simply finishing
    const k = sc.wrong.length;
    offer = el('div', { class: 'offer-card' }, icon('again'),
      el('span', { class: 'offer-text' }, `${k} question${k > 1 ? 's' : ''} to try again`),
      guardedButton('again', 'Redo them', () => questionScreen(story, 0, { redo: sc.wrong })));
  } else if (afterRedo) {
    offer = el('div', { class: 'offer-card done' }, icon('check'), el('span', {}, 'All questions answered right'));
  } else if (hq.length && afterHarder) {
    offer = el('div', { class: 'offer-card done' }, icon('hard'),
      el('span', {}, t.harder.length
        ? `Harder questions: ${firstTry(t.harder)} of ${t.harder.length} right first try`
        : 'Harder questions: skipped'));
  } else if (hq.length) {
    offer = el('div', { class: 'offer-card' }, icon('hard'),
      el('span', { class: 'offer-text' }, `${hq.length} harder questions: why things happen`),
      guardedButton('hard', 'Try them', () => questionScreen(story, 0, { harder: true })));
  }
  frameScreen({
    topButton: button('home', 'Home', homeScreen, 'btn-small'),
    title: 'Story finished',
    body: [
      el('p', { class: 'end-title' }, story.title),
      summary ? el('p', { class: 'end-summary' }, summary) : '',
      offer,
      listenBtn ? el('div', { class: 'end-listen' }, listenBtn) : '',
      text],
    left: guardedButton('again', 'Read again', () => storyScreen(story, 0)),
    right: following
      ? guardedButton('next', 'Next story', () => storyScreen(following, storyState(following).at), 'btn-primary')
      : guardedButton('home', 'Home', homeScreen, 'btn-primary'),
  });
}

applyTextSize();
// Cloud save (js/sync.js), only when opened with his private link. If progress came back from the cloud
// while Home is showing, draw it again; any other screen reads the new data when he gets there.
startSync(() => { applyTextSize(); if (app.dataset.screen === 'home') homeScreen(); });
setCheckContext({ show, home: homeScreen });
setEverydayContext({ show, home: homeScreen, textSizeControl, showNextLater, showRatingLater });
setSmalltalkContext({ show, home: homeScreen, textSizeControl, showRatingLater });
await initCheck();

// Review links (owner, D-319): ?open=<screen> lands right on one screen, as the tester, so his record stays clean.
// home · settings · progress · story:<id> · place:<id> · talk:<id> · turn:<id> · lines:<id> · everyday:<category id>. Anything else: the normal start.
function openLinked(target) {
  const [kind, id] = target.split(':');
  const story = kind === 'story' && STORIES.find(s => s.id === id);
  const go = { home: homeScreen, settings: settingsScreen, progress: progressScreen }[kind]
    || (story ? () => storyScreen(story, 0) : openEveryday(kind, id) || openTalk(kind, id));
  if (!go) return false;
  setSetting('reader', 'tester');
  go();
  return true;
}
if (!openLinked(new URLSearchParams(location.search).get('open') || '')) profileScreen();
