// The page that explains the game. Its examples run the same code as the game, and they save and send nothing.
import { grow, paint } from "./creature.js";
import { draft, spell, isFine, genes, breed, spawnWord } from "./words.js";
import { person, nameTag, fullName, lastName } from "./names.js";
import { canMate } from "./world.js";
import { openTaste } from "./taste.js";
import { ERAS, LADDER } from "./evolution.js";
import { reach, boardSize, drawHolder, drawBoard } from "./sign.js";
import { sha256 } from "./sha256.js";
import { starTile } from "./night.js";

const $ = (id) => document.getElementById(id);
const el = (tag, className, ...inside) => { const e = document.createElement(tag); if (className) e.className = className; e.append(...inside); return e; };
const piece = (text, role) => el("span", "piece", text, el("small", "", role));
function portrait(word, look, caption, isMutant = false) {
  const c = grow(word, look);
  paint(c, 360, { phase: 5, stride: 0.2, open: 0, look: [0.2, 0.1], isNight: isMutant, isMutant });
  return el("figure", "", c.canvas, el("figcaption", "", ...caption));
}

$("more").style.backgroundImage = starTile(90);

// The creature that grows from the title.
function drawMascot() {
  const canvas = $("mascot"), W = 330, H = 440, scale = 2, word = "bezsęs", c = grow(word, "animal"), g = canvas.getContext("2d");
  canvas.width = W * scale; canvas.height = H * scale; g.scale(scale, scale);
  const { top, foot } = reach(c), font = 44, { w, h } = boardSize(word, font), unit = Math.min((H - h - w * 0.06 - 16) / (top + foot), 150), size = unit * c.extent * 2;
  paint(c, size * scale, { phase: 5, stride: 0.2, open: 0.5, carries: true, look: [0.2, 0.1] });
  const sign = { word, font, unit, top, turn: -0.05, facing: 1, hold: 1 };
  g.translate(W / 2, H - 8 - foot * unit);
  drawHolder(g, c, sign); g.drawImage(c.canvas, -size / 2, -size / 2, size, size); drawBoard(g, c, sign);
}
document.fonts.load('700 44px "Playpen Sans"', "ę").then(drawMascot, drawMascot);

// --- the word machine ---
const ROLES = ["początek", "samogłoska", "środek", "końcówka"];
function makeWord() {
  let parts, raw, word, thrown = [];
  for (;;) {
    parts = draft(); raw = parts.join(""); word = spell(raw);
    if (isFine(word) && word.length <= 8) break;
    if (!thrown.includes(word) && word.length > 8) thrown.push(word); // A word can also be refused for being rude, so only the long ones are shown.
  }
  $("draft").replaceChildren(...parts.map((text, i) => piece(text, ROLES[i])));
  $("spelling").replaceChildren(raw === word ? "Pisownia bez zmian. Oto " : `Po poprawce pisowni z „${raw}” wychodzi `, el("b", "", fullName(word)), ".", ...(thrown.length ? [` Za długie, więc odpadły: ${thrown.slice(-3).join(", ")}.`] : []));
}
$("make").onclick = makeWord; makeWord();

// --- your own word ---
const PLACES = { 1: ["głowa, tułów i nogi"], 2: ["głowa", "tułów i nogi"] };
function growOwn() {
  const word = $("word").value.normalize("NFC").trim().toLowerCase();
  const isGood = /^[a-ząćęłńóśźż]{2,24}$/.test(word);
  $("own-note").textContent = isGood ? "" : "Tylko polskie litery, od 2 do 24, bez spacji.";
  if (!isGood) return;
  const parts = genes(word), last = parts.length - 1, { isWoman } = person(word);
  $("own-genes").replaceChildren(...parts.map((gene, i) => piece(gene, PLACES[parts.length]?.[i] ?? (i === 0 ? "głowa" : i === 1 ? "tułów" : i === last ? "nogi i ogon" : "coś do ubrania"))));
  const print = Array.from(sha256(word), (b) => b.toString(16).padStart(2, "0")).join("");
  const facts = [["Imię i nazwisko", fullName(word)], ["Płeć", isWoman ? "pani" : "pan"], ["SHA-256", `${print.slice(0, 24)}...`]];
  $("own-facts").replaceChildren(...facts.flatMap(([name, value]) => [el("dt", "", name), el("dd", "", value)]));
  $("own-looks").replaceChildren(...LADDER.map((look, i) => portrait(word, look, [ERAS[i].one])), portrait(word, "animal", [isWoman ? "mutantka" : "mutant"], true));
}
$("own").onsubmit = (e) => { e.preventDefault(); growOwn(); }; growOwn();

// --- a trial mating, judged by the taste that the game has saved in this browser ---
let saved = {};
try { saved = JSON.parse(localStorage.getItem("cjernawik-taste")) ?? {}; } catch {}
const taste = openTaste(saved), known = Object.entries(taste.save());
$("taste-note").textContent = known.length ? "Ocenia gust, którego gra nauczyła się od ciebie w tej przeglądarce." : "Gra jeszcze nie zna twojego gustu, więc każda ocena to zero i decyduje los. Zagraj chwilę i wróć tutaj.";
const number = (n) => n.toFixed(2).replace(".", ",").replace(/^-(0,00)$/, "$1").replace("-", "\u2212");
function tryCouple() {
  const mother = (() => { let w; do w = spawnWord(); while (!person(w).isWoman); return w; })();
  let father; do father = spawnWord(); while (!canMate(mother, father));
  const daughters = new Set();
  for (let i = 0; i < 300 && daughters.size < 6; i++) { const w = breed(mother, father); if (person(w).isWoman) daughters.add(w); }
  const words = [...daughters], winner = taste.best(words), highest = Math.max(...words.map(taste.score));
  $("couple").replaceChildren(...[mother, father].map((w) => portrait(w, "animal", [nameTag(w), el("small", "", genes(w).join(" + "))])));
  $("tries").replaceChildren(...words.map((w) => el("tr", w === winner ? "won" : "", el("td", "", lastName(w)), el("td", "", genes(w).join(" + ")), el("td", "", number(taste.score(w))))));
  $("verdict").replaceChildren("Wygrywa ", el("b", "", fullName(winner)), !known.length ? "." : taste.score(winner) === highest ? ", bo ma najwyższą ocenę." : ". Tym razem zdecydował los.");
}
$("again").onclick = tryCouple; tryCouple();

const judged = known.filter(([, [up, down]]) => up !== down).map(([text, [up, down]]) => [text, (up - down) / (up + down + 2)]).sort((a, b) => b[1] - a[1]);
$("own-taste").hidden = judged.length === 0;
const readable = (text) => (text.startsWith("-") ? text : text.startsWith("^") ? `${text.slice(1)}-` : text.endsWith("$") ? `-${text.slice(0, -1)}` : text);
const list = (title, className, all) => el("div", "", el("p", "", title), el("ul", className, ...(all.length ? [...new Set(all.map(([text]) => readable(text)))].slice(0, 12).map((text) => el("li", "", text)) : [el("li", "", "jeszcze nic")])));
$("own-taste").lastElementChild.replaceChildren(list("Śmieszy cię", "yes", judged.filter(([, n]) => n > 0)), list("Nie śmieszy", "no", judged.filter(([, n]) => n < 0).reverse()));
