// Grows an ink creature from a word. The word is the whole genome: same word, same creature.
import { genes } from "./words.js";
import { makeWeird, inkHead, drawHead } from "./weird.js";
import { makeAnimal, inkBody, drawAnimal } from "./animals.js";
import { mutate, nightEye, glowOf } from "./night.js";

const INKS = [[29, 49, 168], [184, 28, 58], [6, 110, 88], [98, 38, 146], [205, 112, 0], [24, 24, 34], [200, 30, 120], [0, 122, 160]];
/** The newest way of drawing. Legends keep the one they were hung with. The worker has the same number. */
export const DRAWING = 2;
const EDGE = 0.485;
const EXTENT = 1.3;
const PAPER = "#fbfcf8";

export const hash = (s) => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.codePointAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ (h >>> 13)) >>> 0; };
export const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

const NOISE = 256;
export const noise = (() => {
  const r = rng(402), out = new Float32Array(NOISE * NOISE);
  for (const [cells, weight] of [[16, 0.5], [32, 0.3], [64, 0.2]]) {
    const grid = Float32Array.from({ length: cells * cells }, () => r() * 2 - 1), step = NOISE / cells;
    for (let y = 0; y < NOISE; y++) for (let x = 0; x < NOISE; x++) {
      const gx = x / step, gy = y / step, x0 = gx | 0, y0 = gy | 0, fx = smooth(0, 1, gx - x0), fy = smooth(0, 1, gy - y0);
      const at = (i, j) => grid[((y0 + j) % cells) * cells + ((x0 + i) % cells)];
      out[y * NOISE + x] += weight * ((at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy);
    }
  }
  return out;
})();

const GIRTH = { a: 0.21, o: 0.24, ó: 0.24, e: 0.17, ę: 0.18, ą: 0.22, u: 0.18, i: 0.1, y: 0.14 };
const LIMBS = [[/sz|ch|cz|rz/, "fringe"], [/[bpdtgk]/, "leg"], [/[lłr]/, "curl"], [/[mnń]/, "wing"], [/[szźżcćś]/, "claw"], [/[wfjh]/, "knob"]];

function limbKinds(gene) {
  const kinds = [];
  let rest = gene;
  for (const [pattern, kind] of LIMBS) if (pattern.test(rest)) { kinds.push(kind); rest = rest.replace(pattern, ""); }
  return kinds.slice(0, 2);
}

/** The three ways to draw a word. Each builds on the first and leaves it as it is. */
export const LOOKS = ["normal", "crazy", "animal"];

/** Same word and look, same creature. */
export function grow(word, look = "normal", drawing = DRAWING) {
  const parts = genes(word).slice(0, 7);
  const n = parts.length;
  const gap = Math.min(0.32, 1.25 / n);
  const segments = parts.map((gene, i) => {
    const r = rng(hash(gene));
    const vowel = gene.match(/[aeiouyąęó]/)?.[0] ?? "i";
    const girth = (GIRTH[vowel] ?? 0.16) * (0.8 + r() * 0.5) * (i ? 1 : 1.25);
    const limbs = limbKinds(gene).map((kind) => ({
      kind, angle: -0.75 + r() * 1.5, length: 0.38 + r() * 0.42, bend: (r() - 0.5) * 3.4, width: 0.032 + r() * 0.03, lag: r() * 1.5, extra: r(),
    }));
    return { y: (i - (n - 1) / 2) * gap, girth: Math.max(i ? 0 : 0.2, girth), limbs, drops: Array.from({ length: 3 }, () => [girth + 0.12 + r() * 0.3, (r() - 0.5) * 0.4, 0.008 + r() ** 2 * 0.022]) };
  });
  const f = rng(hash(parts[0]) + 1), m = rng(hash(parts[Math.min(1, n - 1)]) + 2), t = rng(hash(parts[n - 1]) + 3);
  const head = segments[0];
  const layout = ["row", "stalks", "pair", "cyclops", "cluster"][(f() * 5) | 0];
  const count = { row: 3 + ((f() * 3) | 0), stalks: 2 + ((f() * 3) | 0), pair: 2, cyclops: 1, cluster: 5 }[layout];
  const eyes = Array.from({ length: count }, (_, i) => {
    const across = count > 1 ? i / (count - 1) - 0.5 : 0;
    const base = { row: 0.075, stalks: 0.095, pair: 0.12, cyclops: 0.19, cluster: 0.07 }[layout];
    return {
      x: across * { row: 0.5, stalks: 0.75, pair: 0.3, cyclops: 0, cluster: 0.4 }[layout],
      y: head.y + { row: -0.05, stalks: -head.girth - 0.2 - f() * 0.25, pair: -0.06, cyclops: -0.07, cluster: (i % 2 ? -0.16 : 0) }[layout],
      size: base * (0.7 + f() * 0.65), pupil: 0.3 + f() * 0.3, stalk: layout === "stalks",
    };
  });
  const mainInk = (hash(parts[0]) >>> 5) % INKS.length;
  let tailInk = (hash(parts[n - 1]) >>> 9) % INKS.length;
  if (tailInk === mainInk) tailInk = (tailInk + 3) % INKS.length;
  const voice = rng(hash(word));
  const size = /isko$/.test(word) ? 1.35 : /(uś|ek|ik)$/.test(word) ? 0.68 : 0.95 + voice() * 0.15;
  const creature = {
    word, drawing, segments, eyes, size, extent: EXTENT, inks: [INKS[mainInk], INKS[tailInk]], shift: hash(word) % NOISE,
    mouth: { kind: ["teeth", "o", "smirk", "fangs", "moustache"][(m() * 5) | 0], width: 0.09 + m() * 0.13, tilt: (m() - 0.5) * 0.5 },
    tail: { length: 0.2 + t() * 0.35, bend: (t() - 0.5) * 6 },
    voice: hash(word),
    canvas: document.createElement("canvas"),
  };
  if (look === "crazy") return makeWeird(creature, parts);
  return look === "animal" ? makeAnimal(creature, parts) : creature;
}

let amounts = new Float32Array(0), tails = new Float32Array(0);

/** pose: phase (gait), stride (0..1), open (mouth 0..1), look [x, y], pop (eye bulge), blink, isNight and isMutant (the night form) */
export function paint(c, size, pose) {
  if (pose.isNight || pose.isMutant) pose = { ...pose, burn: glowOf(c, pose.isMutant) };
  const N = Math.min(540, Math.max(64, Math.round(size)));
  if (c.canvas.height !== N) c.canvas.width = c.canvas.height = N;
  if (amounts.length < N * N) { amounts = new Float32Array(N * N); tails = new Float32Array(N * N); }
  amounts.fill(0, 0, N * N); tails.fill(0, 0, N * N);
  const unit = N / 2 / c.extent;
  const add = (x, y, radius, strength, tail) => {
    const cx = N / 2 + x * unit, cy = N / 2 + y * unit, s = Math.max(0.9, radius * unit) / 1.2, reach = s * 2.83, k = 1 / (reach * reach);
    const x1 = Math.min(N - 1, Math.ceil(cx + reach)), y1 = Math.min(N - 1, Math.ceil(cy + reach));
    for (let py = Math.max(0, Math.floor(cy - reach)); py <= y1; py++) for (let px = Math.max(0, Math.floor(cx - reach)); px <= x1; px++) {
      let v = 1 - ((px - cx) ** 2 + (py - cy) ** 2) * k;
      if (v <= 0) continue;
      v *= v; v *= v * strength;
      amounts[py * N + px] += v; tails[py * N + px] += v * tail;
    }
  };
  const { phase, stride } = pose, n = c.segments.length;
  const sway = (i) => Math.sin(phase * 0.5 - i * 0.9) * (0.02 + 0.05 * stride);
  const chain = (x, y, angle, length, bend, width, side, tail, end = 0.6, steps = 9) => {
    steps = Math.max(steps, Math.ceil(length / (width * 0.8 * Math.min(1, end)))); // close enough to read as one stroke
    for (let k = 0; k <= steps; k++) {
      const along = k / steps;
      add(x, y, width * (1.25 - along * (1.25 - end)), 0.55, tail);
      angle += (bend * along) / steps * 1.6;
      x += side * Math.cos(angle) * length / steps; y += Math.sin(angle) * length / steps;
    }
    return [x, y, angle];
  };
  // At night the limbs are longer and end in a point, like claws.
  const limb = (x, y, angle, length, bend, width, side, tail, end, steps) => (pose.burn ? chain(x, y, angle, length * 1.18, bend, width, side, tail, end * 0.45, steps) : chain(x, y, angle, length, bend, width, side, tail, end, steps));
  c.segments.forEach((s, i) => {
    const tail = n > 1 ? i / (n - 1) : 0, sx = sway(i);
    for (const side of [-1, 1]) {
      add(sx + side * s.girth * 0.42, s.y, s.girth * 0.78, 0.62, tail);
      for (const [x, y, r] of s.drops) add(sx + side * x, s.y + y, r, 1.1, tail);
      s.limbs.forEach((l, j) => {
        const swing = Math.sin(phase + i * 1.9 + j * 2 + l.lag * 0.3 + (side > 0 ? Math.PI : 0)) * (0.12 + 0.5 * stride);
        const angle = l.angle + swing, x = sx + side * s.girth * 0.7, y = s.y;
        if (l.kind === "fringe") for (let h = 0; h < 5; h++) limb(x, y, angle + (h - 2) * 0.3, l.length * 0.8, l.bend * 0.4 + Math.sin(phase + h) * 0.3, 0.021, side, tail, 0.7, 11);
        else if (l.kind === "leg") {
          const [kx, ky] = limb(x, y, angle - 0.6, l.length * 0.55, 0, l.width, side, tail, 0.9, 6);
          const [fx, fy] = limb(kx, ky, angle + 0.9, l.length * 0.6, 0, l.width * 0.8, side, tail, 0.8, 6);
          if (!pose.burn) add(fx, fy, l.width * (1.3 + l.extra), 1, tail);
        } else if (l.kind === "curl") limb(x, y, angle, l.length * 1.5, Math.sign(l.bend || 1) * (3.2 + l.extra * 2), l.width, side, tail, 0.6, 18);
        else if (l.kind === "wing") for (let w = 0; w < 3; w++) { const a = angle + (w - 1) * 0.6; limb(x, y, a, l.length * 0.55, 0, 0.05, side, tail, 1.7 + l.extra * 0.5, 5); }
        else if (l.kind === "claw") {
          const [cx, cy, a] = limb(x, y, angle, l.length * 0.75, l.bend * 0.4, l.width, side, tail, 0.9, 8), snap = 0.55 + 0.35 * Math.sin(phase * 1.3 + i);
          add(cx, cy, l.width * 1.5, 0.8, tail);
          limb(cx, cy, a - snap, 0.17, 1.6, l.width * 0.9, side, tail, 0.4, 5); limb(cx, cy, a + snap, 0.17, -1.6, l.width * 0.9, side, tail, 0.4, 5);
        } else { const [kx, ky] = limb(x, y, angle, l.length * 0.8, l.bend * 0.3, 0.024, side, tail, 0.9, 11); if (!pose.burn) add(kx, ky, 0.06 + l.extra * 0.06, 1.1, tail); }
      });
    }
    if (i) add((sx + sway(i - 1)) / 2, (s.y + c.segments[i - 1].y) / 2, 0.075, 0.8, tail);
  });
  const last = c.segments[n - 1];
  if (c.animal) inkBody(c, pose, add);
  else chain(sway(n - 1), last.y + last.girth * 0.6, Math.PI / 2 + Math.sin(phase * 0.7) * 0.4, c.tail.length, c.tail.bend, 0.05, 1, 1, 0.35, 9);
  const hx = c.animal ? 0 : sway(0);
  if (c.weird) inkHead(c, pose, add, chain, hx);
  for (const e of c.eyes) if (e.stalk) {
    const from = c.segments[0].y - c.segments[0].girth * 0.4;
    for (let k = 0; k <= 9; k++) add(hx + e.x * (0.35 + 0.65 * k / 9), from + (e.y - from) * k / 9, 0.034, 0.75, 0);
    add(hx + e.x, e.y, e.size * 1.15, 1, 0);
  }

  const g = c.canvas.getContext("2d"), image = g.createImageData(N, N), d = image.data, [ink, ink2] = c.inks, zoom = 150 / N;
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const raw = amounts[i];
    if (raw < 0.3) continue;
    const grain = noise[(((y * zoom) | 0) % NOISE) * NOISE + ((((x * zoom) | 0) + c.shift) % NOISE)];
    const amount = raw * (1 + grain * 0.22), cover = smooth(EDGE, EDGE + 13 / N, amount);
    if (!cover) continue;
    const mix = smooth(0.3, 0.7, tails[i] / raw + grain * 0.25);
    const pooled = 1 - smooth(0.5, 0.85, amount), light = Math.max(0, 0.13 + grain * 0.3) * (1 - pooled);
    for (let k = 0; k < 3; k++) { const v = (ink[k] * (1 - mix) + ink2[k] * mix) * (1 - 0.3 * pooled); d[i * 4 + k] = v + (255 - v) * light; }
    d[i * 4 + 3] = 255 * cover;
  }
  g.putImageData(image, 0, 0);
  const change = () => { if (pose.burn) mutate(c, N, unit, pose, hx); return c.canvas; };
  if (c.animal) { drawAnimal(c, N, unit, pose); return change(); }
  g.save(); g.translate(N / 2, N / 2); g.scale(unit, unit);
  if (c.weird) drawHead(g, c, pose, hx);
  else { g.translate(hx, 0); drawFace(g, c, pose); }
  g.restore();
  return change();
}

function drawFace(g, c, { open = 0, look = [0, 0], pop = 0, blink = 0, burn }) {
  const dark = "#14141c", head = c.segments[0];
  g.lineCap = g.lineJoin = "round";
  for (const e of c.eyes) {
    const r = e.size * (1 + pop * 0.35);
    if (burn && blink < 0.6) { nightEye(g, e.x, e.y, r, e.x + look[0] * r * 0.6, e.y + look[1] * r * 0.6, burn); continue; }
    g.fillStyle = PAPER; g.strokeStyle = dark; g.lineWidth = 0.014;
    g.beginPath(); g.ellipse(e.x, e.y, r, r * (1 - blink * 0.92), 0, 0, 7); g.fill(); g.stroke();
    if (blink > 0.6) continue;
    const p = r * e.pupil * (1 - pop * 0.35);
    g.fillStyle = dark; g.beginPath(); g.arc(e.x + look[0] * (r - p) * 0.8, e.y + look[1] * (r - p) * 0.8, p, 0, 7); g.fill();
  }
  const { kind, width: w, tilt } = c.mouth, lowest = Math.max(...c.eyes.filter((e) => !e.stalk).map((e) => e.y + e.size), head.y - 0.04);
  g.save(); g.translate(0, lowest + 0.075); g.rotate(tilt * 0.5);
  const h = 0.014 + open * 0.13;
  g.fillStyle = PAPER; g.strokeStyle = PAPER; g.lineWidth = 0.028;
  if (kind === "smirk" && open < 0.1) { g.beginPath(); g.moveTo(-w, 0); g.quadraticCurveTo(w * 0.4, 0.06, w, -0.04); g.stroke(); }
  else {
    const mw = kind === "o" ? w * 0.6 : w;
    g.beginPath(); g.ellipse(0, h * 0.5, mw, Math.max(h, kind === "teeth" ? 0.045 : 0.02), 0, 0, 7); g.fill();
    if (open > 0.1) { g.fillStyle = "#7a1024"; g.beginPath(); g.ellipse(0, h * 0.6, mw * 0.78, h * 0.72, 0, 0, 7); g.fill(); }
    if (kind === "teeth") { g.strokeStyle = dark; g.lineWidth = 0.011; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * mw * 0.34, -h * 0.3 - 0.02); g.lineTo(i * mw * 0.34 + 0.006, open > 0.1 ? 0 : 0.05); g.stroke(); } }
    if (kind === "fangs") { g.fillStyle = PAPER; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * mw * 0.75, 0); g.lineTo(s * mw * 0.3, 0); g.lineTo(s * mw * 0.5, 0.11 + (s > 0 ? 0.03 : 0)); g.fill(); } }
  }
  if (kind === "moustache") { g.strokeStyle = PAPER; g.lineWidth = 0.035; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -0.03); g.bezierCurveTo(s * 0.08, -0.08, s * 0.16, 0.05, s * 0.25, -0.05 - open * 0.04); g.stroke(); } }
  g.restore();
}
