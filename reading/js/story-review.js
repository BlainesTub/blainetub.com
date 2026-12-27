// Story review sheet (owner 2026-12-24): every story on one page, to check the writing
// quickly without playing it. Sentences with their step, picture tasks (answer outlined),
// and each question where the app asks it (inline: after its last source sentence),
// with level, hops, options and the answer.
import { STORIES } from './content.js';
import { picture } from './picture.js';

const root = document.getElementById('review');
const h = (tag, cls, ...kids) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  for (const k of kids) n.append(k?.nodeType ? k : String(k ?? ''));
  return n;
};
const shade = n => (n <= 8 ? 8 : Math.min(n, 12));
const band = l => ({ Q1: 1, Q2: 1, Q3: 2, Q4: 2, Q5: 3, Q6: 3, Q7: 4 })[l] || 1;
const LEVEL_NAME = { Q1: 'find it', Q2: 'check it', Q3: 'new words', Q4: 'connect', Q5: 'why (story)', Q6: 'why (knowledge)', Q7: 'big picture' };

// Levels as in the app (along a row, then down); in each level the season first, the bonus story after (D-304).
const levelN = s => (s.grid[0] - 1) * 3 + s.grid[1];
const seasonal = s => STORIES.some(o => o.season && o.grid && s.grid && o.grid.join() === s.grid.join());
const isBonus = s => s.grid && !s.season && seasonal(s);
const order = [...STORIES.filter(s => s.grid).sort((a, b) => (levelN(a) - levelN(b)) || (isBonus(a) - isBonus(b))),
  ...STORIES.filter(s => !s.grid)];

root.append(h('h1', null, 'Story review sheet'),
  h('p', 'muted', 'Every story as written: the number beside a sentence is its step (teal, darker = harder). Questions sit where the app asks them, with their level (amber, darker = more abstract), hops (facts to link) and answer (bold). Pictures: the outlined one is the answer.'));

// Jump list: one line per level (owner: "a quick way to skim the stories"), then the other stories.
const nav = h('nav', 'toc');
const link = st => { const a = h('a', null, `${isBonus(st) ? '★ ' : ''}${st.title}`); a.href = `#${st.id}`; return a; };
const groups = new Map();
for (const st of order) { const k = st.grid ? `Level ${levelN(st)}` : 'Other stories'; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(st); }
for (const [k, list] of groups) nav.append(h('div', 'toc-row', h('b', null, k), ...list.map(link)));
root.append(nav, h('p', 'muted', '★ = the level\'s bonus story. Back to the app: ', Object.assign(h('a', null, 'Home'), { href: './' })));

function questionCard(q, story) {
  const idx = id => story.sentences.findIndex(s => s.id === id) + 1;
  const opts = q.type === 'yesno' ? ['yes', 'no'] : q.type === 'picture' ? null : q.options;
  const card = h('div', `q band${band(q.level)}`,
    h('div', 'q-head', h('span', 'q-level', `${q.level} ${LEVEL_NAME[q.level] || ''}`),
      h('span', 'q-meta', `${q.hops || 1} hop${(q.hops || 1) > 1 ? 's' : ''}${q.link === false ? ', no link word' : ''} · from ${(q.source || []).map(idx).join(', ') || '–'}${q.lure ? ` · lure: ${q.lure}` : ''}`)),
    h('div', 'q-text', q.text));
  if (opts) card.append(h('div', 'q-opts', ...opts.map(o => h('span', o === q.answer ? 'right' : '', o))));
  else card.append(h('div', 'q-pics', ...q.options.map(o => { const p = picture(o); if (JSON.stringify(o) === JSON.stringify(q.answer)) p.classList.add('right'); return p; })));
  return card;
}

for (const st of order) {
  const sec = h('section', 'story');
  sec.id = st.id;
  const qs = st.questions || [];
  const at = q => (q.level === 'Q7' || !q.source?.length ? -1 : Math.max(...q.source.map(id => st.sentences.findIndex(s => s.id === id))));
  sec.append(h('h2', null, st.title, h('span', 'sub', `${st.id}${st.grid ? ` · Level ${levelN(st)}${st.seasonTitle ? ` · ${st.seasonTitle}` : isBonus(st) ? ' · bonus' : ''}` : ''}${st.group ? ` · ${st.group}` : ''} · steps up to ${st.steps?.max}`)));
  if (st.note) sec.append(h('p', 'note', st.note));
  if (st.characters) sec.append(h('p', 'cast', st.characters.map(c => c.name).join(', ')));
  let n = 0;
  st.paragraphs.forEach(para => {
    const p = h('div', 'para');
    for (const s0 of para) {
      const i = st.sentences.findIndex(x => x.id === s0.id), s = st.sentences[i];
      n++;
      const row = h('div', 'sent', h('span', `step sq-${shade(s.step)}`, s.step), h('span', 'num', n), h('span', 'text', s.text));
      p.append(row);
      if (s.isBuild) p.append(h('div', 'pics', h('figure', 'right', h('figcaption', null,
        `Build the picture: ${s.slots.map(x => `${x.label}: ${s.answer[x.key]} (or ${x.options.filter(o => o.id !== s.answer[x.key]).map(o => o.id).join(', ')})`).join(' · ')}`))));
      else if (s.hasTask) {
        const pics = h('div', 'pics');
        [[s.scene, 'answer'], ...s.distractors.map((d, k) => [d, s.tests?.[k] || ''])].forEach(([sc, tag]) => {
          const f = h('figure', tag === 'answer' ? 'right' : '', picture(sc), h('figcaption', null, tag));
          pics.append(f);
        });
        p.append(pics);
      }
      for (const q of qs.filter(q => at(q) === i)) p.append(questionCard(q, st));
    }
    sec.append(p);
  });
  const end = qs.filter(q => at(q) === -1);
  if (end.length) sec.append(h('h3', null, 'At the end'), ...end.map(q => questionCard(q, st)));
  root.append(sec);
}
if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
