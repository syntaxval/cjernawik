// Ridiculous things that animals wear. Every syllable after the second, except the last, brings one. SHA-256 of the word brings one more.
// Each place on the body holds one thing. Head things are drawn around the head's (0, 0), the others around their own place.
import { hash } from "./creature.js";
import { shape, oval, at, both } from "./animals.js";

const DARK = "#14141c", PAPER = "#fbfcf8", RED = "#d3203f", GOLD = "#f4c91c", STEEL = "#b9c3cc", MEAT = "#b5492f";

// Where things sit on each head: eye x, eye y, eye radius, top of the skull, upper lip, chin.
export const SPOTS = {
  horse: [0.17, -0.2, 0.105, -0.43, 0.35, 0.54], pig: [0.14, -0.15, 0.075, -0.36, 0.24, 0.42], cow: [0.15, -0.17, 0.09, -0.42, 0.31, 0.42], sheep: [0.12, -0.08, 0.09, -0.36, 0.23, 0.38],
  goat: [0.14, -0.15, 0.1, -0.36, 0.25, 0.4], rooster: [0.16, -0.1, 0.115, -0.33, 0.13, 0.48], duck: [0.13, -0.16, 0.105, -0.38, 0.15, 0.3], bulldog: [0.18, -0.12, 0.09, -0.35, 0.16, 0.4],
  rabbit: [0.14, -0.1, 0.115, -0.3, 0.16, 0.36], moose: [0.12, -0.19, 0.075, -0.37, 0.36, 0.5], camel: [0.18, -0.17, 0.11, -0.39, 0.24, 0.45], croc: [0.17, -0.29, 0.09, -0.38, 0.2, 0.44], hippo: [0.14, -0.24, 0.08, -0.39, 0.18, 0.42],
};

const PLACES = {
  // (0, 0) is the top of the skull.
  hat: {
    pot(g) { shape(g, "M-.27 .06L-.23 -.24H.23L.27 .06Z", STEEL, 0.02); shape(g, "M-.29 .03H.29V.08H-.29Z", "#dfe6ea", 0.016); shape(g, "M.25 -.1L.52 -.17", null, 0.075); shape(g, "M.27 -.105L.51 -.165", null, 0.04, "#7a2a20"); shape(g, "M-.16 -.19L-.18 -.03", null, 0.025, PAPER); },
    mohair(g, p) { g.lineCap = "round"; for (const [line, color] of [[0.03, DARK], [0, "#e0559b"]]) oval(g, 0, -0.06, 0.3, 0.15, color, 0, line); for (let i = 0; i < 46; i++) { const a = i * 2.4, k = 0.5 + ((i * 0.37) % 1) * 0.55, x = Math.cos(a) * 0.29 * k, y = -0.06 + Math.sin(a) * 0.145 * k; shape(g, `M${x} ${y}q${Math.cos(a) * 0.03} ${Math.sin(a) * 0.03 + 0.01} ${Math.cos(a + Math.sin(p.phase * 0.4)) * 0.06} ${Math.sin(a) * 0.05}`, null, 0.011, i % 3 ? "#f58cc0" : "#a82c6b"); } oval(g, 0, -0.21, 0.025, 0.03, "#a82c6b", 0, 0.012); },
    curlers(g) { for (const [x, y] of [[-0.21, 0.03], [0.21, 0.03], [-0.11, -0.05], [0.11, -0.05], [0, -0.07], [-0.06, -0.17], [0.07, -0.17]]) at(g, x, y, x * 1.2, () => { g.fillStyle = y < -0.1 ? "#7ec8e3" : "#f39ac0"; g.beginPath(); g.roundRect(-0.055, -0.045, 0.11, 0.09, 0.02); g.fill(); g.lineWidth = 0.014; g.strokeStyle = DARK; g.stroke(); shape(g, "M-.03 -.04V.04M0 -.04V.04M.03 -.04V.04", null, 0.008); }); },
    bobble(g, p) { shape(g, "M-.27 .08C-.3 -.22 -.1 -.3 0 -.3C.1 -.3 .3 -.22 .27 .08Z", "#1d6fd1"); shape(g, "M-.26 -.05L-.17 -.13L-.08 -.05L0 -.13L.08 -.05L.17 -.13L.26 -.05", null, 0.03, PAPER); shape(g, "M-.29 .03Q0 -.03 .29 .03V.11Q0 .05 -.29 .11Z", RED); oval(g, Math.sin(p.phase * 0.8) * 0.03, -0.35, 0.085, 0.08, PAPER); },
    cone(g) { shape(g, "M-.18 .04L-.045 -.46H.045L.18 .04Z", "#ff6a13", 0.02); shape(g, "M-.135 -.12L-.1 -.24H.1L.135 -.12Z", PAPER, 0.012); shape(g, "M-.28 .03H.28V.09H-.28Z", "#ff6a13", 0.018); },
    colander(g) { shape(g, "M-.29 .06C-.27 -.3 .27 -.3 .29 .06Z", STEEL, 0.02); for (const [y, n] of [[-0.02, 7], [-0.09, 5], [-0.155, 3]]) for (let i = 0; i < n; i++) oval(g, (i - (n - 1) / 2) * 0.075, y, 0.015, 0.015, DARK, 0, 0); both(g, () => shape(g, "M.28 -.01C.4 -.05 .4 .08 .28 .05", null, 0.03)); shape(g, "M.05 -.2C.12 -.36 .2 -.2 .24 -.3M-.1 .06C-.12 .16 -.06 .2 -.1 .28", null, 0.024, "#f3d77a"); },
    hen(g, p) { const peck = Math.max(0, Math.sin(p.phase * 0.9)) * 0.05; shape(g, "M-.24 .06C-.3 .02 -.12 .06 0 .05C.12 .06 .3 .02 .24 .09C.1 .14 -.1 .14 -.24 .06Z", "#c99a3a"); shape(g, "M-.2 .02C-.28 -.18 -.2 -.2 -.14 -.12C-.05 -.1 .02 -.12 .06 -.2C.1 -.3 .22 -.26 .2 -.15C.22 .02 .1 .07 0 .07C-.1 .07 -.17 .07 -.2 .02Z", "#b8622c"); at(g, 0, peck, peck, () => { shape(g, "M.08 -.24C.06 -.32 .11 -.32 .12 -.28C.13 -.34 .18 -.32 .17 -.25Z", RED, 0.012); shape(g, "M.2 -.2L.27 -.17L.2 -.15Z", GOLD, 0.012); oval(g, 0.145, -0.2, 0.022, 0.022, PAPER, 0, 0.01); oval(g, 0.15, -0.2, 0.009, 0.009, DARK, 0, 0); }); shape(g, "M-.09 -.04C-.02 -.06 .04 -.02 .03 .02C-.02 .04 -.07 .02 -.09 -.04Z", "#8c451a", 0.012); },
    plunger(g, p) { at(g, 0, 0, Math.sin(p.phase * 0.9) * 0.09, () => { shape(g, "M0 -.12V-.52", null, 0.06); shape(g, "M0 -.12V-.515", null, 0.032, "#d9a45b"); shape(g, "M-.18 .06C-.19 -.1 -.07 -.12 -.05 -.17H.05C.07 -.12 .19 -.1 .18 .06Z", "#c3372b", 0.02); shape(g, "M-.11 -.02C-.1 -.07 -.06 -.08 -.04 -.1", null, 0.02, "#f0998e"); }); },
    egg(g, p) { shape(g, `M-.24 .02C-.34 -.08 -.12 -.16 -.04 -.12C.06 -.2 .24 -.12 .22 -.03C.36 .02 .24 .1 .17 .07C.17 ${0.2 + Math.sin(p.phase * 0.5) * 0.02} .09 .2 .08 .08C-.02 .12 -.12 .06 -.24 .02Z`, PAPER, 0.016); oval(g, 0.02, -0.05, 0.09, 0.065, "#f7b516", 0, 0.012); oval(g, -0.01, -0.07, 0.025, 0.014, "#fde9a5", -0.3, 0); },
    cutlet(g) { shape(g, "M-.27 .03C-.34 -.1 -.16 -.17 -.04 -.13C.08 -.2 .3 -.14 .3 -.02C.32 .09 .12 .1 .02 .08C-.1 .12 -.22 .1 -.27 .03Z", "#c9832f", 0.02); for (let i = 0; i < 16; i++) oval(g, Math.sin(i * 2.4) * 0.21, -0.03 + Math.cos(i * 3.7) * 0.07, 0.014, 0.009, i % 2 ? "#8c4f14" : "#eab766", i, 0); shape(g, "M.02 -.08V-.2", null, 0.018, "#2d7a2d"); for (const [x, y] of [[-0.03, -0.2], [0.03, -0.24], [0.08, -0.18]]) oval(g, x, y, 0.04, 0.034, "#46a040", 0, 0.011); },
    briefs(g) { shape(g, "M-.28 -.02C-.3 -.2 .3 -.2 .28 -.02L.13 .07C.1 -.03 -.1 -.03 -.13 .07Z", PAPER, 0.018); shape(g, "M-.285 -.05C-.24 -.24 .24 -.24 .285 -.05", null, 0.03, "#2b6cd4"); for (const [x, y] of [[-0.17, -0.06], [0, -0.11], [0.17, -0.06]]) heart(g, x, y, 0.035); },
  },
  // Gets the eye positions.
  eyes: {
    taped(g, p, [x, y, r]) { const k = r * 1.35; both(g, () => { oval(g, x, y, k, k, "rgb(200 230 245 / .28)", 0, 0.034); shape(g, `M${x + k} ${y}L${x + k + 0.09} ${y - 0.03}`, null, 0.026); }); shape(g, `M${-x + k} ${y}Q0 ${y - 0.05} ${x - k} ${y}`, null, 0.03); at(g, 0, y - 0.01, 0.15, () => { g.fillStyle = "#f3ecd2"; g.beginPath(); g.roundRect(-0.045, -0.05, 0.09, 0.1, 0.01); g.fill(); g.lineWidth = 0.012; g.strokeStyle = DARK; g.stroke(); }); },
    hearts(g, p, [x, y, r]) { both(g, () => heart(g, x, y, r * 1.35, "rgb(255 60 120 / .72)", 0.022)); shape(g, `M${-x + r * 0.8} ${y - r * 0.4}H${x - r * 0.8}`, null, 0.028); },
    goggles(g, p, [x, y, r]) { const w = x + r * 1.6, k = r * 1.6; shape(g, `M${-w - 0.1} ${y - 0.05}L${w + 0.1} ${y - 0.05}`, null, 0.06, "#17833f"); g.beginPath(); g.roundRect(-w, y - k, w * 2, k * 2, k * 0.8); g.fillStyle = "rgb(120 205 235 / .4)"; g.fill(); g.lineWidth = 0.05; g.strokeStyle = DARK; g.stroke(); g.lineWidth = 0.024; g.strokeStyle = "#2fbf62"; g.stroke(); shape(g, `M${-w * 0.7} ${y + k * 0.4}L${-w * 0.45} ${y - k * 0.6}`, null, 0.022, "rgb(255 255 255 / .8)"); },
    monocle(g, p, [x, y, r]) { oval(g, x, y, r * 1.4, r * 1.4, "rgb(230 240 250 / .25)", 0, 0.045); oval(g, x, y, r * 1.4, r * 1.4, null, 0, 0.022, GOLD); shape(g, `M${x + r} ${y + r}C${x + 0.2} ${y + 0.2} ${x + 0.02} ${y + 0.3} ${x + 0.12} ${y + 0.46}`, null, 0.016, "#b98f00"); },
    cucumber(g, p, [x, y, r]) { for (const s of [-1, 1]) { const k = r * 1.4, slip = s > 0 ? 0.05 + Math.sin(p.phase * 0.4) * 0.02 : 0, up = s > 0 ? r * 0.9 : 0; oval(g, s * x + slip, y + up, k, k * 0.96, "#cfe89b", 0, 0.02); oval(g, s * x + slip, y + up, k * 0.95, k * 0.9, null, 0, 0.022, "#2f7d32"); for (let i = 0; i < 6; i++) oval(g, s * x + slip + Math.cos(i * 1.05) * k * 0.45, y + up + Math.sin(i * 1.05) * k * 0.45, 0.014, 0.008, "#f7fbe4", i * 1.05, 0.006); } },
    shiner(g, p, [x, y, r]) { g.save(); g.globalCompositeOperation = "source-atop"; for (const [k, color] of [[2.1, "rgb(90 40 130 / .5)"], [1.6, "rgb(50 20 90 / .6)"]]) { g.beginPath(); g.ellipse(x, y, r * k, r * k, 0, 0, 7); g.ellipse(x, y, r * 1.05, r * 1.05, 0, 0, 7, true); g.fillStyle = color; g.fill("evenodd"); } g.restore(); at(g, -x, y - r * 2, -0.35, () => plaster(g)); },
    glamour(g, p, [x, y, r]) { both(g, () => { g.beginPath(); g.arc(x, y, r * 1.35, Math.PI, 0); g.arc(x, y, r * 0.98, 0, Math.PI, true); g.closePath(); g.fillStyle = "#35b6e8"; g.fill(); g.lineWidth = 0.012; g.strokeStyle = DARK; g.stroke(); for (let i = 0; i < 6; i++) { const a = -2.7 + i * 0.44; shape(g, `M${x + Math.cos(a) * r * 1.3} ${y + Math.sin(a) * r * 1.3}Q${x + Math.cos(a) * r * 1.8} ${y + Math.sin(a) * r * 1.7} ${x + Math.cos(a + 0.2) * r * 2.2} ${y + Math.sin(a + 0.2) * r * 2.2}`, null, 0.022); } }); },
  },
  // (0, 0) is the middle of the upper lip.
  lip: {
    walrus(g, p) { const lift = -p.open * 0.05; both(g, () => shape(g, `M0 ${-0.07 + lift}C.12 ${-0.12 + lift} .27 ${-0.03 + lift} .25 .15C.2 .1 .17 .14 .15 .1C.12 .14 .09 .09 .06 .11C.03 .08 .01 .08 0 .06Z`, "#6a4420")); shape(g, "M.05 -.05L.06 .06M.12 -.05L.15 .06M-.05 -.05L-.06 .06M-.12 -.05L-.15 .06", null, 0.01); },
    handlebar(g, p) { const w = Math.sin(p.phase * 0.7) * 0.02; both(g, () => shape(g, `M0 -.05C.1 -.1 .16 0 .25 -.01C.33 -.02 ${0.36 + w} -.12 .28 -.14C${0.42 + w} -.18 .43 .05 .27 .06C.14 .08 .06 .04 0 .01Z`, "#23202a")); },
    snot(g, p) { const k = 0.05 + (Math.sin(p.phase * 0.35) + 1) * 0.055; shape(g, "M-.06 -.1Q-.09 -.04 -.07 .02", null, 0.04, "#a4cf5f"); oval(g, -0.08 - k * 0.5, 0.03 + k * 0.4, k, k, "rgb(178 222 110 / .75)", 0, 0.013); oval(g, -0.08 - k * 0.8, 0.02 + k * 0.1, k * 0.25, k * 0.18, PAPER, -0.6, 0); },
    peg(g) { at(g, 0, -0.1, 0.1, () => { for (const s of [-1, 1]) shape(g, `M${s * 0.012} -.17L${s * 0.06} -.17L${s * 0.05} .1L${s * 0.02} .1Z`, "#e3b567", 0.014); shape(g, "M-.05 -.04H.05M-.05 -.015H.05", null, 0.018, "#707a84"); }); },
    clown(g) { oval(g, 0, -0.13, 0.115, 0.11, "#ee2233", 0, 0.02); oval(g, -0.04, -0.17, 0.03, 0.02, PAPER, -0.5, 0); },
    stubble(g) { for (let i = 0; i < 44; i++) { const a = i * 2.4, k = Math.sqrt(i / 44), x = Math.cos(a) * 0.29 * k, y = 0.1 + Math.sin(a) * 0.13 * k; shape(g, `M${x} ${y}l.006 .026`, null, 0.009); } at(g, 0.17, 0.08, 0.5, () => { g.fillStyle = PAPER; g.fillRect(-0.03, -0.03, 0.06, 0.06); oval(g, 0, 0, 0.014, 0.014, RED, 0, 0); }); },
  },
  // (0, 0) is under the chin. Size 1 is a neck 0.4 wide.
  neck: {
    sausages(g, p) { for (let i = 0; i < 7; i++) { const a = Math.PI * (0.02 + i * 0.16), x = Math.cos(a) * 0.27, y = Math.sin(a) * (0.3 + Math.sin(p.phase * 0.6) * 0.012); at(g, x, y, a + Math.PI / 2, () => { oval(g, 0, 0, 0.082, 0.04, MEAT, 0, 0.015); shape(g, "M-.045 -.014Q0 -.028 .04 -.014", null, 0.011, "#e8957d"); }); } },
    scarf(g, p) { shape(g, "M-.24 -.05Q0 .06 .24 -.05L.25 .06Q0 .18 -.25 .06Z", "#0b8f5a"); const w = Math.sin(p.phase * 0.7) * 0.03; shape(g, `M.05 .07L.18 .05L${0.22 + w} .4H${0.07 + w}Z`, "#0b8f5a"); shape(g, `M${0.075 + w * 0.4} .18H${0.195 + w * 0.4}M${0.08 + w * 0.7} .27H${0.205 + w * 0.7}M-.14 0L-.15 .11M-.04 .03V.14`, null, 0.032, GOLD); shape(g, `M${0.09 + w} .4V.45M${0.13 + w} .4V.45M${0.17 + w} .4V.45M${0.21 + w} .4V.45`, null, 0.012); },
    chain(g, p) { for (const [w, color] of [[0.056, DARK], [0.034, GOLD]]) shape(g, "M-.22 -.05Q0 .4 .22 -.05", null, w, color); at(g, 0, 0.24, Math.sin(p.phase * 0.6) * 0.15, () => { oval(g, 0, 0.03, 0.085, 0.085, GOLD, 0, 0.018); shape(g, "M.03 0C-.05 -.04 -.05 .03 0 .03C.05 .03 .04 .1 -.035 .065M0 -.03V.095", null, 0.016); }); },
    bell(g, p) { shape(g, "M-.24 -.05Q0 .08 .24 -.05L.24 .02Q0 .15 -.24 .02Z", "#7a3d1c"); at(g, 0, 0.09, Math.sin(p.phase * 1.4) * 0.25, () => { oval(g, 0, 0.215, 0.03, 0.03, DARK, 0, 0); shape(g, "M-.05 0H.05C.08 .06 .08 .12 .12 .2H-.12C-.08 .12 -.08 .06 -.05 0Z", "#e0a81c", 0.018); shape(g, "M-.045 .05L-.065 .15", null, 0.02, "#fbe79a"); }); },
    bow(g) { both(g, () => shape(g, "M.02 .03C.08 -.09 .2 -.1 .25 -.06C.27 .02 .27 .1 .24 .16C.18 .18 .08 .14 .02 .07Z", RED)); for (const [x, y] of [[-0.17, 0], [-0.12, 0.08], [-0.21, 0.1], [0.13, 0], [0.2, 0.05], [0.14, 0.1]]) oval(g, x, y, 0.018, 0.018, PAPER, 0, 0); oval(g, 0, 0.05, 0.045, 0.055, "#a3142c"); },
    medal(g, p) { shape(g, "M-.12 -.05L0 .2L.12 -.05L.06 -.05L0 .09L-.06 -.05Z", "#e63946"); at(g, 0, 0.26, Math.sin(p.phase * 0.6) * 0.1, () => { oval(g, 0, 0, 0.1, 0.1, "#c98b2b", 0, 0.018); g.fillStyle = DARK; g.font = "bold .13px sans-serif"; g.textAlign = "center"; g.fillText("3", 0, 0.047); }); },
  },
  // (0, 0) is the middle of the belly. r is its radius.
  belly: {
    briefs(g, p, r) { shape(g, `M${-r * 1.15} ${r * 0.35}Q0 ${r * 0.6} ${r * 1.15} ${r * 0.35}L${r * 0.95} ${r * 0.8}Q${r * 0.4} ${r * 0.85} ${r * 0.2} ${r * 1.4}H${-r * 0.2}Q${-r * 0.4} ${r * 0.85} ${-r * 0.95} ${r * 0.8}Z`, PAPER, 0.018); for (const [x, y] of [[-0.6, 0.66], [0, 0.8], [0.6, 0.66], [0, 1.15]]) heart(g, x * r, y * r, 0.035); },
    pouch(g, p, r) { shape(g, `M${-r * 1.1} ${r * 0.15}Q0 ${r * 0.5} ${r * 1.1} ${r * 0.15}`, null, 0.05); shape(g, `M-.14 ${r * 0.2}Q0 ${r * 0.12} .14 ${r * 0.2}L.12 ${r * 0.2 + 0.15}Q0 ${r * 0.2 + 0.2} -.12 ${r * 0.2 + 0.15}Z`, "#ff3fa4"); shape(g, `M-.1 ${r * 0.2 + 0.05}H.1`, null, 0.018, "#b7ff2a"); oval(g, 0.1, r * 0.2 + 0.06, 0.012, 0.02, GOLD, 0, 0.008); },
    ring(g, p, r) { for (const [w, color] of [[0.17, DARK], [0.135, "#ffd21f"]]) { g.lineWidth = w; g.strokeStyle = color; g.beginPath(); g.ellipse(0, r * 0.25, r * 1.12, r * 0.42, 0, -0.25, Math.PI + 0.25); g.stroke(); } at(g, r * 0.95, r * 0.2, 0, () => { shape(g, "M-.05 0C-.06 -.12 -.06 -.24 .03 -.25C.13 -.25 .13 -.13 .06 -.11C.06 -.05 .08 0 .06 .05Z", "#ffd21f"); shape(g, "M.1 -.2L.2 -.17L.1 -.14Z", "#ff7a1a", 0.012); oval(g, 0.05, -0.19, 0.016, 0.016, DARK, 0, 0); }); },
    tattoo(g, p, r) { heart(g, 0, -0.01, Math.min(0.13, r * 0.6), "#e2264d", 0.016); shape(g, "M-.16 -.035H.16L.13 .01L.16 .055H-.16L-.13 .01Z", "#f7efcf", 0.012); g.fillStyle = DARK; g.font = "bold .075px sans-serif"; g.textAlign = "center"; g.fillText("MAMA", 0, 0.037); },
    tutu(g, p, r) { for (const [k, color] of [[1.75, "#ff9ccb"], [1.5, "#ffc3e0"]]) { let d = `M${-r * 0.9} ${r * 0.2}`; for (let i = 0; i <= 8; i++) d += `Q${(-k + (i + 0.3) * k / 4.4) * r} ${r * (0.95 + (i % 2) * 0.15) + Math.sin(p.phase * 0.8 + i) * 0.012} ${(-k + (i + 0.7) * k / 4.4) * r} ${r * 0.72}`; shape(g, `${d}L${r * 0.9} ${r * 0.2}Z`, color, 0.014); } shape(g, `M${-r} ${r * 0.18}Q0 ${r * 0.42} ${r} ${r * 0.18}`, null, 0.045, "#d6317f"); },
    zip(g, p, r) { shape(g, `M0 ${-r * 0.6}V${r * 0.75}`, null, 0.022); for (let i = -3; i <= 4; i++) shape(g, `M-.05 ${i * r * 0.17}L.05 ${i * r * 0.17 + 0.012}`, null, 0.016); at(g, 0, r * 0.35, 0.8, () => plaster(g)); },
  },
  // Around the whole head.
  air: {
    flies(g, p) { for (let i = 0; i < 3; i++) { const a = p.phase * (0.7 + i * 0.13) + i * 2.1, x = Math.cos(a) * (0.5 + i * 0.05), y = -0.2 + Math.sin(a * 1.7) * 0.32; for (const s of [-1, 1]) oval(g, x + s * 0.02, y - 0.025, 0.026, 0.014, "rgb(210 230 240 / .85)", s * 0.6, 0.006); oval(g, x, y, 0.022, 0.017, DARK, 0, 0); shape(g, `M${x - Math.cos(a - 0.2) * 0.03} ${y + 0.03}q-.03 .05 .01 .08`, null, 0.006, "#8a8a92"); } },
    stink(g, p) { for (const [x, y] of [[-0.45, -0.05], [0.47, -0.1], [0.4, 0.25]]) { const w = Math.sin(p.phase * 0.5 + x * 9) * 0.03; shape(g, `M${x} ${y}q${0.06 + w} -.06 0 -.12t0 -.12t${w} -.1`, null, 0.032, "#86a83a"); } },
    cloud(g, p) { at(g, 0.4, -0.52, 0, () => { for (let i = 0; i < 3; i++) { const fall = (p.phase * 0.12 + i * 0.33) % 1; shape(g, `M${-0.09 + i * 0.09} ${0.1 + fall * 0.2}l-.012 .05`, null, 0.018, "#3f8fd0"); } for (const line of [0.034, 0]) for (const [x, y, k] of [[-0.1, 0.02, 0.07], [0, -0.03, 0.095], [0.11, 0.02, 0.07], [0, 0.04, 0.075]]) oval(g, x, y, k * 1.15, k, "#8d99a8", 0, line); }); },
    balloon(g, p) { const w = Math.sin(p.phase * 0.4) * 0.04; shape(g, `M.3 -.05Q.42 -.2 ${0.42 + w} -.38`, null, 0.011); oval(g, 0.42 + w, -0.52, 0.11, 0.14, "#e5283f", w); shape(g, `M${0.4 + w} -.36L${0.42 + w} -.385L${0.445 + w} -.36Z`, "#e5283f", 0.01); oval(g, 0.38 + w, -0.57, 0.022, 0.04, "#ffb3bd", 0.4, 0); },
  },
};
const heart = (g, x, y, k, fill = "#e2264d", line = 0.009) => shape(g, `M${x} ${y + k}C${x - k * 1.7} ${y - k * 0.2} ${x - k * 0.7} ${y - k * 1.3} ${x} ${y - k * 0.4}C${x + k * 0.7} ${y - k * 1.3} ${x + k * 1.7} ${y - k * 0.2} ${x} ${y + k}Z`, fill, line);
const plaster = (g) => { g.fillStyle = "#eab98d"; g.beginPath(); g.roundRect(-0.095, -0.034, 0.19, 0.068, 0.03); g.fill(); g.lineWidth = 0.011; g.strokeStyle = DARK; g.stroke(); g.fillStyle = "#f6dcc0"; g.fillRect(-0.03, -0.026, 0.06, 0.052); };

const NAMES = Object.keys(PLACES);
export const PROPS = Object.fromEntries(NAMES.map((place) => [place, Object.keys(PLACES[place])]));

/** Dresses an animal. Children keep the things that came with the syllables they inherit. */
export function dress(parts, luck) {
  const worn = {};
  const put = (first, which) => {
    for (let i = 0; i < NAMES.length; i++) { const place = NAMES[(first + i) % NAMES.length]; if (!worn[place]) { worn[place] = PROPS[place][Math.floor(which * PROPS[place].length)]; return; } }
  };
  for (const syllable of parts.slice(2, -1)) { const n = hash(syllable); put(n % NAMES.length, ((n >>> 8) % 997) / 997); }
  put(Math.floor(luck() * NAMES.length), luck());
  return worn;
}

export function wear(g, animal, place, p) {
  const name = animal.worn?.[place];
  if (!name) return;
  const [ex, ey, er, top, lip, chin] = SPOTS[animal.face.animal], [hx, hy, k] = animal.head, draw = PLACES[place][name];
  g.save(); g.lineCap = g.lineJoin = "round";
  if (place === "hat") { g.translate(0, top + 0.02); g.rotate(animal.tilt); draw(g, p); }
  if (place === "eyes") draw(g, p, [ex, ey, er]);
  if (place === "lip") { g.translate(0, lip); draw(g, p); }
  if (place === "air") draw(g, p);
  if (place === "neck") { g.translate(hx - (animal.stance === "quad" ? 0.06 : 0), hy + chin * k - 0.05); const wide = animal.stance === "longneck" ? 0.8 : 1; g.scale(wide, 1); draw(g, p); }
  if (place === "belly") { const [x, y, r] = animal.belly ?? [0, 0.4, 0.22]; g.translate(x, y); draw(g, p, r); }
  g.restore();
}

/** Small faults of nature, placed by SHA-256. */
export function blemishes(g, animal, p) {
  const { marks, brows } = animal, [ex, ey, er] = SPOTS[animal.face.animal];
  g.lineCap = "round";
  for (const [x, y, size, kind] of marks) {
    if (kind < 0.5) { oval(g, x, y, size, size * 0.85, "#8d5a4a", 0, 0.011); const w = Math.sin(p.phase * 0.5 + x * 20) * 0.012; shape(g, `M${x} ${y - size * 0.6}q.012 -.05 ${0.03 + w} -.075M${x + 0.006} ${y - size * 0.6}q-.012 -.04 ${-0.026 + w} -.055`, null, 0.008); }
    else if (kind < 0.8) { oval(g, x, y, size * 0.9, size * 0.9, "#ef5a5a", 0, 0.009); oval(g, x, y - size * 0.15, size * 0.38, size * 0.38, "#fdf3b8", 0, 0); }
    else for (let i = 0; i < 5; i++) oval(g, x + Math.cos(i * 2.4) * 0.05, y + Math.sin(i * 2.4) * 0.03, 0.009, 0.009, "#6b3a24", 0, 0);
  }
  const y = ey - er * 1.55 - p.open * 0.04, w = er * 1.1;
  if (brows === "mono") { shape(g, `M${-ex - w} ${y + 0.02}Q${-ex} ${y - 0.05} 0 ${y + 0.02}Q${ex} ${y - 0.05} ${ex + w} ${y + 0.02}`, null, 0.05); for (let i = -6; i <= 6; i++) shape(g, `M${i * (ex + w) / 6.5} ${y}l${i * 0.003} -.04`, null, 0.012); }
  if (brows === "angry") both(g, () => shape(g, `M${ex + w} ${y - 0.04}L${ex - w} ${y + 0.045}`, null, 0.042));
  if (brows === "worried") both(g, () => shape(g, `M${ex + w} ${y + 0.045}Q${ex} ${y} ${ex - w} ${y - 0.04}`, null, 0.032));
  if (brows === "sceptic") { shape(g, `M${-ex - w} ${y + 0.04}H${-ex + w}`, null, 0.04); shape(g, `M${ex - w} ${y - 0.02}Q${ex} ${y - 0.12} ${ex + w} ${y - 0.03}`, null, 0.04); }
}

export function sparkle(g, phase) {
  for (let i = 0; i < 7; i++) { const k = 0.03 + 0.05 * Math.max(0, Math.sin(phase * 0.6 + i * 1.7)), x = Math.cos(i * 2.4) * (0.35 + i * 0.08), y = -0.1 + Math.sin(i * 2.4) * (0.45 + i * 0.05); shape(g, `M${x} ${y - k * 1.6}Q${x} ${y} ${x + k} ${y}Q${x} ${y} ${x} ${y + k * 1.6}Q${x} ${y} ${x - k} ${y}Q${x} ${y} ${x} ${y - k * 1.6}Z`, "#fff7c2", 0.009, "#b98f00"); }
}
