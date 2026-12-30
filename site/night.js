// What the night does to everyone, a bit like in Knight Lore. By day a creature looks the way its word grew it.
// At night it has fur, fangs, burning eyes and one more mutation, which the word picks. A mutant ze Spychowa has three of them, and keeps them by day.
import { fate } from "./sha256.js";

const DARK = "#14141c", BONE = "#fff6dc";
const EXTRAS = ["horns", "ears", "wings", "third", "tentacles"];
const GLOWS = [[255, 214, 40], [255, 120, 30], [255, 70, 60], [255, 236, 120]], TOXIC = [150, 255, 60];
const css = (c, alpha = 1) => `rgb(${c.join(" ")} / ${alpha})`, darken = (ink, k) => ink.map((v) => Math.round(v * (1 - k)));

/** The night side of a word. It is the same for everyone. */
function monster(c, isMutant) {
  const key = isMutant ? "mutant" : "monster";
  if (c[key]) return c[key];
  const luck = fate(`noc ${c.word}`), left = [...EXTRAS], glow = GLOWS[Math.floor(luck() * GLOWS.length)];
  const extras = Array.from({ length: isMutant ? 3 : 1 }, () => left.splice(Math.floor(luck() * left.length), 1)[0]);
  return (c[key] = { extras, glow: isMutant ? TOXIC : glow, long: 0.8 + luck() * 0.5, bend: luck() - 0.5, fur: Array.from({ length: 72 }, () => [luck(), luck()]) });
}
export const glowOf = (c, isMutant) => monster(c, isMutant).glow;

/** An eye that burns, with the slit of a cat. */
export function nightEye(g, x, y, r, px, py, glow) {
  r *= 1.12;
  const halo = g.createRadialGradient(x, y, r * 0.6, x, y, r * 2);
  halo.addColorStop(0, css(glow, 0.6)); halo.addColorStop(1, css(glow, 0));
  g.fillStyle = halo; g.beginPath(); g.arc(x, y, r * 2, 0, 7); g.fill();
  const ball = g.createRadialGradient(x, y, 0, x, y, r);
  ball.addColorStop(0, "#fffbe0"); ball.addColorStop(0.55, css(glow)); ball.addColorStop(1, css(darken(glow, 0.45)));
  g.fillStyle = ball; g.strokeStyle = DARK; g.lineWidth = Math.max(0.012, r * 0.12); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
  g.fillStyle = DARK; g.beginPath(); g.ellipse(x + (px - x) * 0.6, y + (py - y) * 0.6, r * 0.15, r * 0.72, 0, 0, 7); g.fill();
}

/** Where the head and the mouth are. The three looks keep them in different places. */
function skullOf(c, hx) {
  if (c.animal) { const [x, y, k] = c.animal.head; return { x, y, r: 0.36 * k, mx: x, my: y + 0.27 * k, wide: 0.15 * k }; }
  if (c.weird) {
    const h = c.head, k = h.size, [mx, my, wide] = { snout: [0, 0.42, 0.08], trunk: [-h.side * 0.12, 0.17, 0.08], frog: [0, 0.03, 0.34], gob: [0, -0.06, 0.24], balloon: [0, 0.2, 0.09] }[h.kind];
    return { x: hx, y: h.y, r: (h.kind === "trunk" ? 0.28 : 0.4) * k, mx: hx + mx * k, my: h.y + my * k, wide: wide * k };
  }
  const head = c.segments[0], lowest = Math.max(...c.eyes.filter((e) => !e.stalk).map((e) => e.y + e.size), head.y - 0.04);
  return { x: hx, y: head.y, r: head.girth, mx: hx, my: lowest + 0.075, wide: Math.min(0.13, c.mouth.width) };
}

/** Draws the mutations on a finished creature. `isInk(x, y)` tells whether the body is there, in pixels. */
export function mutate(c, N, unit, pose, isInk, hx) {
  const m = monster(c, pose.isMutant), g = c.canvas.getContext("2d"), { phase = 0, open = 0 } = pose, s = skullOf(c, hx), has = (one) => m.extras.includes(one), pelt = css(darken(c.inks[0], 0.5));
  g.save(); g.translate(N / 2, N / 2); g.scale(unit, unit); g.lineCap = g.lineJoin = "round"; g.strokeStyle = DARK;
  // Everything here goes behind the body, so the line comes first and the colour goes under it.
  g.globalCompositeOperation = "destination-over";
  const shape = (color, line = 0.018) => { g.lineWidth = line; g.stroke(); g.fillStyle = color; g.fill(); };
  if (has("ears")) for (const side of [-1, 1]) {
    const x = s.x + side * s.r * 0.62, y = s.y - s.r * 0.5, twitch = Math.sin(phase * 0.7 + side) * 0.02, tip = [x + side * s.r * 0.45 + twitch, y - s.r * 1.25 * m.long];
    g.beginPath(); g.moveTo(x - side * s.r * 0.1, y); g.lineTo(tip[0] - side * 0.03, tip[1] + 0.09); g.lineTo(x + side * s.r * 0.3, y); g.fillStyle = "#e58a9a"; g.fill();
    g.beginPath(); g.moveTo(x - side * s.r * 0.36, y); g.quadraticCurveTo(x - side * s.r * 0.1, y - s.r * 0.8, ...tip); g.quadraticCurveTo(x + side * s.r * 0.72, y - s.r * 0.4, x + side * s.r * 0.5, y + s.r * 0.2); shape(pelt);
  }
  if (has("horns")) for (const side of [-1, 1]) {
    const x = s.x + side * s.r * 0.5, y = s.y - s.r * 0.6, long = 0.36 * m.long;
    g.beginPath(); g.moveTo(x - side * 0.05, y); g.bezierCurveTo(x + side * long * 0.3, y - long * 0.35, x + side * long * 0.95, y - long * 0.3, x + side * long * (0.7 + m.bend * 0.6), y - long * 1.15); g.bezierCurveTo(x + side * long * 1.35, y - long * 0.4, x + side * long * 0.7, y + 0.06, x + side * 0.08, y + 0.08); shape(BONE);
  }
  // The fur stands on end around the body, and an animal has a mane as well.
  g.beginPath();
  const hair = (x, y, angle, long) => {
    const ax = Math.cos(angle), ay = Math.sin(angle);
    g.moveTo(x - ay * 0.035 - ax * 0.03, y + ax * 0.035 - ay * 0.03); g.lineTo(x + ax * long, y + ay * long + long * 0.25); g.lineTo(x + ay * 0.035 - ax * 0.03, y - ax * 0.035 - ay * 0.03);
  };
  const heart = c.animal ? c.animal.belly ?? [0, 0.15] : [0, 0], far = N * 0.48;
  m.fur.forEach(([turn, length], i) => {
    const angle = (i + turn * 0.8) / m.fur.length * Math.PI * 2, ax = Math.cos(angle), ay = Math.sin(angle), cx = N / 2 + heart[0] * unit, cy = N / 2 + heart[1] * unit;
    for (let d = far; d > 4; d -= 2) if (isInk(cx + ax * d | 0, cy + ay * d | 0)) { hair((cx + ax * d) / unit - N / 2 / unit, (cy + ay * d) / unit - N / 2 / unit, angle + Math.sin(phase * 0.6 + i) * 0.12, 0.05 + length * 0.1); break; }
    if (c.animal && i % 2) hair(s.x + ax * s.r * 0.95, s.y + ay * s.r * 0.95, angle, 0.09 + length * 0.12);
  });
  shape(pelt, 0.014);
  if (has("tentacles")) for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1, x = side * (0.06 + (i >> 1) * 0.06), y = 0.25 + (i >> 1) * 0.08, wave = Math.sin(phase * 0.5 + i * 1.7) * 0.16, tip = [side * (0.55 + (i >> 1) * 0.18), y - 0.35 + (i >> 1) * 0.36 + wave];
    g.beginPath(); g.moveTo(x, y - 0.06); g.bezierCurveTo(x + side * 0.25, y + 0.3, side * 0.5, y - 0.4 + wave, ...tip); g.bezierCurveTo(side * 0.6, y - 0.18 + wave, x + side * 0.3, y + 0.5, x, y + 0.08); shape(css(darken(c.inks[1], 0.3)), 0.016);
  }
  if (has("wings")) for (const side of [-1, 1]) {
    const y = c.animal ? heart[1] - 0.2 : Math.min(0.1, s.y + s.r + 0.1), up = Math.sin(phase * 0.45) * 0.14, p = (x, dy) => [side * x, y + dy - up * x * 1.4];
    g.beginPath(); g.moveTo(...p(0.05, 0)); g.quadraticCurveTo(...p(0.35, -0.5), ...p(0.62, -0.46)); g.quadraticCurveTo(...p(0.95, -0.36), ...p(1.08, 0.12));
    g.quadraticCurveTo(...p(0.86, -0.02), ...p(0.76, 0.2)); g.quadraticCurveTo(...p(0.6, 0.02), ...p(0.46, 0.24)); g.quadraticCurveTo(...p(0.32, 0.08), ...p(0.05, 0.22)); shape(css(darken(c.inks[1], 0.45)));
  }
  g.globalCompositeOperation = "source-over";
  if (has("third")) { const y = s.y - s.r * (c.weird ? 0.98 : 0.72); nightEye(g, s.x, y, Math.max(0.06, s.r * 0.26), s.x + Math.sin(phase * 0.3) * 0.08, y, m.glow); }
  for (const side of [-1, 1]) {
    const x = s.mx + side * s.wide, long = (0.13 + open * 0.05) * m.long * (side > 0 ? 1 : 0.85);
    g.beginPath(); g.moveTo(x - 0.036, s.my); g.quadraticCurveTo(x - 0.02, s.my + long * 0.7, x - side * 0.012, s.my + long); g.quadraticCurveTo(x + 0.034, s.my + long * 0.6, x + 0.036, s.my); g.closePath(); g.fillStyle = BONE; g.fill(); g.lineWidth = 0.012; g.stroke();
  }
  g.restore();
}

/** Paints one tile of stars and gives its address. */
export function starTile(count) {
  const tile = document.createElement("canvas"), g = tile.getContext("2d"), size = 420; tile.width = tile.height = size * 2; g.scale(2, 2);
  for (let i = 0; i < count; i++) {
    const r = 0.35 + Math.random() ** 3 * 1.15, x = 3 + Math.random() * (size - 6), y = 3 + Math.random() * (size - 6);
    g.fillStyle = ["#ffffff", "#fff3c4", "#cfdcff"][i % 3]; g.globalAlpha = 0.55 + Math.random() * 0.45; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    if (r > 1.25) { g.strokeStyle = g.fillStyle; g.lineWidth = 0.5; g.beginPath(); g.moveTo(x - r * 2.6, y); g.lineTo(x + r * 2.6, y); g.moveTo(x, y - r * 2.6); g.lineTo(x, y + r * 2.6); g.stroke(); }
  }
  return `url(${tile.toDataURL()})`;
}
