// Build-the-picture task: the reader taps picture tiles to fill a few slots
// (who, what, where...) and the scene draws itself as they go. Tap only: no
// dragging (one-sided weakness). See docs/design.md "Build the picture".
//
// Item (content/assessment.json):
// { "type": "build", "text": "...",
//   "scene": { "bg": "kitchen", "people": ["@left", "@right"], "props": ["@thing"] },
//   "slots": [ { "key": "left", "label": "Left", "icon": "person",
//                "options": [ { "id": "walt", "value": { "who": "walt", "pose": "reach", "slot": "left" },
//                               "tile": { optional scene for the tile picture } } ] } ],
//   "answer": { "left": "walt", ... } }
// "@key" anywhere in the scene (or inside a chosen value) is replaced by that slot's
// chosen value; an empty slot is simply left out of the picture.
import { sceneSVG, objectSVG } from './scenes/index.js';
import { ANSWER } from './scenes/palette.js';
import { el, button, shuffle, WRONG_TRIES_BEFORE_REVEAL } from './ui.js';
import { icon } from './icons.js';

const MISSING = Symbol('missing');

export function fillScene(template, picks, depth = 0) {
  if (depth > 6) return template;
  if (typeof template === 'string' && template.startsWith('@')) {
    const v = picks[template.slice(1)];
    return v === undefined ? MISSING : fillScene(v, picks, depth + 1);
  }
  if (Array.isArray(template))
    return template.map(t => fillScene(t, picks, depth)).filter(t => t !== MISSING);
  if (template && typeof template === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(template)) {
      const f = fillScene(v, picks, depth);
      if (f !== MISSING) out[k] = f;
    }
    return out;
  }
  return template;
}

// An empty slot leaves its person / thing out of the picture.
function tidy(desc) {
  if (!desc || typeof desc !== 'object') return {};
  const d = { ...desc };
  if (Array.isArray(d.people)) d.people = d.people.flat().filter(p => p && p.who);
  else delete d.people;
  if (Array.isArray(d.props)) d.props = d.props.filter(p => p && p.kind);
  if (d.time === 'night' && d.dim === undefined) d.dim = 0.4;   // night is plainly dark, not only the window
  if (d.time === 'night') d.dimBehind = true;                    // ...but people and things stay clear
  return d;
}

// A tile shows the option on its own (a person in the middle, a thing, a place).
function tileScene(slot, opt, base) {
  if (opt.tile) return opt.tile;
  const v = opt.value;
  if (typeof v === 'string') return { bg: v };                      // a place
  if (v.who) return { view: base.view, people: [{ ...v, slot: 'middle', x: undefined }] };
  if (v.kind && !v.kind.match(/^(dog)$/)) return { view: base.view, props: [{ ...v, x: 240, x0: undefined }] };
  if (v.kind) return { view: base.view, animals: [{ ...v, x: 200 }] };
  return base;
}

const svg = desc => {
  if (desc.swatch) return el('span', { class: `picture swatch swatch-${desc.swatch}`, 'aria-hidden': 'true' });
  if (desc.object) {
    const w = el('span', { class: 'picture picture-object', 'aria-hidden': 'true' });
    // "colour": true draws it in flat colour (story build tiles), with an answer colour name as its colour
    const opts = desc.opts?.colour && ANSWER[desc.opts.colour] ? { ...desc.opts, colour: ANSWER[desc.opts.colour] } : desc.opts;
    try { w.innerHTML = objectSVG(desc.object, opts, { colour: Boolean(desc.colour) }); } catch (e) { console.error(e); }
    requestAnimationFrame(() => fitObject(w));
    return w;
  }
  // A lone person or thing (a tile) is zoomed in, so the tested detail is big enough.
  const lone = !desc.bg && (desc.people?.length || 0) + (desc.props?.length || 0) <= 1;
  // A place on its own (an answer tile, not a backdrop) is drawn in bold colours.
  if (desc.bg && !desc.people?.length && !desc.props?.length && !desc.animals?.length) desc = { ...desc, placeTile: true };
  const wrap0 = el('span', { class: `picture picture-scene${lone ? ' tile-zoom' : ''}${desc.placeTile ? ' tile-place' : ''}`, 'aria-hidden': 'true' });
  try { wrap0.innerHTML = sceneSVG(tidy(desc)); } catch (e) { console.error(e); }
  return wrap0;
};

// Returns { area, feedback, isDone, isFilled, check, result }.
// onChange(): a pick changed (the caller shows / hides its Done button).
// onFinish({ firstTry, attempts, revealed, wrongPicks }): checked right, or shown.
// quiet: true (the reading check): no right / wrong at all; the caller reads result().
// item.sequence: no scene; the preview shows the chosen tiles in order (First, Then).
// Fit an object tile's viewBox to its drawing (with a margin), once it is on screen.
function fitObject(wrap) {
  const svgEl = wrap.querySelector('svg');
  if (!svgEl?.isConnected) return;
  try {
    const b = svgEl.querySelector('g').getBBox();
    if (!b.width) return;
    const m = Math.max(b.width, b.height) * 0.12, size = Math.max(b.width, b.height) + 2 * m;
    svgEl.setAttribute('viewBox', `${b.x + b.width / 2 - size / 2} ${b.y + b.height / 2 - size / 2} ${size} ${size}`);
  } catch { /* not rendered yet */ }
}

// reveal: false = never show the answer; he keeps trying until it is right.
export function buildTask(item, { onChange = () => {}, onFinish = () => {}, quiet = false, reveal = true }) {
  const picks = {};                // slot key -> option id
  const state = { attempts: 0, done: false, wrongPicks: [] };
  const flagged = new Set();       // rows to look at again (wrong, or empty on an early Check)
  const optionsOf = item.slots.map(s => shuffle(s.options));
  const valueOf = key => {
    const slot = item.slots.find(s => s.key === key);
    return slot.options.find(o => o.id === picks[key])?.value;
  };
  const chosenValues = () => Object.fromEntries(item.slots.map(s => [s.key, valueOf(s.key)]).filter(([, v]) => v !== undefined));
  // Tiles show the other choices made so far (e.g. the colour on the scarf tile).
  const tileOf = (s, o) => fillScene(tileScene(s, o, item.scene || {}), { ...(item.defaults || {}), ...chosenValues() });

  // Every part's choices are on screen at once (UX: no moving "active" slot): one row per
  // part, a label and its tiles. The picture on the right draws itself as he picks.
  const preview = el('div', { class: 'build-preview' });
  const rows = el('div', { class: 'build-rows' });
  const feedback = el('p', { class: 'feedback', 'aria-live': 'polite' }, '');
  const area = el('div', { class: 'build' }, preview, rows);

  const isFilled = () => item.slots.every(s => picks[s.key]);

  function paintPreview() {
    if (item.sequence) {
      preview.classList.add('build-sequence');
      return preview.replaceChildren(...item.slots.map(s => {
        const o = s.options.find(x => x.id === picks[s.key]);
        return el('span', { class: 'build-step' }, el('span', { class: 'build-step-label' }, s.label),
          o ? svg(tileOf(s, o)) : el('span', { class: 'build-empty', 'aria-hidden': 'true' }, icon('plus')));
      }));
    }
    preview.replaceChildren(svg(fillScene(item.scene, chosenValues())));
  }

  function paintRows() {
    rows.replaceChildren(...item.slots.map((s, r) => {
      const labelId = `build-row-${item.id}-${r}`;
      return el('div', { class: `build-row${flagged.has(s.key) ? ' look-again' : ''}`, role: 'group', 'aria-labelledby': labelId },
        el('span', { class: 'build-row-label', id: labelId }, icon(s.icon || 'plus'), s.label,
          picks[s.key] ? el('span', { class: 'build-row-done', 'aria-hidden': 'true' }, icon('check')) : ''),
        ...optionsOf[r].map((o, n, all) => {
          const on = picks[s.key] === o.id;
          const b = el('button', { type: 'button', class: `choice build-tile${on ? ' picked' : ''}`,
            'data-opt': o.id, 'aria-pressed': String(on), 'aria-label': quiet ? `Choice ${n + 1} of ${all.length}` : (o.label || o.id) },
            svg(tileOf(s, o)));
          b.addEventListener('click', () => pick(s, o, r, n));
          return b;
        }));
    }));
  }

  function paint() { paintPreview(); paintRows(); }

  // Tapping a tile picks it (tapping it again changes nothing: a shaky double tap can't undo it).
  function pick(s, o, r, n) {
    if (state.done || picks[s.key] === o.id) return;
    picks[s.key] = o.id;
    flagged.delete(s.key);
    feedback.textContent = '';
    paint();
    onChange();
    rows.children[r]?.querySelectorAll('.build-tile')[n]?.focus({ preventScroll: true });   // the row was redrawn
  }

  // The reading check: one answer, no feedback; parts stay as chosen.
  const result = () => ({ correct: item.slots.every(s => picks[s.key] === item.answer[s.key]), picks: { ...picks } });

  function check() {
    if (state.done) return;
    if (!isFilled()) {             // early Check: say what is missing, no penalty
      item.slots.filter(s => !picks[s.key]).forEach(s => flagged.add(s.key));
      feedback.textContent = 'Pick one in each row.';
      return paint();
    }
    state.attempts++;
    const wrong = item.slots.filter(s => picks[s.key] !== item.answer[s.key]);
    if (!wrong.length) {
      state.done = true;
      feedback.textContent = 'That is right.';
      area.classList.add('answered', 'correct');
      paint();
      return onFinish({ firstTry: state.attempts === 1, attempts: state.attempts, revealed: false, wrongPicks: state.wrongPicks });
    }
    state.wrongPicks.push({ ...picks });
    if (reveal && state.attempts >= WRONG_TRIES_BEFORE_REVEAL) {
      state.done = true;
      for (const s of item.slots) picks[s.key] = item.answer[s.key];
      feedback.textContent = 'This is the one.';
      area.classList.add('answered');
      paint();
      return onFinish({ firstTry: false, attempts: state.attempts, revealed: true, wrongPicks: state.wrongPicks });
    }
    // Calm: the rows that don't match lose their pick and are outlined, to look at again.
    for (const s of wrong) { delete picks[s.key]; flagged.add(s.key); }
    feedback.textContent = 'Not quite. Look again.';
    paint();
    onChange();
  }

  paint();
  if (quiet) area.classList.add('quiet');
  return { area, feedback, isDone: () => state.done, isFilled, check, result, state };
}
