# Ćjernawik

Nonsense Polish words that come alive. Each word is the genome of a creature: its syllables decide the body, and a SHA-256 hash of the word picks the details.

## How it plays

- The start page has two buttons. "Gra solo" plays in this browser. "Gra razem" opens a room with a link, and everyone who opens the link plays in the same world.
- Wild creatures run in, one at a time, and show their word. Catch the ones you like.
- Press "Gody" to open the jar and mate two of them. The two light up, and fishing hooks pull them out of the jar. You vote on whether it is worth it, and alone your vote decides.
- Each browser has a world of 30 creatures. It starts with the simplest kind, plus whoever is already in the jar. About 7 in 10 of the creatures that run across the page come from this world. The rest are strangers, and a stranger joins the world when you catch it.
- Only a woman and a man can mate. The word decides the sex together with the first name. A couple has a daughter and a son, who take their parents' places in the world. The parents leave the jar. The babies say their words and run off, and they can come by again later. A woman has her mother's last name under hers, as in "z domu Guto". A man has nothing there.
- The world also mates without you, but rarely: at least 20 creatures come by between two such nights, and usually about 30. A page announces the babies, shows the parents and the children in one row, and has the night porter's poem from "Brzechwa Cieciom". The game waits until you close the page.
- Two of the same kind have babies one step up, from pierwotniaki (Protozoa) to bezkręgowce (Invertebrata) to kręgowce (Vertebrata). In a mixed couple the babies take the more evolved kind.
- A new era begins when at least 16 of the 30 are of its kind or higher. The calendar counts them, such as "5 z 16 bezkręgowców". These are creatures, not days. Only births raise the number. A click on the calendar explains it. In the last era there is nothing left to count. A day takes 40 seconds and passes only while the game runs.
- At night the sky fills with stars, a full moon stands behind the stage, and every creature turns into its night form with burning eyes, fangs, a few wild hairs, sharp limbs and one mutation, a bit like in Knight Lore. The word picks the mutation. In the morning they turn back.
- Babies born at night are mutants ze Spychowa, and so is a baby that takes the place of a blown up creature at night. They have two mutations and keep them by day. The page says so under the name, in the poem and in the hall of fame.
- Click a creature that is not funny and a hairy hand throws something at it: dynamite, a grenade, a cannonball, an atom bomb, a pieróg or an old sock. Only the eyes, the mouth and a scrap are left. While the fuse burns, "Do słoja" still saves it. A baby of two of the funniest creatures takes its place, of the same kind. The page names it and both sides of its family under the joke.
- The game learns your taste. A blast counts against every syllable, letter pair and ending of the word. Catching counts for them, and "Na gablotę" counts double. Every new word is usually the best of six by that score, and one in five is a plain guess.
- "Na gablotę" gives the creature a red carpet, a crown and a march, and hangs its word in the hall of fame, where everyone can vote on it.
- A creature that hangs in the hall of fame has a link there, such as `/#parzyrnik/kregowiec`. It opens a page with only that creature. The word is the whole genome, so the link needs only the word and the kind, and nothing is stored.
- The pause freezes everything where it is: the canvas, the calendar, the letters and the sounds.
- "Nowy świat" in the margin forgets everything in this browser, after a question. The hall of fame stays.

## Playing together

- Everyone in a room sees the same creatures, jar, tape and calendar. Anyone can catch, throw, ask for a mating, pause, or close the poem.
- Everyone who has pressed "Wchodzę" has one vote, and may change it until the count. Until the count everyone sees only how many have voted, and then the buttons show the numbers. The count comes when everyone has voted, or 20 seconds after the first vote. The majority wins, and a draw is a coin toss. If nobody votes for 45 seconds, the couple goes back to the jar.
- The badge in the margin shows how many are in the room, or on the whole site when you play alone. In a room a click on it copies the link. "Wyjdź z pokoju" below it leads back to the start page.
- A room does not touch your solo world. Winding the tape and "Nowy świat" are off there, because the world belongs to everyone.
- One browser, the host, runs the world and tells the others what comes next. If the host leaves or hides the page, the next player takes over. A room holds 40 people, and the server forgets it after a month without visitors.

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

Then open http://localhost:4020/. This also starts the server for rooms, on port 4021.

The port is unusual on purpose. Browsers keep offline copies of web apps by address, so a port shared with another project can show that project instead.

## Put it online

The game lives at https://cjernawik.pages.dev. This publishes the current folder:

```bash
pnpm run deploy
```

It publishes the Worker `cjernawik-rooms` first and the site second, because the site connects to the rooms by that name.

If there are new files in `migrations/`, run `pnpm db:live` first.

## What is where

- `site/` is the game: plain JavaScript modules and Canvas, with no build step.
- `site/words.js` builds the words: a start, a vowel, a middle and a Polish ending, with at most one hard cluster and 4 to 8 letters. Bred words have at most 9. `site/taste.js` learns which ones you like.
- `site/poem.js` writes the poems. A name can end a line because `RHYMES` has a rhyme for most of the endings in `words.js`, so a new ending there needs one here too.
- `site/names.js` gives every word a first name from the Polish name-day calendar. The word picks it, so it is the same for everyone. Changing the lists renames everyone, also in the hall.
- `site/boom.js` draws the hand, the weapons and what is left. A new weapon needs an entry in `WEAPONS` and a drawing in `ART`. `site/parade.js` is the ceremony for the hall of fame.
- `site/net.js` is the connection to a room and to the count of everyone on the site. The rest of the shared game is in `site/game.js`, under "playing together". `rooms/` is the server for it: a Durable Object with WebSockets.
- `site/link.js` writes and reads the links. A new way of drawing needs its own number there, so that old links keep their creatures.
- `site/night.js` draws the night forms and the stars. A new mutation needs a name in `EXTRAS` and a drawing in `mutate`, and it changes which mutations the words get.
- `site/world.js` holds the 30 creatures and who mates with whom. `site/evolution.js` holds the rules for kinds, and `site/sky.js` the calendar.
- `site/v1/` to `site/v10/` are earlier versions, from when it was called Kleksy. They still run, at `/v1/` to `/v10/`.
- `functions/` connects `/api/*` on Cloudflare Pages to `worker/`, which is the hall of fame API. `migrations/` is its D1 database.
