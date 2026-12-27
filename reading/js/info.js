// Reference content for the "How it works" pages (see docs/difficulty.md).
// The sentence ladder is the aphasia expert's (2026-12-22): each step adds one thing.
// Each example is [before, new part, after]; the new part is highlighted.

export const STEPS = [
  { n: 1, name: 'Action', adds: 'a doer and an action', ex: ['I ', 'eat', '.'] },
  { n: 2, name: 'Thing', adds: 'what the action is done to', ex: ['I eat ', 'fish', '.'] },
  { n: 3, name: 'Place', adds: 'where, at the end', ex: ['I eat fish ', 'at the diner', '.'] },
  { n: 4, name: 'Describing word', adds: 'a describing word', ex: ['I eat ', 'fried', ' fish at the diner.'] },
  { n: 5, name: 'Time first', adds: 'when, at the start', ex: ['', 'On Friday,', ' I eat fried fish at the diner.'] },
  { n: 6, name: 'Two people', adds: 'two people: word order says who does what', ex: ['On Friday, ', 'Dan buys Ann', ' a plate of fried fish.'] },
  { n: 7, name: 'Not', adds: 'not', ex: ['Ann ', 'does not', ' eat the fish.'] },
  { n: 8, name: 'Two actions', adds: 'two actions in one sentence', ex: ['Dan pays the bill ', 'and goes home', '.'] },
  { n: 9, name: 'Past', adds: 'the past (ate, went)', ex: ['Last Friday, Dan ', 'ate', ' fried fish at the diner.'] },
  { n: 10, name: 'Two parts', adds: 'two parts joined by because, so, but', ex: ['Dan eats the fish ', 'because Ann is full', '.'] },
];

export const stepInfo = n => STEPS.find(s => s.n === n) || null;

// Beyond step 10 (aphasia expert, 2026-12-22): used by the reading check. A profile,
// not a strict ladder: missing one of these does not mean missing the next.
// Later: 20 only / every / except, 21 left-out words, 22 a part inside a part.
export const STEPS_MORE = [
  { n: 11, name: 'Before / after', adds: 'the order you read is not the order it happened', ex: ['Dan pays the bill ', 'after he eats the fish', '.'] },
  { n: 12, name: 'Done by', adds: 'the doer comes last ("by")', ex: ['Dan ', 'is thanked by Ann', '.'] },
  { n: 13, name: 'Who', adds: '"who" tells which person', ex: ['The man ', 'who eats fish', ' pays the bill.'] },
  { n: 14, name: 'That', adds: '"that" with a second doer', ex: ['The fish ', 'that Ann cooks', ' is fried.'] },
  { n: 15, name: 'If', adds: 'a condition', ex: ['', 'If the diner is open,', ' Dan eats fish.'] },
  { n: 16, name: 'Says that', adds: 'what someone says or thinks (it may not be true)', ex: ['', 'Ann thinks that', ' Dan ate the fish.'] },
  { n: 17, name: 'Unless', adds: '"if not", hidden in one word', ex: ['Dan eats fish ', 'unless', ' the diner is closed.'] },
  { n: 18, name: 'Might have', adds: 'maybe, or it did not happen', ex: ['Dan ', 'might have eaten', ' the fish.'] },
  { n: 19, name: 'Action as a thing', adds: 'an action said as a thing', ex: ['', "Dan's visit to the diner", ' was short.'] },
];
export const anyStepInfo = n => stepInfo(n) || STEPS_MORE.find(s => s.n === n) || null;

// One tiny story, seven questions about it. `from`: which sentences the answer
// comes from (1-5), or 'know' (everyday knowledge) or 'all'.
export const MINI_STORY = [
  'Walt lives on Oak Street.',
  'His faucet drips all night.',
  'He cannot sleep.',
  'On Saturday, he walks to the store and buys a new faucet.',
  'That night, he sleeps well.',
];

export const QUESTION_LEVELS = [
  { level: 'Q1', band: 'Easy', name: 'Find it', q: 'Where does Walt live?', a: 'Oak Street', from: [1],
    how: 'The answer is written in one sentence.' },
  { level: 'Q2', band: 'Easy', name: 'Check it', q: 'Does Walt drive to the store?', a: 'No (he walks)', from: [4],
    how: 'One word is changed. Is it still true?' },
  { level: 'Q3', band: 'Medium', name: 'New words', q: 'Does Walt get the faucet for free?', a: 'No (he buys it)', from: [4],
    how: 'Same meaning, different words.' },
  { level: 'Q4', band: 'Medium', name: 'Connect', q: 'Who cannot sleep?', a: 'Walt ("he")', from: [1, 3],
    how: 'Join two sentences: who is "he"? What came first?' },
  { level: 'Q5', band: 'Hard', name: 'Why, from the story', q: 'Why does Walt sleep well?', a: 'He has a new faucet.', from: [2, 3, 4, 5],
    how: 'The reason is in the story, spread over several sentences.' },
  { level: 'Q6', band: 'Hard', name: 'Why, from what you know', q: 'Why does a drip keep him awake?', a: 'The noise.', from: 'know',
    how: 'Needs everyday knowledge the story does not say.' },
  { level: 'Q7', band: 'Hard', name: 'Big picture', q: 'How does Walt feel at the end?', a: 'Happy, rested.', from: 'all',
    how: 'Feelings, and what the story is about.' },
];

export const levelInfo = l => QUESTION_LEVELS.find(x => x.level === l) || null;
