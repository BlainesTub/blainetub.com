// Scene pictures from our own library (Open Peeps parts + our drawings).
// A scene is described in content/scenes.json as plain data; this file turns that
// description into the engine's spec and returns an SVG string.
//
// ── Scene description (JSON) ─────────────────────────────────────────────────────────
// {
//   "bg":   "park" | "street" | "kitchen" | "store" | "hardware" | "storefront" | "yard" (house front with porch + steps, walkway, lawn, picket fence, tree)
//           | "church" (outside: steeple, arched window, double doors, steps) | "hall" (church hall: tall windows, long table, urn),
//   "front": "garage" | "porch" (people on it)   only with bg "yard": use it when the sentence says so
//   "view": "normal" (default) | "wide" | "close"   wide = zoomed out (bicycles); close = waist-up
//                                             (people behind a counter). Same view for every option of a task
//   "people": [{
//     "who":    "walt" | "pam" | "amy" | "joe" | "carl" | "woman" | "man" | "stranger"     (palette.js CHARACTERS)
//     "pose":   "walk" | "sit" (on a bench) | "stand" | "reach" (arm held out) | "bike" | "point" | "wheelchair"
//               | "crouch" (squatting, e.g. at a car wheel; hand at the knee) | "wave" (point pose, open hand raised)
//     "slot":   "left" | "middle" | "right" | "opposite"   or  "x": <number>
//               opposite = facing a "left" person who also reaches, hands meeting in the middle
//     "facing": "right" (default) | "left"
//     "colours": { "top": "sage", "dark": "cocoa", "skin": ..., "hair": ... }   overrides
//     "wear":   { "apron": "red", "cap": "red", "hat": "blue", "scarf": "blue", "glasses": true }
//               merged over the character's default wear; null removes an item
//               (e.g. Pam always has her red apron: "wear": { "apron": null } takes it off)
//     "holds":  "lead" (to the dog) | an object: "wrench" "hammer" "saw" "cookies" "pie" "mug" "plate"
//               needs a pose with a hand anchor: reach, walk, sit, bike
//     "use":    true   hold the object as in use (wrench level, at work) instead of held out
//     (legacy, still accepted: "hat": "<colour>", "scarf": "<colour>")
//   }],
//   "animals": [{ "kind": "dog", "pose": "walk" | "sit", "hat": "<colour>", "x": <n>, "facing": ... }],
//   "props": [
//     { "kind": "counter" }                                 shop counter in front of the people
//     { "kind": "sink", "water": null|"drip"|"run", "faucet": true|false, "fx": 340 }
//                                                           kitchen counter with sink + faucet
//     { "kind": "table", "slot": "middle" }   { "kind": "bench", "x0": 20, "x1": 260 }
//     { "kind": "lamp", "on": "counter", "x": 330 }         objects: lamp part mug cookies pie plate
//     { "kind": "lamp", "under": "table" }  { "kind": "lamp", "next_to": "table" }
//     { "kind": "mug", "x": 300, "y": 0 }                   free placement (y = 0 is the floor)
//     objects: lamp part mug cookies pie plant plate clock radio books cane bag wrench hammer saw
//       "size": "big"|"small" (clock, radio), "colour": "<name>" (radio body)
//     { "kind": "table", "front": true, "top": -200 }       table in front of the people (they stand/sit behind it)
//     { "kind": "chair", "x0": 40, "facing": "left" }       folding chair (seat 160 high)
//     { "kind": "carry", "item": "table"|"ladder", "by": ["amy", "joe"] }
//                                                           carried between two walking people's hands;
//                                                           with one person the far end rests on the ground
//   people[].lean: degrees forward (e.g. 8: leaning over a table);  holds2: object in the other hand (reach: cane)
//   people[].floor: "up" | "down" (house view);  asleep: true (eyes closed + Zzz);  beam: true (flashlight on)
//   pose "lie": asleep on a couch under a blanket ("blanket": colour);  props: stove {fx, flame, what: pot|pan|null},
//   couch / armchair {x0, x1}, table {cloth: colour}, candle {lit}; scene "time": day|night, "storm", "lights":
//   {up, down: on|off} (house), "dim": 0..1 darkens the room, lit candles stay bright
//   people[].seat: "chair" = a kitchen chair behind them (front view, at a table)
//   people[].seat: "none" = a sit pose without the automatic bench (use a chair prop)
//   people[].holds: null = empty hands (Carl's cane is his default)
//   s5-2: { "kind": "car", "x": 320, "scale": 0.85, "flat": "back"|"front", "raised": true, "trunk": true, "colour": ... }
//     { "kind": "bicycle", "flat": "back" }  { "kind": "jack", "flip": true }  gascan bucket tire (standing)  caneLean {lean}
//     held: "jack" (pulled along behind), "gascan" "bucket" "tire" (hang from the hand)
//     { "kind": "shake", "by": ["joe", "carl"] }   clasped hands where two "reach" hands meet
//   s5-3 (bg "basement"): { "kind": "boiler", "cover": "on"|"off"|"lean", "fins": "sooty"|"clean"|"half", "insulation": true }
//     shopvac {to: [dx, dy] hose nozzle}  heater  fan  thermostat  lightswitch  wallclock (centre at x, y)
//     held: "batt" (fiberglass insulation) "towel" "wirebrush" "sponge";  people[].gloves: "<colour>" (work gloves, reach/stand)
//   s5-4/s5-5 (bg "gym"; gym.js): people[].pose (jointed body, Peeps head): stand bottle walk stairs bikeSit pulldown
//     pulldownRest shoulderPress chestPress legPress pushup swing sledPush sledPull benchSit lunge squat row;
//     holds: kettlebell dumbbell medball waterbottle.  Machines share their user's x and scale:
//     latpulldown {bar: down|up} seatedrow chestpress shoulderpress legpress stairmachine treadmill exercisebike;
//     sled {rope: [dx, dy]} gymbench kettlebell dumbbell medball (on the floor).  scene "rain": true (rain lines)
//     car riders: people[].window: "front"|"rear" (head + shoulders in that window); car "wheel": true (steering wheel)
//   OBJECT KIT (kit.js; one drawing each, same look in every story). Props: { "kind": K, "x": n } on the floor, or "on": "counter"|"table".
//     K = box letter newspaper phone keys (letter, newspaper, phone, keys lie flat on a counter) broom rake shovel fishingrod mower
//         toolbox cooler wateringcan paintcan brush trashcan grill mailbox ("flag": "up"|"down") hose flowers sandwich soupbowl coffeepot
//         cellphone (smartphone; lies flat as a prop) register (checkout till, "on": "counter" with x) tv (ball game, on its stand)
//     "colour": "<name>" on box, toolbox, cooler, wateringcan, paintcan, brush, trashcan, mailbox, soupbowl (tested items only: red/blue/yellow)
//     people[].holds (Peeps poses reach / walk / stand / sit / bike have a hand): palm-held = box letter newspaper phone cellphone flowers sandwich soupbowl coffeepot (reach);
//       hung from the fist = keys toolbox cooler wateringcan paintcan kettlebell dumbbell; gripped poles reaching the floor = broom rake shovel mower fishingrod (walk);
//       brush: "use" grip.  Used held: people[].peeps: true forces the Open Peeps body for "walk" / "stand" (otherwise those names pick the jointed gym rig);
//       raw Peeps pose names ("sitting/closed_legs-1", ...) are accepted when "peeps": true.
//   s5-4 / s5-5 with Peeps poses: people on machines use Peeps walk (y lifts them onto the treadmill / stair machine), reach + "lean" (sled push),
//     walk facing left (sled pull, sled { "ropeEnd": [dx, dy] }), sit (bench); sled { "handY": n } puts the poles' tops at the pusher's hand.
//     held kettlebell dumbbell medball (reach pose)
//     held basket (reach pose): basket | basketNoMilk | basketNoEggs | basketNoBread
//   ]
// }
// Colours are names: answer colours (red, blue, yellow, only ever on the tested item) or
// scene colours (palette.js SCENE). Without slots / x the old one-person layout is used.
import { loadPeeps, renderScene, FRAMES } from './peeps.js';
import * as X from './extras.js';
import { BACKGROUNDS } from './backgrounds.js';
import * as GYM from './gym.js';
import { wordSceneSVG } from './daily.js';
import './kit.js';
import './wordset.js';                              // word-row pictures (truck, table, size set ...)                                   // the object kit (adds its objects to X.OBJECTS / HELD / GRIP)
const XR = { ...X, rigPerson: GYM.rigPerson };      // extras + the gym rig (gym.js adds its objects to X.OBJECTS)
import { ANSWER, SCENE, HAIR, SKIN, CHARACTERS, BG_BOLD } from './palette.js';

let lib = null;
export async function initScenes() {
  lib = await loadPeeps('assets/peeps/parts.json');
}

const colour = name => {
  if (typeof name === 'string' && name.startsWith('#')) return name;
  const c = ANSWER[name] || SCENE[name] || HAIR[name] || SKIN[name];
  if (!c) throw new Error(`Unknown scene colour "${name}"`);
  return c;
};

// poses whose shirt is drawn as solid ink and trousers as fill: swap top / dark so clothes keep their colours
const SWAP_COLOURS = new Set(['crouch']);
const FLOORS = { down: 0, up: -600 };
const SLOTS = { left: 0, middle: 190, right: 380, opposite: 330 };
const FURNITURE_TOP = { counter: -250, sink: -250, stove: -250, table: -200 };
// "size": "big" | "small" for objects whose size is tested
const SIZES = { clock: { big: 1.35, small: 0.5 }, radio: { big: 1.6, small: 0.75 }, candle: { big: 1.6, small: 0.8 } };

function person(p, gym = false) {
  const C = CHARACTERS[p.who];
  if (!C) throw new Error(`Unknown character "${p.who}"`);
  // Gym poses (gym.js): Peeps head on a jointed body. Only in the gym, or for a pose Peeps
  // has no body for: elsewhere "walk" and "stand" are Open Peeps (owner: don't mix styles).
  const rig = !p.peeps && GYM.POSES[p.pose] && (gym || !C.poses?.[p.pose]) ? p.pose : null;
  const pose = rig ? 'rig/' + rig : (C.poses?.[p.pose || 'walk'] || (/^(standing|sitting)\//.test(p.pose) ? p.pose : null));   // raw Peeps names allowed
  if (!pose) throw new Error(`Unknown pose "${p.pose}" for "${p.who}"`);
  const colours = { ...C.colours };
  for (const [k, v] of Object.entries(p.colours || {})) colours[k] = colour(v);
  if (SWAP_COLOURS.has(p.pose)) [colours.top, colours.dark] = [colours.dark, colours.top];
  const wear = { ...(C.wear || {}), ...(p.hat ? { hat: p.hat } : {}), ...(p.scarf ? { scarf: p.scarf } : {}), ...(p.wear || {}) };
  const spec = { id: p.who, pose, head: C.head, face: p.asleep ? 'Eyes-Closed' : (p.face || C.face), facialHair: C.facialHair, colours,
    accessory: wear.glasses === false ? undefined : (wear.glasses ? 'Glasses' : C.accessory),
    facing: p.facing || 'right' };
  for (const item of ['hat', 'cap', 'scarf', 'apron', 'beanie']) if (wear[item]) spec[item] = { colour: colour(wear[item]) };
  if (rig) { spec.rig = rig; spec.sleeves = p.sleeves || C.sleeves || 'tee'; }
  if (p.asleep) spec.zzz = true;
  if (p.pose === 'wave') spec.wave = true;
  if (p.waveHolds) spec.waveObject = p.waveHolds;
  if (p.gloves) spec.gloves = colour(p.gloves);
  if (p.floor) spec.y = FLOORS[p.floor];
  if (p.y !== undefined) spec.y = p.y;
  if (C.scale || p.scale) spec.scale = p.scale ?? C.scale;
  if (p.beam) spec.beam = p.beam;
  if (p.lean) spec.lean = p.lean;
  if (p.blanket) spec.blanket = colour(p.blanket);
  if (p.holds2) spec.object2 = p.holds2;
  if (p._clip) spec.clip = p._clip;
  if (p.slot !== undefined || p.x !== undefined) spec.x = p.x ?? SLOTS[p.slot];
  if (p.slot !== undefined && SLOTS[p.slot] === undefined) throw new Error(`Unknown slot "${p.slot}"`);
  const holds = p.holds !== undefined ? p.holds : C.holds;       // null = empty hands
  if (p.seat) spec.seat = p.seat;
  if (p.chairX !== undefined) spec.chairX = p.chairX;
  if (holds === 'lead') spec.holds = 'lead';
  else if (holds) {
    if (!X.OBJECTS[holds]) throw new Error(`Unknown object "${holds}"`);
    spec.object = holds;
    if (p.holdColour || p.holdOpts) spec.objectOpts = { ...(p.holdOpts || {}), ...(p.holdColour ? { colour: colour(p.holdColour) } : {}) };
    if (p.holdScale) spec.heldScale = p.holdScale;
    if (p.use) spec.use = p.use;          // true = 'Work' grip; or a HELD suffix, e.g. "Wheel" (wrench on a car wheel)
  }
  return spec;
}

function animal(a) {
  const spec = { kind: a.kind, pose: a.pose || 'walk' };
  if (a.hat) spec.hat = { colour: colour(a.hat) };
  if (a.x !== undefined) spec.x = a.x;
  if (a.facing) spec.facing = a.facing;
  return spec;
}

// s5-4-p1: people with "window": "front" | "rear" sit in the car of the scene (first "car" prop):
// head and shoulders placed in that window and clipped to it. The car's "wheel": true puts the
// steering wheel in the front window.
const CAR_WINDOWS = { rear: [[-276, -266], [-182, -370], [-44, -372], [-44, -266]], front: [[-22, -266], [-22, -372], [98, -370], [210, -262]] };
function carRiders(desc) {
  const car = (desc.props || []).find(pr => pr.kind === 'car');
  if (!car) return;
  const k = car.scale ?? 1, cx = car.x ?? 0, cy = car.y ?? 0;
  const S = ([x, y]) => [cx + x * k, cy + y * k];
  for (const p of desc.people || []) {
    if (!p.window) continue;
    const w = CAR_WINDOWS[p.window];
    if (!w) throw new Error(`Unknown car window "${p.window}"`);
    p._clip = w.map(S);
    p.pose = 'ride';
    p.scale = p.scale ?? k;
    const mid = p.window === 'front' ? 30 : -150;            // head over the middle of the window
    p.x = cx + (mid - 90) * k; p.y = cy - 141 * k;   // head top just under the roof
  }
  if (car.wheel) {
    desc.props.push({ kind: 'steering', x: cx + 128 * k, y: cy - 274 * k, scale: k, layer: 'top', clip: CAR_WINDOWS.front.map(S) });
  }
}

function props(list, frame, people = [], dark = false) {
  const [fx0, , fx1] = frame;
  const furniture = {};
  const out = [];
  for (const pr of list || []) {
    if (pr.kind === 'counter' || pr.kind === 'sink') {
      const o = { kind: pr.kind, x0: pr.x0 ?? fx0 - 20, x1: pr.x1 ?? fx1 + 20, top: FURNITURE_TOP[pr.kind],
        fx: pr.fx ?? 340, water: pr.water ?? null, faucet: pr.faucet, hands: !!pr.hands };
      furniture[pr.kind] = o; out.push(o);
    } else if (pr.kind === 'stove') {
      const o = { kind: 'stove', x0: pr.x0 ?? fx0 - 20, x1: pr.x1 ?? fx1 + 20, top: -250, fx: pr.fx ?? 420,
        flame: pr.flame !== false, what: pr.what === undefined ? 'pot' : pr.what };
      furniture.stove = o; out.push(o);
    } else if (pr.kind === 'couch' || pr.kind === 'armchair') {
      const x0 = pr.x0 ?? 40;
      out.push({ kind: pr.kind, x0, x1: pr.x1 ?? x0 + (pr.kind === 'couch' ? 560 : 260), h: pr.h ?? 160, y: pr.y ?? (pr.floor ? FLOORS[pr.floor] : 0) });
    } else if (pr.kind === 'table') {
      const x0 = pr.x0 ?? (SLOTS[pr.slot || 'middle'] + 10);
      const o = { kind: 'table', x0, x1: pr.x1 ?? x0 + 240, top: pr.top ?? FURNITURE_TOP.table, front: !!pr.front,
        cloth: pr.cloth ? colour(pr.cloth) : null, flip: pr.flip };
      furniture.table = o; out.push(o);
    } else if (pr.kind === 'chair') {
      out.push({ kind: 'chair', x0: pr.x0 ?? pr.x ?? 0, w: pr.w, facing: pr.facing, flip: pr.flip, colour: pr.colour ? colour(pr.colour) : undefined });
    } else if (pr.kind === 'carry') {
      const hands = (pr.by || []).map(who => people.findIndex(q => q.who === who));
      if (hands.some(i => i < 0)) throw new Error(`carry: unknown person in "by"`);
      out.push({ kind: 'carry', item: pr.item || 'table', hands, length: pr.length });
    } else if (pr.kind === 'shake') {
      const hands = (pr.by || []).map(who => people.findIndex(q => q.who === who));
      if (hands.length !== 2 || hands.some(i => i < 0)) throw new Error(`shake: "by" needs two people in the scene`);
      out.push({ kind: 'shake', hands });
    } else if (pr.kind === 'bench') {
      out.push({ kind: 'bench', x0: pr.x0 ?? 20, x1: pr.x1 ?? 260, colour: pr.colour ? colour(pr.colour) : undefined, back: pr.back });
    } else if (X.OBJECTS[pr.kind]) {
      const ref = pr.on || pr.under || pr.next_to;
      const f = ref ? furniture[ref] : null;
      if (ref && !f) throw new Error(`"${pr.kind}" refers to "${ref}", which must come earlier in props`);
      const o = { ...pr, kind: pr.kind, x: pr.x, y: pr.y ?? 0, scale: pr.scale ?? SIZES[pr.kind]?.[pr.size],
        colour: pr.colour ? colour(pr.colour) : undefined, lit: pr.lit !== false };
      if (pr.light || pr.kind === 'candle') o.light = true;   // candles stay crisp in a dim room (they are counted)
      if (pr.on) { o.y = f.top; o.x ??= (f.x0 + f.x1) / 2; if (pr.on !== 'table' || f.front) o.layer = 'top'; }
      if (pr.under) { o.y = 0; o.x ??= (f.x0 + f.x1) / 2; }
      if (pr.next_to) { o.y = 0; o.x ??= f.x1 + 60; }
      if (o.x === undefined) throw new Error(`"${pr.kind}" needs x or on/under/next_to`);
      if (o.light && dark) o.layer = 'light';
      out.push(o);
      if (GYM.LAYERED.has(pr.kind)) out.push({ ...o, part: 'front', layer: 'top' });   // knee pad / rail / pedal over the user
    } else throw new Error(`Unknown prop "${pr.kind}"`);
  }
  return out;
}

// One object on its own (a build tile). The caller fits the viewBox to it once shown.
let objN = 0;
export function objectSVG(kind, opts = {}, { colour = false } = {}) {
  if (!X.OBJECTS[kind]) throw new Error(`Unknown object "${kind}"`);
  if (!colour) return `<svg xmlns="http://www.w3.org/2000/svg" class="object-svg" viewBox="-80 -80 160 160"><g>${X.OBJECTS[kind]({ len: 160, ...opts })}</g></svg>`;
  // Colour mode, as in a scene (story covers): flat fills, ids unique per drawing.
  const defs = [], prev = X.style();
  X.setStyle({ colour: true, shade: false, ctx: { id: p => `ob${++objN}${p || ''}`, defs } });
  try {
    const body = X.OBJECTS[kind]({ len: 160, ...opts });
    return `<svg xmlns="http://www.w3.org/2000/svg" class="object-svg" viewBox="-80 -80 160 160"><defs>${defs.join('')}</defs><g>${body}</g></svg>`;
  } finally { X.setStyle(prev); }
}

export function sceneSVG(desc, title = '') {
  if (!lib) throw new Error('initScenes() has not finished');
  if (desc.object) return wordSceneSVG(desc, { objects: X.OBJECTS, setStyleFn: X.setStyle });   // one object on a tint (word pictures)
  const view = desc.view || 'normal';
  const frame = FRAMES[view];
  if (!frame) throw new Error(`Unknown view "${view}"`);
  if ((desc.people || []).some(p => p.window)) {          // riders in a car: work on a copy
    desc = { ...desc, people: desc.people.map(p => ({ ...p })), props: (desc.props || []).map(p => ({ ...p })) };
    carRiders(desc);
  }
  const scene = { people: (desc.people || []).map(p => person(p, desc.bg === 'gym')), animals: (desc.animals || []).map(animal),
    props: props(desc.props, frame, desc.people, !!desc.dim) };
  const B = desc.bg ? BACKGROUNDS[desc.bg] : null;
  if (desc.bg && !B) throw new Error(`Unknown background "${desc.bg}"`);
  const bg = B ? f => B(f, desc) + (desc.rain ? GYM.rain(f) : '') : null;   // rain behind people: faces stay clear
  const overlay = B?.overlay ? f => B.overlay(f, desc) : null;
  const out = renderScene(lib, XR, scene, { colour: true, shade: true, panel: true, bg, title, view, overlay, dim: desc.dim || 0, dimBehind: !!desc.dimBehind });
  // A place shown as an answer tile is the feature: swap the soft background colours for bold ones
  // (owner 2026-12-23; quick workaround, the same place stays soft when it is only a backdrop).
  return desc.placeTile ? out.replace(/#[0-9A-Fa-f]{6}\b/g, h => BG_BOLD[h.toUpperCase()] || h) : out;
}
