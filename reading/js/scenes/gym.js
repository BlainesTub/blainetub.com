// s5-4 "Gym day" / s5-5 "Back at the gym": exercise poses, gym machines and props.
// Original work for this project (not traced).
//
// Open Peeps has no exercise poses, so gym figures use a small jointed rig: the character's
// own Peeps head (renderHead: same head, face, beard, colours as everywhere else) on a drawn
// body of round-ended tubes (side view, facing right). A pose is a list of joint angles or
// hand / foot targets (two-bone IK), so the SAME pose always gives the same body, and each
// machine is drawn around the pose's joints: the bar is where the hands are, the steps are
// where the feet are. One machine always looks the same in every picture (owner: he must
// learn what each name means).
//
// Frame: origin = the person's hip x on the floor (y = 0 is the floor, y up is negative).
// A machine prop and its user share x and scale in scenes.json, so they line up.

import { renderHead } from './peeps.js';
import * as X from './extras.js';
import { blob, fillD, stroke, style } from './extras.js';
import { shade } from './palette.js';

const INK = '#000';
const r1 = v => Math.round(v * 10) / 10;
const P = pts => pts.map(p => `${r1(p[0])},${r1(p[1])}`).join(' ');

// ---------------------------------------------------------------- the rig
const L = { torso: 182, neck: 14, thigh: 142, shin: 138, upper: 108, fore: 100, shoulder: 24 };
const rad = d => d * Math.PI / 180;
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
const dirDown = a => [Math.sin(rad(a)), Math.cos(rad(a))];          // angle from straight down, + = forward
const dirUp = a => [Math.sin(rad(a)), -Math.cos(rad(a))];           // angle from straight up, + = forward

// two-bone IK: root -> target, bone lengths a, b; the middle joint bends toward `side` (a vector)
function ik(root, target, a, b, side) {
  let v = [target[0] - root[0], target[1] - root[1]];
  let d = Math.hypot(...v);
  const max = (a + b) * 0.999;
  if (d > max) { v = [v[0] / d * max, v[1] / d * max]; d = max; }
  const e = [v[0] / d, v[1] / d];
  let p = [-e[1], e[0]];
  if (p[0] * side[0] + p[1] * side[1] < 0) p = [e[1], -e[0]];
  const ca = (a * a + d * d - b * b) / (2 * a * d), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
  const mid = add(root, [e[0] * a * ca + p[0] * a * sa, e[1] * a * ca + p[1] * a * sa]);
  return [mid, add(root, v)];
}
const SIDE = { fwd: [1, 0], back: [-1, 0], up: [0, -1], down: [0, 1] };

// Poses. torso: lean in degrees (+ forward). hip: hip height above the floor (seated poses);
// otherwise the lowest foot (or hand, if handsDown) stands on the floor, raised by `lift`.
// legs / arms: [near, far]; each { thigh, shin } / { upper, fore } angles (from straight down,
// + forward) or { to: [dx, dy] from the hip, bend: 'fwd'|'back'|'up'|'down' }. foot: toe tilt (+ = down).
export const POSES = {
  stand:     { torso: 0, legs: [{ thigh: 3, shin: 0 }, { thigh: -4, shin: -2 }], arms: [{ upper: 4, fore: 10 }, { upper: -6, fore: -2 }] },
  bottle:    { torso: 0, legs: [{ thigh: 3, shin: 0 }, { thigh: -4, shin: -2 }], arms: [{ upper: 12, fore: 80 }, { upper: -6, fore: -2 }] },
  walk:      { torso: 3, legs: [{ thigh: 24, shin: 6 }, { thigh: -18, shin: -30, foot: 14 }], arms: [{ upper: -22, fore: -8 }, { upper: 24, fore: 52 }] },
  tread:     { torso: 3, lift: 50, legs: [{ thigh: 24, shin: 6 }, { thigh: -18, shin: -30, foot: 14 }], arms: [{ upper: -22, fore: -8 }, { upper: 24, fore: 52 }] },
  stairs:    { torso: 12, lift: 130, legs: [{ to: [84, 200], bend: 'fwd' }, { thigh: -4, shin: -4 }],
               arms: [{ to: [150, -96], bend: 'down' }, { to: [138, -92], bend: 'down' }] },
  bikeSit:   { torso: 26, hip: 330, legs: [{ to: [108, 196], bend: 'fwd' }, { to: [52, 268], bend: 'fwd' }],
               arms: [{ to: [205, -128], bend: 'down' }, { to: [195, -124], bend: 'down' }] },
  pulldown:  { torso: -6, hip: 225, legs: [{ to: [158, 211], bend: 'fwd' }, { to: [150, 211], bend: 'fwd' }],
               arms: [{ to: [84, -150], bend: 'down' }, { to: [72, -152], bend: 'down' }] },
  pulldownRest: { torso: -4, hip: 225, legs: [{ to: [158, 211], bend: 'fwd' }, { to: [150, 211], bend: 'fwd' }],
               arms: [{ to: [104, -44], bend: 'down' }, { to: [92, -42], bend: 'down' }] },
  shoulderPress: { torso: 0, hip: 225, headFront: true, legs: [{ to: [158, 211], bend: 'fwd' }, { to: [150, 211], bend: 'fwd' }],
               arms: [{ to: [118, -346], bend: 'back' }, { to: [106, -342], bend: 'back' }] },
  chestPress: { torso: 0, hip: 225, legs: [{ to: [158, 211], bend: 'fwd' }, { to: [150, 211], bend: 'fwd' }],
               arms: [{ to: [212, -150], bend: 'down' }, { to: [200, -146], bend: 'down' }] },
  chestPressIn: { torso: 0, hip: 225, legs: [{ to: [158, 211], bend: 'fwd' }, { to: [150, 211], bend: 'fwd' }],
               arms: [{ to: [96, -150], bend: 'back' }, { to: [84, -146], bend: 'back' }] },     // handles pulled in, elbows bent
  legPress:  { torso: -58, hip: 130, legs: [{ to: [236, -150], bend: 'up' }, { to: [226, -140], bend: 'up' }],
               arms: [{ to: [20, 30], bend: 'back' }, { to: [8, 30], bend: 'back' }] },
  pushup:    { torso: 63, head: 40, handsDown: true, legs: [{ thigh: -62, shin: -62, foot: 70 }, { thigh: -63, shin: -63, foot: 70 }],
               arms: [{ upper: 2, fore: 2 }, { upper: 0, fore: 0 }] },
  swing:     { torso: 16, legs: [{ thigh: 16, shin: -6 }, { thigh: 10, shin: -10 }], arms: [{ upper: 82, fore: 84 }, { upper: 80, fore: 82 }] },
  sledPush:  { torso: 56, head: 14, legs: [{ thigh: -30, shin: -44, foot: 30 }, { thigh: 52, shin: 2 }],
               arms: [{ upper: 74, fore: 80 }, { upper: 72, fore: 78 }] },
  sledPull:  { torso: -16, legs: [{ thigh: 20, shin: 6 }, { thigh: -22, shin: -26, foot: 10 }],
               arms: [{ upper: 52, fore: 66 }, { upper: 48, fore: 62 }] },
  benchSit:  { torso: 0, hip: 196, legs: [{ to: [150, 182], bend: 'fwd' }, { to: [140, 182], bend: 'fwd' }],
               arms: [{ to: [104, -40], bend: 'down' }, { to: [92, -38], bend: 'down' }] },
  lunge:     { torso: 0, legs: [{ thigh: 88, shin: 0 }, { thigh: -24, shin: -98, foot: 72 }],
               arms: [{ to: [30, -44], bend: 'back' }, { to: [22, -44], bend: 'back' }] },
  squat:     { torso: 38, legs: [{ thigh: 80, shin: -26 }, { thigh: 76, shin: -28 }], arms: [{ upper: 84, fore: 88 }, { upper: 82, fore: 86 }] },
  row:       { torso: -10, hip: 170, legs: [{ to: [262, 22], bend: 'up' }, { to: [252, 24], bend: 'up' }],
               arms: [{ to: [56, -60], bend: 'back' }, { to: [46, -60], bend: 'back' }] },
};
const FAR = [-8, -5];        // far limbs sit a little behind (depth)

// All joints of a pose, in the frame described at the top (hip x = 0, floor y = 0).
export function joints(name) {
  const p = POSES[name];
  if (!p) throw new Error(`Unknown gym pose "${name}"`);
  let H = [0, 0];
  const u = dirUp(p.torso), n = [Math.cos(rad(p.torso)), Math.sin(rad(p.torso))];
  const top = add(H, u, L.torso), sho = add(H, u, L.torso - L.shoulder);
  const legs = p.legs.map((g, i) => {
    const root = i ? add(H, FAR) : H;
    let knee, ankle;
    if (g.to) [knee, ankle] = ik(root, add(root, g.to), L.thigh, L.shin, SIDE[g.bend]);
    else { knee = add(root, dirDown(g.thigh), L.thigh); ankle = add(knee, dirDown(g.shin), L.shin); }
    return { hip: root, knee, ankle, foot: g.foot || 0 };
  });
  const arms = p.arms.map((g, i) => {
    const root = i ? add(sho, FAR) : sho;
    let elbow, hand;
    if (g.to) [elbow, hand] = ik(root, add(H, g.to), L.upper, L.fore, SIDE[g.bend]);
    else { elbow = add(root, dirDown(g.upper), L.upper); hand = add(elbow, dirDown(g.fore), L.fore); }
    return { shoulder: root, elbow, hand };
  });
  // stand on the floor
  let dy;
  if (p.hip !== undefined) dy = -p.hip;
  else {
    const low = [...legs.map(g => g.ankle[1] + 16 + Math.max(0, Math.sin(rad(g.foot))) * 40),
                 ...(p.handsDown ? arms.map(a => a.hand[1] + 14) : [])];
    dy = -Math.max(...low) - (p.lift || 0);
  }
  const mv = q => [q[0], q[1] + dy];
  H = mv(H);
  return { pose: name, torso: p.torso, u, n, hip: H, top: mv(top), shoulder: mv(sho), head: p.head ?? p.torso * 0.5,
    legs: legs.map(g => ({ hip: mv(g.hip), knee: mv(g.knee), ankle: mv(g.ankle), foot: g.foot })),
    arms: arms.map(a => ({ shoulder: mv(a.shoulder), elbow: mv(a.elbow), hand: mv(a.hand) })),
    hand: mv(arms[0].hand), hand2: mv(arms[1].hand) };
}

const tube = (pts, w, fill) => {
  const d = 'M' + pts.map(p => `${r1(p[0])},${r1(p[1])}`).join('L');
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 10}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${d}" fill="none" stroke="${fill}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
};
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

function shoe(ankle, tilt, fill) {          // cream trainer, sole flat unless tilted (toes down)
  const r = rad(tilt), c = Math.cos(r), s = Math.sin(r);
  const pt = ([x, y]) => [ankle[0] + x * c - y * s, ankle[1] + x * s + y * c];
  const pts = [[-20, -10], [12, -14], [44, -2], [52, 12], [-22, 16]].map(pt);
  return blob(pts, fill, { flat: true }) + stroke(pts, 4.6, { closed: true }) + stroke([pt([-22, 10]), pt([50, 10])], 3.2);
}
function hand(at, skin) { return `<circle cx="${r1(at[0])}" cy="${r1(at[1])}" r="17" fill="${skin}" stroke="${INK}" stroke-width="4.6"/>`; }

// The figure. spec: renderPerson-style spec (head, face, colours...) + rig: pose name,
// sleeves: 'tee' | 'tank'. Returns { svg, hand, hand2 }.
export function rigPerson(lib, spec, ctx) {
  const J = joints(spec.rig);
  const c = spec.colours || {}, col = !!style().colour;
  const top = col ? c.top : '#fff', dark = col ? c.dark : '#fff', skin = col ? c.skin : '#fff';
  const shoeC = col ? '#F1EBE0' : '#fff';
  const farT = col ? shade(top, 0.86) : top, farD = col ? shade(dark, 0.86) : dark, farS = col ? shade(skin, 0.9) : skin;
  const tank = spec.sleeves === 'tank';
  const leg = (g, D) => tube([g.hip, g.knee, g.ankle], 46, D);
  const arm = (a, T, K) => {
    const sl = lerp(a.shoulder, a.elbow, tank ? 0.18 : 0.62);
    return tube([a.shoulder, a.elbow, a.hand], 32, K) + tube([a.shoulder, sl], tank ? 30 : 40, tank ? K : T) + hand(a.hand, K);
  };
  const { hip: H, top: T0, u, n } = J;
  let s = '';
  // far arm and leg (behind the body, a shade darker)
  s += arm(J.arms[1], farT, farS);
  s += leg(J.legs[1], farD) + shoe(J.legs[1].ankle, J.legs[1].foot, shoeC);
  // torso: back line straight, chest a little rounder
  const at = (base, k, along = 0) => add(add(base, n, k), u, along);
  const torso = [at(H, -36, -6), at(H, 36, -6), at(H, 40, 70), at(T0, 44, -40), at(T0, 30, 0), at(T0, -28, 2), at(T0, -38, -40), at(H, -38, 80)];
  s += blob(torso, top) + stroke(torso, 5, { closed: true });
  if (tank) {                                   // tank top: bare shoulders, a strap
    const sh = [at(T0, 22, 2), at(T0, -26, 4), at(T0, -30, -34), at(T0, 20, -30)];
    s += blob(sh, skin, { flat: true }) + stroke([at(T0, 22, -2), at(T0, 14, -34)], 3.6) + stroke([at(T0, -24, 0), at(T0, -28, -34)], 3.6);
  }
  s += `<circle cx="${r1(H[0])}" cy="${r1(H[1])}" r="40" fill="${INK}"/><circle cx="${r1(H[0])}" cy="${r1(H[1])}" r="34" fill="${dark}"/>`;
  s += leg(J.legs[0], dark) + shoe(J.legs[0].ankle, J.legs[0].foot, shoeC);
  // neck + Peeps head (head frame: chin/neck point at about 48, 90)
  const neckTop = add(T0, u, L.neck);
  s += tube([add(T0, u, -6), neckTop], 30, skin);
  const tilt = J.head;
  const headS = `<g data-part="head-group" transform="translate(${r1(neckTop[0])} ${r1(neckTop[1])}) rotate(${r1(tilt)}) translate(-50 -86)">${renderHead(lib, spec, X, ctx)}</g>`;
  const front = POSES[spec.rig].headFront;      // arms raised past the head: keep the face visible
  if (!front) s += headS;
  // held object (between the far and the near hand)
  if (spec.object && GYM_HELD[spec.object]) s += GYM_HELD[spec.object](J);
  s += arm(J.arms[0], top, skin);
  if (front) s += headS;
  return { svg: `<g data-part="person" data-id="${spec.id || ''}" data-pose="${spec.rig}">${s}</g>`, hand: J.hand, hand2: J.hand2 };
}

// ---------------------------------------------------------------- materials
const C = () => style().colour;
const M = {
  get frame() { return C() ? '#6E767F' : '#fff'; },    // machine steel
  get frame2() { return C() ? '#8E969F' : '#fff'; },
  get pad() { return C() ? '#34363C' : '#fff'; },      // black upholstery
  get iron() { return C() ? '#2E3034' : '#fff'; },     // kettlebell, plates
  get plate() { return C() ? '#4A4E55' : '#fff'; },
  get screen() { return C() ? '#CFE0EC' : '#fff'; },
  get cable() { return INK; },
};
const bar = (a, b, w = 16, fill = M.frame) => tube([a, b], w, fill);          // a steel tube between two points
const rr = (x, y, w, h, rx, fill, sw = 5) => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${rx}" fill="${fill}" stroke="${INK}" stroke-width="${sw}"/>`;
const cable = pts => `<path d="M${pts.map(p => `${r1(p[0])},${r1(p[1])}`).join('L')}" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`;
const pulley = ([x, y], r = 20) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="${M.frame2}" stroke="${INK}" stroke-width="5"/><circle cx="${r1(x)}" cy="${r1(y)}" r="5" fill="${INK}"/>`;
function stack(x, y, w, h, n = 7) {             // weight stack: plates in a box frame
  let s = rr(x, y, w, h, 6, M.frame2);
  const ph = (h - 16) / n;
  for (let i = 0; i < n; i++) s += rr(x + 8, y + 8 + i * ph, w - 16, ph - 4, 3, M.plate, 3);
  return s;
}
const base = (x0, x1, h = 22) => rr(x0, -h, x1 - x0, h, 8, M.frame);
const seat = (cx, topY, w = 110) => rr(cx - w / 2, topY, w, 30, 14, M.pad) + bar([cx, topY + 30], [cx, -20], 18);
function backPad(x, y0, y1, w = 34, angle = 0, [px, py] = [x, y1]) {
  return `<g transform="rotate(${angle} ${px} ${py})">${rr(x - w, y0, w, y1 - y0, 14, M.pad)}</g>`;
}
const grip = ([x, y], h = 76) => rr(x - 12, y - h / 2, 24, h, 11, M.frame2, 5);     // upright handle

// ---------------------------------------------------------------- machines (opts.part: 'back' | 'front')
// Every machine is drawn for its user's pose, so a machine without a user still has the same shape.

// LAT PULLDOWN: tall column in front with the weight stack, a top beam reaching back over the seat,
// a cable from the top pulley straight DOWN to a wide bar; a round knee pad over the thighs.
// bar: 'down' (pulled to the chest) | 'up' (at the top, arms' reach above the head)
function latpulldown({ part = 'back', bar: where = 'down' } = {}) {
  const J = joints('pulldown');
  const knee = J.legs[0].knee;
  if (part === 'front') {         // knee pad over the thighs, just behind the knees
    const kx = knee[0] - 20, ky = knee[1] - 50;
    return bar([kx, ky + 30], [kx + 60, -330 + 30], 14) + rr(kx - 40, ky - 22, 80, 44, 22, M.pad);
  }
  const colX = 300, beamY = -720, pull = [J.hand[0] - 6, J.hand[1] - 4];
  const barY = where === 'down' ? pull[1] : -620, barX = pull[0];
  let s = base(-60, colX + 70);
  s += rr(colX - 20, beamY - 10, 64, 700 + 10, 10, M.frame);                 // column
  s += stack(colX - 10, -320, 84, 280);
  s += bar([colX, beamY], [barX - 10, beamY], 30, M.frame);                  // top beam back over the seat
  s += seat(0, -225 + 34);
  s += bar([knee[0] + 40, -330], [colX - 20, -300], 14);                     // knee pad arm to the column
  s += cable([[barX, barY], [barX, beamY + 24]]) + pulley([barX, beamY + 18], 22) + cable([[barX + 20, beamY + 10], [colX + 20, beamY + 10], [colX + 20, -330]]);
  // the wide bar, seen a little from the front: long, ends bent down
  if (where === 'up') s += latBar([barX, barY]);      // pulled down: the user holds it (GYM_HELD.latbar)
  return s;
}

// the wide bar, seen a little from the front: long, ends bent down (centre at c)
function latBar(c) {
  const [x, y] = c, x0 = x - 150, x1 = x + 120;
  return tube([[x0, y + 36], [x0 + 44, y], [x1 - 44, y], [x1, y + 36]], 16, M.frame2);
}
// SEATED ROW: low seat on a long rail, foot plate, cable running FORWARD (level) from the
// handle to a low pulley; the weight stack column in front.
function seatedrow({ part = 'back' } = {}) {
  if (part === 'front') return '';
  const J = joints('row');
  const foot = J.legs[0].ankle, h = [J.hand[0] + 16, J.hand[1]];
  const colX = 360;
  let s = rr(-90, -40, colX + 40 + 90, 40, 8, M.frame);                       // long low rail
  s += rr(colX - 10, -470, 70, 470, 10, M.frame) + stack(colX - 4, -460, 82, 250);
  s += rr(-62, -170 + 34, 130, 30, 14, M.pad) + bar([0, -136], [0, -40], 18);   // seat on a post
  s += `<g transform="rotate(-14 ${foot[0] + 34} ${foot[1]})">${rr(foot[0] + 22, foot[1] - 80, 26, 120, 10, M.frame2)}</g>` +
    bar([foot[0] + 40, foot[1] + 40], [foot[0] + 40, -30], 16);               // foot plate
  s += cable([h, [colX - 24, h[1]]]) + pulley([colX - 16, h[1]], 22) + cable([[colX - 4, h[1]], [colX + 24, h[1]], [colX + 24, -460]]);
  return s;
}

// CHEST PRESS: upright seat with a tall back pad; two handles on levers at chest height,
// pushed straight FORWARD. extended: false = handles near the chest (not pushed).
function chestpress({ part = 'back', extended = true } = {}) {
  if (part === 'front') return '';
  const J = joints('chestPress');
  const hy = J.hand[1], hx = extended ? J.hand[0] : joints('chestPressIn').hand[0];
  let s = base(-170, 250);
  s += rr(-170, -620, 60, 600, 10, M.frame) + stack(-160, -340, 70, 300, 6);  // tower behind
  s += bar([-110, -560], [-30, -560], 26);
  s += backPad(-38, -580, -200, 40) + seat(0, -225 + 34);
  s += bar([-60, hy], [hx, hy], 18, M.frame2) + bar([-120, hy - 140], [-60, hy], 18, M.frame2);   // lever from the tower to the handle
  s += grip([hx, hy]);
  return s;
}

// SHOULDER PRESS: the chest-press frame, handles straight UP above the head.
function shoulderpress({ part = 'back' } = {}) {
  if (part === 'front') return '';
  const J = joints('shoulderPress');
  const [hx, hy] = J.hand;
  let s = base(-170, 200);
  s += rr(-170, -620, 60, 600, 10, M.frame) + stack(-160, -340, 70, 300, 6);
  s += backPad(-38, -580, -200, 40) + seat(0, -225 + 34);
  s += bar([-110, hy + 40], [hx, hy + 40], 18, M.frame2) + bar([hx, hy + 40], [hx, hy], 18, M.frame2) + grip([hx, hy - 10], 50);
  return s;
}

// LEG PRESS: reclined seat low on a frame, a big foot plate up in front where the feet push.
function legpress({ part = 'back' } = {}) {
  if (part === 'front') return '';
  const J = joints('legPress');
  const f = J.legs[0].ankle;
  let s = base(-200, f[0] + 120);
  s += bar([f[0] + 40, f[1]], [f[0] + 90, -22], 22) + bar([-40, -60], [f[0] + 60, -60], 18);
  s += `<g transform="rotate(-34 ${f[0] + 22} ${f[1]})">${rr(f[0] + 18, f[1] - 90, 30, 180, 10, M.frame2)}</g>`;
  s += backPad(-40, -480, -110, 40, -58, [0, -110]) + rr(-60, -130 + 34, 130, 28, 14, M.pad) + bar([0, -70], [0, -22], 18);
  s += stack(-230, -360, 70, 330, 6);
  return s;
}

// STAIR MACHINE: a moving staircase inside a slanted frame, handrails, a console on top.
function stairmachine({ part = 'back' } = {}) {
  if (part === 'front') {                     // the near side rail (over the legs)
    const J = joints('stairs');
    const a = [J.hand[0], J.hand[1]];
    return bar([a[0] - 40, a[1] + 6], [a[0] + 70, a[1] - 4], 14) + bar([a[0] + 70, a[1] - 4], [a[0] + 120, a[1] + 120], 14);
  }
  const J = joints('stairs');
  const low = J.legs[1].ankle[1] + 16, rise = 70, run = 92;
  const x0 = J.legs[1].ankle[0] - 50;
  let s = '';
  // slanted side frame behind the steps
  const fr = [[x0 - 70, 0], [x0 + 3 * run + 120, 0], [x0 + 3 * run + 120, low - 3 * rise - 30], [x0 + 3 * run + 60, low - 3 * rise - 30], [x0 - 70, low + 30]];
  s += `<polygon points="${P(fr)}" fill="${M.frame}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;
  for (let i = -1; i < 3; i++) {             // step treads: dark rubber with a light nose
    const y = low - i * rise, x = x0 + i * run;
    s += rr(x, y, run + 6, 22, 5, M.pad) + rr(x, y + 22, run + 6, rise - 22, 3, M.frame2, 3.6);
  }
  const cx = x0 + 3 * run + 70, cy = low - 3 * rise - 30;
  s += bar([cx, cy], [cx + 10, cy - 230], 26);                               // console post
  s += rr(cx - 50, cy - 300, 110, 74, 12, M.frame) + rr(cx - 36, cy - 288, 82, 46, 6, M.screen, 4);
  const a = J.hand2;
  s += bar([a[0] - 40, a[1] + 6], [a[0] + 70, a[1] - 4], 14) + bar([a[0] + 70, a[1] - 4], [cx, cy - 120], 14);  // far rail
  return s;
}

// TREADMILL: low flat belt, uprights in front, console and a handrail.
function treadmill({ part = 'back' } = {}) {
  if (part === 'front') return '';
  const lift = 50;
  let s = rr(-240, -lift, 520, lift, 16, M.frame) + rr(-230, -lift - 4, 500, 16, 8, M.pad, 4);
  s += `<circle cx="-222" cy="${-lift / 2}" r="14" fill="${M.frame2}" stroke="${INK}" stroke-width="4"/><circle cx="262" cy="${-lift / 2}" r="14" fill="${M.frame2}" stroke="${INK}" stroke-width="4"/>`;
  s += bar([250, -lift], [300, -440], 24) + rr(240, -520, 130, 80, 12, M.frame) + rr(256, -506, 98, 50, 6, M.screen, 4);
  s += bar([300, -400], [120, -360], 14);
  return s;
}

// EXERCISE BIKE: upright stationary bike: heavy base, flywheel cover in front, seat, handlebar.
function exercisebike({ part = 'back' } = {}) {
  const J = joints('bikeSit');
  const crank = lerp(J.legs[0].ankle, J.legs[1].ankle, 0.5);
  if (part === 'front') {
    return bar([J.legs[0].ankle[0] - 22, J.legs[0].ankle[1] + 18], [J.legs[0].ankle[0] + 34, J.legs[0].ankle[1] + 18], 10) +
      bar(crank, J.legs[0].ankle, 10) + `<circle cx="${r1(crank[0])}" cy="${r1(crank[1])}" r="18" fill="${M.frame2}" stroke="${INK}" stroke-width="4.6"/>`;
  }
  let s = rr(-120, -26, 380, 26, 10, M.frame);
  s += `<path d="M${r1(crank[0] - 40)},${r1(crank[1] + 10)} L${r1(crank[0] + 150)},-26 L${r1(crank[0] + 200)},-26 L${r1(crank[0] + 170)},${r1(crank[1] - 130)} L${r1(crank[0] + 40)},${r1(crank[1] - 60)} Z" fill="${M.frame2}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;
  s += `<circle cx="${r1(crank[0] + 120)}" cy="${r1(crank[1] - 20)}" r="66" fill="${M.frame}" stroke="${INK}" stroke-width="5"/>`;
  s += bar([-10, -330 + 50], [crank[0] - 20, -26], 22) + rr(-60, -330 + 32, 120, 26, 12, M.pad);
  s += bar([crank[0] + 150, -40], [J.hand[0] - 10, J.hand[1] + 20], 22) + bar([J.hand[0] - 50, J.hand[1] + 6], [J.hand[0] + 20, J.hand[1]], 14);
  s += bar(crank, J.legs[1].ankle, 10, M.frame) + bar([J.legs[1].ankle[0] - 22, J.legs[1].ankle[1] + 18], [J.legs[1].ankle[0] + 30, J.legs[1].ankle[1] + 18], 10);
  return s;
}

// SLED: low steel sled with weight plates stacked on it and two tall upright poles at the back.
// Without a user the poles stand at x = 0. user: 'sledPush' = the sled sits where that pose's hands
// hold the pole tops (same x / scale as the user). pullFrom: scene distance to a user facing left in
// 'sledPull' (pulling a rope tied to the front of the sled); scale: the prop's scale.
function sled({ user = null, pullFrom = null, scale = 1, handY = null, ropeEnd = null } = {}) {   // handY / ropeEnd: for a Peeps-pose user (hand height above the floor / rope end in the sled frame)
  let ox = 0;
  if (user) { const J = joints(user); ox = J.hand[0] + 4; }
  let s = '';
  s += `<path d="M-30,-4 L250,-4 L268,-30 L250,-52 L-20,-52 L-36,-30 Z" fill="${M.frame}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;
  for (let i = 0; i < 3; i++) s += `<ellipse cx="120" cy="${-70 - i * 30}" rx="96" ry="22" fill="${M.plate}" stroke="${INK}" stroke-width="4.6"/>`;
  s += bar([120, -52], [120, -150], 14);
  const pt = handY !== null ? -handY + 6 : user ? joints(user).hand[1] + 6 : -330;
  s += bar([-12, -46], [-6, pt + 8], 20) + bar([0, -50], [6, pt], 20);        // two upright poles
  if (pullFrom !== null || ropeEnd) {
    const end = ropeEnd || (() => { const J = joints('sledPull'); return [pullFrom / scale - J.hand[0], J.hand[1]]; })();
    const d = `M262,-30 Q${r1((262 + end[0]) / 2)},-10 ${r1(end[0])},${r1(end[1])}`;
    s += `<path d="${d}" fill="none" stroke="${INK}" stroke-width="14" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${C() ? '#C9B58E' : '#fff'}" stroke-width="6" stroke-linecap="round"/>`;
  }
  return ox ? `<g transform="translate(${r1(ox)} 0)">${s}</g>` : s;
}
// Padded gym bench (seat top at y = -160); at the same x as a 'benchSit' user it sits under the hip.
function gymbench({ w = 300 } = {}) {
  const x0 = -130;
  return rr(x0 + 14, -140, 26, 140, 6, M.frame) + rr(x0 + w - 40, -140, 26, 140, 6, M.frame) + rr(x0, -162, w, 34, 16, M.pad);
}

// ---------------------------------------------------------------- free weights (hand frame: handle at 0,0, hanging +y)
function kettlebellShape() {
  const I = M.iron;
  return `<path d="M-26,8 L-30,-22 Q-30,-46 0,-46 Q30,-46 30,-22 L26,8" fill="none" stroke="${INK}" stroke-width="22" stroke-linecap="round"/>` +
    `<path d="M-26,8 L-30,-22 Q-30,-46 0,-46 Q30,-46 30,-22 L26,8" fill="none" stroke="${I}" stroke-width="11" stroke-linecap="round"/>` +
    `<circle cx="0" cy="58" r="58" fill="${I}" stroke="${INK}" stroke-width="5"/>` +
    `<path d="M-30,30 Q-36,52 -24,76" fill="none" stroke="${C() ? '#6A6F77' : INK}" stroke-width="6" stroke-linecap="round"/>` +
    `<rect x="-36" y="104" width="72" height="16" rx="6" fill="${I}" stroke="${INK}" stroke-width="4.6"/>`;
}
function dumbbellShape() {      // axis tilted (seen a little from the front), hex heads at both ends
  const I = M.iron;
  const head = x => `<g transform="translate(${x} 0)"><polygon points="-26,-44 26,-44 34,0 26,44 -26,44 -34,0" fill="${I}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></g>`;
  return `<g transform="rotate(-62)">` + `<path d="M-80,0 L80,0" stroke="${INK}" stroke-width="24" stroke-linecap="round"/><path d="M-80,0 L80,0" stroke="${M.frame2}" stroke-width="13" stroke-linecap="round"/>` +
    head(-82) + head(82) + '</g>';
}
function medballShape() {
  const I = C() ? '#5A4636' : '#fff';
  return `<circle cx="0" cy="0" r="74" fill="${I}" stroke="${INK}" stroke-width="5"/>` +
    `<path d="M-74,0 Q0,30 74,0 M0,-74 Q-28,0 0,74" fill="none" stroke="${INK}" stroke-width="4"/>`;
}
// on the floor (bottom-centre at 0,0)
function kettlebell(o = {}) { return 'kind' in o ? `<g transform="translate(0 -120)">${kettlebellShape()}</g>` : kettlebellShape(); }   // held (Peeps hand): hangs from the fist
function dumbbell(o = {}) { return 'kind' in o ? `<g transform="translate(0 -46) rotate(62)">${dumbbellShape()}</g>` : `<g transform="rotate(62)">${dumbbellShape()}</g>`; }
function medball(o = {}) { return `<g transform="translate(${'kind' in o ? 0 : 34} -74)">${medballShape()}</g>`; }

// motion marks: the swing's arc from the floor up to the hands
function swingArc(J) {
  const h = lerp(J.hand, J.hand2, 0.5);
  const c = [J.shoulder[0], J.shoulder[1]], R = Math.hypot(h[0] - c[0], h[1] - c[1]) + 40;
  const a0 = Math.atan2(h[1] - c[1], h[0] - c[0]) + 0.2, a1 = a0 + 1.0;
  const pt = (a, r) => [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
  let s = '';
  for (const r of [R + 40, R + 80]) {
    const p0 = pt(a0, r), p1 = pt(a1, r);
    s += `<path d="M${r1(p1[0])},${r1(p1[1])} A${r1(r)},${r1(r)} 0 0 0 ${r1(p0[0])},${r1(p0[1])}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 16"/>`;
  }
  return s;
}
// two-handed holds, drawn between the far and the near arm
const armAngle = J => { const a = J.arms[0]; return Math.atan2(a.hand[0] - a.elbow[0], a.hand[1] - a.elbow[1]) * 180 / Math.PI; };
export const GYM_HELD = {
  kettlebell: J => swingArc(J) + `<g transform="translate(${r1(J.hand[0])} ${r1(J.hand[1])}) rotate(${r1(-armAngle(J))}) translate(0 50)">${kettlebellShape()}</g>`,
  dumbbell: J => swingArc(J) + `<g transform="translate(${r1(J.hand[0] + 6)} ${r1(J.hand[1])})">${dumbbellShape()}</g>`,
  medball: J => swingArc(J) + `<g transform="translate(${r1(J.hand[0] + 56)} ${r1(J.hand[1] + 4)})">${medballShape()}</g>`,
  latbar: J => cable([[J.hand[0] - 6, J.hand[1]], [J.hand[0] - 6, J.hand[1] - 120]]) + latBar([J.hand[0] - 6, J.hand[1] - 4]),
  rowhandle: J => rr(J.hand[0] - 4, J.hand[1] - 34, 30, 68, 13, M.frame2, 5),
  waterbottle: J => `<g transform="translate(${r1(J.hand[0])} ${r1(J.hand[1])})">${bottle()}</g>`,
};
// water bottle (hand frame: grip at 0,0, cap up)
function bottle() {
  const B = C() ? '#9CC3D9' : '#fff';
  return rr(-20, -78, 40, 120, 14, B) + rr(-14, -98, 28, 24, 6, C() ? '#34363C' : '#fff', 4);
}
function waterbottle() { return `<g transform="translate(0 -42)">${bottle()}</g>`; }

// ---------------------------------------------------------------- the store (s5-5-p4)
// Hand basket, hanging from its handle (hand frame: handle top at 0,0). items: which of
// 'milk' 'eggs' 'bread' stick out of it; each is big and separate (one missing = obvious).
function basket({ items = ['milk', 'eggs', 'bread'] } = {}) {
  const B = C() ? '#5E6F7C' : '#fff';           // wire basket: muted slate-blue
  const W = 270, top = 150, depth = 120;
  let s = `<path d="M${-W / 2 + 30},${top} Q0,-20 ${W / 2 - 30},${top}" fill="none" stroke="${INK}" stroke-width="16" stroke-linecap="round"/>` +
    `<path d="M${-W / 2 + 30},${top} Q0,-20 ${W / 2 - 30},${top}" fill="none" stroke="${B}" stroke-width="7" stroke-linecap="round"/>`;
  const has = k => items.includes(k);
  // left slot: milk jug (white, grey cap) or a can (blue)
  if (has('milk')) {
    const MK = C() ? '#FBFBF8' : '#fff';
    s += `<path d="M-120,${top + 30} L-120,${top - 80} Q-120,${top - 108} -96,${top - 120} L-80,${top - 130} L-50,${top - 130} L-50,${top - 80} L-24,${top - 68} L-24,${top + 30} Z" fill="${MK}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>` +
      rr(-82, top - 154, 34, 26, 5, C() ? '#B8BCC2' : '#fff', 4) +
      `<path d="M-96,${top - 108} Q-108,${top - 80} -86,${top - 70}" fill="none" stroke="${INK}" stroke-width="4"/>`;
  } else if (has('can')) {
    const CB = C() ? '#172B78' : '#fff', CL = C() ? '#B8BCC2' : '#fff';
    s += rr(-116, top - 110, 88, 140, 10, CB) + `<ellipse cx="-72" cy="${top - 110}" rx="44" ry="12" fill="${CL}" stroke="${INK}" stroke-width="4.6"/>` +
      rr(-116, top - 70, 88, 40, 0, C() ? '#F4EEE3' : '#fff', 4);
  }
  // right slot: bread loaf (tan) or a bunch of bananas (yellow)
  if (has('bread')) {
    const BR = C() ? '#C98F4E' : '#fff';
    s += `<g transform="rotate(14 66 ${top})">` + rr(30, top - 170, 86, 210, 34, BR) +
      [0, 1, 2].map(i => `<path d="M42,${top - 126 + i * 44} Q73,${top - 144 + i * 44} 104,${top - 126 + i * 44}" fill="none" stroke="${INK}" stroke-width="4.4"/>`).join('') + '</g>';
  } else if (has('bananas')) {
    const Y = C() ? '#F6C324' : '#fff';
    const banana = `<path d="M-90,-6 Q-10,60 86,-34 L92,-30 Q0,30 -84,-22 Z" fill="${Y}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>` +
      `<path d="M86,-34 l14,-12" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><circle cx="-88" cy="-12" r="5" fill="${INK}"/>`;
    for (const rot of [-62, -88, -114])                                 // a bunch of three fanned out, stems together at the top
      s += `<g transform="translate(70 ${top - 150}) rotate(${rot}) translate(-86 34)">${banana}</g>`;
  }
  // middle slot: open egg carton (eggs) or red apples
  if (has('eggs')) {
    const EC = C() ? '#C9B79A' : '#fff', EG = C() ? '#F6EEDF' : '#fff';
    s += `<path d="M-70,${top - 24} L54,${top - 38} L60,${top + 30} L-66,${top + 34} Z" fill="${EC}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;
    for (const [x, y] of [[-46, -36], [-10, -40], [26, -44], [-40, -12], [-4, -16], [32, -20]])
      s += `<ellipse cx="${x}" cy="${top + y}" rx="20" ry="25" fill="${EG}" stroke="${INK}" stroke-width="4.6"/>`;
  } else if (has('apples')) {
    const R = C() ? '#FA5441' : '#fff';
    for (const [x, y] of [[-40, -30], [6, -40], [-18, 4], [30, -2]])
      s += `<circle cx="${x}" cy="${top + y}" r="30" fill="${R}" stroke="${INK}" stroke-width="5"/>` +
        `<path d="M${x},${top + y - 28} l4,-16" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`;
  }
  const body = [[-W / 2, top], [W / 2, top], [W / 2 - 22, top + depth], [-W / 2 + 22, top + depth]];
  s += `<polygon points="${P(body)}" fill="${B}" stroke="${INK}" stroke-width="5.4" stroke-linejoin="round"/>`;
  for (let i = 1; i < 6; i++) { const x = -W / 2 + i * W / 6; s += `<path d="M${r1(x)},${top + 8} L${r1(x * 0.85)},${top + depth - 8}" stroke="${C() ? '#C9D2D8' : INK}" stroke-width="4"/>`; }
  s += `<path d="M${-W / 2 + 10},${top + depth / 2} L${W / 2 - 10},${top + depth / 2}" stroke="${C() ? '#C9D2D8' : INK}" stroke-width="4"/>`;
  return s;
}

// ---------------------------------------------------------------- car riders, rain (s5-4-p1)
// Steering wheel seen from the side (scene frame, centre at 0,0): a tilted ring and its column.
function steering() {
  const L2 = C() ? '#8E969F' : '#fff';
  return `<path d="M0,0 L70,44" stroke="${INK}" stroke-width="18" stroke-linecap="round"/>` +
    `<ellipse cx="0" cy="0" rx="22" ry="58" transform="rotate(-22)" fill="none" stroke="${INK}" stroke-width="24"/>` +
    `<ellipse cx="0" cy="0" rx="22" ry="58" transform="rotate(-22)" fill="none" stroke="${L2}" stroke-width="12"/>`;
}
export function rain([x0, y0, x1, y1]) {
  let s = '';
  for (let i = 0, y = y0 + 10; y < y1; y += 70, i++)
    for (let x = x0 + (i % 2) * 40; x < x1; x += 80)
      s += `<path d="M${x},${y} l-10,34" stroke="${C() ? '#5F7F9C' : INK}" stroke-width="5" stroke-linecap="round"/>`;
  return s;
}

Object.assign(X.OBJECTS, { latpulldown, seatedrow, chestpress, shoulderpress, legpress, stairmachine, treadmill, exercisebike,
  sled, gymbench, kettlebell, dumbbell, medball, waterbottle, basket, steering });
// machines with a part that goes over their user (knee pad, rail, pedal): drawn twice, back and front
export const LAYERED = new Set(['latpulldown', 'stairmachine', 'exercisebike']);
// foils swap ONE item for a clearly different one, in a colour nothing else in the picture uses
const basketNoMilk = () => basket({ items: ['can', 'eggs', 'bread'] }), basketNoEggs = () => basket({ items: ['milk', 'apples', 'bread'] }),
  basketNoBread = () => basket({ items: ['milk', 'eggs', 'bananas'] });
Object.assign(X.OBJECTS, { latbar: () => '', rowhandle: () => '', basketNoMilk, basketNoEggs, basketNoBread });
Object.assign(X.HELD, { basket: 'translate(0 -80) scale(1.25)', basketNoMilk: 'translate(0 -80) scale(1.25)', basketNoEggs: 'translate(0 -80) scale(1.25)', basketNoBread: 'translate(0 -80) scale(1.25)', waterbottle: '' });
['basket', 'basketNoMilk', 'basketNoEggs', 'basketNoBread', 'kettlebell', 'dumbbell'].forEach(k => X.GRIP.add(k));
