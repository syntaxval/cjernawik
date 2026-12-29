// Learns which words you find funny. A blast counts against every piece of a word, and catching or framing counts for it.
import { genes } from "./words.js";

const KEPT = 800; // pieces to remember
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** The pieces that are judged: syllables, pairs of letters and the ending. New words share many of them with old ones. */
export function pieces(word) {
  const whole = `^${word}$`;
  return [...new Set([...genes(word), ...Array.from({ length: whole.length - 1 }, (_, i) => whole.slice(i, i + 2)), `-${word.slice(-3)}`])];
}

/** `saved` is what `save()` returned: how often each piece was liked and disliked. */
export function openTaste(saved) {
  const isPair = (v) => Array.isArray(v) && v.length === 2 && v.every((n) => Number.isFinite(n) && n >= 0);
  let known = new Map(Object.entries(saved && typeof saved === "object" ? saved : {}).filter(([, v]) => isPair(v)));
  function judge(word, isFunny, weight = 1) {
    for (const piece of pieces(word)) {
      const [liked, disliked] = known.get(piece) ?? [0, 0];
      known.delete(piece); // Moves it to the end, so the pieces that were not seen for the longest time go first.
      known.set(piece, isFunny ? [liked + weight, disliked] : [liked, disliked + weight]);
    }
    known = new Map([...known].slice(-KEPT));
  }
  /** From -1, dull, to 1, funny. Unknown pieces count as 0. */
  function score(word) {
    const all = pieces(word);
    return all.reduce((sum, piece) => { const [liked, disliked] = known.get(piece) ?? [0, 0]; return sum + (liked - disliked) / (liked + disliked + 2); }, 0) / all.length;
  }
  return {
    judge, score,
    /** The funniest of a few words. One in five is a plain guess, so there is always something new. */
    best: (words) => (Math.random() < 0.2 ? pick(words) : words.map((word) => [score(word), word]).reduce((a, b) => (b[0] > a[0] ? b : a))[1]),
    save: () => Object.fromEntries(known),
  };
}
