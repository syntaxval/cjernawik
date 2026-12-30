// The hall of fame: GET /api/hall, POST /api/hall, PUT /api/hall/:id/vote. Everything else is a static file.
const WORD = /^[a-ząćęłńóśźż]{2,24}$/;
const LOOKS = ["normal", "crazy", "animal"];
const DRAWING = 2; // the same as in creature.js
const MOST_SHOWN = 300;
const YEAR = 31_536_000;
const WRITES_PER_MINUTE = 40;

const json = (body, status = 200, headers = {}) => Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

/** Voters are only a random number in a cookie. There are no accounts. */
function whoIs(request) {
  const id = request.headers.get("Cookie")?.match(/(?:^|; )voter=([0-9a-f-]{36})(?:;|$)/)?.[1];
  if (id) return { id, headers: {} };
  const fresh = crypto.randomUUID();
  return { id: fresh, headers: { "Set-Cookie": `voter=${fresh}; Path=/; Max-Age=${YEAR}; HttpOnly; Secure; SameSite=Lax` } };
}

const SELECT = `
  SELECT l.id, l.word, l.look, l.drawing, l.mutant, l.mother, l.father, l.found_at AS foundAt, l.finder = ?1 AS isMine,
    COALESCE(SUM(v.value = 1), 0) AS up, COALESCE(SUM(v.value = -1), 0) AS down,
    COALESCE(MAX(CASE WHEN v.voter = ?1 THEN v.value END), 0) AS myVote
  FROM legends l LEFT JOIN votes v ON v.legend = l.id`;

async function readBody(request) {
  if (Number(request.headers.get("Content-Length") ?? 0) > 1000) return null;
  try { const body = await request.json(); return body && typeof body === "object" ? body : null; } catch { return null; }
}

async function isTooFast(DB, address) {
  const minute = Math.floor(Date.now() / 60_000), bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${address} ${minute}`));
  const who = Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
  const [, { results }] = await DB.batch([
    DB.prepare("DELETE FROM writes WHERE minute < ?").bind(minute),
    DB.prepare("INSERT INTO writes (who, minute, count) VALUES (?, ?, 1) ON CONFLICT DO UPDATE SET count = count + 1 RETURNING count").bind(who, minute),
  ]);
  return results[0].count > WRITES_PER_MINUTE;
}

export default {
  async fetch(request, { DB }) {
    const url = new URL(request.url), { id: voter, headers } = whoIs(request);
    const vote = url.pathname.match(/^\/api\/hall\/(\d{1,12})\/vote$/);
    const route = `${request.method} ${vote ? "vote" : url.pathname}`;

    if (route === "GET /api/hall") {
      const one = url.searchParams.get("word");
      const { results } = one
        ? await DB.prepare(`${SELECT} WHERE l.word = ?2 GROUP BY l.id`).bind(voter, one).all()
        : await DB.prepare(`${SELECT} GROUP BY l.id ORDER BY up - down DESC, l.id LIMIT ${MOST_SHOWN}`).bind(voter).all();
      return json({ legends: results }, 200, headers);
    }

    if (route !== "POST /api/hall" && route !== "PUT vote") return json({ error: "Nie ma takiej strony." }, 404);
    // Other websites must not be able to vote with someone's cookie.
    if (!["same-origin", null].includes(request.headers.get("Sec-Fetch-Site"))) return json({ error: "Stąd nie można." }, 403);
    if (await isTooFast(DB, request.headers.get("CF-Connecting-IP") ?? "local")) return json({ error: "Za szybko. Odetchnij minutę." }, 429);
    const body = await readBody(request);
    if (!body) return json({ error: "Niezrozumiałe." }, 400);

    if (vote) {
      const legend = Number(vote[1]), { value } = body;
      if (![-1, 0, 1].includes(value)) return json({ error: "Taki głos nie istnieje." }, 400);
      if (!(await DB.prepare("SELECT 1 FROM legends WHERE id = ?").bind(legend).first())) return json({ error: "Nie ma takiego kleksa." }, 404);
      await (value
        ? DB.prepare("INSERT INTO votes (legend, voter, value) VALUES (?1, ?2, ?3) ON CONFLICT DO UPDATE SET value = ?3").bind(legend, voter, value)
        : DB.prepare("DELETE FROM votes WHERE legend = ?1 AND voter = ?2").bind(legend, voter)).run();
      return json({ legend: await DB.prepare(`${SELECT} WHERE l.id = ?2 GROUP BY l.id`).bind(voter, legend).first() }, 200, headers);
    }

    const { word, look, mother = null, father = null, mutant = false } = body;
    const isWord = (w) => typeof w === "string" && WORD.test(w);
    if (!isWord(word) || !LOOKS.includes(look) || ![mother, father].every((w) => w === null || isWord(w))) return json({ error: "To nie jest słowo kleksa." }, 400);
    // Whoever finds a word first keeps it. The finder's own vote comes with it.
    const [{ meta }] = await DB.batch([
      DB.prepare("INSERT INTO legends (word, look, drawing, mutant, mother, father, finder, found_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (word) DO NOTHING").bind(word, look, DRAWING, mutant === true ? 1 : 0, mother, father, voter, Date.now()),
      DB.prepare("INSERT INTO votes (legend, voter, value) SELECT id, ?1, 1 FROM legends WHERE word = ?2 AND finder = ?1 ON CONFLICT DO NOTHING").bind(voter, word),
    ]);
    const legend = await DB.prepare(`${SELECT} WHERE l.word = ?2 GROUP BY l.id`).bind(voter, word).first();
    return json({ legend, isNew: meta.changes > 0 }, meta.changes > 0 ? 201 : 200, headers);
  },
};
