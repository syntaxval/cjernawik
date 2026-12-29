# Ćjernawik

Nonsense Polish words that come alive. Each word is the genome of a creature: its syllables decide the body, and a SHA-256 hash of the word picks the details.

## How it plays

- Wild creatures run in, one at a time, and show their word. Catch the ones you like.
- Press "Gody" to open the jar and mate two of them. You vote on whether it is worth it. The second vote comes from a bot for now.
- Each browser has a world of 30 creatures. It starts with the simplest kind, plus whoever is already in the jar. About 7 in 10 of the creatures that run across the page come from this world. The rest are strangers, and a stranger joins the world when you catch it.
- A couple has two babies, which take their parents' places in the world. The parents leave the jar. The babies say their words and run off, and they can come by again later.
- The world also mates without you, about one couple every second night. The night porter tells it as a poem from "Brzechwa cieciom", and the game waits until you close the page.
- Two of the same kind have babies one step up, from pierwotniaki (Protozoa) to bezkręgowce (Invertebrata) to kręgowce (Vertebrata). In a mixed couple the babies take the more evolved kind.
- A new era begins when at least 16 of the 30 are of its kind or higher. The calendar shows the count. A day takes 40 seconds and passes only while the game runs.
- Click a creature that is not funny and a hairy hand throws something at it: dynamite, a grenade, a cannonball, an atom bomb, a pieróg or an old sock. Only the eyes, the mouth and a scrap are left. While the fuse burns, "Do słoika" still saves it. A baby of two of the funniest creatures takes its place, of the same kind.
- The game learns your taste. A blast counts against every syllable, letter pair and ending of the word. Catching counts for them, and "Na wieki!" counts double. Every new word is usually the best of six by that score, and one in five is a plain guess.
- "Na wieki!" gives the creature a red carpet, a crown and a march, and hangs its word in the hall of fame, where everyone can vote on it.

Keys: space catches, `D` throws a weapon, `G` mates, `P` pauses, `F` hangs a word in the hall, `M` switches the noises, and the arrows wind the tape or vote.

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
- `site/words.js` builds the words: a start, a vowel, a middle and a Polish ending, with at most one hard cluster and 4 to 8 letters. Bred words have at most 9. `site/taste.js` learns which ones you like.
- `site/poem.js` writes the poems. A name can end a line because `RHYMES` has a rhyme for most of the endings in `words.js`, so a new ending there needs one here too.
- `site/boom.js` draws the hand, the weapons and what is left. A new weapon needs an entry in `WEAPONS` and a drawing in `ART`. `site/parade.js` is the ceremony for the hall of fame.
- `site/world.js` holds the 30 creatures and who mates with whom. `site/evolution.js` holds the rules for kinds, and `site/sky.js` the calendar.
- `site/v1/` to `site/v10/` are earlier versions, from when it was called Kleksy. They still run, at `/v1/` to `/v10/`.
- `functions/` connects `/api/*` on Cloudflare Pages to `worker/`, which is the hall of fame API. `migrations/` is its D1 database.
