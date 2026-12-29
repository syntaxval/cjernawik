import { spawnWord, breed, mutate } from "./words.js";
import { grow, paint } from "./creature.js";

const $ = (id) => document.getElementById(id);
const canvas = $("page"), g = canvas.getContext("2d");
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const between = (a, b) => a + Math.random() * (b - a);
const ease = (t) => 1 - (1 - t) ** 3;
const JAR_LIMIT = 8;
const SAVE = "kleksy-jar";

let W = 0, H = 0, dpr = 1, jar, now = 0;
function resize() {
  W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = W * dpr; canvas.height = H * dpr;
  const w = Math.min(W - 32, 920), h = Math.max(150, H * 0.27);
  jar = { x: (W - w) / 2, y: H - h - 14, w, h };
}
addEventListener("resize", resize); resize();
const pageHeight = () => jar.y - 24;
const bigSize = () => Math.min(W * 0.55, pageHeight() * 0.64, 420);

// Everything on the page is one of these. Scripts below only change their numbers.
const actors = new Set();
const inJar = [];
let stains = [];
let runner, meeting = false, pair, lastMeeting = 0;

function actor(word, over = {}) {
  const a = { c: grow(word), word, x: 0, y: 0, angle: 0, scale: 120, phase: Math.random() * 9, stride: 0, speed: 3, open: 0, pop: 0, look: [0, 0], talking: false, vx: 0, vy: 0, nextBlink: between(1, 4), mates: new Set(), ...over };
  actors.add(a);
  return a;
}

// --- time ---
const waiting = new Set();
/** Runs `step(seconds since start, dt)` every frame until it returns true. */
const until = (step) => new Promise((done) => waiting.add({ step, done, gone: 0 }));
const wait = (s) => until((gone) => gone >= s);
const tween = (s, step) => until((gone) => { step(Math.min(1, gone / s)); return gone >= s; });

// --- sound ---
let audio;
function splat(low = 1) {
  if (!audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), v = audio.createGain();
  o.frequency.setValueAtTime(420 * low, t); o.frequency.exponentialRampToValueAtTime(60 * low, t + 0.16);
  v.gain.setValueAtTime(0.18, t); v.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
  o.connect(v).connect(audio.destination); o.start(t); o.stop(t + 0.21);
}
function tick() {
  if (!audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), v = audio.createGain();
  o.type = "square"; o.frequency.value = between(900, 1700);
  v.gain.setValueAtTime(0.012, t); v.gain.exponentialRampToValueAtTime(0.0001, t + 0.025);
  o.connect(v).connect(audio.destination); o.start(t); o.stop(t + 0.03);
}

const synth = window.speechSynthesis;
let voices = [];
const loadVoices = () => { voices = synth?.getVoices().filter((v) => /^pl/i.test(v.lang)) ?? []; };
loadVoices(); synth?.addEventListener?.("voiceschanged", loadVoices);
let saying; // Chrome drops the end event if nothing holds the utterance.
function say(a, text = a.word) {
  a.talking = true;
  const silent = 0.5 + text.length * 0.09;
  let ended = !voices.length;
  if (!ended) {
    synth.cancel();
    saying = new SpeechSynthesisUtterance(text + ".");
    Object.assign(saying, { voice: voices[a.c.voice % voices.length], lang: "pl-PL", pitch: a.c.pitch, rate: a.c.rate });
    saying.onend = saying.onerror = () => { ended = true; };
    synth.speak(saying);
  }
  return until((gone) => a.caught && a === runner || (ended && gone >= silent) || gone > 6).then(() => { a.talking = false; });
}
const intro = (word) => pick([word, word, word, `Dzień dobry. ${word}`, `${word}, do usług`, `Przepraszam. ${word}`, `Tak, to ja. ${word}`]);

// --- words on the page ---
function caption(name = "", note = "") {
  $("name").textContent = name; $("note").textContent = note;
  $("words").style.top = `${pageHeight() * 0.68}px`;
  $("vote").style.top = `${pageHeight() * 0.68 + $("words").offsetHeight + 6}px`;
}

function burst(x, y, ink, count = 26, reach = 170) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * 7, far = Math.random() ** 1.6 * reach;
    stains.push({ x: x + Math.cos(angle) * far, y: y + Math.sin(angle) * far, r: between(1.5, 11) * (1.15 - far / reach), angle, stretch: 1 + far / reach, ink, life: 1 });
  }
}

// --- the jar ---
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(inJar.map((a) => a.word))); } catch {} };
const jarScale = () => Math.min(jar.h * 0.72, 150);
function settle(a) {
  Object.assign(a, { scale: jarScale(), angle: 0, stride: 0.25, speed: 4, pop: 0, vx: between(35, 75) * pick([-1, 1]), vy: between(-25, 25), swims: true });
  if (!inJar.includes(a)) inJar.push(a);
  if (inJar.length > JAR_LIMIT) {
    const old = inJar.shift();
    old.swims = false;
    const { x, y } = old;
    tween(1.1, (t) => { old.x = x + t * 120; old.y = y - t * (H + 100); old.angle = t * 9; }).then(() => actors.delete(old));
  }
  save();
}
async function dropInJar(a, seconds = 0.65) {
  a.swims = false;
  const { x, y, scale, angle } = a, tx = jar.x + jar.w * between(0.2, 0.8), ty = jar.y + jar.h * 0.55;
  await tween(seconds, (t) => {
    a.x = x + (tx - x) * t; a.y = y + (ty - y) * t * t - Math.sin(t * Math.PI) * 90;
    a.scale = scale + (jarScale() - scale) * t; a.angle = angle + (Math.PI * 2 - angle) * ease(t);
  });
  splat(0.7);
  settle(a);
}

function swim(dt) {
  for (const a of inJar) if (a.swims) {
    const r = a.scale * a.c.size * 0.36;
    a.x += a.vx * dt; a.y += a.vy * dt + Math.sin(now * 2 + a.c.voice) * 0.15;
    if (a.x < jar.x + r) { a.x = jar.x + r; a.vx = Math.abs(a.vx); } if (a.x > jar.x + jar.w - r) { a.x = jar.x + jar.w - r; a.vx = -Math.abs(a.vx); }
    if (a.y < jar.y + r) { a.y = jar.y + r; a.vy = Math.abs(a.vy); } if (a.y > jar.y + jar.h - r) { a.y = jar.y + jar.h - r; a.vy = -Math.abs(a.vy); }
    a.angle = Math.max(-0.3, Math.min(0.3, a.vx * 0.004));
    a.look = [Math.sign(a.vx) * 0.7, 0.1];
  }
  if (pair || meeting || now - lastMeeting < 5) return;
  // Strangers drift towards each other a little, or a wide jar would keep them apart for minutes.
  for (const a of inJar) {
    const other = inJar.find((b) => b !== a && b.swims && !a.mates.has(b));
    if (!a.swims || !other) continue;
    a.vx = Math.max(-90, Math.min(90, a.vx + Math.sign(other.x - a.x) * 28 * dt));
    a.vy = Math.max(-40, Math.min(40, a.vy + Math.sign(other.y - a.y) * 14 * dt));
  }
  for (const a of inJar) for (const b of inJar) {
    if (a === b || !a.swims || !b.swims || a.mates.has(b)) continue;
    if (Math.hypot(a.x - b.x, a.y - b.y) > (a.scale * a.c.size + b.scale * b.c.size) * 0.27) continue;
    pair = [a, b];
    for (const [one, other] of [[a, b], [b, a]]) Object.assign(one, { vx: 0, vy: 0, pop: 1, look: [Math.sign(other.x - one.x), 0] });
    return;
  }
}

// --- one creature runs across ---
/** Half of the wild ones are relatives of what is in the jar, so your taste leaks into the wild. */
function wildWord() {
  const roll = Math.random();
  if (inJar.length > 1 && roll < 0.3) return breed(pick(inJar).word, pick(inJar).word);
  if (inJar.length && roll < 0.5) return mutate(pick(inJar).word);
  return spawnWord();
}

async function run() {
  const way = pick([-1, 1]), a = runner = actor(wildWord());
  const small = Math.min(170, bigSize() * 0.6);
  Object.assign(a, { x: way > 0 ? -140 : W + 140, y: pageHeight() * between(0.3, 0.7), scale: small, stride: 1, speed: 26, angle: way * Math.PI / 2 });
  let heading = 0, pace = 1, change = 0, dots = 0;
  const speed = between(430, 640) * Math.max(0.6, Math.min(1.2, W / 1200));
  const scuttle = (goal) => until((_, dt) => {
    if (a.caught) return true;
    if ((change -= dt) < 0) { change = between(0.12, 0.4); pace = Math.random() < 0.16 ? 0.05 : between(0.7, 1.4); heading = between(-0.55, 0.55) + (pageHeight() * 0.45 - a.y) / pageHeight() * 0.9 ; if (pace > 0.1) tick(); }
    a.speed = 5 + 24 * pace; a.stride = 0.3 + pace * 0.7;
    a.x += way * Math.cos(heading) * speed * pace * dt; a.y = Math.max(pageHeight() * 0.2, Math.min(pageHeight() * 0.8, a.y + Math.sin(heading) * speed * pace * dt));
    a.angle += (way * (Math.PI / 2 + heading) - a.angle) * Math.min(1, dt * 12);
    if ((dots -= speed * pace * dt) < 0) { dots = 26; stains.push({ x: a.x + between(-16, 16), y: a.y + between(-20, 20), r: between(1, 3.6), angle: 0, stretch: 1, ink: a.c.inks[1], life: 0.7 }); tick(); }
    return (goal - a.x) * way < 0;
  });

  await scuttle(W / 2 - way * 40);
  if (!a.caught) {
    const from = { x: a.x, y: a.y, angle: a.angle };
    await tween(0.28, (t) => {
      const e = ease(t);
      a.x = from.x + (W / 2 - from.x) * e; a.y = from.y + (pageHeight() * 0.36 - from.y) * e; a.angle = from.angle * (1 - e);
      a.scale = small + (bigSize() - small) * e + Math.sin(t * Math.PI) * 40; a.stride = 0.15; a.speed = 3; a.pop = t; a.look = [0, 0];
    });
    await until((gone) => a.caught || gone > 0.35);
    if (!a.caught) { caption(a.word); await say(a, intro(a.word)); }
    if (!a.caught) await until((gone) => a.caught || gone > 0.9);
  }
  if (!a.caught) {
    a.pop = 0; a.look = [way, 0];
    tween(0.25, (t) => { if (!a.caught) a.scale = bigSize() + (small - bigSize()) * t; });
    caption();
    await scuttle(way > 0 ? W + 160 : -160);
  }
  if (a.caught) {
    caption(a.word, "złapany!");
    burst(a.x, a.y, a.c.inks[0], 18, 120); splat(1.4);
    await dropInJar(a);
    await wait(0.4);
    caption();
  } else actors.delete(a);
  runner = undefined;
}

// --- two of them met ---
let myVote;
const vote = (answer) => { if (meeting && myVote === undefined) myVote = answer; };
$("yes").onclick = () => vote(true); $("no").onclick = () => vote(false);

async function meet([a, b]) {
  meeting = true; myVote = undefined;
  a.mates.add(b); b.mates.add(a);
  if (a.x > b.x) [a, b] = [b, a];
  a.swims = b.swims = false;
  const size = Math.min(bigSize() * 0.92, W * 0.46), apart = Math.min(size * 0.52, W * 0.24), y = pageHeight() * 0.35;
  const starts = [a, b].map(({ x, y, scale, angle }) => ({ x, y, scale, angle }));
  await tween(0.7, (t) => [a, b].forEach((one, i) => {
    const s = starts[i], e = ease(t);
    one.x = s.x + (W / 2 + (i ? apart : -apart) - s.x) * e; one.y = s.y + (y - s.y) * e; one.scale = s.scale + (size - s.scale) * e; one.angle = s.angle * (1 - e);
  }));
  a.look = [1, 0]; b.look = [-1, 0]; a.pop = b.pop = 0.6;
  caption(`${a.word} + ${b.word}`, "Wpadły na siebie. Warto?");
  $("vote").style.visibility = "visible";
  let friend; // The second player is a coin for now.
  wait(between(1, 3)).then(() => { friend = Math.random() < 0.6; if (myVote === undefined) $("note").textContent = "Wpadły na siebie. Warto? (kolega już wie)"; });
  await until((gone) => { a.y = y + Math.sin(gone * 5) * 7; b.y = y + Math.sin(gone * 5 + 2) * 7; a.angle = 0.1 + Math.sin(gone * 3) * 0.06; b.angle = -0.1 + Math.sin(gone * 3.4) * 0.06; return myVote !== undefined; });
  $("vote").style.visibility = "hidden";
  if (friend === undefined) { $("note").textContent = "Kolega się zastanawia..."; await until(() => friend !== undefined); }
  const text = (v) => (v ? "warto" : "szkoda czasu");
  $("note").textContent = `Ty: ${text(myVote)}. Kolega (na razie bot): ${text(friend)}.`;
  await wait(1.5);
  const sneaky = myVote !== friend && Math.random() < 0.5;
  if ((myVote && friend) || sneaky) {
    if (sneaky) { $("note").textContent = "Zdania podzielone. Zrobiły to po kryjomu."; await wait(1.4); }
    await procreate(a, b);
  } else {
    $("note").textContent = myVote === friend ? "Zgodnie: szkoda czasu." : "Zdania podzielone. Rozeszły się.";
    a.look = [-1, 0.3]; b.look = [1, 0.3]; a.pop = b.pop = 0;
    await wait(1.1);
    await Promise.all([dropInJar(a), dropInJar(b)]);
  }
  caption();
  lastMeeting = now; pair = undefined; meeting = false;
}

async function procreate(a, b) {
  const ax = a.x, bx = b.x, y = a.y, size = a.scale;
  await tween(0.3, (t) => { a.x = ax - 50 * ease(t); b.x = bx + 50 * ease(t); });
  await tween(0.16, (t) => { a.x = ax - 50 + (W / 2 - ax + 50) * t * t; b.x = bx + 50 + (W / 2 - bx - 50) * t * t; });
  splat();
  a.stride = b.stride = 1; a.speed = b.speed = 40;
  await tween(1.5, (t) => { for (const one of [a, b]) { one.x = W / 2 + between(-1, 1) * 26 * t; one.y = y + between(-1, 1) * 18 * t; one.angle += between(-0.25, 0.3); } if (Math.random() < 0.3) burst(W / 2, y, pick([a, b]).c.inks[0], 2, 260); });
  splat(0.6); burst(W / 2, y, a.c.inks[0], 40, 300); burst(W / 2, y, b.c.inks[1], 40, 300);
  const child = actor(breed(a.word, b.word), { x: W / 2, y, scale: 1, speed: 3, stride: 0.2 });
  child.mates.add(a).add(b); a.mates.add(child); b.mates.add(child);
  dropInJar(a); dropInJar(b);
  await tween(0.5, (t) => { child.scale = Math.max(1, size * 1.05 * (ease(t) + Math.sin(t * Math.PI) * 0.25)); child.pop = t; });
  caption(child.word, `${a.word} + ${b.word}`);
  await say(child);
  await wait(1);
  await dropInJar(child);
}

// --- input ---
function catchRunner() { if (runner && !runner.caught && !runner.swims && runner.x > -60 && runner.x < W + 60) runner.caught = true; }
canvas.addEventListener("pointerdown", ({ clientX: x, clientY: y }) => {
  if (runner && Math.hypot(runner.x - x, runner.y - y) < Math.max(80, runner.scale * 0.5)) return catchRunner();
  const poked = inJar.find((a) => a.swims && Math.hypot(a.x - x, a.y - y) < a.scale * 0.42);
  if (poked && !meeting && !runner?.talking) { poked.pop = 1; say(poked).then(() => { poked.pop = 0; }); }
});
addEventListener("keydown", (e) => {
  if (e.key === " " && e.target === document.body) { e.preventDefault(); catchRunner(); }
  if (e.key === "ArrowLeft") vote(true);
  if (e.key === "ArrowRight") vote(false);
});

// --- drawing ---
function drawJar(front) {
  const { x, y, w, h } = jar, r = 34;
  g.lineCap = "round";
  if (!front) { g.fillStyle = "rgb(120 170 205 / .13)"; g.beginPath(); g.roundRect(x, y, w, h, [10, 10, r, r]); g.fill(); return; }
  g.strokeStyle = "#1d31a8"; g.lineWidth = 2.6;
  g.beginPath(); g.moveTo(x + 6, y - 6); g.bezierCurveTo(x - 4, y + 20, x + 1, y + h * 0.6, x + 2, y + h - r); g.quadraticCurveTo(x + 3, y + h, x + r, y + h);
  g.lineTo(x + w - r, y + h - 1); g.quadraticCurveTo(x + w, y + h, x + w - 1, y + h - r); g.bezierCurveTo(x + w + 3, y + h * 0.5, x + w + 2, y + 18, x + w - 7, y - 5); g.stroke();
  g.lineWidth = 1.6; g.beginPath(); g.ellipse(x + w / 2, y - 5, w / 2 - 6, 7, 0, 0, 7); g.stroke();
  g.strokeStyle = "rgb(29 49 168 / .35)"; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 18, y + 26); g.quadraticCurveTo(x + 13, y + h * 0.4, x + 17, y + h * 0.6); g.stroke();
}

let frame = 0;
function drawActor(a, dt) {
  a.phase += a.speed * dt;
  a.open += ((a.talking ? 0.35 + 0.65 * Math.abs(Math.sin(now * 13) * Math.sin(now * 5.3 + 1)) : 0) - a.open) * Math.min(1, dt * 22);
  if ((a.nextBlink -= dt) < -0.13) a.nextBlink = between(1.5, 5);
  const size = a.scale * a.c.size;
  // Creatures in the jar are repainted every third frame.
  if (!a.swims || !a.painted || (frame + a.c.voice) % 3 === 0) { paint(a.c, size * dpr * (a.swims ? 0.7 : 1), { ...a, blink: a.nextBlink < 0 ? 1 : 0 }); a.painted = true; }
  g.save(); g.translate(a.x, a.y); g.rotate(a.angle); g.drawImage(a.c.canvas, -size / 2, -size / 2, size, size); g.restore();
  if (a.swims) { g.fillStyle = "#14141c"; g.font = '12px "Playwrite PL", cursive'; g.textAlign = "center"; g.fillText(a.word, a.x, Math.min(jar.y + jar.h - 10, a.y + size * 0.5 + 6)); }
}

let before;
function loop(time) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (time - (before ?? time)) / 1000);
  before = time; now += dt; frame++;
  for (const w of [...waiting]) { w.gone += dt; if (w.step(w.gone, dt)) { waiting.delete(w); w.done(); } }
  swim(dt);
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  stains = stains.filter((s) => (s.life -= dt * 0.09) > 0).slice(-500);
  for (const s of stains) { g.fillStyle = `rgb(${s.ink.join(" ")} / ${Math.min(0.85, s.life)})`; g.beginPath(); g.ellipse(s.x, s.y, s.r * s.stretch, s.r, s.angle, 0, 7); g.fill(); }
  drawJar(false);
  for (const a of actors) if (a.swims) drawActor(a, dt);
  drawJar(true);
  for (const a of actors) if (!a.swims) drawActor(a, dt);
}
requestAnimationFrame(loop);

$("go").onclick = async () => {
  $("start").hidden = true;
  $("go").blur();
  try { audio = new AudioContext(); } catch {}
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem(SAVE)) ?? []; } catch {}
  for (const word of saved.slice(-JAR_LIMIT)) settle(actor(word, { x: jar.x + jar.w * Math.random(), y: jar.y + jar.h * 0.5 }));
  await wait(0.5);
  for (;;) { if (pair) await meet(pair); else await run(); await wait(between(0.4, 1.3)); }
};

window.kleksy = { inJar, actors, voices: () => voices.map((v) => v.name), get runner() { return runner; }, get meeting() { return meeting; }, get pair() { return pair; }, catchRunner, vote };
