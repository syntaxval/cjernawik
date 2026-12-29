// The living world: 30 creatures. Babies take their parents' places, so its size never changes.
import { spawnWord, breed, mutate } from "./words.js";
import { level, childLook, LADDER } from "./evolution.js";

export const SIZE = 30;
const TRIES = 6; // words to choose from for every newcomer
const REMEMBERED = 120; // how many of the dead are kept, so that the tape can tell who is gone

const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** `saved` is what `save()` returned. `settlers` are words that move in when a new world starts. `taste` picks the funniest words. */
export function openWorld(saved, settlers = [], lookOf = () => LADDER[0], taste = { score: () => 0, best: pick }) {
  const isFine = Array.isArray(saved?.people) && saved.people.length === SIZE && saved.people.every((p) => typeof p?.word === "string" && LADDER.includes(p.look));
  const people = isFine ? saved.people.map(({ word, look }) => ({ word, look })) : [];
  let dead = isFine && Array.isArray(saved.dead) ? saved.dead : [], blasted = isFine && Array.isArray(saved.blasted) ? saved.blasted : [];
  if (!isFine) for (const word of new Set(settlers)) if (people.length < SIZE) people.push({ word, look: lookOf(word) });
  const has = (word) => people.some((p) => p.word === word);

  const find = (word) => people.find((p) => p.word === word);
  const isBlasted = (word) => !has(word) && blasted.includes(word);
  const isDead = (word) => !has(word) && dead.includes(word) || isBlasted(word);
  const isTaken = (word) => has(word) || dead.includes(word) || blasted.includes(word);
  /** The funniest of a few words that `make` comes up with and nobody has had. */
  function choose(make) {
    const words = [];
    for (let i = 0; i < 60 && words.length < TRIES; i++) { const word = make(i); if (!isTaken(word)) words.push(word); }
    return words.length ? taste.best(words) : undefined;
  }
  // The first version of the world had longer words. The wild ones of the simplest kind get new names.
  if (isFine && !Array.isArray(saved.blasted)) for (const p of people) if (p.look === LADDER[0] && !settlers.includes(p.word)) p.word = stranger();
  function stranger() { let word; do word = choose(spawnWord); while (!word); return word; }
  while (people.length < SIZE) people.push({ word: stranger(), look: LADDER[0] });
  /** How many are of this kind or higher. */
  const count = (step) => people.filter((p) => level(p.look) >= step).length;
  const freshWord = (a, b) => choose((i) => (i > 20 ? mutate(breed(a, b)) : breed(a, b))) ?? stranger();
  return {
    isNew: !isFine, people, has, isDead, isBlasted, count, stranger,
    look: (word) => find(word)?.look,
    save: () => ({ people, dead, blasted }),
    /** The highest kind that more than half of the world has reached. */
    era() { let step = LADDER.length - 1; while (step && count(step) <= SIZE / 2) step--; return step; },
    /** Two babies take the places of their parents. */
    mate(a, b) {
      const look = childLook(find(a).look, find(b).look), babies = [];
      for (const parent of [a, b]) {
        const word = freshWord(a, b);
        babies.push(word); people[people.indexOf(find(parent))] = { word, look };
        dead = [...dead, parent].slice(-REMEMBERED);
      }
      return { babies, look };
    },
    /** A couple that finds each other without help. Equals like each other best. `busy` words are left alone. */
    couple(busy = []) {
      const free = people.filter((p) => !busy.includes(p.word)), a = pick(free);
      if (free.length < 2) return;
      const others = free.filter((p) => p !== a), equals = others.filter((p) => p.look === a.look);
      return [a.word, pick(equals.length && Math.random() < 0.75 ? equals : others).word];
    },
    /** Blown up. Two of the funniest have a baby that takes the place, of the same kind, so the era neither gains nor loses. Returns it. */
    blast(word) {
      const place = people.indexOf(find(word));
      blasted = [...blasted.filter((w) => w !== word), word].slice(-REMEMBERED);
      if (place < 0) return;
      const { look } = people[place], [a, ...others] = people.filter((p) => p.word !== word).map((p) => [taste.score(p.word) + Math.random() * 0.05, p.word]).sort((x, y) => y[0] - x[0]).slice(0, 8).sort(() => Math.random() - 0.5);
      const parents = [a[1], others[0][1]], baby = freshWord(...parents);
      people[place] = { word: baby, look };
      return { baby, parents, look };
    },
    /** A stranger moves in. Someone of the same kind makes room, or else someone of the lowest kind. */
    join(word, look, busy = []) {
      if (has(word)) return;
      const free = people.filter((p) => !busy.includes(p.word)), same = free.filter((p) => p.look === look), lowest = Math.min(...free.map((p) => level(p.look)));
      const gone = pick(same.length ? same : free.filter((p) => level(p.look) === lowest));
      people[people.indexOf(gone)] = { word, look };
      dead = dead.filter((w) => w !== word); blasted = blasted.filter((w) => w !== word);
    },
  };
}
