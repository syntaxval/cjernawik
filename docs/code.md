# What is where in the code

This is for changing the game. It also says what breaks if you change it.

- `site/` is the game: plain JavaScript modules and Canvas, with no build step.
- `site/words.js` builds the words: a start, a vowel, a middle and a Polish ending, with at most one hard cluster and 4 to 8 letters. Bred words have at most 9. `site/taste.js` learns which ones you like.
- `site/poem.js` writes the poems. A name can end a line because `RHYMES` has a rhyme for most of the endings in `words.js`, so a new ending there needs one here too.
- `site/names.js` gives every word a first name from the Polish name-day calendar. The word picks it, so it is the same for everyone. Changing the lists renames everyone, also in the hall.
- `site/boom.js` draws the hand, the weapons and what is left. A new weapon needs an entry in `WEAPONS` and a drawing in `ART`. `site/parade.js` is the ceremony for the hall of fame.
- `site/net.js` is the connection to a room and to the count of everyone on the site. The rest of the shared game is in `site/game.js`, under "playing together". `rooms/` is the server for it: a Durable Object with WebSockets.
- `site/link.js` writes and reads the links. A new way of drawing needs its own number there, so that old links keep their creatures.
- `site/night.js` draws the night forms and the stars. A new mutation needs a name in `EXTRAS` and a drawing in `mutate`, and it changes which mutations the words get.
- `site/world.js` holds the 30 creatures and who mates with whom. `site/evolution.js` holds the rules for kinds, and `site/sky.js` the calendar.
- `site/bezsens.html` and `site/bezsens.js` are the page "Co to za bezsĘs?", which explains the game in Polish. [How it works](how-it-works.md) tells the same in English. If you change the numbers in `words.js`, `taste.js` or `world.js`, change them in both.
- `site/v1/` to `site/v10/` are earlier versions, from when it was called Kleksy. They still run, at `/v1/` to `/v10/`.
- `functions/` connects `/api/*` on Cloudflare Pages to `worker/`, which is the hall of fame API. `migrations/` is its D1 database.
