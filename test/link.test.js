import assert from "node:assert/strict";
import { test } from "node:test";

globalThis.location = { origin: "https://example.com", hash: "" };
const { linkTo, readLink } = await import("../site/link.js");
const open = (address) => readLink(new URL(address).hash);

test("a link brings back the same creature", () => {
  for (const look of ["normal", "crazy", "animal"]) for (const word of ["żółć", "parzyrnik"]) for (const drawing of [1, 2]) {
    const { word: w, look: l, drawing: d } = open(linkTo(word, look, drawing));
    assert.deepEqual([w, l, d], [word, look, drawing]);
  }
  assert(open(linkTo("mamka", "animal", 2, true)).isMutant);
  assert.equal(readLink("#żaba".normalize("NFD")).word, "żaba");
});

test("anything else in the address is ignored", () => {
  for (const bad of ["", "#", "#a", "#%E0%A4%A", "#<b>/kregowiec", "#a b", `#${"x".repeat(40)}`]) assert.equal(readLink(bad), undefined);
  assert.equal(readLink("#rzurnik/constructor").look, undefined);
});
