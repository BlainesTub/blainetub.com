// Open Peeps composer: builds a person (and scene) as an SVG string from the normalised
// parts library in assets/peeps/parts.json (Open Peeps by Pablo Stanley, CC0).
// Every part is wrapped in <g data-part="..."> so build mode can find and swap it.
//
// Coordinates: the "person frame" has the pose (body) origin at 0,0. The head group sits
// at the pose's `neck` anchor; face / facial hair / accessory sit at fixed head anchors.
//
// Two looks:
//  - ink (default): Open Peeps classic, white fills and black ink.
//  - colour ({colour:true, shade:true}): fills recoloured (clothes, skin), solid black ink
//    areas (trousers, hair, beards) recoloured by an SVG morphology filter that keeps only
//    the thick parts of the ink (erode, then dilate), and one soft cel-shadow per fill.
//    Needs a real browser renderer (Chromium/Firefox/Safari); cairosvg ignores the filter.

import { setStyle, fillD, stroke } from './extras.js';

export async function loadPeeps(url = 'assets/peeps/parts.json') {
  const r = await fetch(url);
  return r.json();
}

const INK = '#000';
const SHOE = '#F1EBE0';
let UID = 0;

// Per-<svg> context: unique ids and collected <defs>.
export function newContext() {
  const u = (++UID).toString(36);
  let n = 0;
  const ctx = { defs: [], id: p => `${p}${u}_${++n}`, mass: {} };
  // filter that recolours the thick (solid) parts of black ink, leaving a thin black rim
  ctx.massFilter = colour => {
    if (ctx.mass[colour]) return ctx.mass[colour];
    const id = ctx.id('m');
    ctx.defs.push(`<filter id="${id}" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">` +
      `<feMorphology in="SourceAlpha" operator="erode" radius="3.6" result="e"/>` +
      `<feMorphology in="e" operator="dilate" radius="2.5" result="o"/>` +
      `<feFlood flood-color="${colour}"/><feComposite in2="o" operator="in" result="m"/>` +
      `<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="m"/></feMerge></filter>`);
    return (ctx.mass[colour] = id);
  };
  return ctx;
}

// Paint one library part (ink mode). colour = fill for its background path(s).
export function paintPart(part, fill = '#fff', ink = INK) {
  return part.paths.map(p =>
    `<path d="${p.d}" fill="${p.role === 'ink' ? ink : fill}"/>`).join('');
}

// Colour mode: fill (shaded) + optional skin patches clipped to the fill + ink with masses.
function paintColour(part, ctx, { fill, mass, patches = [], skin, shoes = [], hideFill = false }) {
  let s = '';
  const fills = part.paths.filter(p => p.role === 'fill');
  if (!hideFill) for (const p of fills) s += fillD(p.d, fill);
  if ((patches.length || shoes.length) && fills.length) {
    const id = ctx.id('k');
    ctx.defs.push(`<clipPath id="${id}">${fills.map(p => `<path d="${p.d}"/>`).join('')}</clipPath>`);
    s += `<g clip-path="url(#${id})">${patches.map(pts => `<path d="M${pts.join('L')}Z" fill="${skin}"/>`).join('')}` +
      `${shoes.map(pts => `<path d="M${pts.join('L')}Z" fill="${SHOE}"/>`).join('')}</g>`;
  }
  const ink = part.paths.filter(p => p.role === 'ink').map(p => `<path d="${p.d}" fill="${INK}"/>`).join('');
  s += mass ? `<g filter="url(#${ctx.massFilter(mass)})">${ink}</g>` : ink;
  return s;
}

// Measured anchors per pose, in the pose's own frame (read off gallery.html?grid&big).
// hand: the hand that holds a lead; ground: y of the soles; seat: y of the bottom (sitting).
// skin: polygons (clipped to the body fill) where arms / hands / neck show skin.
const WALK_SKIN = [
  [[54, 74], [93, 80], [91, 100], [90, 122], [100, 133], [112, 150], [124, 168], [136, 184], [150, 196], [162, 200],
   [158, 214], [142, 220], [126, 216], [110, 198], [90, 178], [70, 160], [56, 130], [52, 100]],
  [[190, 78], [206, 74], [214, 76], [212, 150], [210, 188], [200, 186], [194, 165], [190, 130], [189, 100]],
  [[116, -12], [174, -12], [172, 12], [160, 22], [148, 27], [134, 24], [121, 13]],
];
// shoes (and socks) stay cream instead of taking the top colour
const WALK_SHOES = [[[26, 350], [88, 346], [98, 454], [26, 458]], [[150, 394], [248, 394], [252, 478], [150, 478]]];
export const POSE_ANCHORS = {
  'standing/walking-1': { hand: [128, 216], hand2: [204, 190], ground: 474, skin: WALK_SKIN, shoes: WALK_SHOES },
  'standing/walking-2': { hand: [128, 216], ground: 472, skin: WALK_SKIN, shoes: WALK_SHOES },
  'standing/walking-3': { hand: [128, 216], ground: 474, skin: WALK_SKIN, shoes: WALK_SHOES },
  'standing/shirt-3': { skin: [
    [[76, 199], [104, 197], [110, 215], [106, 242], [80, 244], [74, 215]],
    [[212, 199], [238, 194], [242, 220], [234, 246], [212, 246], [208, 220]],
    [[118, -12], [166, -12], [163, 15], [150, 26], [124, 12]]] },
  // reach: one arm held out, open palm (giving / receiving / working at a sink)
  'standing/robot_dance-1': { hand: [258, 134], hand2: [56, 204], ground: 488, gloves: [[262, 133, 0], [55, 192, 95]], skin: [
    [[236, 108], [300, 108], [300, 158], [236, 160]],
    [[34, 152], [58, 150], [68, 180], [76, 212], [52, 220], [34, 196]],
    [[120, -15], [170, -15], [166, 18], [158, 40], [150, 45], [138, 35], [126, 15]]],
    apron: { cx: 116, top: 60, bib: 60, waist: 196, waistW: 118, hem: 380, hemW: 128, neck: [142, 22] } },
  // stand: relaxed standing, one hand at the hip
  'standing/resting-1': { hand: [216, 206], ground: 476, gloves: [[140, 196, 100], [213, 198, 90]], skin: [
    [[116, 176], [140, 168], [162, 190], [162, 216], [128, 216], [116, 196]],
    [[202, 180], [224, 178], [224, 214], [202, 214]],
    [[110, -15], [178, -15], [172, 20], [160, 32], [140, 34], [122, 22]]],
    shoes: [[[84, 415], [182, 415], [184, 478], [84, 478]], [[208, 408], [266, 408], [266, 462], [208, 462]]],
    apron: { cx: 152, top: 56, bib: 62, waist: 184, waistW: 118, hem: 350, hemW: 128, neck: [146, 22] },
    front: [[28, 40], [72, 38], [100, 118], [132, 155], [162, 174], [166, 180], [118, 180], [50, 178], [30, 150]] },
  // point: one arm raised, index finger out (the hand anchor is the other, lowered hand: cane)
  'standing/pointing_finger-1': { hand: [76, 198], wave: [292, 40], ground: 424, skin: [
    [[262, 72], [284, 50], [282, 12], [306, 12], [308, 86], [270, 86]],
    [[60, 178], [84, 170], [96, 180], [94, 214], [60, 214]],
    [[108, -15], [184, -15], [178, 18], [165, 36], [145, 42], [125, 36], [112, 20]]] },
  'sitting/wheelchair': { ground: 398, skin: [
    [[244, 60], [262, 44], [256, 8], [306, 8], [306, 72], [258, 74]],
    [[102, 118], [126, 110], [160, 124], [160, 142], [118, 142]],
    [[100, -15], [156, -15], [150, 8], [130, 14], [108, 8]]] },
  'sitting/bike': { hand: [180, 135], ground: 574, skin: [
    [[152, 118], [214, 122], [216, 152], [166, 162], [150, 142]],
    [[96, -15], [150, -15], [140, 10], [122, 22], [104, 14]]] },
  // crouch: squatting at a car wheel, forearms on the knees (no seat: no bench is drawn).
  // The shirt is the solid ink here (colour: dark) and the trousers the fill (colour: top),
  // so scenes swap Joe's two colours for this pose (index.js SWAP_COLOURS).
  'sitting/mid-1': { hand: [162, 178], ground: 280, skin: [
    [[28, 62], [44, 58], [60, 96], [80, 118], [86, 140], [84, 164], [70, 170], [54, 168], [50, 150], [48, 120], [34, 104], [26, 80]],
    [[156, 70], [188, 54], [212, 114], [176, 130], [174, 146], [182, 170], [170, 192], [150, 192], [144, 154], [152, 134], [164, 106], [170, 96]],
    [[96, -12], [154, -12], [152, 14], [140, 34], [124, 38], [108, 30], [98, 14]]],
    shoes: [[[14, 222], [80, 222], [80, 284], [14, 284]], [[86, 196], [140, 196], [140, 272], [86, 272]]] },
  'sitting/crossed_legs': { hand: [214, 150], ground: 362, seat: 202,
    shoes: [[[262, 128], [352, 128], [352, 196], [262, 196]], [[196, 300], [292, 300], [292, 374], [196, 374]]], skin: [
    [[188, 131], [205, 136], [222, 135], [228, 146], [224, 164], [194, 164], [185, 148]],
    [[96, -12], [154, -12], [151, 16], [140, 28], [128, 32], [112, 26], [99, 14]]] },
};

// The head group alone (head frame: neck anchor = 0,0), also used for lying people.
export function renderHead(lib, spec, extras = {}, ctx = null) {
  const P = lib.parts, A = lib.headAnchors, c = spec.colours || {};
  const colour = !!(ctx && spec.colours);
  const at = ([x, y], inner, part) => `<g data-part="${part}" transform="translate(${x} ${y})">${inner}</g>`;
  const paint = (part, o) => colour ? paintColour(part, ctx, o) : paintPart(part, o.inkFill || '#fff');
  let head = '';
  const headPart = P.head[spec.head];
  if (headPart) head += at([0, 0], paint(headPart, { fill: c.skin, mass: c.hair }), 'head');
  if (spec.face && P.face[spec.face]) head += at(A.face, paint(P.face[spec.face], { fill: c.skin }), 'face');
  if (spec.facialHair && P.facialHair[spec.facialHair]) head += at(A.facialHair, paint(P.facialHair[spec.facialHair], { fill: c.skin, mass: c.beard || c.hair }), 'facial-hair');
  if (spec.accessory && P.accessory[spec.accessory]) head += at(A.accessory, paint(P.accessory[spec.accessory], { fill: c.skin, hideFill: true }), 'accessory');
  if (spec.hat && extras.hat) head += `<g data-part="hat" data-colour="${spec.hat.colour}">${extras.hat(spec.hat.colour)}</g>`;
  if (spec.cap && extras.cap) head += `<g data-part="cap" data-colour="${spec.cap.colour}">${extras.cap(spec.cap.colour)}</g>`;
  if (spec.beanie && extras.beanie) head += `<g data-part="beanie" data-colour="${spec.beanie.colour}">${extras.beanie(spec.beanie.colour)}</g>`;
  return head;
}

// spec: { pose:'standing/walking-1', head:'Long', face:'Smiling', facialHair, accessory,
//         colours:{ skin, hair, top, dark }, hat:{colour}, scarf:{colour},
//         items:[{ part, anchor:'head'|'neck'|'hand', svg }], id }
export function renderPerson(lib, spec, extras = {}, ctx = null) {
  const P = lib.parts;
  const [kind, poseName] = spec.pose.split('/');
  const pose = P[kind][poseName];
  if (!pose) throw new Error('unknown pose ' + spec.pose);
  const c = spec.colours || {};
  const colour = !!(ctx && spec.colours);
  const [nx, ny] = pose.neck;
  const A = lib.headAnchors;
  const pa = POSE_ANCHORS[spec.pose] || {};
  const at = ([x, y], inner, part) =>
    `<g data-part="${part}" transform="translate(${x} ${y})">${inner}</g>`;
  const paint = (part, o) => colour ? paintColour(part, ctx, o) : paintPart(part, o.inkFill || '#fff');
  let head = renderHead(lib, spec, extras, ctx);
  let held = '';
  for (const it of spec.items || []) {
    const svgi = `<g data-part="${it.part}">${it.svg}</g>`;
    if (it.anchor === 'head') head += svgi;
    else if (it.anchor === 'hand' && pa.hand) held += `<g transform="translate(${pa.hand})">${svgi}</g>`;
    else held += `<g transform="translate(${nx} ${ny})">${svgi}</g>`;
  }
  let neckwear = '';
  if (spec.scarf && extras.scarf) neckwear = `<g data-part="scarf" data-colour="${spec.scarf.colour}" transform="translate(${nx} ${ny})">${extras.scarf(spec.scarf.colour)}</g>`;
  const bodyInner = paint(pose, { fill: c.top, mass: c.dark, patches: pa.skin, shoes: pa.shoes, skin: c.skin });
  let body = `<g data-part="pose" data-pose="${spec.pose}">${bodyInner}</g>`;
  if (spec.apron && extras.apron && pa.apron) {
    body += `<g data-part="apron" data-colour="${spec.apron.colour}">${extras.apron(spec.apron.colour, pa.apron)}</g>`;
    if (pa.front && ctx) {             // the arm that crosses the apron is drawn again on top
      const id = ctx.id('f');
      ctx.defs.push(`<clipPath id="${id}"><path d="M${pa.front.join('L')}Z"/></clipPath>`);
      body += `<g clip-path="url(#${id})">${bodyInner}</g>`;
    }
  }
  if (spec.object2 && extras.OBJECTS?.[spec.object2] && pa.hand2)
    held += `<g data-part="held" data-object="${spec.object2}" transform="translate(${pa.hand2}) ${extras.HELD[spec.object2] || ''}">${extras.OBJECTS[spec.object2]({ len: (pa.ground ?? 474) - pa.hand2[1] - 6 })}</g>`;
  if (spec.object && extras.OBJECTS?.[spec.object] && pa.hand)
    held += `<g data-part="held" data-object="${spec.object}" transform="translate(${pa.hand}) ${(spec.use && extras.HELD[spec.object + (spec.use === true ? 'Work' : spec.use)]) || extras.HELD[spec.object] || ''}${spec.heldScale ? ` scale(${spec.heldScale})` : ''}">${extras.OBJECTS[spec.object]({ len: (pa.ground ?? 474) - pa.hand[1] - 6, ...(spec.objectOpts || {}) })}</g>`;
  if (spec.object && extras.GRIP?.has(spec.object) && pa.hand && extras.fist) held += `<g data-part="grip" transform="translate(${pa.hand})">${extras.fist(c.skin || '#fff')}</g>`;
  if (spec.gloves && pa.gloves && extras.glove)          // work gloves over both hands (on top of what they hold)
    for (const [gx, gy, ga] of pa.gloves) held += `<g data-part="glove" transform="translate(${gx} ${gy}) rotate(${ga}) scale(1.25)">${extras.glove(spec.gloves)}</g>`;
  if (spec.wave && pa.wave && extras.openHand && !spec.waveObject) held += `<g data-part="wave" transform="translate(${pa.wave})">${extras.openHand(c.skin || '#fff')}</g>`;
  if (spec.waveObject && pa.wave && extras.OBJECTS?.[spec.waveObject])       // something held in the raised hand (a phone)
    held += `<g data-part="held" data-object="${spec.waveObject}" transform="translate(${pa.wave}) ${extras.HELD[spec.waveObject] || ''}${spec.heldScale ? ` scale(${spec.heldScale})` : ''}">${extras.OBJECTS[spec.waveObject]({ skin: c.skin })}</g>`;
  return `<g data-part="person" data-id="${spec.id || ''}">${body}${neckwear}<g data-part="head-group" transform="translate(${nx} ${ny})">${head}</g>${held}</g>`;
}

// Named anchors of a person in the person frame (pose origin = 0,0).
export function personAnchors(lib, spec) {
  const [kind, name] = spec.pose.split('/');
  const pose = lib.parts[kind][name];
  const pa = POSE_ANCHORS[spec.pose] || {};
  return { neck: pose.neck, head: pose.neck, hand: pa.hand || null, ground: pa.ground ?? pose.box[3] };
}

// Wrap content in an <svg>. box = [x0,y0,x1,y1]; pad in user units.
export function svgWrap(inner, box, pad = 10, title = '', defs = '') {
  const [x0, y0, x1, y1] = box;
  const w = x1 - x0 + 2 * pad, h = y1 - y0 + 2 * pad;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0 - pad} ${y0 - pad} ${w} ${h}" fill-rule="evenodd" role="img"${title ? ` aria-label="${title}"` : ''}>${defs ? `<defs>${defs}</defs>` : ''}${inner}</svg>`;
}

// ---------------------------------------------------------------- scenes
// Engine-level scene (js/scenes/index.js builds it from the JSON description):
// { people:  [personSpec + { x, facing:'right'|'left', holds:'lead' }],   x = pose origin in the frame
//   animals: [{ kind:'dog', pose:'walk'|'sit', hat, x, facing }],
//   props:   [{ kind:'counter'|'sink'|'table'|'bench', x0, x1, ... } | { kind:<object>, x, y, layer }] }
// opts: { colour, shade, bg:(frame)=>svg, panel, view:'normal'|'wide' }
// Without x values the old single-person layout is used (person left, dog right).
export const FRAME = [20, -600, 616, 14];
export const PANEL_FRAME = [0, -640, 636, 40];
export const WIDE_FRAME = [-120, -760, 760, 40];
export const CLOSE_FRAME = [10, -650, 630, -50];   // waist-up behind a counter: everything 10% bigger
export const HOUSE_FRAME = [-320, -1340, 980, 60];   // two-floor cut-away house (ground floor y 0, upper floor y -600)
export const FRAMES = { normal: PANEL_FRAME, wide: WIDE_FRAME, close: CLOSE_FRAME, house: HOUSE_FRAME };
const FRONT = new Set(['counter', 'sink', 'stove']);

function poseInfo(lib, pose) {
  const [k, n] = pose.split('/');
  const part = lib.parts[k][n];
  const pa = POSE_ANCHORS[pose] || {};
  return { part, pa, ground: pa.ground ?? part.box[3] - 2, cx: (part.box[0] + part.box[2]) / 2 };
}

export function renderScene(lib, X, scene, { frame, title = '', colour = false, shade = true, bg = null, panel = false, view = 'normal', overlay = null, dim = 0, dimBehind = false } = {}) {
  frame = frame || (view !== 'normal' ? FRAMES[view] : (panel || bg ? PANEL_FRAME : FRAME));
  const ctx = newContext();
  setStyle({ colour, shade: colour && shade, ctx });
  const people = scene.people || [], animals = scene.animals || [], props = scene.props || [];
  const legacy = people.length <= 1 && people.every(p => p.x === undefined) && animals.every(a => a.x === undefined);
  let back = '', animalsS = '', mid = '', front = '', top = '', light = '', marks = '';
  const hands = [];
  for (const person of people) {
    const ps = colour ? person : { ...person, colours: undefined };
    const oy = person.y ?? 0;
    if (person.pose === 'lie') {                  // asleep on a couch under a blanket (our drawing + Peeps head)
      const x0 = person.x ?? 40, x1 = x0 + (person.couchW ?? 560), h = 160;
      const head = renderHead(lib, ps, X, colour ? ctx : null);
      const hx = x0 + 96, hy = -h - 62;
      const headSVG = `<g data-part="head-group" transform="translate(${hx} ${hy}) rotate(-80) translate(-48 -58)">${head}</g>`;
      back += `<g transform="translate(0 ${oy})">${X.couch(x0, x1, h, person.couchColour)}</g>`;
      mid += `<g data-part="person" data-id="${person.id || ''}" data-pose="lie" transform="translate(0 ${oy})">${X.lyingUnderBlanket(x0, x1, h, headSVG, person.blanket)}</g>`;
      if (person.zzz) marks += X.zzz(hx + 40, oy + hy - 100);
      hands.push(null);
      continue;
    }
    if (person.pose.startsWith('rig/') && X.rigPerson) {   // gym poses: Peeps head on a jointed body (gym.js)
      const px = person.x ?? 0, k = person.scale ?? 1, flip = person.facing === 'left';
      const r = X.rigPerson(lib, ps, colour ? ctx : null);
      mid += `<g transform="translate(${px} ${oy}) scale(${flip ? -k : k} ${k})">${r.svg}</g>`;
      hands.push([px + (flip ? -k : k) * r.hand[0], oy + k * r.hand[1]]);
      continue;
    }
    const { pa, ground, cx } = poseInfo(lib, person.pose);
    const sitting = person.pose.startsWith('sitting/') && pa.seat !== undefined;
    const px = person.x ?? (sitting ? 10 : 0), k = person.scale ?? 1;
    const flip = person.facing === 'left';
    if (sitting && person.seat === 'chair') back += `<g data-part="chair">${X.chairFront(px + (flip ? 2 * cx - (person.chairX ?? 150) : (person.chairX ?? 150)), oy + pa.seat - ground)}</g>`;
    else if (sitting && person.seat !== 'none') back += `<g data-part="bench" transform="translate(0 ${oy + pa.seat - ground})">${X.bench(px + 10, px + 250, ground - pa.seat)}</g>`;
    const lean = person.lean ?? 0;                // degrees forward, about the feet
    const T = `translate(${px} ${oy}) scale(${k}) translate(0 ${-ground})` + (flip ? ` translate(${2 * cx} 0) scale(-1 1)` : '') +
      (lean ? ` rotate(${lean} ${cx} ${ground})` : '');
    let pg = `<g transform="${T}">${renderPerson(lib, ps, X, colour ? ctx : null)}</g>`;
    if (person.clip) {                            // seen through a window: clipped to it (scene coordinates)
      const id = ctx.id('w');
      ctx.defs.push(`<clipPath id="${id}"><path d="M${person.clip.map(p => p.join(',')).join('L')}Z"/></clipPath>`);
      pg = `<g clip-path="url(#${id})">${pg}</g>`;
    }
    mid += pg;
    const W = ([x, y]) => {
      if (lean) { const r = lean * Math.PI / 180, dx = x - cx, dy = y - ground;
        [x, y] = [cx + dx * Math.cos(r) - dy * Math.sin(r), ground + dx * Math.sin(r) + dy * Math.cos(r)]; }
      return [px + k * (flip ? 2 * cx - x : x), oy + k * (y - ground)];
    };
    hands.push(pa.hand ? W(pa.hand) : null);
    if (person.object === 'match' && pa.hand)       // the match stays visible in a dark room
      light += `<g transform="${T}"><g transform="translate(${pa.hand}) ${X.HELD.match}">${X.OBJECTS.match()}</g></g>`;
    if (person.beam && person.object === 'flashlight' && pa.hand) {   // light beam from the lamp head
      const [lx, ly] = W([pa.hand[0] + 92, pa.hand[1]]), d = flip ? -1 : 1, L = person.beam === true ? 420 : person.beam;
      light += `<path d="M${lx},${ly - 12} L${lx + d * L},${ly - 70} L${lx + d * L},${ly + 150} L${lx},${ly + 12}Z" fill="#FFF3B0" opacity="${colour ? 0.6 : 0.5}"/>`;
    }
    if (person.zzz) { const n = lib.parts[person.pose.split('/')[0]][person.pose.split('/')[1]].neck; const [zx, zy] = W([n[0] + (flip ? -40 : 90), n[1] - 30]); marks += X.zzz(zx, zy); }
  }
  const collars = [];
  for (const dog of animals) {
    const D = X.DOG[dog.pose];
    const sitWith = legacy && people[0]?.pose.startsWith('sitting/');
    const flip = dog.facing ? dog.facing === 'left' : sitWith;   // the sitting dog faces her
    const dx = dog.x ?? (sitWith ? 606 : 270);
    const T = flip ? `translate(${dx} 0) scale(-1 1)` : `translate(${dx} 0)`;
    let inner = D.draw();
    if (dog.hat) inner += `<g data-part="hat" data-colour="${dog.hat.colour}" transform="translate(${D.head.at}) scale(${D.head.scale}) translate(-48 -40)">${X.hat(dog.hat.colour)}</g>`;
    animalsS += `<g data-part="dog" data-pose="${dog.pose}" transform="${T}">${inner}</g>`;
    collars.push([flip ? dx - D.collar[0] : dx + D.collar[0], D.collar[1]]);
  }
  for (const pr of props) {
    let svg;
    if (pr.kind === 'counter') svg = X.counter(pr.x0, pr.x1, pr.top);
    else if (pr.kind === 'sink') {
      back += `<g data-part="prop" data-kind="faucet">${X.sinkCounter(pr.x0, pr.x1, pr.fx, pr.water, { faucet: pr.faucet !== false, part: 'back', hands: pr.hands })}</g>`;
      svg = X.sinkCounter(pr.x0, pr.x1, pr.fx, pr.water, { faucet: pr.faucet !== false, part: 'front' });
    }
    else if (pr.kind === 'stove') svg = X.stoveCounter(pr.x0, pr.x1, pr.fx, pr.flame, pr.what);
    else if (pr.kind === 'couch' || pr.kind === 'armchair') svg = `<g transform="translate(0 ${pr.y || 0})">${X.couch(pr.x0, pr.x1, pr.h ?? 160, pr.colour)}</g>`;
    else if (pr.kind === 'table') svg = X.table(pr.x0, pr.x1, pr.top, pr.cloth);
    else if (pr.kind === 'bench') svg = `<g transform="translate(0 ${-(pr.h ?? 160)})">${X.bench(pr.x0, pr.x1, pr.h ?? 160, pr.colour, pr.back)}</g>`;
    else if (pr.kind === 'chair') svg = pr.facing === 'left'
      ? `<g transform="translate(${2 * pr.x0 + (pr.w ?? 160)} 0) scale(-1 1)">${X.chair(pr.x0, pr.w ?? 160, 160, pr.colour)}</g>` : X.chair(pr.x0, pr.w ?? 160, 160, pr.colour);
    else if (pr.kind === 'carry' || pr.kind === 'shake') continue;                           // drawn after the people (needs hands)
    else if (X.OBJECTS[pr.kind]) svg = `<g transform="translate(${pr.x} ${pr.y ?? 0})${pr.scale ? ` scale(${pr.scale})` : ''}">${X.OBJECTS[pr.kind](pr)}</g>`;
    else throw new Error('unknown prop ' + pr.kind);
    if (pr.flip && (pr.kind === 'chair' || pr.kind === 'table')) svg = `<g transform="translate(0 ${pr.kind === 'chair' ? -330 : (pr.top ?? -200)}) scale(1 -1)">${svg}</g>`;   // upside down
    if (pr.clip) { const id = ctx.id('w');           // seen through a window (scene coordinates)
      ctx.defs.push(`<clipPath id="${id}"><path d="M${pr.clip.map(p => p.join(',')).join('L')}Z"/></clipPath>`);
      svg = `<g clip-path="url(#${id})">${svg}</g>`; }
    const g = `<g data-part="prop" data-kind="${pr.kind}">${svg}</g>`;
    if (pr.layer === 'light') light += g;
    else if (FRONT.has(pr.kind) || pr.front) front += g;
    else if (pr.layer === 'top') top += g;
    else back += g;
  }
  for (const pr of props.filter(p => p.kind === 'carry')) {
    const [i, j] = pr.hands;
    const a = hands[i], b = j === undefined ? (a && [a[0] + (pr.length ?? 300), a[1]]) : hands[j];   // alone: held level in front
    if (a && b) top += `<g data-part="carried" data-item="${pr.item}">${X.carried(pr.item, a, b)}</g>`;
  }
  for (const pr of props.filter(p => p.kind === 'shake')) {         // two people's held-out hands clasped
    const [i, j] = pr.hands, a = hands[i], b = hands[j];
    if (a && b) top += `<g data-part="handshake">${X.handshake([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], people[i].colours?.skin, people[j].colours?.skin)}</g>`;
  }
  let leads = '';
  people.forEach((p, i) => {
    if (p.holds === 'lead' && hands[i] && collars[0])
      leads += `<g data-part="lead">${X.lead(hands[i], collars[0], p.pose.startsWith('sitting/') ? 40 : 6)}</g>`;
  });
  const bgs = bg ? `<g data-part="background">${bg(frame)}</g>` : '';
  // overlay: darkness drawn over everything lit by the room (bg-specific, e.g. a dark floor),
  // then light sources (candles, flashlight beams) and drawn marks (Zzz) on top of it.
  let shadow = overlay ? overlay(frame) : '';
  // dimBehind (owner: night with more contrast): only the room goes dark; people and things stay in full colour.
  const dimRect = o => { const [x0, y0, x1, y1] = frame; return `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="#141B33" opacity="${o}"/>`; };
  const behind = dim && dimBehind ? dimRect(Math.max(dim, 0.55)) : '';
  if (dim && !dimBehind) shadow += dimRect(dim).replace('#141B33', '#1E2540');
  let content = bgs + behind + back + animalsS + mid + front + top + leads + shadow + light + marks;
  if (panel) {
    const [x0, y0, x1, y1] = frame, m = 6;
    const id = ctx.id('p');
    ctx.defs.push(`<clipPath id="${id}"><rect x="${x0 + m}" y="${y0 + m}" width="${x1 - x0 - 2 * m}" height="${y1 - y0 - 2 * m}" rx="14"/></clipPath>`);
    const a = [x0 + m, y0 + m], b = [x1 - m, y0 + m], cc = [x1 - m, y1 - m], d = [x0 + m, y1 - m];
    const wpx = 7 * (x1 - x0) / 636;
    content = `<g clip-path="url(#${id})">${content}</g>` +
      stroke([a, b], wpx, { over: 4, seed: 1, taper: 0.03 }) + stroke([b, cc], wpx, { over: 4, seed: 2, taper: 0.03 }) +
      stroke([cc, d], wpx, { over: 4, seed: 3, taper: 0.03 }) + stroke([d, a], wpx, { over: 4, seed: 4, taper: 0.03 });
  }
  setStyle({});
  return svgWrap(content, frame, 0, title, ctx.defs.join(''));
}
