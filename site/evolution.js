// Which kind of creature a word grows into. Wild words are always the simplest kind.
export const LADDER = ["normal", "crazy", "animal"];
// Each era is named after the organisms that more than half of the world has reached.
export const ERAS = [
  { name: "era pierwotniaków", kind: "pierwotniaki", one: "pierwotniak", latin: "Protozoa" },
  { name: "era bezkręgowców", kind: "bezkręgowce", one: "bezkręgowiec", latin: "Invertebrata" },
  { name: "era kręgowców", kind: "kręgowce", one: "kręgowiec", latin: "Vertebrata" },
];
export const FIRSTS = ["", "Pierwszy bezkręgowiec!", "Pierwszy kręgowiec!"];
export const level = (look) => Math.max(0, LADDER.indexOf(look));

/** Two of the same kind have a child one step up. In a mixed couple the more evolved kind wins. */
export function childLook(a, b) {
  const [x, y] = [level(a), level(b)];
  return LADDER[x === y ? Math.min(x + 1, LADDER.length - 1) : Math.max(x, y)];
}
