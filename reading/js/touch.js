// Touch on the iPad (owner, D-346): on every screen but the long Home pages the window itself never moves, only the
// part with text scrolls; and a tap that slides a little still counts, instead of doing nothing.
const root = document.documentElement;
export const lockPage = on => root.classList.toggle('locked', on);
const locked = () => root.classList.contains('locked');

// The part under the finger that can really scroll, if any.
function scrollerOf(node) {
  for (let n = node; n && n !== document.body; n = n.parentElement) {
    if (n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY)) return n;
    if (n.scrollWidth > n.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return n;
  }
  return null;
}

document.addEventListener('touchmove', e => {
  if (!locked() || e.touches.length > 1 || !e.cancelable) return;       // two fingers: zoom stays possible
  if (e.target.closest?.('input, textarea') || scrollerOf(e.target)) return;
  e.preventDefault();
}, { passive: false });

// The on-screen keyboard can leave the window shifted on an iPad: put it back.
document.addEventListener('focusout', () => { if (locked()) setTimeout(() => {
  if (!document.activeElement?.matches('input, textarea')) window.scrollTo(0, 0); }, 100); });

// A tap that slides 10 to 40 px and ends on the same button: the browser drops it, so press the button here.
// Not when the text scrolled (the browser cancels the press then), and not when a normal click came.
const SLIDE_MIN = 10, SLIDE_MAX = 40;
let press = null;
document.addEventListener('pointerdown', e => {
  const b = e.pointerType === 'touch' && e.isPrimary && e.target.closest?.('button');
  press = b ? { b, x: e.clientX, y: e.clientY } : null;
}, true);
document.addEventListener('pointercancel', () => { press = null; }, true);
document.addEventListener('click', () => { press = null; }, true);
document.addEventListener('pointerup', e => {
  const p = press;
  if (!p) return;
  const moved = Math.hypot(e.clientX - p.x, e.clientY - p.y);
  if (moved < SLIDE_MIN || moved > SLIDE_MAX || !p.b.contains(document.elementFromPoint(e.clientX, e.clientY))) return;
  setTimeout(() => {
    if (press !== p) return;
    press = null;
    if (p.b.isConnected && !p.b.disabled) p.b.click();
  }, 80);
}, true);
