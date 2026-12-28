// The object kit: versatile everyday things for story pictures (owner-approved sketch 2026-12-24).
// Original work for this project (not traced). Same marker ink, flat fills and palette as extras.js.
//
// Frame (same as extras.js OBJECTS): standing on the ground, bottom-centre at 0,0, y up is negative.
// An object called as a prop gets `kind` in its options (it sits on the floor / a counter);
// called as a held object it does not, and it draws itself in the hand frame (palm / grip at 0,0).
//   palm-held (box, bowl, flowers...): ground-0 drawing + a HELD transform, like mug and pie
//   hung from the hand (toolbox, cooler, watering can, paint can, keys): top at the hand, fist drawn over it (GRIP)
//   poles (broom, rake, shovel, rod) and the mower: the hand grips the shaft; the tool reaches the ground (opts.len)
// Flat things (keys, phone, letter, newspaper) are drawn lying down when they are props, so they sit on a counter.
// Tested items may take `colour` (answer colours only on the one item); everything else stays dusty.
import { stroke, blob, fillD, style, OBJECTS, HELD, GRIP } from './extras.js';

const INK = '#000', WOOD = '#B08A68', KRAFT = '#D9BE94', CREAM = '#F4EEE3', COCOA = '#6B4B37', STEEL = '#B8BCC2',
  SLATE = '#56606B', CHAR = '#34363C', SAGE = '#9DAA8A', GREEN = '#7E9C62', STRAW = '#D9B25F', DUSTY = '#6F8FA6',
  MAUVE = '#B98DAB', SAND = '#D9C4A0', SKY = '#DCE8EE';
const F = c => style().colour ? c : '#fff';
const ln = (p, w = 4, o = {}) => stroke(p, w, { over: 2, ...o });
const facet = (p, f, w = 4) => fillD('M' + p.map(q => q.join(',')).join('L') + 'Z', F(f), { flat: true }) +
  p.map((q, i) => ln([q, p[(i + 1) % p.length]], w, { seed: i + 1 })).join('');
const round = (p, f, w = 4, seed = 1) => blob(p, F(f), { flat: true }) + stroke(p, w, { closed: true, seed });
const disc = (x, y, r, f, w = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${F(f)}" stroke="${INK}" stroke-width="${w}"/>`;
const oval = (x, y, rx, ry, f, w = 4) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${F(f)}" stroke="${INK}" stroke-width="${w}"/>`;
const arc = (d, w = 5, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const prop = o => 'kind' in o;
// hung from the hand: drawing has its top at y = -H; held, it moves down so the top is at the hand
const hang = (o, H, inner) => prop(o) ? inner : `<g transform="translate(0 ${H})">${inner}</g>`;
const col = (o, d) => o.colour || d;

// ---------------------------------------------------------------- boxes and papers
function box(o = {}) {         // sealed cardboard package: tape strip + label (o.open: flaps up, empty; o.gift: wrapped with a ribbon)
  if (o.open) return facet([[-60, -90], [60, -90], [78, -108], [-42, -108]], '#8F6F4A', 4.2) +
    facet([[-60, -90], [-84, -132], [-50, -134], [-42, -108]], '#E6D2AE', 4) + facet([[60, -90], [84, -130], [50, -134], [78, -108]], '#C9AA78', 4) +
    facet([[-60, -90], [60, -90], [60, 0], [-60, 0]], col(o, KRAFT), 4.6) + facet([[60, -90], [78, -108], [78, -18], [60, 0]], '#B89A6A', 4.2);
  if (o.gift) return facet([[-60, -90], [60, -90], [60, 0], [-60, 0]], col(o, MAUVE), 4.6) +
    facet([[-60, -90], [60, -90], [78, -108], [-42, -108]], '#D8B6CC', 4.2) + facet([[60, -90], [78, -108], [78, -18], [60, 0]], '#9C6F8E', 4.2) +
    facet([[-12, -108], [12, -108], [12, 0], [-12, 0]], STRAW, 3.6) + facet([[-60, -56], [60, -56], [60, -34], [-60, -34]], STRAW, 3.6) +
    round([[-4, -108], [-40, -142], [-46, -112], [-4, -106]], STRAW, 3.6, 2) + round([[4, -108], [40, -142], [46, -112], [4, -106]], STRAW, 3.6, 3);
  return facet([[-60, -90], [60, -90], [60, 0], [-60, 0]], col(o, KRAFT), 4.6) +
    facet([[-60, -90], [60, -90], [78, -108], [-42, -108]], '#E6D2AE', 4.2) +
    facet([[60, -90], [78, -108], [78, -18], [60, 0]], '#B89A6A', 4.2) +
    facet([[-14, -108], [14, -108], [14, -90], [-14, -90]], '#C9CDD2', 3) +
    ln([[-14, -90], [-14, -2]], 3) + ln([[14, -90], [14, -2]], 3) +
    facet([[-48, -62], [-22, -62], [-22, -34], [-48, -34]], CREAM, 3);
}
function letter(o = {}) {
  if (prop(o)) {               // lying flat
    return facet([[-62, -10], [50, -10], [62, -34], [-50, -34]], CREAM, 4.4) +
      ln([[-50, -34], [6, -20], [62, -34]], 3.6) +
      facet([[34, -28], [48, -28], [50, -22], [36, -22]], MAUVE, 2.6);
  }
  return facet([[-56, -76], [56, -76], [56, 0], [-56, 0]], CREAM, 4.6) +
    ln([[-56, -76], [0, -34], [56, -76]], 4) +
    facet([[28, -22], [48, -22], [48, -6], [28, -6]], MAUVE, 3) +
    ln([[-44, -18], [10, -18]], 4, { seed: 2 });
}
function newspaper(o = {}) {
  if (prop(o)) {
    let s = facet([[-70, -8], [56, -8], [70, -38], [-56, -38]], '#E9E3D6', 4.4) + ln([[-8, -8], [6, -38]], 3);
    s += ln([[-52, -28], [-18, -28]], 5, { seed: 3 }) + ln([[10, -28], [48, -28]], 3, { seed: 2 });
    return s;
  }
  let s = facet([[-58, -112], [58, -112], [58, 0], [-58, 0]], '#E9E3D6', 4.6) + ln([[0, -112], [0, -2]], 3);
  s += facet([[-48, -98], [-8, -98], [-8, -80], [-48, -80]], SLATE, 3);      // headline block
  for (const y of [-64, -50, -36, -22]) s += ln([[-48, y], [-10, y]], 3, { seed: y }) + ln([[10, y], [48, y]], 3, { seed: y + 3 });
  return s + facet([[10, -98], [48, -98], [48, -76], [10, -76]], SAND, 3);   // photo
}
function phone(o = {}) {
  if (prop(o)) {               // lying flat
    return facet([[-50, -6], [50, -6], [58, -30], [-42, -30]], CHAR, 4.6) +
      facet([[-38, -10], [40, -10], [46, -26], [-32, -26]], SKY, 2.6) +
      ln([[-24, -19], [14, -19]], 3, { seed: 3 });
  }
  return round([[-34, -150], [34, -150], [34, 0], [-34, 0]], CHAR, 5, 2) +
    round([[-26, -138], [26, -138], [26, -22], [-26, -22]], SKY, 3, 4) +
    ln([[-16, -118], [14, -118]], 4, { seed: 2 }) + ln([[-16, -100], [8, -100]], 4, { seed: 5 }) +
    `<circle cx="0" cy="-11" r="4" fill="${F('#E3E5E8')}"/>`;
}
// a key: round head at (0,0), toothed shaft pointing down (+y), two clear teeth steps
function oneKey(c, a, w = 1) {
  const shaft = [[-6, 14], [6, 14], [6, 52], [17, 52], [17, 62], [6, 62], [6, 70], [17, 70], [17, 80], [6, 80], [6, 90], [-6, 90]];
  return `<g transform="rotate(${a}) scale(${w} 1)">` + facet(shaft, c, 4.2) +
    disc(0, 0, 17, c, 4.6) + disc(0, 0, 6, '#F7F3EC', 3.4) + `</g>`;
}
function keys(o = {}) {
  if (prop(o)) {               // lying flat on a counter: ring + two keys fanned out, squashed to a low angle
    return `<g transform="translate(0 -22) scale(1 0.42)">` +
      oneKey('#C9A86A', -62) + oneKey('#B8BCC2', 62) + oneKey('#C9A86A', 0) +
      `<circle cx="0" cy="-6" r="20" fill="none" stroke="${INK}" stroke-width="12"/><circle cx="0" cy="-6" r="20" fill="none" stroke="${F(STEEL)}" stroke-width="5"/></g>`;
  }
  // dangling from the hand: ring at the top, two keys hanging below, fanned a little
  return `<g transform="translate(0 32) scale(1.05)">` + oneKey('#C9A86A', -20) + oneKey('#B8BCC2', 20) +
    `<circle cx="0" cy="-8" r="19" fill="none" stroke="${INK}" stroke-width="13"/><circle cx="0" cy="-8" r="19" fill="none" stroke="${F(STEEL)}" stroke-width="6"/></g>`;
}

// rounded rectangle, straight sides (manufactured things: screens, devices)
const rr = (x, y, w, h, r, f, sw = 4) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${F(f)}" stroke="${INK}" stroke-width="${sw}"/>`;
function cellphone(o = {}) {   // smartphone: dark body, lit screen with app squares
  if (prop(o)) return facet([[-32, -4], [32, -4], [42, -36], [-22, -36]], CHAR, 4.6) + facet([[-22, -9], [26, -9], [33, -31], [-15, -31]], '#BFE3F5', 2.6);
  let s = rr(-36, -132, 72, 132, 16, '#22242A', 5) + rr(-28, -120, 56, 106, 6, '#BFE3F5', 2.6) + arc('M-9,-126 L9,-126', 4, '#8A9097');
  for (const y of [-106, -82, -58]) for (const x of [-20, 4]) s += rr(x, y, 16, 16, 4, DUSTY, 2.4);
  return s + rr(-18, -30, 36, 9, 4, '#FFFFFF', 2.4);
}
function register(o = {}) {    // checkout till: cash drawer, sloped keys, raised display, paper receipt
  let s = rr(34, -128, 26, 52, 2, '#FFFFFF', 3.4) + ln([[40, -116], [54, -116]], 3) + ln([[40, -104], [54, -104]], 3, { seed: 2 });   // receipt
  s += facet([[-42, -92], [-28, -92], [-28, -126], [-42, -126]], SLATE, 3.6) +
    rr(-70, -168, 72, 46, 6, CHAR, 5) + rr(-61, -160, 54, 30, 3, '#CDEBC9', 2.6) + ln([[-40, -146], [-16, -146]], 6, { seed: 3 });    // display
  s += facet([[-64, -46], [64, -46], [52, -96], [-52, -96]], '#C9CDD2', 4.8);                                                           // keypad slope
  for (const [i, y] of [-86, -73, -60].entries()) for (let j = 0; j < 4; j++) s += rr(-38 + j * 20 + (i - 1) * -2, y, 14, 9, 2, j === 3 ? STRAW : '#FFFFFF', 2.4);
  return s + facet([[-72, -46], [72, -46], [72, 0], [-72, 0]], SLATE, 5) + ln([[-58, -26], [58, -26]], 3.4) + rr(-16, -21, 32, 10, 4, STEEL, 3);   // drawer
}
function tv(o = {}) {          // flat TV on a low stand, a ball game on: green field, white lines, ball
  const W = '#FFFFFF', line = d => arc(d, 4.5, W);
  return facet([[-104, -72], [104, -72], [104, -14], [-104, -14]], WOOD, 4.8) + ln([[0, -70], [0, -18]], 3.6) +
    facet([[-92, -14], [-78, -14], [-80, 0], [-90, 0]], INK, 2) + facet([[78, -14], [92, -14], [90, 0], [80, 0]], INK, 2) +
    facet([[-10, -92], [10, -92], [14, -76], [-14, -76]], CHAR, 3.6) + facet([[-44, -80], [44, -80], [48, -72], [-48, -72]], CHAR, 3.6) +
    rr(-116, -230, 232, 140, 8, '#22242A', 5) + rr(-105, -219, 210, 118, 2, '#4F8F45', 2.4) +
    line('M-94,-209 H94 V-111 H-94 Z M0,-209 V-111 M-94,-187 H-68 V-133 H-94 M94,-187 H68 V-133 H94') +
    `<circle cx="0" cy="-160" r="24" fill="none" stroke="${F(W)}" stroke-width="4.5"/>` + disc(34, -142, 9, W, 3);
}

// ---------------------------------------------------------------- poles: broom, rake, shovel, fishing rod, mower
// H = total height. Held: hand grips the shaft 60 above the head's foot-line... the tool reaches the ground.
const poleH = o => prop(o) ? 230 : Math.max(150, (o.len ?? 258) + 60);
const poleHold = (o, H, inner) => prop(o) ? inner : `<g transform="translate(0 ${H - 60})">${inner}</g>`;
function broom(o = {}) {
  const H = poleH(o);
  let s = '';
  for (let x = -34; x <= 34; x += 17) s += ln([[x * 0.5, -88], [x, -4]], 3.2, { seed: x });
  return poleHold(o, H, facet([[-36, -92], [36, -92], [48, 0], [-48, 0]], STRAW, 4.6) + s +
    facet([[-5, -H], [5, -H], [5, -92], [-5, -92]], WOOD, 4) +
    facet([[-30, -108], [30, -108], [30, -90], [-30, -90]], SLATE, 4.2));
}
function rake(o = {}) {        // leaf rake: pole + fan of long tines
  const H = poleH(o);
  let s = '';
  for (let i = -4; i <= 4; i++) s += ln([[i * 4, -70], [i * 12.5, -2]], 3.4, { seed: i + 7 });
  return poleHold(o, H, facet([[-5, -H], [5, -H], [5, -70], [-5, -70]], WOOD, 4) +
    facet([[0, -76], [58, -40], [56, -26], [-56, -26], [-58, -40]], '#7E9C62', 4.4) + s +
    ln([[-56, -26], [56, -26]], 4.4, { seed: 9 }));
}
function shovel(o = {}) {      // spade: D-grip, long shaft, steel blade with a foot step
  const H = poleH(o);
  return poleHold(o, H, facet([[-5, -H + 16], [5, -H + 16], [5, -76], [-5, -76]], WOOD, 4) +
    `<path d="M-24,${-H + 14} L24,${-H + 14} L24,${-H + 38} L-24,${-H + 38}" fill="none" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>` +
    `<path d="M-24,${-H + 14} L24,${-H + 14} L24,${-H + 38} L-24,${-H + 38}" fill="none" stroke="${F(WOOD)}" stroke-width="4" stroke-linejoin="round"/>` +
    facet([[-30, -78], [30, -78], [34, -34], [0, 0], [-34, -34]], '#9AA3AB', 4.6) +
    facet([[-30, -78], [30, -78], [30, -66], [-30, -66]], SLATE, 3.6));
}
function fishingrod(o = {}) {  // slanted rod (butt at the hand / ground), reel, line and a float
  const inner = ln([[0, 0], [150, -300]], 9, { taper: 0.05 }) +
    facet([[-6, 8], [14, -2], [24, -26], [4, -36], [-8, -10]], COCOA, 4) +      // cork handle
    disc(30, -34, 15, '#9AA3AB', 4.2) + ln([[28, -34], [44, -34]], 4) +        // reel
    arc('M150,-300 Q176,-250 168,-170', 2.6) + disc(168, -158, 9, CREAM, 3.4) +
    ln([[168, -167], [168, -149]], 3);
  return prop(o) ? inner : `<g transform="translate(-14 28)">${inner}</g>`;
}
function mower(o = {}) {       // push mower facing right, handle back to the left
  const hy = prop(o) ? 258 : (o.len ?? 258) + 6, hx = -112;     // handle end (the hand) height above the ground
  const inner = ln([[-30, -64], [hx + 4, -hy]], 6.5, { seed: 2 }) + ln([[-20, -56], [hx + 14, -hy + 18]], 5, { seed: 4 }) +
    facet([[hx - 6, -hy - 4], [hx + 26, -hy - 8], [hx + 28, -hy + 6], [hx - 6, -hy + 8]], CHAR, 4) +
    facet([[-56, -78], [70, -78], [78, -50], [-44, -48]], SAGE, 4.6) +
    facet([[-56, -78], [-30, -96], [40, -96], [70, -78]], '#7E9C62', 4.4) +
    facet([[-84, -70], [-56, -74], [-46, -34], [-80, -34]], SAND, 4.2) +            // grass bag at the back
    disc(-34, -26, 26, CHAR, 4.6) + disc(-34, -26, 10, STEEL, 3.4) + disc(52, -22, 22, CHAR, 4.6) + disc(52, -22, 8, STEEL, 3.4);
  return prop(o) ? inner : `<g transform="translate(${-hx} ${hy})">${inner}</g>`;
}

// ---------------------------------------------------------------- hung from the hand
function toolbox(o = {}) {
  return hang(o, 132, `<path d="M-30,-86 C-30,-132 30,-132 30,-86" fill="none" stroke="${INK}" stroke-width="7"/>` +
    facet([[-76, -86], [76, -86], [70, 0], [-70, 0]], col(o, '#8E9A7C'), 4.8) +
    facet([[-76, -86], [76, -86], [80, -64], [-80, -64]], '#74806A', 4.4) +
    facet([[-48, -70], [-30, -70], [-30, -52], [-48, -52]], '#E3E5E8', 3.4) +
    facet([[30, -70], [48, -70], [48, -52], [30, -52]], '#E3E5E8', 3.4) +
    ln([[-66, -30], [66, -30]], 3, { seed: 4 }));
}
function cooler(o = {}) {
  return hang(o, 128, `<path d="M-34,-84 C-34,-128 34,-128 34,-84" fill="none" stroke="${INK}" stroke-width="7"/>` +
    facet([[-80, -80], [80, -80], [74, 0], [-74, 0]], col(o, '#8FB0A8'), 4.8) +
    facet([[-86, -86], [86, -86], [86, -62], [-86, -62]], CREAM, 4.6) +
    facet([[-14, -74], [14, -74], [14, -66], [-14, -66]], SLATE, 3) +
    ln([[-66, -34], [66, -34]], 3, { seed: 6 }));
}
function wateringcan(o = {}) {
  return hang(o, 124, `<path d="M-40,-92 C-40,-132 30,-132 30,-92" fill="none" stroke="${INK}" stroke-width="7"/>` +
    `<path d="M40,-30 L112,-100" stroke="${INK}" stroke-width="17" stroke-linecap="round"/><path d="M40,-30 L112,-100" stroke="${F(col(o, SAGE))}" stroke-width="8" stroke-linecap="round"/>` +
    facet([[100, -118], [132, -96], [118, -84], [92, -106]], STEEL, 3.8) +
    facet([[-50, -92], [46, -92], [50, 0], [-54, 0]], col(o, SAGE), 4.8) +
    ln([[-46, -44], [48, -44]], 3, { seed: 3 }) + oval(-2, -92, 48, 9, '#6B7B62', 3.6));
}
function paint(o = {}) {       // paint can: open lid, dripped colour, wire bail; a brush rests on top as a prop
  const P = col(o, DUSTY);
  return hang(o, 124, `<path d="M-46,-90 C-46,-124 46,-124 46,-90" fill="none" stroke="${INK}" stroke-width="5.4"/>` +
    facet([[-46, -90], [46, -90], [42, 0], [-42, 0]], '#C9CDD2', 4.8) +
    `<ellipse cx="0" cy="-90" rx="46" ry="12" fill="${F(P)}" stroke="${INK}" stroke-width="4.4"/>` +
    facet([[-46, -66], [46, -66], [45, -40], [-45, -40]], P, 4) +
    `<path d="M10,-80 C12,-62 18,-58 14,-48" fill="none" stroke="${INK}" stroke-width="3.2"/>`);
}
function brush(o = {}) {       // paint brush; held in the hand like a tool (use grip), tip dipped in `colour`
  const inner = facet([[-5, -150], [5, -150], [5, -62], [-5, -62]], WOOD, 3.8) +
    facet([[-9, -66], [9, -66], [9, -48], [-9, -48]], STEEL, 3.4) +
    facet([[-9, -48], [9, -48], [12, -16], [-12, -16]], col(o, DUSTY), 3.6);
  if (o.lay) return `<g transform="translate(16 0) rotate(-90) scale(1.6) translate(0 105)">${inner}</g>`;   // held out to someone, bristles forward
  return prop(o) ? inner : `<g transform="translate(0 100) rotate(-22) scale(1.6)">${inner}</g>`;
}
function bucketTrash(o = {}) { // trash can with lid and handle (dragged / stood by the kerb; not held)
  return facet([[-46, -112], [46, -112], [38, 0], [-38, 0]], col(o, SLATE), 4.8) +
    ln([[-18, -100], [-14, -10]], 3.4, { colour: '#8A9097' }) + ln([[0, -100], [0, -10]], 3.4, { colour: '#8A9097' }) + ln([[18, -100], [14, -10]], 3.4, { colour: '#8A9097' }) +
    facet([[-54, -128], [54, -128], [50, -108], [-50, -108]], '#6B7684', 4.6) +
    facet([[-14, -142], [14, -142], [14, -128], [-14, -128]], '#6B7684', 4);
}

// ---------------------------------------------------------------- yard and outdoors
function grill(o = {}) {       // kettle grill: bowl with legs fixed to it, domed lid, three legs on the ground
  return ln([[-34, -66], [-56, 0]], 10, { taper: 0.04 }) + ln([[34, -66], [56, 0]], 10, { taper: 0.04 }) + ln([[0, -62], [0, -6]], 10, { taper: 0.04 }) +
    ln([[-52, -22], [52, -22]], 5, { seed: 3 }) +                                            // lower shelf ring
    round([[-72, -92], [-60, -66], [-30, -54], [30, -54], [60, -66], [72, -92]], CHAR, 5, 2) +   // bowl
    facet([[-76, -96], [76, -96], [72, -88], [-72, -88]], '#6B7684', 4) +
    round([[-72, -98], [-52, -150], [0, -172], [52, -150], [72, -98]], '#4A4E55', 5, 4) +   // lid
    ln([[-34, -150], [-14, -126]], 3, { colour: '#8A9097' }) +
    `<path d="M72,-130 C102,-130 102,-106 76,-108" fill="none" stroke="${INK}" stroke-width="5"/>` +
    disc(0, -178, 8, STEEL, 3.4);
}
function mailbox(o = {}) {     // US kerbside mailbox on a post, door end at the right; flag up = mail waiting
  const up = o.flag !== 'down';
  return facet([[-9, -70], [9, -70], [9, 0], [-9, 0]], WOOD, 4.4) + facet([[-44, -80], [44, -80], [44, -66], [-44, -66]], WOOD, 4) +
    round([[-62, -80], [-62, -126], [-38, -152], [38, -152], [62, -126], [62, -80]], col(o, '#A9B3BD'), 5, 3) +
    ln([[48, -84], [48, -128]], 4, { seed: 5 }) + disc(52, -108, 5, CHAR, 3) +
    (up ? facet([[-60, -112], [-46, -112], [-46, -162], [-10, -162], [-10, -198], [-60, -198]], SAND, 4)
        : '') +
    (up ? '' : facet([[-62, -104], [-40, -104], [-40, -94], [-62, -94]], SAND, 4)) +
    ln([[-40, -112], [30, -112]], 3, { seed: 2 });
}
function hose(o = {}) {        // coiled garden hose with a nozzle
  let s = '';
  for (let i = 0; i < 3; i++) {
    const y = -14 - i * 20, rx = 66 - i * 4;
    s += `<ellipse cx="0" cy="${y}" rx="${rx}" ry="22" fill="none" stroke="${INK}" stroke-width="19"/><ellipse cx="0" cy="${y}" rx="${rx}" ry="22" fill="none" stroke="${F(GREEN)}" stroke-width="10"/>`;
  }
  return s + `<path d="M64,-14 C84,-14 84,-6 100,-4" fill="none" stroke="${INK}" stroke-width="19" stroke-linecap="round"/><path d="M64,-14 C84,-14 84,-6 100,-4" fill="none" stroke="${F(GREEN)}" stroke-width="10" stroke-linecap="round"/>` +
    facet([[96, -16], [122, -22], [128, -6], [98, 0]], '#C9A86A', 4) + ln([[128, -14], [140, -14]], 5);
}
function flowers(o = {}) {     // bunch in a jar: three stems, plain round blooms (mauve, cream, plum), leaves
  const bloom = (x, y, c) => disc(x, y, 22, c, 4) + disc(x, y, 7, '#D9C4A0', 3);
  return ln([[0, -60], [-36, -130]], 4) + ln([[0, -60], [0, -150]], 4, { seed: 3 }) + ln([[0, -60], [38, -122]], 4, { seed: 5 }) +
    facet([[-4, -92], [-30, -100], [-18, -78]], SAGE, 3.4) + facet([[4, -84], [30, -92], [18, -70]], SAGE, 3.4) +
    bloom(-38, -138, MAUVE) + bloom(0, -160, CREAM) + bloom(40, -130, '#6E4A64') +
    facet([[-30, -70], [30, -70], [26, 0], [-26, 0]], SKY, 4.6);
}

// ---------------------------------------------------------------- kitchen
function sandwich(o = {}) {    // two slices with lettuce, ham and cheese layers
  const BR = '#D7A866';
  return round([[-54, -22], [-50, -4], [50, -4], [54, -22]], BR, 4.6, 2) +
    round([[-52, -22], [-48, -34], [0, -38], [48, -34], [52, -22]], '#E9E0C6', 4, 4) +      // cheese
    facet([[-56, -36], [56, -36], [52, -46], [-52, -46]], '#B07D86', 4) +                      // ham
    `<path d="M-58,-46 q10,-10 20,0 q10,-10 20,0 q10,-10 20,0 q10,-10 20,0 q10,-10 20,0 q10,-10 18,0" fill="${F(GREEN)}" stroke="${INK}" stroke-width="4"/>` +
    round([[-52, -48], [-46, -64], [0, -70], [46, -64], [52, -48]], BR, 4.6, 6) +
    ln([[-26, -60], [-8, -62]], 3, { seed: 3 });
}
function soupbowl(o = {}) {
  return arc('M-18,-62 q-8,-12 0,-22 q8,-12 0,-22', 3.4) + arc('M10,-62 q-8,-12 0,-22 q8,-12 0,-22', 3.4) +
    facet([[-60, -48], [60, -48], [46, -6], [-46, -6]], col(o, CREAM), 4.8) +
    facet([[-50, -6], [50, -6], [44, 0], [-44, 0]], SLATE, 4) +
    oval(0, -48, 60, 12, '#C98F4E', 4.4) + ln([[-28, -50], [-12, -46]], 3, { colour: '#8A5A2E' }) + ln([[12, -48], [30, -52]], 3, { colour: '#8A5A2E' }) +
    ln([[24, -50], [74, -80]], 6, { taper: 0.02 });                                    // spoon
}
function coffeepot(o = {}) {   // glass carafe with coffee, black lid and handle
  return `<path d="M30,-84 C62,-84 62,-30 26,-30" fill="none" stroke="${INK}" stroke-width="12"/>` +
    facet([[-34, -92], [34, -92], [44, 0], [-44, 0]], SKY, 4.6) +
    facet([[-40, -46], [40, -46], [44, 0], [-44, 0]], '#6B4B37', 4.2) +
    facet([[-38, -104], [38, -104], [36, -88], [-36, -88]], CHAR, 4.4) +
    ln([[-22, -76], [-18, -56]], 3, { colour: '#FFFFFF' }) + disc(0, -110, 7, CHAR, 3.4);
}

// props are drawn small for a whole scene: scale them up so they read at a glance (held objects use HELD)
const BIG = { box: 1.5, letter: 2.2, newspaper: 2.2, phone: 2.4, keys: 2.4, broom: 1.3, rake: 1.3, shovel: 1.3, fishingrod: 1.2, mower: 1.3,
  toolbox: 1.7, cooler: 1.6, wateringcan: 1.7, paintcan: 1.7, brush: 2.5, trashcan: 1.5, grill: 1.3, mailbox: 1.6, hose: 1.7, flowers: 1.6,
  sandwich: 2.4, soupbowl: 2.2, coffeepot: 2.0,
  cellphone: 2.4, register: 1.15, tv: 1 };
const fit = (k, f) => (o = {}) => prop(o) && !o.scale ? `<g transform="scale(${BIG[k]})">${f(o)}</g>` : f(o);
const RAW = { box, letter, newspaper, phone, keys, broom, rake, shovel, fishingrod, mower, toolbox, cooler, wateringcan, paintcan: paint, brush,
  trashcan: bucketTrash, grill, mailbox, hose, flowers, sandwich, soupbowl, coffeepot,
  cellphone, register, tv };
export const KIT = Object.fromEntries(Object.entries(RAW).map(([k, f]) => [k, fit(k, f)]));
Object.assign(OBJECTS, KIT);
// palm-held, bottom on the palm and reaching forward (like mug and pie)
Object.assign(HELD, {
  box: 'translate(36 -6) scale(1.02)', letter: 'translate(30 -4) scale(1.1)', newspaper: 'translate(30 -4) scale(1.0)', phone: 'translate(26 -4) scale(0.85)',
  flowers: 'translate(34 -4) scale(1.1)', sandwich: 'translate(32 -2) scale(1.3)', soupbowl: 'translate(30 -4) scale(1.2)', coffeepot: 'translate(30 -4) scale(1.2)',
  cellphone: 'translate(28 -4) scale(1.05)',
});
['keys', 'toolbox', 'cooler', 'wateringcan', 'paintcan', 'broom', 'rake', 'shovel', 'mower', 'fishingrod'].forEach(k => GRIP.add(k));

// ---------------------------------------------------------------- grid stories (g-*): open umbrella, fence, gate, marks
// Open umbrella, held by the pole at the palm, the canopy over the head (tested colour on the canopy).
function umbrellaOpen(o = {}) {
  const C = col(o, DUSTY);
  return ln([[0, 30], [0, -250]], 7, { seed: 2 }) +
    `<path d="M-6,32 C-30,38 -34,0 -12,2" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>` +
    facet([[-140, -250], [-104, -312], [0, -340], [104, -312], [140, -250], [94, -266], [47, -246], [0, -266], [-47, -246], [-94, -266]], C, 5) +
    ln([[0, -338], [-47, -250]], 3.2, { seed: 3 }) + ln([[0, -338], [47, -250]], 3.2, { seed: 5 }) + ln([[0, -340], [0, -354]], 5);
}
// Picket fence in front of the lawn (x0..x1). colour: paint; old: weathered grey; paintedTo: pickets left of this x are painted, the rest stay old.
function fence(o = {}) {
  const x0 = o.x0 ?? -60, x1 = o.x1 ?? 700, H = o.h ?? 250, old = '#B7B1A6';
  const colourAt = x => o.paintedTo !== undefined ? (x < o.paintedTo ? col(o, DUSTY) : old) : (o.old ? old : col(o, '#FBF8F2'));
  let s = '';
  for (let x = x0 + 14, i = 0; x < x1 - 20; x += 46, i++)
    s += facet([[x, 0], [x, -H + 20], [x + 17, -H], [x + 34, -H + 20], [x + 34, 0]], colourAt(x), 4.4);
  const rail = (y, w) => facet([[x0, y], [x1, y - 2], [x1, y - 2 - w], [x0, y - w]], o.paintedTo !== undefined ? col(o, DUSTY) : (o.old ? old : col(o, '#FBF8F2')), 4.4);
  return s + rail(-48, 22) + rail(-150, 22);
}
// Gate in a fence (centre x): open = swung out toward us, hinged at the left post.
function gate(o = {}) {
  const H = 250, W = 150, wood = col(o, '#FBF8F2');
  const post = x => facet([[x - 14, 0], [x - 14, -H - 20], [x + 14, -H - 20], [x + 14, 0]], '#C7B79E', 4.6);
  let s = '';
  if (o.open) {
    s += post(-W / 2 - 14) + post(W / 2 + 14);
    const pk = [[-W / 2 + 10, -H + 20, -W / 2 + 10, 0], [-W / 2 + 40, -H + 10, -W / 2 + 40, 20], [-W / 2 + 70, -H, -W / 2 + 70, 40]];
    s += facet([[-W / 2 + 6, -H + 16], [-W / 2 + 74, -H - 4], [-W / 2 + 74, 44], [-W / 2 + 6, 8]], wood, 4.6);
    for (const [xa, ya, , yb] of pk) s += ln([[xa, ya + 16], [xa, yb - 6]], 3, { seed: xa });
    s += ln([[-W / 2 + 6, -50], [-W / 2 + 74, -30]], 4, { seed: 7 }) + ln([[-W / 2 + 6, -150], [-W / 2 + 74, -158]], 4, { seed: 8 });
  } else {
    s += post(-W / 2 - 14) + post(W / 2 + 14);
    for (let x = -W / 2 + 4; x < W / 2 - 20; x += 34) s += facet([[x, 0], [x, -H + 20], [x + 14, -H], [x + 28, -H + 20], [x + 28, 0]], wood, 4.2);
    s += facet([[-W / 2, -48], [W / 2, -48], [W / 2, -70], [-W / 2, -70]], wood, 4.2) + facet([[-W / 2, -150], [W / 2, -150], [W / 2, -172], [-W / 2, -172]], wood, 4.2);
  }
  return s;
}
// Wind: three streaming lines. Wobble: little shake marks either side of something.
function windmarks() {
  return [[-40, 0], [0, 56], [-70, 112]].map(([x, y], i) =>
    ln([[x, y], [x + 90, y - 8], [x + 170, y + 6], [x + 230, y - 16]], 8, { seed: i + 1, colour: '#4F6F8C' }) +
    `<path d="M${x + 230},${y - 16} c18,-10 32,4 18,16" fill="none" stroke="#4F6F8C" stroke-width="8" stroke-linecap="round"/>`).join('');
}
function wobble() {
  return ln([[-90, -30], [-110, -60], [-90, -90]], 6, { seed: 1 }) + ln([[-124, -10], [-150, -60], [-124, -110]], 6, { seed: 2 }) +
    ln([[90, -30], [110, -60], [90, -90]], 6, { seed: 3 }) + ln([[124, -10], [150, -60], [124, -110]], 6, { seed: 4 });
}
Object.assign(OBJECTS, { umbrellaOpen, fence, gate, windmarks, wobble });
GRIP.add('umbrellaOpen');
Object.assign(HELD, { umbrellaOpen: 'translate(0 0)' });
