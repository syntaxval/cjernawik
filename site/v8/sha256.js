// SHA-256, written out because the browser's own version is asynchronous and only works on secure pages.
const K = [], START = [];
for (let n = 2; K.length < 64; n++) {
  let isPrime = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) { isPrime = false; break; }
  if (!isPrime) continue;
  const bits = (x) => ((x - Math.floor(x)) * 4294967296) | 0;
  if (START.length < 8) START.push(bits(Math.sqrt(n)));
  K.push(bits(Math.cbrt(n)));
}
const turn = (x, n) => (x >>> n) | (x << (32 - n));

/** The 32 bytes of SHA-256 of a text. */
export function sha256(text) {
  const bytes = new TextEncoder().encode(text), size = ((bytes.length + 8) >> 6 << 6) + 64, block = new Uint8Array(size), view = new DataView(block.buffer);
  block.set(bytes); block[bytes.length] = 0x80; view.setUint32(size - 4, bytes.length * 8);
  const state = [...START], w = new Int32Array(64);
  for (let from = 0; from < size; from += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getInt32(from + i * 4);
    for (let i = 16; i < 64; i++) { const x = w[i - 15], y = w[i - 2]; w[i] = w[i - 16] + (turn(x, 7) ^ turn(x, 18) ^ (x >>> 3)) + w[i - 7] + (turn(y, 17) ^ turn(y, 19) ^ (y >>> 10)); }
    let [a, b, c, d, e, f, g, h] = state;
    for (let i = 0; i < 64; i++) {
      const one = (h + (turn(e, 6) ^ turn(e, 11) ^ turn(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0, two = ((turn(a, 2) ^ turn(a, 13) ^ turn(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g; g = f; f = e; e = (d + one) | 0; d = c; c = b; b = a; a = (one + two) | 0;
    }
    [a, b, c, d, e, f, g, h].forEach((v, i) => { state[i] = (state[i] + v) | 0; });
  }
  const out = new Uint8Array(32), end = new DataView(out.buffer); state.forEach((v, i) => end.setInt32(i * 4, v));
  return out;
}

/** Numbers from 0 to 1, read from SHA-256 of the word, 4 bytes at a time. When they run out it hashes "word:1", "word:2" and so on. */
export function fate(word) {
  let bytes = new DataView(sha256(word).buffer), at = 0, page = 0;
  return () => {
    if (at === 32) { bytes = new DataView(sha256(`${word}:${++page}`).buffer); at = 0; }
    at += 4; return bytes.getUint32(at - 4) / 4294967296;
  };
}
