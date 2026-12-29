// The Polish voice of this device. Free, and nothing is sent anywhere by us.
const synth = window.speechSynthesis;
let voices = [], saying; // Chrome drops the end event if nothing holds the utterance.
const load = () => { voices = synth?.getVoices().filter((v) => /^pl/i.test(v.lang)) ?? []; };
load(); synth?.addEventListener?.("voiceschanged", load);

export const voiceNames = () => voices.map((v) => v.name);

/** Says the creature's word in its own voice. Returns a function that tells whether it is done. */
export function utter(c) {
  if (!voices.length) return () => true;
  let ended = false;
  if (synth.speaking || synth.pending) synth.cancel();
  saying = new SpeechSynthesisUtterance(c.word + "!");
  Object.assign(saying, { voice: voices[c.voice % voices.length], lang: "pl-PL", pitch: c.chirp, rate: c.patter });
  saying.onend = saying.onerror = () => { ended = true; };
  synth.speak(saying);
  return () => ended;
}
