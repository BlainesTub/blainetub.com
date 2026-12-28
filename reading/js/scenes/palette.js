// Colour rules for the Peeps pictures.
//
// 1. ANSWER colours are reserved. A colour that decides a task (red hat vs blue hat) is
//    always one of these, and never appears anywhere else in that scene: not in clothes,
//    not in the background, not on the dog. They are saturated and differ in greyscale
//    (yellow light, red mid, blue dark), so they still separate without colour vision.
// 2. SCENE colours are everything else: low-chroma "dusty" tones (mauve, oatmeal, khaki,
//    cocoa, slate, sage). None of them is a saturated red, blue or yellow.
// 3. Backgrounds use only BG tones: lighter and lower-contrast than figures, so people,
//    the dog and the answer colour stand out. Background ink is warm grey, not black.
// 4. Green is not an answer colour (parks are green); if we ever need it, use it only on
//    indoor / street backgrounds.

export const ANSWER = {
  red:    '#FA5441',   // grey ~ 118
  blue:   '#172B78',   // grey ~ 44
  yellow: '#F6C324',   // grey ~ 196
};

export const SKIN = {           // six tones, light to deep
  s1: '#F7D9C4', s2: '#EDC3A0', s3: '#D7A07A', s4: '#B07650', s5: '#8A5635', s6: '#5C3823',
};

export const HAIR = {
  black: '#1F1B19', darkBrown: '#3E2B20', brown: '#71503A', ash: '#C8B79C', grey: '#A9A6A1', white: '#E7E4DE',
};

export const SCENE = {
  mauve: '#B98DAB', plum: '#6E4A64', oatmeal: '#EBDDC6', sand: '#D9C4A0', khaki: '#BDAE86',
  cocoa: '#6B4B37', charcoal: '#34363C', slate: '#56606B', sage: '#9DAA8A', cream: '#F4EEE3',
  grey: '#A9A59E', brownPants: '#5E4636', tan: '#A98463', denim: '#4B5160',
};

export const BG = {
  sky: '#CFE4EF', dots: '#BFD8E6', ink: '#5F564D',
  tree: '#8DB67A', treeDark: '#76A263', trunk: '#9A7B5E', grass: '#B5D197', path: '#E3D2B0', pathEdge: '#C4AB86',
  houseA: '#E6C48F', houseB: '#D9A595', houseC: '#A9C2C4', roof: '#94705F', window: '#EAF4F8', door: '#8E6349',
  walk: '#D3D2D0', curb: '#A9A7A5', road: '#85868C',
  wall: '#F3E2B8', tile: '#E8D3A2', counter: '#B98F66', cabinet: '#D3AC7C', floor: '#C9A67E', shelf: '#A98260',
};
// Bold versions of BG, for a place shown on its own as an answer tile (see sceneSVG).
const BOLD = {
  sky: '#D6E8F5', dots: '#C4DAEA', tree: '#6FA35A', treeDark: '#4F8A3F', trunk: '#8A6A4A', grass: '#9CCB7A',
  path: '#D9C29A', pathEdge: '#B89A6A', houseA: '#E7C98F', houseB: '#D9A89A', houseC: '#C9D3A0', roof: '#9A6A55',
  window: '#E6F1F8', door: '#9A6A4A', walk: '#C9C9CF', curb: '#9A9AA3', road: '#6F6F78',
  wall: '#F3DCA0', tile: '#E8C98C', counter: '#B98E5E', cabinet: '#C99A62', floor: '#B88B5A', shelf: '#A8774A',
};
export const BG_BOLD = Object.fromEntries(Object.entries(BOLD).map(([k, v]) => [BG[k].toUpperCase(), v]));


// Named characters. Same character = same head, hair, colours and default wear in every
// scene. `poses` maps the scene description's pose names to Open Peeps poses.
// `wear` = default worn items (a scene can override or remove them with null).
const POSES = { walk: 'standing/walking-1', sit: 'sitting/crossed_legs', stand: 'standing/resting-1',
                reach: 'standing/robot_dance-1', bike: 'sitting/bike', point: 'standing/pointing_finger-1',
                wheelchair: 'sitting/wheelchair', lie: 'lie', crouch: 'sitting/mid-1', wave: 'standing/pointing_finger-1',
                ride: 'bust/Tee-1' };   // ride: head + shoulders in a car window (s5-4-p1)
export const CHARACTERS = {
  woman: { head: 'Long', face: 'Smiling', poses: POSES,
           colours: { skin: SKIN.s3, hair: HAIR.darkBrown, top: SCENE.mauve, dark: SCENE.charcoal } },
  man:   { head: 'Short-2', face: 'Smiling', facialHair: 'Full', poses: { ...POSES, walk: 'standing/walking-2' },
           colours: { skin: SKIN.s5, hair: HAIR.black, top: SCENE.khaki, dark: SCENE.cocoa } },
  // story s4-2 "The dripping faucet"
  walt:  { head: 'Gray-Short', face: 'Smiling', facialHair: 'Moustache-5', accessory: 'Glasses', poses: POSES,
           colours: { skin: SKIN.s2, hair: HAIR.grey, top: SCENE.sage, dark: SCENE.brownPants } },
  pam:   { head: 'Bun-2', face: 'Smiling', poses: POSES, wear: { apron: 'red' },
           colours: { skin: SKIN.s4, hair: HAIR.black, top: SCENE.sand, dark: SCENE.charcoal } },
  // story s45-1 "The yard sale"
  amy:   { head: 'Long-Bangs', face: 'Smiling', poses: POSES,
           colours: { skin: SKIN.s2, hair: HAIR.darkBrown, top: SCENE.plum, dark: SCENE.charcoal } },
  joe:   { head: 'No-Hair-1', face: 'Smiling', facialHair: 'Full', poses: POSES,
           colours: { skin: SKIN.s4, hair: HAIR.grey, top: SCENE.slate, dark: SCENE.denim } },
  // Carl: the Peeps flat-cap head (hat-hip), its solid ink recoloured brown; always has his cane
  // Carl, about 80: white hair under a drawn brown flat cap, white moustache, lined face, glasses, cane
  carl:  { head: 'Gray-Short', face: 'Old', facialHair: 'Moustache-7', accessory: 'Glasses', poses: POSES, holds: 'cane',
           wear: { cap: 'cocoa' },
           colours: { skin: SKIN.s1, hair: HAIR.white, top: SCENE.tan, dark: SCENE.charcoal } },
  // story s5-1 "The storm"
  ray:   { head: 'Gray-Short', face: 'Smiling', facialHair: 'Full', accessory: 'Glasses-3', poses: POSES,
           colours: { skin: SKIN.s2, hair: HAIR.white, beard: HAIR.grey, top: SCENE.khaki, dark: SCENE.brownPants } },
  nora:  { head: 'Bangs-2', face: 'Smiling', poses: POSES,
           colours: { skin: SKIN.s5, hair: HAIR.black, top: SCENE.plum, dark: SCENE.charcoal } },
  ben:   { head: 'Short-4', face: 'Smiling', poses: POSES, wear: { beanie: 'grey' }, scale: 1.06,
           colours: { skin: SKIN.s5, hair: HAIR.black, top: SCENE.mauve, dark: SCENE.denim } },
  // story s4-1 "Next door": Rosa (about 50, grey-brown hair, blue top) and Frank (about 70, short grey hair, green top)
  rosa:  { head: 'Long', face: 'Smiling', poses: POSES,
           colours: { skin: SKIN.s3, hair: HAIR.darkBrown, top: '#4F78A8', dark: SCENE.charcoal } },
  frank: { head: 'Short-2', face: 'Smiling', poses: { ...POSES, walk: 'standing/walking-2' },
           colours: { skin: SKIN.s2, hair: HAIR.grey, top: '#4F8A55', dark: SCENE.brownPants } },
  // M3b seasons (docs/seasons.md). Level 1 "Sunday dinner": rose / rust family
  bill:  { head: 'Gray-Short', face: 'Smiling', facialHair: 'Moustache-8', poses: POSES,
           colours: { skin: SKIN.s2, hair: HAIR.white, top: '#B9606B', dark: SCENE.charcoal } },
  june:  { head: 'Long-Curly', face: 'Smiling', poses: POSES,
           colours: { skin: SKIN.s4, hair: HAIR.darkBrown, top: '#EFE3CF', dark: SCENE.denim } },
  sam:   { head: 'Flat-Top', face: 'Smiling', poses: POSES, scale: 1.04,
           colours: { skin: SKIN.s4, hair: HAIR.black, top: '#B5562E', dark: SCENE.denim } },
  // Level 2 "The town garden": teal / aqua family
  gloria: { head: 'Gray-Bun', face: 'Smiling', accessory: 'Glasses-2', poses: POSES,
           colours: { skin: SKIN.s3, hair: HAIR.grey, top: '#2E7F7A', dark: SCENE.brownPants } },
  hector: { head: 'Short-3', face: 'Smiling', facialHair: 'Full-2', poses: POSES,   // walking-2 swaps shirt and trouser colours
           colours: { skin: SKIN.s4, hair: HAIR.black, top: SCENE.oatmeal, dark: SCENE.cocoa } },
  kim:   { head: 'Medium-Bangs', face: 'Smiling', poses: POSES,
           colours: { skin: SKIN.s2, hair: HAIR.black, top: '#6EC1C0', dark: SCENE.charcoal } },
  // Level 3 "The corner store": lilac / violet family
  ruth:  { head: 'Afro', face: 'Smiling', poses: POSES,
           colours: { skin: SKIN.s6, hair: HAIR.black, top: '#B7A2D6', dark: SCENE.charcoal } },
  leon:  { head: 'Gray-Short', face: 'Old', facialHair: 'Goatee-2', poses: POSES, wear: { cap: 'charcoal' },   // white hair under the cap + white goatee: reads as old (reviewer)
           colours: { skin: SKIN.s3, hair: HAIR.white, top: SCENE.charcoal, dark: SCENE.brownPants } },
  tony:  { head: 'Shaved-2', face: 'Smiling', facialHair: 'Full-3', poses: POSES,   // was cornrows: read as a woman (owner); walking-2 swapped his shirt and trouser colours
           colours: { skin: SKIN.s5, hair: HAIR.black, top: '#6A4C9C', dark: SCENE.denim } },
  // an unnamed passer-by (neutral grey top), for "someone else" foils
  stranger: { head: 'Long', face: 'Smiling', poses: POSES,
           colours: { skin: SKIN.s3, hair: HAIR.darkBrown, top: SCENE.grey, dark: SCENE.charcoal } },
};
CHARACTERS.woman.walk = POSES.walk; CHARACTERS.woman.sit = POSES.sit;      // old field names (prototype)

export const DOG_COLOURS = { coat: SCENE.oatmeal, patch: SCENE.cocoa, collar: SCENE.charcoal };

// darker tone of a colour for the single cel-shadow
export function shade(hex, k = 0.84) {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(v * k));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
}
