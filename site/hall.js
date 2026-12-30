// The hall of fame: a class photo board of words that must never be forgotten.
import { grow, paint } from "./creature.js";
import { call as makeNoise } from "./noises.js";
import { linkTo, copyLink } from "./link.js";
import { fullName, nameTag, origin, mutantTitle } from "./names.js";

const $ = (id) => document.getElementById(id);
const legends = new Map(); // by word
let order = "best", isOpen = false, lastFocus, onToggle = () => {};

async function call(path, method = "GET", body) {
  const response = await fetch(`/api/hall${path}`, { method, headers: body && { "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
  const answer = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(answer.error ?? "Galeria nie odpowiada.");
  return answer;
}
const el = (tag, className, text) => { const e = document.createElement(tag); if (className) e.className = className; if (text !== undefined) e.textContent = text; return e; };

export const hall = {
  get isOpen() { return isOpen; },
  has: (word) => legends.has(word),
  get: (word) => legends.get(word),
  onToggle(f) { onToggle = f; },

  async load() { const { legends: all } = await call(""); legends.clear(); for (const l of all) legends.set(l.word, l); count(); },

  /** Saves a word forever. If someone was first, it returns theirs. */
  async remember(word, look, parents, isMutant) {
    const { legend, isNew } = await call("", "POST", { word, look, mother: parents?.[0], father: parents?.[1], mutant: isMutant });
    legends.set(word, legend); count();
    return { legend, isNew };
  },

  async open(word) {
    lastFocus = document.activeElement;
    isOpen = true; onToggle(true);
    $("hall").hidden = false; $("hall").scrollTop = 0;
    draw(word); $("leave").focus({ preventScroll: true });
    try {
      await hall.load();
      if (word && !legends.has(word)) for (const l of (await call(`?word=${encodeURIComponent(word)}`)).legends) legends.set(l.word, l);
      $("hall-note").textContent = word && !legends.has(word) ? `${fullName(word)} jeszcze tu nie wisi.` : "";
      if (isOpen) draw(word);
    } catch (error) { $("hall-note").textContent = `${error.message} Zamknij i otwórz jeszcze raz.`; }
  },
  close() {
    if (!isOpen) return;
    isOpen = false; $("hall").hidden = true; moving.clear(); $("podium").replaceChildren(); $("board").replaceChildren();
    lastFocus?.focus?.(); lastFocus?.blur?.(); onToggle(false);
  },
};

function count() { $("hall-count").textContent = legends.size || ""; }

// --- portraits ---
const moving = new Set();
const seen = new IntersectionObserver((entries) => { for (const { target, isIntersecting } of entries) if (isIntersecting) { seen.unobserve(target); target.wake(); } }, { rootMargin: "300px" });
let lastTime = 0;
function animate(time) {
  const dt = Math.min(0.05, (time - lastTime) / 1000); lastTime = time;
  for (const p of moving) {
    p.phase += dt * 6;
    const talks = p.noise && !p.noise.isDone();
    p.open += ((talks ? p.noise.loud() : 0) - p.open) * Math.min(1, dt * 22);
    paint(p.c, p.size, { phase: p.phase, stride: 0.2, open: p.open, pop: talks ? 0.7 : 0, look: [Math.sin(p.phase * 0.2) * 0.4, 0], isMutant: p.isMutant });
    if (!talks && !p.isHovered && p.open < 0.03) moving.delete(p);
  }
  if (moving.size) requestAnimationFrame(animate);
}
const move = (p) => { if (!moving.size) { lastTime = performance.now(); requestAnimationFrame(animate); } moving.add(p); };

/** An oval photo in a gold frame. */
export function portrait(word, look, size = 340, drawing, isMutant = false) {
  const c = grow(word, look, drawing), frame = el("span", "oval");
  // The crazy ones are drawn with more room around them, so they need more zoom.
  frame.style.setProperty("--zoom", c.extent / 1.16);
  frame.append(c.canvas);
  return { c, frame, size, isMutant, phase: 5, open: 0 };
}

function card(legend, place) {
  const item = el("li", order === "best" && place < 3 ? `card star star${place + 1}` : "card");
  const p = portrait(legend.word, legend.look, 340, legend.drawing, Boolean(legend.mutant)), photo = el("button", "photo");
  photo.append(p.frame); photo.setAttribute("aria-label", `Odgłos: ${fullName(legend.word)}`);
  photo.onclick = () => { p.noise = makeNoise(p.c, p.isMutant); move(p); };
  photo.onpointerenter = () => { p.isHovered = true; move(p); };
  photo.onpointerleave = () => { p.isHovered = false; };
  item.wake = () => paint(p.c, p.size, { phase: 5, stride: 0.2, look: [0, 0], isMutant: p.isMutant });
  seen.observe(item);

  const day = new Date(legend.foundAt).toLocaleDateString("pl-PL");
  const votes = el("div", "votes"), up = el("button", "up"), down = el("button", "down"), score = el("b"), link = el("button", "link", "link");
  up.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2l8 11h-5v5H7v-5H2z"/></svg>'; down.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 18L2 7h5V2h6v5h5z"/></svg>';
  up.setAttribute("aria-label", "Warto"); down.setAttribute("aria-label", "Szkoda czasu");
  const show = () => { score.textContent = legend.up - legend.down; score.title = `${legend.up} za, ${legend.down} przeciw`; up.setAttribute("aria-pressed", legend.myVote === 1); down.setAttribute("aria-pressed", legend.myVote === -1); };
  const cast = async (value) => {
    try { Object.assign(legend, (await call(`/${legend.id}/vote`, "PUT", { value: legend.myVote === value ? 0 : value })).legend); show(); $("hall-note").textContent = ""; } catch (error) { $("hall-note").textContent = error.message; }
  };
  up.onclick = () => cast(1); down.onclick = () => cast(-1);
  link.onclick = () => copyLink(link, linkTo(legend.word, legend.look, legend.drawing, Boolean(legend.mutant)));
  show();
  votes.append(up, score, down, link);
  const name = el("strong"); name.append(nameTag(legend.word));
  item.append(photo, name, el("span", "meta", `nr ${legend.id}, ${day}${legend.isMine ? ", twój" : ""}`));
  const from = legend.mother && legend.father && origin(legend.word, [legend.mother, legend.father]);
  if (legend.mutant) item.append(el("span", "meta", mutantTitle(legend.word)));
  if (from) item.append(el("span", "meta", from));
  item.append(votes);
  return item;
}

function draw(spotlight) {
  const all = [...legends.values()].sort(order === "best" ? (a, b) => b.up - b.down - (a.up - a.down) || a.id - b.id : (a, b) => b.id - a.id);
  moving.clear();
  const cards = all.map(card), winners = order === "best" ? 3 : 0;
  $("podium").replaceChildren(...cards.slice(0, winners)); $("board").replaceChildren(...cards.slice(winners));
  $("hall-empty").hidden = all.length > 0;
  for (const name of ["best", "newest"]) $(name).setAttribute("aria-pressed", order === name);
  const at = all.findIndex((l) => l.word === spotlight), item = cards[at];
  if (item) { item.classList.add("lit"); item.scrollIntoView({ block: "center" }); }
}

$("best").onclick = () => { order = "best"; draw(); };
$("newest").onclick = () => { order = "newest"; draw(); };
$("leave").onclick = () => hall.close();
addEventListener("keydown", (e) => { if (isOpen && e.key === "Escape") hall.close(); });
