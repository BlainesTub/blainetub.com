// Text-to-speech using the browser's built-in voices.
const synth = window.speechSynthesis;

export const speechAvailable = Boolean(synth);

function pickVoice() {
  const voices = synth.getVoices();
  return (
    voices.find(v => v.lang.startsWith('en') && /natural|google|samantha|daniel/i.test(v.name)) ||
    voices.find(v => v.lang.startsWith('en')) ||
    null
  );
}

export function speak(text, { rate = 0.8 } = {}) {
  if (!synth) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voice = pickVoice();
  if (voice) u.voice = voice;
  u.rate = rate; // slower than normal by default
  synth.speak(u);
}

let queued = [];

// Speak several sentences in order; onSentence(i) fires as each one starts.
let generation = 0;

export function speakSequence(texts, onSentence = () => {}, { rate = 0.8 } = {}) {
  if (!synth) return;
  synth.cancel();
  const gen = ++generation;   // events from an older (cancelled) sequence are ignored
  const report = i => { if (gen === generation) onSentence(i); };
  const voice = pickVoice();
  queued = texts.map(() => null); // keep references so the browser doesn't drop events
  texts.forEach((text, i) => {
    const u = new SpeechSynthesisUtterance(text);
    queued[i] = u;
    if (voice) u.voice = voice;
    u.rate = rate;
    u.onstart = () => report(i);
    u.onerror = () => report(-1);   // no voices / interrupted: don't leave "Stop" showing
    if (i === texts.length - 1) u.onend = () => report(-1);
    synth.speak(u);
  });
}

export function stopSpeaking() {
  generation++;
  if (synth) synth.cancel();
}
