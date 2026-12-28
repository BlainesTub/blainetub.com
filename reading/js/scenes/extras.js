// Our own drawings in the Open Peeps manner: dog (walking / sitting), lead, hat, scarf,
// bench, plus the brush and shading helpers the backgrounds use. Original work for this
// project (not CC0, not traced). Same canonical scale as assets/peeps/parts.json.
//
// Line quality: Peeps ink is a filled marker shape, about 4 units wide, tapering at the
// ends. `stroke()` builds that: a centreline spline turned into a filled polygon that
// swells slightly, tapers, and (with `over`) overshoots its end like a quick pen line.

import { DOG_COLOURS, shade } from './palette.js';

const INK = '#000';
const r1 = v => Math.round(v * 10) / 10;

// ---------------------------------------------------------------- style context
// Ink mode (default): white fills, black ink (Open Peeps classic).
// Colour mode: setStyle({ colour: true, shade: true, ctx }) where ctx.id() makes unique
// ids and ctx.defs collects <clipPath>/<filter>/<pattern> for the current <svg>.
let S = { colour: false, shade: false, ctx: null };
export function setStyle(s) { S = { colour: false, shade: false, ctx: null, ...s }; }
export const style = () => S;

// ---------------------------------------------------------------- geometry
function spline(pts, closed = false, per = 10) {
  const P = closed ? [pts[pts.length - 1], ...pts, pts[0], pts[1]]
                   : [pts[0], ...pts, pts[pts.length - 1]];
  const out = [];
  for (let i = 1; i < P.length - 2; i++) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(j => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t +
        (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  if (!closed) out.push(pts[pts.length - 1]);
  return out;
}
const poly = (s, close = true) => 'M' + s.map(p => `${r1(p[0])},${r1(p[1])}`).join('L') + (close ? 'Z' : '');
export const shapeD = pts => poly(spline(pts, true));

// A filled area. In colour mode with shading, adds one cel-shadow: the shape in a darker
// tone, with the base colour on top shifted toward the light (upper right) and clipped
// to the shape, so a crescent of shadow shows on the lower-left edges.
export function fillD(d, fill = '#fff', { flat = false, dx = -7, dy = 6 } = {}) {
  if (fill === INK || !S.colour || !S.shade || flat || !S.ctx) return `<path d="${d}" fill="${fill}"/>`;
  const id = S.ctx.id('c');
  S.ctx.defs.push(`<clipPath id="${id}"><path d="${d}"/></clipPath>`);
  return `<path d="${d}" fill="${shade(fill)}"/><g clip-path="url(#${id})"><path d="${d}" fill="${fill}" transform="translate(${-dx} ${-dy})"/></g>`;
}
export function blob(pts, fill = '#fff', opts) { return fillD(shapeD(pts), fill, opts); }

// Marker line. w = full width. taper: share of length used to taper each end.
// over: overshoot both ends along the tangent (loose, hand-drawn joins). colour: ink colour.
export function stroke(pts, w = 4.2, { taper = 0.14, seed = 1, closed = false, over = 0, colour = INK } = {}) {
  let s = spline(pts, closed);
  if (closed) s.push(s[0], s[1]);
  if (over) {
    const ext = (a, b) => { const dx = a[0] - b[0], dy = a[1] - b[1], m = Math.hypot(dx, dy) || 1;
      return [a[0] + dx / m * over, a[1] + dy / m * over]; };
    s = [ext(s[0], s[2]), ...s, ext(s[s.length - 1], s[s.length - 3])];
  }
  const n = s.length;
  const L = [0];
  for (let i = 1; i < n; i++) L.push(L[i - 1] + Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]));
  const tot = L[n - 1] || 1;
  const left = [], right = [];
  for (let i = 0; i < n; i++) {
    const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m;
    const t = L[i] / tot;
    const prof = Math.min(Math.pow(Math.min(t / taper, 1), 0.6), Math.pow(Math.min((1 - t) / taper, 1), 0.6));
    const hw = (w / 2) * Math.max(0.12, prof) * (0.9 + 0.16 * Math.sin(t * 9 + seed));
    left.push([s[i][0] - dy * hw, s[i][1] + dx * hw]);
    right.push([s[i][0] + dy * hw, s[i][1] - dx * hw]);
  }
  return `<path d="${poly([...left, ...right.reverse()])}" fill="${colour}"/>`;
}

// Outline a closed point list in loose segments: breaks at the given indices, each piece
// overshooting a little, like Pablo's quick lines that cross at the corners.
function outline(pts, breaks, w = 4.6, seed = 1) {
  const idx = [...breaks, breaks[0] + pts.length];
  let s = '';
  for (let k = 0; k < breaks.length; k++) {
    const seg = [];
    for (let i = idx[k]; i <= idx[k + 1]; i++) seg.push(pts[i % pts.length]);
    s += stroke(seg, w, { seed: seed + k * 3, over: 3, taper: 0.1 });
  }
  return s;
}

const dot = (x, y, r, c = INK) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const C = () => S.colour ? DOG_COLOURS : { coat: '#fff', patch: INK, collar: INK };

// ---------------------------------------------------------------- dog
// Medium mixed-breed dog, side view facing right, ground at y = 0.
function dogWalk() {
  const c = C();
  const farFront = [[232, -108], [222, -62], [210, -32], [208, -14], [216, -5], [216, 0], [186, 0], [184, -10],
                    [190, -32], [198, -62], [206, -106]];
  const farHind = [[98, -106], [124, -86], [128, -60], [120, -40], [124, -16], [136, -6], [136, 0], [106, 0],
                   [104, -12], [100, -38], [104, -62], [92, -90]];
  const body = [
    [40, -168], [100, -176], [160, -172], [200, -180],                  // 0-3 back
    [216, -200], [226, -232], [242, -252], [268, -256], [286, -246],    // 4-8 neck, skull
    [302, -232], [322, -226], [332, -216], [326, -203], [306, -198],    // 9-13 muzzle, nose
    [280, -195], [258, -188], [246, -172], [244, -146], [240, -118],    // 14-18 jaw, throat, chest
    [246, -84], [252, -50], [256, -26], [266, -12], [284, -6], [285, 0], [250, 0], // 19-25 near front leg
    [240, -18], [234, -50], [224, -84], [212, -102],                    // 26-29 back of front leg
    [180, -106], [130, -102], [100, -106],                              // 30-32 belly
    [104, -82], [92, -58], [70, -40], [58, -16], [64, -6], [64, 0], [30, 0], // 33-39 near hind leg
    [30, -12], [32, -34], [26, -50], [18, -84], [14, -118], [24, -150], // 40-45 hock, buttock, rump
  ];
  const tail = [[42, -162], [18, -184], [4, -212], [6, -238], [20, -216], [32, -194], [52, -172]];
  const ear = [[256, -256], [240, -250], [228, -226], [228, -198], [242, -200], [256, -226], [264, -250]];
  const collar = [[216, -206], [228, -218], [256, -186], [246, -172]];
  const patch = [[30, -156], [60, -172], [104, -176], [112, -156], [92, -140], [50, -134], [28, -140]];
  let s = '';
  s += blob(farFront, shadeIf(c.coat)) + outline(farFront, [0, 5], 4.2, 2);
  s += blob(farHind, shadeIf(c.coat)) + outline(farHind, [0, 6], 4.2, 3);
  s += blob(tail, c.coat) + stroke(tail, 4.2, { seed: 4, over: 2 });
  s += blob(body, c.coat);
  s += blob(patch, c.patch, { flat: true });
  s += outline(body, [0, 6, 16, 25, 32, 39], 4.6, 1);
  s += blob(ear, c.patch, { flat: true }) + (S.colour ? stroke([...ear, ear[0]], 3.4, { seed: 5 }) : '');
  s += blob(collar, c.collar, { flat: true });
  s += dot(282, -232, 5.5);
  s += blob([[322, -230], [333, -224], [334, -212], [324, -210], [318, -220]], INK);   // nose
  s += stroke([[312, -203], [296, -200], [286, -203]], 3.2, { seed: 2 });             // mouth
  s += stroke([[66, -126], [84, -112], [100, -108]], 3.4, { seed: 4 });               // haunch
  s += stroke([[226, -132], [236, -114]], 3.2, { seed: 5 });                           // elbow
  s += stroke([[250, -14], [258, -4]], 2.6, { seed: 1 }) + stroke([[264, -12], [272, -3]], 2.6, { seed: 2 }); // toes
  return s;
}

function dogSit() {
  const c = C();
  const farFront = [[196, -130], [194, -60], [192, -26], [190, -12], [196, -4], [196, 0], [218, 0], [218, -10],
                    [214, -26], [216, -60], [220, -130]];
  const body = [
    [178, -232], [194, -266], [210, -290], [236, -296], [256, -286],    // 0-4 neck back, skull
    [272, -272], [294, -266], [304, -256], [298, -243], [278, -238],    // 5-9 muzzle, nose
    [252, -235], [234, -224], [226, -200], [228, -160], [232, -120],    // 10-14 jaw, throat, chest
    [236, -60], [236, -26], [244, -10], [258, -6], [260, 0], [214, 0],  // 15-20 near front leg
    [212, -24], [210, -60], [208, -84],                                 // 21-23 back of leg
    [196, -62], [186, -26], [196, -10], [200, 0], [130, 0],             // 24-28 haunch, hind paw
    [80, -2], [56, -24], [52, -70], [70, -130], [110, -180], [150, -212], // 29-34 rump, back
  ];
  const tail = [[70, -8], [34, -4], [8, -12], [-4, -26], [10, -28], [36, -20], [62, -24]];
  const ear = [[226, -296], [210, -288], [198, -262], [198, -234], [212, -236], [226, -262], [236, -290]];
  const collar = [[184, -256], [196, -270], [230, -238], [222, -224]];
  const patch = [[72, -128], [108, -176], [150, -210], [168, -186], [140, -150], [96, -118]];
  let s = '';
  s += blob(farFront, shadeIf(c.coat)) + outline(farFront, [0, 5], 4.2, 2);
  s += blob(tail, c.coat) + stroke(tail, 4.2, { seed: 4, over: 2 });
  s += blob(body, c.coat);
  s += blob(patch, c.patch, { flat: true });
  s += outline(body, [0, 9, 20, 28], 4.6, 6);
  s += stroke([[196, -62], [176, -104], [136, -118], [102, -100]], 3.6, { seed: 1, over: 2 });   // thigh
  s += blob(ear, c.patch, { flat: true }) + (S.colour ? stroke([...ear, ear[0]], 3.4, { seed: 5 }) : '');
  s += blob(collar, c.collar, { flat: true });
  s += dot(258, -274, 5.5);
  s += blob([[294, -270], [305, -264], [306, -252], [296, -250], [290, -260]], INK);
  s += stroke([[288, -243], [272, -240], [262, -243]], 3.2, { seed: 2 });
  s += stroke([[238, -12], [244, -3]], 2.6, { seed: 1 }) + stroke([[248, -10], [253, -2]], 2.6, { seed: 2 });
  return s;
}
const shadeIf = col => (S.colour ? shade(col, 0.9) : col);   // far legs a touch darker

export const DOG = {
  walk: { draw: dogWalk, collar: [248, -178], head: { at: [262, -246], scale: 0.72 }, box: [0, -262, 336, 2] },
  sit:  { draw: dogSit,  collar: [224, -230], head: { at: [234, -286], scale: 0.72 }, box: [-6, -300, 308, 2] },
};

// ---------------------------------------------------------------- hat (head frame)
// Brimmed felt hat. Head frame = Open Peeps head origin; skull spans x 10..78, top y ~ 13.
export function hat(colour) {
  const crown = [[16, 32], [14, 8], [22, -8], [48, -12], [72, -8], [82, 6], [82, 32]];
  const band = [[15, 22], [48, 18], [83, 22], [83, 32], [48, 29], [16, 32]];
  const brim = [[-12, 38], [4, 28], [48, 25], [94, 27], [110, 36], [100, 44], [48, 41], [0, 46]];
  return '<g transform="translate(48 40) scale(1.18) translate(-48 -40)">' +
    blob(crown, colour, { dx: -5, dy: 4 }) + blob(band, INK) + blob(brim, colour, { dx: -5, dy: 4 }) +
    stroke(crown.slice(0, 4), 4.4, { seed: 2, over: 2 }) + stroke(crown.slice(3), 4.4, { seed: 5, over: 2 }) +
    stroke(brim.slice(0, 5), 4.4, { seed: 3, over: 2 }) + stroke([...brim.slice(4), brim[0]], 4.4, { seed: 7, over: 2 }) + '</g>';
}

// ---------------------------------------------------------------- scarf (head frame)
export function scarf(colour) {
  const back = [[60, 118], [70, 122], [76, 186], [74, 204], [56, 202], [56, 160], [54, 122]];
  const front = [[40, 114], [52, 120], [50, 170], [44, 212], [26, 208], [28, 170], [34, 120]];
  const wrap = [[22, 96], [50, 106], [86, 96], [92, 112], [52, 126], [18, 112]];
  const fringe = (x0, y0, x1) => [0, 1, 2].map(k => { const x = x0 + (x1 - x0) * k / 2;
    return stroke([[x, y0], [x - 1, y0 + 10]], 2.4); }).join('');
  return '<g transform="translate(52 104) scale(1.4) translate(-52 -104)">' +
    blob(back, colour, { dx: -4, dy: 3 }) + stroke(back, 3.4, { seed: 3, closed: true }) + fringe(59, 203, 72) +
    stroke([[57, 180], [75, 182]], 2.4, { seed: 1 }) + stroke([[57, 190], [75, 192]], 2.4, { seed: 2 }) +
    blob(front, colour, { dx: -4, dy: 3 }) + stroke(front, 3.2, { seed: 5, closed: true }) + fringe(29, 209, 42) +
    stroke([[28, 186], [47, 190]], 2.4, { seed: 4 }) + stroke([[27, 196], [46, 200]], 2.4, { seed: 6 }) +
    blob(wrap, colour, { dx: -4, dy: 3 }) + stroke(wrap, 3.2, { seed: 6, closed: true }) +
    stroke([[34, 104], [52, 114], [74, 106]], 2.4, { seed: 2 }) + '</g>';
}

// ---------------------------------------------------------------- lead
export function lead(a, b, sag = 20) {
  const pt = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + sag * 4 * t * (1 - t)];
  const pts = [a, pt(0.25), pt(0.5), pt(0.75), b];
  const col = S.colour ? DOG_COLOURS.collar : INK;
  return `<path d="${poly(spline(pts), false)}" fill="none" stroke="#fff" stroke-width="${S.colour ? 7.5 : 11}" stroke-linecap="round" stroke-linejoin="round"/>` +
    stroke(pts, S.colour ? 4.6 : 3.8, { taper: 0.04, seed: 3, colour: col }) +
    `<circle cx="${b[0]}" cy="${b[1]}" r="6" fill="#fff" stroke="${INK}" stroke-width="3"/>`;
}

// ---------------------------------------------------------------- bench (seat top at y = 0)
export function bench(x0 = 0, x1 = 300, legH = 160, colour, back = false) {
  const wood = S.colour ? (colour || '#A88466') : '#fff';
  const leg = x => blob([[x, 14], [x + 22, 14], [x + 22, legH], [x + 2, legH]], INK);
  const backrest = !back ? '' :
    blob([[x0 + 14, -2], [x0 + 32, -2], [x0 + 32, -150], [x0 + 14, -150]], INK) + blob([[x1 - 40, -2], [x1 - 22, -2], [x1 - 22, -150], [x1 - 40, -150]], INK) +
    fillD(`M${x0 + 4},-96L${x1 - 4},-100L${x1 - 4},-118L${x0 + 4},-114Z`, wood, { dx: 0, dy: -4 }) + stroke([[x0 + 4, -96], [x1 - 4, -100]], 4, { seed: 7 }) + stroke([[x0 + 4, -114], [x1 - 4, -118]], 4, { seed: 8 }) +
    fillD(`M${x0 + 4},-128L${x1 - 4},-132L${x1 - 4},-150L${x0 + 4},-146Z`, wood, { dx: 0, dy: -4 }) + stroke([[x0 + 4, -128], [x1 - 4, -132]], 4, { seed: 9 }) + stroke([[x0 + 4, -146], [x1 - 4, -150]], 4, { seed: 10 });
  return backrest + leg(x0 + 20) + leg(x1 - 46) +
    fillD(`M${x0},-4L${x1},-8L${x1 + 3},16L${x0 - 2},18Z`, wood, { dx: 0, dy: -5 }) +
    stroke([[x0 - 2, -4], [(x0 + x1) / 2, -7], [x1 + 2, -8]], 4.4, { seed: 2, over: 3 }) +
    stroke([[x1 + 3, -10], [x1 + 4, 17]], 4.2) +
    stroke([[x1 + 4, 16], [(x0 + x1) / 2, 18], [x0 - 2, 18]], 4.4, { seed: 5, over: 3 }) +
    stroke([[x0 - 1, 20], [x0 - 1, -6]], 4.2);
}

// ================================================================ story props (s4-2 onward)
// Conventions: worn items in head frame (cap) or pose frame (apron, using a per-pose fit).
// Objects are drawn with their bottom-centre at 0,0, standing on a surface. HELD gives the
// offset that puts an object in a hand (hand frame: palm at 0,0, +x = the way she faces).

const STEEL = '#B8BCC2', WOOD = '#B08A68', KRAFT = '#D9BE94', CREAM = '#F4EEE3', COCOA = '#6B4B37';
const ln = (pts, w = 4, o = {}) => stroke(pts, w, { over: 2, ...o });
const closedLine = (pts, w = 4, seed = 1) => stroke(pts, w, { closed: true, seed });
const shapeLine = (pts, fill, w = 4, seed = 1, opts) => blob(pts, fill, opts) + closedLine(pts, w, seed);
// straight-edged face (boxes): flat fill + one marker line per edge
const facet = (pts, fill, w = 4) => fillD('M' + pts.map(p => p.join(',')).join('L') + 'Z', fill, { flat: true }) +
  pts.map((p, i) => ln([p, pts[(i + 1) % pts.length]], w, { seed: i + 1 })).join('');
const rectPts = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const rawRect = (x, y, w, h, fill) => fillD(`M${x},${y}h${w}v${h}h${-w}Z`, fill, { dx: -4, dy: 4 });
const rectLine = (x, y, w, h, fill, wd = 4) => rawRect(x, y, w, h, fill) +
  ln([[x, y], [x + w, y]], wd, { seed: 1 }) + ln([[x + w, y], [x + w, y + h]], wd, { seed: 2 }) +
  ln([[x + w, y + h], [x, y + h]], wd, { seed: 3 }) + ln([[x, y + h], [x, y]], wd, { seed: 4 });

// ---------------------------------------------------------------- cap (head frame, peak forward)
export function cap(colour) {
  const crown = [[10, 34], [12, 8], [28, -8], [52, -12], [74, -2], [84, 22], [86, 34]];
  const peak = [[72, 28], [100, 26], [122, 34], [112, 42], [76, 40]];
  return blob(crown, colour, { dx: -5, dy: 4 }) + stroke([...crown], 4.4, { seed: 2, over: 2 }) +
    ln([[10, 34], [86, 34]], 4.2, { seed: 4 }) + ln([[44, -10], [40, 32]], 2.8, { seed: 6 }) +
    blob(peak, colour, { flat: true }) + closedLine(peak, 4.2, 5) +
    `<circle cx="50" cy="-12" r="5" fill="${INK}"/>`;
}

// ---------------------------------------------------------------- apron (pose frame)
// fit = { cx, top, bib, waist, waistW, hem, hemW, neck:[x,y] } measured per pose.
export function apron(colour, f) {
  const { cx, top, bib, waist, waistW, hem, hemW } = f;
  const body = [[cx - bib / 2, top], [cx + bib / 2, top], [cx + bib / 2 + 4, waist - 30], [cx + waistW / 2, waist],
    [cx + hemW / 2, hem], [cx, hem + 6], [cx - hemW / 2, hem], [cx - waistW / 2, waist], [cx - bib / 2 - 4, waist - 30]];
  const [nx, ny] = f.neck;
  const pocket = [[cx - 30, waist + 30], [cx + 30, waist + 30], [cx + 28, waist + 80], [cx - 28, waist + 80]];
  return ln([[cx - bib / 2 + 4, top + 2], [nx - 18, ny]], 4, { seed: 3 }) + ln([[cx + bib / 2 - 4, top + 2], [nx + 18, ny]], 4, { seed: 4 }) +
    blob(body, colour, { dx: -6, dy: 5 }) + closedLine(body, 4.4, 7) +
    ln([[cx - waistW / 2, waist], [cx + waistW / 2, waist]], 3, { seed: 2 }) +
    closedLine(pocket, 3.2, 9) +
    ln([[cx - waistW / 2, waist], [cx - waistW / 2 - 18, waist + 26]], 3.4, { seed: 5 });
}

// ---------------------------------------------------------------- objects
function wrench() {           // near-black steel, bold outline: never merges with a grey faucet
  const D = S.colour ? '#353A41' : '#fff';
  const handle = [[0, -7], [66, -9], [68, 5], [0, 7]];
  const head = [[60, -18], [80, -25], [98, -20], [107, -9], [96, -4], [86, -6], [86, 6], [96, 4], [107, 9], [98, 20], [78, 22], [60, 13]];
  return shapeLine(handle, D, 5.4, 1) + shapeLine(head, D, 5.6, 2) + `<circle cx="14" cy="0" r="3.5" fill="${S.colour ? '#E3E5E8' : INK}"/>`;
}

function hammer() {           // claw hammer, side view: long wooden handle, steel head across its end:
  const D = S.colour ? '#5E656D' : '#fff';   // square striking face on top, curved split claw below
  const handle = [[0, -7], [96, -8], [96, 8], [0, 7]];
  return shapeLine(handle, WOOD, 4.4, 1) +
    facet([[84, -44], [116, -44], [116, -10], [84, -10]], D, 4.6) +
    facet([[88, -12], [112, -12], [112, 14], [88, 14]], D, 4.6) +
    `<path d="M88,12 L112,12 C114,30 108,44 92,56 C96,42 94,30 88,24Z" fill="${D}" stroke="${INK}" stroke-width="4.4" stroke-linejoin="round"/>` +
    ln([[103, 18], [97, 44]], 3);
}

function saw() {              // held flat: grip at the hand, blade forward, teeth down
  const blade = [[40, -16], [180, -8], [180, 6], [40, 14]];
  let teeth = '';
  for (let x = 48; x < 176; x += 12) teeth += ln([[x, 13 - (x - 40) * 0.05], [x + 6, 21 - (x - 40) * 0.05], [x + 12, 12 - (x - 40) * 0.05]], 2.6, { seed: x, taper: 0.2 });
  const grip = [[-6, -28], [44, -28], [46, 22], [0, 22], [-12, -2]];
  return shapeLine(blade, '#9AA1A8', 4.4, 3) + teeth + shapeLine(grip, WOOD, 4.4, 1) +
    blob([[6, -14], [32, -14], [32, 8], [6, 8]], '#fff', { flat: true }) + closedLine([[6, -14], [32, -14], [32, 8], [6, 8]], 3, 2);
}

function cookies() {          // a box (front + top face) with the lid open, big round chip cookies
  const front = [[-58, -50], [58, -50], [58, 0], [-58, 0]];
  const topFace = [[-58, -50], [58, -50], [74, -66], [-42, -66]];
  const side = [[58, -50], [74, -66], [74, -16], [58, 0]];
  const lid = [[-42, -66], [74, -66], [80, -118], [-36, -118]];
  let s = facet(lid, KRAFT, 4.2) + facet(topFace, '#8A6A4A', 4);
  for (const [x, y] of [[-30, -58], [2, -62], [34, -60]])
    s += `<ellipse cx="${x}" cy="${y}" rx="18" ry="11" fill="#D4A266" stroke="${INK}" stroke-width="3.4"/>` +
      `<circle cx="${x - 6}" cy="${y - 3}" r="3" fill="${COCOA}"/><circle cx="${x + 6}" cy="${y + 1}" r="3" fill="${COCOA}"/><circle cx="${x}" cy="${y + 4}" r="2.4" fill="${COCOA}"/>`;
  s += facet(side, '#C4A57B', 4) + facet(front, KRAFT, 4.4);
  s += `<ellipse cx="0" cy="-25" rx="20" ry="13" fill="#D4A266" stroke="${INK}" stroke-width="3.4"/><circle cx="-6" cy="-27" r="3" fill="${COCOA}"/><circle cx="7" cy="-23" r="3" fill="${COCOA}"/>`;
  return s;
}

function fridge() {           // plain two-door upright fridge, freezer on top; about person height, drawn at scene scale
  const W = 84, H = 330, split = -240;
  const body = [[-W, -H], [W, -H], [W, 0], [-W, 0]];
  const body_c = S.colour ? '#D3E2EA' : '#fff', door_c = S.colour ? '#BFD3DE' : '#fff';
  let s = shapeLine(body, body_c, 5, 1);
  s += shapeLine([[-W + 10, -H + 10], [W - 10, -H + 10], [W - 10, split - 5], [-W + 10, split - 5]], door_c, 3.6, 2);
  s += shapeLine([[-W + 10, split + 5], [W - 10, split + 5], [W - 10, -12], [-W + 10, -12]], door_c, 3.6, 3);
  s += ln([[-W, split], [W, split]], 5, { seed: 4 });
  s += `<path d="M${W - 24},-300 L${W - 24},-262" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M${W - 24},-300 L${W - 24},-262" stroke="${S.colour ? '#B8BCC2' : '#fff'}" stroke-width="4" stroke-linecap="round"/>`;
  s += `<path d="M${W - 24},-222 L${W - 24},-120" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M${W - 24},-222 L${W - 24},-120" stroke="${S.colour ? '#B8BCC2' : '#fff'}" stroke-width="4" stroke-linecap="round"/>`;
  s += rawRect(-W + 8, -12, 22, 12, COCOA) + rawRect(W - 30, -12, 22, 12, COCOA);
  return s;
}
function pie() {
  const dish = [[-52, -18], [52, -18], [44, 0], [-44, 0]];
  const top = [[-50, -18], [-30, -34], [0, -40], [30, -34], [50, -18], [0, -12]];
  return shapeLine(dish, STEEL, 4, 2) + shapeLine(top, '#D7A866', 4.2, 1) +
    ln([[-20, -28], [-6, -22]], 3) + ln([[6, -30], [20, -24]], 3) + ln([[-4, -36], [8, -32]], 3);
}
function mug({ colour } = {}) {   // seen a little from above: dark cocoa/coffee shows inside the rim
  const body = [[-20, -50], [20, -50], [18, 0], [-18, 0]];
  return `<path d="M18,-38 C40,-38 40,-12 16,-12" fill="none" stroke="${INK}" stroke-width="5"/>` +
    shapeLine(body, (S.colour && colour) || CREAM, 4.2, 1) +
    `<ellipse cx="0" cy="-50" rx="20" ry="7" fill="${S.colour ? COCOA : INK}" stroke="${INK}" stroke-width="3.4"/>` +
    ln([[-8, -64], [-12, -76], [-6, -88]], 2.8, { seed: 2 }) + ln([[6, -64], [2, -76], [8, -88]], 2.8, { seed: 5 });
}

function plate() {            // seen a little from above
  return `<ellipse cx="0" cy="-8" rx="48" ry="12" fill="${CREAM}" stroke="${INK}" stroke-width="4"/>` +
    `<ellipse cx="0" cy="-9" rx="30" ry="6" fill="none" stroke="${INK}" stroke-width="2.4"/>`;
}
function lamp() {             // table lamp: weighted base, stem, pleated cone shade, switched on
  const shade = [[-26, -150], [26, -150], [52, -92], [-52, -92]];
  const base = [[-34, 0], [34, 0], [26, -16], [-26, -16]];
  let s = '';
  if (S.colour) s += `<path d="M-52,-92 L-96,-10 L96,-10 L52,-92Z" fill="#FFF3C8" opacity=".55"/>`;
  s += shapeLine(base, COCOA, 4.4, 1) + `<path d="M0,-16L0,-94" stroke="${INK}" stroke-width="9"/><path d="M0,-16L0,-94" stroke="${S.colour ? '#C9A77A' : '#fff'}" stroke-width="3.5"/>`;
  s += shapeLine(shade, S.colour ? '#F1E2BC' : '#fff', 4.6, 2);
  for (const x of [-12, 12]) s += ln([[x * 0.6, -148], [x * 1.5, -94]], 2.4, { seed: x });
  s += ln([[-60, -70], [-74, -58]], 3) + ln([[60, -70], [74, -58]], 3) + ln([[0, -60], [0, -44]], 3);
  return s;
}

function part() {             // the new faucet part: small cartridge on the counter
  return shapeLine([[-12, -34], [12, -34], [12, 0], [-12, 0]], STEEL, 3.6, 1) +
    shapeLine([[-6, -46], [6, -46], [6, -34], [-6, -34]], STEEL, 3.2, 2) + ln([[-12, -14], [12, -14]], 2.4);
}
// ---- s45-1 "The yard sale"
function plant() {            // potted green plant (leaves, no flowers)
  const pot = [[-30, -54], [30, -54], [22, 0], [-22, 0]];
  const G = S.colour ? '#7E9C62' : '#fff', G2 = S.colour ? '#6A8752' : '#fff';
  let s = '';
  const leaf = (a, l, c) => { const r = a * Math.PI / 180, ex = Math.cos(r) * l, ey = -60 + Math.sin(r) * l;
    const nx = -Math.sin(r) * 14, ny = Math.cos(r) * 14;
    return shapeLine([[0, -58], [ex / 2 + nx, -60 + (ey + 60) / 2 + ny], [ex, ey], [ex / 2 - nx, -60 + (ey + 60) / 2 - ny]], c, 3.6, a); };
  for (const [a, l, c] of [[-160, 60, G2], [-20, 60, G2], [-125, 70, G], [-55, 70, G], [-90, 76, G]]) s += leaf(a, l, c);
  return s + shapeLine(pot, S.colour ? '#B9744F' : '#fff', 4.4, 1) + rectLine(-34, -62, 68, 12, S.colour ? '#A6653F' : '#fff', 4);
}
function tape() {             // tape measure: chunky case, a strip of tape pulled out forward
  const D = S.colour ? '#E0B43A' : '#fff';
  let t = rectLine(30, -6, 90, 12, S.colour ? '#F3EBDD' : '#fff', 3.4);
  for (let x = 40; x < 118; x += 12) t += ln([[x, -6], [x, 1]], 2);
  return t + rectLine(116, -10, 8, 22, '#5E656D', 3) +
    `<rect x="-16" y="-34" width="56" height="56" rx="14" fill="${D}" stroke="${INK}" stroke-width="5"/>` +
    `<circle cx="12" cy="-6" r="12" fill="${S.colour ? '#3E434A' : '#fff'}" stroke="${INK}" stroke-width="3.4"/>`;
}
function clock({ feet = true } = {}) {   // round clock on two little feet, hands at 9:00 (bottom-centre at 0,0)
  return (feet ? '' : '<g display="none">') + blob([[-26, 0], [-18, -14], [-10, -2]], INK) + blob([[26, 0], [18, -14], [10, -2]], INK) + (feet ? '' : '</g>') +
    `<circle cx="0" cy="-54" r="46" fill="${S.colour ? '#CDB89A' : '#fff'}" stroke="${INK}" stroke-width="5"/>` +
    `<circle cx="0" cy="-54" r="36" fill="${CREAM}" stroke="${INK}" stroke-width="3"/>` +
    [0, 1, 2, 3].map(k => { const a = k * Math.PI / 2; return `<path d="M${30 * Math.cos(a)},${-54 + 30 * Math.sin(a)}L${36 * Math.cos(a)},${-54 + 36 * Math.sin(a)}" stroke="${INK}" stroke-width="3.4"/>`; }).join('') +
    `<path d="M0,-54L0,-82M0,-54L-22,-54" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><circle cx="0" cy="-54" r="4" fill="${INK}"/>`;
}
function radio({ colour = '#fff' } = {}) {   // the body colour is the tested colour
  const body = [[-46, -60], [46, -60], [48, 0], [-48, 0]];
  let s = ln([[-30, -60], [-22, -84], [22, -84], [30, -60]], 5, { seed: 2 }) + shapeLine(body, colour, 4.6, 1);
  s += `<circle cx="-18" cy="-30" r="18" fill="${CREAM}" stroke="${INK}" stroke-width="3.6"/>`;
  for (const r of [6, 12]) s += `<circle cx="-18" cy="-30" r="${r}" fill="none" stroke="${INK}" stroke-width="2.2"/>`;
  s += `<rect x="8" y="-46" width="30" height="12" rx="3" fill="${CREAM}" stroke="${INK}" stroke-width="3"/>` +
    `<circle cx="16" cy="-18" r="6" fill="${INK}"/><circle cx="32" cy="-18" r="6" fill="${INK}"/>`;
  return s;
}
function books() {            // open cardboard box with rectangular books standing in it
  let s = '';
  const cols = ['#8E6E86', '#A9B394', '#C9A77A', '#7E8792', '#B98DAB'];
  for (let i = 0; i < 5; i++) { const x = -50 + i * 20, top = -96 + (i % 2) * 10;
    s += facet([[x, top], [x + 19, top], [x + 19, -40], [x, -40]], S.colour ? cols[i] : '#fff', 3) +
      ln([[x + 3, top + 10], [x + 16, top + 10]], 2.2) + ln([[x + 3, top + 18], [x + 16, top + 18]], 2.2); }
  return s + facet([[-58, -60], [58, -60], [58, 0], [-58, 0]], KRAFT, 4.4) +
    facet([[-58, -60], [-76, -82], [-70, -60]], '#C4A57B', 3.4) + facet([[58, -60], [76, -82], [70, -60]], '#C4A57B', 3.4) +
    ln([[-30, -30], [30, -30]], 2.6);
}

function cane({ len = 258 } = {}) {   // hand frame: crook at the palm, shaft to the ground
  const W = S.colour ? '#8A6446' : '#fff';
  return `<path d="M-22,8 C-24,-18 10,-20 8,4 L8,${len}" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/>` +
    `<path d="M-22,8 C-24,-18 10,-20 8,4 L8,${len}" fill="none" stroke="${W}" stroke-width="6" stroke-linecap="round"/>`;
}
function bag({ colour } = {}) {              // shopping bag hanging from the hand
  const body = [[-34, 40], [34, 40], [38, 120], [-38, 120]];
  return `<path d="M-18,42 C-18,6 18,6 18,42" fill="none" stroke="${INK}" stroke-width="5"/>` +
    shapeLine(body, colour || KRAFT, 4.4, 1) + ln([[-20, 60], [20, 60]], 2.6) +
    blob([[-12, 40], [-4, 28], [6, 36], [14, 30], [18, 40]], S.colour ? '#A9B394' : '#fff');
}
// ---- s5-1 "The storm"
function flashlight() {       // hand frame: grip at the palm, lamp head forward (+x)
  const D = S.colour ? '#3E434A' : '#fff';
  return shapeLine([[-14, -9], [44, -10], [44, 10], [-14, 9]], D, 4.4, 1) +
    facet([[42, -16], [70, -22], [70, 22], [42, 16]], D, 4.6) +
    `<rect x="66" y="-19" width="8" height="38" fill="${S.colour ? '#FFF1B8' : '#fff'}" stroke="${INK}" stroke-width="3"/>` +
    `<rect x="4" y="-13" width="12" height="6" fill="${S.colour ? '#E3E5E8' : INK}"/>`;
}
function umbrella({ colour } = {}) {         // closed umbrella held by its hooked handle, pointing forward (light: reads in the dark)
  const D = S.colour ? (colour || '#C9D2E3') : '#fff', R = S.colour ? '#8F9AB0' : INK;
  return `<path d="M-18,-4 C-36,-4 -38,-34 -14,-34" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>` +
    shapeLine([[-6, -4], [26, -28], [60, -24], [150, -4], [60, 16], [26, 20]], D, 5.2, 1) +
    ln([[30, -18], [126, -4]], 3, { colour: R }) + ln([[30, 12], [126, -2]], 3, { colour: R }) +
    ln([[150, -4], [178, -4]], 5.4);
}

function candle({ lit = true } = {}) {
  let s = '';
  if (lit && S.colour) s += `<circle cx="0" cy="-86" r="50" fill="#FFE7A3" opacity=".5"/><circle cx="0" cy="-86" r="26" fill="#FFF2C6" opacity=".75"/>`;
  s += shapeLine([[-24, 0], [24, 0], [20, -10], [-20, -10]], S.colour ? '#B9BDC3' : '#fff', 3.6, 3);
  s += rectLine(-11, -72, 22, 62, S.colour ? '#F3EBDD' : '#fff', 4);
  s += ln([[0, -72], [0, -82]], 3);
  if (lit) s += `<path d="M0,-114 C10,-98 9,-86 0,-82 C-9,-86 -10,-98 0,-114Z" fill="#F29A38" stroke="${INK}" stroke-width="3"/><path d="M0,-102 C4,-94 4,-89 0,-87 C-4,-89 -4,-94 0,-102Z" fill="#FFE08A"/>`;
  return s;
}
function match() {            // a just-used match held up: stick with a dark burnt head and a curl of smoke
  return `<path d="M0,0 L30,-40" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M0,0 L30,-40" stroke="${S.colour ? '#E2C9A0' : '#fff'}" stroke-width="3.6" stroke-linecap="round"/>` +
    `<ellipse cx="32" cy="-44" rx="6" ry="8" transform="rotate(37 32 -44)" fill="${S.colour ? '#3A2A22' : INK}" stroke="${INK}" stroke-width="2.6"/>` +
    ln([[34, -56], [28, -70], [38, -84], [32, -98]], 2.8, { colour: S.colour ? '#9AA0A8' : INK, seed: 3 });
}
function pot() {              // cooking pot with cocoa inside, steam
  const B = S.colour ? '#7D848C' : '#fff';
  return shapeLine([[-46, -64], [46, -64], [42, 0], [-42, 0]], B, 4.6, 1) +
    `<ellipse cx="0" cy="-64" rx="46" ry="12" fill="${S.colour ? COCOA : INK}" stroke="${INK}" stroke-width="4.4"/>` +
    ln([[46, -52], [92, -58]], 7) + ln([[-12, -84], [-18, -104], [-10, -124]], 3, { seed: 2 }) + ln([[10, -84], [4, -104], [12, -126]], 3, { seed: 5 });
}

function pan() {              // frying pan with two fried eggs
  const B = S.colour ? '#3E434A' : '#fff';
  let s = `<ellipse cx="0" cy="-12" rx="60" ry="14" fill="${B}" stroke="${INK}" stroke-width="4.4"/>` + ln([[56, -14], [112, -24]], 8);
  for (const x of [-22, 20]) s += `<ellipse cx="${x}" cy="-16" rx="20" ry="8" fill="#fff" stroke="${INK}" stroke-width="2.6"/><ellipse cx="${x}" cy="-17" rx="7" ry="4" fill="#F0B43C"/>`;
  return s;
}
function mugs3() { return [-64, 0, 64].map(x => `<g transform="translate(${x} 0)">${mug()}</g>`).join(''); }
export const OBJECTS = { fridge, wrench, hammer, saw, tape, cookies, pie, plant, mug, plate, lamp, part, flashlight, umbrella, candle, match, pot, pan, mugs3, clock, radio, books, cane, bag };
// where an object sits in a hand (palm at 0,0): translate + rotate
export const HELD = {         // held out to someone: the object reaches well forward from the hand
  wrench: 'translate(-12 -2) rotate(-6) scale(1.45)', hammer: 'translate(-12 0) rotate(-6) scale(1.35)',
  saw: 'translate(-8 0) scale(1.4)',
  cookies: 'translate(46 -4) scale(1.3)', pie: 'translate(30 -6) scale(1.3)', plant: 'translate(34 -4) scale(1.3)',
  mug: 'translate(26 -4) scale(1.45)', plate: 'translate(26 30) scale(1.6)',
  wrenchWork: 'translate(10 -2) scale(0.9)', sawGate: 'translate(-4 4) scale(0.8)', hammerGate: 'translate(-8 2) rotate(8) scale(0.95)',
  cane: '', bag: '', tape: 'translate(-6 -4) scale(1.3)',
  flashlight: 'translate(-6 0) scale(1.4)', umbrella: 'translate(-4 0) scale(1.4)', match: 'translate(-4 -6) scale(2)',
};

// ---------------------------------------------------------------- furniture (scene frame)
// Shop counter in front of the people (hides legs). Top surface at y = top.
export function counter(x0, x1, top = -250, bottom = 60) {
  const wood = S.colour ? '#BFA284' : '#fff', topC = S.colour ? '#8F735B' : '#fff';
  let s = rawRect(x0, top + 12, x1 - x0, bottom - top, wood) + rawRect(x0 - 8, top, x1 - x0 + 16, 14, topC);
  s += ln([[x0 - 8, top], [x1 + 8, top]], 4.6, { seed: 1 }) + ln([[x0 - 8, top + 14], [x1 + 8, top + 14]], 4.2, { seed: 2 });
  for (let x = x0 + 120; x < x1 - 40; x += 140) s += ln([[x, top + 30], [x + 2, bottom]], 3, { seed: x, colour: '#5A4A3C' });
  return s;
}
// Kitchen counter with a sink and a tall faucet at fx. water: null | 'drip' | 'run'.
export const FAUCET = { spoutDX: -80, spoutY: -392, workY: -352 };    // spout tip / where a wrench meets the pipe
// part: 'front' = counter + basin (drawn in front of people), 'back' = faucet + water
// (behind the person's arm, so a wrench grips the pipe), 'all' = both.
export function sinkCounter(x0, x1, fx, water = null, { faucet = true, part = 'all', hands = false } = {}) {
  const top = -250;
  let s = '';
  if (part !== 'back') {
    s += counter(x0, x1, top);
    if (faucet) s += blob([[fx - 140, top + 2], [fx + 30, top + 2], [fx + 22, top + 10], [fx - 132, top + 10]], '#6E747B', { flat: true });
  }
  if (!faucet || part === 'front') return s;
  const sx = fx + FAUCET.spoutDX;
  const pipe = `M${fx},${top} L${fx},-410 C${fx},-440 ${sx},-440 ${sx},-410 L${sx},-394`;
  s += `<path d="${pipe}" fill="none" stroke="${INK}" stroke-width="16" stroke-linecap="round"/>` +
    `<path d="${pipe}" fill="none" stroke="${STEEL}" stroke-width="8" stroke-linecap="round"/>`;
  s += shapeLine([[fx - 14, top], [fx + 14, top], [fx + 10, top - 14], [fx - 10, top - 14]], STEEL, 3.6, 2) +
    shapeLine([[fx + 4, -380], [fx + 28, -384], [fx + 28, -374], [fx + 4, -370]], STEEL, 3.2, 3);
  const drop = (y, r) => `<path d="M${sx},${y - r * 1.8} C${sx + r},${y - r * 0.4} ${sx + r},${y + r} ${sx},${y + r} C${sx - r},${y + r} ${sx - r},${y - r * 0.4} ${sx},${y - r * 1.8}Z" fill="#9CC3D9" stroke="${INK}" stroke-width="3"/>`;
  if (water === 'drip') s += drop(-370, 7) + drop(-334, 7) + drop(-298, 7);
  if (water === 'run') {
    s += `<path d="M${sx - 10},-392 C${sx - 14},-330 ${sx - 16},-300 ${sx - 18},${top} L${sx + 18},${top} C${sx + 16},-300 ${sx + 14},-330 ${sx + 10},-392Z" fill="#5FA8DE" stroke="${INK}" stroke-width="3.4"/>` +
      ln([[sx - 4, -382], [sx - 6, -280]], 3, { colour: '#D7ECF8' }) + ln([[sx + 6, -360], [sx + 7, -300]], 2.4, { colour: '#D7ECF8' });
    if (hands) for (const [dx, dy] of [[-34, -330], [30, -326], [-44, -350], [40, -346]])
      s += ln([[sx + dx * 0.5, dy + 6], [sx + dx, dy]], 3, { colour: '#5FA8DE' });
  }
  return s;
}
// Plain table (top at y = top) for on / under / next to.
export function table(x0, x1, top = -200, cloth = null) {
  const wood = S.colour ? '#B99572' : '#fff';
  if (cloth) {                    // tablecloth to near the floor: hides the legs of people sitting behind
    const F = S.colour ? cloth : '#fff';
    return facet([[x0 - 8, top], [x1 + 8, top], [x1 + 16, -30], [x0 - 16, -30]], F, 4.4) +
      facet([[x0 + 30, -30], [x0 + 48, -30], [x0 + 46, 0], [x0 + 32, 0]], INK, 2) + facet([[x1 - 48, -30], [x1 - 30, -30], [x1 - 32, 0], [x1 - 46, 0]], INK, 2) +
      ln([[x0 - 8, top + 22], [x1 + 8, top + 22]], 2.6);
  }
  return blob([[x0 + 20, top + 10], [x0 + 40, top + 10], [x0 + 40, 0], [x0 + 22, 0]], INK) +
    blob([[x1 - 40, top + 10], [x1 - 20, top + 10], [x1 - 22, 0], [x1 - 40, 0]], INK) +
    rectLine(x0, top, x1 - x0, 16, wood, 4.4);
}

// Folding chair, side view, seat at height h, back on the left (x0). Scene frame, floor y = 0.
export function chair(x0, w = 150, h = 160, colour) {
  const M = S.colour ? (colour || '#8F959C') : '#fff';
  const tube = (d, wd = 12) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${wd}" stroke-linecap="round"/>` +
    `<path d="${d}" fill="none" stroke="${M}" stroke-width="${wd - 6}" stroke-linecap="round"/>`;
  return tube(`M${x0 + 10},0 L${x0 + w - 10},${-h}`) + tube(`M${x0 + w - 10},0 L${x0 + 10},${-h}`) +
    tube(`M${x0 + 6},${-h} L${x0 + 6},${-h - 170}`) +
    rectLine(x0 - 4, -h - 8, w + 8, 14, S.colour ? (colour || '#A7ADB3') : '#fff', 4) +
    rectLine(x0 - 4, -h - 168, 22, 90, S.colour ? (colour || '#A7ADB3') : '#fff', 4);
}
// Something long carried between two hands (a, b): 'table' (folded legs under the board) | 'ladder'.
export function carried(item, a, b) {
  const [x0, y0] = a, [x1, y1] = b;
  const ang = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI, L = Math.hypot(x1 - x0, y1 - y0);
  let s = '';
  if (item === 'box') {           // big cardboard box, hands on its two sides
    s += facet([[0, -90], [L, -90], [L, 70], [0, 70]], KRAFT, 4.8) +
      facet([[0, -90], [30, -118], [L + 30, -118], [L, -90]], '#C4A57B', 4.4) + facet([[L, -90], [L + 30, -118], [L + 30, 42], [L, 70]], '#B8996F', 4.4) +
      ln([[L / 2 - 40, -90], [L / 2 - 40, 70]], 3) + ln([[L / 2 + 40, -90], [L / 2 + 40, 70]], 3);
  } else if (item === 'ladder') {   // lying on its side: two rails and rungs
    for (let x = 22; x < L; x += 52) s += rectLine(x, -34, 12, 88, S.colour ? '#CBB08A' : '#fff', 3.6);
    for (const y of [-44, 46]) s += rectLine(-44, y, L + 88, 16, S.colour ? '#B08A5E' : '#fff', 4.4);
  } else {                        // table carried the right way up: top surface seen from above, four legs
    const T = S.colour ? '#B99572' : '#fff', Ld = S.colour ? '#8F6E50' : '#fff';
    for (const x of [34, L - 30]) s += rectLine(x, -2, 16, 120, Ld, 3.6);                // back legs
    s += facet([[-14, 0], [L + 14, 0], [L + 44, -40], [16, -40]], S.colour ? '#CDAE88' : '#fff', 4.6) +   // top surface
      facet([[-14, 0], [L + 14, 0], [L + 14, 16], [-14, 16]], T, 4.6);                    // edge
    for (const x of [6, L - 26]) s += rectLine(x, 14, 18, 124, Ld, 4);                    // front legs
  }
  return `<g transform="translate(${x0} ${y0}) rotate(${ang})">${s}</g>`;
}

// ---- s5-1 furniture and sleep
// Gas stove counter (front view), cooktop centred at fx. what: 'pot' | 'pan' | null.
export function stoveCounter(x0, x1, fx, flame = true, what = 'pot') {
  const top = -250;
  let s = counter(x0, x1, top);
  s += facet([[fx - 84, top - 10], [fx + 84, top - 10], [fx + 84, top + 2], [fx - 84, top + 2]], S.colour ? '#3E434A' : '#fff', 3.6);
  s += facet([[fx - 64, top + 46], [fx + 64, top + 46], [fx + 64, top + 150], [fx - 64, top + 150]], S.colour ? '#2F3237' : '#fff', 4);
  s += ln([[fx - 44, top + 62], [fx + 44, top + 62]], 5, { colour: S.colour ? '#B8BCC2' : INK });
  for (const dx of [-40, 0, 40]) s += `<circle cx="${fx + dx}" cy="${top + 26}" r="7" fill="${S.colour ? '#E3E5E8' : '#fff'}" stroke="${INK}" stroke-width="3"/>`;
  const potY = top - 34;              // the pan sits on a grate, raised so the flame shows below it
  if (what) s += ln([[fx - 60, potY + 2], [fx + 60, potY + 2]], 5);
  if (flame) for (const dx of [-36, -18, 0, 18, 36]) s += `<path d="M${fx + dx},${top - 34} C${fx + dx + 7},${top - 24} ${fx + dx + 6},${top - 14} ${fx + dx},${top - 10} C${fx + dx - 6},${top - 14} ${fx + dx - 7},${top - 24} ${fx + dx},${top - 34}Z" fill="#5AA9E6" stroke="${INK}" stroke-width="2.6"/>`;
  if (what === 'pot') s += `<g transform="translate(${fx} ${potY})">${OBJECTS.pot()}</g>`;
  if (what === 'pan') s += `<g transform="translate(${fx - 10} ${potY + 4}) scale(1.25)">${OBJECTS.pan()}</g>`;
  return s;
}
// Couch (wide) or armchair (narrow), front view; seat top at -h.
export function couch(x0, x1, h = 150, colour) {
  const F = S.colour ? (colour || '#7E8F72') : '#fff', F2 = S.colour ? shadeHex(F, -0.12) : '#fff';
  return facet([[x0 + 22, -h - 170], [x1 - 22, -h - 170], [x1 - 22, -h], [x0 + 22, -h]], F2, 4.4) +
    facet([[x0 + 22, -h - 8], [x1 - 22, -h - 8], [x1 - 22, -h + 50], [x0 + 22, -h + 50]], F, 4.4) +
    facet([[x0 + 14, -h + 50], [x1 - 14, -h + 50], [x1 - 14, -26], [x0 + 14, -26]], F2, 4.4) +
    facet([[x0, -h - 70], [x0 + 46, -h - 70], [x0 + 46, -26], [x0, -26]], F, 4.4) +
    facet([[x1 - 46, -h - 70], [x1, -h - 70], [x1, -26], [x1 - 46, -26]], F, 4.4) +
    facet([[x0 + 20, -26], [x0 + 36, -26], [x0 + 34, 0], [x0 + 22, 0]], INK, 2) +
    facet([[x1 - 36, -26], [x1 - 20, -26], [x1 - 22, 0], [x1 - 34, 0]], INK, 2);
}
function shadeHex(hex, k) {
  const n = parseInt(hex.slice(1), 16), f = c => Math.max(0, Math.min(255, Math.round(c * (1 + k))));
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(f).map(v => v.toString(16).padStart(2, '0')).join('');
}
// Knit beanie in the Peeps head frame (covers the crown; ribbed cuff).
export function beanie(colour) {
  const F = S.colour ? colour : '#fff';
  const dome = [[2, 36], [4, 12], [20, -6], [48, -13], [76, -7], [94, 10], [98, 36]];
  return blob(dome, F, { dx: -5, dy: 4 }) + stroke(dome, 4.6, { seed: 3, over: 2 }) +
    facet([[-2, 24], [102, 24], [102, 44], [-2, 44]], F, 4.4) +
    [16, 36, 56, 76].map(x => ln([[x, 28], [x, 40]], 2.2)).join('') + ln([[40, -8], [36, 22]], 2.4);
}
// "Zzz" as drawn zigzags (no font), rising up and right from (x, y).
export function zzz(x, y, k = 1) {
  const Z = (cx, cy, r) => ln([[cx - r, cy - r], [cx + r, cy - r], [cx - r, cy + r], [cx + r, cy + r]], 5.4 * k, { taper: 0.05 });
  return Z(x, y, 13 * k) + Z(x + 40 * k, y - 40 * k, 18 * k) + Z(x + 92 * k, y - 90 * k, 24 * k);
}
// A person asleep on the couch: pillow on the left arm, head laid on it, blanket mound over the body.
// headSVG is the person's head in its own frame; (hx, hy) where the head's centre sits.
export function lyingUnderBlanket(x0, x1, h, headSVG, colour = '#B98DAB') {
  const y = -h - 8;
  const F = S.colour ? colour : '#fff';
  const pillow = [[x0 + 30, y], [x0 + 26, y - 50], [x0 + 70, y - 64], [x0 + 150, y - 56], [x0 + 156, y]];
  const mound = [[x0 + 150, y + 4], [x0 + 176, y - 60], [x0 + 260, y - 92], [x1 - 150, y - 86], [x1 - 70, y - 58], [x1 - 40, y + 4]];
  return shapeLine(pillow, S.colour ? '#F4EEE3' : '#fff', 4.2, 2) + headSVG +
    blob(mound, F, { dx: -8, dy: 8 }) + stroke(mound, 5, { seed: 4, over: 2 }) +
    ln([[x0 + 230, y - 74], [x0 + 260, y - 10]], 3) + ln([[x1 - 160, y - 80], [x1 - 150, y - 10]], 3) +
    ln([[x0 + 140, y + 4], [x1 - 40, y + 4]], 4.4);
}

// Kitchen chair seen from the front, drawn behind a seated person: two back posts and a
// top rail rise above their shoulders, so they clearly sit on a chair behind the table.
export function chairFront(cx, seatY, w = 170) {
  const W = S.colour ? '#8F6E50' : '#fff', x0 = cx - w / 2, x1 = cx + w / 2;
  return facet([[x0, seatY - 250], [x0 + 20, seatY - 250], [x0 + 20, 0], [x0, 0]], W, 4) +
    facet([[x1 - 20, seatY - 250], [x1, seatY - 250], [x1, 0], [x1 - 20, 0]], W, 4) +
    facet([[x0 - 6, seatY - 270], [x1 + 6, seatY - 270], [x1 + 6, seatY - 226], [x0 - 6, seatY - 226]], W, 4.2) +
    facet([[x0 - 8, seatY - 8], [x1 + 8, seatY - 8], [x1 + 8, seatY + 10], [x0 - 8, seatY + 10]], W, 4);
}

// ================================================================ s5-2 "The flat tire"
// Car side view facing right (front = +x), bottom-centre at 0,0, wheels at WHEEL.back / front.
// opts: flat 'back'|'front'|null (that tire squashed, that end sinks), raised (back lifted on a jack),
//       trunk (lid open), colour (body). Drawn at full size (820 long); scale it with the prop's "scale".
export const WHEEL = { back: -250, front: 260, r: 82, y: -82 };
const RUBBER = '#2B2D31', RIM = '#C3C7CC', HUB = '#80868E';
const rot = ([x, y], deg, [px, py]) => { const r = deg * Math.PI / 180, dx = x - px, dy = y - py;
  return [px + dx * Math.cos(r) - dy * Math.sin(r), py + dx * Math.sin(r) + dy * Math.cos(r)]; };
const poly2 = pts => 'M' + pts.map(p => `${r1(p[0])},${r1(p[1])}`).join('L') + 'Z';
const inkPath = (d, fill, w = 5.4) => fillD(d, fill) + `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;

// One wheel: tire + rim + hub with five nuts. flat: the tire squashed wide on the ground, rim low.
export function wheel(cx, cy, r = WHEEL.r, { flat = false, ground = 0 } = {}) {
  const T = S.colour ? RUBBER : '#fff', M = S.colour ? RIM : '#fff', H = S.colour ? HUB : '#fff';
  const rim = r * 0.6;
  let s = '';
  if (flat) {
    const c = ground - rim - 1;                       // rim almost on the road
    const pts = [];                                   // low squashed dome, the bottom spread wide on the road
    for (let k = 0; k <= 12; k++) { const a = Math.PI + k / 12 * Math.PI; pts.push([cx + r * 1.08 * Math.cos(a), c + r * 0.86 * Math.sin(a)]); }
    pts.push([cx + r * 1.3, c + r * 0.3], [cx + r * 1.58, ground - 12], [cx + r * 1.4, ground], [cx, ground + 1],
             [cx - r * 1.4, ground], [cx - r * 1.58, ground - 12], [cx - r * 1.3, c + r * 0.3]);
    s += blob(pts, T, { flat: true }) + stroke(pts, 5.4, { closed: true, seed: 3 });
    cy = c;
    const crease = S.colour ? '#8A8E95' : INK;       // folds in the sagging rubber
    for (const d of [-1, 1]) s += ln([[cx + d * r * 1.34, ground - 10], [cx + d * r * 1.0, ground - 30]], 4, { colour: crease }) +
      ln([[cx + d * r * 1.12, ground - 4], [cx + d * r * 0.84, ground - 16]], 3.4, { colour: crease });
  } else {
    s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${T}" stroke="${INK}" stroke-width="5.4"/>`;
  }
  s += `<circle cx="${cx}" cy="${cy}" r="${rim}" fill="${M}" stroke="${INK}" stroke-width="4.4"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${r * 0.24}" fill="${H}" stroke="${INK}" stroke-width="3.4"/>`;
  for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * 2 * Math.PI / 5;
    s += `<circle cx="${r1(cx + Math.cos(a) * r * 0.38)}" cy="${r1(cy + Math.sin(a) * r * 0.38)}" r="${r * 0.07}" fill="${INK}"/>`; }
  return s;
}

function car({ flat = null, raised = false, trunk = false, colour, facing, wheelOff = null, removed = false, tail = null } = {}) {
  const B = S.colour ? (colour || '#9DAA8A') : '#fff', G = S.colour ? '#DCE4E4' : '#fff', D = S.colour ? '#5E656D' : '#fff';
  const { back: WB, front: WF, r: R, y: WY } = WHEEL;
  const sink = (R - (R * 0.6 + 6)) * 0.5;              // the body sinks half as far as the flat wheel's hub
  let deg = 0, piv = [0, 0];
  if (raised) { deg = 4.6; piv = [WF, 0]; }
  else if (flat === 'back') { deg = -Math.atan(sink / (WF - WB)) * 180 / Math.PI; piv = [WF, 0]; }
  else if (flat === 'front') { deg = Math.atan(sink / (WF - WB)) * 180 / Math.PI; piv = [WB, 0]; }
  const dx = Math.sqrt(96 * 96 - 30 * 30);
  const body = `M-404,-52 L${WB - dx},-52 A96,96 0 1 1 ${WB + dx},-52 L${WF - dx},-52 A96,96 0 1 1 ${WF + dx},-52 L404,-52 ` +
    `C418,-62 422,-110 420,-150 L412,-200 L238,-240 L106,-382 L-186,-386 L-290,-262 L-402,-260 L-416,-240 L-420,-120 L-412,-82 Z`;   // low sloped hood in front, boxy trunk behind
  let car = inkPath(body, B, 5.6);
  // windows (rear, front) and the pillar between them
  car += facet([[-276, -266], [-182, -370], [-44, -372], [-44, -266]], G, 4.4) + facet([[-22, -266], [-22, -372], [98, -370], [210, -262]], G, 4.4);
  car += ln([[-400, -250], [232, -248]], 3);                           // belt line
  car += ln([[-34, -250], [-34, -64]], 3.4, { seed: 4 }) + ln([[226, -244], [186, -62]], 3.4, { seed: 6 });   // door seams
  car += rectLine(-14, -222, 44, 12, D, 3) + rectLine(150, -222, 44, 12, D, 3);                        // handles
  car += rectLine(-416, -106, 30, 44, D, 3.6) + rectLine(388, -104, 34, 42, D, 3.6);                    // bumpers
  car += `<ellipse cx="402" cy="-176" rx="17" ry="24" fill="${S.colour ? '#FFF6D8' : '#fff'}" stroke="${INK}" stroke-width="4.6"/>`;   // big headlight
  car += rectLine(398, -146, 22, 40, S.colour ? '#3E434A' : '#fff', 3.6) + [-134, -122].map(y => ln([[400, y], [418, y]], 2.6, { colour: S.colour ? '#B8BCC2' : INK })).join('');  // grille
  car += rectLine(-424, -246, 26, 70, S.colour ? (tail === 'red' ? '#FA5441' : '#B9744F') : '#fff', 4.2);   // big tail light: answer red only where front/back is tested
  car += blob([[214, -268], [240, -282], [248, -262], [222, -254]], D, { flat: true }) + closedLine([[214, -268], [240, -282], [248, -262], [222, -254]], 3, 2);  // mirror
  if (trunk) {             // lid swung up about its hinge at the rear window; dark opening below
    car += facet([[-304, -252], [-386, -240], [-382, -226], [-300, -236]], S.colour ? '#3A3D42' : INK, 3.4);
    const lid = [[-304, -252], [-388, -240], [-392, -226], [-300, -238]].map(p => rot(p, 72, [-300, -250]));
    car += facet(lid, B, 4.4);
  }
  const wb = rot([WB, WY], deg, piv), wf = rot([WF, WY], deg, piv);
  const W = (c, which) => {
    if (flat === which) return wheel(c[0], 0, R, { flat: true });
    if (wheelOff !== which) return wheel(c[0], c[1], R);
    // coming off: the bare hub (brake disc and studs) shows, the wheel pulled out and down toward the viewer
    let s = `<circle cx="${r1(c[0])}" cy="${r1(c[1])}" r="${R * 0.62}" fill="${S.colour ? '#9AA0A8' : '#fff'}" stroke="${INK}" stroke-width="4.4"/>` +
      `<circle cx="${r1(c[0])}" cy="${r1(c[1])}" r="${R * 0.26}" fill="${S.colour ? '#5E656D' : '#fff'}" stroke="${INK}" stroke-width="3.4"/>`;
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * 2 * Math.PI / 5;
      s += `<circle cx="${r1(c[0] + Math.cos(a) * R * 0.4)}" cy="${r1(c[1] + Math.sin(a) * R * 0.4)}" r="${R * 0.06}" fill="${INK}"/>`; }
    return removed ? s : s + wheel(c[0] - R * 0.75, c[1] + R * 0.3, R);
  };
  const out = `<g transform="rotate(${r1(deg)} ${piv[0]} ${piv[1]})">${car}</g>` + W(wb, 'back') + W(wf, 'front');
  return facing === 'left' ? `<g transform="scale(-1 1)">${out}</g>` : out;
}

// Bicycle, side view facing right, parked (no rider). flat: 'back' tire squashed.
function bicycle({ flat = null, colour } = {}) {
  const F = S.colour ? (colour || '#6B4B37') : '#fff', T = S.colour ? RUBBER : '#fff';
  const R = 82, bx = -150, fx = 150, wy = -R;
  const by = flat === 'back' ? -(R * 0.2) : wy;      // hub height of the back wheel
  const bw = (cx, cy, isFlat) => {
    let s = '';
    if (isFlat) {
      const pts = [];
      for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2, sn = Math.sin(a);
        pts.push([cx + R * Math.cos(a) * (sn > 0 ? 1 + 0.55 * sn * sn : 1), Math.min(cy + R * sn, 0)]); }
      s += stroke(pts, 13, { closed: true, seed: 2 });
      if (S.colour) s += stroke(pts, 5, { closed: true, seed: 2, colour: '#55585E' });
    } else {
      s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${INK}" stroke-width="13"/>`;
      if (S.colour) s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#55585E" stroke-width="5"/>`;
    }
    s += `<circle cx="${cx}" cy="${cy}" r="${R - 12}" fill="none" stroke="${INK}" stroke-width="3"/>`;
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 6;
      s += `<path d="M${r1(cx - Math.cos(a) * (R - 12))},${r1(cy - Math.sin(a) * (R - 12))}L${r1(cx + Math.cos(a) * (R - 12))},${r1(cy + Math.sin(a) * (R - 12))}" stroke="${INK}" stroke-width="1.6"/>`; }
    return s + `<circle cx="${cx}" cy="${cy}" r="9" fill="${INK}"/>`;
  };
  const tube = (pts, w = 12) => `<path d="M${pts.map(p => p.join(',')).join('L')}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M${pts.map(p => p.join(',')).join('L')}" fill="none" stroke="${F}" stroke-width="${w - 6}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const crank = [-10, -78], seatT = [-60, -210], head = [110, -220];
  let s = bw(bx, by, flat === 'back') + bw(fx, wy, flat === 'front');
  s += tube([[bx, by], crank, seatT, [bx, by]]) + tube([crank, [head[0] - 6, head[1] + 24], seatT]) + tube([[fx, wy], head, [head[0] - 8, head[1] - 30]]);
  s += tube([[head[0] - 8, head[1] - 30], [head[0] - 44, head[1] - 40]], 10);                      // handlebar
  s += tube([seatT, [seatT[0] - 8, seatT[1] - 26]], 10) + shapeLine([[-112, -244], [-40, -248], [-30, -236], [-100, -230]], S.colour ? '#34363C' : '#fff', 3.6, 2);  // seat
  s += `<circle cx="${crank[0]}" cy="${crank[1]}" r="18" fill="${S.colour ? '#B8BCC2' : '#fff'}" stroke="${INK}" stroke-width="4"/>` + ln([[crank[0] + 10, crank[1] - 34], [crank[0] - 10, crank[1] + 34]], 6);
  return s;
}

// Red floor jack, side view: low body on small wheels, lifting arm with a round saddle, long handle.
// As a prop: bottom-centre at 0,0, saddle on the right (flip: true puts it on the left).
// Held (pulled along): the handle tip is in the hand, the jack rolls on the ground behind.
function jackBody(colour, lift = 70) {
  const Rd = S.colour ? (colour || '#FA5441') : '#fff', Dk = S.colour ? '#3E434A' : '#fff';
  let s = facet([[-96, -18], [70, -18], [84, -46], [-80, -54]], Rd, 4.6);
  s += ln([[-10, -44], [96, -lift + 4]], 14) + (S.colour ? ln([[-10, -44], [96, -lift + 4]], 6, { colour: Rd }) : '');   // lifting arm
  s += rectLine(80, -lift - 12, 38, 12, Dk, 3.6);                                                  // saddle
  for (const x of [-72, 56]) s += `<circle cx="${x}" cy="-14" r="14" fill="${Dk}" stroke="${INK}" stroke-width="4"/>`;
  return s;
}
function jack(opts = {}) {
  const asProp = 'kind' in opts;
  const handleTube = (a, b) => `<path d="M${a}L${b}" stroke="${INK}" stroke-width="13" stroke-linecap="round"/>` +
    `<path d="M${a}L${b}" stroke="${S.colour ? '#3E434A' : '#fff'}" stroke-width="5" stroke-linecap="round"/>`;
  if (asProp) {
    const hl = opts.handle ?? 170;
    const inner = handleTube([-90, -44], [-90 - hl * 0.92, -44 - hl * 0.4]) + jackBody(opts.colour, opts.lift ?? 70);
    return opts.flip ? `<g transform="scale(-1 1)">${inner}</g>` : inner;
  }
  const G = (opts.len ?? 252) + 6;                    // ground, in the hand frame
  // jack mirrored and 1.5x (saddle trailing): its handle socket at (-75, G-66), body centre at -210
  const k = 1.5;
  return handleTube([0, 0], [-210 + 90 * k, G - 44 * k]) + `<g transform="translate(-210 ${G}) scale(${-k} ${k})">${jackBody(opts.colour, 56)}</g>` +
    `<rect x="-24" y="-8" width="48" height="16" rx="6" fill="${INK}"/>`;
}

// Hanging from the hand by a handle (held), or standing on the ground (prop): gas can, bucket, tire.
function hangOrStand(opts, h, inner) { return 'kind' in opts ? `<g transform="translate(0 ${-h})">${inner}</g>` : inner; }
function gascan(opts = {}) {      // red jerry-style can: handle on top, slanted corner, spout
  const R = S.colour ? (opts.colour || '#FA5441') : '#fff';
  const body = [[-50, 24], [28, 24], [52, 48], [52, 146], [-50, 146]];
  const s = `<path d="M-34,26 L-34,0 L18,0 L18,26" fill="none" stroke="${INK}" stroke-width="12" stroke-linejoin="round"/>` +
    `<path d="M34,36 L70,-6" stroke="${INK}" stroke-width="16" stroke-linecap="round"/><path d="M34,36 L70,-6" stroke="${S.colour ? '#3E434A' : '#fff'}" stroke-width="7" stroke-linecap="round"/>` +
    facet(body, R, 5) + ln([[-36, 44], [38, 128]], 3.4, { seed: 2 }) + ln([[38, 44], [-36, 128]], 3.4, { seed: 5 });
  return hangOrStand(opts, 146, s);
}
function bucket(opts = {}) {      // yellow pail with a wire bail handle
  const Y = S.colour ? (opts.colour || '#F6C324') : '#fff';
  const s = `<path d="M-52,46 C-52,-8 52,-8 52,46" fill="none" stroke="${INK}" stroke-width="6"/>` +
    facet([[-56, 44], [56, 44], [44, 150], [-44, 150]], Y, 5) +
    `<ellipse cx="0" cy="44" rx="56" ry="10" fill="${S.colour ? '#C99A1C' : '#fff'}" stroke="${INK}" stroke-width="4.4"/>` +
    ln([[-50, 80], [50, 80]], 3) + `<circle cx="-54" cy="48" r="5" fill="${INK}"/><circle cx="54" cy="48" r="5" fill="${INK}"/>`;
  return hangOrStand(opts, 150, s);
}
function tire(opts = {}) {        // loose spare: held by its top edge, or standing on its tread
  const r = 86;
  return hangOrStand(opts, 2 * r - 10, wheel(0, r - 10, r));
}
// A cane leaning (bottom at 0,0, top tilted toward +x by `lean` degrees).
function caneLean({ lean = 12 } = {}) {
  return `<g transform="rotate(${lean})"><g transform="translate(-8 -262)">${cane({ len: 262 })}</g></g>`;
}
// A wheel taken off the car, leaning back on the ground (bottom-centre at 0,0): tire + rim seen a little from the side.
function looseWheel({ r = 82 } = {}) {
  const T = S.colour ? RUBBER : '#fff', M = S.colour ? RIM : '#fff', H = S.colour ? HUB : '#fff', ry = r * 0.8;
  let s = `<ellipse cx="0" cy="${-ry}" rx="${r}" ry="${ry}" fill="${T}" stroke="${INK}" stroke-width="5.4"/>` +
    `<ellipse cx="4" cy="${-ry}" rx="${r * 0.6}" ry="${ry * 0.6}" fill="${M}" stroke="${INK}" stroke-width="4.4"/>` +
    `<ellipse cx="4" cy="${-ry}" rx="${r * 0.24}" ry="${ry * 0.24}" fill="${H}" stroke="${INK}" stroke-width="3.4"/>`;
  for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * 2 * Math.PI / 5;
    s += `<circle cx="${r1(4 + Math.cos(a) * r * 0.38)}" cy="${r1(-ry + Math.sin(a) * ry * 0.38)}" r="${r * 0.07}" fill="${INK}"/>`; }
  return s;
}
Object.assign(OBJECTS, { looseWheel, car, bicycle, jack, gascan, bucket, tire, caneLean });
Object.assign(HELD, { wrenchWheel: 'translate(4 -4) rotate(10) scale(1.6)', hammerWheel: 'translate(22 -2) rotate(6) scale(1.6)', wrenchJack: 'translate(4 0) rotate(20) scale(1.75)', jack: '', gascan: 'translate(8 0)', bucket: 'translate(0 0)', tire: 'translate(-8 0)' });
// objects carried by a handle: a closed fist is drawn over the handle so the grip shows
export const GRIP = new Set(['jack', 'gascan', 'bucket', 'tire']);
export function fist(skin) {
  const K = S.colour ? skin : '#fff';
  return `<rect x="-17" y="-15" width="34" height="28" rx="11" fill="${K}" stroke="${INK}" stroke-width="4.2"/>` +
    ln([[-6, -13], [-6, 0]], 2.4, { seed: 2 }) + ln([[4, -13], [4, 0]], 2.4, { seed: 4 });
}

// Open waving hand (pose frame, at the raised hand of the point pose) in the person's skin colour.
export function openHand(skin) {
  const K = S.colour ? skin : '#fff';
  const palm = [[-18, 8], [18, 8], [22, -14], [-20, -14]];
  let s = '<g transform="scale(0.78)">';
  for (const [x, a] of [[-15, -14], [-5, -4], [6, 4], [16, 14]]) {
    const r = a * Math.PI / 180, ex = x + Math.sin(r) * 38, ey = -12 - Math.cos(r) * 38;
    s += `<path d="M${x},-6 L${r1(ex)},${r1(ey)}" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M${x},-6 L${r1(ex)},${r1(ey)}" stroke="${K}" stroke-width="6" stroke-linecap="round"/>`;
  }
  s += `<path d="M-18,0 L-38,-18" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M-18,0 L-38,-18" stroke="${K}" stroke-width="6" stroke-linecap="round"/>`;
  s += blob(palm, K, { flat: true }) + closedLine(palm, 3.6, 2);
  s += ln([[34, -52], [44, -36], [44, -16]], 3.4, { seed: 3 }) + ln([[46, -64], [60, -40], [58, -12]], 3.4, { seed: 5 });   // motion marks
  return s + '</g>';
}
// Two right hands clasped (scene frame), centred at (x, y): a's hand from the left grips b's from the right;
// b's thumb lies over the back of a's hand. Sized to the Peeps reach-pose hands (about 30 high).
export function handshake([x, y], skinA, skinB) {
  const A = S.colour ? skinA : '#fff', B = S.colour ? skinB : '#fff', CUFF = S.colour ? '#E9E1D2' : '#fff';
  const rr = (x0, y0, w, h, f, r, wd = 4) => `<rect x="${r1(x0)}" y="${r1(y0)}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${INK}" stroke-width="${wd}"/>`;
  // two hands clasped, drawn small then scaled 1.4x: palms overlap, four fingers wrap over the
  // far hand, both thumbs lie on top; a short arc marks the shake
  let g = rr(-40, -12, 30, 24, CUFF, 6, 3.4) + rr(24, -12, 30, 24, CUFF, 6, 3.4);               // sleeve ends
  g += rr(-12, -14, 50, 28, B, 12, 4.2);                                                          // far hand (from the right)
  g += rr(-34, -14, 40, 28, A, 12, 4.4);                                                          // near hand (from the left), its back
  for (let i = 0; i < 4; i++) g += rr(-8 + i * 7.5, -6, 6.6, 22, B, 3.3, 3);                // far hand's four fingers wrap over the near hand
  g += rr(-26, -22, 38, 10, A, 5, 3.6);                                                           // near thumb lies on top
  g += `<path d="M-18,-34 q8,-8 16,-3 M6,-38 q8,-6 15,0" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`;
  return `<g transform="translate(${r1(x)} ${r1(y)}) scale(1.4)">${g}</g>`;
}

// ================================================================ s5-3 "The boiler"
// Boiler, front view, bottom-centre at 0,0 (on the basement floor). A squat metal box; above it the
// heat exchanger (fins: rows of thin upright plates) under a removable top cover; three pipes rise
// from the back to the ceiling, each with a zone valve (box + lever).
// opts: cover 'on' (default) | 'off' (fins show) | 'lean' (off and leaning on the right side)
//       fins 'sooty' (black) | 'clean' (grey) | 'half' (left half clean)   insulation: true = batt still on the fins
const BOILER = { w: 260, h: 230, finW: 226, finH: 78 };
const SOOT = '#26231F', SOOT2 = '#5A534B', FIN = '#C9CDD2', FIN2 = '#6E767F';
function boiler({ cover = 'on', fins = 'sooty', insulation = false, pipes = true } = {}) {
  const J = S.colour ? '#9AA3AC' : '#fff', J2 = S.colour ? '#7E8892' : '#fff', P = S.colour ? '#B48A6A' : '#fff';
  const { w, h, finW, finH } = BOILER, hw = w / 2, fw = finW / 2, top = -h - finH;
  let s = '';
  if (pipes) for (const [k, x] of [-76, 0, 76].entries()) {             // pipes up to the ceiling, zone valve on each
    const d = `M${x},${top + 10} L${x},-700`;
    s += `<path d="${d}" stroke="${INK}" stroke-width="22"/><path d="${d}" stroke="${P}" stroke-width="12"/>`;
    s += rectLine(x - 26, -500, 52, 50, S.colour ? '#6E747B' : '#fff', 4) + ln([[x + 26, -475], [x + 50, -490]], 7, { seed: k });
  }
  // heat exchanger block behind the jacket top
  const clean = x => fins === 'clean' || (fins === 'half' && x < 0);
  s += rectLine(-fw, top, finW, finH + 6, S.colour ? SOOT : '#fff', 4.6);
  for (let x = -fw + 10; x < fw - 4; x += 14) {
    const c = clean(x);
    if (S.colour && c) s += `<rect x="${x - 7}" y="${top + 3}" width="14" height="${finH}" fill="${FIN}"/>`;
    s += `<path d="M${x},${top + 4}L${x},${top + finH + 2}" stroke="${S.colour ? (c ? FIN2 : SOOT2) : INK}" stroke-width="3.4"/>`;
  }
  if (S.colour && fins !== 'clean') for (const [x, y] of [[30, 16], [60, 40], [86, 24], [100, 54], [46, 62], [74, 66], ...(fins === 'sooty' ? [[-50, 20], [-80, 50], [-24, 44], [-96, 30]] : [])])
    s += `<circle cx="${x}" cy="${top + y}" r="${4 + (x % 3)}" fill="#111"/>`;      // soot clumps
  s += ln([[-fw, top], [fw, top]], 4.6, { seed: 3 });
  if (insulation) s += `<g transform="translate(0 ${top + 4})">${batt({ lying: true, w: finW + 16 })}</g>`;
  // jacket: the squat box with a front panel and a sight window
  s += facet([[-hw, -h], [hw, -h], [hw, -8], [-hw, -8]], J, 5.2);
  s += rectLine(-hw + 30, -h + 40, w - 60, h - 90, J2, 3.6);
  s += rectLine(-30, -h + 70, 60, 40, S.colour ? '#3E434A' : '#fff', 3.6);
  for (const x of [-hw + 18, hw - 30]) s += rectLine(x, -10, 12, 10, INK, 2);
  if (cover === 'on') s += facet([[-hw - 6, top - 6], [hw + 6, top - 6], [hw + 6, -h + 4], [-hw - 6, -h + 4]], J, 5.2) + ln([[-hw + 10, top + 20], [hw - 10, top + 20]], 3);
  if (cover === 'lean') {                    // the cover stood on its long edge against the right side
    const L = [[hw + 2, -h - 50], [hw + 40, -h - 56], [hw + 74, 0], [hw + 22, 0]];
    s += facet(L, J, 5) + ln([[hw + 14, -h - 26], [hw + 36, -16]], 3, { seed: 4 });
  }
  return s;
}
// Fiberglass insulation batt: thick, fluffy, yellow. Held: hanging from the hand (hand frame, palm at 0,0).
// lying: true = flat on top of the fins (bottom-centre at 0,0, width w).
function batt({ lying = false, w = 260 } = {}) {
  const Y = S.colour ? '#F6C324' : '#fff', Y2 = S.colour ? '#C9941C' : INK;
  const lump = (pts) => shapeLine(pts, Y, 4.6, 3, { dx: -6, dy: 5 });
  let s = '', curls = [];
  if (lying) {
    const hw = w / 2, pts = [];
    for (let k = 0; k <= 10; k++) pts.push([-hw + k * w / 10, -36 - (k % 2 ? 10 : 0)]);
    pts.push([hw + 4, -18], [hw, 2], [-hw, 2], [-hw - 4, -18]);
    s += lump(pts);
    for (let x = -hw + 26; x < hw - 10; x += 44) curls.push([x, -20]);
  } else {                                   // hangs down from the grip, a little forward
    const pts = [[-14, -16], [30, -26], [80, -22], [118, -10], [124, 40], [130, 90], [122, 140], [126, 190],
      [96, 214], [56, 206], [18, 216], [-18, 200], [-24, 150], [-30, 100], [-24, 50]];
    s += lump(pts);
    for (const [x, y] of [[20, 30], [76, 40], [40, 90], [96, 104], [10, 150], [70, 160], [104, 190]]) curls.push([x, y]);
  }
  for (const [x, y] of curls) s += ln([[x - 12, y], [x - 4, y - 8], [x + 4, y], [x + 12, y - 8]], 3.2, { colour: Y2, seed: x });
  return s;
}
// Folded towel hanging over the hand (same size and place as the held batt): straight edges, stripes.
function towel() {
  const T = S.colour ? '#9DAA8A' : '#fff', St = S.colour ? '#F4EEE3' : '#fff';
  let s = facet([[-20, -14], [120, -14], [120, 200], [-20, 200]], T, 4.8);
  for (const y of [150, 172]) s += facet([[-20, y], [120, y], [120, y + 12], [-20, y + 12]], St, 3);
  s += ln([[-20, 4], [120, 4]], 3, { seed: 2 });                    // the fold over the hand
  return s;
}
// Work glove over a hand (hand frame: palm centre at 0,0; cuff toward -x, fingers toward +x).
export function glove(colour) {
  const G = S.colour ? colour : '#fff', D = S.colour ? shade(colour, 0.78) : '#fff';
  let s = '';
  for (const [y, l] of [[-15, 30], [-5, 34], [5, 32], [15, 26]])            // four separate leather fingers
    s += `<path d="M14,${y}L${14 + l},${y}" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M14,${y}L${14 + l},${y}" stroke="${G}" stroke-width="6.4" stroke-linecap="round"/>`;
  const palm = [[-10, -21], [18, -22], [22, 0], [18, 22], [-10, 22]];
  s += shapeLine(palm, G, 4.4, 2);
  s += `<path d="M6,-18L22,-36" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M6,-18L22,-36" stroke="${G}" stroke-width="6.4" stroke-linecap="round"/>`;   // thumb
  s += shapeLine([[-34, -24], [-8, -22], [-8, 23], [-34, 25]], D, 4.4, 3);                                  // leather cuff
  return s + ln([[-2, -10], [10, -10]], 2.4) + ln([[-2, 8], [10, 8]], 2.4);                                  // stitching
}
// The boiler's top cover held by its edge (hand frame): grey metal lid, a lip along the top.
function cover() {
  const J = S.colour ? '#9AA3AC' : '#fff';
  return facet([[-24, -14], [124, -14], [124, 196], [-24, 196]], J, 5.2) + ln([[-24, 14], [124, 14]], 3.4, { seed: 2 }) +
    `<circle cx="100" cy="176" r="5" fill="${INK}"/><circle cx="0" cy="176" r="5" fill="${INK}"/>`;
}
// Wall calendar (centre at 0,0): hanging page with a dark header band and a grid of days.
function calendar() {
  const P = S.colour ? '#F7F3EC' : '#fff', Hd = S.colour ? '#56606B' : '#fff';
  let s = facet([[-62, -80], [62, -80], [62, 80], [-62, 80]], P, 5) + facet([[-62, -80], [62, -80], [62, -44], [-62, -44]], Hd, 4.4);
  s += `<circle cx="0" cy="-92" r="6" fill="${INK}"/>`;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) s += `<rect x="${-50 + c * 26}" y="${-34 + r * 27}" width="20" height="20" fill="none" stroke="${INK}" stroke-width="2.6"/>`;
  return s;
}
// Wire brush: wooden handle from the hand, steel bristles under the far end of the head.
function wirebrush() {
  const Wd = S.colour ? WOOD : '#fff', St = S.colour ? '#9AA1A8' : '#fff';
  let s = shapeLine([[-10, -8], [70, -8], [70, 8], [-10, 8]], Wd, 4.4, 1);
  s += rectLine(64, -14, 110, 22, Wd, 4.6);
  s += rectLine(68, 8, 102, 26, St, 3.6);
  for (let x = 74; x < 168; x += 8) s += ln([[x, 10], [x + 1, 32]], 2.4, { seed: x });
  return s;
}
// Kitchen sponge: a soft block (yellow) with a green scrub layer.
function sponge() {
  const Y = S.colour ? '#F6C324' : '#fff', G = S.colour ? '#5F8A52' : '#fff';
  let s = shapeLine([[-6, -22], [104, -22], [106, 16], [-8, 16]], Y, 4.6, 1);
  s += rectLine(-8, 16, 114, 16, G, 4);
  for (const [x, y] of [[14, -8], [40, 2], [64, -10], [86, 4]]) s += `<circle cx="${x}" cy="${y}" r="4" fill="${S.colour ? '#C9941C' : INK}"/>`;
  return s;
}
// Shop vacuum on the floor (bottom-centre at 0,0) with its hose to the nozzle at `to` = [dx, dy] (prop frame).
function shopvac({ to = [200, -300] } = {}) {
  const B = S.colour ? '#6F7F8E' : '#fff', L = S.colour ? '#34363C' : '#fff', H = S.colour ? '#8A9099' : '#fff';
  let s = '';
  for (const x of [-56, 56]) s += `<circle cx="${x}" cy="-12" r="12" fill="${INK}"/>`;
  s += facet([[-80, -190], [80, -190], [72, -18], [-72, -18]], B, 5.2);
  s += facet([[-88, -226], [88, -226], [88, -186], [-88, -186]], L, 5);
  s += `<path d="M-34,-226 C-34,-262 34,-262 34,-226" fill="none" stroke="${INK}" stroke-width="12"/>`;
  s += rectLine(-40, -150, 80, 40, S.colour ? '#E3E5E8' : '#fff', 3.4);
  const sg = to[0] < 0 ? -1 : 1, a = [sg * 40, -226], b = to;        // hose: up out of the lid, over, down onto the work
  const pts = spline([a, [a[0] + sg * 10, a[1] - 90], [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 150], [b[0] - sg * 10, b[1] - 80], [b[0], b[1] - 16]], false, 12);
  const d = 'M' + pts.map(p => `${r1(p[0])},${r1(p[1])}`).join('L');
  s += `<path d="${d}" fill="none" stroke="${INK}" stroke-width="30" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${H}" stroke-width="20" stroke-linecap="round"/>`;
  for (let i = 4; i < pts.length - 4; i += 3) {                  // ribs of the hose
    const [x, y] = pts[i], [x2, y2] = pts[i + 1], dx = x2 - x, dy = y2 - y, m2 = Math.hypot(dx, dy) || 1;
    s += `<path d="M${r1(x - dy / m2 * 10)},${r1(y + dx / m2 * 10)}L${r1(x + dy / m2 * 10)},${r1(y - dx / m2 * 10)}" stroke="${INK}" stroke-width="2.6"/>`;
  }
  s += `<g transform="translate(${b[0]} ${b[1]})">` + facet([[-14, -16], [14, -16], [14, 12], [-14, 12]], L, 4.4) +
    facet([[-46, 10], [46, 10], [50, 30], [-50, 30]], L, 4.6) + '</g>';    // wide nozzle lying on the work
  return s;
}
// Electric space heater (bottom-centre at 0,0): box on feet, three glowing orange bars, heat rising.
function heater() {
  const Bd = S.colour ? '#D8D2C6' : '#fff', Gr = S.colour ? '#3E434A' : '#fff';
  let s = '';
  for (const x of [-64, 50]) s += rectLine(x, -12, 16, 12, INK, 2);
  s += facet([[-84, -168], [84, -168], [84, -10], [-84, -10]], Bd, 5.4);
  s += rectLine(-30, -160, 60, 10, Gr, 3);                                         // carry slot
  s += rectLine(-66, -140, 132, 110, Gr, 4);
  if (S.colour) s += `<rect x="-62" y="-136" width="124" height="102" fill="#F29A4A" opacity=".35"/>`;
  for (const y of [-124, -92, -60]) s += `<rect x="-58" y="${y}" width="116" height="18" rx="9" fill="${S.colour ? '#F28A3C' : '#fff'}" stroke="${INK}" stroke-width="3.4"/>` +
    (S.colour ? `<rect x="-48" y="${y + 5}" width="96" height="7" rx="3.5" fill="#FFD9A0"/>` : '');
  for (const x of [-44, 0, 44]) s += ln([[x, -186], [x + 10, -206], [x - 4, -226], [x + 8, -248]], 4.4, { seed: x + 9, colour: S.colour ? '#D9682A' : INK });
  return s;
}
// Electric fan on a short stand (bottom-centre at 0,0): round cage, three blades, hub.
function fan() {
  const Bd = S.colour ? '#D8D2C6' : '#fff', Bl = S.colour ? '#9DAA8A' : '#fff';
  let s = `<ellipse cx="0" cy="-12" rx="62" ry="14" fill="${Bd}" stroke="${INK}" stroke-width="4.6"/>`;
  s += `<path d="M0,-20L0,-80" stroke="${INK}" stroke-width="18"/><path d="M0,-20L0,-80" stroke="${Bd}" stroke-width="9"/>`;
  const cy = -160, R = 84;
  s += `<circle cx="0" cy="${cy}" r="${R}" fill="${S.colour ? '#EEEAE2' : '#fff'}" stroke="${INK}" stroke-width="5.4"/>`;
  for (let k = 0; k < 3; k++) {
    const a = k * 2 * Math.PI / 3 - 0.4, pts = [[0, cy], ...[-0.45, 0, 0.45].map(o => [Math.cos(a + o) * (o ? 62 : 72), cy + Math.sin(a + o) * (o ? 62 : 72)])];
    s += shapeLine(pts, Bl, 4, k + 1);
  }
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6;
    s += `<path d="M${r1(Math.cos(a) * 18)},${r1(cy + Math.sin(a) * 18)}L${r1(Math.cos(a) * R)},${r1(cy + Math.sin(a) * R)}" stroke="${INK}" stroke-width="2"/>`; }
  s += `<circle cx="0" cy="${cy}" r="${R * 0.55}" fill="none" stroke="${INK}" stroke-width="2"/>`;
  return s + `<circle cx="0" cy="${cy}" r="16" fill="${S.colour ? '#5E656D' : '#fff'}" stroke="${INK}" stroke-width="4"/>`;
}
// Round wall thermostat on a square wall plate (centre at 0,0): temperature scale on the upper arc, red needle.
function thermostat() {
  const Pl = S.colour ? '#D8D2C6' : '#fff', Rg = S.colour ? '#8F959C' : '#fff', F = S.colour ? '#F7F3EC' : '#fff';
  let s = rectLine(-76, -76, 152, 152, Pl, 4.4);
  s += `<circle cx="0" cy="0" r="64" fill="${Rg}" stroke="${INK}" stroke-width="5.4"/><circle cx="0" cy="0" r="46" fill="${F}" stroke="${INK}" stroke-width="3.6"/>`;
  for (let k = 0; k <= 8; k++) { const a = Math.PI * (1.1 + k * 0.1);
    s += `<path d="M${r1(Math.cos(a) * 34)},${r1(Math.sin(a) * 34)}L${r1(Math.cos(a) * 44)},${r1(Math.sin(a) * 44)}" stroke="${INK}" stroke-width="${k % 4 ? 2.4 : 4}"/>`; }
  const a = Math.PI * 1.62, tip = [Math.cos(a) * 44, Math.sin(a) * 44], n = [-Math.sin(a) * 7, Math.cos(a) * 7];
  s += `<path d="M${r1(n[0])},${r1(n[1])}L${r1(tip[0])},${r1(tip[1])}L${r1(-n[0])},${r1(-n[1])}Z" fill="${S.colour ? '#FA5441' : INK}" stroke="${INK}" stroke-width="3"/>`;
  return s + `<circle cx="0" cy="0" r="9" fill="${INK}"/>`;
}
// Light switch on the wall (centre at 0,0): tall plate, toggle up.
function lightswitch() {
  const Pl = S.colour ? '#F4EEE3' : '#fff';
  let s = `<rect x="-52" y="-80" width="104" height="160" rx="10" fill="${Pl}" stroke="${INK}" stroke-width="5"/>`;
  s += `<rect x="-20" y="-40" width="40" height="80" rx="6" fill="${S.colour ? '#D8D2C6' : '#fff'}" stroke="${INK}" stroke-width="4"/>`;
  s += `<rect x="-14" y="-36" width="28" height="38" rx="5" fill="${S.colour ? '#5E656D' : INK}" stroke="${INK}" stroke-width="3"/>`;
  return s + `<circle cx="0" cy="-62" r="4" fill="${INK}"/><circle cx="0" cy="62" r="4" fill="${INK}"/>`;
}
// The same clock as a wall clock (centre at 0,0, no feet).
function wallclock() { return `<g transform="translate(0 54)">${clock({ feet: false })}</g>`; }
Object.assign(OBJECTS, { boiler, batt, towel, cover, calendar, wirebrush, sponge, shopvac, heater, fan, thermostat, lightswitch, wallclock });
Object.assign(HELD, { batt: 'translate(-6 4) scale(1.05)', towel: 'translate(-6 4)', cover: 'translate(-6 4)',
  wirebrush: 'translate(-4 0) rotate(22) scale(1.25)', sponge: 'translate(4 0) rotate(22) scale(1.5)' });
