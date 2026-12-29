// The original warp-mnemonic generator, ported with its quirks, plus breeding.
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const V = [..."aieouy"];
const C = [..."bcdefghijklmnprstwz"]; // "e" and "i" are in the original consonant list too
const DS = ["sz", "ch", "cz", "rz"];
const SS = ["ć", "ń", "ż", "ź", "ł"];
const MEMES = ["c v ds", "v ds v", "c ds v", "c ds c", "v ds c", "ss v c", "v ss c", "c ss v", "c v ss", "v c ss"].map((m) => m.split(" "));
const FIXES = [[/^y/, "i"], [/^ń/, "n"], [/^ć/, "c"], [/y$/, "i"], [/aa/, "a"], [/ee/, "e"], [/uu/, "u"], [/ii/, "i"], [/yy/, "y"], [/oo/, "o"]];
const SUFFIXES = ["isko", "ator", "uś", "ek", "nik", "ucha", "arz", "ota"];

export function spawnWord() {
  const skeleton = Array.from({ length: 2 + Math.floor(Math.random() * 3) }, () => ["c", "v"]).flat();
  if (Math.random() < 0.5) skeleton.splice(Math.floor(Math.random() * skeleton.length), 0, ...pick(MEMES));
  const word = skeleton.map((s) => pick({ v: V, c: C, ds: DS, ss: SS }[s])).join("");
  return FIXES.reduce((w, [from, to]) => w.replace(from, to), word);
}

/** Splits a word into syllable-like genes. Each gene is also one segment of the body. */
export function genes(word) {
  const parts = word.match(/(?:sz|ch|cz|rz|[^aeiouyąęó])*[aeiouyąęó]|[^aeiouyąęó]+$/g) ?? [word];
  if (parts.length > 1 && !/[aeiouyąęó]/.test(parts.at(-1))) parts.push(parts.splice(-2).join(""));
  return parts;
}

const addSuffix = (word) => word.slice(0, 9).replace(/[aeiouy]+$/, "") + pick(SUFFIXES);

/** The child gets the front of one parent and the back of the other. */
export function breed(a, b) {
  if (Math.random() < 0.5) [a, b] = [b, a];
  const x = genes(a);
  const y = genes(b);
  let child = x.slice(0, Math.ceil(x.length / 2)).join("") + y.slice(Math.floor(y.length / 2)).join("");
  if (child === a || child === b || Math.random() < 0.2) child = addSuffix(child);
  return child.length > 14 ? addSuffix(child) : child;
}

export function mutate(word) {
  const g = genes(word);
  const i = Math.floor(Math.random() * g.length);
  const roll = Math.random();
  if (roll < 0.35) return addSuffix(word);
  if (roll < 0.5 && word.length < 10) g.splice(i, 0, g[i]);
  else if (roll < 0.75) g[i] = g[i].replace(/[aeiouy]/, pick(V));
  else g[i] = g[i].replace(/^(sz|ch|cz|rz|[^aeiouy])?/, pick([...C, ...DS, ...SS]));
  return g.join("");
}
