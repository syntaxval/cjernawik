import { openTaste } from "./taste.js";
import { openWorld, canMate, SIZE } from "./world.js";
import { grow, paint } from "./creature.js";
import { level, ERAS, FIRSTS, LADDER } from "./evolution.js";
import { DAY, date, darkness, drawSky } from "./sky.js";
import { showWord } from "./letters.js";
import { reach, boardSize, drawHolder, drawBoard } from "./sign.js";
import { call, howl, speakers, letThemSpeak, hold } from "./noises.js";
import { WEAPONS, pickWeapon, drawHand, drawBomb, drawRemains, explode, whoosh, hiss, bang } from "./boom.js";
import { drawCarpet, drawCrown, throwConfetti, drawConfetti, topOf, beat, boing } from "./parade.js";
import { poem } from "./poem.js";
import { person, lastName, fullName, nameTag, origin, mutantTitle, heirLine, markNames } from "./names.js";
import { starTile } from "./night.js";
import { hall, portrait } from "./hall.js";
import { readLink } from "./link.js";
import { readRoom, roomLink, newRoom, openRoom, openLobby } from "./net.js";

const $ = (id) => document.getElementById(id);
const canvas = $("page");
let g = canvas.getContext("2d"); // another one for a moment, when a creature is photographed before it blows up
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const between = (a, b) => a + Math.random() * (b - a);
const ease = (t) => 1 - (1 - t) ** 3;
const isCalm = matchMedia("(prefers-reduced-motion: reduce)");
const JAR_LIMIT = 8;
const SAVE = "cjernawik-jar", SAVE_TAPE = "cjernawik-tape", SAVE_PARENTS = "cjernawik-parents", SAVE_SOUND = "cjernawik-sound";
const SAVE_LOOKS = "cjernawik-looks", SAVE_TIME = "cjernawik-time", SAVE_WORLD = "cjernawik-world", SAVE_TASTE = "cjernawik-taste", SAVE_MUTANTS = "cjernawik-mutants";
// The game used to be called Kleksy. Its jar and tape move in, and the old versions keep their own.
try { for (const key of [SAVE, SAVE_TAPE, SAVE_PARENTS, SAVE_SOUND]) { const old = localStorage.getItem(key.replace("cjernawik", "kleksy")); if (old !== null && localStorage.getItem(key) === null) localStorage.setItem(key, old); } } catch {}
// In a room the world belongs to everyone there, so nothing of it touches the saved game of this browser.
const ROOM = readRoom();
const store = ROOM ? { getItem: () => null, setItem() {} } : { getItem: (key) => localStorage.getItem(key), setItem: (key, value) => localStorage.setItem(key, value) };
const TAPE_LIMIT = 60;
const QUIET = 20; // At least this many creatures come by between two night matings.
const QUEUE_LIMIT = 5;
// Pixels per second. In fast, out slowly, so there is time to catch it.
const RUN_IN = [900, 1250], SNEAK_OUT = [70, 115];

// What each word grew into. Words that are not here are wild, so they are the simplest kind.
let looks = {};
try { looks = JSON.parse(store.getItem(SAVE_LOOKS)) ?? {}; } catch {}
const lookOf = (word) => world?.look(word) ?? looks[word] ?? "normal";
function rememberLook(word, look) {
  looks[word] = look;
  // Only words that can still come back are worth keeping.
  looks = Object.fromEntries(Object.entries(looks).filter(([w]) => w === word || tape.includes(w)));
  try { store.setItem(SAVE_LOOKS, JSON.stringify(looks)); } catch {}
}

// Born at night, so they keep their night face by day.
let mutants = new Set();
try { mutants = new Set(JSON.parse(store.getItem(SAVE_MUTANTS)) ?? []); } catch {}
const isMutant = (word) => mutants.has(word) || Boolean(hall.get(word)?.mutant);
function rememberMutants(words) {
  for (const word of words) mutants.add(word);
  mutants = new Set([...mutants].slice(-200));
  try { store.setItem(SAVE_MUTANTS, JSON.stringify([...mutants])); } catch {}
}

// --- the calendar ---
// It counts only while the game runs. `era` is the kind that more than half of the world has reached, and it never goes back.
// `quiet` counts the creatures that came by since the last night mating.
let age = 0, era = 0, savedAt = 0, quiet = 0;
try { const saved = JSON.parse(store.getItem(SAVE_TIME)); if (Number.isFinite(saved?.age)) { age = savedAt = saved.age; era = ERAS[saved.era] ? saved.era : 0; quiet = saved.quiet || 0; } } catch {}
function saveTime() { savedAt = age; try { store.setItem(SAVE_TIME, JSON.stringify({ age, era, quiet })); } catch {} }
let shownDate, shownMany;
/** The hours in which creatures have their night face. */
const isNightNow = () => darkness(age) > 0.5;
for (const [i, count] of [90, 60].entries()) $("night").children[i].style.backgroundImage = starTile(count);
function showDate() {
  const { day, weekday } = date(age), next = Math.min(era + 1, ERAS.length - 1), many = world.count(next), text = `${day} ${era} ${many}`;
  drawSky($("sky"), age);
  const dark = darkness(age), mix = (from, to) => Math.round(from + (to - from) * dark);
  document.body.style.backgroundColor = `rgb(${mix(251, 221)} ${mix(252, 226)} ${mix(248, 243)})`;
  $("night").style.setProperty("--dark", dark.toFixed(3)); document.body.classList.toggle("night", hasStarted && dark > 0.5);
  if (text === shownDate) return;
  $("day").textContent = `Dzień ${day}`; $("weekday").textContent = weekday; $("era").textContent = ERAS[era].name; $("era").title = ERAS[era].latin;
  // A new era needs more than half of the world. After the last one there is nothing left to count.
  const goal = Math.floor(SIZE / 2) + 1;
  $("progress").hidden = next === era; $("many").textContent = `${Math.min(many, goal)} z ${goal} ${ERAS[next].name.slice(4)}`; $("progress").style.setProperty("--done", Math.min(1, many / goal));
  if (shownMany !== undefined && many > shownMany) $("progress").animate([{ scale: "1" }, { scale: "1.25" }, { scale: "1" }], 500);
  shownMany = many;
  if (shownDate && shownDate.split(" ")[0] !== String(day)) $("day").animate([{ transform: "none" }, { transform: "scale(1.35) rotate(-5deg)" }, { transform: "none" }], 400);
  shownDate = text;
}
function passTime(dt) {
  if (hasStarted && winding === null && $("story").hidden) {
    const wasNight = date(age).isNight, wasDark = isNightNow();
    age += dt;
    if (!wasDark && isNightNow()) howl();
    if (!wasNight && date(age).isNight && !story && net.isHost && quiet >= QUIET && Math.random() < 0.5) mateAtNight();
  }
  if (age - savedAt > 3) saveTime();
  showDate();
}
/** Says what the calendar counts. */
$("calendar").onclick = () => {
  const next = era + 1, goal = Math.floor(SIZE / 2) + 1, many = world.count(next);
  tellNews(ERAS[next] ? `W tym świecie żyje ${SIZE} stworków. ${ERAS[next].name[0].toUpperCase()}${ERAS[next].name.slice(1)} zacznie się, gdy ${goal} z nich to będą ${ERAS[next].kind}. Teraz jest ich ${many}. Rodzą się z godów.` : "To już ostatnia era.");
};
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
  jar.y = jarTop(); liftMargin();
}
/** On a narrow page the open jar reaches the buttons in the margin, so they go up with it. */
function liftMargin() { $("margin").style.translate = jar.x < 66 ? `0 ${Math.min(0, jar.y - 14 - H)}px` : ""; }
/** Where the stage ends: at the jar, or at the row of buttons when the jar is away. */
const shore = () => Math.min(jar.y, H - 54);
addEventListener("resize", resize); resize();
/** A height on the stage, which is what is left between the tape (0) and the shore (1). */
const stage = (part) => { const top = $("tape").offsetHeight; return top + (shore() - 20 - top) * part; };
const bigSize = () => Math.min(W * 0.55, (stage(1) - stage(0)) * 0.7, 420);

/** The highest a board may go, and the ground that animals stand on. */
const ceiling = () => $("tape").offsetHeight + 30, ground = () => shore() - 46;
/** Finds the size and place at which a creature fills the stage. An animal needs room for its board too. */
function fit(a, widest = Math.min(W - (W > 560 ? 160 : 24), 820)) {
  if (!a.c.animal) { // It stands between the buttons and its word.
    const top = ceiling(), scale = Math.min(bigSize(), (stage(0.7) - 4 - top) / (a.c.size * 1.08));
    return { scale, y: Math.max(stage(0.36), top + scale * a.c.size * 0.54) };
  }
  const { top, foot } = reach(a.c), room = ground() - ceiling();
  let font = Math.min(68, Math.max(38, W * 0.075), room * 0.15);
  font *= Math.min(1, Math.min(widest, W > 560 ? widest : W - 128) / boardSize(a.word, font).w); // On a phone the board stays clear of the margin.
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
  const noise = call(a.c, isDark(a));
  a.talking = noise;
  if (a.c.drools) spray(a);
  return until((gone) => isCut() || a.caught && !a.swims || noise.isDone() || gone > 5).then(() => { if (a.talking === noise) a.talking = false; });
}

let isShowcase = false; // Only one creature, from a link.
function showDeeds() {
  $("enter").hidden = !isShowcase || !named;
  $("take").hidden = !named || named.honoured || !named.wild && !named.gone || isInJar(named.word) || world.isDead(named.word);
  $("forever").hidden = !named || named.honoured || isShowcase && !hall.has(named.word) || world.isBlasted(named.word) && !hall.has(named.word);
  $("forever").firstChild.textContent = named && hall.has(named.word) ? "Już w galerii" : "Na gablotę";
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
let mourned; // The word whose last joke is on the page.
/** `words` is one word or a couple. Their first names are thinner. */
function caption(words = "", note = "", creature) {
  named = creature;
  showDeeds();
  const people = [words].flat().filter(Boolean);
  $("words").classList.toggle("couple", people.length > 1);
  showWord($("name"), people.map(fullName).join(" + "), creature?.c.inks[0], [0, 3]); $("note").textContent = note; $("note").classList.toggle("mutant", Boolean(creature && isMutant(creature.word)));
  mourned = undefined; $("heir").replaceChildren();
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
  // The tails of p, g and j hang below the line, so the buttons keep their distance.
  $("deeds").style.top = $("vote").style.top = `${stage(0.7) + $("words").offsetHeight + 20}px`;
}

function burst(x, y, ink, count = 26, reach = 170) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * 7, far = Math.random() ** 1.6 * reach;
    stains.push({ x: x + Math.cos(angle) * far, y: y + Math.sin(angle) * far, r: between(1.5, 11) * (1.15 - far / reach), angle, stretch: 1 + far / reach, ink, life: 1 });
  }
}

// --- the jar ---
const isInJar = (word) => inJar.some((a) => a.word === word);
const save = () => { try { store.setItem(SAVE, JSON.stringify(inJar.map((a) => a.word))); } catch {} showQueue(); };
const jarScale = (a) => Math.min(jar.h * 0.72, W * 0.3, 150) * (a.c.animal ? 0.8 : 1);
function settle(a) {
  if (inJar.some((one) => one !== a && one.word === a.word)) { actors.delete(a); return; }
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

/** It cannot wait to get in: two hops, a somersault and a splash. */
async function leapInJar(a) {
  a.swims = false; a.drops = true; a.stride = 0.6; a.speed = 16; a.pop = 1;
  const isAway = jarOpen < 0.5, door = $("breed").getBoundingClientRect(), inside = jar.x + jar.w * between(0.25, 0.75), end = isAway ? 22 : jarScale(a);
  const goal = isAway ? { x: door.left + 22, y: door.top + 12 } : { x: inside, y: jar.y + 26 }, from = { x: a.x, y: a.y, scale: a.scale }, way = Math.sign(goal.x - from.x) || 1;
  a.facing = way; a.look = [way * 0.8, 0.3];
  // It ducks, and then it goes.
  await tween(0.14, (t) => { a.squash = 0.3 * ease(t); a.angle *= 1 - t; });
  for (const [i, part] of [0.28, 0.55].entries()) {
    const start = a.x, x = from.x + (goal.x - from.x) * part, small = a.scale, next = from.scale + (end - from.scale) * part * 0.8;
    boing(audio, 1 + i * 0.35);
    await tween(0.27, (t) => { a.x = start + (x - start) * t; a.scale = small + (next - small) * t; a.y = from.y - Math.sin(t * Math.PI) * 85; a.angle = way * Math.sin(t * Math.PI * 2) * 0.35; a.squash = 0.3 - 0.55 * Math.sin(t * Math.PI); });
  }
  boing(audio, 1.9);
  const { x, y, scale } = a, high = Math.min(170, Math.max(60, Math.min(y, goal.y) - 40));
  await tween(0.52, (t) => { a.x = x + (goal.x - x) * t; a.y = y + (goal.y - y) * t * t - Math.sin(t * Math.PI) * high; a.scale = scale + (end - scale) * t; a.angle = way * ease(t) * Math.PI * 4; a.squash = -0.12; });
  a.squash = a.angle = 0;
  splat(0.7);
  for (let i = 0; i < (isAway ? 14 : 30); i++) spit.push({ x: goal.x + between(-1, 1) * (isAway ? 10 : 40), y: goal.y, vx: between(-1, 1) * (isAway ? 170 : 260), vy: -between(120, isAway ? 330 : 520), r: between(2, isAway ? 4 : 7), wait: 0, life: between(0.4, 0.9) });
  if (isAway) { a.x = inside; a.y = jar.y + jar.h * 0.55; $("breed").animate([{ rotate: "0deg", scale: "1" }, { rotate: "-16deg", scale: "1.25 .85" }, { rotate: "13deg", scale: ".9 1.2" }, { rotate: "-7deg", scale: "1.05" }, { rotate: "0deg", scale: "1" }], 520); }
  settle(a);
}

function openJar() { isJarWanted = true; keepOpen(4); }
const keepOpen = (seconds) => { closeAt = Math.max(closeAt, now + seconds); };
/** Slides the jar. Whoever is on stage makes room for it. */
function moveJar(dt) {
  if (meeting) isJarWanted = false; // The couple is out, so the stage is theirs.
  else if (queued || pair) isJarWanted = true;
  else if (now > closeAt) isJarWanted = false;
  const next = Math.max(0, Math.min(1, jarOpen + (isJarWanted ? 2.2 : -1.8) * dt));
  if (next === jarOpen) return;
  const before = jar.y; jarOpen = next; jar.y = jarTop(); liftMargin();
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
async function run(given) {
  const { word, way } = given ?? { word: nextVisitor(), way: pick([-1, 1]) };
  if (!given) announce("run", { word, way });
  const a = runner = actor(word, { wild: true });
  const big = fit(a), small = a.c.animal ? big.scale * 0.66 : Math.min(170, bigSize() * 0.6);
  setLane(a, small);
  const edge = offPage(a);
  Object.assign(a, { x: way > 0 ? -edge : W + edge, y: a.lane ? between(...a.lane) : stage(between(0.3, 0.6)), scale: small, stride: 1, speed: 36, angle: way * Math.PI / 2, running: 1, facing: way });
  const isCut = () => a.caught || a.blown || winding !== null || scene;
  await scuttle(a, way, W / 2 - way * 60, between(...RUN_IN) * Math.max(0.5, Math.min(1.2, W / 1200)), isCut);
  record(a.word); quiet++;
  if (!isCut()) {
    const from = { x: a.x, y: a.y, angle: a.angle };
    caption(a.word, family(a.word), a);
    const spoken = say(a, isCut);
    await tween(0.2, (t) => {
      const e = ease(t);
      a.x = from.x + (W / 2 - from.x) * e; a.y = from.y + (big.y - from.y) * e; a.angle = from.angle * (1 - e);
      a.scale = small + (big.scale - small) * e + Math.sin(t * Math.PI) * (a.c.animal ? 20 : 60); a.stride = 0.15; a.speed = 5; a.pop = t; a.running = 1 - t;
    });
    if (!a.caught) Object.assign(a, fit(a)); // The jar may have moved meanwhile.
    await spoken;
    // Time to read the word aloud. Long words stay longer.
    await until((gone) => isCut() || !isHeld(a) && gone > 1.3 + a.word.length * 0.12);
  }
  if (a.caught) return caught(a);
  if (a.blown) return mourn(1.7); // A minute of silence, but shorter.
  leave(a, way);
  // The word stays on the page until the next creature says its own.
  // An animal takes its word along, so the next one waits until there is room.
  await until((gone) => isCut() || queued || (a.c.animal ? gone > 4.5 || a.gone || Math.abs(a.x - W / 2) > Math.min(W * 0.4, 420) : gone > 1.8));
  if (a.blown) await mourn(1.2);
}

/** Too scared to move, or too important. */
const isHeld = (a) => a.doomed || a.honoured;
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
    if (isHeld(a)) return false;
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
  tween(0.5, (t) => { if (!a.caught && !a.honoured) a.scale = big + (next - big) * t; });
  scuttle(a, way, way > 0 ? W + edge : -edge, isHurried ? 1100 : between(...SNEAK_OUT), () => a.caught || a.blown).then(() => { if (a.caught) return caught(a); if (a.blown) return; a.gone = true; actors.delete(a); if (a === named && a.c.animal && ["", family(a.word)].includes($("note").textContent)) $("note").textContent = fullName(a.word); });
}

async function caught(a) {
  a.wild = a.doomed = false; a.running = 0;
  judge(a.word, true);
  if (!world.has(a.word)) { rememberLook(a.word, lookOf(a.word)); world.join(a.word, lookOf(a.word), busyWords()); saveWorld(); }
  if (a === named) caption(a.word, `${a.c.animal ? `${fullName(a.word)} ` : ""}${person(a.word).isWoman ? "złapana" : "złapany"}!`, a);
  burst(a.x, a.y, a.c.inks[0], 18, 120); splat(1.4);
  await leapInJar(a);
}

// --- the tape ---
// Every word that came by, oldest first. `winding` is the place on the tape that is being looked at,
// or null while new creatures keep coming.
let tape = [], winding = null;
try { tape = (JSON.parse(store.getItem(SAVE_TAPE)) ?? []).filter((w) => typeof w === "string"); } catch {}

let parentsOf = {};
try { parentsOf = JSON.parse(store.getItem(SAVE_PARENTS)) ?? {}; } catch {}
function rememberParents(word, a, b) {
  parentsOf[word] = [a, b];
  parentsOf = Object.fromEntries(Object.entries(parentsOf).slice(-200));
  try { store.setItem(SAVE_PARENTS, JSON.stringify(parentsOf)); } catch {}
}

// --- the world ---
let taste;
try { taste = openTaste(JSON.parse(store.getItem(SAVE_TASTE))); } catch { taste = openTaste(); }
function judge(word, isFunny, weight) { taste.judge(word, isFunny, weight); try { store.setItem(SAVE_TASTE, JSON.stringify(taste.save())); } catch {} }
let world;
try { world = openWorld(JSON.parse(store.getItem(SAVE_WORLD)), JSON.parse(store.getItem(SAVE)) ?? [], undefined, taste); } catch { world = openWorld(null, [], undefined, taste); }
if (world.isNew) { // Whoever was in the jar moves in, and the calendar starts from the first day.
  let settlers = [];
  try { settlers = JSON.parse(store.getItem(SAVE)) ?? []; } catch {}
  world = openWorld(null, settlers.filter((w) => typeof w === "string").slice(-JAR_LIMIT), (word) => looks[word] ?? "normal", taste);
  age = 0; era = world.era(); saveTime(); saveWorld();
}
function saveWorld() { try { store.setItem(SAVE_WORLD, JSON.stringify(world.save())); } catch {} }
const family = (word) => [isMutant(word) && mutantTitle(word), origin(word, parentsOf[word])].filter(Boolean).join(", ");
/** Whoever is on the page, in the jar or being looked at. They have no time for love. */
const busyWords = () => [...inJar, ...actors, ...(named ? [named] : [])].map((a) => a.word);

/** The parents make room for two babies. Says whether they are the first of their kind. */
function haveBabies(a, b) {
  const looksBefore = [a, b].map((w) => [w, lookOf(w)]), highest = Math.max(...world.people.map((p) => level(p.look))), { babies, look } = world.mate(a, b);
  for (const [word, was] of [...looksBefore, ...babies.map((w) => [w, look])]) rememberLook(word, was);
  for (const word of babies) rememberParents(word, a, b);
  const isCursed = isNightNow();
  if (isCursed) rememberMutants(babies);
  saveWorld();
  return { babies, look, isCursed, isFirst: level(look) > highest, step: level(look) };
}
function mateAtNight() {
  const couple = world.couple(busyWords());
  if (!couple) return;
  quiet = 0;
  const parents = couple.map((word) => ({ word, look: lookOf(word) })), { babies, isCursed } = haveBabies(...couple);
  story = { parents, babies: babies.map((word) => ({ word, look: lookOf(word) })), stanzas: poem(couple, babies), isCursed };
}
/** The night porter's poem about it, once the stage is free. Nobody new comes and the calendar stops until you have read it. */
async function tellStory() {
  const { parents, babies, stanzas, isCursed } = story;
  $("cursed").hidden = !isCursed;
  if (net.isHost) announce("story", { story });
  const portraits = (people, size) => people.map(({ word, look }) => { const c = grow(word, look), side = document.createElement("figure"), name = document.createElement("figcaption"); paint(c, size * 2, { phase: 5, stride: 0.2, pop: 0.6, look: [0, 0], isNight: true, isMutant: isMutant(word) }); c.canvas.style.width = `${size}px`; name.append(nameTag(word)); side.append(c.canvas, name); return side; });
  let i = 0;
  $("story-title").replaceChildren(nameTag(babies[0].word), " i ", nameTag(babies[1].word));
  $("poem").replaceChildren(...stanzas.map((lines) => { const p = document.createElement("p"); p.append(...lines.map((text) => { const line = document.createElement("span"); line.append(...markNames(text, parents.map((p) => p.word), babies.map((p) => p.word))); line.style.animationDelay = `${0.5 + i++ * 0.35}s`; return line; })); return p; }));
  const cast = (id, title, people, size) => { const label = document.createElement("h3"); label.textContent = title; $(id).replaceChildren(label, ...portraits(people, size)); };
  cast("parents", "Rodzice", parents, 104); cast("babies", "Dzieci", babies, 74);
  isRead = false; $("story").hidden = false; $("story").scrollTop = 0; $("read").focus({ preventScroll: true });
  lullaby();
  await until(() => isRead);
  $("story").hidden = true; story = undefined;
  checkEra();
}
let story, isRead = false;
$("read").onclick = () => { act({ do: "read" }); $("read").blur(); };
$("story").onclick = (e) => { if (e.target === $("story")) act({ do: "read" }); };
function lullaby() {
  if (!audio) return;
  [659, 523, 587, 392, 523].forEach((pitch, i) => {
    const t = audio.currentTime + i * 0.3, o = audio.createOscillator(), v = audio.createGain();
    o.frequency.value = pitch; v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(0.09, t + 0.02); v.gain.exponentialRampToValueAtTime(0.0005, t + 0.9);
    o.connect(v).connect(audio.destination); o.start(t); o.stop(t + 0.95);
  });
}
let newsCount = 0, shoutCount = 0; // Only the latest one may clear the text.
/** Big letters that jump in over the page and fall off again. */
function shout(text, ink, time, top = "") { $("banner").style.top = top; showWord($("banner"), text, ink); const mine = ++shoutCount; wait(time).then(() => { if (mine === shoutCount) showWord($("banner"), ""); }); }
function tellNews(...text) { $("news").replaceChildren(...text); $("news").classList.add("fresh"); const mine = ++newsCount; wait(7).then(() => { if (mine === newsCount) $("news").classList.remove("fresh"); }); }
/** A new era begins when more than half of the world has moved on. */
function checkEra() {
  if (world.era() <= era) return;
  era = world.era(); saveTime();
  const name = ERAS[era].name;
  shout(`${name[0].toUpperCase()}${name.slice(1)}!`, [184, 28, 58], 4.5);
  fanfare(); for (const x of [0.2, 0.5, 0.8]) burst(W * x, stage(0.3), pick([[29, 49, 168], [184, 28, 58], [205, 112, 0], [6, 110, 88]]), 40, 260);
}

/** Usually someone from the world comes by again. Sometimes it is a stranger, who is always the simplest kind. */
function nextVisitor() {
  const busy = new Set(busyWords()), seen = new Set(tape.slice(-8)), free = world.people.filter((p) => !busy.has(p.word)), rested = free.filter((p) => !seen.has(p.word));
  if (Math.random() < 0.3 || !free.length) { let word; do word = world.stranger(); while (busy.has(word)); return word; }
  return pick(rested.length ? rested : free).word;
}
function record(word) {
  tape.push(word);
  if (tape.length > TAPE_LIMIT) { tape.shift(); $("film").firstChild?.remove(); if (winding) winding--; }
  try { store.setItem(SAVE_TAPE, JSON.stringify(tape)); } catch {}
  const item = makeFrame(word);
  $("film").append(item); markTape();
  item.animate([{ transform: "translateY(-14px) scale(.3) rotate(-12deg)", opacity: 0 }, { transform: "scale(1.12) rotate(3deg)", opacity: 1, offset: 0.6 }, { transform: "none" }], { duration: 380, easing: "ease-out" });
}
function makeFrame(word) {
  const item = document.createElement("li"), button = document.createElement("button"), name = document.createElement("span"), c = growNow(word);
  paint(c, 132, { phase: 5, stride: 0.2, look: [0, 0], isMutant: isMutant(word) });
  name.textContent = lastName(word); button.title = fullName(word);
  button.append(c.canvas, name);
  button.onclick = () => { windTo([...$("film").children].indexOf(item)); button.blur(); };
  item.append(button);
  return item;
}
function drawTape() { $("film").replaceChildren(...tape.map(makeFrame)); markTape(); }
function markTape() {
  const items = [...$("film").children], at = winding ?? items.length - 1;
  items.forEach((item, i) => {
    item.classList.toggle("kept", isInJar(tape[i])); item.classList.toggle("blasted", world.isBlasted(tape[i]));
    if (i === at) item.firstChild.setAttribute("aria-current", "true"); else item.firstChild.removeAttribute("aria-current");
  });
  const film = $("film"), item = items[at];
  if (item) film.scrollTo({ left: winding === null ? film.scrollWidth : item.offsetLeft - (film.clientWidth - item.offsetWidth) / 2, behavior: "smooth" });
  const isStopped = winding !== null || isFrozen;
  $("play").classList.toggle("stopped", isStopped); $("calendar").classList.toggle("paused", isStopped);
  $("play").setAttribute("aria-label", !isStopped ? "Zatrzymaj" : "Puść dalej");
}
function windTo(i) {
  if (net.isOn || meeting || parade || !hasStarted || !tape.length) return; // A room has one time for everyone.
  freeze(false);
  winding = i >= tape.length ? null : Math.max(0, i);
  markTape();
}
/** Back goes to the creature that just left, or one further if the last one is still posing. */
function wind(by) {
  if (winding !== null) return windTo(winding + by);
  if (by > 0) return freeze(false);
  const isPosing = runner && !runner.caught && runner.wild && named === runner && runner.running < 0.3;
  windTo(tape.length - (isPosing ? 2 : 1));
}
function playOrPause() { if (winding === null) act({ do: "freeze", on: !isFrozen }); else windTo(tape.length); }

// --- the pause ---
// Everything stops where it is: the canvas, the calendar, the letters and the sounds.
let isFrozen = false, isStale = false, stopped = [];
function freeze(on) {
  if (on === isFrozen || on && !hasStarted) return;
  isFrozen = on; hold(on);
  if (on) { stopped = document.getAnimations().filter((a) => a.playState === "running"); for (const a of stopped) a.pause(); } else { for (const a of stopped) a.play(); stopped = []; }
  $("frozen").hidden = !on; document.body.classList.toggle("frozen", on);
  markTape();
}
$("frozen").onclick = () => act({ do: "freeze", on: false });

// --- a new world ---
/** Forgets everything in this browser. The hall of fame is on the server, so it stays. */
function wipe() {
  hasStarted = false; // Nothing may be saved any more.
  try {
    for (const key of [SAVE_LOOKS, SAVE_TIME, SAVE_WORLD, SAVE_TASTE, SAVE_MUTANTS]) localStorage.removeItem(key);
    // These stay as empty ones. If they were missing, the jar and tape from Kleksy would move in again.
    for (const [key, empty] of [[SAVE, "[]"], [SAVE_TAPE, "[]"], [SAVE_PARENTS, "{}"]]) localStorage.setItem(key, empty);
  } catch {}
  location.reload();
}
let wasFrozen = false;
$("reset").onclick = () => { $("reset").blur(); wasFrozen = isFrozen; freeze(true); $("wipe").showModal(); };
const keepWorld = () => { $("wipe").close(); if (!wasFrozen) freeze(false); };
$("wipe-no").onclick = keepWorld; $("wipe").oncancel = keepWorld; $("wipe-yes").onclick = wipe;
$("back").onclick = () => wind(-1); $("ahead").onclick = () => wind(1); $("play").onclick = playOrPause;

/** Shows creatures from the tape, one at a time, for as long as you like. */
async function watchTape() {
  let shown = tape.length, a;
  const slideOut = (old, way) => { const { x } = old; old.wild = false; tween(0.22, (t) => { old.x = x - way * t * W * 0.8; }).then(() => actors.delete(old)); };
  while (winding !== null) {
    const i = winding, way = i >= shown ? 1 : -1;
    if (a) slideOut(a, way);
    shown = i;
    a = runner = actor(tape[i], { wild: !isInJar(tape[i]) && !world.isDead(tape[i]), x: W / 2 + way * W * 0.8, stride: 0.15, speed: 5, pop: 1 });
    Object.assign(a, fit(a));
    caption(a.word, isInJar(a.word) ? "już w słoju" : world.isBlasted(a.word) ? `${person(a.word).isWoman ? "wysadzona" : "wysadzony"} w powietrze` : world.isDead(a.word) ? `już ${person(a.word).isWoman ? "wymarła" : "wymarł"}, ma tu dzieci` : family(a.word), a);
    const isCut = () => a.caught || a.blown || winding !== i;
    await tween(0.2, (t) => { a.x = W / 2 + way * W * 0.8 * (1 - ease(t)); });
    if (!isCut()) await say(a, isCut);
    a.pop = 0.2;
    await until(isCut);
    if (a.caught) { const old = a; a = undefined; await caught(old); await until(() => winding !== i); }
    else if (a.blown) { a = undefined; await until(() => winding !== i); }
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
  $("breed").children[1].textContent = now < hintUntil ? (!inJar.length ? "Złap panią i pana" : person(inJar[0].word).isWoman ? "Złap jeszcze pana" : "Złap jeszcze panią") : queued ? `Gody: ${queued} w kolejce` : "Gody"; $("breed").children[2].textContent = inJar.length || "";
}
/** Every press asks for one more couple. It starts as soon as the creature on stage is done. */
function askToBreed() {
  if (!hasStarted) return;
  if (!meeting) openJar();
  const lonely = inJar.length < 2 || !inJar.some((a) => canMate(a.word, inJar[0].word));
  if (lonely) { hintUntil = now + 2.5; tell($("breed"), 2500); showQueue(); wait(2.7).then(showQueue); return; }
  if (winding !== null) windTo(tape.length);
  act({ do: "gody" });
}
$("breed").onclick = () => { askToBreed(); $("breed").blur(); };

/** The two light up, the others fade, and a fishing hook comes down for each. */
const hooks = new Set();
let faded = 0;
const topOfHead = (a) => a.y - a.scale * a.c.size * 0.36;
async function hook(couple) {
  for (const a of couple) Object.assign(a, { swims: false, drops: true, pop: 1, look: [0, -0.9], vx: 0, vy: 0, stride: 0.1 });
  const lines = couple.map((a) => ({ a, y: -40 }));
  for (const line of lines) hooks.add(line);
  whoosh(audio);
  await tween(0.4, (t) => { faded = ease(Math.min(1, t * 1.6)); for (const line of lines) { line.a.glow = faded; line.a.angle *= 1 - t; line.y = -40 + (topOfHead(line.a) + 40) * ease(t); } });
  // A short tug, and up they go. The rest happens in meet().
  await tween(0.12, (t) => { for (const { a } of lines) a.squash = -0.16 * t; });
  for (const line of lines) line.isCaught = true;
}
/** Lets go of the couple. The hooks go back up. */
function unhook() {
  for (const line of hooks) { line.isCaught = false; const { y } = line, { x } = line.a; line.x = x; tween(0.3, (t) => { line.y = y - (y + 60) * t * t; }).then(() => hooks.delete(line)); }
}
function drawHook(line) {
  if (line.isCaught) line.y = topOfHead(line.a);
  const x = line.x ?? line.a.x, { y } = line;
  g.save(); g.lineCap = "round"; g.strokeStyle = "#14141c"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, -10); g.lineTo(x, y - 24); g.stroke();
  for (const [width, color] of [[7, "#14141c"], [3.4, "#c3cbd6"]]) { g.lineWidth = width; g.strokeStyle = color; g.beginPath(); g.moveTo(x, y - 22); g.lineTo(x, y + 3); g.arc(x - 9, y + 3, 9, 0, Math.PI * 0.95); g.stroke(); }
  g.restore();
}

/** Two from the jar, strangers if there are any left, are fished out. */
async function matchmake() {
  await until(() => jarOpen === 1);
  const couples = inJar.flatMap((a, i) => inJar.slice(i + 1).map((b) => [a, b])).filter(([a, b]) => a.swims && b.swims && canMate(a.word, b.word));
  const strangers = couples.filter(([a, b]) => !a.mates.has(b));
  queued--;
  if (!couples.length) return showQueue();
  // Equals like each other best, because only they have a child of a higher kind.
  const free = strangers.length ? strangers : couples, equals = free.filter(([a, b]) => lookOf(a.word) === lookOf(b.word));
  pair = pick(equals.length && Math.random() < 0.75 ? equals : free);
  showQueue();
  announce("match", { words: pair.map((a) => a.word) });
  caption();
  await hook(pair);
  await meet(pair);
}

// --- two of them met ---
const VOTING = 20, PATIENCE = 45; // seconds after the first vote, and without any vote
let ballot = { n: -1, votes: new Map() }, outcome;
const vote = (isYes) => { if (meeting && $("vote").style.visibility === "visible" && !$("vote").classList.contains("counted")) act({ do: "vote", n: current.n, isYes }); };
function countVotes() {
  const all = [...ballot.votes.values()], yes = all.filter(Boolean).length;
  return { yes, no: all.length - yes, missing: net.players.filter((id) => !ballot.votes.has(id)).length };
}
/** Until the count, a room sees only how many have voted and not what they chose. `result` puts the numbers on the buttons. */
function showVotes(left, result) {
  const { yes, no, missing } = countVotes(), mine = ballot.votes.get(net.you), voted = yes + no;
  // Safari drops a click when the text under the pointer is replaced meanwhile, so it changes only when it has to.
  const write = (place, text) => { if (place.textContent !== text) place.textContent = text; };
  write($("yes").firstChild, `Warto!${result ? ` ${result.yes}` : ""}`); write($("no").firstChild, `Szkoda czasu${result ? ` ${result.no}` : ""}`);
  $("yes").setAttribute("aria-pressed", mine === true); $("no").setAttribute("aria-pressed", mine === false);
  $("vote").classList.toggle("counted", Boolean(result));
  $("yes").classList.toggle("won", result?.yes > result?.no); $("no").classList.toggle("won", result?.no > result?.yes);
  if (net.isOn) write($("note"), result ? `${result.isTie ? "Remis!" : result.yes + result.no ? "Głosy policzone." : "Nikt nie głosował."}` : `Wpadły na siebie. Warto? Głosowało: ${voted} z ${voted + missing}${left === undefined ? "" : `, zostało ${left} s`}`);
}
$("yes").onclick = () => vote(true); $("no").onclick = () => vote(false);

async function meet([a, b]) {
  openJar(); await until(() => jarOpen === 1);
  meeting = true; closeAt = 0; markTape();
  const { n } = current;
  if (ballot.n !== n) ballot = { n, votes: new Map() };
  a.mates.add(b); b.mates.add(a);
  if (a.x > b.x) [a, b] = [b, a];
  a.swims = b.swims = false;
  const isSigned = Boolean(a.c.animal || b.c.animal), lean = isSigned ? 0.03 : 0.1, size = () => Math.min(bigSize() * 0.92, W * 0.46);
  const apart = () => (isSigned ? Math.min(W * 0.248, 270) : Math.min(size() * 0.52, W * 0.24));
  // The jar goes away at once and the stage grows, so their places are measured again until it is gone.
  let ends;
  const measure = () => { ends = [a, b].map((one) => (one.c.animal ? fit(one, apart() * 2 - 10) : { ...fit(one), scale: Math.min(size(), fit(one).scale) })); };
  const starts = [a, b].map(({ x, y, scale, angle }) => ({ x, y, scale, angle }));
  a.drops = b.drops = false;
  boing(audio, 1.2); splat(0.8);
  for (const { x, y } of starts) for (let i = 0; i < 16; i++) spit.push({ x: x + between(-24, 24), y: Math.max(jar.y, y - 40), vx: between(-190, 190), vy: -between(200, 560), r: between(2, 6), wait: between(0, 0.08), life: between(0.4, 0.9) });
  // They fly up a bit too high and drop back. The others stay behind in the dark.
  await tween(0.5, (t) => [a, b].forEach((one, i) => {
    if (!i) measure();
    const s = starts[i], e = 1 + 2.3 * (t - 1) ** 3 + 1.3 * (t - 1) ** 2;
    one.glow = 1 - t; one.squash = -0.2 * (1 - t);
    one.x = s.x + (W / 2 + (i ? apart() : -apart()) - s.x) * e; one.y = s.y + (ends[i].y - s.y) * e; one.scale = s.scale + (ends[i].scale - s.scale) * e; one.angle = s.angle * (1 - e);
  }));
  a.squash = b.squash = a.glow = b.glow = faded = 0; unhook();
  a.facing = 1; b.facing = -1;
  a.look = [1, 0]; b.look = [-1, 0]; a.pop = b.pop = 0.6;
  const plain = [a, b].filter((one) => !one.c.animal);
  caption((plain.length === 1 ? plain : [a, b]).map((one) => one.word), "Wpadły na siebie. Warto?");
  showVotes(); $("vote").style.visibility = "visible";
  let result, firstAt;
  await until((gone) => {
    if (jarOpen) measure(); a.scale = ends[0].scale; b.scale = ends[1].scale; a.y = ends[0].y + Math.sin(gone * 5) * 7; b.y = ends[1].y + Math.sin(gone * 5 + 2) * 7; a.angle = lean + Math.sin(gone * 3) * 0.6 * lean; b.angle = -lean + Math.sin(gone * 3.4) * 0.6 * lean;
    if (ballot.votes.size) firstAt ??= gone;
    const left = firstAt === undefined ? undefined : Math.max(0, Math.ceil(VOTING - gone + firstAt));
    showVotes(left);
    if (outcome?.n === n) { result = outcome; return true; }
    // The host counts. If it leaves, the next one does.
    return net.isHost && (ballot.votes.size > 0 && (!countVotes().missing || !left) || net.isOn && gone > PATIENCE);
  });
  const looksBefore = [a, b].map((one) => [one.word, lookOf(one.word)]);
  if (!result) {
    const { yes, no } = countVotes(), isTie = yes === no && yes > 0, isYes = yes > no || isTie && Math.random() < 0.5;
    result = { n, yes, no, isTie, isYes, ...(isYes && haveBabies(a.word, b.word)) };
    if (net.isOn) net.send({ t: "do", do: "outcome", ...result, state: { world: world.save() } });
  } else {
    applyState(result.state);
    if (result.isYes) { for (const [word, was] of [...looksBefore, ...result.babies.map((w) => [w, result.look])]) rememberLook(word, was); for (const word of result.babies) rememberParents(word, a.word, b.word); if (result.isCursed) rememberMutants(result.babies); }
  }
  const { yes, no, isTie, isYes } = result;
  if (net.isOn && yes + no) { showVotes(undefined, result); await wait(2.2); }
  $("vote").style.visibility = "hidden";
  if (isYes) {
    if (isTie) { $("note").textContent = "Zdania podzielone. Zrobiły to po kryjomu."; await wait(1.4); }
    await procreate(a, b, result);
  } else {
    $("note").textContent = isTie ? "Zdania podzielone. Rozeszły się." : yes + no ? "Szkoda czasu." : "Nikt nie głosował. Rozeszły się.";
    a.look = [-1, 0.3]; b.look = [1, 0.3]; a.pop = b.pop = 0;
    await wait(1.1);
    await Promise.all([dropInJar(a), dropInJar(b)]);
  }
  caption();
  pair = undefined; meeting = false;
  showQueue();
}

/** The parents shrink and float away. */
function passAway(a) {
  const { x, y, scale } = a, way = x < W / 2 ? -1 : 1;
  a.swims = false; a.drops = true; a.stride = 0.1; a.speed = 3;
  tween(1.3, (t) => { a.x = x + way * t * 160 + Math.sin(t * 12) * 14; a.y = y - ease(t) * H * 0.5; a.scale = Math.max(1, scale * (1 - t)); a.angle = way * t * 2; }).then(() => actors.delete(a));
}

async function procreate(a, b, { babies, isFirst, step, isCursed }) {
  const ax = a.x, bx = b.x, y = (a.y + b.y) / 2;
  await tween(0.3, (t) => { a.x = ax - 50 * ease(t); b.x = bx + 50 * ease(t); });
  await tween(0.16, (t) => { a.x = ax - 50 + (W / 2 - ax + 50) * t * t; b.x = bx + 50 + (W / 2 - bx - 50) * t * t; });
  splat();
  a.stride = b.stride = 1; a.speed = b.speed = 40;
  await tween(1.5, (t) => { for (const one of [a, b]) { one.x = W / 2 + between(-1, 1) * 26 * t; one.y = y + between(-1, 1) * 18 * t; one.angle += between(-0.25, 0.3); } if (Math.random() < 0.3) burst(W / 2, y, pick([a, b]).c.inks[0], 2, 260); });
  splat(0.6); burst(W / 2, y, a.c.inks[0], 40, 300); burst(W / 2, y, b.c.inks[1], 40, 300);
  for (const one of [a, b]) { inJar.splice(inJar.indexOf(one), 1); passAway(one); }
  save();
  pair = undefined; // The stage belongs to the babies now.
  if (isCursed) { shout("Mutanci ze Spychowa!", [60, 130, 20], 3.2); howl(); }
  for (const [i, word] of babies.entries()) {
    const way = i ? 1 : -1, child = actor(word, { x: W / 2, y, scale: 1, speed: 3, stride: 0.2, wild: true, facing: way }), grown = fit(child);
    record(word); splat(1.2);
    await tween(0.5, (t) => { child.y = y + (grown.y - y) * ease(t); child.scale = Math.max(1, grown.scale * (ease(t) + Math.sin(t * Math.PI) * 0.25)); child.pop = t; });
    caption(child.word, isFirst && !i ? [family(word), FIRSTS[step]].filter(Boolean).join(". ") : family(word), child);
    if (isFirst && !i) fanfare();
    const isCut = () => child.caught || child.blown;
    await say(child, isCut);
    await until((gone) => isCut() || !isHeld(child) && gone > 1.6);
    if (child.caught) { await caught(child); continue; }
    if (child.blown) { await mourn(1.4); continue; }
    leave(child, way); // Off into the world. It can be met again.
    await wait(i ? 0.4 : 0.9);
  }
  checkEra();
}

// --- input ---
const isInReach = (a) => a.wild && !a.caught && !a.blown && !a.honoured && a.x > -60 && a.x < W + 60;
/** Catches the creature whose word is on the page, also when it has already left. No aiming needed. */
function take() { if (named && !$("take").hidden) act({ do: "take", word: named.word }); }
function doTake(word) {
  if (isInJar(word) || world.isDead(word) || [...actors].some((a) => a.word === word && (a.caught || a.drops))) return;
  const near = [...actors].find((a) => a.word === word && isInReach(a));
  if (near) { near.caught = true; return; }
  for (const a of actors) if (a.word === word) actors.delete(a);
  const a = actor(word, { x: W / 2, y: stage(0.36), scale: 40, caught: true });
  if (named?.word === word) named = a;
  caught(a);
}
$("take").onclick = () => { take(); $("take").blur(); };
/** The creature under the pointer that can be blown up. Animals are tall, so they are hit from the hooves up to the board. */
function targetAt(x, y) {
  const distance = (a) => Math.hypot(a.x - x, a.y - y), unit = (a) => a.scale * a.c.size / 2.6;
  const isHit = (a) => distance(a) < Math.max(80, a.scale * 0.5) || a.c.animal && a.top && Math.abs(a.x - x) < unit(a) && y > a.y - (a.top + 0.4) * unit(a) && y < a.y + a.foot * unit(a);
  return [...actors].filter((a) => isInReach(a) && !a.aimedAt && isHit(a)).sort((a, b) => distance(a) - distance(b))[0];
}
canvas.addEventListener("pointermove", (e) => { canvas.style.cursor = targetAt(e.clientX, e.clientY) ? "crosshair" : ""; });
canvas.addEventListener("pointerdown", ({ clientX: x, clientY: y }) => {
  const target = targetAt(x, y), distance = (a) => Math.hypot(a.x - x, a.y - y);
  if (target) { if (!hall.isOpen) throwAt(target); return; }
  if (y < jar.y) { isJarWanted = false; return; }
  const poked = inJar.find((a) => jarOpen && a.swims && distance(a) < a.scale * 0.42);
  if (poked && !meeting && !runner?.talking) { keepOpen(5); poked.pop = 1; poked.shows = true; caption(poked.word, family(poked.word), poked); say(poked).then(() => { poked.pop = 0; return wait(1.8); }).then(() => { poked.shows = false; }); }
});

// --- dynamite ---
const bombs = new Set();
let shaking = 0, lastWeapon, forced; // never the same weapon twice in a row
const FUSE = 0.9; // seconds in which "Do słoja" still saves it
/** A picture of the page with only this creature on it. */
function photograph(a) {
  const shot = document.createElement("canvas"), page = g;
  shot.width = canvas.width; shot.height = canvas.height; g = shot.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  try { drawActor(a, 0); } finally { g = page; }
  return shot;
}
const heirs = new Map();
function moveIn(heir, gone) {
  rememberLook(heir.baby, heir.look);
  if (heir.parents.length === 2) rememberParents(heir.baby, ...heir.parents);
  if (heir.isCursed) rememberMutants([heir.baby]);
  heirs.set(gone, heirLine(gone, heir.baby, heir.parents, heir.isCursed)); showHeir(gone);
}
/** Under the last joke, or in the corner when the page is about someone else. In a room the news may come before the blast. */
function showHeir(gone) {
  if (!heirs.has(gone) || [...actors].some((a) => a.word === gone && a.aimedAt)) return;
  if (mourned === gone) $("heir").replaceChildren(...heirs.get(gone)); else tellNews(...heirs.get(gone));
  heirs.delete(gone);
}
/** Leaves time to read who has moved in. */
const mourn = (seconds) => wait(seconds).then(() => $("heir").firstChild && wait(5 - seconds));
/** A hand throws something at a creature nobody laughs at. */
const throwAt = (a) => act({ do: "bomb", word: a.word, kind: forced ?? pickWeapon(lastWeapon) });
async function bomb(a, kind = forced ?? pickWeapon(lastWeapon)) {
  if (!hasStarted || a.aimedAt || !actors.has(a)) return;
  a.aimedAt = true;
  const side = a.x > W / 2 ? -1 : 1, ex = W / 2 + side * Math.min(W * 0.36, 420), ey = H + 70, reach = Math.min(250, H * 0.3);
  const hand = { x: ex, y: ey, turn: 0, pose: "grip", side, ex, ey }, b = { hand, kind: lastWeapon = kind, x: ex, y: ey, turn: 0, fuse: 1, isLit: false };
  const back = { x: ex + side * 50, y: H - reach * 0.75, turn: side * 0.8 }, front = { x: ex - side * 60, y: H - reach, turn: -side * 0.55 };
  const move = (to, seconds, bend = (t) => t) => { const from = { ...hand }; return tween(seconds, (t) => { for (const k of ["x", "y", "turn"]) hand[k] = from[k] + (to[k] - from[k]) * bend(t); }); };
  bombs.add(b);
  const holding = until(() => { b.x = hand.x + Math.sin(hand.turn) * 46; b.y = hand.y - Math.cos(hand.turn) * 46; b.turn = hand.turn; return hand.pose !== "grip"; });
  await move(back, 0.24, ease);
  await move(front, 0.13, (t) => t * t);
  hand.pose = "open"; await holding; whoosh(audio);
  wait(0.3).then(() => move({ x: ex, y: ey + 40, turn: 0 }, 0.3));
  // It follows a creature that keeps running.
  const from = { x: b.x, y: b.y }, aim = { x: a.x, y: a.y }, isThere = () => actors.has(a) && !a.caught, chest = () => (a.c.animal ? a.scale * a.c.size * 0.09 : 0);
  await tween(0.45, (t) => { if (isThere()) { aim.x = a.x; aim.y = a.y + chest(); } b.x = from.x + (aim.x - from.x) * t; b.y = from.y + (aim.y - from.y) * t - Math.sin(t * Math.PI) * Math.min(190, H * 0.2); b.turn = -side * t * Math.PI * 4; });
  b.isLit = true; hiss(audio, FUSE);
  if (isThere()) { a.doomed = true; a.pop = 1; }
  await until((gone) => { if (isThere()) { b.x = a.x; b.y = a.y + chest(); } b.fuse = Math.max(0, 1 - gone / FUSE); b.turn = Math.sin(gone * 45) * 0.12; return gone > FUSE; });
  bombs.delete(b);
  const isHit = isThere() && isInReach(a);
  const size = a.scale * a.c.size, [mx, my] = a.c.mouthAt ?? [0, -0.12], way = a.facing < 0 && a.c.animal ? -1 : 1;
  explode({ x: b.x, y: b.y }, b.kind, isHit && { shot: photograph(a), dpr, size, mouth: [a.x + mx * way * size, a.y + my * size], foot: [a.x, a.y + size * (a.c.animal ? 0.16 : 0.2)] }); bang(audio, isHit);
  a.aimedAt = a.doomed = false;
  if (!isCalm.matches) { shaking = isHit ? 0.35 : 0.15; if (isHit) $("flash").animate([{ opacity: 0.35 }, { opacity: 0 }], 260); }
  if (!isHit) return;
  a.blown = true; a.wild = false; actors.delete(a);
  for (const ink of a.c.inks) burst(b.x, b.y, ink, 16, 240);
  judge(a.word, false);
  if (a === named || a === runner && !pair && !meeting) caption("", pick(WEAPONS[b.kind].says).replace("mu|jej", person(a.word).isWoman ? "jej" : "mu")), mourned = a.word;
  showHeir(a.word);
  // In a room the host decides who is born, and the others hear about it.
  if (net.isHost) { const heir = world.blast(a.word); if (heir) heir.isCursed = heir.parents.length === 2 && isNightNow(); if (heir) moveIn(heir, a.word); if (net.isOn) net.send({ t: "do", do: "heir", word: a.word, heir, state: { world: world.save() } }); }
  saveWorld(); markTape();
  Object.assign(hand, { x: ex, y: ey, turn: 0, pose: "thumb" }); bombs.add(b); b.isSpent = true;
  await move({ x: ex, y: H - reach * 0.55, turn: 0 }, 0.25, ease); await wait(0.6); await move({ x: ex, y: ey + 40, turn: 0 }, 0.25);
  bombs.delete(b);
}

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
let isSaving = false, parade;
/** The way to the hall of fame. A carpet, a crown, a march there and back, and a bow. */
async function march(a) {
  const before = { scale: a.scale, running: a.running, stride: a.stride, speed: a.speed, pop: a.pop, x: a.x, y: a.y, angle: a.angle }, small = a.c.animal ? 0.84 : 0.8, wide = Math.min(W * (a.c.animal ? 0.16 : 0.24), 300);
  // The jar may move meanwhile, so the place is measured again every time.
  const place = () => { const f = fit(a), scale = f.scale * small; return { scale, y: a.c.animal ? ground() - a.foot * scale * a.c.size / 2.6 : f.y }; };
  const floor = () => { const p = place(); return a.c.animal ? ground() - 4 : Math.min(p.y + p.scale * a.c.size * 0.5, stage(0.7)); };
  const left = Math.max(66, W / 2 - wide - 210); // clear of the buttons in the margin
  parade = { left, width: W - left - Math.min(left, 24 + left / 2), y: floor(), open: 0 };
  Object.assign(a, { running: 0, stride: 0.1, look: [0, -0.3], pop: 0.5 });
  tween(0.55, (t) => { parade.open = ease(t); parade.y = floor(); });
  for (let i = 0; i < 6; i++) wait(i * 0.08).then(tick);
  await tween(0.5, (t) => { const e = ease(t), p = place(); a.x = before.x + (W / 2 - before.x) * e; a.y = before.y + (p.y - before.y) * e; a.scale = before.scale + (p.scale - before.scale) * e; a.angle = before.angle * (1 - e); });
  // The crown falls on its head.
  const at = a.c.animal ? a.c.animal.head[0] / 2.6 * 1.3 / a.c.extent : 0;
  a.crown = { x: at, y: topOf(a.c.canvas, at), drop: 0 };
  await tween(0.26, (t) => { a.crown.drop = t * t; });
  boing(audio, 0.8); throwConfetti(W);
  await tween(0.22, (t) => { a.squash = 0.22 * Math.sin(t * Math.PI); });
  // Chin up, knees high, one step for every beat.
  const steps = 8; let done = -1;
  Object.assign(a, { stride: 1, look: [0, -0.5] });
  await tween(steps * 0.27, (t) => {
    const now = Math.min(steps - 1, Math.floor(t * steps)), part = t * steps - now, p = place(), up = Math.sin(Math.min(1, part) * Math.PI);
    if (now > done) { done = now; beat(audio, now); if (now === 4) throwConfetti(W, 40); }
    a.x = W / 2 - Math.sin(t * Math.PI * 2) * wide; a.facing = Math.cos(t * Math.PI * 2) > 0 ? -1 : 1;
    a.y = p.y - up * p.scale * a.c.size * 0.07; a.scale = p.scale; a.phase = (now + part) * Math.PI; a.angle = (now % 2 ? 1 : -1) * 0.13 * up; a.squash = 0.07 * (1 - up) - 0.03; parade.y = floor();
  });
  // A deep bow for the camera.
  Object.assign(a, { stride: 0.1, facing: 1, look: [0, 0.4], angle: 0 });
  await tween(0.5, (t) => { const s = Math.sin(t * Math.PI); a.squash = 0.24 * s; a.angle = 0.22 * s; });
  a.squash = a.angle = 0; a.look = [0, 0]; a.pop = 1;
  return async () => {
    const { scale } = a;
    await tween(0.4, (t) => { a.crown.drop = 1 - t; parade.open = 1 - ease(t); a.scale = scale + (before.scale - scale) * t; if (!before.running) a.y += (fit(a).y - a.y) * t; });
    Object.assign(a, { crown: undefined, running: before.running, stride: before.stride, speed: before.speed, pop: before.pop });
    if (before.running && a.c.animal) setLane(a, a.scale);
  };
}
async function remember() {
  if (!named || isSaving || $("forever").hidden) return;
  const { word } = named;
  if (hall.has(word)) return hall.open(word);
  if (act({ do: "hold", word }) === false) return;
  try {
    const { legend: { id, look, drawing, mutant }, isNew } = await hall.remember(word, lookOf(word), parentsOf[word], isMutant(word));
    act({ do: "legend", word, isNew, legend: { word, id, look, drawing, mutant } });
  } catch (error) { act({ do: "failed", word, text: error.message }); }
}
let answer = () => {}; // Tells the ceremony what the hall said.
async function celebrate(word) {
  if (isSaving) return;
  isSaving = true;
  const star = named?.word === word ? named : [...actors].find((a) => a.word === word);
  // On a phone the carpet needs the middle of the page, so this goes under the name, where the buttons were. For an animal that is under the carpet.
  shout("Panie Sławku, Panie Sławku!", [143, 90, 0], 3.8, W > 560 ? "" : `${star?.c.animal ? H - 80 : $("words").getBoundingClientRect().bottom + 12}px`);
  // Only the one on stage gets the whole ceremony. From the jar there is just a photo.
  const isOnStage = star && !isCalm.matches && actors.has(star) && !star.swims && !star.drops && !star.caught && !star.aimedAt && (star === runner || meeting);
  if (isOnStage) { star.honoured = true; parade = { open: 0 }; showDeeds(); }
  const said = await new Promise((done) => { answer = (m) => { if (m.word === word) done(m); }; wait(12).then(() => done({ text: "Galeria nie odpowiada." })); });
  let finish;
  if (said.legend) {
    judge(word, true, 2);
    if (!hall.has(word)) await hall.load().catch(() => {});
    if (named?.word === word) { showDeeds(); if (!said.isNew) $("note").textContent = `Ktoś był szybszy. Wisi jako nr ${said.legend.id}.`; }
    if (isOnStage) finish = await march(star);
    fanfare(); await hang(said.legend);
  } else if (named?.word === word) $("note").textContent = `Nie udało się: ${said.text}`;
  await finish?.();
  if (star) star.honoured = false;
  parade = undefined; isSaving = false; showDeeds();
}
/** A flash, a framed photo, and up it goes to the gallery. */
async function hang({ word, look, id, drawing }) {
  const p = portrait(word, look, 340, drawing, isMutant(word)), photo = document.createElement("div"), plate = document.createElement("b");
  paint(p.c, p.size, { phase: 5, stride: 0.2, open: 0.3, pop: 0.6, look: [0, 0], isMutant: p.isMutant });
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
const hallIsHere = hall.load().then(() => { regrow(); showDeeds(); }, () => {}); // Without the server the rest still works.
// When the window changes, the words and whoever is posing find their places again.
addEventListener("resize", () => {
  if (runner && actors.has(runner) && !runner.swims && !runner.drops && !runner.running && !meeting && !parade) Object.assign(runner, fit(runner), { x: W / 2 });
  isStale = true;
  placeWords(); markTape();
});

// --- a link to one creature ---
/** The creature from the address runs in and stays, with nothing else on the page. */
async function showcase({ word, look, drawing, isMutant: isCursed }) {
  isShowcase = true; document.body.classList.add("showcase"); $("start").hidden = true; document.title = `${fullName(word)} | Ćjernawik`;
  // An old link has only the word. If it hangs in the hall, it looks the way it does there.
  if (!look) { await hallIsHere; ({ look, drawing } = hall.get(word) ?? { look: "normal" }); isCursed = Boolean(hall.get(word)?.mutant); }
  const a = runner = actor(word, { isGuest: true, isCursed, c: grow(word, look, drawing), stride: 1, speed: 36, running: 1, facing: 1 }), { one, latin } = ERAS[level(look)];
  Object.assign(a, fit(a)); a.x = -offPage(a);
  const from = a.x;
  await tween(0.55, (t) => { a.x = from + (W / 2 - from) * ease(t); });
  if (!isShowcase) return;
  caption(word, `${isCursed ? `${mutantTitle(word)}, ` : ""}${one} (${latin})`, a);
  await tween(0.25, (t) => { Object.assign(a, { stride: 0.15, speed: 5, pop: t, running: 1 - t, squash: 0.2 * Math.sin(t * Math.PI) }); });
  a.squash = 0;
  await say(a);
}
$("enter").onclick = () => {
  isShowcase = false; document.body.classList.remove("showcase"); document.title = "Ćjernawik"; history.replaceState(null, "", location.pathname);
  caption(); actors.clear(); runner = undefined; $("start").hidden = false; $("go").focus();
};
// The game is saved all the time, so a new link in the address bar can simply start the page again.
addEventListener("hashchange", () => { if (readRoom() || readLink()) location.reload(); });

/** Draws everyone again, once the hall has told which words have an older face. */
function regrow() {
  for (const a of actors) { if (!a.isGuest) a.c = growNow(a.word); a.painted = false; a.font = a.lane = undefined; if (a.swims) a.scale = jarScale(a); }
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
  if (hall.isOpen || $("wipe").open || e.metaKey || e.ctrlKey || e.altKey) return;
  if (isFrozen) { // A pause waits only for its end.
    if (["p", " ", "Escape"].includes(e.key)) { e.preventDefault(); act({ do: "freeze", on: false }); }
    if (e.key === "ArrowLeft") wind(-1);
    if (e.key === "ArrowRight") wind(1);
    return;
  }
  if (!$("story").hidden) { if (e.key === " " || e.key === "Escape") { e.preventDefault(); act({ do: "read" }); } return; }
  if (e.key === "f") remember();
  if (e.key === " " && !meeting) { e.preventDefault(); take(); }
  if (e.key === "d" && named && isInReach(named)) throwAt(named);
  if (e.key === "m") switchSound();
  if (e.key === "p") playOrPause();
  if (e.key === "g") askToBreed();
  if (e.key === "Escape") isJarWanted = false;
  // The arrows answer a question if there is one, and otherwise wind the tape.
  if (e.key === "ArrowLeft") meeting ? vote(true) : wind(-1);
  if (e.key === "ArrowRight") meeting ? vote(false) : wind(1);
});

// --- playing together ---
// One browser, the host, runs the world. It tells the others which scene comes next and what the world looks like.
// Everything a player does goes to everyone in the room, in the same order. Alone, it all stays here.
let current = { n: 0 }, scene; // `scene` is one from the host that has not been played yet.
const isWord = (w) => typeof w === "string" && /^[a-ząćęłńóśźż]{2,24}$/.test(w), words = (list) => (Array.isArray(list) ? list.filter(isWord) : []);
const isPerson = (p) => isWord(p?.word) && LADDER.includes(p.look);

const net = openRoom(ROOM, {
  people(before) {
    showCrowd();
    if (hasStarted && before.here !== net.here) tellNews(`${before.here < net.here ? "Ktoś dołączył" : "Ktoś wyszedł"}. W pokoju: ${people(net.here)}.`);
    if (net.isHost && isFrozen) act({ do: "freeze", on: true }); // for those who have just come
  },
  scene(next) { if (hasStarted && Number.isInteger(next?.n) && next.n > current.n) scene = next; }, // An old one would undo what has happened since.
  act: perform,
  status(isUp) { if (hasStarted && !isUp) tellNews("Zerwało się połączenie. Łączę jeszcze raz..."); },
});

/** Does something here, or in the whole room. Returns false when the room cannot be reached. */
function act(message) { return net.isOn ? net.send({ t: "do", ...message }) : perform({ ...message, from: net.you, isFromHost: true }); }
function perform(m) {
  if (!hasStarted || m.word !== undefined && !isWord(m.word)) return;
  const isMine = m.from === net.you;
  if (m.do === "freeze") freeze(Boolean(m.on));
  else if (m.do === "read") isRead = true;
  else if (m.do === "vote" && Number.isInteger(m.n)) { if (ballot.n !== m.n) { if (m.n < ballot.n) return; ballot = { n: m.n, votes: new Map() }; } ballot.votes.set(m.from, Boolean(m.isYes)); }
  else if (m.do === "legend" && LADDER.includes(m.legend?.look) && isWord(m.legend.word) || m.do === "failed") answer(m);
  else if (m.do === "outcome" && m.isFromHost && !isMine) { if (!m.isYes || words(m.babies).length === 2 && LADDER.includes(m.look)) outcome = m; }
  else if (m.do === "heir" && m.isFromHost && !isMine) { applyState(m.state); if (isWord(m.heir?.baby) && LADDER.includes(m.heir.look)) moveIn({ ...m.heir, parents: words(m.heir.parents), isCursed: m.heir.isCursed === true }, m.word); markTape(); }
  // A hidden page draws nothing. It would do all of these at once when it comes back.
  else if (net.isOn && document.hidden) return;
  else if (m.do === "take") doTake(m.word);
  else if (m.do === "bomb") { const a = [...actors].find((one) => one.word === m.word && isInReach(one)); if (a && WEAPONS[m.kind]) bomb(a, m.kind); }
  else if (m.do === "gody") { queued = Math.min(QUEUE_LIMIT, queued + 1); openJar(); showQueue(); }
  else if (m.do === "hold") celebrate(m.word);
}

function getState() {
  const known = new Set([...tape.slice(-20), ...inJar.map((a) => a.word), ...world.people.map((p) => p.word)]), only = (all) => Object.fromEntries(Object.entries(all).filter(([word]) => known.has(word)));
  return { world: world.save(), jar: inJar.map((a) => a.word), tape: tape.slice(-20), parents: only(parentsOf), looks: only(looks), mutants: [...mutants].filter((word) => known.has(word)), age, era, quiet, queued };
}
/** Takes over what the host sent. Parts that are missing or make no sense stay as they are. */
function applyState(state) {
  if (!state || typeof state !== "object") return;
  const pairs = (all, isFine) => Object.entries(all ?? {}).filter(([word, value]) => isWord(word) && isFine(value));
  if (state.world?.people?.every?.(isPerson)) {
    const next = openWorld({ people: state.world.people, dead: words(state.world.dead), blasted: words(state.world.blasted) }, [], undefined, taste);
    if (!next.isNew) world = next;
  }
  if (state.looks) looks = { ...looks, ...Object.fromEntries(pairs(state.looks, (look) => LADDER.includes(look))) };
  if (state.parents) parentsOf = { ...parentsOf, ...Object.fromEntries(pairs(state.parents, (two) => words(two).length === 2)) };
  if (state.mutants) rememberMutants(words(state.mutants));
  if (state.tape && words(state.tape).join() !== tape.slice(-20).join()) { tape = words(state.tape).slice(-TAPE_LIMIT); drawTape(); }
  if (Number.isFinite(state.age) && Math.abs(state.age - age) > 1.5) age = state.age;
  if (Number.isFinite(state.quiet)) quiet = state.quiet;
  if (Number.isInteger(state.queued)) queued = Math.max(0, Math.min(QUEUE_LIMIT, state.queued));
  if (state.jar) {
    const jarred = words(state.jar).slice(-JAR_LIMIT);
    for (const a of [...inJar]) if (!jarred.includes(a.word)) { inJar.splice(inJar.indexOf(a), 1); actors.delete(a); }
    for (const word of jarred) if (!isInJar(word) && ![...actors].some((a) => a.word === word && a.drops)) settle(actor(word, { x: jar.x + jar.w * Math.random(), y: jar.y + jar.h * 0.5 }));
    showQueue();
  }
  if (ERAS[state.era] && !hasFollowed) { era = state.era; hasFollowed = true; } else if (state.era !== undefined) checkEra();
}
let hasFollowed = false; // The first scene brings the era. After that a new one is celebrated.

function announce(kind, more) {
  current = { n: current.n + 1, kind, ...more };
  if (net.isOn && net.isHost) net.send({ t: "scene", scene: { ...current, state: getState() } });
}
/** The next scene from the host, for everyone else. */
async function follow() {
  await until((gone) => { if (gone > 25 && gone % 5 < 0.05) net.send({ t: "stuck" }); return scene || net.isHost; });
  if (!scene) return;
  const next = scene; scene = undefined;
  applyState(next.state);
  current = next;
  if (net.isHost) return; // It was only the last thing that the room remembered.
  if (next.kind === "run" && isWord(next.word)) await run({ word: next.word, way: next.way === 1 ? 1 : -1 });
  else if (next.kind === "match") {
    const couple = words(next.words).map((word) => inJar.find((a) => a.word === word)).filter(Boolean);
    if (couple.length !== 2) return;
    openJar(); await until(() => jarOpen === 1);
    pair = couple; caption(); await hook(pair); await meet(pair);
  } else if (next.kind === "story" && next.story?.parents?.every?.(isPerson) && next.story.babies?.every?.(isPerson) && Array.isArray(next.story.stanzas)) {
    story = { parents: next.story.parents.slice(0, 2), babies: next.story.babies.slice(0, 2), stanzas: next.story.stanzas.slice(0, 6).map((lines) => (Array.isArray(lines) ? lines.slice(0, 10).map((line) => String(line).slice(0, 90)) : [])), isCursed: next.story.isCursed === true };
    await tellStory();
  }
}

// How many are here. The lobby counts everyone who has the site open.
let online = 0;
const people = (n) => `${n} ${n === 1 ? "osoba" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "osoby" : "osób"}`;
function showCrowd() {
  const isKnown = net.isOn ? net.isUp : online > 0;
  $("crowd").hidden = !isKnown; $("crowd").children[2].textContent = net.isOn ? net.here : online;
  $("crowd").children[1].textContent = net.isOn ? `W pokoju: ${net.here}${online ? `, na stronie: ${online}` : ""}` : `Na stronie: ${people(online)}`;
  $("online").textContent = online ? `Teraz na stronie: ${people(online)}` : "";
  $("room-people").textContent = net.isUp ? `W pokoju: ${people(net.here)}, ${net.players.length ? `gra już ${net.players.length}` : "nikt jeszcze nie gra"}.` : "Łączę z pokojem...";
}
openLobby((count) => { online = count; showCrowd(); });
async function copyRoom() {
  try { await navigator.clipboard.writeText(roomLink(ROOM)); return true; } catch { prompt("Link do pokoju:", roomLink(ROOM)); return false; }
}
if (ROOM) {
  document.body.classList.add("room");
  $("room").hidden = false; $("together").hidden = true; $("room-link").textContent = roomLink(ROOM).replace(/^https?:\/\//, ""); $("go").firstChild.textContent = "Wchodzę";
  $("what").target = "_blank"; // Reading about the game must not lead out of the room.
  $("copy-room").onclick = async () => { if (await copyRoom()) { $("copy-room").firstChild.textContent = "Skopiowany"; setTimeout(() => { $("copy-room").firstChild.textContent = "Skopiuj link"; }, 1500); } };
  // The way back in the browser still leads to the room.
  $("alone").onclick = $("exit").onclick = () => { location.href = location.pathname; };
  $("crowd").onclick = async () => { $("crowd").blur(); if (await copyRoom()) tellNews("Link do pokoju skopiowany. Wyślij go znajomym."); };
}
$("together").onclick = () => { location.hash = `#pokoj/${newRoom()}`; }; // The change of address starts the page again.
showCrowd();

// Safari may interrupt the sound at any time. The next touch or key wakes it up.
const wakeSound = () => { if (audio && !isFrozen && audio.state !== "running") audio.resume().catch(() => {}); };
for (const event of ["pointerdown", "pointerup", "keydown"]) addEventListener(event, wakeSound, true);
document.addEventListener("visibilitychange", () => { if (!document.hidden) wakeSound(); });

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
  return { word: a.word, font: fontOf(a, a.scale), unit: a.scale * a.c.size / 2.6, top: a.top + (a.crown ? 0.3 * a.crown.drop : 0), turn: Math.max(-0.35, Math.min(0.35, a.turn)) + sway, facing, hold: a.hold };
}
const isCursed = (a) => a.isCursed || isMutant(a.word), isDark = (a) => isCursed(a) || hasStarted && isNightNow();
const CHANGE = 0.9; // seconds in which a creature jerks between its two faces
function changeFace(a, dt) {
  const wants = isDark(a);
  a.isNight ??= wants;
  if (a.isNight !== wants && !a.changing) { a.isNight = wants; a.changing = isCalm.matches ? 0 : CHANGE; if (!a.swims && a.changing) for (const ink of a.c.inks) burst(a.x, a.y, ink, 8, 150); }
  a.changing = Math.max(0, (a.changing ?? 0) - dt);
  return a.changing && Math.sin((CHANGE - a.changing) ** 1.5 * 34) < 0 ? !wants : wants;
}
function drawActor(a, dt) {
  const isNight = changeFace(a, dt), shiver = a.changing ? Math.sin(a.changing * 60) * a.changing : 0;
  a.phase += a.speed * dt;
  a.open += ((a.doomed ? 1 : a.talking ? a.talking.loud() : 0) - a.open) * Math.min(1, dt * 22);
  if ((a.nextBlink -= dt) < -0.13) a.nextBlink = between(1.5, 5);
  const size = a.scale * a.c.size * a.c.extent / 1.3;
  // Only animals have a front, and they are drawn looking right.
  const facing = a.c.animal && (a.swims ? a.vx || a.facing : a.facing) < 0 ? -1 : 1;
  // Creatures in the jar are repainted every third frame.
  if (!a.swims || !a.painted || (frame + a.c.voice) % 3 === 0) { paint(a.c, size * dpr * (a.swims ? 0.7 : 1), { ...a, carries: a.hold > 0.5, look: [a.look[0] * facing, a.look[1]], blink: a.nextBlink < 0 ? 1 : 0, isNight, isMutant: isNight && isCursed(a) }); a.painted = true; }
  const sign = a.c.animal && holdSign(a, dt, facing);
  g.save(); g.translate(a.x + (a.doomed ? between(-4, 4) : 0), a.y + (a.doomed ? between(-3, 3) : 0)); g.rotate(a.angle);
  if (a.glow > 0) {
    const r = size * 0.62, light = g.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
    light.addColorStop(0, `rgb(255 205 70 / ${0.85 * a.glow})`); light.addColorStop(1, "rgb(255 205 70 / 0)");
    g.fillStyle = light; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
  }
  if (isNight && !a.swims) { // A cold light, so that dark legs do not get lost in the night.
    const r = size * 0.6, light = g.createRadialGradient(0, 0, r * 0.15, 0, 0, r), color = isCursed(a) ? "150 255 90" : "225 232 255";
    light.addColorStop(0, `rgb(${color} / .75)`); light.addColorStop(1, `rgb(${color} / 0)`);
    g.fillStyle = light; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
  }
  if (shiver) g.transform(1 + shiver * 0.22, 0, shiver * 0.18, 1 - shiver * 0.22, 0, 0);
  if (a.running) gaits[a.c.gait]?.(a, a.running, size);
  if (a.squash) { const feet = size * 0.4; g.translate(0, feet); g.scale(1 + a.squash * 0.7, 1 - a.squash); g.translate(0, -feet); }
  if (sign && a.hold > 0.5) drawHolder(g, a.c, sign);
  g.scale(facing, 1); g.drawImage(a.c.canvas, -size / 2, -size / 2, size, size); g.scale(facing, 1);
  if (sign) drawBoard(g, a.c, sign);
  if (a.crown) { g.save(); g.translate(a.crown.x * facing * size, (a.crown.y - (1 - a.crown.drop) * 0.7) * size + 5); g.rotate(-0.1); g.globalAlpha = Math.min(1, a.crown.drop * 3); drawCrown(g, a.scale * a.c.size * 0.17); g.restore(); }
  g.restore();
  if (a.swims && !(a.hold > 0.3)) { g.fillStyle = "#14141c"; g.font = '600 13px "Playpen Sans", sans-serif'; g.textAlign = "center"; g.fillText(`${lastName(a.word)} ${person(a.word).isWoman ? "♀" : "♂"}\uFE0E`, a.x, Math.min(jar.y + jar.h - 10, a.y + a.scale * a.c.size * 0.5 + 6)); }
}

let before;
function loop(time) {
  requestAnimationFrame(loop);
  let dt = Math.min(0.05, (time - (before ?? time)) / 1000);
  before = time;
  if (hall.isOpen) return; // The parade waits.
  if (isFrozen && !isStale) return;
  if (isFrozen) dt = 0; // The window has changed, so the same moment is drawn once more.
  isStale = false;
  now += dt; frame++;
  if (!isFrozen) {
  for (const w of [...waiting]) { w.gone += dt; if (w.step(w.gone, dt)) { waiting.delete(w); w.done(); } }
  passTime(dt); moveJar(dt); swim(dt);
  }
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  if ((shaking -= dt) > 0) g.translate(between(-26, 26) * shaking, between(-26, 26) * shaking);
  stains = stains.filter((s) => (s.life -= dt * 0.09) > 0).slice(-500);
  for (const s of stains) { g.fillStyle = `rgb(${s.ink.join(" ")} / ${Math.min(0.85, s.life)})`; g.beginPath(); g.ellipse(s.x, s.y, s.r * s.stretch, s.r, s.angle, 0, 7); g.fill(); }
  if (jarOpen) {
    drawJar(false);
    g.globalAlpha = 1 - 0.8 * faded;
    for (const a of actors) if (a.swims && !a.shows) drawActor(a, dt);
    g.globalAlpha = 1;
    drawJar(true);
    for (const a of actors) if (a.swims && a.shows) drawActor(a, dt);
  }
  if (parade?.open) drawCarpet(g, parade);
  for (const a of actors) if (!a.swims) drawActor(a, dt);
  for (const line of hooks) drawHook(line);
  drawConfetti(g, dt, H);
  drawSpit(dt); drawRemains(g, dt, shore() - 8);
  for (const b of bombs) { if (!b.isSpent) drawBomb(g, b); drawHand(g, b.hand); }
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
  hasStarted = true; document.body.classList.add("playing");
  $("start").hidden = true;
  $("go").blur();
  audio = speakers();
  let saved = [];
  try { saved = JSON.parse(store.getItem(SAVE)) ?? []; } catch {}
  for (const word of saved.filter((w) => world.has(w)).slice(-JAR_LIMIT)) settle(actor(word, { x: jar.x + jar.w * Math.random(), y: jar.y + jar.h * 0.5 }));
  net.play();
  if (net.isOn) await until((gone) => scene || net.isHost && gone > 0.6); // The room may already have a world.
  await wait(0.5);
  checkEra(); // A poem may have been left unread last time.
  for (;;) { if (scene || !net.isHost) await follow(); else if (story && !pair) await tellStory(); else if (winding !== null) await watchTape(); else if (pair) await meet(pair); else if (queued) await matchmake(); else await run(); await wait(between(0.1, 0.5)); await until(() => !parade && !isSaving); }
};

const guest = readLink();
if (guest && !ROOM) showcase(guest);

window.cjernawik = { askToBreed, get queued() { return queued; }, inJar, actors, hall, remember, get runner() { return runner; }, get meeting() { return meeting; }, get pair() { return pair; }, take, vote, wind, windTo, playOrPause, get tape() { return tape; }, get jarOpen() { return jarOpen; }, get winding() { return winding; }, get isFrozen() { return isFrozen; }, get named() { return named; }, DAY, get age() { return age; }, set age(seconds) { age = seconds; }, get era() { return era; }, get quiet() { return quiet; }, set quiet(many) { quiet = many; }, looks: () => looks, get world() { return world; }, taste, bomb, net, act, get current() { return current; }, get ballot() { return ballot; }, get story() { return story; }, get parade() { return parade; }, set nextWeapon(kind) { forced = kind; }, mateAtNight, checkEra };
