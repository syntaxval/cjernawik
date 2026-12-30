import assert from "node:assert/strict";
import { test } from "node:test";
import { person } from "../site/names.js";
import { openTaste } from "../site/taste.js";
import { spawnWord } from "../site/words.js";
import { canMate, openWorld, SIZE } from "../site/world.js";

const isWoman = (word) => person(word).isWoman;
const women = (world) => world.people.filter((p) => isWoman(p.word)).length;
function check(world) {
  assert.equal(world.people.length, SIZE);
  assert.equal(new Set(world.people.map((p) => p.word)).size, SIZE);
  for (const { word } of world.people) assert.match(word, /^[a-ząćęłńóśźż]{2,24}$/);
}

test("a world keeps 30 different creatures, half of them women, whatever happens", () => {
  for (let round = 0; round < 20; round++) {
    const world = openWorld();
    for (let i = 0; i < 100; i++) {
      const couple = world.couple(), { babies } = world.mate(...couple);
      assert(canMate(...couple) && canMate(...babies));
      assert(canMate(...world.blast(world.people[i % SIZE].word).parents));
      let stranger;
      do stranger = spawnWord(); while (world.has(stranger));
      world.join(stranger, "normal");
      check(world);
      assert.equal(women(world), SIZE / 2);
    }
  }
});

test("a saved world opens again, and a broken one starts afresh", () => {
  const world = openWorld(), couple = world.couple();
  world.mate(...couple);
  const again = openWorld(JSON.parse(JSON.stringify(world.save())));
  assert(!again.isNew && again.isDead(couple[0]));
  assert.deepEqual(again.people, world.people);
  for (const broken of [{}, { people: [] }, { people: Array(SIZE).fill({ word: "a", look: "zzz" }) }, "x"]) assert(openWorld(broken).isNew);
});

test("two of the same kind have babies one step up", () => {
  const world = openWorld(), couple = world.couple();
  assert.equal(world.mate(...couple).look, "crazy");
  assert.equal(world.count(1), 2);
});

test("a new era needs more than half of the world", () => {
  const people = [...openWorld().people].map(({ word }, i) => ({ word, look: i < SIZE / 2 ? "crazy" : "normal" }));
  const world = openWorld({ people, dead: [], blasted: [] });
  assert.equal(world.era(), 0);
  world.people[SIZE - 1].look = "animal";
  assert.equal(world.era(), 1);
});

test("the heir of a blown up creature takes its place and its kind", () => {
  const world = openWorld();
  world.people[3].look = "animal";
  const { word } = world.people[3], heir = world.blast(word);
  assert.deepEqual(world.people[3], { word: heir.baby, look: "animal" });
  assert(world.isBlasted(word) && !world.has(word));
});

test("the game learns which words you like", () => {
  const taste = openTaste();
  for (let i = 0; i < 40; i++) { taste.judge("szkapa", false); taste.judge("babuś", true); }
  assert(taste.score("babuś") > 0 && taste.score("szkapa") < 0);
  assert.equal(openTaste(JSON.parse(JSON.stringify(taste.save()))).score("babuś"), taste.score("babuś"));
  for (const broken of [null, 5, "x", { a: 1, b: [1], c: [1, -2], d: [NaN, 1] }]) assert.equal(openTaste(broken).score("abc"), 0);
});
