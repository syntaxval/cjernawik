// The calendar: a small window in which the sun and the moon take turns.
export const DAY = 40; // seconds
const MOON = 8; // days from one new moon to the next. That is also one eon.
const WEEK = ["poniedziorek", "wtośroda", "śrowartek", "czwapiątek", "piąbota", "soniela", "niedziałek"];
const BLUE = "#1d31a8";

/** Reads the calendar. A day starts at sunrise, and its second half is the night. */
export function date(age) {
  const day = Math.floor(age / DAY), part = (age / DAY) % 1;
  return { day: day + 1, weekday: WEEK[day % 7], eon: Math.floor(day / MOON) + 1, part, isNight: part >= 0.5, moon: ((day + 2) % MOON) / MOON };
}
/** From 0 at day to 1 at night, with a soft dusk and dawn. */
export function darkness(age) {
  const { part } = date(age), soft = (t) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
  return part < 0.7 ? soft((part - 0.44) / 0.1) : 1 - soft((part - 0.9) / 0.1);
}

export function drawSky(canvas, age) {
  const w = 76, h = 44, dpr = Math.min(2, devicePixelRatio || 1), g = canvas.getContext("2d"), { part, isNight, moon } = date(age), dark = darkness(age);
  if (canvas.width !== w * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; }
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  g.lineCap = g.lineJoin = "round"; g.strokeStyle = BLUE; g.lineWidth = 1.8;
  const dome = () => { g.beginPath(); g.moveTo(3, h - 5); g.bezierCurveTo(4, -7, w - 5, -9, w - 3, h - 5); g.closePath(); };
  dome(); g.fillStyle = `rgb(${205 - 165 * dark} ${226 - 176 * dark} ${240 - 120 * dark})`; g.fill();
  g.save(); g.clip();
  g.fillStyle = `rgb(255 243 196 / ${dark})`;
  for (const [x, y, r] of [[18, 24, 1.1], [30, 11, 1.4], [47, 17, 1], [58, 27, 1.4], [38, 28, 0.9]]) { g.beginPath(); g.arc(x, y, r * (0.8 + 0.3 * Math.sin(age * 3 + x)), 0, 7); g.fill(); }
  const t = (part % 0.5) * 2, x = 8 + (w - 16) * t, y = h + 1 - Math.sin(t * Math.PI) * 29;
  g.translate(x, y); g.strokeStyle = "#14141c"; g.lineWidth = 1.4;
  if (isNight) {
    // The lit part of the moon: half a circle, closed by an ellipse that shrinks and grows.
    const light = Math.cos(moon * Math.PI * 2);
    g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fillStyle = "#59639c"; g.fill();
    if (moon) { g.save(); if (moon > 0.5) g.scale(-1, 1); g.beginPath(); g.arc(0, 0, 8, -Math.PI / 2, Math.PI / 2); g.ellipse(0, 0, 8 * Math.abs(light), 8, 0, Math.PI / 2, -Math.PI / 2, light > 0); g.fillStyle = "#fff3c4"; g.fill(); g.restore(); }
    g.beginPath(); g.arc(0, 0, 8, 0, 7); g.stroke();
  } else {
    g.rotate(age * 0.5); g.strokeStyle = "#b06f00"; g.beginPath();
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, far = i % 2 ? 12 : 13.5; g.moveTo(Math.cos(a) * 9.6, Math.sin(a) * 9.6); g.lineTo(Math.cos(a) * far, Math.sin(a) * far); }
    g.stroke(); g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fillStyle = "#ffcf4a"; g.fill(); g.strokeStyle = "#14141c"; g.stroke();
  }
  g.restore();
  g.strokeStyle = BLUE; g.lineWidth = 1.8; dome(); g.stroke();
}
