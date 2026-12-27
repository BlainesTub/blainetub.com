// User settings, stored on this device.
const KEY = 'reading-therapy:settings:v1';
const DEFAULTS = {
  showRest: true,      // show upcoming story text (muted); off = hidden until reached
  highlight: 'strong', // 'strong' (band) or 'subtle' (reading in context)
  layout: 'lines',     // 'lines' (one sentence per line) or 'paragraph' (normal paragraphs)
  pictures: 'now',     // 'now' (shown with the sentence) or 'ready' (read first, then press Ready)
  questions: 'inline', // 'inline' (right after the sentences a question is about) or 'end' (after the story)
  sources: 'show',     // 'show' / 'hide': highlight the sentences a question is about (every question)
  marks: 'show',       // 'show' / 'hide': small difficulty marks on question screens
  textSize: 1,         // reading text scale (the − / + buttons): one of TEXT_SIZES
  reader: 'patient',   // 'patient' or 'tester': a tester's answers and progress are kept apart
};

export const TEXT_SIZES = [0.85, 1, 1.15, 1.3, 1.5];
export const applyTextSize = (v = getSettings().textSize) =>
  document.documentElement.style.setProperty('--tz', String(v));

export function getSettings() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return { ...DEFAULTS }; }
}

export function setSetting(name, value) {
  const s = { ...getSettings(), [name]: value };
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage blocked: setting lasts this visit only */ }
  return s;
}

// Where progress and answers are stored: the patient's own, or a separate tester copy
// (owner: tests must not mix with his attempts). Settings themselves are shared.
export const isTester = () => getSettings().reader === 'tester';
// The two profiles on the "Who is reading?" screen (owner 2026-12-23). Change the names here.
export const PROFILES = [
  { id: 'patient', name: 'Dad', tint: '#2F5D62' },
  { id: 'tester', name: 'Blaine', tint: '#8A6E4B', note: 'testing' },
];
export const dataKey = name => `reading-therapy:${isTester() ? 'tester:' : ''}${name}`;
