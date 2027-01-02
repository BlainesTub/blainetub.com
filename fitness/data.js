/* Exercises, muscles and the example split, from the draft screens. Public: nobody's own weights belong in here.
   m: the main muscle counts 1 per set, a helping one ½ (an estimate). step: smallest weight change, lb. */
export const NAME = { push: "Push", pull: "Pull", legs: "Legs", run: "Run", bike: "Bike", swim: "Swim", climb: "Climb", free: "Own choice" };
export const CARDIO = ["run", "bike", "swim", "climb"];
export const X = {
  pulldown: { n: "Lat pulldown", short: "Pulldown", m: { lats: 1, uback: .5, bshort: .5 }, zone: "Cables", step: 5, rest: 120, lo: 8, hi: 10 },
  row: { n: "Chest-supported row", short: "Row", m: { uback: 1, lats: .5, rdelt: .5, blong: .5 }, zone: "Dumbbells", step: 5, rest: 120, lo: 8, hi: 12 },
  curl: { n: "Incline curl", short: "Incline curl", m: { blong: 1, bshort: .5 }, zone: "Dumbbells", step: 2.5, rest: 90, lo: 8, hi: 12 },
  face: { n: "Face pull", short: "Face pull", m: { rdelt: 1, uback: .5 }, zone: "Cables", step: 2.5, rest: 90, lo: 12, hi: 15 },
  hammer: { n: "Cable hammer curl", short: "Hammer curl", m: { brach: 1, blong: .5 }, zone: "Cables", step: 2.5, rest: 90, lo: 10, hi: 12 },
  bench: { n: "Dumbbell bench press", short: "Bench", m: { chest: 1, fdelt: .5, tlat: .5 }, zone: "Dumbbells", step: 5, rest: 120, lo: 8, hi: 12 },
  press: { n: "Shoulder press", short: "Press", m: { fdelt: 1, sdelt: .5, tlat: .5 }, zone: "Dumbbells", step: 5, rest: 120, lo: 8, hi: 12 },
  raise: { n: "Lateral raise", short: "Raise", m: { sdelt: 1 }, zone: "Dumbbells", step: 2.5, rest: 90, lo: 12, hi: 15 },
  ohext: { n: "Overhead extension", short: "Extension", m: { tlong: 1, tlat: .5 }, zone: "Cables", step: 2.5, rest: 90, lo: 10, hi: 12 },
  squat: { n: "Back squat", short: "Squat", m: { quads: 1, glutes: .5 }, zone: "Bars", step: 5, rest: 120, lo: 6, hi: 10 },
  rdl: { n: "Romanian deadlift", short: "RDL", m: { hams: 1, glutes: .5, lback: .5 }, zone: "Bars", step: 5, rest: 120, lo: 8, hi: 10 },
  calf: { n: "Calf raise", short: "Calves", m: { calves: 1 }, zone: "Machines", step: 5, rest: 90, lo: 10, hi: 15 },
  knee: { n: "Hanging leg raise", short: "Leg raise", m: { abs: 1 }, zone: "Bars", step: 2.5, rest: 90, lo: 8, hi: 12 },
};
export const ALT = { // same main muscle, another place
  pulldown: [["Pull-up", "Bars", "same muscles, your own weight"], ["Straight-arm pulldown", "Cables", "lats only, no biceps"], ["One-arm row", "Dumbbells", "lats, more upper back"], ["Machine pulldown", "Machines", "nearly the same"]],
  row: [["Seated cable row", "Cables", "nearly the same"], ["Bent-over row", "Bars", "nearly the same, more lower back"], ["Machine row", "Machines", "nearly the same"]],
  curl: [["Cable curl behind the body", "Cables", "nearly the same"], ["Barbell curl", "Bars", "both heads"], ["Preacher curl", "Machines", "leans to the short head"]],
  face: [["Bent-over rear raise", "Dumbbells", "rear shoulder"], ["Reverse fly", "Machines", "rear shoulder"]],
  hammer: [["Across-body hammer curl", "Dumbbells", "nearly the same"], ["Reverse curl", "Bars", "more forearm"]],
  bench: [["Barbell bench press", "Bars", "nearly the same"], ["Chest press machine", "Machines", "nearly the same"], ["Cable fly", "Cables", "chest, less triceps"]],
  press: [["Arnold press", "Dumbbells", "nearly the same"], ["Barbell overhead press", "Bars", "nearly the same"], ["Shoulder press machine", "Machines", "nearly the same"]],
  raise: [["Cable lateral raise", "Cables", "nearly the same"], ["Lateral raise machine", "Machines", "nearly the same"]],
  ohext: [["Skull crusher", "Dumbbells", "nearly the same"], ["Dips", "Bars", "more chest, your own weight"], ["Triceps pushdown", "Cables", "less long head"]],
  squat: [["Leg press", "Machines", "nearly the same, easier on the back"], ["Bulgarian split squat", "Dumbbells", "one leg at a time"]],
  rdl: [["Dumbbell Romanian deadlift", "Dumbbells", "nearly the same"], ["Leg curl", "Machines", "back of the thigh only"]],
  calf: [["Calf press", "Machines", "nearly the same"], ["Dumbbell calf raise", "Dumbbells", "nearly the same"]],
  knee: [["Cable crunch", "Cables", "nearly the same"], ["Crunch machine", "Machines", "nearly the same"]],
};
export const FREE = { "Pull-up": { lats: 1, uback: .5, bshort: .5 }, "Incline curl": X.curl.m, Bench: X.bench.m, Dips: { tlat: 1, chest: .5, tlong: .5 }, "Push-up": X.bench.m, Squat: X.squat.m, "Leg raise": X.knee.m };
export const BODY = { chest: ["Chest", { chest: "Chest" }], back: ["Back", { lats: "Lats", uback: "Upper back", lback: "Lower back" }], shoulders: ["Shoulders", { fdelt: "Front", sdelt: "Side", rdelt: "Rear" }],
  biceps: ["Biceps", { blong: "Long head", bshort: "Short head", brach: "Brachialis" }], triceps: ["Triceps", { tlong: "Long head", tlat: "Outer heads" }],
  thighs: ["Thighs", { quads: "Front", hams: "Back" }], glutes: ["Glutes", { glutes: "Glutes" }], calves: ["Calves", { calves: "Calves" }], abs: ["Abs", { abs: "Abs" }] };
export const PARTS = Object.fromEntries(Object.entries(BODY).map(([k, v]) => [k, Object.keys(v[1])]));
export const AREAS = { "Arms + shoulders": ["biceps", "triceps", "shoulders"], "Chest + back": ["chest", "back"], Legs: ["thighs", "glutes", "calves"], Abs: ["abs"] };
export const TARGET = { chest: [8, 14], back: [10, 16], shoulders: [8, 14], biceps: [6, 12], triceps: [6, 12], thighs: [10, 16], glutes: [4, 10], calves: [4, 8], abs: [4, 8] }; // placeholders
export const PLAN = ["legs", "push", "run", "pull", "legs", "push", "bike"]; // Monday first: the draft's example
export const WORKOUT = {
  push: [{ p: ["bench"], sets: 4 }, { p: ["press"], sets: 3 }, { p: ["raise"], sets: 3 }, { p: ["ohext"], sets: 3, kind: "drop" }],
  pull: [{ p: ["pulldown"], sets: 3 }, { p: ["row"], sets: 3 }, { p: ["curl", "face"], sets: 3, kind: "super" }, { p: ["hammer"], sets: 3, kind: "drop" }],
  legs: [{ p: ["squat"], sets: 4 }, { p: ["rdl"], sets: 3 }, { p: ["calf", "knee"], sets: 3, kind: "super" }],
};
