// The crazy look: a normal ink body with one of five ridiculous heads.
// The head comes from the first syllable, so a child inherits it from whoever gave the front of its word.
import { hash, rng } from "./creature.js";
import { nightEye } from "./night.js";

const DARK = "#14141c", PAPER = "#fbfcf8", THROAT = "#4a0a18", TONGUE = "#ec6f8b";
const HEADS = ["snout", "snout", "snout", "trunk", "trunk", "frog", "frog", "frog", "gob", "balloon"];
const GAITS = ["scuttle", "roll", "backwards", "upright", "accordion", "wobble"];
const lighten = (ink, k) => `rgb(${ink.map((v) => Math.round(v + (255 - v) * k)).join(" ")})`;
const darken = (ink, k) => `rgb(${ink.map((v) => Math.round(v * (1 - k))).join(" ")})`;

export function makeWeird(c, parts) {
  const r = rng(hash(parts[0]) + 4021), t = rng(hash(parts.at(-1)) + 33);
  const head = HEADS[Math.floor(r() * HEADS.length)], size = 0.85 + r() * 0.35;
  c.segments.forEach((s, i) => { s.girth *= i ? 0.85 : 1; s.y += 0.24; });
  const y = c.segments[0].y - { snout: 0.3, trunk: 0.18, frog: 0.24, gob: 0.34, balloon: 0.26 }[head] * size;
  return Object.assign(c, {
    weird: true, extent: 1.55, eyes: [], gait: head === "frog" ? "hop" : GAITS[Math.floor(t() * GAITS.length)],
    head: {
      kind: head, size, y, side: r() < 0.5 ? -1 : 1, hairs: 2 + Math.floor(r() * 5), hairLean: (r() - 0.5) * 0.9, hairLong: 0.12 + r() * 0.16,
      eyes: [0.65 + r() * 0.8, 0.65 + r() * 0.8], drift: [r() - 0.5, r() - 0.5], bubble: r() < 0.6, long: 0.6 + r() * 0.35, curl: (r() - 0.3) * 2.4,
      teeth: Array.from({ length: 7 }, () => [0.5 + r() * 0.8, (r() - 0.5) * 0.5, r() < 0.18]),
      drops: Array.from({ length: head === "frog" ? 15 : 8 }, () => [r() * 2 - 1, r(), 0.6 + r() * 0.8, 0.014 + r() * 0.022]),
    },
    drools: head === "frog" || head === "gob",
  });
}

/** The parts of the head that are ink, so that they melt into the body. */
export function inkHead(c, pose, add, chain, x) {
  const h = c.head, k = h.size, { phase, open = 0 } = pose, neck = c.segments[0].y;
  for (let i = 0; i <= 4; i++) add(x, h.y + (neck - h.y) * i / 4, 0.12, 0.6, 0);
  if (h.kind === "snout") { add(x, h.y, 0.4 * k, 1, 0); for (const s of [-1, 1]) add(x + s * 0.3 * k, h.y - 0.24 * k, 0.12 * k, 0.9, 0); }
  if (h.kind === "gob") add(x, h.y, 0.45 * k, 1, 0);
  if (h.kind === "balloon") { const full = 0.26 + 0.2 * Math.max(open, 0.35 + 0.35 * Math.sin(phase * 0.35)); add(x, h.y, full * k * 1.15, 1, 0); for (const s of [-1, 1]) add(x + s * full * k * 0.7, h.y + 0.08 * k, full * k * 0.8, 0.7, 0); h.full = full * k; }
  if (h.kind === "frog") {
    for (const s of [-1, 0, 1]) add(x + s * 0.27 * k, h.y + 0.03, 0.27 * k, 0.8, 0);
    add(x, h.y + (0.2 + open * 0.24) * k, (0.26 + open * 0.08) * k, 0.9, 0);
    for (const s of [-1, 1]) add(x + s * 0.27 * k, h.y - 0.27 * k, 0.19 * k * h.eyes[s > 0 ? 1 : 0] ** 0.5, 1, 0);
  }
  if (h.kind === "trunk") {
    add(x, h.y, 0.3 * k, 1, 0);
    const angle = 0.5 + Math.sin(phase * 0.35) * 0.3 - open * 1.1;
    h.tip = chain(x, h.y + 0.06, angle, h.long * k * 1.15, h.curl * 0.5 + Math.sin(phase * 0.28) * 0.7, 0.088 * k, h.side, 0, 1.15, 14);
  }
}

const path = (g, draw, fill, line = 0.018) => { g.beginPath(); draw(); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.lineWidth = line; g.stroke(); } };
const oval = (g, x, y, rx, ry, fill, turn = 0, line) => path(g, () => g.ellipse(x, y, Math.max(0.001, rx), Math.max(0.001, ry), turn, 0, 7), fill, line);

function eye(g, x, y, r, drift, { look, pop = 0, blink = 0, burn }, pupil = 0.38) {
  r *= 1 + pop * 0.3;
  if (burn && blink <= 0.5) return nightEye(g, x, y, r, x + (look[0] * 0.5 + drift[0]) * r * 0.5, y + (look[1] * 0.5 + drift[1]) * r * 0.5, burn);
  g.strokeStyle = DARK;
  oval(g, x, y, r, blink > 0.5 ? r * 0.1 : r, PAPER, 0, 0.016);
  if (blink > 0.5) return;
  const p = r * pupil * (1 - pop * 0.35), dx = look[0] * 0.5 + drift[0], dy = look[1] * 0.5 + drift[1], far = Math.max(1, Math.hypot(dx, dy));
  oval(g, x + dx / far * (r - p) * 0.85, y + dy / far * (r - p) * 0.85, p, p, DARK, 0, 0);
}

function hair(g, h, x, y, phase) {
  g.strokeStyle = DARK; g.lineWidth = 0.017;
  for (let i = 0; i < h.hairs; i++) {
    const across = h.hairs > 1 ? i / (h.hairs - 1) - 0.5 : 0, lean = across * 0.4 + h.hairLean * 0.25 + Math.sin(phase * 0.6 + i) * 0.025, long = h.hairLong * (0.75 + (i * 37 % 10) / 18);
    g.beginPath(); g.moveTo(x + across * 0.16, y + 0.04); g.quadraticCurveTo(x + across * 0.2, y - long * 0.7, x + across * 0.2 + lean, y - long); g.stroke();
  }
}

/** Drops that keep falling from a line `width` wide. */
export function dribble(g, h, x, y, width, phase, fall, ink) {
  g.strokeStyle = darken(ink, 0.25);
  for (const [across, start, speed, r] of h.drops) {
    const t = (phase * 0.07 * speed + start) % 1, dx = x + across * width, reach = t * t * fall;
    // It hangs on a thread first, then lets go.
    if (t < 0.45) { g.lineWidth = r * 0.7; g.beginPath(); g.moveTo(dx, y - Math.abs(across) * 0.05); g.lineTo(dx, y + reach); g.stroke(); }
    path(g, () => { g.moveTo(dx, y + reach - r * 2.6); g.quadraticCurveTo(dx + r * 1.3, y + reach - r * 0.4, dx + r, y + reach + r * 0.3); g.arc(dx, y + reach + r * 0.3, r, 0, Math.PI); g.quadraticCurveTo(dx - r * 1.3, y + reach - r * 0.4, dx, y + reach - r * 2.6); }, lighten(ink, 0.45), 0.009);
  }
}

function disc(g, x, y, rx, ry, turn, ink, flare, phase) {
  g.save(); g.translate(x, y); g.rotate(turn);
  g.strokeStyle = darken(ink, 0.45);
  oval(g, 0, 0, rx, ry, lighten(ink, 0.5), 0, rx * 0.09);
  oval(g, 0, -ry * 0.08, rx * 0.82, ry * 0.78, lighten(ink, 0.64), 0, 0);
  for (const s of [-1, 1]) { const wide = 1 + flare * 0.5 + Math.sin(phase * 0.5 + s * flare * 2) * 0.12; oval(g, s * rx * 0.38, 0, rx * 0.17 * wide, ry * 0.42 * wide, DARK, s * 0.14, 0); }
  g.restore();
}

export function drawHead(g, c, pose, x) {
  const h = c.head, k = h.size, full = { look: [0, 0], open: 0, ...pose }, { open, phase } = full, [ink] = c.inks, wet = [70, 150, 190];
  const drifts = [[h.drift[0], 0.4], [h.drift[1], -0.1]];
  g.lineCap = g.lineJoin = "round";
  g.save(); g.translate(x, h.y);

  if (h.kind === "snout") {
    hair(g, h, 0, -0.38 * k, phase);
    // Tiny eyes that cannot stop looking at the nose.
    for (const s of [-1, 1]) eye(g, s * 0.13 * k, -0.35 * k, 0.085 * k * h.eyes[s > 0 ? 1 : 0], [-s * 0.7, 0.6], full, 0.45);
    const sniff = Math.sin(phase * 0.9) * 0.012;
    disc(g, sniff, 0.03 * k, (0.42 + open * 0.05) * k, (0.32 + open * 0.04) * k, sniff * 2, ink, open * 1.2, phase);
    if (h.bubble) { const b = (0.03 + 0.085 * (0.5 + 0.5 * Math.sin(phase * 0.3))) * k, bx = h.side * 0.17 * k; g.strokeStyle = "rgb(60 130 90)"; oval(g, bx, 0.12 * k + b * 0.6, b, b, "rgb(190 232 170 / .85)", 0, 0.012); oval(g, bx - b * 0.35, 0.12 * k + b * 0.25, b * 0.2, b * 0.14, PAPER, -0.6, 0); }
    g.strokeStyle = DARK; oval(g, 0.02, 0.43 * k, 0.07 * k, (0.016 + open * 0.07) * k, THROAT, 0, 0.014);
  }

  if (h.kind === "trunk") {
    hair(g, h, 0, -0.28 * k, phase);
    for (const s of [-1, 1]) eye(g, s * 0.13 * k, -0.12 * k, 0.12 * k * h.eyes[s > 0 ? 1 : 0], [h.side * 0.5, 0.5], full);
    g.strokeStyle = DARK; oval(g, -h.side * 0.12 * k, 0.17 * k, 0.09 * k, (0.018 + open * 0.08) * k, THROAT, 0, 0.014);
    const [tx, ty, angle] = h.tip, a = Math.atan2(Math.sin(angle), h.side * Math.cos(angle));
    dribble(g, { drops: h.drops.slice(0, 4) }, tx - x, ty - h.y + 0.06, 0.06, phase, 0.5, wet);
    disc(g, tx - x + Math.cos(a) * 0.05, ty - h.y + Math.sin(a) * 0.05, 0.175 * k, 0.14 * k, a - Math.PI / 2, ink, open, phase);
  }

  if (h.kind === "frog") {
    const w = 0.47 * k, gape = (0.05 + open * 0.4) * k, my = 0.04 * k;
    for (const s of [-1, 1]) eye(g, s * 0.27 * k, -0.29 * k, 0.17 * k * h.eyes[s > 0 ? 1 : 0] ** 0.6, drifts[s > 0 ? 1 : 0], full, 0.24);
    hair(g, { ...h, hairs: Math.min(3, h.hairs) }, 0, -0.2 * k, phase);
    g.strokeStyle = DARK;
    const lips = () => { g.moveTo(-w, my - 0.05 * k); g.quadraticCurveTo(0, my + 0.07 * k, w, my - 0.05 * k); g.bezierCurveTo(w * 0.8, my + gape * 1.35, -w * 0.8, my + gape * 1.35, -w, my - 0.05 * k); };
    path(g, lips, THROAT, 0.024);
    g.save(); g.beginPath(); lips(); g.clip();
    oval(g, Math.sin(phase * 0.7) * 0.05, my + gape * 1.02, w * 0.5, gape * 0.42, TONGUE, 0, 0.012);
    g.restore();
    // The tongue hangs out on one side.
    const tx = h.side * w * 0.45, hang = (0.17 + open * 0.2) * k;
    path(g, () => { g.moveTo(tx - 0.06 * k, my + gape * 0.75); g.bezierCurveTo(tx - 0.09 * k, my + gape + hang, tx + 0.13 * k, my + gape + hang * 1.2, tx + 0.06 * k, my + gape * 0.7); }, TONGUE, 0.014);
    dribble(g, h, 0, my + gape * 0.95, w * 0.85, phase, 0.95, wet);
  }

  if (h.kind === "gob") {
    const w = 0.34 * k, tall = (0.17 + open * 0.17 + Math.sin(phase * 0.4) * 0.015) * k, my = 0.06 * k;
    hair(g, h, 0, -0.42 * k, phase);
    for (const [i, s] of [[0, -1], [1, 1]]) eye(g, s * 0.16 * k, -0.36 * k, 0.095 * k * h.eyes[i], drifts[i], full);
    g.strokeStyle = DARK;
    oval(g, 0, my, w, tall, THROAT, 0, 0.026);
    g.save(); g.beginPath(); g.ellipse(0, my, w, tall, 0, 0, 7); g.clip();
    oval(g, 0, my + tall * 0.95, w * 0.6, tall * 0.55, TONGUE, 0, 0.012);
    oval(g, Math.sin(phase * 1.2) * 0.012, my - tall * 0.62, 0.025 * k, 0.07 * k, TONGUE, 0, 0.01);
    h.teeth.forEach(([long, tilt, isGone], i) => {
      if (isGone) return;
      for (const s of [-1, 1]) { g.save(); g.translate((i - 3) * w * 0.29, my + s * tall * Math.sqrt(Math.max(0, 1 - ((i - 3) * 0.29) ** 2))); g.rotate(tilt * s); path(g, () => g.rect(-w * 0.12, s > 0 ? -0.09 * k * long : 0, w * 0.24, 0.09 * k * long), i % 3 ? "#fff3cf" : "#f1d98a", 0.012); g.restore(); }
    });
    g.restore();
    dribble(g, h, 0, my + tall * 0.95, w * 0.6, phase, 0.8, wet);
  }

  if (h.kind === "balloon") {
    const f = h.full;
    hair(g, h, 0, -f * 1.12, phase);
    for (const s of [-1, 1]) {
      eye(g, s * f * 0.62, -f * 0.42, 0.12 * k * h.eyes[s > 0 ? 1 : 0], [s * 0.8, -0.3], full, 0.3);
      g.strokeStyle = darken(ink, 0.4); g.lineWidth = 0.012; g.beginPath(); g.arc(s * f * 1.05, f * 0.35, f * 0.34, s > 0 ? -0.9 : 2.2, s > 0 ? 1 : 4.1); g.stroke();
    }
    g.strokeStyle = DARK;
    oval(g, 0, f * 0.42, (0.085 + open * 0.02) * k, (0.075 + open * 0.05) * k, "#d3203f", 0, 0.016);
    oval(g, 0, f * 0.42, (0.03 + open * 0.035) * k, (0.02 + open * 0.06) * k, THROAT, 0, 0);
    dribble(g, { drops: h.drops.slice(0, 5) }, 0, -f * 0.2, f * 1.2, phase, 0.6, wet);
  }
  g.restore();
}
