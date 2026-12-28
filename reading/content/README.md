# Content files

The app and the release check both read these files.

**Editing by script:** keep each file's layout, or the diff becomes the whole file. `scenes.json`: `json.dumps(..., indent=2)`, no newline at the end;
`items.json`, `lookalikes.json`: `indent=2`; `levels.json`, `stories.json` are laid out by hand: edit them as text.

| File | What it holds |
|---|---|
| `items.json` | Every picture: `id → { label, file }`. `label` is what the picture shows (used as alt text and as the expected answer in blind naming). |
| `levels.json` | Levels and their questions. |
| `scenes.json` | Drawn scenes from our own library: `id → { label, scene }`. A scene id is used in tasks exactly like a picture id, alone in its option. See `js/scenes/index.js` for the scene description format. |
| `lookalikes.json` | Pairs of pictures too similar to appear on the same screen. |
| `stories.json` | Stories: `{ id, title, level, steps, characters?, paragraphs: [[sentence, ...], ...], questions? }`. A sentence with `"task": "choose"` uses the question format below plus `tests`; `"task": "none"` is read-only (`id` + `text` + `step`). Every sentence has a `step` (see below). Optional `"reversible": false` on a picture task whose roles can't be swapped ("made by Carl"): it then doesn't count toward its step. |
| `smalltalk.json` | Small talk (M3c): `places` and `scripts` (`{ id, place, title, with, lines: [{ id, who, kind, text, plain?, choose?: { wrong: [2] } }] }`). Format and rules: [the spec](../docs/specs/2026-12-27-m3c-small-talk.md). Covers: `scripts/talk_covers.py`. |
| `assessment.json` | The reading check (see docs/assessment.md): `parts`, unscored `warmups`, and `items` (`pic`: `answer` + 3 `foils` as inline scene descriptions, each foil with its `trap`; `word`: `q`, `answer`, `foils`; `build`: `scene` template with `@slot` placeholders, `slots` of 3 tile options, `answer`; see js/build.js). |

## A question

```json
{ "id": "l2-03", "text": "I walk the dog.", "scene": ["walk_dog"],
  "distractors": [["walk"], ["run"], ["drive"]] }
```

- `scene`: picture ids for the correct answer.
- `distractors`: exactly 3 wrong options. Best when each differs from the
  answer by one element (`walk_dog` vs `walk`).
- Optional `"nearMiss": [["walk"]]`: wrong options that are *partly* right (verb read,
  object missed). Picking one is recorded as a near miss in stats. Must be one of the distractors.
- Never put a look-alike pair on one screen; `scripts/release_check.py` will fail.

## Story rules (enforced by the gate)

- Sentences of at most 60 characters.
- About 1 picture task in 3–4 sentences for long stories, at least one per paragraph (gate warns).
- A wrong option is never the answer to the previous sentence, or to any later one.
- Prefer wrong options from outside the story (aphasia expert).

## Comprehension questions (`questions` in a story)

Shown after the last sentence, with the story text still visible.

```json
{ "id": "s4-1-q1", "text": "Where does Rosa live?", "type": "word",
  "options": ["Hill Street", "Park Street", "Main Street"], "answer": "Hill Street", "kind": "literal" }
```

- `type`: `word` (3 text options), `yesno` (`answer` is `"yes"` or `"no"`), or `picture` (3 options,
  each a list of picture ids).
- `kind`: `literal` (levels Q1–Q4) or `inference` (Q5–Q7).

Tags used to map his comprehension (see docs/difficulty.md, "The two scales"):

- `level`: `Q1` find it · `Q2` check it (yes/no, one word swapped) · `Q3` same meaning, new words ·
  `Q4` connect two sentences · `Q5` why, from the text · `Q6` why, from everyday knowledge ·
  `Q7` big picture (feelings, intentions, what the story is about).
- `source`: the sentence ids the answer comes from.
- `hops`: how many facts must be linked: `1`, `2`, or `3` (= three or more). An outside fact
  (Q6 everyday knowledge) counts as one.
- `changed` (Q2 only): the kind of word being checked, from the closed list below. In a "no"
  question it is the word that was swapped; in the matching "yes" question it is the same kind
  of word, kept as in the text.
- `link` (Q4–Q7): `true` if the text gives a link word for the connection (*because*, *so*,
  *but*), `false` if the reader has to make the link alone.
- `lure` (optional): a wrong word that also appears elsewhere in the story (e.g. "Monday").
- Answer format and polarity are not tagged: they come from `type` and `answer`.

Questions are listed **easiest first**: by `level`, then `hops`. Every story with questions has
at least one Q1, a Q2 "yes", a Q2 "no", Q3, Q4, Q5 and Q6 (Q7 where natural), about 8–11 in all.
Keep yes and no answers balanced. Question ids never change, even when the list is reordered
(stats refer to them); new questions continue the numbering.

## Difficulty tags on sentences and stories

- `step` (every sentence): the hardest structure in the sentence on the sentence ladder:
  1 action (S-V) · 2 thing (S-V-O) · 3 place at the end · 4 one describing word ·
  5 time or place first ("On Friday, …") · 6 two people, reversible roles ("gives him") ·
  7 not · 8 two actions, one subject ("pays and goes home") · 9 past tense ·
  10 two clauses (because/so/but, "asks if", "to help him", "X, and Y").
  Speech is graded by what is inside it and around it.
- `steps` (per story): `{ "max": N, "typical": N }`, the highest sentence `step` and the median
  (the lower middle value for an even count). The release gate checks it against the sentences.
- `tests` (every picture task): one tag per distractor, in distractor order, naming what that
  wrong picture changes. A wrong pick then shows what he missed.

Closed list for `tests` and `changed`: `who` (another person does it), `count` (how many people),
`role` (giver and receiver swapped), `action`, `object`, `place`, `colour`, `size`, `number`
(how many things), `quantifier` (all / some), `binding` (a thing or feature on the wrong person),
`state` (on/off, awake/asleep), `time`, `negation`.

## Pictures

Pictures come from **our own library** (Open Peeps people plus our own drawings; see
docs/design.md). **Don't add new Mulberry pictures**: the Mulberry items in `items.json` only
serve the old levels and "Next door" until those are redrawn.

Until a scene is drawn, a sentence that will get a picture task stays read-only and
carries `"planned": "<plan id>"`. The id points to its spec in `docs/illustration-plan.md`.
The gate counts planned tasks toward the one-per-paragraph rule and lists them as warnings.
