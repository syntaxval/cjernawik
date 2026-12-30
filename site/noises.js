// Every creature has its own noise, made from its word. No recordings: a small throat is simulated.
// The head decides the animal call and its voice. The middle syllables decide the tune. The last one adds an ending, such as a burp.
// So a child calls like one parent and ends like the other.
import { hash, rng } from "./creature.js";
import { genes } from "./words.js";
import { fate } from "./sha256.js";

export const RATE = 32000;
// Where the mouth resonates, in Hz. M is a closed mouth.
const VOWELS = { a: [820, 1250, 2700], e: [520, 1850, 2600], i: [300, 2300, 3200], o: [470, 860, 2500], u: [320, 680, 2300], y: [740, 1750, 2550], m: [240, 900, 2100] };

/** Reads a curve such as [100, 300, 200] at t from 0 to 1. */
function along(curve, t) {
  if (!Array.isArray(curve)) return curve;
  if (curve.length === 1) return curve[0];
  const x = Math.min(0.9999, Math.max(0, t)) * (curve.length - 1), i = Math.floor(x);
  return curve[i] + (curve[i + 1] - curve[i]) * (x - i);
}

/**
 * One sound. Curves run over its length.
 * f: pitch. v: vowels, such as "mua". breath: 0 is all voice, 1 is all air. rasp: [times a second, depth] of flutter.
 * wave: [times a second, depth] of vibrato. crack: chance that the voice jumps an octave. pure: a whistle, with no throat.
 */
const DEFAULTS = { d: 0.3, f: 200, v: "a", breath: 0.06, rasp: [0, 0], wave: [0, 0], loud: 1, crack: 0, pure: false, attack: 0.012, release: 0.05, gap: 0.04 };

function sing(out, at, note, throat, r) {
  const s = { ...DEFAULTS, ...note }, n = Math.floor(s.d * RATE), start = Math.floor(at * RATE);
  const mouths = [...s.v].map((k) => VOWELS[k]), bands = [0, 1, 2].map(() => ({ y1: 0, y2: 0, x1: 0, x2: 0 }));
  const shapes = [0, 1, 2].map((k) => mouths.map((m) => m[k] * throat)), gains = [1, 0.62, 0.3], wide = [7, 10, 11];
  let phase = 0, flutter = 0, sway = r() * 6, jump = 1, wander = 0, soft = 0, peak = 0.0001;
  const made = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / n;
    if (i % 32 === 0) {
      wander = wander * 0.95 + (r() - 0.5) * 0.012;
      if (i % 1600 === 0) jump = r() < s.crack ? 2 : 1;
      bands.forEach((b, k) => {
        const w = 2 * Math.PI * Math.min(RATE * 0.42, along(shapes[k], t)) / RATE, alpha = Math.sin(w) / (2 * wide[k]);
        b.g = alpha / (1 + alpha); b.a1 = -2 * Math.cos(w) / (1 + alpha); b.a2 = (1 - alpha) / (1 + alpha);
      });
    }
    sway += 2 * Math.PI * along(s.wave[0], t) / RATE;
    const f = along(s.f, t) * jump * (1 + wander + Math.sin(sway) * along(s.wave[1], t)), step = f / RATE;
    phase += step; if (phase >= 1) phase -= 1;
    flutter += along(s.rasp[0], t) / RATE; if (flutter >= 1) flutter -= 1;
    const air = r() * 2 - 1, breath = along(s.breath, t);
    let sound;
    if (s.pure) sound = (Math.sin(phase * 2 * Math.PI) + Math.sin(phase * 4 * Math.PI) * 0.18) * (1 - breath) + air * breath * 0.5;
    else {
      // A sawtooth with its corner rounded, which is close to what vocal cords do.
      let saw = 2 * phase - 1;
      if (phase < step) { const q = phase / step; saw -= q + q - q * q - 1; } else if (phase > 1 - step) { const q = (phase - 1) / step; saw -= q * q + q + q + 1; }
      soft += (saw - soft) * 0.45;
      const x = soft * (1 - breath) + air * breath * 1.5;
      sound = soft * (1 - breath) * 0.1;
      bands.forEach((b, k) => { const y = b.g * (x - b.x2) - b.a1 * b.y1 - b.a2 * b.y2; b.x2 = b.x1; b.x1 = x; b.y2 = b.y1; b.y1 = y; sound += y * gains[k] * 2; });
    }
    sound *= 1 - along(s.rasp[1], t) * Math.min(1, flutter * 1.6);
    sound *= Math.min(1, i / RATE / s.attack, (n - i) / RATE / s.release) * along(s.loud, t);
    made[i] = sound; peak = Math.max(peak, Math.abs(sound));
  }
  // Every sound gets the same peak before its own loudness, or closed vowels would be lost.
  const level = Math.max(...[s.loud].flat()) / peak;
  for (let i = 0; i < n && start + i < out.length; i++) out[start + i] += made[i] * level;
}

const times = (n, make) => Array.from({ length: n }, (_, i) => make(i, n > 1 ? i / (n - 1) : 0));
const lips = (d, f = 90, speed = 24) => ({ d, f, v: "uo", breath: 0.45, rasp: [[speed * 1.2, speed * 0.7], 1], loud: [0.9, 0.3] });

// h() is the head's own luck, n the number of calls, p the pitch.
const CALLS = {
  pig: (h, n, p) => [...times(n, () => ({ d: 0.13 + h() * 0.09, f: [75 * p, 110 * p], v: "oy", breath: 0.72, rasp: [[34, 24 + h() * 16], 0.95], gap: 0.05 })), { d: 0.3 + h() * 0.2, f: [480 * p, 1250 * p, 1050 * p, 620 * p], v: "yie", wave: [17, 0.05], breath: 0.1, crack: 0.1 }],
  horse: (h, n, p) => [{ d: 0.75 + h() * 0.3, f: [520 * p, 980 * p, 900 * p, 620 * p, 300 * p], v: "iyea", wave: [[8, 13 + h() * 4], [0.03, 0.16]], rasp: [[9, 14], [0.1, 0.6]], breath: [0.08, 0.2] }, lips(0.35 + h() * 0.25)],
  cow: (h, n, p) => [{ d: 0.75 + h() * 0.45, f: [105 * p, 150 * p, 165 * p, 158 * p, (h() < 0.5 ? 250 : 95) * p], v: "muuoom", breath: 0.05, wave: [5, 0.015], crack: h() * 0.22, attack: 0.06, release: 0.12 }],
  sheep: (h, n, p) => [{ d: 0.6 + h() * 0.35, f: [270 * p, 320 * p, 285 * p, 240 * p], v: "myyyy", rasp: [8 + h() * 5, [0.2, 0.85]], wave: [9, 0.05], breath: 0.1 }],
  goat: (h, n, p) => [{ d: 0.16, f: [330 * p, 390 * p], v: "my", rasp: [15, 0.6] }, { d: 0.6 + h() * 0.4, f: [420 * p, 640 * p, 700 * p, 590 * p, 340 * p], v: "yaaay", rasp: [[13, 21], [0.3, 0.8]], wave: [15, 0.05], breath: 0.22, crack: 0.12 }],
  rooster: (h, n, p) => [[0.13, [430, 540], "ou"], [0.11, [620, 600], "o"], [0.13, [560, 720], "ou"], [0.55 + h() * 0.35, [760, 1020, 930, 520], "iouu"]].map(([d, f, v], i) => ({ d, v, f: f.map((x) => x * p), breath: 0.1, rasp: [38, 0.35], crack: i === 3 ? 0.18 : 0, gap: 0.03 })),
  duck: (h, n, p) => times(n + 1, (i, t) => ({ d: 0.13 + h() * 0.05, f: [255 * p * (1 - t * 0.25), 180 * p * (1 - t * 0.25)], v: "eya", rasp: [58, 0.7], breath: 0.12, loud: 1 - t * 0.3, gap: 0.05 + h() * 0.03 })),
  bulldog: (h, n, p) => [...times(n, () => ({ d: 0.14, f: [230 * p, 260 * p, 95 * p], v: "uao", breath: 0.3, rasp: [44, 0.5], attack: 0.004, gap: 0.1 })), { d: 0.3 + h() * 0.25, f: [420 * p, 820 * p, 610 * p], v: "miu", breath: 0.18, loud: 0.55, wave: [7, 0.03] }],
  rabbit: (h, n, p) => [...times(n + 1, (i) => ({ d: 0.07 + h() * 0.05, f: i % 2 ? [1500 * p, 2100 * p] : [1900 * p, 1250 * p], pure: true, loud: 0.75, gap: 0.035 })), ...times(5, () => ({ d: 0.022, f: 900, v: "e", breath: 0.95, attack: 0.001, release: 0.015, loud: 0.6, gap: 0.035 }))],
  moose: (h, n, p) => [{ d: 0.85 + h() * 0.4, f: [95 * p, 140 * p, 250 * p, 330 * p, 120 * p], v: "muuyao", rasp: [27, [0.1, 0.7]], breath: 0.12, crack: 0.14, attack: 0.05 }],
  camel: (h, n, p) => [{ d: 0.75 + h() * 0.45, f: [120 * p, 85 * p, 135 * p, 75 * p], v: "oaouoauo", rasp: [[14, 26], 0.85], breath: 0.2, wave: [5, 0.12] }, { d: 0.2, f: 60 * p, v: "u", breath: 0.6, rasp: [18, 1], loud: 0.7 }],
  croc: (h, n, p) => [{ d: 0.6 + h() * 0.3, f: [62 * p, 85 * p, 55 * p], v: "oau", rasp: [[17, 30], 0.95], breath: [0.15, 0.85] }, ...times(n, () => ({ d: 0.045, f: [320, 90], v: "a", breath: 0.8, attack: 0.001, release: 0.035, gap: 0.075 }))],
  hippo: (h, n, p) => times(n + 2, (i, t) => ({ d: 0.13 + t * 0.09, f: [150 * p * (1 - t * 0.3), 92 * p * (1 - t * 0.3)], v: "uo", breath: 0.22, rasp: [33, 0.4], gap: 0.055, loud: 1 - t * 0.25 })),
  // the heads of the crazy look
  frog: (h, n, p) => times(n, () => [{ d: 0.12, f: [130 * p, 160 * p], v: "ie", rasp: [36, 0.9], gap: 0.02 }, { d: 0.13, f: [190 * p, 260 * p], v: "ei", rasp: [48, 0.8], gap: 0.09 }]).flat(),
  trunk: (h, n, p) => [{ d: 0.7 + h() * 0.35, f: [330 * p, 620 * p, 760 * p, 700 * p, 480 * p], v: "uyiy", rasp: [47, 0.65], wave: [12, 0.05], breath: 0.15, crack: 0.1 }],
  gob: (h, n, p) => [{ d: 0.65 + h() * 0.35, f: [95 * p, 170 * p, 120 * p, 65 * p], v: "uaaao", rasp: [[20, 31], 0.8], breath: 0.25 }],
  balloon: (h, n, p) => [{ d: 0.8 + h() * 0.4, f: [1250 * p, 1500 * p, 900 * p, 1150 * p, 420 * p], v: "iyie", wave: [19, 0.09], rasp: [31, 0.5], breath: 0.2 }],
  // the normal look
  blob: (h, n, p) => times(n + 2, () => { const f = (160 + h() * 520) * p; return { d: 0.07 + h() * 0.14, f: [f, f * (0.5 + h() * 1.6)], v: "muoaiey"[1 + Math.floor(h() * 6)] + "ouai"[Math.floor(h() * 4)], breath: 0.04, gap: 0.025 }; }),
};
CALLS.snout = CALLS.pig;

// Ends the call. The last syllable picks one.
const ENDINGS = {
  burp: (t) => [{ d: 0.28 + t() * 0.25, f: [70, 115, 88, 60], v: "uoao", rasp: [[23, 34], 0.85], breath: 0.12, crack: 0.1 }],
  toot: (t) => [{ d: 0.22 + t() * 0.4, f: t() < 0.5 ? [190, 150, 240, 330] : [150, 120, 85], v: "u", rasp: [[52, 30], 0.95], breath: 0.25, wave: [11, 0.1] }],
  hiccup: () => [{ d: 0.075, f: [420, 1150], v: "ui", breath: 0.1, attack: 0.003, release: 0.01, gap: 0.03 }],
  sneeze: (t) => [{ d: 0.2, f: [300, 520], v: "ay", breath: [0.7, 0.4], loud: [0.2, 0.7], gap: 0.05 }, { d: 0.2, f: [720 + t() * 300, 280], v: "iu", breath: [0.95, 0.55], attack: 0.003 }],
  boing: (t) => [{ d: 0.42, f: [170 + t() * 80, 380 + t() * 160], pure: true, wave: [[22, 9], [0.4, 0.05]], loud: [0.9, 0.1], attack: 0.003 }],
  slide: (t) => [{ d: 0.38, f: t() < 0.5 ? [500, 1700] : [1600, 380], pure: true, wave: [7, 0.02], loud: 0.65 }],
  raspberry: (t) => [lips(0.32 + t() * 0.25, 105, 34)],
  honk: (t) => times(2, () => ({ d: 0.1, f: [300 + t() * 60, 270], v: "ya", rasp: [70, 0.4], attack: 0.004, gap: 0.05 })),
  gulp: () => [{ d: 0.1, f: [520, 130], pure: true, gap: 0.03 }, { d: 0.08, f: [160, 620], pure: true, release: 0.01 }],
  giggle: (t) => { const f = 420 + t() * 380; return times(4, (i) => ({ d: 0.065, f: [f * (1 - i * 0.08), f * (0.8 - i * 0.08)], v: "ie", breath: 0.3, gap: 0.045 })); },
};

const REST = (d) => ({ d, loud: 0, gap: 0 });
const higher = (notes, k, d = 1, loud = 1) => notes.map((s) => ({ ...s, f: [s.f ?? DEFAULTS.f].flat().map((f) => f * k), d: (s.d ?? DEFAULTS.d) * d, gap: (s.gap ?? DEFAULTS.gap) * d, loud: [s.loud ?? 1].flat().map((v) => v * loud) }));

// Jokes. SHA-256 of the word picks one. Most of them are about timing: a pause, and then something small and stupid.
const JOKES = {
  none: (call, end) => [...call, REST(0.03), ...end],
  // A long proud call, silence, and one tiny squeak that nobody was meant to hear.
  leak: (call, end, luck) => [...call, REST(0.5 + luck() * 0.25), { d: 0.13 + luck() * 0.14, f: [700 + luck() * 300, 1050, 820], v: "u", rasp: [55, 0.9], breath: 0.15, loud: 0.38 }],
  // Cannot get started.
  stutter: (call, end) => { const bit = { ...call[0], d: 0.085, gap: 0.09 }; return [bit, bit, { ...bit, gap: 0.3 }, ...call, REST(0.03), ...end]; },
  // Breathes in like an opera singer. What comes out is very small.
  windup: (call, end, luck) => [{ d: 0.65, f: 300, v: "ue", breath: 0.98, loud: [0.05, 0.75], attack: 0.2, release: 0.02, gap: 0.26 }, ...higher(call.slice(0, 1), 1.9 + luck() * 0.5, 0.4, 0.42), REST(0.15), ...end],
  // The batteries die.
  battery: (call, end) => [...call, ...higher(call.slice(-1), 1, 1.35).map((s) => ({ ...s, f: s.f.map((f, i, all) => f * (1 - 0.75 * i / Math.max(1, all.length - 1))), pure: false, v: (s.v ?? "a") + "ou", loud: [0.9, 0.35] })), REST(0.05), ...end],
  // Is not sure which animal it is.
  mixup: (call, end, luck, p) => { const kinds = Object.keys(CALLS).filter((k) => k !== "blob"), other = CALLS[kinds[Math.floor(luck() * kinds.length)]](luck, 1, p); return [...call, REST(0.38), ...higher(other.slice(0, 2), 1.15, 0.7, 0.85), REST(0.2), { d: 0.13, f: [260, 330], v: "mm", loud: 0.45 }]; },
  // Answers itself in helium.
  mock: (call, end) => [...call, REST(0.22), ...higher(call, 2.3, 0.42, 0.55)],
  // Finds itself very funny.
  laugh: (call, end, luck) => { const f = 240 + luck() * 420; return [...call, REST(0.03), ...end, REST(0.18), ...times(5, (i) => ({ d: 0.075, f: [f * (1.1 - i * 0.06), f * (0.85 - i * 0.06)], v: "ya", breath: 0.35, gap: 0.05, loud: 0.8 - i * 0.08 })), { d: 0.2, f: [70, 110, 80], v: "oy", breath: 0.7, rasp: [32, 0.95] }]; },
  // Will not let go of the last note.
  opera: (call, end) => [...call.slice(0, -1), { ...call.at(-1), d: (call.at(-1).d ?? 0.3) + 0.7, wave: [6.5, [0.02, 0.13]] }, REST(0.12), ...end],
};
// Things that make a noise of their own.
const PROP_SOUNDS = {
  bell: () => times(2, (i) => ({ d: 0.24, f: 590 + i * 45, pure: true, rasp: [118, 0.75], attack: 0.002, release: 0.05, loud: [0.7, 0.04] })),
  hen: () => [...times(3, () => ({ d: 0.06, f: [420, 560, 380], v: "oe", rasp: [45, 0.4], loud: 0.5, gap: 0.07 })), { d: 0.2, f: [520, 900, 640], v: "eay", rasp: [40, 0.4], loud: 0.6 }],
  plunger: () => [{ d: 0.16, f: [90, 140], v: "uo", breath: 0.55, rasp: [26, 1], loud: 0.7, gap: 0 }, { d: 0.07, f: [180, 900], pure: true, attack: 0.002, release: 0.01 }],
  ring: () => times(2, (i) => ({ d: 0.13, f: i ? [1150, 780] : [820, 1250], v: "ie", rasp: [62, 0.35], loud: 0.65 })),
  flies: () => [{ d: 0.55, f: [215, 250, 190, 265, 220], v: "y", rasp: [96, 0.6], breath: 0.05, loud: [0.05, 0.5, 0.12, 0.5, 0.04] }],
  snot: () => [{ d: 0.2, f: [85, 150], v: "ui", breath: 0.8, rasp: [30, 0.9], loud: 0.7, gap: 0.02 }, { d: 0.05, f: [320, 760], pure: true, release: 0.01, loud: 0.7 }],
  balloon: () => [{ d: 0.3, f: [900, 1400, 1100, 1650], v: "ie", rasp: [28, 0.6], breath: 0.1, loud: 0.45 }],
  stink: () => [{ d: 0.38, f: [105, 82, 120, 74], v: "u", rasp: [[38, 22], 1], breath: 0.3, loud: 0.75 }],
};

/** What the creature sings, as a list of notes. */
export function score(c) {
  const parts = genes(c.word), head = parts[0], tail = parts.at(-1);
  const kind = c.animal?.face.animal ?? c.head?.kind ?? "blob";
  const h = rng(hash(head) + 9091), t = rng(hash(tail) + 9203), names = Object.keys(ENDINGS);
  // Small ones squeak and big ones rumble.
  // Legends hung before SHA-256 keep their old noise, as they keep their old face.
  const worn = c.animal?.worn, luck = worn && fate(`${c.word}:noise`), things = Object.values(worn ?? {}), own = luck ? 0.86 + luck() * 0.3 : 1;
  const isPinched = things.includes("peg");
  const pitch = (0.72 + h() * 0.75) / c.size ** 1.5 * own * (isPinched ? 1.2 : 1), throat = (0.82 + h() * 0.45) / c.size ** 0.6 * (isPinched ? 1.45 : 1);
  const calls = Math.min(4, Math.max(1, parts.length - 1));
  const notes = CALLS[kind](h, calls, pitch).map((note, i) => {
    // The tune: each middle syllable bends one note up or down.
    const m = rng(hash(parts[1 + i % Math.max(1, parts.length - 2)] ?? head) + 9311), bend = 0.84 + m() * 0.36, lean = 0.86 + m() * 0.3;
    return { ...note, d: note.d * (0.85 + m() * 0.35), f: [note.f].flat().map((f, k, all) => f * bend * (all.length > 1 ? 1 + (lean - 1) * k / (all.length - 1) : 1)) };
  });
  const ending = names[Math.floor(t() * names.length)];
  const end = ENDINGS[ending](t);
  if (!luck) return { kind, ending, throat, notes: [...notes, { d: 0.02, loud: 0 }, ...end] };
  const jokes = Object.keys(JOKES), joke = jokes[Math.floor(luck() * jokes.length)], noisy = things.filter((name) => PROP_SOUNDS[name]);
  const thing = noisy[Math.floor(luck() * noisy.length)];
  return {
    kind, ending, joke, thing, throat,
    // Metal on the head means that everything echoes in it.
    echo: things.includes("pot") ? 0.62 : things.includes("colander") ? 0.45 : 0,
    notes: [...JOKES[joke](notes, end, luck, pitch), ...(thing ? [REST(0.14), ...PROP_SOUNDS[thing]()] : [])],
  };
}

/** The finished sound, and how loud it is 60 times a second, which moves the mouth. */
export function compose(c) {
  const { notes, throat, echo = 0 } = score(c), r = rng(hash(c.word) + 77);
  const length = (echo ? 0.3 : 0) + notes.reduce((sum, s) => sum + (s.d ?? DEFAULTS.d) + (s.gap ?? DEFAULTS.gap), 0);
  const wave = new Float32Array(Math.ceil((length + 0.05) * RATE));
  let at = 0;
  for (const note of notes) { if (note.loud !== 0) sing(wave, at, note, throat, r); at += (note.d ?? DEFAULTS.d) + (note.gap ?? DEFAULTS.gap); }
  if (echo) { const far = Math.floor(RATE * 0.031), near = Math.floor(RATE * 0.0047); for (let i = far; i < wave.length; i++) wave[i] += wave[i - far] * echo + (wave[i - near] - wave[i - near - 1]) * echo * 0.5; }
  const step = Math.floor(RATE / 60), mouth = [];
  for (let i = 0; i < wave.length; i += step) { let sum = 0; for (let k = i; k < Math.min(i + step, wave.length); k++) sum += wave[k] ** 2; mouth.push(Math.sqrt(sum / step)); }
  // Equal loudness to the ear, so a rumble is not lost next to a squeak. tanh rounds off the peaks.
  const heard = mouth.filter((m) => m > 0.02), level = 0.24 / Math.sqrt(heard.reduce((sum, m) => sum + m * m, 0) / Math.max(1, heard.length));
  for (let i = 0; i < wave.length; i++) wave[i] = Math.tanh(wave[i] * level) * 0.85;
  const top = Math.max(...mouth, 0.001);
  return { wave, length, mouth: mouth.map((m) => Math.min(1, m / top * 1.25)) };
}

// --- playing ---
let audio, playing;
/** The page may only make sound after a click, so this is first called from one. */
// A clock that stands still during a pause, so that mouths and voices stay together.
let lost = 0, heldAt;
const clock = () => (heldAt ?? performance.now()) - lost;
/** Stops every sound in the middle, or lets it go on. */
export function hold(on) {
  if (on) { heldAt ??= performance.now(); audio?.suspend(); } else if (heldAt !== undefined) { lost += performance.now() - heldAt; heldAt = undefined; audio?.resume(); }
}
export function speakers() {
  try { audio ??= new AudioContext(); if (audio.state === "suspended") audio.resume(); } catch {}
  return audio;
}
function hush() {
  if (!playing) return;
  const { source, volume } = playing, t = audio.currentTime;
  volume.gain.setValueAtTime(volume.gain.value, t); volume.gain.linearRampToValueAtTime(0, t + 0.03); source.stop(t + 0.04);
  playing = undefined;
}

let isLoud = false;
/** Turns the animals on or off. The splats and footsteps are not theirs, so they stay. */
export function letThemSpeak(on) {
  isLoud = on; if (!on) hush();
  // On an iPhone this makes the animals heard even when the ringer is off.
  try { if (navigator.audioSession) navigator.audioSession.type = on ? "playback" : "auto"; } catch {}
}

/** A wolf far away, for the first moment of the night. */
export function howl() {
  if (!isLoud || !speakers()) return;
  const t = audio.currentTime, o = audio.createOscillator(), v = audio.createGain(), wave = audio.createOscillator(), deep = audio.createGain();
  o.type = "triangle"; o.frequency.setValueAtTime(260, t); o.frequency.exponentialRampToValueAtTime(610, t + 0.5); o.frequency.setValueAtTime(610, t + 1.1); o.frequency.exponentialRampToValueAtTime(230, t + 2);
  wave.frequency.value = 5.5; deep.gain.value = 9; wave.connect(deep).connect(o.frequency);
  v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(0.09, t + 0.35); v.gain.setValueAtTime(0.09, t + 1.2); v.gain.exponentialRampToValueAtTime(0.0005, t + 2);
  o.connect(v).connect(audio.destination); for (const one of [o, wave]) { one.start(t); one.stop(t + 2.05); }
}

/** Plays the creature's own noise. `isDone()` tells when it is over, `loud()` how far the mouth is open. When muted, only the mouth moves. */
/** At night everyone is slower and deeper. */
export function call(c, isNight = false) {
  const { wave, length, mouth } = c.noise ??= compose(c), rate = isNight ? 0.68 : 1, began = clock(), gone = () => (clock() - began) / 1000 * rate;
  if (isLoud && speakers()) {
    hush();
    const buffer = audio.createBuffer(1, wave.length, RATE), source = audio.createBufferSource(), volume = audio.createGain();
    buffer.copyToChannel(wave, 0); source.buffer = buffer; source.playbackRate.value = rate; volume.gain.value = 0.5;
    source.connect(volume).connect(audio.destination); source.start();
    playing = { source, volume };
  }
  return { isDone: () => gone() > length, loud: () => mouth[Math.floor(gone() * 60)] ?? 0 };
}
