// Where a sign or label hangs, drawn behind it (owner, D-342): a door, a post, a jar ...
// One drawing per "spot" in content/everyday.json. The sign itself is real text on top, in the middle, so it
// grows with the text size; each drawing therefore keeps what tells the place at its edges, top and bottom.
// Walls, sky and ground run past the frame (x -300 to 900, y -200 to 800), so a wide or tall panel shows more of them, never less of the place.
// Never draw an answer (the jam has no fruit on it, the paint can stays closed).
const K = '#5F564D';
const r = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
const o = (w = 4) => `stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const p = (d, fill = 'none', w = 4) => `<path d="${d}" fill="${fill}" ${o(w)}/>`;
const glint = 'M88,420 L150,96 M118,420 L180,96';

// a glass door in its frame, with a header above it
const door = (wall, frame, header) => r(-300, -200, 1200, 1000, wall) + r(28, 74, 544, 700, frame, o()) + r(66, 112, 468, 350, '#EAF4F8', o()) +
  `<path d="${glint}" stroke="#fff" stroke-width="10" opacity=".9" fill="none"/>` + `<circle cx="553" cy="300" r="12" fill="#F0D37A" ${o()}/>` + header;
const string = p('M130,190 L300,116 L470,190');          // the sign hangs from a hook
const hook = `<circle cx="300" cy="116" r="6" fill="${K}"/>`;
const road = r(-300, 440, 1200, 400, '#85868C') + r(-300, 400, 1200, 44, '#D3D2D0', o(3)) +
  [-160, -10, 140, 290, 440, 590, 740].map(x => r(x, 486, 90, 12, '#F0D37A')).join('');

const SPOTS = {
  'shop-door': () => door('#E6C48F', '#8E6349',
    Array.from({ length: 24 }, (_, i) => `<path d="M${-364 + i * 56},14 h56 l-8,48 h-56z" fill="${i % 2 ? '#FBF8F2' : '#C2705F'}" ${o(3)}/>`).join('')) + string + hook,
  'library-door': () => door('#D9CDBE', '#7A5A45', r(180, 4, 240, 62, '#FBF8F2', o()) +
    p('M300,24 q-34,-18 -72,-6 v36 q38,-12 72,6 q34,-18 72,-6 v-36 q-38,-12 -72,6z M300,24 v36', '#A9C2C4', 4)) + p('M300,112 V462', 'none', 4),
  'hardware-door': () => door('#D3AC7C', '#4F6B45', r(180, 2, 240, 66, '#FBF8F2', o()) +
    `<g transform="translate(300 35) rotate(-28)">${r(-70, -6, 84, 12, '#B08A68', o(3))}${r(8, -22, 24, 44, '#5E656D', o(3))}</g>` +
    `<g transform="translate(300 35) rotate(28)">${r(-70, -6, 84, 12, '#7D848C', o(3))}${p('M10,-18 q26,-4 32,10 l-14,2 v12 l14,2 q-6,14 -32,10z', '#7D848C', 3)}</g>`) + string + hook,
  elevator: () => r(-300, -200, 1200, 1000, '#E5DFD3') + r(24, 70, 516, 700, '#8D979C', o()) + r(50, 96, 464, 700, '#C3CBCE', o()) + p('M282,96 V800', 'none', 6) +
    r(212, 8, 140, 50, '#3A3F45', o()) + p('M246,44 l16,-24 l16,24z', '#F0D37A', 2) + p('M286,22 l16,24 l16,-24z', '#8D979C', 2) +
    r(552, 210, 42, 96, '#FBF8F2', o(3)) + `<circle cx="573" cy="234" r="12" fill="#C3CBCE" ${o(3)}/><circle cx="573" cy="280" r="12" fill="#C3CBCE" ${o(3)}/>`,
  bench: () => r(-300, -200, 1200, 520, '#CFE4EF') + r(-300, 300, 1200, 500, '#B5D197') + p('M-300,300 H900', 'none', 3) +
    p('M60,110 V500 M540,110 V500', 'none', 22) + [84, 150, 216, 282].map(y => r(12, y, 576, 46, '#B98F66', o())).join('') +
    r(-6, 386, 612, 36, '#C79C6E', o()) + p('M20,422 V512 M580,422 V512', 'none', 18),
  post: () => r(-300, -200, 1200, 620, '#CFE4EF') + road + r(284, 40, 32, 384, '#7C8A90', o()),
  pole: () => r(-300, -200, 1200, 560, '#CFE4EF') + r(-300, 330, 1200, 80, '#B5D197') + road + r(274, -40, 52, 470, '#9A7B5E', o()) +
    r(150, 34, 300, 20, '#9A7B5E', o()) + p('M-300,14 Q-60,66 170,30 M430,30 Q660,66 900,14', 'none', 3) + r(162, 18, 14, 16, '#EAF4F8', o(3)) + r(424, 18, 14, 16, '#EAF4F8', o(3)),
  jar: () => r(-300, -200, 1200, 640, '#F3E2B8') + r(-300, 430, 1200, 400, '#B98F66', o()) +
    p('M70,120 Q30,130 30,180 V430 Q30,480 80,480 H520 Q570,480 570,430 V180 Q570,130 530,120z', '#EAF4F8') +
    p('M46,176 H554 V426 Q554,464 516,464 H84 Q46,464 46,426z', '#9C4A45', 3) + r(62, 40, 476, 76, '#C9B183', o()) + p('M62,66 H538 M62,90 H538', 'none', 2.4) +
    `<path d="M62,200 V400" stroke="#fff" stroke-width="9" opacity=".55" stroke-linecap="round"/>`,
  'paint-can': () => r(-300, -200, 1200, 1000, '#D8D3C9') + r(-300, 462, 1200, 40, '#A98260', o()) + r(-300, 502, 1200, 300, '#C4BEB3') +
    p('M44,150 Q300,-150 556,150', 'none', 8) + p('M44,110 V430 Q300,500 556,430 V110z', '#A9B2B6') +
    `<ellipse cx="300" cy="110" rx="256" ry="44" fill="#CBD2D4" ${o()}/><ellipse cx="300" cy="106" rx="206" ry="30" fill="#B7BFC2" ${o(3)}/>` +
    `<circle cx="44" cy="156" r="11" fill="#7C8A90" ${o(3)}/><circle cx="556" cy="156" r="11" fill="#7C8A90" ${o(3)}/>`,
  mailbox: () => r(-300, -200, 1200, 540, '#CFE4EF') + r(-300, 330, 1200, 500, '#B5D197') + p('M-300,330 H900', 'none', 3) + r(270, 420, 60, 300, '#9A7B5E', o()) +
    p('M24,430 V190 Q24,60 150,60 H470 Q576,60 576,190 V430z', '#9FAAB0') + p('M24,190 Q24,60 150,60 Q86,84 86,200 V430 H24z', '#C3CBCE') +
    r(500, 4, 14, 110, '#7C5148', o(3)) + r(500, 4, 66, 36, '#C2705F', o(3)),
};
export const spotSVG = id => (SPOTS[id] ? `<svg class="spot-svg" viewBox="0 0 600 520" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${SPOTS[id]()}</svg>` : '');
