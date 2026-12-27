import { dataKey } from './settings.js';
// Remembers where the user stopped in each story, so they can resume later.
const KEY = () => dataKey('story-progress:v1');

const read = () => {
  try { return JSON.parse(localStorage.getItem(KEY())) || {}; } catch { return {}; }
};

export function getStoryIndex(storyId) {
  return read()[storyId] || 0;
}

export function setStoryIndex(storyId, index) {
  const all = read();
  if (index > 0) all[storyId] = index; else delete all[storyId];
  try { localStorage.setItem(KEY(), JSON.stringify(all)); } catch { /* storage blocked/full: carry on */ }
}

// Finished stories: { [storyId]: { count, last } }, so Home can show what has been read.
const DONE_KEY = () => dataKey('story-done:v1');
const readDone = () => {
  try { return JSON.parse(localStorage.getItem(DONE_KEY())) || {}; } catch { return {}; }
};

export function getStoryDone(storyId) {
  return readDone()[storyId] || null;
}

export function markStoryDone(storyId) {
  const all = readDone();
  const prev = all[storyId] || { count: 0 };
  all[storyId] = { count: prev.count + 1, last: new Date().toISOString() };
  try { localStorage.setItem(DONE_KEY(), JSON.stringify(all)); } catch { /* storage blocked/full */ }
}

// How many different stories have been finished (re-reads not counted twice).
// isStory: everyday texts and word sets are tracked here too (M3a) but are not stories.
export function storiesFinished(isStory = () => true) {
  return Object.entries(readDone()).filter(([id, d]) => d.count > 0 && isStory(id)).length;
}
