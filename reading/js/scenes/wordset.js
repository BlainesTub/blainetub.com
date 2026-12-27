// Word pictures for the level-1 / level-3 word rows (M3a): truck, table, closed book, couch, size set, and
// ground-framed wrappers for objects that were drawn for a hand. Registered in OBJECTS; boxes in WORD_BOX.
// Same flat style as daily.js: dark outline, flat colours. See docs/specs/2026-12-27-m3a-words-everyday.md.
import { stroke, fillD, style, OBJECTS, DOG, couch, chair } from './extras.js';
import { WORD_BOX } from './daily.js';

const INK = '#000';
const F = c => style().colour ? c : '#fff';
const r1 = v => Math.round(v * 10) / 10;
const D = pts => 'M' + pts.map(p => `${r1(p[0])},${r1(p[1])}`).join('L');
const ln = (p, w = 6, o = {}) => stroke(p, w, { over: 2, ...o });
const facet = (p, f, w = 6, seed = 1) => fillD(D(p) + 'Z', F(f), { flat: true }) + p.map((q, i) => ln([q, p[(i + 1) % p.length]], w, { seed: seed + i })).join('');
const disc = (x, y, r, f, w = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${F(f)}" stroke="${INK}" stroke-width="${w}"/>`;

// ---- pickup truck, side view, facing right: tall cab, OPEN cargo bed behind it (never reads as a car)
function truck(o = {}) {
  const C = o.colour || '#D6372B', DK = '#2B2F36';
  let s = '';
  // open bed: dark inside of the far wall shows above the near wall
  s += facet([[-424, -250], [-110, -250], [-110, -320], [-424, -320]], '#5E636C', 6, 1);
  s += facet([[-430, -90], [-430, -250], [-100, -250], [-100, -90]], C, 6.4, 3);                     // bed side
  s += ln([[-430, -200], [-100, -200]], 4, { seed: 7 });
  // cab + hood in one body
  s += facet([[-100, -90], [-100, -400], [70, -400], [150, -262], [425, -250], [432, -90]], C, 6.4, 5);
  s += facet([[-76, -376], [52, -376], [118, -266], [-76, -266]], '#CFE6F2', 5.4, 9);                // window
  s += ln([[-18, -258], [-18, -100]], 3.6, { seed: 4 }) + ln([[-4, -226], [40, -226]], 6, { seed: 2 }); // door seam + handle
  s += facet([[400, -100], [446, -100], [446, -72], [400, -72]], '#B8BCC2', 5, 2);                    // bumper
  s += facet([[-446, -100], [-424, -100], [-424, -72], [-446, -72]], '#B8BCC2', 5, 6);
  s += `<ellipse cx="412" cy="-206" rx="16" ry="22" fill="${F('#FFF6D8')}" stroke="${INK}" stroke-width="4.6"/>`;
  for (const x of [-270, 250]) s += disc(x, -66, 76, DK, 6.4) + disc(x, -66, 32, '#B8BCC2', 5);
  return s;
}

// ---- plain kitchen table: empty top, 4 legs (back pair lighter), no chair
function table() {
  const W = '#C98B4E', W2 = '#A26B34', W3 = '#B27A40';
  let s = facet([[-154, -210], [-136, -210], [-136, -56], [-154, -56]], W3, 5, 1) + facet([[136, -210], [154, -210], [154, -56], [136, -56]], W3, 5, 2);
  s += facet([[-232, -150], [-206, -150], [-206, 0], [-232, 0]], W2, 6, 3) + facet([[206, -150], [232, -150], [232, 0], [206, 0]], W2, 6, 4);
  s += facet([[-190, -226], [190, -226], [250, -158], [-250, -158]], '#E2B173', 6.4, 5);          // top surface
  s += facet([[-250, -158], [250, -158], [250, -126], [-250, -126]], W, 6.4, 7);                   // front edge
  return s;
}

// ---- closed book, cover to the front, red like bookOpen
function bookClosed() {
  let s = facet([[100, -270], [124, -250], [124, -12], [100, 0]], '#F4EEE3', 5.4, 2);               // page edge
  s += facet([[-100, -270], [100, -270], [100, 0], [-100, 0]], '#C8493A', 6.4, 1);                 // cover
  s += facet([[-100, -270], [-72, -270], [-72, 0], [-100, 0]], '#8F2D22', 5.4, 4);                  // spine
  s += facet([[-44, -216], [70, -216], [70, -150], [-44, -150]], '#F4EEE3', 5, 6);                  // title label
  s += ln([[-28, -194], [54, -194]], 6, { seed: 3, colour: '#8F2D22' }) + ln([[-28, -172], [30, -172]], 6, { seed: 5, colour: '#8F2D22' });
  return s;
}

// ---- couch alone: wide, three seat cushions
function couchWord() {
  return couch(-280, 280, 150) + ln([[-94, -100], [-94, -30]], 5, { seed: 2 }) + ln([[94, -100], [94, -30]], 5, { seed: 3 });
}

// ---- size set: the same chair, one floor line, the object at a FIXED scale (the box below never changes).
// opts: what = dog | box | bag, size = big | small. Chair seat top is y -156; chair leg is 122 high.
const SIZES = { dog: { big: 0.85, small: 0.38 }, box: { big: 1.8, small: 0.8 }, bag: { big: 2.2, small: 0.95 } };   // small: still easy to name (lead dev), less than half of big
function sizeSet(o = {}) {
  const k = SIZES[o.what][o.size];
  const X = 178;
  let inner, x0, x1, y1;
  if (o.what === 'dog') { inner = DOG.sit.draw(); x0 = -14; x1 = 315; }
  else if (o.what === 'box') { inner = OBJECTS.box({}); x0 = -62; x1 = 80; }
  else { inner = `<g transform="translate(0 -122)">${OBJECTS.bag({})}</g>`; x0 = -47; x1 = 47; }
  const s = `<g transform="translate(${r1(X - k * (x0 + x1) / 2)} 0) scale(${k})">${inner}</g>`;
  return `<g transform="translate(-150 0)">${OBJECTS.chairWord({})}</g>` + s +
    `<path d="M-300,4 L315,4" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`;
}

// ---- claw hammer for the word picture: big flat striking head on the left, curved claw on the right
function hammerWord() {
  const ST = '#9AA1A8', W = '#B5835A';
  let s = facet([[-17, 0], [17, 0], [14, -270], [-14, -270]], W, 6, 1);
  s += `<path d="M40,-304 C96,-304 140,-282 162,-228 L136,-222 C116,-256 84,-262 40,-250Z" fill="${F(ST)}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`;
  s += facet([[-52, -310], [46, -310], [46, -246], [-52, -246]], ST, 6.4, 3);
  s += facet([[-132, -322], [-52, -322], [-52, -234], [-132, -234]], '#6E757D', 6.4, 5);
  return `<g transform="rotate(35) translate(0 120)">${s}</g>`;
}

// ---- ground-framed wrappers for hand-drawn objects
const tilt = (inner, a) => `<g transform="rotate(${a})">${inner}</g>`;
const WRAP = {
  wrenchWord: () => tilt(OBJECTS.wrench({}), -20),
  hammerWord: hammerWord,
  sawWord: () => tilt(OBJECTS.saw({}), -12),
  shovelWord: () => `<g transform="rotate(35) translate(0 -300)">${OBJECTS.shovel({ len: 300 })}</g>`,
  calendarWord: () => OBJECTS.calendar({}),
  bowlEmpty: () => OBJECTS.bowl({ empty: true }),
};
Object.assign(OBJECTS, { truck, table, bookClosed, couchWord, sizeSet, ...WRAP });

Object.assign(WORD_BOX, {
  truck: [-450, -400, 450, 10], table: [-256, -230, 256, 4], bookClosed: [-104, -274, 128, 4], couchWord: [-284, -324, 284, 6],
  sizeSet: [-292, -345, 322, 8],
  wrenchWord: [-26, -70, 118, 34], hammerWord: [-187, -252, 256, 200], sawWord: [-28, -82, 208, 38], shovelWord: [-38, -310, 236, 28],
  calendarWord: [-71, -104, 71, 89], bowlEmpty: [-88, -120, 88, 9], mug: [-32, -96, 40, 14], plate: [-54, -26, 54, 10],
  radio: [-67, -95, 67, 16], bookOpen: [-124, -102, 124, 33], box: [-90, -138, 86, 6],
});
