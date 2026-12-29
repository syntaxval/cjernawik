// The word on the page. Its letters jump in one after another, and the old ones fall off.
const isCalm = matchMedia("(prefers-reduced-motion: reduce)");
const between = (a, b) => a + Math.random() * (b - a);

/** `thin` lists which words, counted from 0, are first names. */
export function showWord(box, text, ink, thin = []) {
  if ((box.dataset.word ?? "") === text) return;
  dropLetters(box);
  box.dataset.word = text;
  if (!text) return box.replaceChildren();
  const read = document.createElement("span"), show = document.createElement("span"); // One for screen readers, one for the eyes.
  read.className = "read"; read.textContent = text; show.className = "letters"; show.ariaHidden = "true";
  let i = 0, line = show;
  for (const [n, word] of text.split(" ").entries()) {
    if (word === "+") line = show;
    if (n) line.append(" ");
    // In a couple a first name stays with its last name, also when the line breaks.
    if (thin.includes(n) && text.includes(" + ")) { line = document.createElement("span"); show.append(line); }
    const whole = document.createElement("span");
    if (thin.includes(n)) whole.className = "first";
    for (const letter of word) {
      const l = document.createElement("span"); l.textContent = letter; whole.append(l);
      const dark = "#14141c", bright = ink ? `rgb(${ink.join(" ")})` : dark, turn = between(-50, 50);
      l.animate(isCalm.matches ? [{ opacity: 0 }, { opacity: 1 }] : [
        { opacity: 0, transform: `translateY(.5em) scale(0) rotate(${turn}deg)`, color: bright, easing: "cubic-bezier(.5,0,.8,.5)" },
        { opacity: 1, transform: `translateY(-.32em) scale(1.45,1.6) rotate(${-turn * 0.3}deg)`, color: bright, offset: 0.42, easing: "ease-in" },
        { opacity: 1, transform: "translateY(.05em) scale(1.22,.74)", color: bright, offset: 0.64, easing: "ease-out" },
        { opacity: 1, transform: "translateY(-.05em) scale(.94,1.1)", offset: 0.82 },
        { opacity: 1, transform: "none", color: dark },
      ], { duration: isCalm.matches ? 150 : 520, delay: isCalm.matches ? 0 : i++ * 42, fill: "backwards" });
    }
    line.append(whole);
  }
  box.replaceChildren(read, show);
}

function dropLetters(box) {
  const old = box.querySelector(".letters");
  if (!old || isCalm.matches || !old.offsetWidth) return;
  const { left, top, width } = old.getBoundingClientRect(), style = getComputedStyle(box);
  Object.assign(old.style, { position: "fixed", left: `${left}px`, top: `${top}px`, width: `${width + 1}px`, font: style.font, textAlign: "center", pointerEvents: "none" });
  document.body.append(old);
  const falls = [...old.querySelectorAll("span")].filter((s) => !s.children.length).map((l) => l.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${between(-30, 30)}px, ${between(60, 130)}px) rotate(${between(-90, 90)}deg) scale(.5)`, opacity: 0 }], { duration: between(200, 340), easing: "cubic-bezier(.5,0,1,.6)", fill: "forwards" }).finished);
  Promise.all(falls).finally(() => old.remove());
}
