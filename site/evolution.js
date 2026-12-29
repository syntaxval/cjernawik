// Which kind of creature a word grows into. Wild words are always the simplest kind.
export const LADDER = ["normal", "crazy", "animal"];
export const ERAS = ["era kleksów", "era odjechanych", "era zwierzaków"];
export const FIRSTS = ["", "Pierwszy odjechany!", "Pierwszy zwierzak!"];
export const level = (look) => Math.max(0, LADDER.indexOf(look));

/** Two of the same kind have a child one step up. In a mixed couple the more evolved kind wins. */
export function childLook(a, b) {
  const [x, y] = [level(a), level(b)];
  return LADDER[x === y ? Math.min(x + 1, LADDER.length - 1) : Math.max(x, y)];
}
