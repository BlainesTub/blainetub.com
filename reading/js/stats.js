import { dataKey } from './settings.js';
// Local, single-user stats. One record per completed item.
const KEY = () => dataKey('stats:v1');

export function loadStats() {
  try {
    return JSON.parse(localStorage.getItem(KEY())) || [];
  } catch {
    return [];
  }
}

// record: { itemId, level?, story?, firstTry, attempts, listened, wrongPicks, nearMiss,
//           task: 'picture' | question: true + qtype (word / yesno / picture),
//           firstMs / ms: time to first tap / to the right answer, from when the options came into view
//           (kept quietly for the therapist, never shown or scored; away: true = app was in the background) }
//   wrongPicks: the wrong scenes chosen, in order
//   nearMiss:   a wrong pick was a "partly right" option (e.g. walk for "walk the dog")
// Session position (owner + aphasia expert 2026-12-25): which answer of this sitting it was, kept
// silently for the therapist (fatigue, warm-up), never shown or scored. A sitting = one page load.
const SESSION = new Date().toISOString();
let sessionPos = 0;
export function recordResult(record) {
  const all = loadStats();
  const pos = record.event ? {} : { session: SESSION, pos: ++sessionPos };
  all.push({ ...record, ...pos, at: new Date().toISOString() });
  try { localStorage.setItem(KEY(), JSON.stringify(all)); } catch { /* storage blocked/full: carry on */ }
}

// Events that are not answers (e.g. { event: 'reread', story, sentence }: the reader
// went back to an earlier sentence). Kept for the therapist; not counted in scores.
export function recordEvent(record) { recordResult(record); }

// Practice answers (a task tried again on a re-visit) are kept but not scored:
// only the first answer counts.
export function summarize(records = loadStats().filter(r => !r.event && !r.practice)) {
  const total = records.length;
  const firstTry = records.filter(r => r.firstTry).length;
  const listened = records.filter(r => r.listened).length;
  return {
    total,
    accuracy: total ? Math.round((firstTry / total) * 100) : 0,
    listenedPct: total ? Math.round((listened / total) * 100) : 0,
  };
}

export function clearStats() {
  localStorage.removeItem(KEY());
}
