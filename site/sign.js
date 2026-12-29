// The word on a board that the animal holds above its head, like the girl who announces the round at a boxing match.
import { SPOTS } from "./props.js";
import { person, lastName } from "./names.js";

const DARK = "#14141c", CREAM = "#fffaf0", GOLD = "#d9a531";
const css = (c) => `rgb(${c.join(" ")})`;
const FONT = '"Playpen Sans", sans-serif';
// How far ears, horns and hats stick out above the middle of the head.
const EARS = { horse: 0.62, pig: 0.5, cow: 0.68, sheep: 0.5, goat: 0.68, rooster: 0.6, duck: 0.54, bulldog: 0.5, rabbit: 0.7, moose: 0.72, camel: 0.52, croc: 0.44, hippo: 0.48 };
const HATS = { pot: 0.26, mohair: 0.25, curlers: 0.24, bobble: 0.43, cone: 0.46, colander: 0.33, hen: 0.35, plunger: 0.5, egg: 0.17, cutlet: 0.28, briefs: 0.2 };

/** The animal's height above and below its middle, in its own units. */
export function reach({ animal: a }) {
  const [, y, k] = a.head, kind = a.face.animal, hat = a.worn?.hat;
  return { top: -y + Math.max(EARS[kind], hat ? -SPOTS[kind][3] + HATS[hat] : 0) * k + 0.03, foot: Math.max(...a.hips.map((h) => h[1])) + a.legs + 0.15 };
}

const ruler = document.createElement("canvas").getContext("2d");
const FIRST = 0.54; // the size of the first name next to the last one
/** The size of a board for the font size of its last name. The first name stands above it. */
export function boardSize(word, font) {
  ruler.font = `700 100px ${FONT}`; const last = ruler.measureText(lastName(word)).width;
  ruler.font = `300 100px ${FONT}`; const first = ruler.measureText(person(word).first).width * FIRST;
  return { w: Math.max(last, first) * font / 100 + font * 1.25, h: font * 2.2 };
}

function star(g, x, y, r, color) {
  g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.closePath(); g.fillStyle = color; g.fill();
}
const tile = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

/** The board stands on (0, 0). */
function board(g, word, font, [ink, ink2]) {
  const { w, h } = boardSize(word, font), rim = font * 0.15, x = -w / 2, y = -h;
  tile(g, x + 4, y + 6, w, h, font * 0.24); g.fillStyle = "rgb(20 20 28 / .16)"; g.fill();
  tile(g, x, y, w, h, font * 0.24); g.fillStyle = css(ink); g.fill(); g.lineWidth = Math.max(2, font * 0.05); g.strokeStyle = DARK; g.stroke();
  tile(g, x + rim, y + rim, w - rim * 2, h - rim * 2, font * 0.13); g.fillStyle = CREAM; g.fill(); g.lineWidth = Math.max(1.5, font * 0.03); g.stroke();
  tile(g, x + rim * 1.65, y + rim * 1.65, w - rim * 3.3, h - rim * 3.3, font * 0.08); g.lineWidth = Math.max(1, font * 0.025); g.strokeStyle = GOLD; g.stroke();
  for (const sx of [-1, 1]) for (const sy of [y + rim * 1.65, -rim * 1.65]) { g.beginPath(); g.arc(sx * (w / 2 - rim * 1.65), sy, font * 0.12, 0, 7); g.fillStyle = CREAM; g.fill(); star(g, sx * (w / 2 - rim * 1.75), sy, font * 0.1, GOLD); }
  g.font = `700 ${font}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "alphabetic";
  g.fillStyle = `rgb(${ink2.join(" ")} / .45)`; g.fillText(lastName(word), font * 0.045, -font * 0.44);
  g.fillStyle = DARK; g.fillText(lastName(word), 0, -font * 0.485);
  g.font = `300 ${font * FIRST}px ${FONT}`; g.fillText(person(word).first, 0, y + font * 0.76);
}

/** Where the hands are, in page pixels around the animal's middle. The board turns around the middle of its bottom edge. */
function grips(a, s) {
  const { w } = boardSize(s.word, s.font), gx = Math.max(Math.min(w * 0.4, 0.8 * s.unit), Math.min(w * 0.46, 0.6 * s.unit)), foot = -s.top * s.unit;
  return [-1, 1].map((side) => [side * gx * Math.cos(s.turn), foot + side * gx * Math.sin(s.turn), side]);
}
/** A hand that carries shopping cannot help. */
const isBusy = (a, side, facing) => a.bag && a.arms && a.armKind !== "none" && a.armKind !== "wing" && side === facing;

/** Arms or a post. They go behind the animal. s: word, font, unit (pixels), top, turn, facing. */
export function drawHolder(g, c, s) {
  const a = c.animal, u = s.unit;
  g.lineCap = g.lineJoin = "round";
  if (!a.arms) {
    const x = -0.12 * s.facing * u, foot = -s.top * u;
    for (const [w, color] of [[0.105, DARK], [0.07, "#d9a45b"]]) { g.lineWidth = w * u; g.strokeStyle = color; g.beginPath(); g.moveTo(x, 0.05 * u); g.lineTo(x * 0.4, foot - 4); g.stroke(); }
    return;
  }
  const [ax, ay] = a.arms, w = a.armKind === "tiny" ? 0.05 : 0.068;
  for (const [x, y, side] of grips(a, s)) {
    if (isBusy(a, side, s.facing)) continue;
    const sx = side * ax * 0.8 * u, sy = ay * u, out = side * (Math.max(Math.abs(x), ax * u) + 0.16 * u);
    for (const [line, color] of [[w + 0.036, DARK], [w, css(a.leg)]]) { g.lineWidth = line * u; g.strokeStyle = color; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(out, sy + 0.02 * u, out, (sy + y) / 2); g.quadraticCurveTo(out, y + 0.15 * u, x, y); g.stroke(); }
  }
}

/** The board and the fingers around it. They go in front. */
export function drawBoard(g, c, s) {
  const a = c.animal, u = s.unit;
  g.save(); g.translate(0, -s.top * u); g.rotate(s.turn); g.scale(s.hold, s.hold); board(g, s.word, s.font, c.inks); g.restore();
  if (!a.arms || s.hold < 0.5) return;
  const skin = a.armKind === "hand" || a.armKind === "tiny" ? "#f3b8a2" : css(a.leg);
  for (const [x, y, side] of grips(a, s)) {
    if (isBusy(a, side, s.facing)) continue;
    g.save(); g.translate(x, y); g.rotate(s.turn); g.lineCap = "round";
    for (const [line, color] of [[0.085, DARK], [0.053, skin]]) { g.lineWidth = line * u; g.strokeStyle = color; for (const i of [-1.5, -0.5, 0.5, 1.5]) { g.beginPath(); g.moveTo(i * 0.05 * u, 0.02 * u); g.lineTo(i * 0.056 * u, -0.075 * u); g.stroke(); } }
    g.restore();
  }
}
