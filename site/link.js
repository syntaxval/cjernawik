// Every creature has a link. The word is its whole genome, so the address needs only the word and its kind,
// for example /#parzyrnik/kregowiec. A mutant ze Spychowa has /mutant at the end. Nothing is stored anywhere.
const KINDS = { normal: "pierwotniak", crazy: "bezkregowiec", animal: "kregowiec" };
// Links without a number mean this style of drawing. Never change it, or the creatures in old links change too.
const PLAIN = 2;

export function linkTo(word, look, drawing = PLAIN, isMutant = false) {
  return `${location.origin}/#${encodeURIComponent(word)}/${KINDS[look]}${drawing === PLAIN ? "" : `/${drawing}`}${isMutant ? "/mutant" : ""}`;
}

/** Reads the address. `look` is missing in the first links, which had only a word. */
export function readLink(hash = location.hash) {
  let parts;
  try { parts = decodeURIComponent(hash.slice(1)).normalize("NFC").toLowerCase().split("/"); } catch { return; }
  const [word, kind, drawing] = parts;
  if (!/^[a-ząćęłńóśźż]{2,24}$/.test(word)) return;
  const look = Object.keys(KINDS).find((l) => KINDS[l] === kind);
  return { word, look, drawing: look ? (drawing === "1" ? 1 : PLAIN) : undefined, ...(look && parts.at(-1) === "mutant" && { isMutant: true }) };
}

/** Copies the link and says so on the button for a moment. */
export async function copyLink(label, address) {
  const before = label.dataset.text ??= label.textContent;
  try { await navigator.clipboard.writeText(address); label.textContent = "Gotowe!"; setTimeout(() => { label.textContent = before; }, 1500); } catch { prompt("Link:", address); }
}
