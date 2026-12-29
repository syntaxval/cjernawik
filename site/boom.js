// A hairy hand, something that explodes, and what is left of the creature.
const DARK = "#14141c", SKIN = "#f3b28f";
const between = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const oval = (g, x, y, rx, ry, fill, width = 2.6) => { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, 7); g.fillStyle = fill; g.fill(); if (width) { g.lineWidth = width; g.strokeStyle = DARK; g.stroke(); } };
/** Thick lines with an outline, drawn as one shape. Each is a list of points. */
function tubes(g, lines, width, fill) {
  for (const [w, color] of [[width + 5, DARK], [width, fill]]) {
    g.lineWidth = w; g.strokeStyle = color;
    for (const [[x, y], ...rest] of lines) { g.beginPath(); g.moveTo(x, y); for (const [px, py] of rest) g.lineTo(px, py); g.stroke(); }
  }
}

const line = (g, points, width, color = DARK) => { g.lineWidth = width; g.strokeStyle = color; g.beginPath(); g.moveTo(...points[0]); for (const p of points.slice(1)) g.lineTo(...p); g.stroke(); };
const box = (g, x, y, w, h, r, fill, width = 2.6) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); g.lineWidth = width; g.strokeStyle = DARK; g.stroke(); };

/** A big hand with sausage fingers on a thin hairy arm. `hand`: x, y, turn, pose ("grip", "open" or "thumb"), side (-1 when it comes from the left) and the elbow's x and y. */
export function drawHand(g, { x, y, turn, pose, side, ex, ey }) {
  g.save(); g.lineCap = g.lineJoin = "round";
  // The arm is rubber. It bends outwards, and hairs stick out on both sides.
  const wx = x - Math.sin(turn) * 40, wy = y + Math.cos(turn) * 40, cx = ex + side * 60, cy = (ey + wy) / 2;
  const at = (t) => [(1 - t) ** 2 * ex + 2 * t * (1 - t) * cx + t * t * wx, (1 - t) ** 2 * ey + 2 * t * (1 - t) * cy + t * t * wy];
  for (let i = 1; i < 13; i++) { const t = 0.3 + i * 0.05, [ax, ay] = at(t), s = i % 2 ? 1 : -1; line(g, [[ax + s * 9, ay], [ax + s * (20 + (i * 7) % 6), ay - 7 + (i * 5) % 9]], 1.8); }
  for (const [w, color] of [[29, DARK], [23, SKIN]]) { g.lineWidth = w; g.strokeStyle = color; g.beginPath(); g.moveTo(ex, ey); g.quadraticCurveTo(cx, cy, wx, wy); g.stroke(); }
  // A rolled-up sailor sleeve.
  const [sx, sy] = at(0.3), [tx, ty] = at(0.36); g.save(); g.translate(sx, sy); g.rotate(Math.atan2(ty - sy, tx - sx) + Math.PI / 2);
  box(g, -30, 0, 60, 160, 8, "#fbfcf8"); g.fillStyle = "#1d31a8"; for (let i = 0; i < 5; i++) g.fillRect(-28.5, 24 + i * 27, 57, 12); box(g, -35, -5, 70, 19, 9, "#fbfcf8"); g.restore();
  g.translate(x, y); g.rotate(turn); g.scale(-side * 1.35, 1.35);
  // The watch.
  box(g, -13, 24, 26, 8, 3, "#8a5a2b", 2); oval(g, 0, 28, 8, 8, "#ffe9ae", 2); line(g, [[0, 24], [0, 28], [3, 29]], 1.4);
  const nail = (nx, ny, a) => { g.save(); g.translate(nx, ny); g.rotate(a); box(g, -4, -5, 8, 8, 3, "#fbe3d2", 1.3); g.restore(); };
  if (pose === "open") {
    const fingers = [[-15, -6, -31, -29], [-6, -11, -11, -43], [5, -11, 10, -44], [15, -5, 31, -30]];
    tubes(g, [...fingers.map(([a, b, c, d]) => [[a, b], [(a + c) / 2 + 2, (b + d) / 2], [c, d]]), [[-15, 10], [-37, 6]]], 14, SKIN);
    for (const [a, b, c, d] of fingers) nail(c, d, Math.atan2(d - b, c - a) + Math.PI / 2);
  }
  if (pose === "thumb") { tubes(g, [[[-13, 0], [-16, -18], [-24, -34]]], 19, SKIN); nail(-24, -36, -0.45); }
  oval(g, 0, 5, 26, 24, SKIN);
  // The fingers lie across the palm, so that nobody takes it for a ruder sign.
  if (pose === "thumb") { tubes(g, [0, 1, 2, 3].map((i) => [[-3, 22 - i * 11], [23 - Math.abs(i - 1.5) * 2, 22 - i * 11]]), 9.5, SKIN); for (const i of [0, 1, 2, 3]) line(g, [[8, 26.5 - i * 11], [20, 26.5 - i * 11]], 1.6); }
  if (pose === "grip") {
    for (const i of [-1.5, -0.5, 0.5, 1.5]) tubes(g, [[[i * 13, -15 + Math.abs(i) * 4], [i * 12, 2]]], 11, SKIN);
    tubes(g, [[[-19, 14], [7, 12]]], 13, SKIN); nail(8, 12, Math.PI / 2);
  }
  // Hairy knuckles, and a plaster from the last accident.
  if (pose !== "thumb") for (const hx of [-9, -3, 4, 10]) line(g, [[hx, 10], [hx - 2, 4]], 1.3);
  g.save(); g.translate(pose === "thumb" ? -15 : 15, pose === "thumb" ? -13 : 15); g.rotate(pose === "thumb" ? 0.15 : -0.5); box(g, -11, -4, 22, 8, 4, "#f0c987", 1.4); g.fillStyle = "#d9a45b"; g.fillRect(-3, -3, 6, 6); g.restore();
  g.restore();
}

// What the hand throws. `star` and `smoke` are the colours of the blast, `says` what the page says after it.
export const WEAPONS = {
  dynamite: { star: ["#ffb000", "#fff3c4"], smoke: ["#e9e6dc", "#d3d2cd", "#b9bac0"], says: ["Bum!", "Bum! I po żarcie.", "Nieśmieszne? Bum!"] },
  grenade: { star: ["#f0752e", "#ffe9ae"], smoke: ["#d8d9c8", "#b7bca3", "#cfcabb"], says: ["Bum!", "Zostały same oczy."] },
  cannonball: { star: ["#e2502f", "#ffd98a"], smoke: ["#6d6f7a", "#8d8f99", "#b9bac0"], says: ["Ka-bum!", "Tego żartu już nie ma."] },
  atom: { star: ["#9be22d", "#f4ffc2"], smoke: ["#c9f07a", "#a5d84a", "#e3f8b0"], says: ["Promieniuje, ale nie humorem.", "Wyrosło mu|jej trzecie oko."], eyes: 3, isMushroom: true },
  pierog: { star: ["#f4dfae", "#fffaf0"], smoke: ["#fffaf0", "#f4e7c8", "#ead6a6"], says: ["Pieróg z niespodzianką.", "Smacznego!"] },
  sock: { star: ["#b7b24a", "#e8e5a0"], smoke: ["#c5c56a", "#a9ad4c", "#dcdc9a"], says: ["Tygodniowa skarpeta. Nikt nie przeżył.", "Co tak śmierdzi?"], isStinky: true },
};
export const pickWeapon = (not) => pick(Object.keys(WEAPONS).filter((kind) => kind !== not));

const ART = {
  dynamite(g, { fuse }) {
    for (const sx of [-14, 14, 0]) { box(g, sx - 9, -30, 18, 60, 5, "#d3203f"); g.fillStyle = "#f6b7a5"; g.fillRect(sx - 5, -25, 3, 48); }
    box(g, -25, -10, 50, 19, 3, "#ffe9ae");
    g.fillStyle = DARK; g.font = '800 15px "Playpen Sans", sans-serif'; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("BUM", 0, 1);
    return wick(g, 0, -30, fuse);
  },
  grenade(g, { fuse, isLit }) {
    box(g, -9, -35, 18, 14, 3, "#8f9aa6"); tubes(g, [[[6, -33], [21, -27], [26, -4]]], 5, "#8f9aa6");
    oval(g, 0, 0, 21, 26, isLit && Math.sin(fuse * 60) > 0 ? "#e2502f" : "#4d7a35");
    for (const i of [-0.4, 0.4]) { g.lineWidth = 1.8; g.beginPath(); g.moveTo(-19, i * 24); g.quadraticCurveTo(0, i * 24 + 5, 19, i * 24); g.moveTo(i * 20, -22); g.quadraticCurveTo(i * 30, 0, i * 20, 22); g.stroke(); }
    return isLit && [0, -38];
  },
  cannonball(g, { fuse }) {
    box(g, -8, -36, 16, 13, 3, "#4a4c57"); oval(g, 0, 0, 27, 27, "#2b2d38"); oval(g, -10, -11, 6, 4, "#8d8f99", 0);
    // A worried face. It knows.
    for (const s of [-1, 1]) { oval(g, s * 9, 0, 6, 7, "#fff", 0); oval(g, s * 8, 2, 2.6, 2.6, DARK, 0); line(g, [[s * 4, -9], [s * 14, -6]], 2.4, "#fff"); }
    g.lineWidth = 2.4; g.strokeStyle = "#fff"; g.beginPath(); g.arc(0, 19, 6, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); g.strokeStyle = DARK;
    return wick(g, 0, -36, fuse);
  },
  atom(g, { fuse, isLit }) {
    if (isLit) { g.save(); g.globalAlpha = 0.3 + 0.25 * Math.sin(fuse * 50); oval(g, 0, 0, 52, 52, "#b8f34a", 0); g.restore(); }
    g.fillStyle = "#8f9aa6"; g.beginPath(); g.moveTo(-9, -24); g.lineTo(-23, -44); g.lineTo(23, -44); g.lineTo(9, -24); g.closePath(); g.fill(); g.lineWidth = 2.6; g.stroke(); line(g, [[0, -26], [0, -43]], 2.4);
    oval(g, 0, 3, 23, 32, "#ffd21f"); oval(g, 0, 1, 15, 15, "#fff3c4", 2);
    for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * Math.PI * 2 / 3; g.fillStyle = DARK; g.beginPath(); g.moveTo(0, 1); g.arc(0, 1, 12.5, a + Math.PI - 0.5, a + Math.PI + 0.5); g.closePath(); g.fill(); }
    oval(g, 0, 1, 3.6, 3.6, DARK, 0);
  },
  pierog(g, { fuse }) {
    g.fillStyle = "#f7e6bd"; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-36, 12); g.bezierCurveTo(-32, -36, 32, -36, 36, 12);
    for (let i = 0; i < 7; i++) g.quadraticCurveTo(31 - i * 10.3, 25, 25.7 - i * 10.3, 13); // the crimped edge
    g.closePath(); g.fill(); g.stroke();
    for (const s of [-1, 1]) { oval(g, s * 9, -7, 3, 3.6, DARK, 0); oval(g, s * 17, 0, 4, 2.6, "#f0a08c", 0); }
    g.lineWidth = 2.2; g.beginPath(); g.arc(0, -4, 6, 0.3, Math.PI - 0.3); g.stroke();
    for (const [bx, by] of [[-19, -12], [4, -19], [20, -11]]) box(g, bx - 3, by - 2, 7, 5, 2, "#a8562a", 1.2);
    return wick(g, 0, -24, fuse);
  },
  sock(g) {
    g.fillStyle = "#e9e6dc"; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-15, -34); g.lineTo(11, -34); g.lineTo(11, 2); g.quadraticCurveTo(34, 6, 34, 18); g.quadraticCurveTo(33, 31, 14, 29); g.lineTo(-4, 27); g.quadraticCurveTo(-17, 24, -15, 6); g.closePath(); g.fill(); g.stroke();
    for (const y of [-27, -18]) line(g, [[-13, y], [9.5, y]], 4, "#d3203f");
    oval(g, 1, 10, 5, 4, "#c9c39a", 1.4); tubes(g, [[[29, 24], [36, 26]]], 7, SKIN); // the hole, and the toe that made it
    const now = performance.now() / 180;
    for (const [i, x] of [-22, 0, 22].entries()) { g.lineWidth = 3; g.strokeStyle = "#8fa22e"; g.beginPath(); for (let k = 0; k <= 8; k++) g.lineTo(x + Math.sin(k + now + i) * 4, -42 - k * 4); g.stroke(); }
    g.strokeStyle = DARK;
  },
};
/** The burning string. Returns where the spark is. */
function wick(g, x, y, fuse) {
  const long = 6 + 22 * fuse, tip = [x + long * 0.45, y - 1 - long];
  g.lineWidth = 3; g.strokeStyle = DARK; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - 7, y - long * 0.6, ...tip); g.stroke();
  return tip;
}
/** `kind` is one of WEAPONS. `fuse` goes from 1 to 0 as it burns. */
export function drawBomb(g, b) {
  g.save(); g.translate(b.x, b.y); g.rotate(b.turn); g.scale(1.15, 1.15); g.lineCap = g.lineJoin = "round"; g.strokeStyle = DARK;
  const spark = ART[b.kind](g, b);
  if (spark) star(g, ...spark, between(9, 17), 7, "#ffb000", 1.6);
  g.restore();
}
function star(g, x, y, r, points, fill, width, spread = 0.45) {
  g.beginPath(); for (let i = 0; i < points * 2; i++) { const a = i * Math.PI / points + r, k = i % 2 ? r * spread : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); }
  g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = width; g.strokeStyle = DARK; g.stroke();
}

// --- what is left ---
let remains = [], puffs = [], flash;

/** Cuts a round scrap with a singed edge out of a picture of the page. `dpr` is its pixels per page pixel. */
function scrap(shot, dpr, x, y, r) {
  const picture = document.createElement("canvas"), g = picture.getContext("2d"), wave = Math.random() * 7;
  picture.width = picture.height = Math.ceil(r * 2 * dpr); g.scale(dpr, dpr); g.translate(r, r);
  g.beginPath(); for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, k = r * (0.86 + 0.08 * Math.sin(a * 3 + wave) + 0.04 * Math.sin(a * 7)); g.lineTo(Math.cos(a) * k, Math.sin(a) * k); } g.closePath();
  g.save(); g.clip(); g.drawImage(shot, -x, -y, shot.width / dpr, shot.height / dpr); g.restore();
  g.globalCompositeOperation = "source-atop"; g.lineWidth = r * 0.22; g.strokeStyle = "rgb(60 34 20 / .55)"; g.stroke(); g.lineWidth = 3; g.strokeStyle = DARK; g.stroke();
  return { picture, x, y, r };
}

/** Blows up at `at`. `body` is the photographed creature: shot, dpr, the mouth's place, the foot's place and its size. Without it there is only smoke. */
export function explode(at, kind, body) {
  const { star: colors, smoke, eyes = 2, isMushroom, isStinky } = WEAPONS[kind], big = body ? 1 : 0.55;
  flash = { ...at, age: 0, r: 140 * big, colors };
  const puff = (x, y, over) => puffs.push({ x: at.x + x, y: at.y + y, vx: x * 0.7, vy: y * 0.4 - 40, r: between(18, 42) * big, age: -Math.random() * 0.15, life: 1, shade: pick(smoke), ...over });
  if (isMushroom) { // A stem that rises and a hat on top of it.
    for (let i = 0; i < 9; i++) puff(between(-16, 16) * big, 50 - i * 16 * big, { vx: 0, vy: -90 * big, r: 26 * big, life: 1.7 });
    for (let i = 0; i < 12; i++) { const a = Math.PI + i / 11 * Math.PI; puff(Math.cos(a) * 88 * big, -75 * big + Math.sin(a) * 34 * big, { vx: Math.cos(a) * 45, vy: -90 * big, r: between(32, 44) * big, life: 1.7 }); }
  } else for (let i = 0; i < 14 * big; i++) { const a = Math.random() * 7, far = between(10, 110) * big; puff(Math.cos(a) * far, Math.sin(a) * far, isStinky ? { life: 2.2, vy: -25 } : {}); }
  if (!body) return;
  const { shot, dpr, mouth, foot, size } = body, r = Math.max(24, size * 0.13);
  // The mouth and one scrap sail down like paper. The eyes always survive.
  for (const [i, [x, y]] of [mouth, foot].entries()) remains.push({ ...scrap(shot, dpr, x, y, i ? r * 0.8 : r), isPaper: true, vx: (i ? 1 : -1) * between(40, 110), vy: -between(260, 380), life: 3.6 });
  for (let i = 0; i < eyes; i++) { const s = i - (eyes - 1) / 2; remains.push({ isEye: true, r: between(0.9, 1.25) * Math.max(13, size * 0.05), x: at.x + s * 26, y: at.y - 30, vx: s * between(90, 190), vy: -between(480, 680), life: 3.6, glows: isMushroom }); }
  for (const p of remains) Object.assign(p, { turn: p.turn ?? 0, spin: p.spin ?? between(-5, 5), depth: p.depth ?? between(-22, 6), age: p.age ?? 0 });
}

/** Moves and draws the remains. They land on `floor`. */
export function drawRemains(g, dt, floor) {
  puffs = puffs.filter((p) => (p.age += dt) < p.life);
  if (flash && (flash.age += dt) < 0.3) { const k = Math.min(1, flash.age / 0.09), r = flash.r * (0.4 + 0.75 * k); g.save(); g.globalAlpha = Math.min(1, (0.3 - flash.age) * 8); star(g, flash.x, flash.y, r, 11, flash.colors[0], 4, 0.62); star(g, flash.x, flash.y, r * 0.66, 9, flash.colors[1], 0.1, 0.6); g.restore(); }
  for (const p of puffs) if (p.age > 0) { const k = p.age / p.life; p.x += p.vx * dt; p.y += p.vy * dt; g.save(); g.globalAlpha = Math.min(1, (1 - k) * 1.6); oval(g, p.x, p.y, p.r * (0.5 + k * 0.8), p.r * (0.5 + k * 0.75), p.shade, 2.2); g.restore(); }
  remains = remains.filter((p) => (p.life -= dt) > 0);
  for (const p of remains) {
    const ground = floor + p.depth - p.r * (p.isPaper ? 0.7 : 1); p.age += dt;
    if (p.isPaper) { p.vy = Math.min(150, p.vy + 700 * dt); if (p.y < ground) { p.x += (p.vx * 0.5 + Math.cos(p.age * 4.5) * 90) * dt; p.y += p.vy * dt; p.turn = Math.sin(p.age * 4.5) * 0.55; } }
    else {
      p.vy += 1500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.turn += p.spin * dt;
      if (p.y > ground && p.vy > 0) { p.y = ground; p.vy *= p.vy < 130 ? 0 : -0.66; p.vx *= 0.8; p.spin = p.vx / p.r; }
    }
    g.save(); g.globalAlpha = Math.min(1, p.life * 2.5); g.translate(p.x, p.y);
    if (p.isEye) {
      // Once it lies still it looks around and blinks.
      const isStill = !p.vy && Math.abs(p.vx) < 30, look = Math.sin(p.age * 3) * 0.35;
      if (p.glows) { g.save(); g.globalAlpha *= 0.35; oval(g, 0, 0, p.r * 1.6, p.r * 1.6, "#b8f34a", 0); g.restore(); }
      oval(g, 0, 0, p.r, p.r, p.glows ? "#efffc9" : "#fff");
      if (isStill && p.age % 1.1 < 0.12) line(g, [[-p.r, 0], [p.r, 0]], 3);
      else { if (!isStill) g.rotate(p.turn); oval(g, p.r * (isStill ? look : 0.3), 0, p.r * 0.42, p.r * 0.42, DARK, 0); }
    } else { g.rotate(p.turn); g.drawImage(p.picture, -p.r, -p.r, p.r * 2, p.r * 2); }
    g.restore();
  }
}

// --- sounds ---
function hush(audio, seconds, volume, from, to, type = "lowpass") {
  const n = Math.ceil(audio.sampleRate * seconds), buffer = audio.createBuffer(1, n, audio.sampleRate), data = buffer.getChannelData(0), t = audio.currentTime;
  for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1;
  const source = audio.createBufferSource(), filter = audio.createBiquadFilter(), v = audio.createGain();
  source.buffer = buffer; filter.type = type; filter.frequency.setValueAtTime(from, t); filter.frequency.exponentialRampToValueAtTime(to, t + seconds);
  v.gain.setValueAtTime(volume, t); v.gain.exponentialRampToValueAtTime(0.001, t + seconds);
  source.connect(filter).connect(v).connect(audio.destination); source.start();
}
export const whoosh = (audio) => { if (audio) hush(audio, 0.35, 0.25, 500, 2600, "bandpass"); };
export const hiss = (audio, seconds) => { if (audio) hush(audio, seconds, 0.09, 5200, 7000, "highpass"); };
export function bang(audio, isBig) {
  if (!audio) return;
  hush(audio, isBig ? 1.1 : 0.5, isBig ? 0.7 : 0.3, 2400, 60);
  const t = audio.currentTime, o = audio.createOscillator(), v = audio.createGain();
  o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(32, t + 0.5);
  v.gain.setValueAtTime(isBig ? 0.55 : 0.2, t); v.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
  o.connect(v).connect(audio.destination); o.start(t); o.stop(t + 0.62);
}
