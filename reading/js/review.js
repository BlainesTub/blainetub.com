// Picture review sheet: every question with its 4 options, for human sign-off.
import { ITEMS, LEVELS, STORIES } from './content.js';
import { picture } from './picture.js';

const root = document.getElementById('review');
const h = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text) n.textContent = text;
  return n;
};

root.append(h('h1', null, 'Picture review sheet'));
root.append(h('p', 'muted',
  'Check this on the device the patient uses. Correct answers have a thick dark border. ' +
  'Look for any wrong picture that could also match the sentence, or pictures that look alike.'));

const checklist = h('ul', 'checklist');
[
  'Each picture can be named in one word without seeing the sentence.',
  'Exactly one picture matches each sentence.',
  'Each wrong picture differs from the answer in a visible way at this size.',
  'No two pictures on one row look alike.',
  'Nothing in a picture that the sentence does not mention.',
  'Respectful, adult-appropriate.',
].forEach(t => checklist.append(h('li', null, t)));
root.append(checklist);

const toggle = h('label', 'toggle');
const box = document.createElement('input');
box.type = 'checkbox';
box.addEventListener('change', () => document.body.classList.toggle('hide-labels', box.checked));
toggle.append(box, ' Hide picture labels (to test naming yourself)');
root.append(toggle);

const groups = [
  ...LEVELS.map(l => ({ title: `Level ${l.id}: ${l.name}`, items: l.items })),
  ...STORIES.map(st => ({ title: `Story: ${st.title}`, items: st.sentences.filter(q => q.hasTask && !q.isBuild) })),
];
for (const group of groups) {
  root.append(h('h2', null, group.title));
  for (const q of group.items) {
    const row = h('div', 'q');
    const text = h('div', 'q-text', q.text);
    text.append(h('span', 'q-id', q.id));
    row.append(text);
    for (const [scene, isAnswer] of [[q.scene, true], ...q.distractors.map(d => [d, false])]) {
      const opt = h('div', isAnswer ? 'opt answer' : 'opt');
      const near = !isAnswer && (q.nearMiss || []).some(n => n.length === scene.length && n.every(i => scene.includes(i)));
      opt.append(picture(scene), h('div', 'opt-label',
        scene.map(id => ITEMS[id].label).join(' + ') + (near ? '  (near miss)' : '')));
      row.append(opt);
    }
    root.append(row);
  }
}

root.append(h('h2', null, 'All pictures'));
const grid = h('div', 'grid');
for (const id of Object.keys(ITEMS)) {
  const opt = h('div', 'opt');
  opt.append(picture([id]), h('div', 'opt-label', ITEMS[id].label));
  grid.append(opt);
}
root.append(grid);
