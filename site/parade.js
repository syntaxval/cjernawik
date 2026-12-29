// The ceremony for a word that goes to the hall of fame: a red carpet, a crown, confetti and a brass band.
const DARK = "#14141c", GOLD = "#ffc62e";
const between = (a, b) => a + Math.random() * (b - a);

/** The carpet unrolls from the left. `open` goes from 0 to 1. */
export function drawCarpet(g, { left, width, y, open }) {
  if (open <= 0) return;
  const w = width * open, h = 30, roll = 17 * (1 - open) + 4;
  g.save(); g.strokeStyle = DARK; g.lineWidth = 2.6; g.lineJoin = "round";
  g.beginPath(); g.moveTo(left + 12, y - h / 2); g.lineTo(left + w, y - h / 2); g.lineTo(left + w, y + h / 2); g.lineTo(left, y + h / 2); g.closePath(); g.fillStyle = "#c8203f"; g.fill(); g.stroke();
  g.strokeStyle = GOLD; g.lineWidth = 2.4; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(left + 10, y + s * 9); g.lineTo(left + w - 3, y + s * 9); g.stroke(); }
  g.strokeStyle = DARK; g.lineWidth = 2.6; g.beginPath(); g.ellipse(left + w, y - roll / 2, roll, h / 2 + roll / 2, 0, 0, 7); g.fillStyle = "#a5152f"; g.fill(); g.stroke();
  g.restore();
}

/** A crown that is a bit too big. It stands on (0, 0). */
export function drawCrown(g, w) {
  const h = w * 0.62;
  g.lineJoin = "round"; g.lineWidth = 2.6; g.strokeStyle = DARK; g.fillStyle = GOLD;
  g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(-w * 0.58, -h * 0.85); g.lineTo(-w * 0.26, -h * 0.42); g.lineTo(0, -h); g.lineTo(w * 0.26, -h * 0.42); g.lineTo(w * 0.58, -h * 0.85); g.lineTo(w / 2, 0); g.quadraticCurveTo(0, w * 0.1, -w / 2, 0); g.fill(); g.stroke();
  for (const [x, y, fill] of [[-w * 0.58, -h * 0.9, "#d3203f"], [0, -h * 1.05, "#1d9a78"], [w * 0.58, -h * 0.9, "#1d31a8"], [0, -h * 0.2, "#d3203f"]]) { g.beginPath(); g.arc(x, y, w * 0.065, 0, 7); g.fillStyle = fill; g.fill(); g.lineWidth = 1.8; g.stroke(); }
}

let confetti = [];
export function throwConfetti(W, count = 70) {
  const colors = ["#1d31a8", "#b81c3a", "#1d9a78", "#ffc62e", "#c81e78", "#622692"];
  for (let i = 0; i < count; i++) confetti.push({ x: between(0, W), y: between(-260, -10), vy: between(150, 290), sway: between(0, 7), w: between(5, 11), h: between(4, 8), color: colors[i % colors.length], age: 0 });
}
export function drawConfetti(g, dt, H) {
  confetti = confetti.filter((p) => p.y < H + 20);
  for (const p of confetti) { p.age += dt; p.y += p.vy * dt; p.x += Math.sin(p.age * 5 + p.sway) * 60 * dt; g.save(); g.translate(p.x, p.y); g.rotate(p.age * 4 + p.sway); g.scale(1, Math.cos(p.age * 8 + p.sway)); g.fillStyle = p.color; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore(); }
}

/** Where a crown fits: the top of the ink around the head. `at` is the head's x, and both are parts of the canvas from its middle. */
export function topOf(canvas, at = 0) {
  const n = 60, small = document.createElement("canvas"), s = small.getContext("2d", { willReadFrequently: true });
  small.width = small.height = n; s.drawImage(canvas, 0, 0, n, n);
  const { data } = s.getImageData(0, 0, n, n), middle = Math.round((at + 0.5) * n);
  for (let y = 0; y < n; y++) { let ink = 0; for (let x = middle - 4; x <= middle + 4; x++) ink += data[(y * n + x) * 4 + 3] > 120; if (ink > 3) return y / n - 0.5; }
  return -0.3;
}

// --- the band ---
const TUNE = [392, 523, 523, 659, 523, 659, 784, 1047];
/** One step of the march: a drum, and a tuba that is not quite in tune. */
export function beat(audio, i) {
  if (!audio) return;
  const t = audio.currentTime, play = (type, from, to, volume, seconds) => {
    const o = audio.createOscillator(), v = audio.createGain(), f = audio.createBiquadFilter();
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + seconds); f.type = "lowpass"; f.frequency.value = 1500;
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(volume, t + 0.02); v.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    o.connect(f).connect(v).connect(audio.destination); o.start(t); o.stop(t + seconds + 0.02);
  };
  play("sine", 120, 45, 0.4, 0.16);
  play("sawtooth", i % 2 ? 98 : 131, i % 2 ? 97 : 129, 0.12, 0.22);
  const note = TUNE[i % TUNE.length] * between(0.985, 1.015); play("sawtooth", note, note, 0.09, 0.24);
}
export function boing(audio, high = 1) {
  if (!audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), v = audio.createGain();
  o.type = "triangle"; o.frequency.setValueAtTime(170 * high, t); o.frequency.exponentialRampToValueAtTime(520 * high, t + 0.18);
  v.gain.setValueAtTime(0.16, t); v.gain.exponentialRampToValueAtTime(0.001, t + 0.24); o.connect(v).connect(audio.destination); o.start(t); o.stop(t + 0.25);
}
