// What the night does to everyone, a bit like in Knight Lore. By day a creature looks the way its word grew it.
// At night it has burning eyes, fangs, a few wild hairs, longer and sharper limbs, and one mutation, which the word picks.
// A mutant ze Spychowa has two of them, and keeps them by day.
import { fate } from "./sha256.js";

const DARK = "#14141c", BONE = "#fff6dc";
const EXTRAS = ["horns", "ears", "wings", "third"];
const GLOWS = [[255, 214, 40], [255, 120, 30], [255, 70, 60], [255, 236, 120]], TOXIC = [150, 255, 60];
const css = (c, alpha = 1) => `rgb(${c.join(" ")} / ${alpha})`, darken = (ink, k) => ink.map((v) => Math.round(v * (1 - k)));

/** The night side of a word. It is the same for everyone. */
function monster(c, isMutant) {
  const key = isMutant ? "mutant" : "monster";
  if (c[key]) return c[key];
  const luck = fate(`noc ${c.word}`), left = [...EXTRAS], glow = GLOWS[Math.floor(luck() * GLOWS.length)];
  const extras = Array.from({ length: isMutant ? 2 : 1 }, () => left.splice(Math.floor(luck() * left.length), 1)[0]);
  return (c[key] = { extras, glow: isMutant ? TOXIC : glow, long: 0.8 + luck() * 0.5, bend: luck() - 0.5, hairs: Array.from({ length: 5 + Math.floor(luck() * 3) }, () => [luck(), luck(), luck()]) });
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

/** Draws the mutations on a finished creature. */
export function mutate(c, N, unit, pose, hx) {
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
  // A few hairs that no comb has ever touched.
  g.lineWidth = 0.014;
  m.hairs.forEach(([turn, length, kink], i, all) => {
    const across = (i + 0.2 + turn * 0.6) / all.length - 0.5, x = s.x + across * s.r * 1.3, y = s.y - s.r * (0.95 - across ** 2 * 1.4) + 0.05, long = 0.16 + length * 0.2, lean = across * 0.4 + Math.sin(phase * 0.6 + i * 2) * 0.03, bend = (kink - 0.5) * 0.3;
    g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + bend, y - long * 0.4, x + lean - bend, y - long * 0.7, x + lean + bend * 0.4, y - long); g.stroke();
  });
  if (has("wings")) for (const side of [-1, 1]) {
    const y = c.animal ? (c.animal.belly?.[1] ?? 0.15) - 0.2 : Math.min(0.1, s.y + s.r + 0.1), up = Math.sin(phase * 0.45) * 0.14, p = (x, dy) => [side * x, y + dy - up * x * 1.4];
    g.beginPath(); g.moveTo(...p(0.05, 0)); g.quadraticCurveTo(...p(0.35, -0.5), ...p(0.62, -0.46)); g.quadraticCurveTo(...p(0.95, -0.36), ...p(1.08, 0.12));
    g.quadraticCurveTo(...p(0.86, -0.02), ...p(0.76, 0.2)); g.quadraticCurveTo(...p(0.6, 0.02), ...p(0.46, 0.24)); g.quadraticCurveTo(...p(0.32, 0.08), ...p(0.05, 0.22)); shape(css(darken(c.inks[1], 0.45)));
  }
  g.globalCompositeOperation = "source-over";
  if (has("third")) { const r = Math.max(0.06, s.r * 0.26), low = c.eyes.filter((e) => !e.stalk), y = low.length ? Math.min(...low.map((e) => e.y - e.size)) - r : s.y - s.r * (c.weird ? 1.25 : 0.72); nightEye(g, s.x, y, r, s.x + Math.sin(phase * 0.3) * 0.08, y, m.glow); }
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
