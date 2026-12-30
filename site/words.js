// Makes the words. A word is a start, a middle and an ending that Polish really uses, so it sounds as if it meant something.
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const chance = (part) => Math.random() < part;

// Hard stops first, because they sound the funniest. A repeated entry comes up more often.
const STARTS = [..."bbbpppkkgggmmfdtłwnzhl", "ch", "ch", "cz", "sz", "rz", "ż"];
const CLUSTERS = ["szcz", "chrz", "krz", "prz", "trz", "brz", "chl", "chl", "bl", "pl", "kl", "gl", "ml", "br", "kr", "gr", "mr", "sm", "szm", "szp", "szk", "szt", "kł", "pł", "gn", "kn", "gż", "bzd", "pch"];
const SOFT = ["ci", "dzi", "si", "zi", "ni", "pi", "mi", "bi", "fi"]; // the "i" only softens, so another vowel follows
const VOWELS = [..."uuuuaaaoooyyei"];
const MIDDLES = [..."bbbppkkggmmnldtrłzf", "ch", "ch", "cz", "sz", "ż"];
const THICK = ["mb", "mp", "mpl", "ndz", "rb", "rg", "rk", "lg", "lb", "lk", "bl", "gl", "chl", "chr", "szcz", "szk", "szl", "żdż", "zd", "zg", "bz", "bzd", "ps", "pk", "mk", "gw", "tl"];
const ENDINGS = ["ek", "ek", "ak", "uk", "uś", "uś", "yś", "uch", "uch", "ucha", "ol", "oń", "ul", "ula", "ela", "ała", "acz", "arz", "ota", "isko", "ajda", "ęga", "ajło", "unia", "usia", "oł", "un", "yk", "o", "a", "a", "y"];

export const LONGEST = 9;
// Insults and slurs that the pieces could spell by accident.
const RUDE = /chuj|huj|kurw|pizd|jeb|cip|ciot|cwel|żyd|peda|dziwk|suk[ai]/;
/** Polish spells some sounds in one way only: "ki" and not "ky", "szy" and not "szi". */
const FIXES = [[/([kg])y/g, "$1i"], [/([kg])ę/g, "$1ę"], [/(sz|cz|rz|ż|ch|h|ł|r|d|t)i(?![aeouąęó])/g, "$1y"], [/([lj])y/g, "$1i"], [/([kg])e/g, "$1ie"], [/ł([lł])/g, "$1"], [/([^szcrd])\1/g, "$1"]];
export const spell = (word) => FIXES.reduce((w, [from, to]) => w.replace(from, to), word);

/** The four pieces of a new word, before the spelling is put right: start, vowel, middle and ending. */
export function draft() {
  const roll = Math.random(), isThick = roll < 0.4;
  let start = isThick ? pick(CLUSTERS) : roll < 0.55 ? pick(SOFT) : pick(STARTS);
  const vowel = pick(SOFT.includes(start) ? [..."uuaaoe"] : VOWELS);
  // "bu" becomes "bubu" now and then. Repeating a syllable is an old nursery trick.
  if (!isThick && start.length === 1 && chance(0.12)) start += vowel + start;
  // One hard cluster in a word is funny. Two are only hard to say.
  return [start, vowel, pick(isThick || chance(0.45) ? MIDDLES : THICK), pick(ENDINGS)];
}

/** Good to say, and not too long. */
export const isFine = (word) => word.length >= 4 && word.length <= LONGEST && genes(word).length > 1 && !/[^aeiouyąęó]{5}|[aeouyąęó]{2}/.test(word) && !RUDE.test(word);

export function spawnWord() {
  for (;;) { const word = spell(draft().join("")); if (isFine(word) && (word.length < 8 || word.length === 8 && chance(0.4))) return word; }
}

/** Splits a word into syllable-like genes. Each gene is also one segment of the body. */
export function genes(word) {
  const parts = word.match(/(?:sz|ch|cz|rz|[^aeiouyąęó])*[aeiouyąęó]|[^aeiouyąęó]+$/g) ?? [word];
  if (parts.length > 1 && !/[aeiouyąęó]/.test(parts.at(-1))) parts.push(parts.splice(-2).join(""));
  return parts;
}

const addEnding = (word) => word.replace(/[aeiouyąęó]+$/, "") + pick(ENDINGS);

/**
 * The child gets one or two syllables from the front of one parent and one or two from the back of the other.
 * That cuts long words down, so a funny piece can live on without the dull rest.
 */
export function breed(a, b) {
  let child = a;
  for (let i = 0; i < 30; i++) {
    const [x, y] = chance(0.5) ? [genes(a), genes(b)] : [genes(b), genes(a)];
    const front = x.slice(0, chance(0.6) ? 1 : 2).join("");
    child = spell(chance(0.25) ? addEnding(x.slice(0, 2).join("")) : front + y.slice(chance(0.6) ? -1 : -2).join(""));
    if (child !== a && child !== b && isFine(child)) return child;
  }
  return mutate(child);
}

/** Changes one thing: the ending, the start or a vowel. */
export function mutate(word) {
  for (let i = 0; i < 30; i++) {
    const g = genes(word).slice(0, 3), roll = Math.random();
    if (roll < 0.4) g.splice(0, g.length, addEnding(g.slice(0, 2).join("")));
    else if (roll < 0.7) g[0] = g[0].replace(/^[^aeiouyąęó]*/, pick([...STARTS, ...CLUSTERS]));
    else g[0] = g[0].replace(/[aeiouyąęó]$/, pick(VOWELS));
    const child = spell(g.join(""));
    if (child !== word && isFine(child)) return child;
  }
  return spawnWord();
}
