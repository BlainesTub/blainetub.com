// Reusable settings drawn with the same brush as our extras (original work).
// All use the scene frame of peeps.js (ground / feet at y = 0) and only BG tones: lighter,
// lower contrast and warm-grey ink, so figures and the answer colour stand out.
// The same background function is used for all options of a task, so only the tested
// relation changes.

import { blob, fillD, stroke, style } from './extras.js';
import { BG } from './palette.js';

const W = 3.2;                                    // background line weight (lighter than figures)
const line = (pts, seed = 1, w = W) => stroke(pts, w, { seed, colour: BG.ink, over: 2 });
const rect = (x, y, w, h, fill, opts) => fillD(`M${x},${y}h${w}v${h}h${-w}Z`, fill, opts);
const box = (x, y, w, h, seed = 1) =>
  line([[x, y], [x + w, y]], seed) + line([[x + w, y], [x + w, y + h]], seed + 1) +
  line([[x + w, y + h], [x, y + h]], seed + 2) + line([[x, y + h], [x, y]], seed + 3);

// Light halftone dots (comic look), only in skies / walls.
function halftone(x, y, w, h, colour = BG.dots, step = 14, r = 2.2) {
  const ctx = style().ctx; if (!ctx) return '';
  const id = ctx.id('h'), m = ctx.id('hm'), g = ctx.id('hg');
  ctx.defs.push(`<pattern id="${id}" width="${step}" height="${step}" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><circle cx="${step / 2}" cy="${step / 2}" r="${r}" fill="${colour}"/></pattern>`,
    `<linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`,
    `<mask id="${m}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${g})"/></mask>`);
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id})" mask="url(#${m})"/>`;
}

function tree(cx, cy, r, seed = 1) {
  // lumpy cloud canopy: 11 bumps of varying size
  const n = 11, pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + seed, rr = r * (0.9 + 0.12 * Math.sin(i * 2.3 + seed));
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.86]);
    const a2 = a + Math.PI / n, r2 = rr * 0.86;
    pts.push([cx + Math.cos(a2) * r2, cy + Math.sin(a2) * r2 * 0.86]);
  }
  const trunk = [[cx - 10, cy + r * 0.6], [cx + 10, cy + r * 0.6], [cx + 13, -236], [cx - 13, -236]];
  return blob(trunk, BG.trunk, { flat: true }) + line([[cx - 10, cy + r * 0.5], [cx - 13, -238]], seed) +
    line([[cx + 10, cy + r * 0.5], [cx + 13, -238]], seed + 1) +
    blob(pts, BG.tree, { dx: -14, dy: 12 }) + stroke([...pts, pts[0]], W, { closed: true, seed, colour: BG.ink }) +
    line([[cx - r * 0.35, cy - r * 0.1], [cx - r * 0.15, cy - r * 0.3]], seed + 2, 2.6) +
    line([[cx + r * 0.2, cy + r * 0.15], [cx + r * 0.42, cy]], seed + 3, 2.6);
}

export function park([x0, y0, x1, y1]) {
  // no buildings at all: big trees, a pond, a winding path
  const w = x1 - x0;
  let s = rect(x0, y0, w, y1 - y0, BG.sky, { flat: true });
  s += blob([[x0, -290], [x0 + 120, -345], [x0 + 300, -300], [x0 + 470, -350], [x1, -300], [x1, -230], [x0, -230]], BG.treeDark, { flat: true });
  s += rect(x0, -270, w, y1 + 270, BG.grass, { flat: true }) + line([[x0, -268], [200, -274], [420, -266], [x1, -272]], 2);
  s += tree(80, -430, 112, 1) + tree(566, -440, 118, 7);
  s += `<ellipse cx="330" cy="-196" rx="150" ry="42" fill="#8FBFD6" stroke="${BG.ink}" stroke-width="${W}"/>` + line([[250, -200], [300, -200]], 3, 2.4) + line([[360, -184], [420, -184]], 4, 2.4);
  s += blob([[x0, -96], [180, -110], [400, -84], [x1, -104], [x1, y1], [x0, y1]], BG.path, { flat: true }) + line([[x0, -96], [180, -110], [400, -84], [x1, -104]], 5);
  for (const [x, y] of [[60, -180], [530, -170], [590, -130], [120, -140]]) s += line([[x, y], [x - 4, y - 14]], x, 2.4) + line([[x + 7, y], [x + 8, y - 16]], x + 1, 2.4);
  return s;
}

function house(x, w, top, roof, fill, seed) {
  const base = -92;
  let s = rect(x, top, w, base - top, fill, { dx: 0, dy: -10 });
  if (roof) s += blob([[x - 8, top + 2], [x + w / 2, top - roof], [x + w + 8, top + 2]], BG.roof, { flat: true }) +
    line([[x - 8, top + 2], [x + w / 2, top - roof], [x + w + 8, top + 2]], seed);
  else s += rect(x - 6, top - 12, w + 12, 14, BG.roof, { flat: true }) + line([[x - 6, top - 12], [x + w + 6, top - 12]], seed);
  s += line([[x, top], [x, base]], seed + 1) + line([[x + w, top], [x + w, base]], seed + 2);
  const ww = 44, wh = 56;
  for (const fx of [0.22, 0.66]) {
    const wx = x + w * fx - ww / 2;
    s += rect(wx, top + 34, ww, wh, BG.window, { flat: true }) + box(wx, top + 34, ww, wh, seed + 3) +
      line([[wx + ww / 2, top + 36], [wx + ww / 2, top + 34 + wh]], seed + 4, 2.4);
  }
  const dx = x + w * 0.5 - 24;
  s += rect(dx, base - 120, 48, 120, BG.door, { flat: true }) + box(dx, base - 120, 48, 120, seed + 5) +
    `<circle cx="${dx + 38}" cy="${base - 58}" r="3.5" fill="${BG.ink}"/>`;
  return s;
}

export function street([x0, y0, x1, y1], desc = {}) {
  // a road with a yellow dashed line runs across, houses side by side behind it, a street lamp.
  // With a car in the scene the road is in front, so the car stands on it, not on the sidewalk.
  const w = x1 - x0;
  let s = rect(x0, y0, w, y1 - y0, BG.sky, { flat: true });
  s += `<g transform="translate(0 -128)">` + house(x0 - 10, 220, -400, 80, BG.houseA, 1) + house(x0 + 214, 206, -430, 0, BG.houseB, 11) + house(x0 + 424, 220, -390, 70, BG.houseC, 21) + (w > 700 ? house(x0 + 650, 236, -420, 0, BG.houseA, 31) : '') + '</g>';
  s += rect(x0, -220, w, 34, BG.walk, { flat: true }) + line([[x0, -220], [x1, -220]], 4) + line([[x0, -186], [x1, -186]], 5);
  const onRoad = (desc.props || []).some(p => p.kind === 'car');
  s += rect(x0, -186, w, onRoad ? y1 + 186 : 130, onRoad ? '#B4B5BA' : BG.road, { flat: true });
  for (let x = x0 + 14; x < x1; x += 110) s += rect(x, onRoad ? 14 : -127, 66, 11, '#F0D37A', { flat: true });
  if (!onRoad) s += rect(x0, -56, w, y1 + 56, BG.walk, { flat: true }) + line([[x0, -56], [x1, -56]], 6) + rect(x0, -56, w, 9, BG.curb, { flat: true });
  if (!onRoad) for (let x = x0 + 70; x < x1; x += 150) s += line([[x, -46], [x - 16, y1]], x, 2.4);
  const lx = x0 + 330;
  s += rect(lx - 5, -540, 10, 334, '#5E6468', { flat: true }) + rect(lx - 5, -546, 70, 9, '#5E6468', { flat: true }) + blob([[lx + 40, -537], [lx + 84, -537], [lx + 74, -512], [lx + 50, -512]], '#F6E7B0', { flat: true }) +
    line([[lx + 40, -537], [lx + 84, -537], [lx + 74, -512], [lx + 50, -512], [lx + 40, -537]], 9);
  return s;
}

export function kitchen([x0, y0, x1, y1], desc = {}) {
  const w = x1 - x0;
  let s = rect(x0, y0, w, y1 - y0, BG.wall, { flat: true }) + halftone(x0, y0, w, 200, BG.tile);
  // window (night: dark glass with rain)
  s += rect(60, -540, 190, 150, desc.time === 'night' ? NIGHT.sky : BG.sky, { flat: true }) + (desc.time === 'night' ? rain(64, -536, 182, 142, 7) : '') + box(60, -540, 190, 150, 1) +
    line([[155, -540], [155, -390]], 2) + line([[60, -465], [250, -465]], 3);
  // upper cabinets
  s += rect(330, -560, 290, 130, BG.cabinet, { dx: 0, dy: -8 }) + box(330, -560, 290, 130, 4) +
    line([[475, -560], [475, -430]], 5) + line([[455, -470], [455, -450]], 6, 4) + line([[495, -470], [495, -450]], 7, 4);
  // splashback tiles
  for (let x = x0; x < x1; x += 40) s += line([[x, -330], [x, -236]], x, 1.8);
  s += line([[x0, -284], [x1, -284]], 8, 1.8);
  // counter
  s += rect(x0, -236, w, 16, BG.counter, { flat: true }) + rect(x0, -220, w, 150, '#EADBC0', { dx: 0, dy: -8 }) +
    line([[x0, -236], [x1, -236]], 9) + line([[x0, -220], [x1, -220]], 10);
  for (let x = x0 + 100; x < x1; x += 150) s += line([[x, -220], [x, -72]], x) + line([[x - 18, -190], [x - 18, -170]], x + 1, 4);
  s += rect(x0, -70, w, y1 + 70, BG.floor, { flat: true }) + line([[x0, -70], [x1, -70]], 11);
  return s;
}

export function store([x0, y0, x1, y1]) {
  // a shop inside: cool pale walls, a checkered floor, two full shelves of colourful goods with price tags, a checkout with a register
  const w = x1 - x0;
  let s = rect(x0, y0, w, y1 - y0, '#E3EDEC', { flat: true });
  for (const lx of [x0 + 110, x0 + 400]) s += rect(lx, y0 + 26, 130, 16, '#FFFFFF', { flat: true }) + box(lx, y0 + 26, 130, 16, lx);
  const goods = ['#DDB091', '#A9C29B', '#B3AFCF', '#E3CD94', '#9FBFC4', '#D6A9B3'];   // soft: the thing he holds must stand out
  for (const [k, y] of [[0, -440], [1, -300], [2, -160]]) {
    for (let x = x0 + 14, i = k * 2; x < x1 - 30; x += 50, i++) {
      const h = 62 + (i * 19) % 28, c = goods[(i * 5 + k) % 6];
      s += i % 3 === 1 ? `<rect x="${x}" y="${y - h + 10}" width="38" height="${h - 10}" rx="9" fill="${c}" stroke="${BG.ink}" stroke-width="3"/><rect x="${x + 9}" y="${y - h - 2}" width="20" height="13" fill="${c}" stroke="${BG.ink}" stroke-width="3"/>`
        : rect(x, y - h, 40, h, c, { flat: true }) + box(x, y - h, 40, h, i) + rect(x + 7, y - h + 16, 26, 18, '#FBF8F2', { flat: true });
    }
    s += rect(x0, y, w, 20, '#7C8A90', { flat: true }) + line([[x0, y], [x1, y]], k + 1);
    for (let x = x0 + 30; x < x1; x += 100) s += rect(x, y + 3, 34, 14, '#FFFFFF', { flat: true });
  }
  s += rect(x0, -84, w, y1 + 84, '#EDEBE4', { flat: true });
  for (let r = 0; r < 3; r++) for (let x = x0 + (r % 2 ? 0 : 62); x < x1; x += 124) s += rect(x, -84 + r * 42, 62, 42, '#B9C6C6', { flat: true });
  s += line([[x0, -84], [x1, -84]], 11);
  return s;
}

// Hardware store interior: pegboard wall with muted, generic stock (paint cans, rope, boxes,
// screwdrivers). No wrench / hammer / saw shapes, so the tested tools never repeat here.
export function hardware([x0, y0, x1, y1]) {
  const w = x1 - x0;
  let s = rect(x0, y0, w, y1 - y0, BG.wall, { flat: true }) + halftone(x0, y0, w, 160, BG.tile);
  s += rect(x0 + 20, y0 + 40, w - 40, 300, BG.cabinet, { dx: 0, dy: -8 }) + box(x0 + 20, y0 + 40, w - 40, 300, 1);
  for (let y = y0 + 64; y < y0 + 330; y += 26) for (let x = x0 + 40; x < x1 - 30; x += 26)
    s += `<circle cx="${x}" cy="${y}" r="2.2" fill="${BG.shelf}"/>`;
  // screwdrivers and a coil of rope hanging on hooks
  for (const [i, x] of [[0, 80], [1, 120], [2, 160]].map(([i, x]) => [i, x0 + x])) {
    s += rect(x - 6, y0 + 80, 12, 50, BG.door, { flat: true }) + box(x - 6, y0 + 80, 12, 50, i) +
      line([[x, y0 + 130], [x, y0 + 190]], i + 3, 3);
  }
  s += `<ellipse cx="${x1 - 120}" cy="${y0 + 150}" rx="50" ry="40" fill="none" stroke="${BG.ink}" stroke-width="10"/>` +
    `<ellipse cx="${x1 - 120}" cy="${y0 + 150}" rx="50" ry="40" fill="none" stroke="${BG.houseC}" stroke-width="5"/>`;
  // shelf with paint cans
  const sy = y0 + 280;
  s += rect(x0 + 20, sy, w - 40, 12, BG.shelf, { flat: true }) + line([[x0 + 20, sy], [x1 - 20, sy]], 4);
  for (let x = x0 + 230, i = 0; x < x1 - 200; x += 58, i++)
    s += rect(x, sy - 56, 44, 56, [BG.houseA, BG.houseB, BG.houseC][i % 3], { flat: true }) + box(x, sy - 56, 44, 56, i + 5) +
      line([[x, sy - 44], [x + 44, sy - 44]], i + 9, 2.2);
  s += rect(x0, -70, w, y1 + 70, BG.floor, { flat: true }) + line([[x0, -70], [x1, -70]], 11);
  return s;
}

// Sidewalk with a shop front on the right: big window, door, awning, and a hanging sign (no words).
// A food store (apple and bread) unless desc.shop is 'hardware' (hammer and wrench) or 'gym' (D-350).
// People walk on the sidewalk at y = 0.
export function storefront([x0, y0, x1, y1], desc = {}) {
  const w = x1 - x0;
  let s = rect(x0, y0, w, y1 - y0, BG.sky, { flat: true }) + halftone(x0, y0, w, 240);
  s += house(x0 - 10, 250, -420, 90, BG.houseB, 1);
  const sx = x0 + 300, sw = x1 - sx + 10, top = -470, base = -92;
  s += rect(sx, top, sw, base - top, BG.houseA, { dx: 0, dy: -10 }) + line([[sx, top], [sx, base]], 3) +
    rect(sx - 6, top - 14, sw + 12, 16, BG.roof, { flat: true }) + line([[sx - 6, top - 14], [x1, top - 14]], 4);
  // awning stripes (muted)
  for (let x = sx, i = 0; x < x1; x += 40, i++)
    s += `<path d="M${x},${top + 30}h40l-6,46h-40Z" fill="${i % 2 ? BG.window : BG.roof}"/>`;
  s += line([[sx, top + 30], [x1, top + 30]], 5) + line([[sx - 6, top + 76], [x1, top + 76]], 6);
  // shop window with its goods on display (in figure colours: this is the shop's identity)
  const wx = sx + 24, wy = top + 100, ww = 210, wh = 200;
  s += rect(wx, wy, ww, wh, '#F6F2EA', { flat: true }) + box(wx, wy, ww, wh, 7) + rect(wx + 8, wy + 150, ww - 16, 10, BG.shelf, { flat: true });
  const tool = (d, fill) => `<path d="${d}" fill="${fill}" stroke="#2E2A27" stroke-width="3.4" stroke-linejoin="round"/>`;
  const db = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">` + tool('M-30,-5 h60 v10 h-60z', '#9AA1A8') +
    tool('M-44,-20 h16 v40 h-16z', '#5E656D') + tool('M28,-20 h16 v40 h-16z', '#5E656D') + '</g>';   // dumbbell icon (shop: 'gym')
  const apple = (x, y, k = 1, c = '#C8473B') => `<g transform="translate(${x} ${y}) scale(${k})">` + tool('M0,-14 C-10,-24 -30,-18 -28,4 C-26,24 -10,32 0,26 C10,32 26,24 28,4 C30,-18 10,-24 0,-14Z', c) +
    '<path d="M0,-14 q0,-12 6,-20" fill="none" stroke="#2E2A27" stroke-width="4" stroke-linecap="round"/>' + tool('M6,-24 q12,-14 24,-6 q-8,12 -24,6z', '#6E9A5B') + '</g>';
  const bread = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">` + tool('M-40,22 V-4 C-52,-22 -34,-30 -18,-28 H22 C38,-30 52,-22 40,-4 V22Z', '#D9A45F') +
    '<path d="M-18,-16 l8,16 M4,-16 l8,16" fill="none" stroke="#2E2A27" stroke-width="3.4" stroke-linecap="round"/></g>';
  if (desc.shop === 'gym') s += db(wx + 60, wy + 130) + db(wx + 150, wy + 130) + db(wx + 105, wy + 70, 1.2);
  else if (desc.shop !== 'hardware') {
    s += apple(wx + 34, wy + 131, .62) + apple(wx + 70, wy + 131, .62) + apple(wx + 52, wy + 101, .62) + bread(wx + 122, wy + 131, .82) +
      tool(`M${wx + 166},${wy + 150} v-54 l8,-16 h16 l8,16 v54z`, '#FFFFFF') + tool(`M${wx + 166},${wy + 112} h32 v18 h-32z`, '#7FA9C9');   // milk
  } else {
    s += tool(`M${wx + 30},${wy + 150} l6,-70 l10,0 l6,70z`, '#B08A68') + tool(`M${wx + 18},${wy + 60} h44 v22 h-44z`, '#7D848C');   // hammer
    s += tool(`M${wx + 92},${wy + 150} l4,-74 l10,0 l4,74z`, '#7D848C') +
      tool(`M${wx + 84},${wy + 58} q17,-18 34,0 l-8,10 h-18 l-8,-10z`, '#7D848C');                                             // wrench
    s += tool(`M${wx + 140},${wy + 150} l0,-60 l50,-12 l0,72z`, '#9AA1A8') + tool(`M${wx + 132},${wy + 72} h22 v36 h-22z`, '#B08A68');  // saw
  }
  const dx = wx + ww + 24;
  if (dx + 70 < x1) s += rect(dx, base - 170, 70, 170, BG.door, { flat: true }) + box(dx, base - 170, 70, 170, 9) +
    `<circle cx="${dx + 58}" cy="${base - 84}" r="4" fill="${BG.ink}"/>`;
  // big hanging sign (no words)
  const hx = sx + 40, hy = top - 150, hw = 200, hh = 120;
  s += line([[hx + 40, top - 14], [hx + 40, hy + hh]], 12, 3) + line([[hx + hw - 40, top - 14], [hx + hw - 40, hy + hh]], 13, 3) +
    rect(hx, hy, hw, hh, '#F6F2EA', { flat: true }) + box(hx, hy, hw, hh, 14) + box(hx + 8, hy + 8, hw - 16, hh - 16, 15);
  const cx = hx + hw / 2, cy = hy + hh / 2;
  if (desc.shop === 'gym') s += db(cx, cy, 1.5);
  else if (desc.shop !== 'hardware') s += apple(cx - 44, cy + 2, 1.25) + bread(cx + 42, cy + 6, .95);
  else s += `<g transform="translate(${cx} ${cy}) rotate(-35)">` + tool('M-6,-6 h-66 v12 h66z', '#B08A68') + tool('M-6,-24 h26 v48 h-26z', '#5E656D') + '</g>' +
    `<g transform="translate(${cx} ${cy}) rotate(35)">` + tool('M-70,-6 h80 v12 h-80z', '#5E656D') +
    tool('M8,-18 q22,-4 28,10 l-12,2 v12 l12,2 q-6,14 -28,10z', '#5E656D') + '</g>';
  s += rect(x0, -92, w, 100, BG.walk, { flat: true }) + line([[x0, -92], [x1, -92]], 4);
  for (let x = x0 + 70; x < x1; x += 150) s += line([[x, -90], [x - 16, 6]], x, 2.4);
  s += rect(x0, 6, w, 8, BG.curb, { flat: true }) + rect(x0, 14, w, y1 - 14, BG.road, { flat: true }) +
    line([[x0, 6], [x1, 6]], 6) + line([[x0, 14], [x1, 14]], 7, 2.6);
  return s;
}

// Front yard: the front of a house with a porch on the left (siding, door, windows, deck, steps, railing),
// a walkway across the lawn, a low white picket fence at the back right, a tree. People stand on the lawn (y 0).
// desc.front: "garage" = the house's open garage and driveway on the left ("pushed the mower out of the garage");
//   "porch" = people are ON the porch (boards, posts, roof edge).
export function yard([x0, y0, x1, y1], desc = {}) {
  if (desc.front === 'garage') return yardGarage([x0, y0, x1, y1]);
  if (desc.front === 'porch') return yardPorch([x0, y0, x1, y1]);
  // the front of ONE house fills the picture: roof, siding, two windows, a front door with steps; only a strip of lawn
  const w = x1 - x0, L = x0 + 34, R = x1 - 34, base = -120, cx = (x0 + x1) / 2;
  let s = rect(x0, y0, w, y1 - y0, BG.sky, { flat: true });
  s += rect(x0, base - 20, w, y1 - base + 20, BG.grass, { flat: true }) + line([[x0, base - 20], [x1, base - 20]], 4);
  s += rect(L, -470, R - L, 470 + base, '#EFD9A7', { flat: true });
  for (let y = -440; y < base; y += 32) s += line([[L, y], [R, y]], y, 1.6);
  s += line([[L, -470], [L, base]], 1) + line([[R, -470], [R, base]], 2);
  s += blob([[x0 + 4, -466], [x0 + 90, -610], [x1 - 90, -610], [x1 - 4, -466]], '#A4574A', { flat: true }) + line([[x0 + 4, -466], [x0 + 90, -610], [x1 - 90, -610], [x1 - 4, -466], [x0 + 4, -466]], 3, 4);
  s += rect(x1 - 200, -636, 44, 60, '#B87A68', { flat: true }) + box(x1 - 200, -636, 44, 60, 5);
  for (const wx of [L + 34, R - 144]) s += rect(wx - 16, -412, 142, 126, '#6E8F8A', { flat: true }) + rect(wx, -412, 110, 126, BG.window, { flat: true }) + box(wx, -412, 110, 126, 6) + line([[wx + 55, -412], [wx + 55, -286]], 7, 2.6) + line([[wx, -349], [wx + 110, -349]], 8, 2.6);
  s += rect(cx - 62, -396, 124, 14, '#FBF8F2', { flat: true }) + rect(cx - 56, -386, 112, 266, '#FBF8F2', { flat: true }) + box(cx - 56, -386, 112, 266, 9) +
    rect(cx - 42, -372, 84, 252, '#2F6B6B', { flat: true }) + box(cx - 42, -372, 84, 252, 10) + `<circle cx="${cx + 28}" cy="-240" r="6" fill="#F0D37A" stroke="${BG.ink}" stroke-width="2.4"/>`;
  s += rect(cx - 74, -122, 148, 22, BG.walk, { flat: true }) + box(cx - 74, -122, 148, 22, 11) + rect(cx - 90, -100, 180, 22, BG.walk, { flat: true }) + box(cx - 90, -100, 180, 22, 12);
  s += blob([[cx - 80, -78], [cx + 80, -78], [cx + 130, y1], [cx - 130, y1]], BG.path, { flat: true }) + line([[cx - 80, -78], [cx - 130, y1]], 13, 2.4) + line([[cx + 80, -78], [cx + 130, y1]], 14, 2.4);
  return s;
}

const SIDING = '#EFD9A7', TRIM = '#FBF8F2', ROOFRED = '#A4574A';
function siding(x0, x1, top, base) {
  let s = rect(x0, top, x1 - x0, base - top, SIDING, { flat: true });
  for (let y = top + 30; y < base; y += 32) s += line([[x0, y], [x1, y]], y, 1.6);
  return s;
}
function houseWindow(x, y, w, h) {
  return rect(x - 16, y, w + 32, h, '#6E8F8A', { flat: true }) + rect(x, y, w, h, BG.window, { flat: true }) + box(x, y, w, h, 6) +
    line([[x + w / 2, y], [x + w / 2, y + h]], 7, 2.6) + line([[x, y + h / 2], [x + w, y + h / 2]], 8, 2.6);
}
function houseDoor(cx, base, k = 1) {
  const s = rect(cx - 56, base - 266, 112, 266, TRIM, { flat: true }) + box(cx - 56, base - 266, 112, 266, 9) +
    rect(cx - 42, base - 252, 84, 252, '#2F6B6B', { flat: true }) + box(cx - 42, base - 252, 84, 252, 10) +
    `<circle cx="${cx + 28}" cy="${base - 120}" r="6" fill="#F0D37A" stroke="${BG.ink}" stroke-width="2.4"/>`;
  return k === 1 ? s : `<g transform="translate(${cx} ${base}) scale(${k}) translate(${-cx} ${-base})">${s}</g>`;
}

// The same house from the side with the garage: the big door is rolled up, tools on the dark back wall, a driveway.
function yardGarage([x0, y0, x1, y1]) {
  const w = x1 - x0, base = -120, gx = x0 + 34, gw = 350, gt = -430;
  let s = rect(x0, y0, w, y1 - y0, BG.sky, { flat: true });
  s += rect(x0, base, w, y1 - base, BG.grass, { flat: true }) + line([[x0, base], [x1, base]], 4);
  s += siding(x0 + 8, x1 - 24, -490, base) + line([[x1 - 24, -490], [x1 - 24, base]], 2);
  const roof = [[x0 - 20, -486], [x0 + 60, -616], [x1 - 80, -616], [x1 - 2, -486]];
  s += blob(roof, ROOFRED, { flat: true }) + line([...roof, roof[0]], 3, 4);
  s += rect(gx - 14, gt - 14, gw + 28, base - gt + 14, TRIM, { flat: true }) + box(gx - 14, gt - 14, gw + 28, base - gt + 14, 5);
  s += rect(gx, gt, gw, base - gt, '#6B655E', { flat: true }) + box(gx, gt, gw, base - gt, 6);
  s += rect(gx, gt, gw, 44, '#E9E6DF', { flat: true }) + line([[gx, gt + 22], [gx + gw, gt + 22]], 7, 2.4) + line([[gx, gt + 44], [gx + gw, gt + 44]], 8);   // the rolled-up door
  s += rect(gx + 200, -300, 130, 10, '#A08A74', { flat: true });                                    // a shelf with cans and a box
  s += rect(gx + 212, -334, 26, 34, '#93A5A3', { flat: true }) + rect(gx + 244, -334, 26, 34, '#A99C8B', { flat: true }) + rect(gx + 278, -340, 44, 40, '#B9A07E', { flat: true });
  s += houseWindow(x1 - 168, -400, 100, 120);
  s += blob([[gx - 6, base], [gx + gw + 6, base], [gx + gw + 80, y1], [x0, y1], [x0, base]], BG.walk, { flat: true }) + line([[gx + gw + 6, base], [gx + gw + 80, y1]], 9, 2.6);
  return s;
}

// On the porch: grey-painted boards underfoot, the front door and a window close behind, white posts and the roof edge, lawn past the rail.
function yardPorch([x0, y0, x1, y1]) {
  const w = x1 - x0, base = -90, cx = x1 - 160;
  let s = siding(x0, x1, y0 + 60, base);
  s += houseWindow(x0 + 120, -470, 140, 180) + houseDoor(cx, base, 1.55);
  s += rect(x0, base, w, y1 - base, '#A7B0B3', { flat: true }) + line([[x0, base], [x1, base]], 4);
  for (let x = x0 - 60, i = 0; x < x1 + 120; x += 62, i++) s += line([[x, base], [x + (x - (x0 + x1) / 2) * 0.22, y1]], i, 2.2);
  s += rect(x0, y0, w, 62, ROOFRED, { flat: true }) + rect(x0, y0 + 62, w, 26, TRIM, { flat: true }) + line([[x0, y0 + 62], [x1, y0 + 62]], 5) + line([[x0, y0 + 88], [x1, y0 + 88]], 6);
  for (const px of [x0 + 22, x1 - 48]) s += rect(px, y0 + 88, 26, base - y0 - 70, TRIM, { flat: true }) + box(px, y0 + 88, 26, base - y0 - 70, px);
  return s;
}

// ---- s5-1 "The storm"
const NIGHT = { sky: '#2B3452', skyLow: '#364062', rain: '#8E9CC0', bolt: '#F4E7A6', dark: '#2E3A57', grass: '#3D4A45' };
const LIT = '#F7E6B8', DAY = BG.wall;
function rain(x, y, w, h, seed = 1) {
  let s = '';
  for (let i = 0; i < Math.floor(w * h / 1400); i++) {
    const rx = x + ((i * 97 + seed * 31) % w), ry = y + ((i * 53 + seed * 17) % Math.max(1, h - 30));
    s += `<path d="M${rx},${ry} l-8,26" stroke="${NIGHT.rain}" stroke-width="3" stroke-linecap="round"/>`;
  }
  return s;
}
export const bolt = (x, y, k = 1) => `<path d="M${x},${y} l${-40 * k},${110 * k} l${34 * k},${-6 * k} l${-30 * k},${100 * k} l${80 * k},${-130 * k} l${-36 * k},${6 * k} l${30 * k},${-80 * k}Z" fill="${NIGHT.bolt}" stroke="${BG.ink}" stroke-width="3"/>`;

// Cut-away house, two floors. Ground floor: floor y 0, ceiling -560. Upper floor: floor y -600,
// ceiling -1160. Stairs inside on the right link them. desc: { time: 'day'|'night', storm: bool,
// lights: { up: 'on'|'off', down: 'on'|'off' } }. The darkness of an unlit floor is the overlay
// (drawn over the people too), so a dark floor reads as dark in greyscale.
const HOUSE = { x0: -250, x1: 910, rooms: { down: [0, -560], up: [-600, -1160] } };
function roomFill(desc, floor) {
  if (desc.time !== 'night') return DAY;
  return desc.lights?.[floor] === 'on' ? LIT : NIGHT.dark;
}
export function houseCutaway([x0, y0, x1, y1], desc = {}) {
  const night = desc.time === 'night', w = x1 - x0;
  const { x0: hx0, x1: hx1 } = HOUSE;
  let s = rect(x0, y0, w, y1 - y0, night ? NIGHT.sky : BG.sky, { flat: true });
  if (!night) s += halftone(x0, y0, w, 300);
  if (night && desc.storm) s += rain(x0, y0, w, y1 - y0 - 40, 3);      // the house fills the frame: rain shows on the windows
  s += rect(x0, -10, w, y1 + 10, night ? NIGHT.grass : BG.grass, { flat: true });
  // shell: blue siding, slate roof
  const SID = night ? '#56698A' : '#93A8C2', ROOF = night ? '#3B4150' : '#6E7686';
  s += blob([[hx0 - 60, -1180], [(hx0 + hx1) / 2, -1320], [hx1 + 60, -1180]], ROOF, { flat: true }) +
    line([[hx0 - 60, -1180], [(hx0 + hx1) / 2, -1320], [hx1 + 60, -1180], [hx0 - 60, -1180]], 1, 4);
  s += rect(hx0 - 30, -1180, hx1 - hx0 + 60, 1180, SID, { flat: true });
  for (const [f, [fy, cy]] of Object.entries(HOUSE.rooms)) {
    const fill = roomFill(desc, f);
    s += rect(hx0, cy, hx1 - hx0, fy - cy, fill, { flat: true });
    // window on the back wall (shows the sky outside)
    const wx = 540, wy = cy + 90, ww = 160, wh = 150;
    s += rect(wx, wy, ww, wh, night ? NIGHT.skyLow : '#CFE0EC', { flat: true }) + (night && desc.storm ? rain(wx + 4, wy + 4, ww - 8, wh - 8, f === 'up' ? 5 : 9) : '') +
      box(wx, wy, ww, wh, 2) + line([[wx + ww / 2, wy], [wx + ww / 2, wy + wh]], 3) + line([[wx, wy + wh / 2], [wx + ww, wy + wh / 2]], 4);
    // ceiling lamp: lit bulb with a glow, or a dark bulb
    const lx = f === 'up' ? 420 : 470, on = night && desc.lights?.[f] === 'on';
    s += line([[lx, cy], [lx, cy + 60]], 5, 3);
    if (on) s += `<circle cx="${lx}" cy="${cy + 84}" r="70" fill="#FFF4C8" opacity=".8"/>`;
    s += blob([[lx - 40, cy + 84], [lx - 26, cy + 58], [lx + 26, cy + 58], [lx + 40, cy + 84]], night ? (on ? '#F2C55C' : '#5A6070') : '#C9BBA6', { flat: true }) +
      line([[lx - 40, cy + 84], [lx - 26, cy + 58], [lx + 26, cy + 58], [lx + 40, cy + 84], [lx - 40, cy + 84]], 6, 3);
    s += line([[hx0, fy], [hx1, fy]], 7, 3.4);
  }
  if (desc.clock) s += wallClock(-150, -430);
  // floor slab between the storeys, outer walls
  s += rect(hx0 - 30, -600, hx1 - hx0 + 60, 40, '#8C7A68', { flat: true }) + line([[hx0 - 30, -600], [hx1 + 30, -600]], 8, 3.6) + line([[hx0 - 30, -560], [hx1 + 30, -560]], 9, 3.6);
  s += rect(hx0 - 30, -1180, 30, 1180, SID, { flat: true }) + rect(hx1, -1180, 30, 1180, SID, { flat: true });
  s += line([[hx0 - 30, 0], [hx0 - 30, -1180], [hx1 + 30, -1180], [hx1 + 30, 0]], 10, 4.4) + line([[hx0, -1160], [hx0, 0]], 11) + line([[hx1, -1160], [hx1, 0]], 12);
  // stairs on the right: from the ground floor up through a gap in the slab
  const sx0 = 740, steps = 9, sw = (hx1 - sx0) / steps, sh = 600 / steps;
  let st = [[hx1, 0], [sx0, 0]];
  for (let i = 0; i < steps; i++) st.push([sx0 + i * sw, -(i + 1) * sh], [sx0 + (i + 1) * sw, -(i + 1) * sh]);
  s += blob(st, '#B59C82', { flat: true }) + line(st, 13, 3.4);
  s += line([[sx0 + 10, -120], [hx1 - 10, -700]], 14, 4);       // handrail
  s += rect(x0, -10, w, 10, night ? '#2C3530' : '#9FA88C', { flat: true });
  return s;
}
houseCutaway.overlay = ([x0, y0, x1, y1], desc = {}) => {
  if (desc.time !== 'night') return '';
  let s = '';
  for (const [f, [fy, cy]] of Object.entries(HOUSE.rooms))
    if (desc.lights?.[f] !== 'on') s += `<rect x="${HOUSE.x0}" y="${cy}" width="${HOUSE.x1 - HOUSE.x0}" height="${fy - cy}" fill="#1B2238" opacity=".5"/>`;
  // the floor between the storeys stays strong in the dark (where everyone stands must be clear)
  if (s) s += rect(HOUSE.x0 - 30, -600, HOUSE.x1 - HOUSE.x0 + 60, 40, '#A08A74', { flat: true }) +
    stroke([[HOUSE.x0 - 30, -600], [HOUSE.x1 + 30, -600]], 5, { seed: 8, colour: '#000', over: 2 }) +
    stroke([[HOUSE.x0 - 30, -560], [HOUSE.x1 + 30, -560]], 5, { seed: 9, colour: '#000', over: 2 });
  return s;
};
function wallClock(cx, cy, r = 44) {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#FBF8F2" stroke="${BG.ink}" stroke-width="4"/>` +
    line([[cx, cy], [cx, cy - r * 0.72]], 1, 4) + line([[cx, cy], [cx - r * 0.55, cy]], 2, 4);
}

// Ray's front door from the hallway at night (no electric light): dim walls, the door open.
export function doorway([x0, y0, x1, y1], desc = {}) {
  const w = x1 - x0;
  let s = rect(x0, y0, w, y1 - y0, '#4A5470', { flat: true });
  s += rect(x0, -70, w, y1 + 70, '#3E4559', { flat: true }) + line([[x0, -70], [x1, -70]], 1);
  // the door frame on the right; the door swung open into the room
  const dx = 400, dw = 300;
  s += rect(dx, -660, dw, 600, '#2B3048', { flat: true });
  s += rect(dx - 24, -684, dw + 48, 24, '#8C7A68', { flat: true }) + rect(dx - 24, -660, 24, 600, '#8C7A68', { flat: true }) + rect(dx + dw, -660, 24, 600, '#8C7A68', { flat: true });
  s += box(dx - 24, -684, dw + 48, 624, 2);
  s += blob([[dx + dw + 24, -660], [dx + dw + 120, -700], [dx + dw + 120, -20], [dx + dw + 24, -60]], '#8C9DB5', { flat: true }) +
    line([[dx + dw + 24, -660], [dx + dw + 120, -700], [dx + dw + 120, -20], [dx + dw + 24, -60]], 3);
  s += `<circle cx="${dx + dw + 104}" cy="-340" r="9" fill="#D9C27A" stroke="${BG.ink}" stroke-width="3"/>`;
  // hallway: a framed picture on the left wall
  s += rect(-60, -560, 150, 110, '#6B7690', { flat: true }) + box(-60, -560, 150, 110, 4);
  return s;
}

// s5-3 "The boiler": Joe's basement. Concrete-block wall, a small high window, pipes along the
// ceiling, a concrete floor. Only light warm greys, so the boiler and Joe stand out.
const BASE = { wall: '#E6E1D8', block: '#D6D0C5', floor: '#CFCAC1', floorLine: '#BDB7AC', pipe: '#C4BFB6', sky: '#DCE6EC' };
export function basement([x0, y0, x1, y1]) {
  const w = x1 - x0;
  let s = rect(x0, y0, w, y1 - y0, BASE.wall, { flat: true });
  for (let y = -600, row = 0; y < -70; y += 66, row++) {           // block courses
    s += stroke([[x0, y], [x1, y]], 2, { seed: row, colour: BASE.block });
    for (let x = x0 + (row % 2 ? 70 : 0); x < x1; x += 140) s += stroke([[x, y], [x, y + 66]], 2, { seed: x + row, colour: BASE.block });
  }
  s += rect(60, -560, 170, 80, BASE.sky, { flat: true }) + box(60, -560, 170, 80, 1) + line([[145, -560], [145, -480]], 2);   // high window
  s += rect(x0, y0, w, 30, BASE.pipe, { flat: true }) + line([[x0, y0 + 30], [x1, y0 + 30]], 3);                         // ceiling joist
  s += rect(x0, -70, w, y1 + 70, BASE.floor, { flat: true }) + line([[x0, -70], [x1, -70]], 4);
  for (let x = x0 + 40; x < x1; x += 200) s += stroke([[x, -68], [x - 30, y1]], 2, { seed: x, colour: BASE.floorLine });
  return s;
}

// Ray's living room in the morning: sun through the window, plain wall, floor.
export function livingroom([x0, y0, x1, y1], desc = {}) {
  const w = x1 - x0;
  const night = desc.time === 'night';     // night: dark sky with a moon instead of the sun
  let s = rect(x0, y0, w, y1 - y0, BG.wall, { flat: true }) + halftone(x0, y0, w, 200, BG.tile);
  s += rect(360, -600, 220, 200, night ? NIGHT.sky : '#CFE0EC', { flat: true }) +
    (night ? `<circle cx="520" cy="-550" r="22" fill="#E9E4D4"/>` : `<circle cx="520" cy="-550" r="30" fill="#F7E3A1"/>`) +
    box(360, -600, 220, 200, 1) + line([[470, -600], [470, -400]], 2) + line([[360, -500], [580, -500]], 3);
  s += blob([[330, -620], [370, -620], [376, -380], [336, -380]], '#D8C9B4', { flat: true }) + blob([[570, -620], [610, -620], [604, -380], [564, -380]], '#D8C9B4', { flat: true });
  s += rect(x0, -60, w, y1 + 60, BG.floor, { flat: true }) + line([[x0, -60], [x1, -60]], 4);
  s += rect(60, -560, 150, 110, BG.cabinet, { flat: true }) + box(60, -560, 150, 110, 5);
  return s;
}

// s5-4 / s5-5 gym: a mirror wall (pale panels with a shine), a rubber floor with tile seams,
// two pale lane lines on the floor (the sled track). Low contrast, so machines and people stand out.
const GYMC = { wall: '#E9E5DE', mirror: '#DCE5EA', shine: '#EEF3F5', trim: '#C9C3B9', floor: '#C4C0B9', tile: '#B6B2AB', lane: '#E4E1DB' };
export function gym([x0, y0, x1, y1]) {
  const w = x1 - x0;
  let s = rect(x0, y0, w, y1 - y0, GYMC.wall, { flat: true });
  for (let x = x0 + 30; x < x1 - 60; x += 200) {                  // mirror panels
    s += rect(x, -600, 180, 470, GYMC.mirror, { flat: true }) + box(x, -600, 180, 470, x);
    s += stroke([[x + 30, -300], [x + 110, -560]], 10, { seed: x, colour: GYMC.shine }) + stroke([[x + 70, -260], [x + 130, -450]], 6, { seed: x + 1, colour: GYMC.shine });
  }
  s += rect(x0, -130, w, 60, GYMC.trim, { flat: true }) + line([[x0, -130], [x1, -130]], 3);
  s += rect(x0, -70, w, y1 + 70, GYMC.floor, { flat: true }) + line([[x0, -70], [x1, -70]], 4);
  for (let x = x0 + 60; x < x1; x += 160) s += stroke([[x, -68], [x - 40, y1]], 2, { seed: x, colour: GYMC.tile });
  s += stroke([[x0, -40], [x1, -40]], 6, { seed: 3, colour: GYMC.lane }) + stroke([[x0, 26], [x1, 26]], 6, { seed: 4, colour: GYMC.lane });
  return s;
}

// Flat shape with straight edges (line() would round the corners of a closed outline).
const poly = (pts, fill) => `<path d="M${pts.join('L')}Z" fill="${fill}" stroke="${BG.ink}" stroke-width="${W}" stroke-linejoin="round"/>`;

// Outside a small-town church: a plain gabled front with a steeple (small cross), one arched window
// on the left and arched double doors on the right up wide stone steps, so both show beside a person.
export function church([x0, y0, x1, y1]) {
  const w = x1 - x0;
  let s = rect(x0, y0, w, y1 - y0, BG.sky, { flat: true }) + halftone(x0, y0, w, 240);
  const base = -130;
  // lawn
  s += rect(x0, -150, w, y1 + 150, BG.grass, { flat: true }) + line([[x0, -150], [x1, -152]], 2);
  // steeple on the left: tower, pointed spire, small cross
  const tx = x0 + 24, tw = 104, mx = tx + tw / 2;
  s += rect(tx, -500, tw, 500 + base, BG.houseB, { flat: true }) + line([[tx, base], [tx, -500]], 3) + line([[tx + tw, base], [tx + tw, -500]], 4);
  const spire = [[tx - 10, -500], [mx, -604], [tx + tw + 10, -500]];
  s += poly(spire, BG.roof, 5);
  s += line([[mx, -604], [mx, -634]], 6, 3.6) + line([[mx - 10, -623], [mx + 10, -623]], 7, 3.6);
  s += rect(mx - 17, -472, 34, 50, BG.window, { flat: true }) + box(mx - 17, -472, 34, 50, 8);
  // front of the church with its gable
  const hx = tx + tw, hw = x1 - 20 - hx, top = -450;
  const gable = [[hx - 4, top], [hx + hw / 2, -590], [hx + hw + 16, top]];
  s += rect(hx, top, hw, base - top, BG.houseA, { flat: true }) + fillD('M' + gable.join('L') + 'Z', BG.houseA, { flat: true }) +
    line([gable[0], gable[1]], 9, 6) + line([gable[1], gable[2]], 25, 6) + line([[hx, top], [hx, base]], 10) + line([[hx + hw, top], [hx + hw, base]], 11) + line([[x0, base], [x1, base]], 12);
  // an arched opening: straight sides and a half round top
  const arch = (cx, y, r, bottom) => {
    const pts = [[cx - r, bottom]];
    for (let i = 0; i <= 8; i++) pts.push([cx - r * Math.cos(Math.PI * i / 8), y - r * Math.sin(Math.PI * i / 8)]);
    pts.push([cx + r, bottom]);
    return pts;
  };
  // arched window
  const wx = hx + 70;
  s += poly(arch(wx, -350, 48, -220), BG.window) + line([[wx, -398], [wx, -220]], 14, 2.6) + line([[wx - 48, -310], [wx + 48, -310]], 15, 2.6);
  // double doors
  const dx = x1 - 140;
  s += poly(arch(dx, -310, 78, base), BG.door) + line([[dx, -388], [dx, base]], 17) + line([[dx - 78, -310], [dx + 78, -310]], 18, 2.6) +
    `<circle cx="${dx - 14}" cy="-225" r="5" fill="${BG.ink}"/><circle cx="${dx + 14}" cy="-225" r="5" fill="${BG.ink}"/>`;
  // wide stone steps and the path
  for (let i = 0; i < 3; i++) {
    const sx = dx - 100 - i * 22, sw = 200 + i * 44, y = base + i * 30;
    s += rect(sx, y, sw, 30, i % 2 ? BG.pathEdge : BG.path, { flat: true }) + box(sx, y, sw, 30, 19 + i);
  }
  s += rect(x0, -40, w, y1 + 40, BG.walk, { flat: true }) + line([[x0, -40], [x1, -40]], 24);
  return s;
}

// Church hall inside: plain wall, two tall windows, a long table with a cloth along the back,
// a coffee urn at one end and cups at the other (the ends stay clear of a person in the middle).
export function hall([x0, y0, x1, y1]) {
  const w = x1 - x0;
  let s = rect(x0, y0, w, y1 - y0, BG.wall, { flat: true });
  for (const [i, wx] of [[0, x0 + 52], [1, x1 - 162]]) {
    s += rect(wx, -590, 110, 280, BG.window, { flat: true }) + box(wx, -590, 110, 280, i * 4 + 1) +
      line([[wx + 55, -590], [wx + 55, -310]], i + 9, 2.6) + line([[wx, -497], [wx + 110, -497]], i + 11, 2.6) +
      line([[wx, -404], [wx + 110, -404]], i + 13, 2.6) + rect(wx - 10, -310, 130, 12, BG.shelf, { flat: true }) + line([[wx - 10, -298], [wx + 120, -298]], i + 15);
  }
  s += rect(x0, -90, w, y1 + 90, BG.floor, { flat: true }) + line([[x0, -90], [x1, -90]], 17);
  // small plain wooden cross, off-centre so a person in the middle leaves it clear
  const cx = x0 + 204;
  s += poly([[cx - 8, -530], [cx + 8, -530], [cx + 8, -505], [cx + 28, -505], [cx + 28, -489], [cx + 8, -489], [cx + 8, -430], [cx - 8, -430], [cx - 8, -489], [cx - 28, -489], [cx - 28, -505], [cx - 8, -505]], BG.door);
  // long table: top and a hanging cloth
  const tx = x0 + 20, tw = w - 40;
  s += rect(tx, -200, tw, 130, BG.path, { flat: true }) + box(tx, -200, tw, 130, 18) +
    rect(tx - 6, -214, tw + 12, 16, BG.counter, { flat: true }) + box(tx - 6, -214, tw + 12, 16, 22);
  for (let x = tx + 80; x < tx + tw - 30; x += 110) s += line([[x, -196], [x - 4, -76]], x, 2);
  // coffee urn (right)
  const ux = x1 - 112;
  s += rect(ux - 38, -322, 76, 96, BG.shelf, { flat: true }) + box(ux - 38, -322, 76, 96, 26) +
    rect(ux - 26, -226, 52, 12, BG.roof, { flat: true }) + box(ux - 26, -226, 52, 12, 30) +
    blob([[ux - 42, -322], [ux - 24, -346], [ux + 24, -346], [ux + 42, -322]], BG.roof, { flat: true }) +
    line([[ux - 42, -322], [ux - 24, -346], [ux + 24, -346], [ux + 42, -322], [ux - 42, -322]], 34) +
    line([[ux, -346], [ux, -360]], 35, 6) + line([[ux - 38, -258], [ux - 58, -258], [ux - 58, -244]], 36, 5);
  // cups (left)
  for (const [i, cx] of [70, 122, 174].entries()) {
    const x = x0 + cx;
    s += rect(x - 16, -248, 32, 34, BG.window, { flat: true }) + box(x - 16, -248, 32, 34, 40 + i * 4) +
      line([[x + 16, -240], [x + 27, -236], [x + 25, -226], [x + 16, -224]], 52 + i, 2.8);
  }
  return s;
}

export const BACKGROUNDS = { park, street, kitchen, store, hardware, storefront, yard, house: houseCutaway, doorway, livingroom, basement, gym, church, hall };
