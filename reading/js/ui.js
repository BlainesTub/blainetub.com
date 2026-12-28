// Small shared UI pieces (used by main.js and assessment.js).
import { icon } from './icons.js';
import { speak, speechAvailable } from './speech.js';

export const WRONG_TRIES_BEFORE_REVEAL = 3;   // owner 2026-12-27 (was 2, aphasia expert): then show the answer calmly

// ---------- helpers ----------
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  }
  for (const c of children) node.append(c);
  return node;
}

// iconName: a name from icons.js, or '#3' for a round number badge.
export function button(iconName, label, onclick, cls = '') {
  const mark = iconName.startsWith('#')
    ? el('span', { class: 'badge', 'aria-hidden': 'true' }, iconName.slice(1))
    : icon(iconName);
  return el('button', { class: `btn ${cls}`, type: 'button', onclick },
    mark, el('span', { class: 'btn-label' }, label));
}

// A button that ignores taps for a moment after it appears, so a double tap
// on the previous screen can't trigger it.
export function guardedButton(iconName, label, onclick, cls = '') {
  const shownAt = Date.now();
  return button(iconName, label, () => { if (Date.now() - shownAt >= 500) onclick(); }, cls);
}

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- shared choice group ----------
// A set of answer buttons with the app's gentle feedback: a wrong pick is dimmed
// ("Not quite. Try again."), and after enough wrong picks the right one is shown
// calmly ("This is the one."). `options`: [{ node, correct, value }].
// `answered`: show it already answered (a task done in an earlier visit).
// reveal: false = never show the answer; he keeps trying until it is right.
// An option with `say` (its words) gets its own Listen beside it, outside the answer button (owner, D-334).
// Hearing never answers: a tap on the answers does nothing for a moment after Listen (LISTEN_GUARD).
const LISTEN_GUARD = 700;
export function choiceGroup(options, { label, cls = '', rightText = 'Yes, that matches.', onFinish, onListen = () => {}, answered = false, reveal = true }) {
  let heardAt = -Infinity;
  const state = { attempts: 0, done: false, wrongPicks: [] };
  const revealAfter = Math.min(WRONG_TRIES_BEFORE_REVEAL, options.length - 1);
  const area = el('div', { class: cls, role: 'group', 'aria-label': label });
  const feedback = el('p', { class: 'feedback', 'aria-live': 'polite' }, '');
  let correctCard;
  // Answer time, kept quietly for the therapist (owner): never shown, never scored.
  // The clock starts when the options first come into view (so "After Ready" counts
  // from Ready); `away` = the app was in the background meanwhile (time not reliable).
  const clock = { start: 0, first: 0, away: false };
  const startClock = () => { if (!clock.start) clock.start = performance.now(); };
  const onHide = () => { if (document.hidden && clock.start) clock.away = true; };
  document.addEventListener('visibilitychange', onHide);
  if (window.IntersectionObserver) {
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { startClock(); io.disconnect(); } });
    io.observe(area);
  } else startClock();
  const finish = revealed => {
    state.done = true;
    area.classList.add('answered');
    document.removeEventListener('visibilitychange', onHide);
    const t = clock.start ? { firstMs: Math.round(clock.first - clock.start),
      ms: Math.round(performance.now() - clock.start), ...(clock.away ? { away: true } : {}) } : {};
    onFinish({ firstTry: state.attempts === 1 && !revealed, attempts: state.attempts,
      revealed, wrongPicks: state.wrongPicks, ...t });
  };
  for (const opt of options) {
    const card = el('button', { class: 'choice', type: 'button' }, opt.node);
    if (opt.correct) correctCard = card;
    card.addEventListener('click', () => {
      // Wrong cards stay focusable (aria-disabled), so keyboard focus isn't lost.
      if (state.done || card.getAttribute('aria-disabled') === 'true') return;
      if (performance.now() - heardAt < LISTEN_GUARD) return;     // a double tap or a slip off Listen
      state.attempts++;
      if (state.attempts === 1) { startClock(); clock.first = performance.now(); }
      if (opt.correct) {
        card.classList.add('correct');
        feedback.textContent = rightText;
        finish(false);
      } else {
        card.classList.add('wrong');
        card.setAttribute('aria-disabled', 'true');
        state.wrongPicks.push(opt.value);
        if (reveal && state.wrongPicks.length >= revealAfter) {
          correctCard.classList.add('correct');
          feedback.textContent = 'This is the one.';
          finish(true);
        } else {
          feedback.textContent = 'Not quite. Try again.';
        }
      }
    });
    if (opt.say && speechAvailable) {
      const hear = button('listen', 'Listen', () => { heardAt = performance.now(); onListen(opt.value); speak(opt.say); }, 'speaker');
      hear.setAttribute('aria-label', `Listen: ${opt.say}`);
      area.append(el('div', { class: 'choice-row' }, hear, card));
    } else area.append(card);
  }
  if (answered) {
    state.done = true;
    correctCard.classList.add('correct');
    area.classList.add('answered');
  }
  return { area, feedback, state };
}


// The Listen button that sits beside the text it reads (left of it).
export const speakerButton = onclick => button('listen', 'Listen', onclick, 'speaker');

// Story text helpers (stories and the Elm Street story).
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const FADE_TOP = 28, FADE_BOTTOM = 40;      // the panel's soft-fade edges (see .text-panel mask)

export function ensureVisible(textPanel, target = textPanel.querySelector('.current'), smooth = false) {
  if (!target) return;
  const panel = textPanel.getBoundingClientRect(), r = target.getBoundingClientRect();
  const top = r.top - panel.top, bottom = r.bottom - panel.top;   // relative to the visible area
  if (top >= FADE_TOP && bottom <= textPanel.clientHeight - FADE_BOTTOM) return;
  const dest = Math.max(0, textPanel.scrollTop + top - textPanel.clientHeight / 3);
  if (smooth && !reducedMotion()) textPanel.scrollTo({ top: dest, behavior: 'smooth' });
  else textPanel.scrollTop = dest;
}

// Put the Listen button in the gutter, centred on the first line of `span`.
export function placeSpeaker(speaker, span, animate) {
  if (!speaker || !span) return;
  const box = speaker.parentElement.getBoundingClientRect();
  const first = span.getClientRects()[0] || span.getBoundingClientRect();
  const cs = getComputedStyle(span);
  const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.4;
  const centre = cs.display === 'inline'
    ? (first.top + first.bottom) / 2
    : first.top + parseFloat(cs.paddingTop) + lh / 2;
  const y = Math.max(0, centre - box.top - speaker.offsetHeight / 2);
  speaker.classList.toggle('no-slide', !animate || reducedMotion());
  speaker.style.transform = `translateY(${Math.round(y)}px)`;
}
