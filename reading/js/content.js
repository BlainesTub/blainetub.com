import { initScenes } from './scenes/index.js';
// Loads exercise content from /content/*.json (see content/README.md).
// no-cache: always ask the server whether a content file changed (new stories show up at once)
const load = name => fetch(`content/${name}.json`, { cache: 'no-cache' }).then(r => {
  if (!r.ok) throw new Error(`Could not load content/${name}.json`);
  return r.json();
});

let data;
try {
  data = await Promise.all([load('items'), load('levels'), load('lookalikes'), load('stories'), load('scenes'), load('everyday'), load('smalltalk').catch(() => ({}))]);
  if (Object.keys(data[4]).length) await initScenes();   // load the picture library only if needed
} catch (err) {
  const msg = document.createElement('p');
  msg.className = 'feedback';
  msg.textContent = 'Sorry, the exercises could not be loaded. Please reload the page.';
  (document.querySelector('main') || document.body).replaceChildren(msg);
  throw err;
}

export const [ITEMS, LEVELS, LOOKALIKES, STORIES, SCENES] = data;
export const EVERYDAY = data[5].documents || [];   // everyday reading (js/everyday.js)
export const EVERYDAY_CATEGORIES = data[5].categories || [];
export const SMALLTALK = { places: data[6].places || [], scripts: data[6].scripts || [] };   // small talk (js/smalltalk.js)
// Drawn scenes are pictures too: one id space for everything a task can show.
for (const [id, s] of Object.entries(SCENES)) ITEMS[id] = s;

// Convenience: each story gets a flat `sentences` list; each sentence knows its
// paragraph (`para`) and whether it has a picture task (`hasTask`).
for (const story of STORIES) {
  story.sentences = story.paragraphs.flatMap((para, p) =>
    para.map(s => ({ ...s, para: p, isBuild: s.task === 'build' && Array.isArray(s.slots),
      hasTask: ((s.task || 'choose') === 'choose' && Array.isArray(s.scene)) || (s.task === 'build' && Array.isArray(s.slots)) })));
}
