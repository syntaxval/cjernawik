import { spawnWord, breed } from "./words.js";
import { grow, paint } from "./creature.js";
import { childLook, level, ERAS, FIRSTS } from "./evolution.js";
import { DAY, date, darkness, drawSky } from "./sky.js";
import { showWord } from "./letters.js";
import { reach, boardSize, drawHolder, drawBoard } from "./sign.js";
import { call, speakers, letThemSpeak } from "./noises.js";
import { hall, portrait } from "./hall.js";

const $ = (id) => document.getElementById(id);
const canvas = $("page"), g = canvas.getContext("2d");
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const between = (a, b) => a + Math.random() * (b - a);
const ease = (t) => 1 - (1 - t) ** 3;
const JAR_LIMIT = 8;
const SAVE = "cjernawik-jar", SAVE_TAPE = "cjernawik-tape", SAVE_PARENTS = "cjernawik-parents", SAVE_SOUND = "cjernawik-sound";
const SAVE_LOOKS = "cjernawik-looks", SAVE_TIME = "cjernawik-time";
// The game used to be called Kleksy. Its jar and tape move in, and the old versions keep their own.
try { for (const key of [SAVE, SAVE_TAPE, SAVE_PARENTS, SAVE_SOUND]) { const old = localStorage.getItem(key.replace("cjernawik", "kleksy")); if (old !== null && localStorage.getItem(key) === null) localStorage.setItem(key, old); } } catch {}
const TAPE_LIMIT = 60;
const QUEUE_LIMIT = 5;
// Pixels per second. In fast, out slowly, so there is time to catch it.
const RUN_IN = [900, 1250], SNEAK_OUT = [70, 115];

// What each word grew into. Words that are not here are wild, so they are the simplest kind.
let looks = {};
try { looks = JSON.parse(localStorage.getItem(SAVE_LOOKS)) ?? {}; } catch {}
const lookOf = (word) => looks[word] ?? "normal";
function rememberLook(word, look) {
  looks[word] = look;
  // Only words that can still come back are worth keeping.
  looks = Object.fromEntries(Object.entries(looks).filter(([w]) => w === word || isInJar(w) || tape.includes(w)));
  try { localStorage.setItem(SAVE_LOOKS, JSON.stringify(looks)); } catch {}
}

// --- the calendar ---
// It counts only while the game runs. `era` is the highest kind that was ever born.
let age = 0, era = 0, savedAt = 0;
try { const saved = JSON.parse(localStorage.getItem(SAVE_TIME)); if (Number.isFinite(saved?.age)) { age = savedAt = saved.age; era = ERAS[saved.era] ? saved.era : 0; } } catch {}
function saveTime() { savedAt = age; try { localStorage.setItem(SAVE_TIME, JSON.stringify({ age, era })); } catch {} }
let shownDate;
function showDate() {
  const { day, weekday } = date(age), text = `${day} ${era}`;
  drawSky($("sky"), age);
  const dark = darkness(age), mix = (from, to) => Math.round(from + (to - from) * dark);
  document.body.style.backgroundColor = `rgb(${mix(251, 221)} ${mix(252, 226)} ${mix(248, 243)})`;
  $("calendar").classList.toggle("paused", winding !== null);
  if (text === shownDate) return;
  $("day").textContent = `Dzień ${day}`; $("weekday").textContent = `, ${weekday}`; $("era").textContent = ERAS[era].name; $("era").title = ERAS[era].latin;
  if (shownDate) $("day").animate([{ transform: "none" }, { transform: "scale(1.35) rotate(-5deg)" }, { transform: "none" }], 400);
  shownDate = text;
}
function passTime(dt) {
  if (hasStarted && winding === null) age += dt;
  if (age - savedAt > 3) saveTime();
  showDate();
}
addEventListener("pagehide", () => { if (hasStarted) saveTime(); });

let W = 0, H = 0, dpr = 1, jar, now = 0;
// The jar waits below the page. It comes up for a mating and goes away by itself.
let jarOpen = 0, isJarWanted = false, closeAt = 0;
const jarTop = () => H + 14 - (jar.h + 28) * jarOpen * jarOpen * (3 - 2 * jarOpen);
function resize() {
  W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = W * dpr; canvas.height = H * dpr;
  const w = Math.min(W - 32, 920), h = Math.max(150, H * 0.27);
  jar = { x: (W - w) / 2, w, h };
  jar.y = jarTop();
}
/** Where the stage ends: at the jar, or at the row of buttons when the jar is away. */
const shore = () => Math.min(jar.y, H - 54);
addEventListener("resize", resize); resize();
/** A height on the stage, which is what is left between the tape (0) and the shore (1). */
const stage = (part) => { const top = $("tape").offsetHeight; return top + (shore() - 20 - top) * part; };
const bigSize = () => Math.min(W * 0.55, (stage(1) - stage(0)) * 0.7, 420);

/** The highest a board may go, and the ground that animals stand on. */
const ceiling = () => $("tape").offsetHeight + 56, ground = () => shore() - 46;
/** Finds the size and place at which a creature fills the stage. An animal needs room for its board too. */
function fit(a, widest = Math.min(W - (W > 560 ? 160 : 24), 820)) {
  if (!a.c.animal) { // It stands between the buttons and its word.
    const top = ceiling(), scale = Math.min(bigSize(), (stage(0.7) - 4 - top) / (a.c.size * 1.08));
    return { scale, y: Math.max(stage(0.36), top + scale * a.c.size * 0.54) };
  }
  const { top, foot } = reach(a.c), room = ground() - ceiling();
  let font = Math.min(68, Math.max(38, W * 0.075), room * 0.19);
  font *= Math.min(1, widest / boardSize(a.word, font).w);
  const { w, h } = boardSize(a.word, font); // A wide board needs more room when it tilts.
  const unit = Math.min((room - h - w * 0.06) / (top + foot), widest / 2.1, 190);
  Object.assign(a, { font, top, foot, full: unit * 2.6 / a.c.size });
  return { scale: a.full, y: ground() - foot * unit };
}

// Everything on the page is one of these. Scripts below only change their numbers.
const actors = new Set();
const inJar = [];
let stains = [];
let runner, meeting = false, pair, queued = 0;

/** Words that hang in the hall keep the face they were hung with. */
const growNow = (word) => grow(word, lookOf(word), hall.get(word)?.drawing);
function actor(word, over = {}) {
  const a = { c: growNow(word), word, x: 0, y: 0, angle: 0, scale: 120, phase: Math.random() * 9, stride: 0, speed: 3, open: 0, pop: 0, look: [0, 0], talking: false, vx: 0, vy: 0, nextBlink: between(1, 4), mates: new Set(), ...over };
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

/** The creature makes its own noise. Reading the word aloud is up to you. */
function say(a, isCut = () => false) {
  const noise = call(a.c);
  a.talking = noise;
  if (a.c.drools) spray(a);
  return until((gone) => isCut() || a.caught && !a.swims || noise.isDone() || gone > 5).then(() => { if (a.talking === noise) a.talking = false; });
}

function showDeeds() {
  $("take").hidden = !named || !named.wild && !named.gone || isInJar(named.word);
  $("forever").hidden = !named;
  $("forever").firstChild.textContent = named && hall.has(named.word) ? "Już w galerii" : "Na wieki!";
}

let spit = [];
function spray(a) {
  const size = a.scale * a.c.size, [mx, my] = a.c.mouthAt ?? [0, -0.12];
  for (let i = 0; i < 26; i++) spit.push({ x: a.x + (mx * (a.facing < 0 ? -1 : 1) + between(-0.15, 0.15)) * size, y: a.y + my * size, vx: between(-1, 1) * size * 1.5, vy: -between(0.1, 1.3) * size, r: between(2, 6.5), wait: between(0, 0.4), life: between(0.5, 1.1) });
}
function drawSpit(dt) {
  g.fillStyle = "rgb(120 180 210)"; g.strokeStyle = "#14141c"; g.lineWidth = 1.2;
  spit = spit.filter((p) => {
    if ((p.wait -= dt) > 0) return true;
    p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if ((p.life -= dt) < 0) { stains.push({ x: p.x, y: p.y, r: p.r * 1.3, angle: 0, stretch: 1.6, ink: [120, 180, 210], life: 0.6 }); return false; }
    g.beginPath(); g.ellipse(p.x, p.y, p.r, p.r * 1.5, Math.atan2(p.vy, p.vx) + Math.PI / 2, 0, 7); g.fill(); g.stroke();
    return true;
  });
}

// --- words on the page ---
let named; // The creature whose word is on the page.
function caption(name = "", note = "", creature) {
  named = creature;
  showDeeds();
  showWord($("name"), name, creature?.c.inks[0]); $("note").textContent = note;
  placeWords();
}
function placeWords() {
  // The animals carry the word themselves. In a mixed couple only the other one needs it on the page.
  const shown = named ? [named] : meeting && pair || [], isSigned = shown.some((a) => a.c.animal), plain = isSigned && shown.find((a) => !a.c.animal);
  $("words").classList.toggle("signed", isSigned);
  $("words").classList.toggle("half", Boolean(plain));
  if (plain) { $("name").style.top = `${stage(0.72)}px`; $("name").style.left = plain.facing > 0 ? "0" : "50%"; }
  if (isSigned) { $("words").style.top = `${shore() - 48}px`; $("deeds").style.top = $("vote").style.top = `${shore() - 17}px`; return; }
  $("words").style.top = `${stage(0.7)}px`;
  $("deeds").style.top = `${stage(0.7) + $("words").offsetHeight + 4}px`;
  $("vote").style.top = `${stage(0.7) + $("words").offsetHeight + 6}px`;
}

function burst(x, y, ink, count = 26, reach = 170) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * 7, far = Math.random() ** 1.6 * reach;
    stains.push({ x: x + Math.cos(angle) * far, y: y + Math.sin(angle) * far, r: between(1.5, 11) * (1.15 - far / reach), angle, stretch: 1 + far / reach, ink, life: 1 });
  }
}

// --- the jar ---
const isInJar = (word) => inJar.some((a) => a.word === word);
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(inJar.map((a) => a.word))); } catch {} showQueue(); };
const jarScale = (a) => Math.min(jar.h * 0.72, W * 0.3, 150) * (a.c.animal ? 0.8 : 1);
function settle(a) {
  Object.assign(a, { scale: jarScale(a), angle: 0, stride: 0.25, speed: 4, pop: 0, vx: between(35, 75) * pick([-1, 1]), vy: between(-25, 25), swims: true, drops: false });
  if (!inJar.includes(a)) inJar.push(a);
  if (inJar.length > JAR_LIMIT) {
    // The least evolved one makes room, and among those the oldest.
    const others = inJar.filter((one) => one !== a), lowest = Math.min(...others.map((one) => level(lookOf(one.word))));
    const old = others.find((one) => level(lookOf(one.word)) === lowest);
    inJar.splice(inJar.indexOf(old), 1);
    old.swims = false; old.drops = true;
    if (!jarOpen) actors.delete(old);
    const { x, y } = old;
    tween(1.1, (t) => { old.x = x + t * 120; old.y = y - t * (H + 100); old.angle = t * 9; }).then(() => actors.delete(old));
  }
  save(); markTape();
}
async function dropInJar(a, seconds = 0.65) {
  a.swims = false; a.drops = true;
  // With the jar away, it jumps into the little one on the button.
  const { x, y, scale, angle } = a, isAway = jarOpen < 0.5, door = $("breed").getBoundingClientRect(), inside = jar.x + jar.w * between(0.2, 0.8);
  const tx = isAway ? door.left + 22 : inside, ty = isAway ? door.top + door.height / 2 : jar.y + jar.h * 0.55, last = isAway ? 22 : jarScale(a);
  await tween(seconds, (t) => {
    a.x = x + (tx - x) * t; a.y = y + (ty - y) * t * t - Math.sin(t * Math.PI) * 90;
    a.scale = scale + (last - scale) * t; a.angle = angle + (Math.PI * 2 - angle) * ease(t);
  });
  splat(0.7);
  if (isAway) { a.x = inside; a.y = jar.y + jar.h * 0.55; $("breed").animate([{ rotate: "0deg" }, { rotate: "-9deg" }, { rotate: "7deg" }, { rotate: "0deg" }], 350); }
  settle(a);
}

function openJar() { isJarWanted = true; keepOpen(4); }
const keepOpen = (seconds) => { closeAt = Math.max(closeAt, now + seconds); };
/** Slides the jar. Whoever is on stage makes room for it. */
function moveJar(dt) {
  if (queued || pair || meeting) isJarWanted = true;
  else if (now > closeAt) isJarWanted = false;
  const next = Math.max(0, Math.min(1, jarOpen + (isJarWanted ? 2.2 : -1.8) * dt));
  if (next === jarOpen) return;
  const before = jar.y; jarOpen = next; jar.y = jarTop();
  for (const a of inJar) if (a.swims) a.y += jar.y - before;
  for (const a of actors) if (!a.swims && !a.drops) { if (a === runner && !a.running && !meeting) Object.assign(a, fit(a)); else if (a.lane) setLane(a, a.scale); }
  placeWords();
}

function swim(dt) {
  // Everyone wanders around a place of their own, so that the names stay readable.
  const swimmers = inJar.filter((a) => a.swims), room = jar.w / swimmers.length;
  for (const [i, a] of swimmers.entries()) {
    const off = a.x - jar.x - room * (i + 0.5);
    if (Math.abs(off) > room * 0.2) a.vx = -Math.sign(off) * Math.max(22, Math.min(260, Math.abs(off) * 1.6));
    const r = a.scale * a.c.size * 0.36;
    const floor = jar.y + jar.h - (a.c.animal ? r * 1.25 + 18 : r); // animals stand above their name
    a.x += a.vx * dt; a.y += a.vy * dt + Math.sin(now * 2 + a.c.voice) * 0.15;
    if (a.x < jar.x + r) { a.x = jar.x + r; a.vx = Math.abs(a.vx); } if (a.x > jar.x + jar.w - r) { a.x = jar.x + jar.w - r; a.vx = -Math.abs(a.vx); }
    if (a.y < jar.y + r) { a.y = jar.y + r; a.vy = Math.abs(a.vy); } if (a.y > floor) { a.y = floor; a.vy = -Math.abs(a.vy); }
    a.angle = Math.max(-0.3, Math.min(0.3, a.vx * 0.004));
    a.look = [Math.sign(a.vx) * 0.7, 0.1];
  }
}

// --- one creature runs across ---
async function run() {
  // Wild words come straight from the original generator. Only children born in the jar are mixed.
  const way = pick([-1, 1]), a = runner = actor(spawnWord(), { wild: true });
  const big = fit(a), small = a.c.animal ? big.scale * 0.66 : Math.min(170, bigSize() * 0.6);
  setLane(a, small);
  const edge = offPage(a);
  Object.assign(a, { x: way > 0 ? -edge : W + edge, y: a.lane ? between(...a.lane) : stage(between(0.3, 0.6)), scale: small, stride: 1, speed: 36, angle: way * Math.PI / 2, running: 1, facing: way });
  const isCut = () => a.caught || winding !== null;
  await scuttle(a, way, W / 2 - way * 60, between(...RUN_IN) * Math.max(0.5, Math.min(1.2, W / 1200)), isCut);
  record(a.word);
  if (!isCut()) {
    const from = { x: a.x, y: a.y, angle: a.angle };
    caption(a.word, "", a);
    const spoken = say(a, isCut);
    await tween(0.2, (t) => {
      const e = ease(t);
      a.x = from.x + (W / 2 - from.x) * e; a.y = from.y + (big.y - from.y) * e; a.angle = from.angle * (1 - e);
      a.scale = small + (big.scale - small) * e + Math.sin(t * Math.PI) * (a.c.animal ? 20 : 60); a.stride = 0.15; a.speed = 5; a.pop = t; a.running = 1 - t;
    });
    if (!a.caught) Object.assign(a, fit(a)); // The jar may have moved meanwhile.
    await spoken;
    // Time to read the word aloud. Long words stay longer.
    await until((gone) => isCut() || gone > 1.3 + a.word.length * 0.12);
  }
  if (a.caught) return caught(a);
  leave(a, way);
  // The word stays on the page until the next creature says its own.
  // An animal takes its word along, so the next one waits until there is room.
  await until((gone) => isCut() || queued || (a.c.animal ? gone > 4.5 || a.gone || Math.abs(a.x - W / 2) > Math.min(W * 0.4, 420) : gone > 1.8));
}

/** Keeps the board below the buttons and the feet above the jar. */
function setLane(a, scale) {
  if (!a.c.animal) { a.lane = undefined; return; }
  const unit = scale * a.c.size / 2.6, low = ground() - a.foot * unit;
  a.lane = [Math.min(low, ceiling() + boardSize(a.word, fontOf(a, scale)).h + a.top * unit), low];
}
/** Boards shrink with the animal, but they stay readable. */
const fontOf = (a, scale) => Math.min(a.font * 1.1, Math.max(Math.min(30, a.font), a.font * scale / a.full));
/** How far outside the page nothing of it shows. */
const offPage = (a) => (a.c.animal ? Math.max(140, boardSize(a.word, a.font).w / 2 + 40) : 140);

function scuttle(a, way, goal, speed, isCut) {
  let heading = 0, pace = 1, change = 0, dots = 0;
  return until((_, dt) => {
    if (isCut()) return true;
    if (pair) dt *= 1200 / speed; // Whoever is still on stage clears off for the couple.
    if ((change -= dt) < 0) { change = between(0.08, 0.25); pace = between(0.6, 1.4); heading = between(-0.5, 0.5) + ((a.lane ? (a.lane[0] + a.lane[1]) / 2 : stage(0.42)) - a.y) / (stage(1) - stage(0)) * 0.9; tick(); }
    a.x += way * Math.cos(heading) * speed * pace * dt;
    a.y = Math.max(a.lane?.[0] ?? stage(0.2), Math.min(a.lane?.[1] ?? stage(0.8), a.y + Math.sin(heading) * speed * pace * dt));
    a.angle += (way * (Math.PI / 2 + heading) - a.angle) * Math.min(1, dt * 12);
    if ((dots -= speed * pace * dt) < 0) { dots = 26; stains.push({ x: a.x + between(-16, 16), y: a.y + between(-20, 20), r: between(1, 3.6), angle: 0, stretch: 1, ink: a.c.inks[1], life: 0.7 }); tick(); }
    return (goal - a.x) * way < 0;
  });
}

/** It goes on its own time, while the next one is already on its way. */
function leave(a, way) {
  const isHurried = winding !== null, big = a.scale, small = Math.min(170, bigSize() * 0.6);
  Object.assign(a, { pop: 0, stride: 0.45, speed: isHurried ? 30 : 7, look: [-0.8 * way, 0.2], running: isHurried ? 1 : 0.35 });
  const next = a.c.animal ? big * 0.75 : Math.max(small * 1.1, big * 0.6), edge = offPage(a) + 20;
  if (a.c.animal) { if (!a.font) fit(a); setLane(a, next); }
  tween(0.5, (t) => { if (!a.caught) a.scale = big + (next - big) * t; });
  scuttle(a, way, way > 0 ? W + edge : -edge, isHurried ? 1100 : between(...SNEAK_OUT), () => a.caught).then(() => { if (a.caught) return caught(a); a.gone = true; actors.delete(a); if (a === named && a.c.animal && !$("note").textContent) $("note").textContent = a.word; });
}

async function caught(a) {
  a.wild = false; a.running = 0;
  if (a === named) caption(a.word, a.c.animal ? `${a.word} złapany!` : "złapany!", a);
  burst(a.x, a.y, a.c.inks[0], 18, 120); splat(1.4);
  await dropInJar(a);
}

// --- the tape ---
// Every word that came by, oldest first. `winding` is the place on the tape that is being looked at,
// or null while new creatures keep coming.
let tape = [], winding = null;
try { tape = (JSON.parse(localStorage.getItem(SAVE_TAPE)) ?? []).filter((w) => typeof w === "string"); } catch {}

let parentsOf = {};
try { parentsOf = JSON.parse(localStorage.getItem(SAVE_PARENTS)) ?? {}; } catch {}
function rememberParents(word, a, b) {
  parentsOf[word] = [a, b];
  parentsOf = Object.fromEntries(Object.entries(parentsOf).slice(-200));
  try { localStorage.setItem(SAVE_PARENTS, JSON.stringify(parentsOf)); } catch {}
}
function record(word) {
  tape.push(word);
  if (tape.length > TAPE_LIMIT) { tape.shift(); $("film").firstChild?.remove(); if (winding) winding--; }
  try { localStorage.setItem(SAVE_TAPE, JSON.stringify(tape)); } catch {}
  const item = makeFrame(word);
  $("film").append(item); markTape();
  item.animate([{ transform: "translateY(-14px) scale(.3) rotate(-12deg)", opacity: 0 }, { transform: "scale(1.12) rotate(3deg)", opacity: 1, offset: 0.6 }, { transform: "none" }], { duration: 380, easing: "ease-out" });
}
function makeFrame(word) {
  const item = document.createElement("li"), button = document.createElement("button"), name = document.createElement("span"), c = growNow(word);
  paint(c, 132, { phase: 5, stride: 0.2, look: [0, 0] });
  name.textContent = word;
  button.append(c.canvas, name);
  button.onclick = () => { windTo([...$("film").children].indexOf(item)); button.blur(); };
  item.append(button);
  return item;
}
function drawTape() { $("film").replaceChildren(...tape.map(makeFrame)); markTape(); }
function markTape() {
  const items = [...$("film").children], at = winding ?? items.length - 1;
  items.forEach((item, i) => {
    item.classList.toggle("kept", isInJar(tape[i]));
    if (i === at) item.firstChild.setAttribute("aria-current", "true"); else item.firstChild.removeAttribute("aria-current");
  });
  const film = $("film"), item = items[at];
  if (item) film.scrollTo({ left: item.offsetLeft - (winding === null ? film.clientWidth : (film.clientWidth - item.offsetWidth) / 2), behavior: "smooth" });
  $("play").classList.toggle("stopped", winding !== null);
  $("play").setAttribute("aria-label", winding === null ? "Zatrzymaj" : "Puść dalej");
}
function windTo(i) {
  if (meeting || !hasStarted || !tape.length) return;
  winding = i >= tape.length ? null : Math.max(0, i);
  markTape();
}
/** Back goes to the creature that just left, or one further if the last one is still posing. */
function wind(by) {
  if (winding !== null) return windTo(winding + by);
  if (by > 0) return;
  const isPosing = runner && !runner.caught && runner.wild && named === runner && runner.running < 0.3;
  windTo(tape.length - (isPosing ? 2 : 1));
}
function playOrPause() { windTo(winding === null ? tape.length - 1 : tape.length); }
$("back").onclick = () => wind(-1); $("ahead").onclick = () => wind(1); $("play").onclick = playOrPause;

/** Shows creatures from the tape, one at a time, for as long as you like. */
async function watchTape() {
  let shown = tape.length, a;
  const slideOut = (old, way) => { const { x } = old; old.wild = false; tween(0.22, (t) => { old.x = x - way * t * W * 0.8; }).then(() => actors.delete(old)); };
  while (winding !== null) {
    const i = winding, way = i >= shown ? 1 : -1;
    if (a) slideOut(a, way);
    shown = i;
    a = runner = actor(tape[i], { wild: !isInJar(tape[i]), parents: parentsOf[tape[i]], x: W / 2 + way * W * 0.8, stride: 0.15, speed: 5, pop: 1 });
    Object.assign(a, fit(a));
    caption(a.word, isInJar(a.word) ? "już w słoiku" : "", a);
    const isCut = () => a.caught || winding !== i;
    await tween(0.2, (t) => { a.x = W / 2 + way * W * 0.8 * (1 - ease(t)); });
    if (!isCut()) await say(a, isCut);
    a.pop = 0.2;
    await until(isCut);
    if (a.caught) { const old = a; a = undefined; await caught(old); await until(() => winding !== i); }
  }
  if (a) { if (a.wild) leave(a, 1); else slideOut(a, -1); }
}

// --- breeding on request ---
/** Unfolds a button in the margin for a moment. On a touch screen nothing hovers, so a tap does this too. */
const told = new Map();
function tell(button, ms = 1400) {
  button.classList.add("told"); clearTimeout(told.get(button));
  told.set(button, setTimeout(() => button.classList.remove("told"), ms));
}
let hintUntil = 0;
function showQueue() {
  $("breed").children[1].textContent = now < hintUntil ? "Złap najpierw dwa" : queued ? `Gody: ${queued} w kolejce` : "Gody"; $("breed").children[2].textContent = inJar.length || "";
}
/** Every press asks for one more couple. It starts as soon as the creature on stage is done. */
function askToBreed() {
  if (!hasStarted) return;
  openJar();
  if (inJar.length < 2) { hintUntil = now + 2.5; tell($("breed"), 2500); showQueue(); setTimeout(showQueue, 2700); return; }
  queued = Math.min(QUEUE_LIMIT, queued + 1);
  if (winding !== null) windTo(tape.length);
  showQueue();
}
$("breed").onclick = () => { askToBreed(); $("breed").blur(); };

/** Two from the jar, strangers if there are any left, swim up to each other. */
async function matchmake() {
  await until(() => jarOpen === 1);
  const couples = inJar.flatMap((a, i) => inJar.slice(i + 1).map((b) => [a, b])).filter(([a, b]) => a.swims && b.swims);
  const strangers = couples.filter(([a, b]) => !a.mates.has(b));
  queued--;
  if (!couples.length) return showQueue();
  // Equals like each other best, because only they have a child of a higher kind.
  const free = strangers.length ? strangers : couples, equals = free.filter(([a, b]) => lookOf(a.word) === lookOf(b.word));
  pair = pick(equals.length && Math.random() < 0.75 ? equals : free);
  const [a, b] = pair;
  showQueue();
  a.pop = b.pop = 1;
  caption();
  await until((gone) => {
    const dx = b.x - a.x, dy = b.y - a.y, far = Math.hypot(dx, dy) || 1;
    for (const [one, way] of [[a, 1], [b, -1]]) { one.vx = way * dx / far * 420; one.vy = way * dy / far * 200; }
    return far < (a.scale * a.c.size + b.scale * b.c.size) * 0.27 || gone > 2.5;
  });
  await meet(pair);
}

// --- two of them met ---
let myVote;
const vote = (answer) => { if (meeting && myVote === undefined) myVote = answer; };
$("yes").onclick = () => vote(true); $("no").onclick = () => vote(false);

async function meet([a, b]) {
  openJar(); await until(() => jarOpen === 1);
  meeting = true; myVote = undefined; markTape();
  a.mates.add(b); b.mates.add(a);
  if (a.x > b.x) [a, b] = [b, a];
  a.swims = b.swims = false;
  const isSigned = Boolean(a.c.animal || b.c.animal), lean = isSigned ? 0.03 : 0.1, size = Math.min(bigSize() * 0.92, W * 0.46);
  const apart = isSigned ? Math.min(W * 0.248, 270) : Math.min(size * 0.52, W * 0.24);
  const [forA, forB] = [a, b].map((one) => (one.c.animal ? fit(one, apart * 2 - 10) : { ...fit(one), scale: Math.min(size, fit(one).scale) })), ends = [forA, forB];
  const starts = [a, b].map(({ x, y, scale, angle }) => ({ x, y, scale, angle }));
  await tween(0.7, (t) => [a, b].forEach((one, i) => {
    const s = starts[i], e = ease(t);
    one.x = s.x + (W / 2 + (i ? apart : -apart) - s.x) * e; one.y = s.y + (ends[i].y - s.y) * e; one.scale = s.scale + (ends[i].scale - s.scale) * e; one.angle = s.angle * (1 - e);
  }));
  a.facing = 1; b.facing = -1;
  a.look = [1, 0]; b.look = [-1, 0]; a.pop = b.pop = 0.6;
  const plain = [a, b].filter((one) => !one.c.animal);
  caption((plain.length === 1 ? plain : [a, b]).map((one) => one.word).join(" + "), "Wpadły na siebie. Warto?");
  $("vote").style.visibility = "visible";
  let friend; // The second player is a coin for now.
  wait(between(1, 3)).then(() => { friend = Math.random() < 0.6; if (myVote === undefined) $("note").textContent = "Wpadły na siebie. Warto? (kolega już wie)"; });
  await until((gone) => { a.y = forA.y + Math.sin(gone * 5) * 7; b.y = forB.y + Math.sin(gone * 5 + 2) * 7; a.angle = lean + Math.sin(gone * 3) * 0.6 * lean; b.angle = -lean + Math.sin(gone * 3.4) * 0.6 * lean; return myVote !== undefined; });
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
  pair = undefined; meeting = false; keepOpen(4);
  showQueue();
}

async function procreate(a, b) {
  const ax = a.x, bx = b.x, y = (a.y + b.y) / 2;
  await tween(0.3, (t) => { a.x = ax - 50 * ease(t); b.x = bx + 50 * ease(t); });
  await tween(0.16, (t) => { a.x = ax - 50 + (W / 2 - ax + 50) * t * t; b.x = bx + 50 + (W / 2 - bx - 50) * t * t; });
  splat();
  a.stride = b.stride = 1; a.speed = b.speed = 40;
  await tween(1.5, (t) => { for (const one of [a, b]) { one.x = W / 2 + between(-1, 1) * 26 * t; one.y = y + between(-1, 1) * 18 * t; one.angle += between(-0.25, 0.3); } if (Math.random() < 0.3) burst(W / 2, y, pick([a, b]).c.inks[0], 2, 260); });
  splat(0.6); burst(W / 2, y, a.c.inks[0], 40, 300); burst(W / 2, y, b.c.inks[1], 40, 300);
  let word = breed(a.word, b.word);
  for (let i = 0; i < 8 && isInJar(word); i++) word = breed(a.word, b.word);
  const look = childLook(lookOf(a.word), lookOf(b.word)), isFirst = level(look) > era;
  rememberLook(word, look); record(word); rememberParents(word, a.word, b.word);
  if (isFirst) { era = level(look); saveTime(); }
  const child = actor(word, { x: W / 2, y, scale: 1, speed: 3, stride: 0.2 });
  child.mates.add(a).add(b); a.mates.add(child); b.mates.add(child);
  dropInJar(a); dropInJar(b);
  const grown = fit(child);
  await tween(0.5, (t) => { child.y = y + (grown.y - y) * ease(t); child.scale = Math.max(1, grown.scale * (ease(t) + Math.sin(t * Math.PI) * 0.25)); child.pop = t; });
  caption(child.word, `${a.word} + ${b.word}${isFirst ? `. ${FIRSTS[era]}` : ""}`, child);
  if (isFirst) fanfare();
  await say(child);
  await wait(2.2);
  await dropInJar(child);
}

// --- input ---
const isInReach = (a) => a.wild && !a.caught && a.x > -60 && a.x < W + 60;
/** Catches the creature whose word is on the page, also when it has already left. No aiming needed. */
function take() {
  if (!named || $("take").hidden) return;
  if (actors.has(named) && isInReach(named)) named.caught = true;
  else if (!named.caught) { const { word } = named; actors.delete(named); named = actor(word, { x: W / 2, y: stage(0.36), scale: 40 }); named.caught = true; caught(named); }
}
$("take").onclick = () => { take(); $("take").blur(); };
canvas.addEventListener("pointermove", (e) => { if (jarOpen && e.clientY > jar.y) keepOpen(2.5); });
canvas.addEventListener("pointerdown", ({ clientX: x, clientY: y }) => {
  const distance = (a) => Math.hypot(a.x - x, a.y - y);
  const [target] = [...actors].filter((a) => isInReach(a) && distance(a) < Math.max(80, a.scale * 0.5)).sort((a, b) => distance(a) - distance(b));
  if (target) { target.caught = true; return; }
  if (y < jar.y) { isJarWanted = false; return; }
  const poked = inJar.find((a) => jarOpen && a.swims && distance(a) < a.scale * 0.42);
  if (poked && !meeting && !runner?.talking) { keepOpen(5); poked.pop = 1; poked.shows = true; caption(poked.word, parentsOf[poked.word]?.join(" + ") ?? "", poked); say(poked).then(() => { poked.pop = 0; return wait(1.8); }).then(() => { poked.shows = false; }); }
});

// --- forever ---
function fanfare() {
  if (!audio) return;
  [523, 659, 784, 1047].forEach((pitch, i) => {
    const t = audio.currentTime + i * 0.11, o = audio.createOscillator(), v = audio.createGain();
    o.type = "triangle"; o.frequency.value = pitch;
    v.gain.setValueAtTime(0.16, t); v.gain.exponentialRampToValueAtTime(0.001, t + (i === 3 ? 0.7 : 0.16));
    o.connect(v).connect(audio.destination); o.start(t); o.stop(t + 0.75);
  });
}
let isSaving = false;
async function remember() {
  if (!named || isSaving) return;
  const { word } = named;
  if (hall.has(word)) return hall.open(word);
  isSaving = true;
  try {
    const { legend, isNew } = await hall.remember(word, lookOf(word), parentsOf[word]);
    if (named?.word === word) { showDeeds(); if (!isNew) $("note").textContent = `Ktoś był szybszy. Wisi jako nr ${legend.id}.`; }
    fanfare(); await hang(legend);
  } catch (error) { if (named?.word === word) $("note").textContent = `Nie udało się: ${error.message}`; }
  isSaving = false;
}
/** A flash, a framed photo, and up it goes to the gallery. */
async function hang({ word, look, id, drawing }) {
  const p = portrait(word, look, 340, drawing), photo = document.createElement("div"), plate = document.createElement("b");
  paint(p.c, p.size, { phase: 5, stride: 0.2, open: 0.3, pop: 0.6, look: [0, 0] });
  photo.className = "hanging"; plate.textContent = `nr ${id}`; photo.append(p.frame, plate);
  photo.style.top = `${stage(0.36)}px`;
  document.body.append(photo);
  $("flash").animate([{ opacity: 0.85 }, { opacity: 0 }], 450);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, to = $("gallery").getBoundingClientRect();
  const dx = to.x + to.width / 2 - W / 2, dy = to.y + to.height / 2 - stage(0.36), at = "translate(-50%, -50%)";
  await photo.animate(calm ? [{ opacity: 1, transform: at }, { opacity: 0, transform: at }] : [
    { transform: `${at} scale(.6) rotate(-9deg)`, easing: "cubic-bezier(.2,1.6,.4,1)" }, { transform: `${at} scale(1) rotate(3deg)`, offset: 0.18 },
    { transform: `${at} scale(1) rotate(3deg)`, offset: 0.68, easing: "cubic-bezier(.6,0,.9,.5)" }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.08) rotate(-20deg)` },
  ], calm ? 1200 : 1700).finished;
  photo.remove();
  if (!calm) $("gallery").animate([{ rotate: "0deg" }, { rotate: "-6deg" }, { rotate: "5deg" }, { rotate: "0deg" }], 350);
}
$("forever").onclick = () => { remember(); $("forever").blur(); };
$("gallery").onclick = () => hall.open();
hall.onToggle((isOpen) => { if (!isOpen) showDeeds(); });
hall.load().then(() => { regrow(); showDeeds(); }, () => {}); // Without the server the rest still works.
const wanted = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ""; } };
if (wanted()) hall.open(wanted());
addEventListener("hashchange", () => { if (wanted()) hall.open(wanted()); });

/** Draws everyone again, once the hall has told which words have an older face. */
function regrow() {
  for (const a of actors) { a.c = growNow(a.word); a.painted = false; a.font = a.lane = undefined; if (a.swims) a.scale = jarScale(a); }
  if (runner && actors.has(runner) && !runner.swims && !runner.drops && !runner.running && !meeting) Object.assign(runner, fit(runner));
  if (named) caption(named.word, $("note").textContent, named);
  drawTape();
}
// The animals are silent until you ask for their noises. The choice is remembered.
let isLoud = false;
try { isLoud = localStorage.getItem(SAVE_SOUND) === "on"; } catch {}
const mutes = document.querySelectorAll(".mute");
function showSound() {
  letThemSpeak(isLoud);
  for (const b of mutes) { b.setAttribute("aria-pressed", isLoud); b.setAttribute("aria-label", "Odgłosy zwierząt"); b.lastElementChild.textContent = isLoud ? "wycisz odgłosy" : "włącz odgłosy"; }
}
function switchSound() {
  isLoud = !isLoud;
  try { localStorage.setItem(SAVE_SOUND, isLoud ? "on" : "off"); } catch {}
  showSound();
  // Lets you hear at once that it works.
  if (isLoud && hasStarted && !hall.isOpen && runner && actors.has(runner) && !runner.caught && !meeting) say(runner);
}
for (const b of mutes) b.onclick = () => { switchSound(); b.blur(); };
for (const b of $("margin").children) b.addEventListener("pointerup", () => tell(b));
showSound();
addEventListener("keydown", (e) => {
  if (hall.isOpen || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === "f") remember();
  if (e.key === " " && !meeting) { e.preventDefault(); take(); }
  if (e.key === "m") switchSound();
  if (e.key === "p") playOrPause();
  if (e.key === "g") askToBreed();
  if (e.key === "Escape") isJarWanted = false;
  // The arrows answer a question if there is one, and otherwise wind the tape.
  if (e.key === "ArrowLeft") meeting ? vote(true) : wind(-1);
  if (e.key === "ArrowRight") meeting ? vote(false) : wind(1);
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
// Ways to get around. The creature is already turned the way it runs, so -y is forward.
const gaits = {
  // Animals stay upright and bounce along on their legs.
  gallop: (a, much, size) => { g.rotate(-a.angle + Math.sin(a.phase * 0.5) * 0.1 * much); g.translate(0, -Math.abs(Math.sin(a.phase)) * size * 0.05 * much); },
  hop: (a, much, size) => { const up = Math.abs(Math.sin(a.phase * 0.35)); g.translate(Math.cos(a.angle) * 0 - Math.sin(a.angle) * up * size * 0.3 * much, -Math.cos(a.angle) * up * size * 0.3 * much); g.scale(1 - up * 0.2 * much, 1 + up * 0.35 * much); },
  roll: (a, much) => g.rotate(much > 0.9 ? a.phase * 0.45 : 0),
  backwards: (a, much) => g.rotate(much > 0.3 ? Math.PI : 0),
  upright: (a, much) => g.rotate(-a.angle + Math.sin(a.phase * 0.5) * 0.35 * much),
  accordion: (a, much) => { const k = Math.sin(a.phase * 0.5) * 0.4 * much; g.scale(1 - k * 0.6, 1 + k); },
  wobble: (a, much) => g.rotate(Math.sin(a.phase * 0.6) * 0.6 * much),
};
/** The board swings behind the animal's movement, as if it were heavy. */
function holdSign(a, dt, facing) {
  const wants = a.shows || (!a.swims && !a.drops) ? 1 : 0;
  a.hold = Math.max(0, Math.min(1, (a.hold ?? wants) + (wants ? 7 : -7) * dt));
  if (!a.hold) { a.lastX = a.x; return; }
  if (!a.font) fit(a);
  const speed = dt ? (a.x - (a.lastX ?? a.x)) / dt : 0, sway = Math.sin(now * 2.4 + a.c.voice) * 0.045 + Math.sin(now * 38) * a.open * 0.03;
  a.lastX = a.x; a.turn ??= 0; a.turning ??= 0;
  a.turning += ((Math.max(-0.2, Math.min(0.2, -speed * 0.0005)) - a.turn) * 90 - a.turning * 8) * dt; a.turn += a.turning * dt;
  return { word: a.word, font: fontOf(a, a.scale), unit: a.scale * a.c.size / 2.6, top: a.top, turn: Math.max(-0.35, Math.min(0.35, a.turn)) + sway, facing, hold: a.hold };
}
function drawActor(a, dt) {
  a.phase += a.speed * dt;
  a.open += ((a.talking ? a.talking.loud() : 0) - a.open) * Math.min(1, dt * 22);
  if ((a.nextBlink -= dt) < -0.13) a.nextBlink = between(1.5, 5);
  const size = a.scale * a.c.size * a.c.extent / 1.3;
  // Only animals have a front, and they are drawn looking right.
  const facing = a.c.animal && (a.swims ? a.vx || a.facing : a.facing) < 0 ? -1 : 1;
  // Creatures in the jar are repainted every third frame.
  if (!a.swims || !a.painted || (frame + a.c.voice) % 3 === 0) { paint(a.c, size * dpr * (a.swims ? 0.7 : 1), { ...a, carries: a.hold > 0.5, look: [a.look[0] * facing, a.look[1]], blink: a.nextBlink < 0 ? 1 : 0 }); a.painted = true; }
  const sign = a.c.animal && holdSign(a, dt, facing);
  g.save(); g.translate(a.x, a.y); g.rotate(a.angle);
  if (a.running) gaits[a.c.gait]?.(a, a.running, size);
  if (sign && a.hold > 0.5) drawHolder(g, a.c, sign);
  g.scale(facing, 1); g.drawImage(a.c.canvas, -size / 2, -size / 2, size, size); g.scale(facing, 1);
  if (sign) drawBoard(g, a.c, sign);
  g.restore();
  if (a.swims && !(a.hold > 0.3)) { g.fillStyle = "#14141c"; g.font = '600 13px "Playpen Sans", sans-serif'; g.textAlign = "center"; g.fillText(a.word, a.x, Math.min(jar.y + jar.h - 10, a.y + a.scale * a.c.size * 0.5 + 6)); }
}

let before;
function loop(time) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (time - (before ?? time)) / 1000);
  before = time;
  if (hall.isOpen) return; // The parade waits.
  now += dt; frame++;
  for (const w of [...waiting]) { w.gone += dt; if (w.step(w.gone, dt)) { waiting.delete(w); w.done(); } }
  passTime(dt); moveJar(dt); swim(dt);
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  stains = stains.filter((s) => (s.life -= dt * 0.09) > 0).slice(-500);
  for (const s of stains) { g.fillStyle = `rgb(${s.ink.join(" ")} / ${Math.min(0.85, s.life)})`; g.beginPath(); g.ellipse(s.x, s.y, s.r * s.stretch, s.r, s.angle, 0, 7); g.fill(); }
  if (jarOpen) {
    drawJar(false);
    for (const a of actors) if (a.swims && !a.shows) drawActor(a, dt);
    drawJar(true);
    for (const a of actors) if (a.swims && a.shows) drawActor(a, dt);
  }
  for (const a of actors) if (!a.swims) drawActor(a, dt);
  drawSpit(dt);
}
requestAnimationFrame(loop);

// The eyes in the title follow the pointer.
addEventListener("pointermove", ({ clientX, clientY }) => {
  if ($("start").hidden) return;
  for (const eye of document.querySelectorAll("#title .eye")) {
    const { left, top, width, height } = eye.firstChild.getBoundingClientRect(), dx = clientX - left - width / 2, dy = clientY - top - height / 2, far = Math.hypot(dx, dy) || 1, reach = Math.min(1, far / 60) * 42;
    eye.lastChild.setAttribute("transform", `translate(${dx / far * reach} ${dy / far * reach})`);
  }
});

let hasStarted = false;
drawTape(); showQueue();
$("go").onclick = async () => {
  hasStarted = true;
  $("start").hidden = true;
  $("go").blur();
  audio = speakers();
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem(SAVE)) ?? []; } catch {}
  for (const word of saved.slice(-JAR_LIMIT)) settle(actor(word, { x: jar.x + jar.w * Math.random(), y: jar.y + jar.h * 0.5 }));
  await wait(0.5);
  for (;;) { if (winding !== null) await watchTape(); else if (pair) await meet(pair); else if (queued) await matchmake(); else await run(); await wait(between(0.1, 0.5)); }
};

window.cjernawik = { askToBreed, get queued() { return queued; }, inJar, actors, hall, remember, get runner() { return runner; }, get meeting() { return meeting; }, get pair() { return pair; }, take, vote, wind, windTo, playOrPause, get tape() { return tape; }, get jarOpen() { return jarOpen; }, get winding() { return winding; }, get named() { return named; }, DAY, get age() { return age; }, set age(seconds) { age = seconds; }, get era() { return era; }, looks: () => looks };
