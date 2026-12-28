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
  const w = x1 - x0;
  let s = rect(x0, y0, w, y1 - y0, BG.sky, { flat: true }) + halftone(x0, y0, w, 260);
  s += tree(110, -360, 86, 1) + tree(352, -392, 100, 4) + tree(580, -340, 78, 7);
  s += rect(x0, -240, w, y1 + 240, BG.grass, { flat: true }) + line([[x0, -238], [200, -244], [420, -236], [x1, -242]], 2);
  s += rect(x0, -64, w, y1 + 64, BG.path, { flat: true });
  s += line([[x0, -64], [300, -60], [x1, -66]], 3) + line([[x0, y1 - 4], [x1, y1 - 6]], 5);
  for (const [x, y] of [[60, -150], [250, -120], [470, -170], [590, -110], [150, -200]])
    s += line([[x, y], [x - 4, y - 14]], x, 2.4) + line([[x + 7, y], [x + 8, y - 16]], x + 1, 2.4);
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

export function street([x0, y0, x1, y1]) {
  const w = x1 - x0;
  let s = rect(x0, y0, w, y1 - y0, BG.sky, { flat: true }) + halftone(x0, y0, w, 240);
  s += house(x0 - 10, 220, -400, 90, BG.houseA, 1) + house(x0 + 222, 200, -430, 0, BG.houseB, 11) + house(x0 + 434, 210, -390, 80, BG.houseC, 21);
  s += rect(x0, -92, w, 100, BG.walk, { flat: true }) + line([[x0, -92], [x1, -92]], 4);
  for (let x = x0 + 70; x < x1; x += 150) s += line([[x, -90], [x - 16, 6]], x, 2.4);
  s += rect(x0, 6, w, 8, BG.curb, { flat: true }) + rect(x0, 14, w, y1 - 14, BG.road, { flat: true }) +
    line([[x0, 6], [x1, 6]], 6) + line([[x0, 14], [x1, 14]], 7, 2.6);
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
  s += rect(x0, -236, w, 16, BG.counter, { flat: true }) + rect(x0, -220, w, 150, BG.cabinet, { dx: 0, dy: -8 }) +
    line([[x0, -236], [x1, -236]], 9) + line([[x0, -220], [x1, -220]], 10);
  for (let x = x0 + 100; x < x1; x += 150) s += line([[x, -220], [x, -72]], x) + line([[x - 18, -190], [x - 18, -170]], x + 1, 4);
  s += rect(x0, -70, w, y1 + 70, BG.floor, { flat: true }) + line([[x0, -70], [x1, -70]], 11);
  return s;
}

export function store([x0, y0, x1, y1]) {
  const w = x1 - x0;
  let s = rect(x0, y0, w, y1 - y0, BG.wall, { flat: true }) + halftone(x0, y0, w, 180, BG.tile);
  const goods = [BG.houseA, BG.houseB, BG.shelf, BG.houseC, BG.door];
  for (const [k, y] of [[0, -470], [1, -360]]) {
    s += rect(x0, y, w, 12, BG.shelf, { flat: true }) + line([[x0, y], [x1, y]], k + 1);
    for (let x = x0 + 20, i = k; x < x1 - 40; x += 62, i++) {
      const h = 50 + (i * 17) % 30, bw = 40;
      s += rect(x, y - h, bw, h, goods[i % goods.length], { flat: true }) + box(x, y - h, bw, h, i);
    }
  }
  // counter on the left with a till
  s += rect(x0, -250, 300, 180, BG.counter, { dx: 0, dy: -8 }) + box(x0, -250, 300, 180, 3) +
    rect(x0 + 40, -312, 90, 62, BG.shelf, { flat: true }) + box(x0 + 40, -312, 90, 62, 5);
  s += rect(x0, -70, w, y1 + 70, BG.floor, { flat: true }) + line([[x0, -70], [x1, -70]], 11);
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

// Sidewalk with a hardware shop front on the right: big window, door, awning, and a
// hanging sign with a hammer icon (no words). People walk on the sidewalk at y = 0.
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
  // shop window with tools on display (in figure colours: this is the shop's identity)
  const wx = sx + 24, wy = top + 100, ww = 210, wh = 200;
  s += rect(wx, wy, ww, wh, '#F6F2EA', { flat: true }) + box(wx, wy, ww, wh, 7) + rect(wx + 8, wy + 150, ww - 16, 10, BG.shelf, { flat: true });
  const tool = (d, fill) => `<path d="${d}" fill="${fill}" stroke="#2E2A27" stroke-width="3.4" stroke-linejoin="round"/>`;
  const db = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">` + tool('M-30,-5 h60 v10 h-60z', '#9AA1A8') +
    tool('M-44,-20 h16 v40 h-16z', '#5E656D') + tool('M28,-20 h16 v40 h-16z', '#5E656D') + '</g>';   // dumbbell icon (shop: 'gym')
  if (desc.shop === 'gym') s += db(wx + 60, wy + 130) + db(wx + 150, wy + 130) + db(wx + 105, wy + 70, 1.2);
  else {
    s += tool(`M${wx + 30},${wy + 150} l6,-70 l10,0 l6,70z`, '#B08A68') + tool(`M${wx + 18},${wy + 60} h44 v22 h-44z`, '#7D848C');   // hammer
    s += tool(`M${wx + 92},${wy + 150} l4,-74 l10,0 l4,74z`, '#7D848C') +
      tool(`M${wx + 84},${wy + 58} q17,-18 34,0 l-8,10 h-18 l-8,-10z`, '#7D848C');                                             // wrench
    s += tool(`M${wx + 140},${wy + 150} l0,-60 l50,-12 l0,72z`, '#9AA1A8') + tool(`M${wx + 132},${wy + 72} h22 v36 h-22z`, '#B08A68');  // saw
  }
  const dx = wx + ww + 24;
  if (dx + 70 < x1) s += rect(dx, base - 170, 70, 170, BG.door, { flat: true }) + box(dx, base - 170, 70, 170, 9) +
    `<circle cx="${dx + 58}" cy="${base - 84}" r="4" fill="${BG.ink}"/>`;
  // big hanging sign: crossed hammer and wrench (no words)
  const hx = sx + 40, hy = top - 150, hw = 200, hh = 120;
  s += line([[hx + 40, top - 14], [hx + 40, hy + hh]], 12, 3) + line([[hx + hw - 40, top - 14], [hx + hw - 40, hy + hh]], 13, 3) +
    rect(hx, hy, hw, hh, '#F6F2EA', { flat: true }) + box(hx, hy, hw, hh, 14) + box(hx + 8, hy + 8, hw - 16, hh - 16, 15);
  const cx = hx + hw / 2, cy = hy + hh / 2;
  if (desc.shop === 'gym') s += db(cx, cy, 1.5);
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
export function yard([x0, y0, x1, y1]) {
  const w = x1 - x0;
  let s = rect(x0, y0, w, y1 - y0, BG.sky, { flat: true }) + halftone(x0, y0, w, 240);
  s += tree(x1 - 100, -420, 90, 3);
  // lawn first, the house stands on it
  s += rect(x0, -250, w, y1 + 250, BG.grass, { flat: true }) + line([[x0, -250], [x1, -252]], 4);
  // fence (back right)
  const hx = x0 + 290;
  s += rect(hx, -312, x1 - hx, 12, '#FBF8F2', { flat: true }) + rect(hx, -276, x1 - hx, 12, '#FBF8F2', { flat: true });
  for (let x = hx + 16; x < x1; x += 34) {
    s += `<path d="M${x},-252 v-86 l10,-14 l10,14 v86z" fill="#FBF8F2"/>`;
    s += line([[x, -252], [x, -338], [x + 10, -352], [x + 20, -338], [x + 20, -252]], x, 2.6);
  }
  s += line([[hx, -312], [x1, -312]], 5, 2.4) + line([[hx, -264], [x1, -264]], 6, 2.4);
  // house front: siding, roof, windows, door
  const hw = x0 + 270;
  s += rect(x0 - 10, -600, hw - x0 + 10, 350, BG.houseA, { dx: 0, dy: -10 }) + line([[hw, -600], [hw, -252]], 1);
  for (let y = -580; y < -260; y += 34) s += line([[x0, y], [hw, y]], y, 1.8);
  s += blob([[x0 - 14, -596], [hw + 26, -596], [hw + 4, -640], [x0 - 14, -640]], BG.roof, { flat: true }) + line([[x0 - 14, -596], [hw + 26, -596]], 2);
  const win = wx => rect(wx, -520, 62, 80, BG.window, { flat: true }) + box(wx, -520, 62, 80, 3) + line([[wx + 31, -518], [wx + 31, -440]], 4, 2.4);
  s += win(x0 + 28) + win(hw - 92);
  const dx = x0 + 104;
  s += rect(dx, -392, 62, 142, BG.door, { flat: true }) + box(dx, -392, 62, 142, 7) + `<circle cx="${dx + 50}" cy="-320" r="4" fill="${BG.ink}"/>` +
    rect(dx + 12, -376, 38, 40, BG.window, { flat: true }) + box(dx + 12, -376, 38, 40, 9);
  // porch: deck, roof, posts, railing, steps
  s += rect(x0 - 10, -250, hw - x0 + 24, 52, BG.pathEdge, { flat: true }) + line([[x0 - 10, -198], [hw + 14, -198]], 5) +
    rect(x0 - 10, -250, hw - x0 + 24, 6, BG.path, { flat: true });
  s += rect(x0 - 14, -452, hw - x0 + 34, 20, BG.roof, { flat: true }) + line([[x0 - 14, -432], [hw + 20, -432]], 6) + line([[x0 - 14, -452], [hw + 20, -452]], 8);
  for (const px of [x0 + 10, hw - 6]) s += rect(px - 8, -432, 16, 234, BG.houseC, { flat: true }) + line([[px - 8, -432], [px - 8, -200]], px, 2.6) + line([[px + 8, -432], [px + 8, -200]], px + 1, 2.6);
  for (const [a, b] of [[x0 + 18, dx - 14], [dx + 78, hw - 14]]) {
    s += line([[a, -300], [b, -300]], a, 4) + line([[a, -222], [b, -222]], a + 2, 4);
    for (let x = a + 8; x < b; x += 16) s += line([[x, -300], [x, -222]], x, 2.4);
  }
  s += rect(dx - 6, -198, 74, 20, BG.path, { flat: true }) + box(dx - 6, -198, 74, 20, 11) +
    rect(dx - 18, -178, 98, 20, BG.path, { flat: true }) + box(dx - 18, -178, 98, 20, 12);
  // walkway across the lawn
  s += blob([[dx - 18, -158], [dx + 80, -158], [dx + 150, y1], [dx - 100, y1]], BG.path, { flat: true }) +
    line([[dx - 18, -158], [dx - 100, y1]], 13, 2.4) + line([[dx + 80, -158], [dx + 150, y1]], 14, 2.4);
  for (const [x, y] of [[420, -150], [520, -110], [620, -170], [380, -60], [40, -100]])
    s += line([[x, y], [x - 4, y - 14]], x, 2.4) + line([[x + 7, y], [x + 8, y - 16]], x + 1, 2.4);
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
