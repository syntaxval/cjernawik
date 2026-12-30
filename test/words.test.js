import assert from "node:assert/strict";
import { test } from "node:test";
import { breed, draft, genes, isFine, LONGEST, spawnWord, spell } from "../site/words.js";

test("new words have 4 to 8 letters and pass the gate", () => {
  for (let i = 0; i < 5000; i++) { const word = spawnWord(); assert(isFine(word) && word.length >= 4 && word.length <= 8, word); }
});

test("a word is drafted from four pieces and spelled the Polish way", () => {
  assert.equal(draft().length, 4);
  assert.deepEqual(["kyb", "szib", "kebo"].map(spell), ["kib", "szyb", "kiebo"]);
});

test("genes add up to the word", () => {
  assert.deepEqual(genes("parzyrnik"), ["pa", "rzy", "rnik"]);
  for (let i = 0; i < 1000; i++) { const word = spawnWord(); assert.equal(genes(word).join(""), word); }
});

test("Kruzek and Brzuno can have Krubrzuno and Brzuzek", () => {
  const babies = new Set(Array.from({ length: 2000 }, () => breed("kruzek", "brzuno")));
  assert(babies.has("krubrzuno") && babies.has("brzuzek"));
  for (const word of babies) assert(isFine(word) && word.length <= LONGEST, word);
});
