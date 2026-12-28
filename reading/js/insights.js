import { dataKey } from './settings.js';
// Turns the local stats into the capability map (docs/difficulty.md, "Reached").
// Only first answers count: practice answers and events (ratings, re-reads, skips)
// are kept apart. Listen is never counted against him.
import { STORIES, EVERYDAY } from './content.js';
import { loadStats } from './stats.js';

const REACHED_KEY = () => dataKey('reached:v1');
const NOT_PICTURABLE = new Set([9, 16, 18]);
// Owner 2026-12-27 (D-283): nothing is marked reached until 100% right, counted over the latest
// `window` first tries, so one old slip never blocks a step for good.
export const REACH = { minItems: 10, minStories: 2, accuracy: 1, window: 10 };
// True when the latest REACH.window marks (true = right first try, oldest first) meet the bar.
export const meetsBar = marks => {
  const last = marks.slice(-REACH.window);
  return last.length > 0 && last.filter(Boolean).length / last.length >= REACH.accuracy;
};

// Sentence id -> { step, story }; question id -> question (with its story).
function contentIndex() {
  const sentences = {}, questions = {};
  for (const st of STORIES) {
    for (const s of st.sentences) sentences[s.id] = { step: s.step, story: st.id, reversible: s.reversible };
    for (const q of st.questions || []) questions[q.id] = { ...q, story: st.id };
  }
  return { sentences, questions };
}

const pct = (k, n) => (n ? Math.round((k / n) * 100) : null);

// Steps once reached stay reached (a level is never shown going down).
function loadReached() {
  try { return new Set(JSON.parse(localStorage.getItem(REACHED_KEY())) || []); } catch { return new Set(); }
}
function saveReached(set) {
  try { localStorage.setItem(REACHED_KEY(), JSON.stringify([...set])); } catch { /* storage blocked */ }
}

export function insights(all = loadStats()) {
  const { sentences, questions } = contentIndex();
  // Steps 1-10, plus any higher step the stories use (the story grid reaches 11-13).
  const TOP = Math.max(10, ...STORIES.flatMap(st => st.sentences.map(s => s.step || 0)));
  const answers = all.filter(r => !r.event && !r.practice && !r.smalltalk);   // small talk has its own row
  const events = all.filter(r => r.event);

  // Reading steps: picture tasks (the sentence's step) and Q1/Q2 questions (hardest source step).
  const steps = {};
  for (let n = 1; n <= TOP; n++) steps[n] = { n, items: 0, right: 0, marks: [], stories: new Set() };
  const seq = [];   // { step, right } in answer order, for the pooled bar
  for (const r of answers) {
    let step = null;
    // A picture cannot show tense or modality: picture tasks on step 9 / 16 / 18 sentences (past, might,
    // says that) test the content, not the structure, so they are not evidence for the step (aphasia
    // expert 2026-12-25, brain/clinical/sentence-difficulty.md). Questions on those sentences still count.
    // Same for a passive that cannot be reversed ("reversible": false, e.g. "made by Carl"): it can be
    // passed by plausibility, so it is not evidence for the step (aphasia expert 2026-12-26).
    const sn = !r.question && sentences[r.itemId];
    if (sn && !NOT_PICTURABLE.has(sn.step) && sn.reversible !== false) step = sn.step;
    const q = r.question && questions[r.itemId];
    if (q && (q.level === 'Q1' || q.level === 'Q2'))
      step = Math.max(...(q.source || []).map(id => sentences[id]?.step || 0));
    if (!step || !steps[step]) continue;
    steps[step].items++;
    if (r.firstTry) steps[step].right++;
    steps[step].marks.push(!!r.firstTry);
    seq.push({ step, right: !!r.firstTry });
    steps[step].stories.add(r.story);
  }
  // Reached (adapted for sparse data: a story has few sentences at each step):
  // step k is reached when its own latest items meet the bar (>= 3 items) and, pooling
  // steps 1..k, there are >= 10 items from >= 2 stories whose latest 10 meet the bar.
  // The bar is REACH.accuracy (100%, owner 2026-12-27) over the latest REACH.window answers.
  // Reaching a step also marks the steps below it. Once reached, always reached.
  const reached = loadReached();
  const pool = { items: 0, right: 0, stories: new Set() };
  for (let n = 1; n <= TOP; n++) {
    const s = steps[n];
    pool.items += s.items; pool.right += s.right; s.stories.forEach(x => pool.stories.add(x));
    const own = s.items >= 3 && meetsBar(s.marks);
    const pooled = pool.items >= REACH.minItems && pool.stories.size >= REACH.minStories &&
      meetsBar(seq.filter(x => x.step <= n).map(x => x.right));
    // Lower steps come along unless he clearly struggles there (>= 3 items, latest under the bar).
    if (own && pooled) for (let m = 1; m <= n; m++) {
      const low = steps[m];
      if (m === n || low.items < 3 || meetsBar(low.marks)) reached.add(m);
    }
  }
  saveReached(reached);
  for (const s of Object.values(steps)) {
    s.status = reached.has(s.n) ? 'reached' : s.items ? 'tried' : 'not-yet';
    s.pct = pct(s.right, s.items);
  }
  const top = Math.max(0, ...reached);
  // Working on: the lowest step tried but not reached; else the next one up.
  const open = Object.values(steps).find(s => s.status === 'tried');
  const now = open ? open.n : Math.min(TOP, top + 1);
  if (steps[now].status !== 'reached') steps[now].status = 'working';

  // Question levels.
  const levels = {};
  for (let i = 1; i <= 7; i++) levels[`Q${i}`] = { level: `Q${i}`, items: 0, right: 0, skipped: 0,
    ratings: { easy: 0, medium: 0, hard: 0 } };
  for (const r of answers) {
    const lvl = r.question && (r.level || questions[r.itemId]?.level);
    if (!levels[lvl]) continue;
    levels[lvl].items++;
    if (r.firstTry) levels[lvl].right++;
  }
  for (const e of events) {
    const lvl = e.level || questions[e.itemId]?.level;
    if (!levels[lvl]) continue;
    if (e.event === 'rating' && e.rating in levels[lvl].ratings) levels[lvl].ratings[e.rating]++;
    if (e.event === 'skipped') levels[lvl].skipped++;
  }
  for (const l of Object.values(levels)) {
    l.pct = pct(l.right, l.items);
    const sorted = Object.entries(l.ratings).sort((a, b) => b[1] - a[1]);
    l.felt = !sorted[0][1] ? null : sorted[0][1] === sorted[1][1] ? 'mixed' : sorted[0][0];
  }

  // By story, in the order he first read them; mark where stories got harder.
  const byStory = [];
  const seen = new Map();
  for (const r of answers) {
    if (!r.story) continue;
    if (!seen.has(r.story)) {
      const st = STORIES.find(s => s.id === r.story);
      seen.set(r.story, { id: r.story, title: st?.title || EVERYDAY.find(d => d.id === r.story)?.title || r.story, maxStep: st?.steps?.max || 0, items: 0, right: 0 });
      byStory.push(seen.get(r.story));
    }
    const s = seen.get(r.story);
    s.items++;
    if (r.firstTry) s.right++;
  }
  let prevMax = 0;
  for (const s of byStory) {
    s.pct = pct(s.right, s.items);
    s.harder = prevMax > 0 && s.maxStep > prevMax;
    prevMax = Math.max(prevMax, s.maxStep);
  }

  // How he rated vs how it went (per question).
  const ratingOf = {};
  for (const e of events) if (e.event === 'rating') ratingOf[e.itemId] = e.rating;
  const felt = { easy: { right: 0, wrong: 0 }, medium: { right: 0, wrong: 0 }, hard: { right: 0, wrong: 0 } };
  for (const r of answers) {
    const rt = r.question && ratingOf[r.itemId];
    if (rt && felt[rt]) felt[rt][r.firstTry ? 'right' : 'wrong']++;
  }

  return {
    steps: Object.values(steps), now, top, levels: Object.values(levels), byStory, felt,
    counts: {
      questions: answers.filter(r => r.question).length,
      pictures: answers.filter(r => !r.question).length,
      practice: all.filter(r => r.practice).length,
    },
  };
}

// Everything the app keeps on this device, as one file (Safari can clear site data
// after 7 days without a visit, so a copy is worth keeping).
export function exportData() {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k.startsWith('reading-therapy:')) {
      try { data[k] = JSON.parse(localStorage.getItem(k)); } catch { data[k] = localStorage.getItem(k); }
    }
  }
  return { app: 'reading-therapy', exported: new Date().toISOString(), data };
}

// Read a saved copy back (the file exportData made). Returns { data, exported } or null if
// the text is not one of our copies. Only our own keys are ever accepted.
export function parseCopy(text) {
  let copy;
  try { copy = JSON.parse(text); } catch { return null; }
  if (!copy || copy.app !== 'reading-therapy' || typeof copy.data !== 'object' || !copy.data) return null;
  const keys = Object.keys(copy.data);
  if (!keys.length || keys.some(k => !k.startsWith('reading-therapy:'))) return null;
  return { data: copy.data, exported: copy.exported || '' };
}

// Replace everything the app keeps on this device with the copy. False if storage refused.
export function restoreData(data) {
  try {
    const ours = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k.startsWith('reading-therapy:')) ours.push(k);
    }
    ours.forEach(k => localStorage.removeItem(k));
    for (const [k, v] of Object.entries(data)) {
      localStorage.setItem(k, JSON.stringify(v));   // the app stores everything as JSON
    }
    return true;
  } catch { return false; }
}
