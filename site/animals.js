// The animal look: farm and zoo caricatures with ink bodies.
// First syllable: the head. Second: the body, arms and pattern. Last: legs, feet and tail.
// So a child can have a horse's face on somebody else's chicken legs.
import { hash, rng, noise } from "./creature.js";
import { dribble } from "./weird.js";
import { nightEye } from "./night.js";
import { fate } from "./sha256.js";
import { dress, wear, blemishes, sparkle } from "./props.js";

const DARK = "#14141c", PAPER = "#fbfcf8", THROAT = "#4a0a18", TONGUE = "#ec6f8b", GUM = "#d9667c", PINK = "#f0a9a4", HORN = "#e9dcb4", BEAK = "#f0a51e", WET = [70, 150, 190];
const mix = (ink, to, k) => ink.map((v, i) => Math.round(v + (to[i] - v) * k));
const css = (c) => `rgb(${c.join(" ")})`;
const pickBy = (r, list) => list[Math.floor(r() * list.length)];

const DYES = [[250, 90, 60], [150, 200, 30], [255, 170, 190], [120, 75, 40], [240, 200, 40], [60, 200, 190], [170, 110, 230], [240, 240, 235]];
const BROWS = ["mono", "angry", "worried", "sceptic", "none", "none"];
const STANCES = ["biped", "quad", "headfoot", "longneck", "biped", "quad"];
const FEET = ["trotter", "hoof", "cloven", "chicken", "duck", "paw", "boot", "heels", "slippers", "sandals"];
const TAILS = ["pig", "horse", "cow", "feathers", "puff", "none"];
const PATTERNS = ["spots", "navel", "udder", "hairy", "stripes", "vest", "tie"];
const ARMS = ["foot", "wing", "hand", "tiny", "none", "hand"];

export function makeAnimal(c, parts) {
  const h = rng(hash(parts[0]) + 7001), b = rng(hash(parts[Math.min(1, parts.length - 1)]) + 7103), t = rng(hash(parts.at(-1)) + 7207);
  const animal = pickBy(h, Object.keys(HEADS)), stance = pickBy(b, STANCES), fat = 0.8 + b() * 0.5, tall = 0.75 + t() * 0.5;
  // Drawing 1 is how the first legends of the hall look, so it must never change.
  const luck = c.drawing > 1 && fate(c.word), isGold = luck && luck() < 1 / 256;
  if (luck) c.inks = isGold ? [[226, 168, 20], [196, 132, 8]] : c.inks.map((ink) => mix(ink, pickBy(luck, DYES), luck() * 0.5));
  const [ink, ink2] = c.inks;
  const head = {
    animal, fur: mix(ink, [255, 255, 255], 0.22), dark: mix(ink, [10, 10, 20], 0.4), light: mix(ink, [255, 250, 240], 0.62),
    r: Array.from({ length: 16 }, h), eyes: [0.75 + h() * 0.6, 0.75 + h() * 0.6], drift: [h() - 0.5, h() - 0.5], lid: pickBy(h, [0, 0, 0.3, 0.5]), side: h() < 0.5 ? -1 : 1,
    teeth: Array.from({ length: 12 }, () => [0.7 + h() * 0.6, (h() - 0.5) * 0.3, h()]),
    drops: Array.from({ length: 9 }, () => [h() * 2 - 1, h(), 0.6 + h() * 0.8, 0.013 + h() * 0.02]),
  };
  const body = {
    biped: { blobs: [[0, -0.1, 0.15], [0, 0.2, 0.26 * fat], [0, 0.46, 0.32 * fat]], head: [0, -0.4, 1.2], hips: [[-0.16, 0.64], [0.16, 0.64]], legs: 0.4 * tall, arms: [0.27 * fat, 0.12, 0.46], tail: [0.25 * fat, 0.55], belly: [0, 0.4, 0.3 * fat] },
    quad: { blobs: [[-0.55, 0.22, 0.3 * fat], [-0.1, 0.25, 0.28 * fat], [0.3, 0.2, 0.27 * fat], [0.5, -0.05, 0.17]], head: [0.55, -0.42, 1.05], hips: [[-0.68, 0.42], [-0.42, 0.46], [0.18, 0.44], [0.42, 0.4]], legs: 0.44 * tall, tail: [-0.8, 0.12], belly: [-0.15, 0.28, 0.27 * fat] },
    headfoot: { blobs: [[0, 0.12, 0.34], [0, 0.32, 0.2]], head: [0, -0.2, 1.4], hips: [[-0.17, 0.46], [0.17, 0.46]], legs: 0.34 * tall, arms: [0.3, 0.3, 0.26], tail: [0.24, 0.42] },
    longneck: { blobs: [[0, 0.5, 0.33 * fat], [0, 0.2, 0.15], [0.02, 0, 0.12], [0.03, -0.2, 0.115], [0.01, -0.4, 0.12]], head: [0, -0.62, 0.92], hips: [[-0.15, 0.72], [0.15, 0.72]], legs: 0.4 * tall, arms: [0.26 * fat, 0.42, 0.4], tail: [0.26 * fat, 0.55], belly: [0, 0.52, 0.28 * fat] },
  }[stance];
  const feet = pickBy(t, FEET);
  Object.assign(c, {
    animal: { ...body, stance, face: head, feet, oddFoot: t() < 0.2 ? pickBy(t, FEET) : feet, tailKind: pickBy(t, TAILS), hipWidth: 0.045 + t() * 0.035, boots: pickBy(t, ["#d3203f", "#1d31a8", "#e0b000", "#0b7a55", "#c2378f"]), pattern: pickBy(b, PATTERNS), armKind: stance === "quad" ? "none" : pickBy(b, ARMS), bag: b() < 0.22, cloth: pickBy(b, ["#d3203f", "#1d31a8", "#e0b000", "#0b7a55"]), spots: Array.from({ length: 6 }, () => [b() * 2 - 1, b() * 2 - 1, 0.07 + b() * 0.1, b() * 3]), leg: mix(ink2, [255, 255, 255], 0.18) },
    size: Math.min(c.size, 1.12), // a tall horse has to fit under the tape
    extent: 1.45, eyes: [], drools: ["horse", "camel", "bulldog", "cow", "croc"].includes(animal), gait: "gallop",
  });
  c.mouthAt = [body.head[0] / 2.6, (body.head[1] + 0.3 * body.head[2]) / 2.6]; // as a part of its size on the page
  c.segments = [];
  if (luck) {
    // What is only this word's own. The syllables above give what runs in the family.
    c.extent = 1.66; // room for tall hats
    const a = c.animal, big = luck() < 0.5 ? 0 : 1;
    Object.assign(a, { isGold, worn: dress(parts, luck), brows: pickBy(luck, BROWS), tilt: (luck() - 0.5) * 0.5, lean: (luck() - 0.5) * 0.3, legs: a.legs * (0.8 + luck() * 0.4) });
    head.eyes[big] *= 1.05 + luck() * 0.4; head.eyes[1 - big] *= 0.7 + luck() * 0.3;
    head.drift = [luck() - 0.5, luck() - 0.5].map((v) => v * 1.5);
    head.teeth = head.teeth.map(() => [0.6 + luck() * 0.8, (luck() - 0.5) * 0.6, luck()]);
    a.marks = Array.from({ length: Math.floor(luck() * 4) }, () => [(luck() - 0.5) * 0.42, -0.02 + luck() * 0.3, 0.018 + luck() * 0.018, luck()]);
  }
  return c;
}

/** The ink part: only the torso. */
export function inkBody(c, { phase, stride }, add) {
  const { blobs } = c.animal, bob = Math.sin(phase * 2) * 0.02 * stride;
  blobs.forEach(([x, y, r], i) => {
    const tail = blobs.length > 1 ? (c.animal.stance === "quad" ? 1 - i / (blobs.length - 1) : (y - blobs[0][1]) / ((blobs.at(-1)[1] - blobs[0][1]) || 1)) : 0;
    add(x, y + bob + Math.sin(phase * 0.5 + i) * 0.008, r, 1, c.animal.stance === "longneck" ? (i ? 0 : 1) : tail);
    if (i) { const [px, py, pr] = blobs[i - 1]; add((x + px) / 2, (y + py) / 2 + bob, Math.min(r, pr) * 0.9, 0.5, tail); }
  });
  for (const [x, y, s] of c.animal.spots) { const [bx, by, br] = blobs[0]; add(bx + Math.sign(x) * (br + 0.12 + Math.abs(x) * 0.25), by + y * 0.35, 0.006 + s * 0.11, 1.1, 0.5); }
}

// --- small drawing helpers ---
export const shape = (g, d, fill, line = 0.017, color = DARK) => { const p = new Path2D(d); if (fill) { g.fillStyle = fill; g.fill(p); } if (line) { g.lineWidth = line; g.strokeStyle = color; g.stroke(p); } return p; };
export const oval = (g, x, y, rx, ry, fill, turn = 0, line = 0.017, color = DARK) => { g.beginPath(); g.ellipse(x, y, Math.max(0.001, rx), Math.max(0.001, ry), turn, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.lineWidth = line; g.strokeStyle = color; g.stroke(); } };
export const at = (g, x, y, turn, draw) => { g.save(); g.translate(x, y); g.rotate(turn); draw(); g.restore(); };
/** Draws the right half, then its mirror image. */
export const both = (g, draw) => { for (const s of [1, -1]) { g.save(); g.scale(s, 1); draw(s); g.restore(); } };

function eyeball(g, h, i, x, y, r, p, { lashes, goat, tint = PAPER, lid = h.lid } = {}) {
  r *= h.eyes[i] * (1 + (p.pop ?? 0) * 0.25);
  if (p.burn && p.blink <= 0.5) return nightEye(g, x, y, r, x + (p.look[0] * 0.5 + h.drift[i]) * r * 0.5, y + p.look[1] * 0.5 * r, p.burn);
  if (p.blink > 0.5) lid = 1;
  oval(g, x, y, r, r, tint);
  const k = r * 0.4 * (1 - (p.pop ?? 0) * 0.3), dx = p.look[0] * 0.5 + h.drift[i], dy = p.look[1] * 0.5 + (i ? 0.2 : -0.1), far = Math.max(1, Math.hypot(dx, dy)), px = x + dx / far * (r - k) * 0.85, py = y + dy / far * (r - k) * 0.85;
  if (goat) { g.fillStyle = DARK; g.beginPath(); g.roundRect(px - k * 1.3, py - k * 0.5, k * 2.6, k, k * 0.3); g.fill(); } else { oval(g, px, py, k, k, DARK, 0, 0); oval(g, px - k * 0.35, py - k * 0.4, k * 0.28, k * 0.28, PAPER, 0, 0); }
  const shut = lid * (1 - (p.pop ?? 0) * 0.7);
  if (shut > 0.03) { const a = Math.asin(Math.max(-1, Math.min(1, 1 - 2 * shut))); g.beginPath(); g.arc(x, y, r, Math.PI + a, -a); g.closePath(); g.fillStyle = css(h.fur); g.fill(); g.lineWidth = 0.017; g.strokeStyle = DARK; g.stroke(); }
  if (lashes) { g.lineWidth = 0.014; g.strokeStyle = DARK; for (const a of [-2.4, -2, -1.57, -1.14, -0.74]) { g.beginPath(); g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(a) * r * 1.5, y + Math.sin(a) * r * 1.5); g.stroke(); } }
}

function tooth(g, h, i, x, y, w, long) {
  const [k, tilt, luck] = h.teeth[i % 12];
  if (luck < 0.1) return;
  at(g, x, y, tilt * 0.6, () => { g.fillStyle = luck > 0.93 ? "#e8b422" : luck > 0.6 ? "#f1dc93" : "#fff8e2"; g.beginPath(); g.roundRect(-w / 2, long > 0 ? 0 : long * k, w, Math.abs(long) * k, w * 0.25); g.fill(); g.lineWidth = 0.011; g.strokeStyle = DARK; g.stroke(); });
}

/** An open mouth with gums, crooked teeth and a tongue. `y` is the upper lip. */
function maw(g, h, x, y, w, tall, { top = 5, bottom = 4, long = 0.08, gums = true, tongue = true } = {}) {
  const d = `M${x - w} ${y}Q${x} ${y - tall * 0.3} ${x + w} ${y}C${x + w * 1.05} ${y + tall * 1.25} ${x - w * 1.05} ${y + tall * 1.25} ${x - w} ${y}Z`;
  const p = shape(g, d, THROAT, 0);
  g.save(); g.clip(p);
  if (tongue) oval(g, x + w * 0.1 * h.side, y + tall * 0.95, w * 0.55, tall * 0.45, TONGUE, 0, 0.012);
  if (gums) { g.fillStyle = GUM; g.fillRect(x - w, y - tall * 0.3, w * 2, tall * 0.3 + 0.025); }
  for (let i = 0; i < top; i++) tooth(g, h, i, x + (i + 0.5 - top / 2) * (w * 1.85 / top), y - 0.005, w * 1.6 / top, long);
  for (let i = 0; i < bottom; i++) tooth(g, h, i + 6, x + (i + 0.5 - bottom / 2) * (w * 1.35 / bottom), y + tall * 0.93, w * 1.15 / bottom, -long * 0.8);
  g.restore();
  shape(g, d, null, 0.022);
}

function tongueOut(g, x, y, long, wide, lean = 0) {
  shape(g, `M${x - wide} ${y}C${x - wide * 1.2} ${y + long * 0.7} ${x + lean - wide * 1.1} ${y + long} ${x + lean} ${y + long}C${x + lean + wide * 1.2} ${y + long} ${x + wide * 1.1} ${y + long * 0.6} ${x + wide} ${y}`, TONGUE, 0.014);
  shape(g, `M${x} ${y + 0.02}Q${x} ${y + long * 0.5} ${x + lean * 0.7} ${y + long * 0.75}`, null, 0.009);
}

function tuft(g, x, y, count, long, spread, phase, color = DARK, line = 0.02) {
  g.strokeStyle = color; g.lineWidth = line;
  for (let i = 0; i < count; i++) { const k = count > 1 ? i / (count - 1) - 0.5 : 0; g.beginPath(); g.moveTo(x + k * spread * 0.4, y); g.quadraticCurveTo(x + k * spread * 0.5, y - long * 0.7, x + k * spread + Math.sin(phase * 0.6 + i) * 0.02, y - long * (1 - Math.abs(k) * 0.5)); g.stroke(); }
}

// --- heads. Each fits in about 1 x 1 around (0, 0). `base` gets ink texture, `face` is drawn on top. ---
const HEADS = {
  horse: {
    base(g, h) {
      const ear = 0.2 + h.r[0] * 0.32; // The long ones are donkeys.
      both(g, (s) => at(g, 0.14, -0.4, 0.15 + h.r[1] * 0.3 * (s > 0 ? 1 : 0.3), () => { shape(g, `M-.07 .04C-.1 ${-ear * 0.6} -.02 ${-ear} .02 ${-ear}C.08 ${-ear * 0.8} .1 ${-ear * 0.3} .07 .05Z`, css(h.fur)); shape(g, `M-.025 0C-.04 ${-ear * 0.5} 0 ${-ear * 0.75} .015 ${-ear * 0.75}C.045 ${-ear * 0.5} .05 ${-ear * 0.2} .03 .02Z`, PINK, 0); }));
      shape(g, "M-.2 -.4C-.29 -.2 -.18 .02 -.2 .16C-.36 .28 -.34 .5 -.2 .54L.2 .54C.34 .5 .36 .28 .2 .16C.18 .02 .29 -.2 .2 -.4C.1 -.48 -.1 -.48 -.2 -.4Z", css(h.fur));
    },
    face(g, h, p) {
      if (h.r[2] > 0.4) shape(g, "M-.05 -.3C-.09 -.1 -.05 .1 0 .16C.05 .1 .09 -.1 .05 -.3Z", PAPER, 0);
      eyeball(g, h, 0, -0.17, -0.2, 0.105, p, { lashes: h.r[3] > 0.5 }); eyeball(g, h, 1, 0.17, -0.2, 0.105, p, { lashes: h.r[3] > 0.5 });
      oval(g, 0, 0.27, 0.27, 0.15, css(h.light));
      both(g, () => oval(g, 0.12, 0.24, 0.045 + p.open * 0.02, 0.065, DARK, 0.5, 0));
      maw(g, h, 0, 0.36, 0.25, 0.17 + p.open * 0.2, { top: 5, bottom: 5, long: 0.1 });
      if (h.r[4] > 0.35) tongueOut(g, h.side * 0.13, 0.48 + p.open * 0.12, 0.2 + p.open * 0.1, 0.055, h.side * 0.07 + Math.sin(p.phase * 0.7) * 0.03);
      tuft(g, 0, -0.38, 7, -0.24, 0.3, p.phase, css(h.dark), 0.045); tuft(g, 0, -0.42, 5, 0.15, 0.24, p.phase, css(h.dark), 0.035);
      dribble(g, h, 0, 0.55 + p.open * 0.12, 0.18, p.phase, 0.7, WET);
    },
  },
  pig: {
    base(g, h) {
      both(g, (s) => at(g, 0.25, -0.28, h.r[0] * 0.4 * s, () => shape(g, "M-.1 .02C-.06 -.18 .1 -.25 .2 -.2C.22 -.08 .17 .1 .08 .16C.06 .06 0 0 -.1 .02Z", css(h.fur))));
      shape(g, "M0 -.38C.26 -.38 .4 -.18 .41 .06C.44 .32 .24 .42 0 .42C-.24 .42 -.44 .32 -.41 .06C-.4 -.18 -.26 -.38 0 -.38Z", css(h.fur));
    },
    face(g, h, p) {
      both(g, () => oval(g, 0.29, 0.16, 0.075, 0.055, "rgb(240 110 120 / .45)", 0, 0));
      eyeball(g, h, 0, -0.14, -0.15, 0.075, p); eyeball(g, h, 1, 0.14, -0.15, 0.075, p);
      maw(g, h, 0.02, 0.24, 0.17, 0.05 + p.open * 0.2, { top: 3, bottom: 2, long: 0.05 });
      if (h.r[1] > 0.45) both(g, () => shape(g, "M.13 .3C.2 .28 .22 .2 .19 .13C.16 .17 .12 .2 .1 .28Z", HORN, 0.013));
      const sniff = Math.sin(p.phase * 0.9) * 0.012;
      oval(g, sniff, 0.08, 0.2 + h.r[2] * 0.05, 0.145, PINK, sniff * 3, 0.022); oval(g, sniff, 0.065, 0.16, 0.1, "#f7c4bd", 0, 0);
      both(g, () => oval(g, 0.07 + sniff, 0.08, 0.033 + p.open * 0.015, 0.06, DARK, 0.12, 0));
      shape(g, "M-.1 -.02Q0 -.05 .1 -.02M-.07 -.06Q0 -.09 .07 -.06", null, 0.01);
      tuft(g, 0.02, -0.36, 3 + Math.floor(h.r[3] * 3), 0.16, 0.18, p.phase);
    },
  },
  cow: {
    base(g, h) {
      both(g, (s) => { const broken = s < 0 && h.r[0] > 0.65; shape(g, broken ? "M.17 -.36C.26 -.4 .31 -.44 .32 -.5L.27 -.53L.25 -.5L.2 -.52C.18 -.48 .14 -.46 .1 -.44Z" : "M.17 -.35C.32 -.38 .42 -.52 .36 -.7C.33 -.58 .24 -.5 .1 -.45Z", HORN); at(g, 0.27, -0.26, 0.25 + h.r[1] * 0.5, () => { shape(g, "M-.02 -.06C.12 -.14 .28 -.08 .32 .02C.2 .1 .06 .09 -.02 .05Z", css(h.fur)); shape(g, "M.04 -.02C.13 -.06 .22 -.03 .26 .02C.18 .05 .1 .05 .04 .03Z", PINK, 0); }); });
      shape(g, "M-.26 -.36C-.1 -.46 .1 -.46 .26 -.36C.33 -.2 .24 0 .24 .1L.3 .34C.2 .46 -.2 .46 -.3 .34L-.24 .1C-.24 0 -.33 -.2 -.26 -.36Z", css(h.fur));
    },
    face(g, h, p) {
      shape(g, h.side > 0 ? "M.02 -.38C.16 -.44 .28 -.34 .27 -.2C.25 -.04 .1 -.02 .04 -.12C0 -.2 -.03 -.3 .02 -.38Z" : "M-.02 -.38C-.16 -.44 -.28 -.34 -.27 -.2C-.25 -.04 -.1 -.02 -.04 -.12C0 -.2 .03 -.3 -.02 -.38Z", h.r[2] > 0.5 ? PAPER : css(h.dark), 0);
      eyeball(g, h, 0, -0.15, -0.17, 0.09, p, { lashes: true }); eyeball(g, h, 1, 0.15, -0.17, 0.09, p, { lashes: true });
      const chew = Math.sin(p.phase * 0.8) * 0.045 * (1 - p.open);
      maw(g, h, chew, 0.3, 0.2, 0.09 + p.open * 0.22, { top: 0, bottom: 5, long: 0.06 });
      oval(g, 0, 0.18, 0.31, 0.16, PINK, 0, 0.02);
      both(g, () => oval(g, 0.15, 0.15, 0.05, 0.038, DARK, -0.4, 0));
      // The tongue goes where a cow's tongue always goes.
      if (h.r[3] > 0.3) { const s = h.side, up = p.open < 0.1; if (up) { g.lineCap = "round"; for (const [w, color] of [[0.095, DARK], [0.068, TONGUE]]) shape(g, `M${s * 0.08} .34C${s * 0.26} .4 ${s * 0.36} .28 ${s * (0.18 + Math.sin(p.phase * 0.5) * 0.015)} .165`, null, w, color); } else tongueOut(g, s * 0.08, 0.38, 0.24, 0.05, s * 0.05); }
      at(g, h.side * -0.52, -0.16, 0.3 * -h.side, () => { g.fillStyle = "#f4c91c"; g.beginPath(); g.roundRect(-0.055, 0, 0.11, 0.12, 0.015); g.fill(); g.lineWidth = 0.013; g.strokeStyle = DARK; g.stroke(); shape(g, "M-.025 .04H.025M-.025 .075H.025", null, 0.012); });
      tuft(g, 0, -0.4, 5, 0.13, 0.22, p.phase, css(h.dark), 0.035);
      dribble(g, h, 0, 0.4 + p.open * 0.15, 0.2, p.phase, 0.7, WET);
    },
  },
  sheep: {
    base(g, h) {
      const wool = css(h.light);
      for (const line of [0.036, 0]) for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283, k = 0.13 + h.r[i % 16] * 0.05; oval(g, Math.cos(a) * 0.31, -0.13 + Math.sin(a) * 0.26, k, k, wool, 0, line); }
      oval(g, 0, -0.13, 0.33, 0.28, wool, 0, 0);
      both(g, () => at(g, 0.2, -0.06, 0.35 + h.r[0] * 0.5, () => shape(g, "M0 -.05C.12 -.1 .26 -.04 .28 .03C.18 .09 .06 .07 0 .05Z", css(h.dark))));
      shape(g, "M-.19 -.2C-.1 -.27 .1 -.27 .19 -.2C.24 0 .17 .3 .1 .37C.04 .41 -.04 .41 -.1 .37C-.17 .3 -.24 0 -.19 -.2Z", css(h.dark));
    },
    face(g, h, p) {
      eyeball(g, h, 0, -0.12, -0.08, 0.09, p, { goat: true }); eyeball(g, h, 1, 0.12, -0.08, 0.09, p, { goat: true });
      shape(g, "M-.05 .17Q0 .21 .05 .17M0 .19V.24", null, 0.022, css(h.light));
      maw(g, h, Math.sin(p.phase * 0.8) * 0.02, 0.26, 0.11, 0.05 + p.open * 0.2, { top: 2, bottom: 3, long: 0.065 });
      if (h.r[1] > 0.5) tongueOut(g, 0.03 * h.side, 0.3 + p.open * 0.1, 0.13, 0.035, 0.03 * h.side);
      const wool = css(h.light); for (const x of [-0.09, 0.02, 0.12]) oval(g, x, -0.27 - (x === 0.02 ? 0.05 : 0), 0.085, 0.08, wool);
    },
  },
  goat: {
    base(g, h) {
      const bend = 0.12 + h.r[0] * 0.2;
      both(g, () => { shape(g, `M.05 -.36C.1 -.6 ${0.2 + bend} -.72 ${0.32 + bend} -.6C${0.2 + bend} -.6 .2 -.5 .18 -.33Z`, HORN); shape(g, `M.09 -.46L.17 -.42M.14 -.55L.2 -.49M.2 -.61L.25 -.55`, null, 0.012); at(g, 0.2, -0.2, 0.5 + h.r[1] * 0.4, () => shape(g, "M0 -.05C.14 -.1 .3 -.04 .34 .04C.22 .1 .08 .08 0 .05Z", css(h.fur))); });
      shape(g, "M-.21 -.32C-.1 -.4 .1 -.4 .21 -.32C.26 -.15 .16 .05 .16 .2C.17 .32 .1 .4 0 .4C-.1 .4 -.17 .32 -.16 .2C-.16 .05 -.26 -.15 -.21 -.32Z", css(h.fur));
    },
    face(g, h, p) {
      const drop = p.open * 0.12;
      for (const [w, color] of [[0.05, DARK], [0.028, css(h.light)]]) { g.lineCap = "round"; for (let i = -3; i <= 3; i++) shape(g, `M${i * 0.022} ${0.37 + drop}Q${i * 0.03} ${0.5 + drop} ${i * 0.018 + Math.sin(p.phase * 0.5) * 0.03} ${0.68 + drop - Math.abs(i) * 0.04}`, null, w, color); }
      eyeball(g, h, 0, -0.14, -0.15, 0.1, p, { goat: true, tint: "#f6e08a" }); eyeball(g, h, 1, 0.14, -0.15, 0.1, p, { goat: true, tint: "#f6e08a" });
      oval(g, 0, 0.2, 0.15, 0.1, css(h.light));
      both(g, () => shape(g, "M.03 .17Q.07 .14 .09 .18", null, 0.022));
      maw(g, h, Math.sin(p.phase * 0.7) * 0.03, 0.27, 0.13, 0.06 + drop * 1.6, { top: 1, bottom: 2, long: 0.09 });
      if (h.r[2] > 0.3) tongueOut(g, h.side * 0.07, 0.31 + drop, 0.18, 0.04, h.side * 0.08);
      tuft(g, 0, -0.34, 4, 0.12, 0.16, p.phase);
    },
  },
  rooster: {
    base(g, h) {
      const k = 0.8 + h.r[0] * 0.7;
      shape(g, `M-.22 -.2C${-0.34 * k} ${-0.42 * k} -.16 ${-0.5 * k} -.1 -.36C-.12 ${-0.62 * k} .04 ${-0.66 * k} .04 -.4C.1 ${-0.6 * k} .26 ${-0.5 * k} .16 -.33C.28 ${-0.42 * k} .34 -.25 .2 -.16Z`, "#d8232f");
      shape(g, "M0 -.34C.2 -.34 .28 -.2 .27 0C.28 .16 .36 .28 .4 .42L.28 .38L.24 .5L.12 .4L0 .53L-.12 .4L-.24 .5L-.28 .38L-.4 .42C-.36 .28 -.28 .16 -.27 0C-.28 -.2 -.2 -.34 0 -.34Z", css(h.fur));
    },
    face(g, h, p) {
      eyeball(g, h, 0, -0.16, -0.1, 0.115, p, { lid: 0 }); eyeball(g, h, 1, 0.16, -0.1, 0.115, p, { lid: 0 });
      const gape = 0.03 + p.open * 0.24;
      both(g, () => shape(g, `M.02 ${0.17 + gape * 0.6}C.12 ${0.18 + gape * 0.6} .14 ${0.36 + gape * 0.6} .07 ${0.4 + gape * 0.6}C.01 ${0.4 + gape * 0.6} 0 .3 .02 ${0.17 + gape * 0.6}Z`, "#d8232f"));
      shape(g, `M-.13 .06L.13 .06L.03 ${0.2 + gape}Q0 ${0.23 + gape} -.03 ${0.2 + gape}Z`, THROAT);
      if (p.open > 0.1) tongueOut(g, 0, 0.08 + gape * 0.4, 0.12, 0.025);
      shape(g, `M-.15 .05L.15 .05L.02 ${0.14 + gape}Q0 ${0.16 + gape} -.02 ${0.14 + gape}Z`, "#d98a0e");
      shape(g, `M-.17 .07C-.12 -.05 .12 -.05 .17 .07Q.08 .1 .02 .22Q0 .25 -.02 .22Q-.08 .1 -.17 .07Z`, BEAK);
      shape(g, "M-.05 .04L-.03 .07M.05 .04L.03 .07", null, 0.018);
      if (h.r[1] > 0.4) both(g, () => shape(g, "M.06 -.26L.25 -.2", null, 0.035));
    },
  },
  duck: {
    base(g, h) { oval(g, 0, -0.06, 0.31, 0.34, css(h.fur)); },
    face(g, h, p) {
      eyeball(g, h, 0, -0.13, -0.16, 0.105, p); eyeball(g, h, 1, 0.13, -0.16, 0.105, p);
      const gape = 0.02 + p.open * 0.2, w = 0.3 + h.r[0] * 0.12;
      shape(g, `M${-w * 0.8} .12C${-w * 0.8} ${0.24 + gape} -.1 ${0.28 + gape} 0 ${0.28 + gape}C.1 ${0.28 + gape} ${w * 0.8} ${0.24 + gape} ${w * 0.8} .12Z`, "#d98a0e");
      shape(g, `M${-w * 0.72} .12C${-w * 0.7} ${0.19 + gape} -.1 ${0.22 + gape} 0 ${0.22 + gape}C.1 ${0.22 + gape} ${w * 0.7} ${0.19 + gape} ${w * 0.72} .12Z`, THROAT, 0.012);
      if (p.open > 0.1) oval(g, 0, 0.15 + gape, w * 0.4, gape * 0.35, TONGUE, 0, 0.012);
      // Ducks should not have teeth. Some of these do.
      if (h.r[1] > 0.4) for (let i = 0; i < 6; i++) tooth(g, h, i, (i - 2.5) * w * 0.24, 0.17, w * 0.2, 0.06);
      shape(g, `M-.12 .02C${-w * 0.9} .02 ${-w * 1.15} .2 ${-w * 0.85} .2C-.12 .15 .12 .15 ${w * 0.85} .2C${w * 1.15} .2 ${w * 0.9} .02 .12 .02C.05 -.04 -.05 -.04 -.12 .02Z`, BEAK);
      both(g, () => oval(g, 0.045, 0.045, 0.012, 0.022, DARK, 0.3, 0));
      tuft(g, 0, -0.38, 3, 0.2, 0.2, p.phase, css(h.dark), 0.03);
    },
  },
  bulldog: {
    base(g, h) {
      both(g, () => shape(g, "M.1 -.33C.16 -.46 .24 -.5 .3 -.46C.4 -.42 .47 -.3 .45 -.16C.38 -.2 .32 -.22 .26 -.24Z", css(h.dark)));
      shape(g, "M0 -.36C.24 -.38 .36 -.24 .36 -.06C.48 .06 .46 .34 .3 .38C.16 .44 -.16 .44 -.3 .38C-.46 .34 -.48 .06 -.36 -.06C-.36 -.24 -.24 -.38 0 -.36Z", css(h.fur));
    },
    face(g, h, p) {
      eyeball(g, h, 0, -0.18, -0.12, 0.09, p, { lid: 0.35 }); eyeball(g, h, 1, 0.18, -0.12, 0.09, p, { lid: 0.35 });
      shape(g, "M-.1 -.24Q0 -.3 .1 -.24M-.08 -.18Q0 -.23 .08 -.18M-.3 -.24Q-.2 -.3 -.1 -.2M.3 -.24Q.2 -.3 .1 -.2", null, 0.014);
      const drop = p.open * 0.16;
      shape(g, `M-.26 .2C-.26 ${0.42 + drop} .26 ${0.42 + drop} .26 .2Z`, THROAT);
      if (h.r[0] > 0.4) tongueOut(g, h.side * 0.1, 0.28 + drop * 0.6, 0.22, 0.06, h.side * 0.04);
      shape(g, `M-.27 ${0.25 + drop * 0.7}C-.24 ${0.45 + drop} .24 ${0.45 + drop} .27 ${0.25 + drop * 0.7}C.16 ${0.33 + drop} -.16 ${0.33 + drop} -.27 ${0.25 + drop * 0.7}Z`, css(h.fur));
      both(g, (s) => shape(g, `M.17 ${0.31 + drop}L.19 ${(s > 0 ? 0.13 : 0.18) + drop * 0.6}Q.22 ${0.13 + drop * 0.6} .235 ${0.29 + drop}Z`, "#fff8e2", 0.013));
      both(g, () => shape(g, "M0 .1C.14 .08 .34 .1 .36 .26C.34 .36 .22 .34 .16 .28C.1 .24 .02 .22 0 .16Z", css(h.light)));
      both(g, () => { for (const [x, y] of [[0.14, 0.18], [0.2, 0.21], [0.22, 0.16]]) oval(g, x, y, 0.009, 0.009, DARK, 0, 0); });
      shape(g, "M-.1 .01C-.06 -.04 .06 -.04 .1 .01C.1 .08 .04 .11 0 .12C-.04 .11 -.1 .08 -.1 .01Z", DARK); oval(g, -0.03, 0.01, 0.025, 0.012, "#777", -0.3, 0);
      dribble(g, { drops: h.drops.slice(0, 6) }, 0, 0.33, 0.33, p.phase, 0.7, WET);
    },
  },
  rabbit: {
    base(g, h) {
      const long = 0.34 + h.r[0] * 0.18;
      both(g, (s) => at(g, 0.12, -0.26, 0.12 + (s === h.side ? 0.25 : 0), () => {
        const bent = s === h.side && h.r[1] > 0.4;
        if (bent) { shape(g, `M-.08 .04C-.12 ${-long * 0.4} -.08 ${-long * 0.6} 0 ${-long * 0.62}L.09 ${-long * 0.5}C.11 ${-long * 0.3} .1 -.1 .08 .04Z`, css(h.fur)); shape(g, `M-.03 ${-long * 0.6}C.1 ${-long * 0.75} .3 ${-long * 0.5} .3 ${-long * 0.12}C.2 ${-long * 0.15} .1 ${-long * 0.35} .08 ${-long * 0.48}Z`, css(h.fur)); }
        else { shape(g, `M-.08 .04C-.14 ${-long * 0.6} -.06 ${-long} 0 ${-long}C.08 ${-long} .14 ${-long * 0.6} .08 .04Z`, css(h.fur)); shape(g, `M-.035 0C-.07 ${-long * 0.5} -.03 ${-long * 0.82} 0 ${-long * 0.82}C.04 ${-long * 0.82} .07 ${-long * 0.5} .035 0Z`, PINK, 0); }
      }));
      shape(g, "M0 -.32C.22 -.32 .3 -.16 .3 0C.42 .1 .36 .32 .2 .33C.1 .38 -.1 .38 -.2 .33C-.36 .32 -.42 .1 -.3 0C-.3 -.16 -.22 -.32 0 -.32Z", css(h.fur));
    },
    face(g, h, p) {
      eyeball(g, h, 0, -0.14, -0.1, 0.115, p); eyeball(g, h, 1, 0.14, -0.1, 0.115, p);
      shape(g, `M-.13 .2Q0 ${0.24 + p.open * 0.45} .13 .2Z`, THROAT);
      const long = 0.17 + h.r[2] * 0.1;
      for (const s of [-1, 0]) { g.fillStyle = "#fff8e2"; g.beginPath(); g.roundRect(s * 0.075, 0.19, 0.072, long * (s ? 1 : 0.92), 0.012); g.fill(); g.lineWidth = 0.014; g.strokeStyle = DARK; g.stroke(); }
      both(g, () => { oval(g, 0.09, 0.14, 0.1, 0.075, css(h.light)); shape(g, "M.14 .12L.42 .06M.15 .15L.44 .16M.14 .18L.4 .25", null, 0.009); });
      shape(g, "M-.05 .05Q0 .03 .05 .05Q.03 .11 0 .115Q-.03 .11 -.05 .05Z", "#e86c80");
      tuft(g, 0, -0.3, 4, 0.1, 0.12, p.phase);
    },
  },
  moose: {
    base(g, h) {
      const k = 0.85 + h.r[0] * 0.35;
      both(g, () => { g.save(); g.scale(k, k); shape(g, "M.1 -.3C.18 -.36 .24 -.4 .26 -.48C.2 -.6 .24 -.72 .27 -.74L.33 -.6L.4 -.76L.45 -.6L.55 -.72L.55 -.55L.68 -.6C.68 -.42 .5 -.32 .34 -.36C.28 -.3 .2 -.26 .12 -.24Z", HORN); g.restore(); at(g, 0.2, -0.2, 0.3, () => shape(g, "M0 -.05C.08 -.12 .2 -.1 .24 -.02C.16 .05 .06 .06 0 .04Z", css(h.fur))); });
      shape(g, "M-.17 -.34C-.08 -.4 .08 -.4 .17 -.34C.24 -.2 .18 -.05 .22 .08C.36 .2 .34 .46 .18 .5C.06 .54 -.06 .54 -.18 .5C-.34 .46 -.36 .2 -.22 .08C-.18 -.05 -.24 -.2 -.17 -.34Z", css(h.fur));
    },
    face(g, h, p) {
      for (const [w, color] of [[0.1, DARK], [0.072, css(h.dark)]]) { g.lineCap = "round"; shape(g, `M0 .52Q${Math.sin(p.phase * 0.5) * 0.06} .62 ${Math.sin(p.phase * 0.5) * 0.08} .72`, null, w, color); }
      eyeball(g, h, 0, -0.12, -0.19, 0.075, p); eyeball(g, h, 1, 0.12, -0.19, 0.075, p);
      maw(g, h, 0, 0.38, 0.2, 0.04 + p.open * 0.2, { top: 4, bottom: 3, long: 0.06 });
      shape(g, "M0 .04C.2 .02 .33 .2 .28 .36C.2 .44 -.2 .44 -.28 .36C-.33 .2 -.2 .02 0 .04Z", css(h.light));
      both(g, () => oval(g, 0.13, 0.2, 0.04, 0.07 + p.open * 0.02, DARK, -0.5, 0));
      tuft(g, 0, -0.35, 5, 0.12, 0.18, p.phase, css(h.dark), 0.03);
    },
  },
  camel: {
    base(g, h) {
      both(g, () => at(g, 0.2, -0.32, 0.5, () => shape(g, "M-.05 .03C-.06 -.1 .02 -.16 .06 -.14C.1 -.08 .08 .02 .04 .06Z", css(h.fur))));
      shape(g, "M-.2 -.34C-.1 -.42 .1 -.42 .2 -.34C.27 -.2 .2 -.06 .2 .04C.32 .12 .34 .3 .24 .36L-.24 .36C-.34 .3 -.32 .12 -.2 .04C-.2 -.06 -.27 -.2 -.2 -.34Z", css(h.fur));
    },
    face(g, h, p) {
      eyeball(g, h, 0, -0.18, -0.17, 0.11, p, { lashes: true, lid: 0.5 }); eyeball(g, h, 1, 0.18, -0.17, 0.11, p, { lashes: true, lid: 0.5 });
      both(g, () => shape(g, "M.04 .06Q.1 .02 .13 .1", null, 0.026));
      // The jaw goes round and round.
      const cx = Math.sin(p.phase * 0.7) * 0.09 * (1 - p.open * 0.6), cy = Math.cos(p.phase * 0.7) * 0.02 + p.open * 0.13;
      shape(g, `M${-0.23 + cx} ${0.28 + cy * 0.5}C${-0.26 + cx} ${0.52 + cy} ${0.26 + cx} ${0.52 + cy} ${0.23 + cx} ${0.28 + cy * 0.5}Z`, css(h.light), 0.02);
      shape(g, `M-.22 .26C${-0.2 + cx} ${0.4 + cy} ${0.2 + cx} ${0.4 + cy} .22 .26Z`, THROAT);
      for (let i = 0; i < 4; i++) tooth(g, h, i + 6, cx + (i - 1.5) * 0.085, 0.385 + cy, 0.075, -0.1);
      for (let i = 0; i < 4; i++) tooth(g, h, i, (i - 1.5) * 0.095, 0.25, 0.085, 0.075);
      shape(g, "M0 .12C.1 .08 .28 .12 .3 .24C.28 .33 .12 .32 0 .24C-.12 .32 -.28 .33 -.3 .24C-.28 .12 -.1 .08 0 .12ZM0 .13V.24", css(h.light));
      tuft(g, 0, -0.38, 8, 0.17, 0.34, p.phase, css(h.dark), 0.035);
      dribble(g, h, cx, 0.45 + cy, 0.18, p.phase, 0.7, WET);
    },
  },
  croc: {
    base(g, h) {
      both(g, () => oval(g, 0.17, -0.27, 0.13, 0.14, css(h.fur)));
      shape(g, "M-.28 -.22C-.14 -.3 .14 -.3 .28 -.22C.36 -.05 .28 .06 .34 .2C.36 .3 .28 .34 0 .34C-.28 .34 -.36 .3 -.34 .2C-.28 .06 -.36 -.05 -.28 -.22Z", css(h.fur));
    },
    face(g, h, p) {
      const drop = 0.06 + p.open * 0.3;
      shape(g, `M-.33 .2L.33 .2C.36 ${0.34 + drop} .2 ${0.4 + drop} 0 ${0.4 + drop}C-.2 ${0.4 + drop} -.36 ${0.34 + drop} -.33 .2Z`, css(h.light));
      shape(g, `M-.28 .22L.28 .22C.3 ${0.27 + drop} .16 ${0.32 + drop} 0 ${0.32 + drop}C-.16 ${0.32 + drop} -.3 ${0.27 + drop} -.28 .22Z`, THROAT, 0.012);
      oval(g, 0, 0.27 + drop, 0.15, drop * 0.3, TONGUE, 0, 0.011);
      let zig = "M-.27 " + (0.25 + drop); for (let i = 0; i < 7; i++) zig += `L${-0.24 + i * 0.08} ${0.17 + drop + (i % 3) * 0.01}L${-0.2 + i * 0.08} ${0.28 + drop}`; shape(g, zig, "#fff8e2", 0.011);
      shape(g, "M-.3 .02C-.36 .14 -.38 .26 -.3 .27C-.1 .3 .1 .3 .3 .27C.38 .26 .36 .14 .3 .02C.1 -.04 -.1 -.04 -.3 .02Z", css(h.fur));
      for (let i = 0; i < 8; i++) { const [k, , luck] = h.teeth[i]; if (luck < 0.1) continue; const x = -0.28 + i * 0.08; shape(g, `M${x - 0.034} .265L${x} ${0.27 + 0.1 * k}L${x + 0.034} .265Z`, luck > 0.9 ? "#e8b422" : "#fff8e2", 0.011); }
      both(g, () => oval(g, 0.09, 0.11, 0.045, 0.028, DARK, -0.3, 0));
      for (const [x, y] of [[-0.2, 0.05], [0.22, 0.06], [-0.05, 0.02], [0.24, 0.17], [-0.25, 0.17]]) oval(g, x, y, 0.02, 0.014, css(h.dark), 0, 0);
      eyeball(g, h, 0, -0.17, -0.29, 0.09, p, { tint: "#f6e08a" }); eyeball(g, h, 1, 0.17, -0.29, 0.09, p, { tint: "#f6e08a" });
      dribble(g, h, 0, 0.36 + drop, 0.26, p.phase, 0.6, WET);
    },
  },
  hippo: {
    base(g, h) {
      both(g, () => { oval(g, 0.24, -0.38, 0.07, 0.085, css(h.fur), 0.4); oval(g, 0.24, -0.38, 0.03, 0.045, PINK, 0.4, 0); });
      shape(g, "M0 -.4C.2 -.4 .28 -.28 .27 -.12C.46 -.02 .48 .3 .3 .34C.1 .38 -.1 .38 -.3 .34C-.48 .3 -.46 -.02 -.27 -.12C-.28 -.28 -.2 -.4 0 -.4Z", css(h.fur));
    },
    face(g, h, p) {
      eyeball(g, h, 0, -0.14, -0.24, 0.08, p); eyeball(g, h, 1, 0.14, -0.24, 0.08, p);
      const drop = 0.05 + p.open * 0.32;
      shape(g, `M-.4 .16C-.44 ${0.4 + drop} .44 ${0.4 + drop} .4 .16Z`, css(h.fur));
      shape(g, `M-.35 .18C-.36 ${0.32 + drop} .36 ${0.32 + drop} .35 .18Z`, "#b53a50", 0.013);
      oval(g, 0, 0.24 + drop * 0.7, 0.2, drop * 0.3, TONGUE, 0, 0.012);
      both(g, (s) => { tooth(g, h, s > 0 ? 6 : 8, 0.25, 0.28 + drop * 0.72, 0.085, -0.15); tooth(g, h, s > 0 ? 7 : 9, 0.08, 0.32 + drop * 0.78, 0.06, -0.09); });
      shape(g, "M0 -.04C.2 -.1 .46 -.04 .46 .14C.44 .26 .2 .24 0 .22C-.2 .24 -.44 .26 -.46 .14C-.46 -.04 -.2 -.1 0 -.04Z", css(h.light));
      both(g, (s) => { oval(g, 0.17, 0.02, 0.045, 0.03, DARK, -0.5, 0); tooth(g, h, s > 0 ? 1 : 3, 0.2, 0.21, 0.075, 0.09); for (const [x, y] of [[0.3, 0.08], [0.36, 0.12], [0.3, 0.15]]) oval(g, x, y, 0.009, 0.009, DARK, 0, 0); });
      tuft(g, 0, -0.38, 3, 0.1, 0.1, p.phase);
    },
  },
};
export const ANIMALS = Object.keys(HEADS);

// --- feet. (0, 0) is the ankle and the toes point to the right. ---
const FOOT = {
  trotter(g) { shape(g, "M-.05 -.02L-.06 .06L-.07 .12H-.005L.005 .07L.015 .12H.09L.07 .05L.05 -.02Z", "#5b3a3a"); shape(g, "M-.05 -.03H.05L.06 .03H-.055Z", PINK, 0.012); },
  hoof(g, a) { shape(g, "M-.05 .02L-.085 .13H.1L.055 .02Z", "#3a2f33"); g.strokeStyle = PAPER; g.lineWidth = 0.02; shape(g, "M-.07 .02L-.09 .08L-.05 .06L-.035 .1L-.005 .06L.02 .1L.04 .06L.08 .09L.06 0C.03 -.04 -.04 -.04 -.07 .02Z", css(mix(a, [255, 255, 255], 0.6)), 0.013); },
  cloven(g) { shape(g, "M-.05 0C-.09 .05 -.1 .13 -.08 .13H0C.01 .08 .01 .04 0 0Z", "#40343a"); shape(g, "M0 0C.02 .05 .02 .1 .02 .13H.1C.13 .12 .09 .04 .055 0Z", "#40343a"); },
  chicken(g) { g.lineCap = "round"; for (const [w, color] of [[0.05, DARK], [0.026, BEAK]]) shape(g, "M0 0V.09M0 .09L.15 .12M0 .09L.09 .14M0 .09L-.09 .13", null, w, color); shape(g, "M.15 .12L.185 .135M.09 .14L.115 .16M-.09 .13L-.12 .15", null, 0.018); },
  duck(g) { shape(g, "M-.03 0L-.07 .1L-.02 .12L.05 .1L.09 .13L.13 .1L.2 .12C.17 .05 .08 0 .03 -.01Z", BEAK); shape(g, "M0 .03L.05 .1M.02 .02L.13 .1", null, 0.01); },
  paw(g, a) { shape(g, "M-.06 -.02C-.1 .06 -.09 .12 -.04 .12H.1C.17 .12 .17 .05 .1 .03C.06 .01 .06 -.01 .055 -.02Z", css(mix(a, [255, 255, 255], 0.35))); shape(g, "M.04 .06V.11M.09 .06V.11", null, 0.011); shape(g, "M.02 .12L.03 .15L.045 .12M.075 .12L.09 .15L.1 .12M.125 .115L.145 .14L.15 .105", PAPER, 0.01); },
  boot(g, a, c) { shape(g, "M-.075 -.13H.07L.065 .02C.13 .03 .19 .06 .18 .12H-.075Z", c); shape(g, "M-.075 -.13H.07V-.09H-.075Z", PAPER, 0.013); shape(g, "M-.08 .12H.185V.145H-.08Z", DARK, 0); shape(g, "M-.035 -.05V.05", null, 0.018, "rgb(255 255 255 / .6)"); },
  heels(g, a, c) { shape(g, "M-.06 -.03C-.03 .02 .05 .05 .1 .08C.15 .1 .19 .11 .18 .13H.07C.03 .1 -.02 .07 -.045 .06L-.05 .13H-.075L-.08 .02Z", c); oval(g, 0.09, 0.075, 0.022, 0.016, "#f4c91c", 0, 0.009); },
  slippers(g, a, c) { shape(g, "M-.08 .03C-.02 0 .03 -.02 .08 .01C.16 .04 .2 .08 .18 .12H-.08Z", c); shape(g, "M-.01 .01V.12M.05 0V.12M.11 .03V.12M-.05 .07H.17", null, 0.011, "rgb(255 255 255 / .65)"); shape(g, "M-.085 .12H.185V.14H-.085Z", "#6d4a2c", 0.01); oval(g, 0.1, 0.0, 0.034, 0.034, PAPER, 0, 0.012); },
  sandals(g) { shape(g, "M-.05 -.13H.05L.055 .02C.12 .03 .17 .06 .16 .11H-.06Z", "#f2f0e6"); shape(g, "M-.05 -.1H.05M-.05 -.07H.05", null, 0.014, "#d3203f"); shape(g, "M-.08 .11H.18V.14H-.08Z", "#5a3b22", 0.011); shape(g, "M.02 .03L.06 .11M.1 .05L.12 .11M-.06 .05L-.03 .11M-.055 .04H.05", null, 0.026, "#5a3b22"); },
};

function leg(g, a, x, y, long, swing, lift, side, kind) {
  const thin = kind === "chicken" || kind === "duck", color = thin ? BEAK : css(a.leg), w = thin ? 0.03 : a.hipWidth * 2;
  const kx = x + Math.sin(swing) * long * 0.45 + side * lift * 0.12, ky = y + Math.cos(swing) * long * 0.5 - lift * 0.05, fx = x + Math.sin(swing) * long * 0.85, fy = y + long - lift * 0.16;
  g.lineCap = g.lineJoin = "round";
  for (const [line, c] of [[w + 0.034, DARK], [w, color]]) { g.lineWidth = line; g.strokeStyle = c; g.beginPath(); g.moveTo(x, y); g.lineTo(kx, ky); g.lineTo(fx, fy); g.stroke(); }
  if (!thin) { oval(g, kx, ky, w * 0.62, w * 0.58, color, 0, 0); shape(g, `M${kx - w * 0.3} ${ky}Q${kx} ${ky + w * 0.3} ${kx + w * 0.3} ${ky}`, null, 0.011); }
  g.save(); g.translate(fx, fy); g.scale(side, 1); g.rotate(swing * side * -0.5); FOOT[kind](g, a.leg, a.boots); g.restore();
}

function tail(g, a, phase) {
  const [x, y] = a.tail, s = a.stance === "quad" ? -1 : 1, wag = Math.sin(phase * 0.9) * 0.08, color = css(a.leg);
  g.save(); g.translate(x, y); g.scale(s, 1); g.lineCap = "round";
  if (a.tailKind === "pig") for (const [w, c] of [[0.066, DARK], [0.036, color]]) shape(g, `M-.05 .02C.08 .04 .16 -.02 .12 -.09C.07 -.13 .02 -.06 .09 -.02C.17 .02 .25 -.04 ${0.24 + wag} -.14`, null, w, c);
  if (a.tailKind === "horse") for (let i = 0; i < 6; i++) shape(g, `M-.03 0C.14 ${-0.12 + i * 0.02} ${0.24 + wag + i * 0.012} .05 ${0.16 + wag * 2 + i * 0.025} ${0.42 - i * 0.03}`, null, 0.035, i % 2 ? color : DARK);
  if (a.tailKind === "cow") { for (const [w, c] of [[0.05, DARK], [0.024, color]]) shape(g, `M-.04 0C.18 -.08 ${0.2 + wag} .1 ${0.22 + wag * 2} .26`, null, w, c); at(g, 0.22 + wag * 2, 0.26, -wag * 3, () => shape(g, "M-.02 0C-.07 .08 -.04 .14 0 .19C.04 .14 .07 .08 .02 0Z", DARK)); }
  if (a.tailKind === "feathers") for (let i = 0; i < 5; i++) at(g, 0, 0, -1.25 + i * 0.32 + wag, () => shape(g, "M0 -.03C.16 -.12 .34 -.08 .42 .06C.3 .02 .14 .06 0 .04Z", ["#d3203f", "#e08a00", "#0b7a55", "#1d31a8", "#5b2a86"][i]));
  if (a.tailKind === "puff") for (const line of [0.03, 0]) for (let i = 0; i < 6; i++) oval(g, 0.05 + Math.cos(i) * 0.05, Math.sin(i) * 0.05 + wag * 0.3, 0.06, 0.06, PAPER, 0, line);
  g.restore();
}

/** Hands that hold the word up are drawn in sign.js. */
function arms(g, a, phase, stride, carries) {
  if (a.armKind === "none" || !a.arms) return;
  const [ax, ay, full] = a.arms, long = a.armKind === "tiny" ? full * 0.4 : full;
  for (const s of [-1, 1]) {
    if (carries && (s < 0 || !a.bag || a.armKind === "wing")) continue;
    const swing = Math.sin(phase + (s > 0 ? Math.PI : 0)) * (0.12 + stride * 0.7);
    g.save(); g.translate(s * ax * 0.85, ay); g.scale(s, 1); g.rotate(swing * s);
    if (a.armKind === "wing") { const flap = Math.sin(phase * 1.6) * (0.1 + stride * 0.5); g.rotate(flap); shape(g, "M-.04 -.05C.12 -.12 .32 -.06 .42 .1L.33 .1L.36 .19L.25 .16L.25 .25L.15 .19L.12 .26C.02 .2 -.05 .1 -.04 -.05Z", css(a.leg)); shape(g, "M.08 .02Q.18 .04 .24 .1M.06 .1Q.12 .12 .16 .16", null, 0.012); g.restore(); continue; }
    const ex = long * 0.6, ey = long * 0.28, hx = long * 0.72, hy = long * 0.85, w = a.armKind === "tiny" ? 0.05 : 0.065;
    g.lineCap = g.lineJoin = "round";
    for (const [line, c] of [[w + 0.034, DARK], [w, css(a.leg)]]) { g.lineWidth = line; g.strokeStyle = c; g.beginPath(); g.moveTo(0, 0); g.lineTo(ex, ey); g.lineTo(hx, hy); g.stroke(); }
    g.translate(hx, hy);
    if (a.bag && s > 0) { g.save(); g.rotate(-swing); shape(g, "M-.07 .05C-.06 -.02 -.02 -.02 -.02 .06M.02 .06C.02 -.02 .06 -.02 .07 .05", null, 0.018); shape(g, "M-.1 .05H.1L.13 .3Q0 .33 -.13 .3Z", "#f6f6f2"); shape(g, "M-.075 .15H.075M-.08 .19H.08", null, 0.022, a.cloth); g.restore(); }
    if (a.armKind === "foot") FOOT[a.feet](g, a.leg, a.boots);
    else for (const [line, c] of [[0.052, DARK], [0.028, "#f3b8a2"]]) { g.lineWidth = line; g.strokeStyle = c; for (const t of [0.1, 0.65, 1.2, 1.8, 2.7]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(t) * 0.09, Math.sin(t) * 0.09); g.stroke(); } }
    g.restore();
  }
}

/** Painted on the ink, and only where there is ink. */
function pattern(g, a, ink) {
  if (!a.belly) return;
  const [x, y, r] = a.belly, dark = css(mix(ink, [10, 10, 20], 0.55));
  g.save(); g.translate(x, y); g.globalCompositeOperation = "source-atop";
  if (a.pattern === "spots") for (const [sx, sy, k, turn] of a.spots) oval(g, sx * r * 1.1, sy * r * 1.1, k * 1.3, k, "rgb(251 252 248 / .92)", turn, 0);
  if (a.pattern === "stripes") for (let i = -3; i <= 3; i++) shape(g, `M${-r * 1.5} ${i * r * 0.36}Q0 ${i * r * 0.36 + 0.07} ${r * 1.5} ${i * r * 0.36}`, null, 0.045, dark);
  if (a.pattern === "vest") { shape(g, `M${-r * 1.4} ${-r * 1.4}H${-r * 0.25}L0 ${r * 1.4}H${-r * 1.4}ZM${r * 1.4} ${-r * 1.4}H${r * 0.25}L0 ${r * 1.4}H${r * 1.4}Z`, a.cloth, 0.016); for (const k of [-0.2, 0.25, 0.7]) oval(g, r * 0.2, r * k, 0.022, 0.022, "#f4c91c", 0, 0.01); }
  g.globalCompositeOperation = "source-over";
  if (a.pattern === "hairy") for (let i = 0; i < 16; i++) { const hx = Math.sin(i * 2.4) * r * 0.55, hy = ((i * 0.37) % 1 - 0.5) * r * 1.3; shape(g, `M${hx} ${hy}q.02 .03 ${i % 2 ? 0.03 : -0.02} .07`, null, 0.012); }
  if (a.pattern === "navel") { oval(g, 0, 0, r * 0.62, r * 0.72, "rgb(255 250 235 / .45)", 0, 0); shape(g, "M-.025 .035L.025 .085M.025 .035L-.025 .085", null, 0.017); }
  if (a.pattern === "udder") { shape(g, `M-.15 ${r * 0.55}C-.17 ${r * 0.55 + 0.2} .17 ${r * 0.55 + 0.2} .15 ${r * 0.55}Z`, PINK); for (const k of [-0.08, 0, 0.08]) shape(g, `M${k - 0.02} ${r * 0.55 + 0.12}v.06q.02 .025 .04 0v-.06`, PINK, 0.013); }
  if (a.pattern === "tie") { shape(g, `M-.04 ${-r * 0.8}H.04L.025 ${-r * 0.8 + 0.06}L.065 ${r * 0.35}L0 ${r * 0.6}L-.065 ${r * 0.35}L-.025 ${-r * 0.8 + 0.06}Z`, a.cloth); shape(g, `M-.045 0L.05 -.05M-.055 .08L.055 .03`, null, 0.016, PAPER); }
  g.restore();
}

// Watery light and dark patches, so that drawn parts look like the same ink.
let wash;
function getWash() {
  if (wash) return wash;
  wash = document.createElement("canvas"); wash.width = wash.height = 256;
  const g = wash.getContext("2d"), image = g.createImageData(256, 256);
  noise.forEach((v, i) => { const shade = v > 0 ? 255 : 0; image.data.set([shade, shade, shade, Math.min(70, Math.abs(v) * (v > 0 ? 190 : 120))], i * 4); });
  g.putImageData(image, 0, 0);
  return wash;
}

const sheet = document.createElement("canvas");
/** Puts the drawn parts behind and in front of the ink torso that is already on the canvas. */
export function drawAnimal(c, N, unit, pose) {
  const a = c.animal, p = { look: [0, 0], open: 0, blink: 0, ...pose }, { phase, stride } = p, h = a.face;
  if (sheet.height !== N) sheet.width = sheet.height = N;
  const g = sheet.getContext("2d");
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, N, N); g.save();
  g.setTransform(unit, 0, 0, unit, N / 2, N / 2); g.lineCap = g.lineJoin = "round";
  tail(g, a, phase);
  a.hips.forEach(([x, y], i) => {
    const step = phase + (a.stance === "quad" ? [0, 2.4, 3.6, 5.6][i] : i * Math.PI), side = a.stance === "quad" ? 1 : i ? 1 : -1;
    leg(g, a, x, y, a.legs, Math.sin(step) * (0.04 + 0.75 * stride), Math.max(0, Math.cos(step)) * stride, side, i === 1 ? a.oddFoot : a.feet);
  });
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c.canvas, 0, 0); g.setTransform(unit, 0, 0, unit, N / 2, N / 2);
  pattern(g, a, c.inks[1]);
  if (a.worn) wear(g, a, "belly", p);
  arms(g, a, phase, stride, p.carries);
  if (a.worn) wear(g, a, "neck", p);
  const [hx, hy, k] = a.head, nod = Math.sin(phase * 2) * 0.03 * stride + Math.sin(phase * 0.5) * 0.008;
  const inHead = (draw) => { g.save(); g.translate(hx, hy + nod); g.rotate(Math.sin(phase * 0.45) * 0.05 + (a.lean ?? 0)); g.scale(k, k); draw(); g.restore(); };
  inHead(() => HEADS[h.animal].base(g, h));
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-atop"; g.translate(-(c.shift % 60), 0); g.scale(N / 190, N / 190); g.drawImage(getWash(), 0, 0); g.restore();
  inHead(() => {
    HEADS[h.animal].face(g, h, p);
    if (!a.worn) return;
    blemishes(g, a, p);
    for (const place of ["eyes", "lip", "hat", "air"]) wear(g, a, place, p);
    if (a.isGold) sparkle(g, phase);
  });
  g.restore();
  const out = c.canvas.getContext("2d");
  out.clearRect(0, 0, N, N); out.drawImage(sheet, 0, 0);
}
