// The weird look. It only changes and adds to a normal creature, so without it nothing differs.
// Every feature comes from one syllable, so children inherit these too.
import { hash, rng } from "./creature.js";

const DARK = "#14141c", PAPER = "#fbfcf8", SKIN = "#f3a9a0", LIPS = "#d3203f", TONGUE = "#ec6f8b";
const SOCKS = ["#d3203f", "#1d31a8", "#0b7a55", "#e08a00"];
const GAITS = ["hop", "roll", "backwards", "upright", "accordion", "wobble"];

export function makeWeird(c, parts) {
  const from = (gene, salt) => { const r = rng(hash(gene) + salt); return { r, pick: (...list) => list[Math.floor(r() * list.length)] }; };
  const oldHead = c.segments[0].y;
  let y = 0;
  c.segments.forEach((s, i) => {
    const { r, pick } = from(parts[i], 77);
    s.girth *= i ? pick(0.5, 0.75, 1, 1.5, 1.8) : pick(0.8, 1, 1.3, 1.6);
    s.girth = Math.min(0.42, s.girth);
    if (!s.limbs.length || (s.limbs.every((l) => l.kind === "fringe") && r() < 0.6)) s.limbs.push({ kind: "leg", angle: r() * 0.9, length: 0.4 + r() * 0.3, bend: 0, width: 0.035, lag: r(), extra: r() });
    for (const l of s.limbs) { l.sides = pick([1.7, 0.5], [0.5, 1.7], [1.25, 1.25], [1, 1], [1.5, 0.9]); l.end = pick("shoe", "shoe", "eye", "hand", "hand", "none"); l.sock = pick(...SOCKS); }
    s.belly = i ? pick("none", "navel", "eye", "mouth", "hair", "navel") : "none";
    s.y = y;
    y += pick(0.17, 0.24, 0.3, 0.55);
  });
  const middle = y / 2 - 0.1, squeeze = Math.min(1, 1.7 / y);
  for (const s of c.segments) s.y = (s.y - middle) * squeeze;
  const head = c.segments[0], { r, pick } = from(parts[0], 99);
  for (const e of c.eyes) {
    e.y += head.y - oldHead;
    e.size = Math.min(0.27, Math.max(0.045, e.size * pick(0.6, 1, 1, 1.5, 1.9)));
    e.drift = [(r() - 0.5) * 1.3, (r() - 0.5) * 0.9]; e.lid = pick(0, 0, 0.35, 0.5); e.lashes = r() < 0.3;
  }
  const m = from(parts[Math.min(1, parts.length - 1)], 55), t = from(parts.at(-1), 33);
  return Object.assign(c, {
    weird: true, extent: 1.7, gait: t.pick(...GAITS),
    hair: pick("tuft", "three", "comb", "curls", "none"), brow: pick("one", "angry", "worried", "none"), nose: pick("droop", "potato", "pig", "none"), ears: r() < 0.35,
    mouth: { ...c.mouth, kind: m.pick("lips", "teeth", "tongue", "buck", "tiny"), width: 0.1 + m.r() * 0.13 },
  });
}

const oval = (g, x, y, rx, ry, fill, turn = 0) => { g.beginPath(); g.ellipse(x, y, Math.max(0.001, rx), Math.max(0.001, ry), turn, 0, 7); g.fillStyle = fill; g.fill(); g.stroke(); };
const curve = (g, ...points) => { const [x, y, ...rest] = points; g.beginPath(); g.moveTo(x, y); if (rest.length === 2) g.lineTo(...rest); else if (rest.length === 4) g.quadraticCurveTo(...rest); else g.bezierCurveTo(...rest); g.stroke(); };

function eye(g, x, y, r, { pupil = 0.4, drift = [0, 0], lid = 0, lashes }, { look, pop = 0, blink = 0 }, ink) {
  r *= 1 + pop * 0.3;
  g.strokeStyle = DARK; g.lineWidth = 0.016;
  oval(g, x, y, r, r, PAPER);
  const p = r * pupil * (1 - pop * 0.3), reach = (r - p) * 0.8, dx = look[0] * 0.6 + drift[0], dy = look[1] * 0.6 + drift[1], far = Math.max(1, Math.hypot(dx, dy));
  g.fillStyle = DARK; g.beginPath(); g.arc(x + dx / far * reach, y + dy / far * reach, p, 0, 7); g.fill();
  const shut = blink > 0.5 ? 1 : lid * (1 - pop * 0.8);
  if (shut > 0.03) { const a = Math.asin(Math.min(1, Math.max(-1, 1 - 2 * shut))); g.beginPath(); g.arc(x, y, r, Math.PI + a, -a); g.closePath(); g.fillStyle = `rgb(${ink.join(" ")})`; g.fill(); g.stroke(); }
  if (lashes) for (const a of [-2.3, -1.9, -1.55, -1.2, -0.85]) curve(g, x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(a) * r * 1.45, y + Math.sin(a) * r * 1.45);
}

function mouth(g, x, y, w, kind, open, tilt = 0) {
  g.save(); g.translate(x, y); g.rotate(tilt);
  g.strokeStyle = DARK; g.lineWidth = 0.016;
  const h = 0.022 + open * 0.13;
  if (kind === "lips") { oval(g, 0, 0, w * 1.1, h + 0.05, LIPS); oval(g, 0, 0, w * 0.72, h * 0.8, "#4a0a18"); curve(g, -0.035, -h - 0.052, 0, -h - 0.025, 0.035, -h - 0.052); }
  else if (kind === "tiny") oval(g, 0, 0, 0.03 + open * 0.05, 0.02 + open * 0.09, "#4a0a18");
  else {
    oval(g, 0, 0, w, h + 0.018, "#4a0a18");
    if (kind === "teeth") { g.fillStyle = "#fff3cf"; for (let i = -3; i < 3; i++) { g.beginPath(); g.rect(i * w * 0.27, -h - 0.012, w * 0.24, 0.05 + (i & 1) * 0.03); g.fill(); g.stroke(); } }
    if (kind === "buck") { g.fillStyle = PAPER; for (const s of [-1, 0]) { g.beginPath(); g.roundRect(s * 0.062, -h * 0.4, 0.06, 0.12, 0.012); g.fill(); g.stroke(); } }
    if (kind === "tongue") { const long = 0.17 + open * 0.16; g.beginPath(); g.moveTo(-0.05, h * 0.3); g.bezierCurveTo(-0.07, long, 0.11, long * 1.35, 0.05, h * 0.3); g.fillStyle = TONGUE; g.fill(); g.stroke(); curve(g, 0, h * 0.5, 0.012, long * 0.7); }
  }
  g.restore();
}

function shoe(g, side, sock) {
  g.strokeStyle = DARK; g.lineWidth = 0.014;
  for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? PAPER : sock; g.fillRect(-0.034, -0.13 + i * 0.034, 0.068, 0.035); }
  g.strokeRect(-0.034, -0.13, 0.068, 0.136);
  g.beginPath(); g.moveTo(-side * 0.05, 0); g.lineTo(side * 0.045, 0); g.quadraticCurveTo(side * 0.17, 0.012, side * 0.16, 0.075); g.lineTo(-side * 0.05, 0.075); g.closePath(); g.fillStyle = DARK; g.fill();
  g.strokeStyle = PAPER; g.lineWidth = 0.009; curve(g, side * 0.02, 0.02, side * 0.06, 0.03);
}

function hand(g, side) {
  g.strokeStyle = DARK; g.lineWidth = 0.034; g.lineCap = "round";
  const fingers = [[-0.5, 0.1], [-0.17, 0.125], [0.15, 0.12], [0.48, 0.095], [1.35 * side, 0.08]];
  for (const [color, width] of [[DARK, 0.05], [SKIN, 0.027]]) {
    g.strokeStyle = color; g.lineWidth = width;
    for (const [a, l] of fingers) curve(g, 0.03, 0, 0.03 + Math.cos(a) * l, Math.sin(a) * l);
    g.beginPath(); g.arc(0.02, 0, width === 0.05 ? 0.056 : 0.044, 0, 7); g.fillStyle = color; g.fill();
  }
}

export function drawWeird(g, c, pose, tips, sway) {
  const full = { look: [0, 0], open: 0, ...pose }, { open, phase } = full, [ink] = c.inks;
  g.lineCap = g.lineJoin = "round";

  for (const { x, y, angle, side, limb } of tips) {
    if (limb.end === "none") continue;
    g.save(); g.translate(x, y);
    if (limb.end === "shoe") { g.rotate(Math.sin(phase + side) * 0.15); g.translate(0, 0.02); shoe(g, side, limb.sock); }
    else if (limb.end === "hand") { g.rotate(angle + Math.sin(phase * 1.4 + side) * 0.3); hand(g, side); }
    else eye(g, 0, 0, 0.085, { pupil: 0.45 }, full, ink);
    g.restore();
  }

  c.segments.forEach((s, i) => {
    const x = sway(i), { belly, y, girth } = s;
    g.strokeStyle = DARK; g.lineWidth = 0.016;
    if (belly === "navel") { g.strokeStyle = PAPER; curve(g, x - 0.022, y - 0.022, x + 0.022, y + 0.022); curve(g, x + 0.022, y - 0.022, x - 0.022, y + 0.022); }
    if (belly === "eye") eye(g, x, y, Math.min(0.13, girth * 0.65), { pupil: 0.5, lid: 0.3 }, full, ink);
    if (belly === "mouth") mouth(g, x, y, Math.min(0.13, girth * 0.7), "teeth", open);
    if (belly === "hair") for (let k = -3; k <= 3; k++) { g.strokeStyle = DARK; g.lineWidth = 0.01; curve(g, x + k * 0.03, y - 0.02, x + k * 0.04 + 0.02, y + 0.03, x + k * 0.034, y + 0.075); }
  });

  const head = c.segments[0], x = sway(0), top = head.y - head.girth * 1.05;
  g.save(); g.translate(x, 0);
  g.strokeStyle = DARK; g.lineWidth = 0.016;
  if (c.ears) for (const s of [-1, 1]) { oval(g, s * head.girth * 1.3, head.y, 0.075, 0.11, SKIN, s * 0.3); curve(g, s * head.girth * 1.27, head.y - 0.05, s * (head.girth * 1.3 + 0.05), head.y, s * head.girth * 1.27, head.y + 0.04); }
  g.lineWidth = 0.018;
  const flap = Math.sin(phase * 0.8) * 0.03;
  if (c.hair === "three") for (const k of [-1, 0, 1]) curve(g, k * 0.05, top + 0.05, k * 0.09 + flap, top - 0.1, k * 0.17 + flap, top - 0.17);
  if (c.hair === "tuft") for (let k = -5; k <= 5; k++) curve(g, k * 0.018, top + 0.05, k * 0.035 + flap, top - 0.09, k * 0.05 + flap * 2, top - 0.15 - (k & 1) * 0.05);
  if (c.hair === "comb") for (let k = 0; k < 6; k++) curve(g, -head.girth * 0.85, top + 0.14 + k * 0.012, -0.05, top - 0.1 - k * 0.012 + flap, head.girth * 0.95, top + 0.1 + k * 0.016);
  if (c.hair === "curls") for (let k = -3; k <= 3; k++) { g.beginPath(); g.arc(k * head.girth * 0.3, top + 0.02 + k * k * 0.012, 0.05, 0, 7); g.fillStyle = DARK; g.fill(); }

  for (const e of c.eyes) eye(g, e.x, e.y, e.size, e, full, ink);
  const flat = c.eyes.filter((e) => !e.stalk), above = flat.length ? Math.min(...flat.map((e) => e.y - e.size)) - 0.035 : head.y - 0.13;
  const wide = Math.max(0.11, ...flat.map((e) => Math.abs(e.x) + e.size * 0.7)), up = -(full.pop ?? 0) * 0.05;
  g.strokeStyle = DARK; g.lineWidth = 0.042;
  if (c.brow === "one") curve(g, -wide, above + up + 0.02, 0, above + up - 0.05, wide, above + up + 0.02);
  if (c.brow === "angry" || c.brow === "worried") for (const s of [-1, 1]) { const k = c.brow === "angry" ? 1 : -1; curve(g, s * 0.035, above + up + 0.03 * k, s * wide, above + up - 0.04 * k); }

  const low = flat.length ? Math.max(...flat.map((e) => e.y + e.size * 0.75)) : head.y - 0.06;
  g.strokeStyle = DARK; g.lineWidth = 0.016;
  let under = low + 0.07;
  if (c.nose === "droop") { const long = 0.2 + open * 0.04; g.beginPath(); g.moveTo(-0.025, low - 0.06); g.bezierCurveTo(-0.05, low + long * 0.6, -0.1 + flap, low + long, flap, low + long); g.bezierCurveTo(0.1 + flap, low + long, 0.05, low + long * 0.6, 0.025, low - 0.06); g.fillStyle = SKIN; g.fill(); g.stroke(); under = low + long + 0.055; }
  if (c.nose === "potato") { oval(g, 0, low + 0.03, 0.085, 0.07, SKIN); under = low + 0.17; }
  if (c.nose === "pig") { oval(g, 0, low + 0.03, 0.09, 0.062, SKIN); g.fillStyle = DARK; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.032, low + 0.03, 0.013, 0.025, 0, 0, 7); g.fill(); } under = low + 0.16; }
  mouth(g, 0, under, c.mouth.width, c.mouth.kind, open, c.mouth.tilt * 0.4);
  g.restore();
}
