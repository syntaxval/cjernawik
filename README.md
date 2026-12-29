# Ćjernawik

Nonsense Polish words that come alive. Each word is the genome of a creature: its syllables decide the body, and a SHA-256 hash of the word picks the details.

## How it plays

- Wild creatures run in, one at a time, and show their word. Catch the ones you like.
- Press "Gody" to open the jar and mate two of them. You vote on whether it is worth it. The second vote comes from a bot for now.
- Kinds evolve. Two of the same kind have a child one step up, from "normalne" to "odjechane" to "zwierzaki". In a mixed couple the child takes the more evolved kind.
- The calendar counts only while the game runs. A day takes 40 seconds. The era is named after the most evolved organisms born so far: pierwotniaki (Protozoa), bezkręgowce (Invertebrata), kręgowce (Vertebrata).
- "Na wieki!" hangs a word in the hall of fame, where everyone can vote on it.

Keys: space catches, `G` mates, `P` pauses, `F` hangs a word in the hall, `M` switches the noises, and the arrows wind the tape or vote.

## Run it

```bash
pnpm install
```

```bash
pnpm db:local
```

```bash
pnpm dev
```

Then open http://localhost:4020/.

The port is unusual on purpose. Browsers keep offline copies of web apps by address, so a port shared with another project can show that project instead.

## Put it online

The game lives at https://cjernawik.pages.dev. This publishes the current folder:

```bash
pnpm run deploy
```

If there are new files in `migrations/`, run `pnpm db:live` first.

## What is where

- `site/` is the game: plain JavaScript modules and Canvas, with no build step.
- `site/evolution.js` holds the rules for kinds, and `site/sky.js` the calendar.
- `site/v1/` to `site/v10/` are earlier versions, from when it was called Kleksy. They still run, at `/v1/` to `/v10/`.
- `functions/` connects `/api/*` on Cloudflare Pages to `worker/`, which is the hall of fame API. `migrations/` is its D1 database.
