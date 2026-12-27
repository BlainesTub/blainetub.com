// Everyday words and "I" actions (M1 Mulberry redraw, 2026-12-26). Original work for this project (not traced).
//
// 1. WORD OBJECTS: one large object on a soft tint, for single-word pictures (cat, key, tea ...).
//    Registered in X.OBJECTS like the kit; ground at y = 0, centred on x = 0, y up is negative.
//    A scene description: { "object": "key", "tint": "#E9E1D2", "opts": { ... } }  (see wordScene).
//    Kit and extras objects (clock, lamp, car, bicycle, umbrellaOpen) are reused, not redrawn.
// 2. ACTIONS: Open Peeps poses with held things and small props for the "I" pictures (drink, knit, read ...).
import { stroke, blob, fillD, style, OBJECTS, DOG, HELD, GRIP, sinkCounter } from './extras.js';
import { DOG_COLOURS } from './palette.js';

const INK = '#000';
const F = c => style().colour ? c : '#fff';
const r1 = v => Math.round(v * 10) / 10;
const D = pts => 'M' + pts.map(p => `${r1(p[0])},${r1(p[1])}`).join('L');
const ln = (p, w = 6, o = {}) => stroke(p, w, { over: 2, ...o });
const facet = (p, f, w = 6, seed = 1) => fillD(D(p) + 'Z', F(f), { flat: true }) + p.map((q, i) => ln([q, p[(i + 1) % p.length]], w, { seed: seed + i })).join('');
const round = (p, f, w = 6, seed = 1) => blob(p, F(f), { flat: true }) + stroke(p, w, { closed: true, seed });
const disc = (x, y, r, f, w = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${F(f)}" stroke="${INK}" stroke-width="${w}"/>`;
const oval = (x, y, rx, ry, f, w = 5, rot = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${F(f)}" stroke="${INK}" stroke-width="${w}"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}/>`;
const arc = (d, w = 6, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot = (x, y, r, c = INK) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
// a thick line with an ink rim (tails, straws, handles): path d, width, fill
const tube = (d, w, fill) => arc(d, w + 9, INK) + arc(d, w, F(fill));

// ---------------------------------------------------------------- word objects
const CAT = { fur: '#E0904A', stripe: '#A8602A', belly: '#F6DDB8' };
function cat() {
  let s = tube('M62,-8 C120,-10 130,-80 96,-120 C88,-130 80,-120 92,-110', 22, CAT.fur);            // tail, curled up
  s += round([[-60, 0], [-72, -44], [-60, -100], [-34, -128], [34, -128], [60, -100], [72, -44], [60, 0]], CAT.fur, 6, 2);
  s += oval(0, -50, 34, 46, CAT.belly, 0);
  s += [-1, 1].map(k => ln([[k * 70, -60], [k * 56, -52]], 5, { seed: 5 }) + ln([[k * 72, -84], [k * 56, -78]], 5, { seed: 6 })).join('');
  s += oval(-24, -8, 22, 12, CAT.belly, 5) + oval(24, -8, 22, 12, CAT.belly, 5);                       // front paws
  s += ln([[0, -24], [0, -6]], 4, { seed: 3 });
  // ears (pointed), then the head
  s += facet([[-56, -186], [-62, -262], [-14, -222]], CAT.fur, 6, 3) + facet([[-48, -200], [-52, -242], [-26, -218]], '#EDA6A0', 0, 1);
  s += facet([[56, -186], [62, -262], [14, -222]], CAT.fur, 6, 7) + facet([[48, -200], [52, -242], [26, -218]], '#EDA6A0', 0, 1);
  s += round([[-62, -170], [-56, -206], [-30, -224], [0, -228], [30, -224], [56, -206], [62, -170], [48, -136], [20, -122], [-20, -122], [-48, -136]], CAT.fur, 6, 4);
  s += [-20, 0, 20].map((x, i) => ln([[x, -226], [x * 0.8, -202]], 6, { seed: i, colour: CAT.stripe })).join('');
  s += oval(-24, -176, 11, 14, '#FFFFFF', 4) + oval(24, -176, 11, 14, '#FFFFFF', 4) + dot(-24, -174, 7) + dot(24, -174, 7);
  s += facet([[-8, -158], [8, -158], [0, -148]], '#E58B88', 4, 2);
  s += arc('M0,-148 L0,-140 M0,-140 Q-10,-130 -20,-138 M0,-140 Q10,-130 20,-138', 4);
  s += [-1, 1].map(k => [[-130, -156], [-130, -140], [-124, -124]].map(([x, y], i) => ln([[k * 30, -144 + i * 8], [k * -x * 0 + k * (96 + i * 4), y - 6 + i * 6]], 3.4, { seed: i, taper: 0.3 })).join('')).join('');
  return s;
}

function dog() {
  return DOG.sit.draw();
}

function bird() {
  const BODY = '#3F7FB5', BELLY = '#F4E2C0', WING = '#2D5E8C', BEAK = '#F2B83A';
  let s = ln([[-6, -50], [-6, -8]], 7, { seed: 2 }) + ln([[14, -50], [14, -8]], 7, { seed: 3 });
  s += ln([[-26, -6], [10, -6], [40, -6]], 5, { seed: 4 });
  s += facet([[-70, -86], [-150, -58], [-142, -84], [-70, -100]], WING, 6, 3);                        // tail
  s += round([[-80, -100], [-60, -140], [-20, -164], [30, -168], [64, -150], [74, -112], [60, -80], [20, -52], [-30, -54], [-66, -72]], BODY, 6, 1);
  s += round([[8, -94], [60, -92], [64, -112], [48, -146], [30, -164], [4, -150]], BELLY, 0, 2);
  s += round([[-62, -112], [-30, -128], [12, -120], [30, -96], [-6, -74], [-48, -80]], WING, 6, 5);     // wing
  s += ln([[-44, -104], [-8, -108]], 4, { colour: '#8FB6D8', seed: 2 });
  s += facet([[66, -150], [100, -138], [68, -128]], BEAK, 6, 4);
  s += disc(44, -148, 9, '#FFFFFF', 4) + dot(46, -148, 5);
  return s;
}

function fish() {
  const BODY = '#E8743B', FIN = '#C4502A', BELLY = '#F7C9A0';
  let s = facet([[-50, -100], [-130, -150], [-112, -100], [-130, -50]], FIN, 6, 1);                     // tail
  s += facet([[-30, -150], [0, -190], [48, -176], [56, -140]], FIN, 6, 3);                               // dorsal fin
  s += round([[-62, -100], [-30, -146], [30, -156], [92, -128], [110, -100], [92, -72], [30, -44], [-30, -54]], BODY, 6.4, 2);
  s += round([[-40, -66], [30, -50], [92, -76], [100, -98], [20, -88]], BELLY, 0, 1);
  s += facet([[-4, -74], [-24, -30], [24, -50]], FIN, 5.5, 5);                                           // belly fin
  s += arc('M58,-142 Q38,-100 58,-58', 6);                                                               // gill
  s += disc(78, -110, 11, '#FFFFFF', 5) + dot(80, -110, 6);
  s += arc('M104,-96 Q96,-88 106,-84', 4);
  s += [[-4, -112], [10, -96], [-20, -92]].map(([x, y]) => arc(`M${x},${y} q10,-10 20,0`, 3.6, '#A04A24')).join('');
  return s;
}

function apple() {
  let s = round([[0, -138], [34, -150], [76, -136], [92, -92], [80, -40], [48, -6], [0, -14], [-48, -6], [-80, -40], [-92, -92], [-76, -136], [-34, -150]], '#D9392E', 6.4, 2);
  s += arc('M-60,-118 Q-82,-92 -76,-64', 7, '#F2877C');
  s += tube('M0,-130 Q4,-160 -4,-184', 12, '#7A5230');
  s += round([[6, -168], [40, -204], [86, -196], [74, -160], [36, -150]], '#5FA04A', 5.4, 3) + ln([[10, -166], [66, -186]], 3.6, { colour: '#2F6E26' });
  return s;
}

function banana() {
  const Y = '#F3C730';
  let s = round([[-96, -170], [-110, -118], [-92, -62], [-40, -20], [30, -4], [96, -22], [140, -62], [150, -96], [130, -100], [96, -66], [40, -44], [-20, -52], [-56, -86], [-64, -128], [-70, -170]], Y, 6.4, 2);
  s += arc('M-80,-118 Q-60,-62 -10,-44 Q50,-26 110,-62', 5, '#C99A12');
  s += facet([[-100, -166], [-70, -168], [-72, -204], [-94, -204]], '#7A6A2E', 6, 2);
  s += facet([[130, -100], [150, -96], [154, -114], [142, -122]], '#4A3A1E', 5, 1);
  s += arc('M-70,-150 Q-90,-110 -78,-82', 5, '#FBE48E');
  return s;
}

function bread() {
  const CRUST = '#C98A45', TOP = '#D99A52', CRUMB = '#F4E2B8';
  // a loaf on the left (domed, scored top, its right end cut) and two slices lying overlapped in front-right
  let s = round([[-170, 0], [-178, -44], [-168, -92], [-130, -120], [-60, -130], [10, -126], [34, -96], [40, -50], [34, 0]], CRUST, 6.4, 2);
  s += round([[-160, -84], [-130, -112], [-60, -122], [6, -118], [24, -92], [-60, -88]], TOP, 0, 1);
  s += [[-130, -92, -112, -116], [-76, -92, -56, -118], [-20, -90, 0, -112]].map(([a, b, c, d], i) => ln([[a, b], [(a + c) / 2 + 5, (b + d) / 2], [c, d]], 6, { seed: i + 2, colour: '#8F5A24' })).join('');
  s += round([[34, 0], [40, -50], [34, -96], [10, -126], [18, -128], [60, -112], [66, -60], [60, 0]], CRUMB, 4, 3);   // cut end
  const slice = dx => {
    let g = round([[-34, 0], [-40, -56], [-58, -88], [-40, -126], [0, -136], [40, -126], [58, -88], [40, -56], [34, 0]].map(([x, y]) => [x + dx, y]), CRUST, 6.4, 3);
    g += round([[-24, -8], [-29, -56], [-46, -88], [-30, -118], [0, -126], [30, -118], [46, -88], [29, -56], [24, -8]].map(([x, y]) => [x + dx, y]), CRUMB, 0, 2);
    return g;
  };
  s += slice(100) + slice(150);
  s += [[140, -80], [160, -58], [150, -98]].map(([x, y]) => dot(x, y, 3, '#D9BC84')).join('');
  return s;
}

function tree() {
  const LEAF = '#5E9F4A', LEAF2 = '#4A8A3A', LEAF3 = '#7CB95F';
  let s = facet([[-26, 0], [-18, -90], [-12, -150], [12, -150], [18, -90], [30, 0]], '#8A5E3C', 6.4, 2);
  s += ln([[-8, -120], [-30, -168]], 8, { seed: 1, colour: '#8A5E3C' }) + ln([[8, -118], [34, -176]], 8, { seed: 2, colour: '#8A5E3C' });
  s += ln([[-8, -60], [0, -100]], 3.6, { colour: '#5A3C24' });
  s += round([[-60, -150], [-110, -176], [-130, -226], [-100, -276], [-58, -290], [-30, -330], [30, -334], [60, -294], [108, -280], [132, -230], [112, -178], [66, -150], [0, -140]], LEAF, 6.4, 2);
  s += round([[40, -178], [86, -190], [112, -226], [96, -262], [60, -266], [30, -236]], LEAF2, 0, 3);
  s += [[-60, -230, 24], [-10, -290, 20], [30, -230, 18]].map(([x, y, r]) => arc(`M${x - r},${y} q${r},${-r * 1.2} ${2 * r},0`, 5, LEAF3)).join('');
  return s;
}

function house() {
  const WALL = '#F0CF86', ROOF = '#B5533C', DOOR = '#3F6FA8', GLASS = '#CFE3EE';
  let s = facet([[70, -190], [70, -270], [104, -270], [104, -214]], '#C97B52', 6.4, 5);               // chimney
  s += facet([[-130, 0], [-130, -170], [130, -170], [130, 0]], WALL, 6.4, 1);
  s += facet([[-160, -164], [0, -300], [160, -164]], ROOF, 6.4, 3);
  s += facet([[-30, 0], [-30, -108], [30, -108], [30, 0]], DOOR, 6, 2) + dot(16, -52, 5, '#F2D27A');
  s += [-1, 1].map(k => facet([[k * 66 - 24, -150], [k * 66 + 24, -150], [k * 66 + 24, -102], [k * 66 - 24, -102]], GLASS, 5.4, 4) + ln([[k * 66, -150], [k * 66, -102]], 3.6) + ln([[k * 66 - 24, -126], [k * 66 + 24, -126]], 3.6)).join('');
  s += ln([[-150, 0], [150, 0]], 6, { seed: 3 });
  return s;
}

function bus() {
  const BODY = '#EDB02F', GLASS = '#D4E6EF', DARK = '#34363C';
  let s = facet([[-250, -24], [-250, -196], [-236, -214], [226, -214], [250, -190], [250, -24]], BODY, 6.4, 2);
  s += facet([[-250, -62], [250, -62], [250, -24], [-250, -24]], '#D9981A', 5, 5);
  for (let i = 0; i < 4; i++) s += facet([[-222 + i * 66, -186], [-170 + i * 66, -186], [-170 + i * 66, -106], [-222 + i * 66, -106]], GLASS, 5.4, i + 1);
  s += facet([[134, -186], [222, -186], [240, -104], [134, -104]], GLASS, 5.4, 9);                          // windscreen
  s += facet([[120, -190], [120, -28], [70, -28], [70, -190]], GLASS, 5, 3) + ln([[95, -190], [95, -28]], 4);  // door
  s += facet([[238, -64], [252, -64], [252, -44], [238, -44]], '#FFF3B0', 3.6, 3);
  for (const x of [-150, 150]) s += disc(x, -30, 42, DARK, 6) + disc(x, -30, 18, '#B8BCC2', 4);
  return s;
}

function door(o = {}) {
  const WOOD = '#8F5B3A', FRAME = '#E6D3B3';
  let s = facet([[-92, 0], [-92, -330], [92, -330], [92, 0]], FRAME, 6.4, 1);
  if (o.open) {        // swung open away from us: dark gap in the frame, the panel hinged on the left at an angle
    s += facet([[-74, 0], [-74, -312], [74, -312], [74, 0]], '#23232B', 6.4, 2);
    s += facet([[-74, 0], [-74, -312], [-6, -272], [-6, -34]], WOOD, 6.4, 3);
    s += facet([[-62, -50], [-62, -250], [-22, -232], [-22, -66]], '#A66D48', 4.4, 4);
    s += disc(-18, -150, 9, '#F0C94A', 4.4);
    return s;
  }
  s += facet([[-74, 0], [-74, -312], [74, -312], [74, 0]], WOOD, 6.4, 2);
  s += [[-52, -290, 52, -190], [-52, -170, 52, -64]].map(([a, b, c, d], i) => facet([[a, b], [c, b], [c, d], [a, d]], '#A66D48', 5, i + 3)).join('');
  s += disc(48, -150, 11, '#F0C94A', 5) + ln([[40, -126], [56, -126]], 5, { colour: '#D6AC2E' });
  return s;
}

function keyOne() {
  const BRASS = '#E0AE35';
  let s = '<g transform="rotate(-38)">';
  s += facet([[-170, -20], [90, -20], [90, 20], [-170, 20]], BRASS, 6.4, 2);                             // shaft
  s += facet([[40, 20], [40, 62], [74, 62], [74, 20]], BRASS, 6, 3) + facet([[-10, 20], [-10, 48], [18, 48], [18, 20]], BRASS, 6, 4);   // teeth
  s += `<circle cx="-190" cy="0" r="62" fill="${F(BRASS)}" stroke="${INK}" stroke-width="6.4"/>` + `<circle cx="-190" cy="0" r="26" fill="${F('#E9E1D2')}" stroke="${INK}" stroke-width="6"/>`;
  s += '</g>';
  return s;
}

function glasses() {
  const FR = '#2E2A28', LENS = '#D6EAF4';
  let s = ln([[-150, -94], [-190, -70], [-196, -30]], 12, { seed: 2, colour: FR }) + ln([[150, -94], [190, -70], [196, -30]], 12, { seed: 3, colour: FR });   // arms
  s += [-1, 1].map(k => `<circle cx="${k * 84}" cy="-76" r="70" fill="${F(LENS)}" stroke="${FR}" stroke-width="16"/>` + arc(`M${k * 84 - 40},-110 Q${k * 84 - 20},-128 ${k * 84 + 4},-118`, 7, '#FFFFFF')).join('');
  s += arc('M-18,-84 Q0,-106 18,-84', 13, FR);
  return s;
}

function chairWord() {
  const W = '#C98B4E', W2 = '#A26B34';
  let s = facet([[-94, -150], [-82, -330], [-52, -330], [-58, -150]], W2, 6, 1) + facet([[94, -150], [82, -330], [52, -330], [58, -150]], W2, 6, 2);   // back posts
  s += [-290, -240, -190].map((y, i) => facet([[-80, y - 20], [80, y - 20], [80, y + 14], [-80, y + 14]], W, 6, i + 3)).join('');          // slats
  s += facet([[-108, -156], [108, -156], [120, -122], [-120, -122]], W, 6.4, 7);                       // seat
  s += facet([[-110, -122], [-90, -122], [-96, 0], [-116, 0]], W2, 6, 8) + facet([[110, -122], [90, -122], [96, 0], [116, 0]], W2, 6, 9);
  s += facet([[-60, -122], [-44, -122], [-44, -60], [-60, -60]], W2, 5, 3) + facet([[44, -122], [60, -122], [60, -60], [44, -60]], W2, 5, 4);
  return s;
}

// drinks: each vessel + colour differs (R12). The glass is clear (pale) with a thick rim line.
const GLASSC = '#E6F1F6';
function teacup() {
  let s = arc('M-30,-190 q-14,-20 0,-40 q14,-20 0,-40 M20,-190 q-14,-20 0,-40 q14,-20 0,-40', 6, '#7A6E62');
  s += tube('M84,-120 C150,-130 150,-40 80,-48', 18, '#F4EEE3');                                          // handle
  s += round([[-92, -150], [-86, -60], [-60, -10], [0, -2], [60, -10], [86, -60], [92, -150]], '#F4EEE3', 6.4, 2);
  s += facet([[-86, -108], [86, -108], [82, -84], [-82, -84]], '#C8553D', 0, 1);                           // a red band
  s += oval(0, -150, 92, 26, '#F4EEE3', 6.4) + oval(0, -150, 76, 18, '#9A5A2C', 4);
  // tea bag string over the rim + a paper tag on the side
  s += ln([[-20, -156], [-62, -132], [-84, -90]], 4, { seed: 3 }) + facet([[-104, -92], [-70, -92], [-70, -46], [-104, -46]], '#FFFFFF', 5, 4) + ln([[-98, -62], [-76, -62]], 4, { colour: '#C8553D' });
  return s;
}
function glassOJ() {       // tall tumbler, bold orange juice + an orange slice on the rim
  let s = facet([[-78, -250], [78, -250], [58, 0], [-58, 0]], GLASSC, 6.4, 1);
  s += fillD(D([[-72, -200], [72, -200], [54, -8], [-54, -8]]) + 'Z', F('#F5961A'), { flat: true });
  s += ln([[-72, -200], [72, -200]], 5, { seed: 2, colour: '#B25E00' });
  s += ln([[-56, -180], [-44, -60]], 8, { seed: 3, colour: '#FFFFFF' });
  s += facet([[-78, -250], [78, -250], [58, 0], [-58, 0]], 'none', 6.4, 1).replace(/fill="[^"]*"/, 'fill="none"');
  // orange slice (half wheel) hooked on the rim
  s += `<g transform="translate(62 -250) rotate(-14)">` + `<path d="M-52,0 A52,52 0 0 1 52,0 Z" fill="${F('#F58A1A')}" stroke="${INK}" stroke-width="6"/>` +
    `<path d="M-40,-4 A40,40 0 0 1 40,-4 Z" fill="${F('#FFD27A')}"/>` + [-26, 0, 26].map(a => ln([[0, -2], [a * 1.1, -36 + Math.abs(a) * 0.4]], 3.6, { colour: '#F58A1A' })).join('') + '</g>';
  return s;
}
function glassWater() {    // short wide tumbler, bright blue water with a thick glass edge and a wavy top line
  let s = facet([[-92, -190], [92, -190], [78, 0], [-78, 0]], GLASSC, 6.4, 1);
  s += fillD(D([[-86, -140], [86, -140], [74, -10], [-74, -10]]) + 'Z', F('#3FA9E8'), { flat: true });
  s += arc('M-86,-140 q21,-14 43,0 t43,0 t43,0 t42,0', 6, '#1E6FA8');
  s += ln([[-66, -120], [-58, -40]], 9, { seed: 4, colour: '#C6E8FA' });
  s += disc(30, -80, 8, '#9AD4F5', 3.4) + disc(46, -56, 5, '#9AD4F5', 3.4) + disc(12, -48, 6, '#9AD4F5', 3.4);
  s += facet([[-92, -190], [92, -190], [78, 0], [-78, 0]], 'none', 7, 1).replace(/fill="[^"]*"/, 'fill="none"');
  s += ln([[-78, -6], [78, -6]], 9, { seed: 5 });                                                              // thick glass base
  return s;
}
function milkshake() {     // tall tapered glass, pink shake, whipped cream, cherry, striped straw
  let s = tube('M30,-150 L76,-330', 12, '#FFFFFF') + arc('M30,-150 L76,-330', 5, '#D9392E').replace('stroke-width="5"', 'stroke-width="5" stroke-dasharray="14 18"');
  s += facet([[-76, -250], [76, -250], [50, 0], [-50, 0]], GLASSC, 6.4, 1);
  s += fillD(D([[-72, -236], [72, -236], [48, -8], [-48, -8]]) + 'Z', F('#F28DB3'), { flat: true });
  s += ln([[-54, -214], [-40, -80]], 9, { seed: 3, colour: '#FBC4D8' });
  s += facet([[-76, -250], [76, -250], [50, 0], [-50, 0]], 'none', 6.4, 1).replace(/fill="[^"]*"/, 'fill="none"');
  // cream swirl
  s += round([[-84, -246], [-74, -276], [-46, -290], [-30, -312], [0, -326], [30, -312], [46, -290], [74, -276], [84, -246], [50, -236], [-50, -236]], '#FFFFFF', 6.4, 4);
  s += arc('M-60,-262 q30,-14 60,0 q30,14 60,0', 4.4, '#D0C8BE');
  s += disc(0, -340, 17, '#C8202E', 5.4) + arc('M0,-356 q10,-26 30,-34', 4.4);
  return s;
}

function umbrellaWord(o = {}) {
  const C = o.colour || '#C8493A';
  let s = arc('M0,-230 L0,-20 Q0,22 -34,14 Q-52,6 -46,-16', 12, INK) + arc('M0,-230 L0,-20 Q0,22 -34,14 Q-52,6 -46,-16', 6, F('#6B4B37'));
  s += facet([[-170, -190], [-140, -270], [-70, -322], [0, -338], [70, -322], [140, -270], [170, -190], [114, -214], [57, -190], [0, -214], [-57, -190], [-114, -214]], C, 6.4, 2);
  s += ln([[0, -338], [-57, -196]], 4, { seed: 3, colour: '#7A241B' }) + ln([[0, -338], [57, -196]], 4, { seed: 4, colour: '#7A241B' }) + ln([[0, -338], [0, -218]], 4, { seed: 5, colour: '#7A241B' });
  s += dot(0, -342, 7);
  return s;
}

const WORD = { umbrellaWord, cat, dog, bird, fish, apple, banana, bread, tree, house, bus, door, key: keyOne, glasses, chairWord, teacup, glassOJ, glassWater, milkshake };
Object.assign(OBJECTS, WORD);

// ---------------------------------------------------------------- word scene
// Fixed viewBox per object: [x0, y0, x1, y1] of the drawing (measured once with getBBox in Chromium; the
// numbers are fixed here so a renderer without getBBox gives the same picture). null = fall back to getBBox.
export const WORD_BOX = {
  umbrellaWord: [-178, -352, 178, 26],
  cat: [-114, -272, 123, 16],
  dog: [-14, -306, 315, 11],
  bird: [-160, -179, 110, 5],
  fish: [-140, -200, 121, -20],
  apple: [-103, -216, 103, 6],
  banana: [-120, -215, 164, 6],
  bread: [-184, -142, 192, 12],
  tree: [-141, -348, 143, 11],
  house: [-170, -309, 170, 11],
  bus: [-297, -203, 299, 22],
  door: [-103, -341, 103, 11],
  key: [-245, -114, 122, 215],
  glasses: [-209, -154, 208, 2],
  chairWord: [-130, -341, 130, 11],
  teacup: [-115, -278, 141, 9],
  glassOJ: [-88, -321, 120, 11],
  glassWater: [-102, -202, 102, 12],
  milkshake: [-94, -398, 96, 11],
  clock: [-54, -108, 54, 9],
  lamp: [-104, -167, 104, 12],
  car: [-434, -394, 432, 8],
  bicycle: [-240, -268, 240, 8],
  umbrellaOpen: [-150, -364, 150, 41],
};
const WORD_FILL = { bus: 350, car: 350, bicycle: 350, bread: 340, fish: 330, banana: 330, glasses: 340, key: 330, house: 330 };
const TINT = '#E9E1D2';
// kind: object name; opts: passed to the drawing (colour); frame: the drawing is fitted into the middle 74% of a 400-box
export function wordSceneSVG(desc, { objects, setStyleFn }) {
  const kind = desc.object;
  const draw = objects[kind];
  if (!draw) throw new Error(`Unknown object "${kind}"`);
  const defs = [], prev = style();
  let n = 0;
  setStyleFn({ colour: true, shade: false, ctx: { id: p => `wd${++n}${p || ''}`, defs } });
  try {
    let body = draw({ len: 160, ...(desc.opts || {}) });
    const box = WORD_BOX[kind] || [-100, -300, 100, 0];
    const [x0, y0, x1, y1] = box, w = x1 - x0, h = y1 - y0;
    const s = (desc.fill ?? WORD_FILL[kind] ?? 300) / Math.max(w, h);
    const tx = 200 - s * (x0 + x1) / 2, ty = 200 - s * (y0 + y1) / 2 + (desc.dy || 0);
    return `<svg xmlns="http://www.w3.org/2000/svg" class="scene-svg word-svg" viewBox="0 0 400 400" role="img">` +
      `<defs>${defs.join('')}</defs><rect width="400" height="400" fill="${desc.tint || TINT}"/>` +
      `<g transform="translate(${r1(tx)} ${r1(ty)}) scale(${r1(s * 1000) / 1000})">${body}</g></svg>`;
  } finally { setStyleFn(prev); }
}

// ================================================================ the "I" actions
// One man (CHARACTERS.man) and, for "Next door", one woman, on the Open Peeps bodies (walk / sit / stand / reach /
// crouch / wave / lie). The deciding object is large and bold, held in the Peeps hand (HELD transforms below).
import { BACKGROUNDS } from './backgrounds.js';
import { BG } from './palette.js';

const WOODC = '#C98B4E', BLUE = '#3FA9E8', TEAL = '#2F9190';
const bar = (a, b, w, fill) => tube(`M${r1(a[0])},${r1(a[1])} L${r1(b[0])},${r1(b[1])}`, w, fill);

function glassHeld() {       // tall tumbler, bold orange drink
  return facet([[-44, -150], [44, -150], [34, 0], [-34, 0]], GLASSC, 6.4, 1) +
    fillD(D([[-39, -110], [39, -110], [30, -6], [-30, -6]]) + 'Z', F('#F5961A'), { flat: true }) +
    ln([[-39, -110], [39, -110]], 4.4, { colour: '#B25E00' }) + ln([[-26, -92], [-20, -30]], 7, { colour: '#FFFFFF' });
}
function bookOpen() {        // open book facing us: pale pages with lines, red cover edge
  return facet([[-112, -4], [0, 12], [112, -4], [116, 8], [0, 26], [-116, 8]], '#C8493A', 5.4, 3) +
    facet([[-108, -94], [-4, -78], [-4, 8], [-108, -8]], '#FBF6EA', 5.6, 1) + facet([[108, -94], [4, -78], [4, 8], [108, -8]], '#F1EADA', 5.6, 5) +
    [0, 18, 36, 54].map((y, i) => ln([[-92, -76 + y * 0.9], [-22, -60 + y * 0.9]], 4, { colour: '#9A8F80', seed: i }) + ln([[22, -60 + y * 0.9], [92, -76 + y * 0.9]], 4, { colour: '#9A8F80', seed: i + 4 })).join('');
}
function penHeld() {         // pen with the tip at 0,0, leaning right
  return `<g transform="rotate(24)">` + facet([[-7, -110], [7, -110], [7, -14], [0, 0], [-7, -14]], '#F2C94C', 5, 1) + facet([[-7, -110], [7, -110], [7, -126], [-7, -126]], '#D9503F', 4, 2) + '</g>';
}
function spoon() {           // wooden spoon lying forward-down from the hand
  return bar([-10, -6], [120, 26], 13, WOODC) + `<ellipse cx="140" cy="32" rx="30" ry="18" fill="${F(WOODC)}" stroke="${INK}" stroke-width="5.4" transform="rotate(14 140 32)"/>`;
}
function ironHeld() {        // iron: bold blue-grey sole plate, dark handle, steam
  return facet([[-62, 0], [60, 0], [88, -26], [70, -58], [-62, -58]], '#5C8FB0', 6.4, 2) + bar([-40, -66], [30, -66], 14, '#34363C') +
    [[96, -92, 20], [136, -128, 15], [84, -142, 13]].map(([a, b, r]) => disc(a, b, r, '#FFFFFF', 3.6)).join('');
}
function knitting() {        // two needles crossing over a teal knitted piece, ball of wool beside
  let s = facet([[-52, -4], [56, -4], [50, 90], [-46, 90]], TEAL, 5.6, 2) + [22, 42, 62, 80].map((y, i) => ln([[-44, y], [48, y]], 3.6, { colour: '#1F6C6B', seed: i })).join('');
  s += bar([-86, 20], [70, -78], 10, '#D9B25F') + bar([88, 14], [-70, -82], 10, '#D9B25F') + disc(70, -78, 8, '#D9B25F', 3.4) + disc(-70, -82, 8, '#D9B25F', 3.4);
  s += disc(120, 56, 34, TEAL, 6) + arc('M92,42 q28,-10 56,0 M88,60 q32,-10 64,2', 3.6, '#1F6C6B') + arc('M56,40 C80,60 90,60 98,60', 4, TEAL);
  return s;
}
function bowl(o = {}) {      // food bowl: bold red, brown kibble heaped in it (o.empty: deep sides, nothing in it)
  if (o.empty) return facet([[-80, -96], [80, -96], [56, 0], [-56, 0]], '#D9503F', 6.4, 2) + oval(0, -96, 80, 18, '#7A2A20', 6);
  let s = [[-40, -52], [-10, -66], [20, -58], [44, -48], [-20, -42], [10, -40]].map(([x, y]) => disc(x, y, 14, '#8A5230', 4)).join('');
  return s + facet([[-76, -30], [76, -30], [54, 0], [-54, 0]], '#D9503F', 6.4, 2) + facet([[-82, -36], [82, -36], [82, -24], [-82, -24]], '#F4EEE3', 5, 3);
}
function vacuum(o = {}) {    // upright vacuum cleaner, drawn in the hand frame (fist at 0,0) down to the floor (o.len), slanting forward
  const L = o.len ?? 250, X1 = 70;
  return bar([0, 0], [X1 - 6, L - 120], 14, '#34363C') + bar([X1 - 4, L - 112], [X1 + 14, L - 26], 82, '#D9503F') + disc(X1 + 8, L - 70, 14, '#F4EEE3', 4.4) +
    facet([[X1 - 52, L], [X1 + 110, L], [X1 + 102, L - 36], [X1 - 44, L - 36]], '#34363C', 6.4, 2) + facet([[X1 - 52, L - 2], [X1 + 110, L - 2], [X1 + 110, L - 12], [X1 - 52, L - 12]], '#8E96A0', 0, 1);
}
function canPour(o = {}) {   // watering can tipped to pour (hand frame: the fist holds the top handle); stream falls to the plant
  const L = o.len ?? 300, SP = [150, 70];
  let s = tube('M-30,0 C-40,-50 40,-60 40,-10', 10, '#34363C');
  s += bar([30, 70], SP, 18, '#6F8FA6') + facet([[SP[0] - 6, SP[1] - 22], [SP[0] + 16, SP[1] - 14], [SP[0] + 16, SP[1] + 14], [SP[0] - 6, SP[1] + 22]], '#34363C', 5, 2);
  s += facet([[-62, 16], [56, 10], [62, 120], [-56, 126]], '#6F8FA6', 6.4, 3) + facet([[-62, 16], [56, 10], [57, 24], [-62, 30]], '#8FB0C4', 0, 1);
  const sx = SP[0] + 22, ey = L - 190;
  const d = `M${sx},${SP[1]} C${sx + 18},${SP[1] + 40} ${sx + 20},${ey - 40} ${sx + 22},${ey}`;
  s += arc(d, 26, INK) + arc(d, 15, F(BLUE));
  s += [[sx - 12, SP[1] + 34], [sx + 36, SP[1] + 80]].map(([a, b]) => `<path d="M${a},${b - 14} q10,16 0,24 q-10,-8 0,-24Z" fill="${F(BLUE)}" stroke="${INK}" stroke-width="3.4"/>`).join('');
  return s;
}
OBJECTS.phoneBig = (o) => OBJECTS.phone(o); OBJECTS.sandwichBig = (o) => OBJECTS.sandwich(o);
Object.assign(OBJECTS, { glassHeld, bookOpen, penHeld, spoon, ironHeld, knitting, bowl, vacuum, canPour });
GRIP.add('vacuum'); GRIP.add('canPour');
Object.assign(HELD, { glassHeld: 'translate(34 -4) scale(1.15)', bookOpen: 'translate(30 -8) scale(1.25)', penHeld: 'translate(6 16) scale(1.35)', spoon: 'translate(8 0)', ironHeld: 'translate(34 8) scale(0.95)',
  knitting: 'translate(30 -4) scale(0.95)', bowl: 'translate(36 -2) scale(1.3)', phoneBig: 'translate(4 40) scale(1.05)', sandwichBig: 'translate(34 -2) scale(1.2)', vacuum: '', canPour: '', teacup: 'translate(34 -4) scale(0.5)', phoneEar: 'translate(-50 34) rotate(-14) scale(0.8)' });
OBJECTS.phoneEar = o => `<g transform="scale(0.95)">` + OBJECTS.phone({}) + '</g>' + (o.skin ? OBJECTS.fistAt(o.skin) : '');
OBJECTS.fistAt = skin => `<g transform="translate(0 8)"><rect x="-20" y="-16" width="40" height="34" rx="12" fill="${skin}" stroke="${INK}" stroke-width="4.4"/></g>`;

// ---------------------------------------------------------------- props
function ironBoard() {       // ironing board, side view; top at -258, nose to the right; a teal shirt laid on it
  let s = ln([[40, -246], [-30, 60]], 9, { colour: '#5A5E66', seed: 2 }) + ln([[100, -246], [210, 60]], 9, { colour: '#5A5E66', seed: 3 }) +
    ln([[300, -246], [250, 60]], 9, { colour: '#5A5E66', seed: 4 }) + ln([[250, -246], [330, 60]], 9, { colour: '#5A5E66', seed: 5 });
  s += facet([[-70, -258], [350, -258], [430, -246], [350, -232], [-70, -232]], '#8E96A0', 6.4, 2);
  s += facet([[-50, -258], [330, -258], [330, -296], [-30, -306]], TEAL, 6, 3) + facet([[-30, -306], [10, -306], [0, -322]], '#FFFFFF', 4, 2);
  return s;
}
function seatChairSide() {   // plain wooden chair, side view (for the iron / sit scenes)
  return '';
}
function sheet() {           // paper lying on a table, with pen scribble lines
  return facet([[-80, 0], [64, 0], [90, -34], [-54, -34]], '#FFFFFF', 5.6, 1) + [-8, -16, -24].map((y, i) => ln([[-60 + i * 8, y], [56 + i * 8, y]], 3.6, { colour: '#7A6E62', seed: i })).join('');
}
function soil() {
  return round([[-170, 0], [-150, -40], [-90, -84], [-30, -92], [40, -70], [90, -34], [110, 0]], '#7A5236', 6.4, 2) + round([[-110, -12], [-80, -44], [-40, -62], [10, -50], [30, -20], [-30, -6]], '#8F6342', 0, 1) +
    ln([[-130, -10], [-100, -30]], 4, { colour: '#4A3220' }) + ln([[-40, -60], [-6, -44]], 4, { colour: '#4A3220', seed: 2 });
}
function soilFront() { return round([[-70, 0], [-50, -24], [10, -34], [60, -16], [74, 0]], '#7A5236', 6.4, 3); }
function pottedBig() {
  const LEAF = '#4F9A45';
  let s = facet([[-44, -92], [44, -92], [34, 0], [-34, 0]], '#C9663A', 6.4, 2) + facet([[-52, -92], [52, -92], [52, -72], [-52, -72]], '#D97A4A', 6, 3);
  s += [[[-6, -92], [-70, -170], [-40, -210], [0, -110]], [[6, -92], [76, -160], [50, -214], [0, -110]], [[0, -92], [-22, -230], [20, -230]]].map((p, i) => round(p, LEAF, 5.6, i + 1)).join('');
  return s;
}
function note() {
  return `<ellipse cx="-14" cy="-10" rx="20" ry="14" transform="rotate(-20 -14 -10)" fill="${F(INK)}"/>` + ln([[2, -16], [2, -90]], 8, { seed: 2 }) + `<path d="M2,-90 q30,10 30,40 q-6,-20 -30,-28Z" fill="${INK}"/>`;
}
function poolWater({ w = 800, front = false } = {}) {
  const top = -176;
  if (!front) return `<rect x="-100" y="${top}" width="${w}" height="400" fill="${F('#7FC4EA')}"/>` + [0, 1].map(i => ln([[-100, top + 60 + i * 60], [w - 100, top + 60 + i * 60]], 3, { colour: '#B8E0F4', seed: i })).join('');
  return `<rect x="-100" y="${top}" width="${w}" height="400" fill="${F('#3FA9E8')}" opacity="0.5"/>` +
    arc(`M-100,${top} q30,-16 60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0`, 7, '#1E6FA8');
}
Object.assign(OBJECTS, { ironBoard, sheet, soil, soilFront, pottedBig, note, poolWater });

BACKGROUNDS.pool = ([x0, y0, x1, y1]) => {
  const w = x1 - x0;
  let s = fillD(`M${x0},${y0}h${w}v${y1 - y0}h${-w}Z`, '#E7EFF1', { flat: true });
  for (let y = y0 + 90; y < -180; y += 90) s += ln([[x0, y], [x1, y]], 2.4, { colour: BG.ink, seed: y });
  for (let x = x0 + 70; x < x1; x += 140) s += ln([[x, y0], [x, -180]], 2.4, { colour: BG.ink, seed: x });
  return s;
};


// ---------------------------------------------------------------- round 4: fork, plate of food, bathroom, cane resting places
function forkMouth(o = {}) {   // fist at the raised hand (0,0); a fork held level toward the mouth (to the left), food on the tines
  const SIL = '#B8BCC2', fist = o.skin ? `<rect x="-20" y="-12" width="40" height="34" rx="12" fill="${o.skin}" stroke="${INK}" stroke-width="4.4"/>` : '';
  return bar([26, 6], [-34, -4], 12, SIL) + facet([[-34, -16], [-52, -16], [-52, 8], [-34, 8]], SIL, 5, 2) +
    [-12, -3, 6].map((dy, i) => ln([[-52, dy + 1], [-78, dy + 1]], 5.5, { colour: SIL, seed: i })).join('') +
    disc(-70, -22, 15, '#8A5230', 4.4) + fist;
}
function foodPlate() {         // dinner plate seen from the side-above: meat, peas, carrot (bold, large)
  let s = oval(0, -14, 120, 26, '#FFFFFF', 6) + oval(0, -17, 92, 17, '#F2EEE6', 3.4);
  s += round([[-60, -26], [-34, -46], [12, -48], [34, -30], [4, -16], [-40, -14]], '#9A5A34', 5.4, 2) + ln([[-34, -36], [4, -38]], 3.4, { colour: '#6B3A1E' });
  s += [[40, -34], [52, -28], [34, -24], [60, -38], [48, -42]].map(([x, y]) => disc(x, y, 8, '#5FA04A', 3.4)).join('');
  s += facet([[-92, -26], [-72, -34], [-66, -22], [-86, -16]], '#E8873A', 4.4, 3);
  return s;
}
function soapy() {             // soap suds: a heap of white bubbles around the washing hands
  return [[-30, -20, 34], [20, -40, 30], [58, -14, 26], [-4, -62, 24], [34, -72, 20], [-46, -50, 18], [74, -50, 16]].map(([x, y, r]) => disc(x, y, r, '#FFFFFF', 4.4)).join('');
}
function caneHook() {          // a cane hooked over the top edge of a chair back / counter / couch back (crook at 0,0, hangs down)
  return OBJECTS.cane({ len: 232 });
}
function caneDown() {          // a cane lying on the floor
  return `<g transform="translate(-130 -9) rotate(-90)">${OBJECTS.cane({ len: 262 })}</g>`;
}
function vanityBack(o = {}) { return sinkCounter(0, 0, o.fx ?? 380, 'run', { faucet: true, part: 'back', hands: true }); }
function vanityFront(o = {}) {  // white bathroom cabinet, counter top, a pink soap bar and a soap pump
  const x0 = o.x0 ?? 200, x1 = o.x1 ?? 700, top = -250;
  let s = facet([[x0, top + 14], [x1, top + 14], [x1, 40], [x0, 40]], '#F4F2EC', 6, 1) + facet([[x0 - 10, top], [x1 + 10, top], [x1 + 10, top + 16], [x0 - 10, top + 16]], '#C9CDD2', 5.4, 2);
  const mid = (x0 + x1) / 2;
  s += ln([[mid, top + 30], [mid, 30]], 4, { seed: 3 }) + disc(mid - 24, top + 80, 8, '#B8BCC2', 3.4) + disc(mid + 24, top + 80, 8, '#B8BCC2', 3.4);
  const sx = (o.fx ?? 380) + 84;
  s += facet([[sx - 24, top], [sx + 24, top], [sx + 20, top - 24], [sx - 20, top - 24]], '#F2A0B8', 4.6, 4);            // soap bar
  s += facet([[sx + 60, top], [sx + 92, top], [sx + 92, top - 44], [sx + 60, top - 44]], '#E6F1F6', 4.6, 5) + ln([[sx + 64, top - 44], [sx + 64, top - 64], [sx + 94, top - 64]], 5, { seed: 2 });   // pump bottle
  return s;
}
function towel() {
  return facet([[-40, -250], [40, -250], [40, -60], [-40, -60]], '#E58B6A', 5.4, 1) + ln([[-40, -200], [40, -200]], 3.6, { colour: '#B5603F' });
}
Object.assign(OBJECTS, { forkMouth, foodPlate, soapy, caneHook, caneDown, vanityBack, vanityFront, towel });
OBJECTS.forkEar = forkMouth;
function glassMouth(o = {}) {   // fist at the raised hand (0,0); tumbler tipped, rim toward the mouth (left), orange drink
  const fist = o.skin ? `<rect x="-20" y="-12" width="40" height="34" rx="12" fill="${o.skin}" stroke="${INK}" stroke-width="4.4"/>` : '';
  return `<g transform="rotate(-62) translate(0 34)">` + facet([[-44, -150], [44, -150], [34, 0], [-34, 0]], GLASSC, 6.4, 1) +
    fillD(D([[-39, -110], [39, -110], [30, -6], [-30, -6]]) + 'Z', F('#F5961A'), { flat: true }) + ln([[-39, -110], [39, -110]], 4.4, { colour: "#B25E00" }) + '</g>' + fist;
}
OBJECTS.glassMouth = glassMouth;
HELD.glassMouth = "translate(-10 8) scale(0.95)";
Object.assign(HELD, { forkMouth: 'translate(-22 34) scale(1.3)', soapy: 'translate(14 -2) scale(1.1)' });
BACKGROUNDS.bathroom = ([x0, y0, x1, y1]) => {
  const w = x1 - x0;
  let s = fillD(`M${x0},${y0}h${w}v${y1 - y0}h${-w}Z`, '#DCEBE7', { flat: true });
  for (let y = y0 + 70; y < -60; y += 70) s += ln([[x0, y], [x1, y]], 2.2, { colour: BG.ink, seed: y });
  for (let x = x0 + 70; x < x1; x += 70) s += ln([[x, y0], [x, -60]], 2.2, { colour: BG.ink, seed: x });
  s += fillD(`M${x0},-60h${w}v${y1 + 60}h${-w}Z`, '#CFC8BC', { flat: true }) + ln([[x0, -60], [x1, -60]], 4, { colour: BG.ink });
  // mirror over the basin
  s += facet([[300, -610], [560, -610], [560, -420], [300, -420]], '#9AA3AB', 6, 2) + facet([[312, -598], [548, -598], [548, -432], [312, -432]], '#EAF4F8', 3, 1) +
    ln([[340, -580], [390, -450]], 9, { colour: '#FFFFFF', seed: 2 }) + ln([[420, -580], [452, -500]], 6, { colour: '#FFFFFF', seed: 3 });
  s += facet([[70, -470], [200, -470], [200, -440], [70, -440]], '#B8BCC2', 4, 3);                       // towel rail
  return s;
};
