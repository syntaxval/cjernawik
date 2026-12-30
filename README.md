<p align="center">
  <a href="https://cjernawik.pages.dev"><img src="docs/images/banner.webp" alt="Ćjernawik. Nonsense Polish words come alive, mate and evolve. Next to it are a moose with a red nose, a goat with a moustache, a three-eyed pig under the moon and a cow with a balloon." width="100%"></a>
</p>

<h1 align="center">Ćjernawik</h1>

<p align="center">
  Nonsense Polish words run across the page as creatures.<br>
  You catch them, mate them, or blow them up with an old sock.
</p>

<p align="center">
  <a href="https://cjernawik.pages.dev"><b>Play it</b></a> ·
  <a href="#what-is-this-game"><b>What is this game?</b></a> ·
  <a href="docs/how-it-works.md"><b>How it works inside</b></a> ·
  <a href="docs/rules.md"><b>The rules</b></a> ·
  <a href="docs/code.md"><b>The code</b></a>
</p>

<p align="center">
  <a href="https://github.com/syntaxval/cjernawik/actions/workflows/ci.yml"><img src="https://github.com/syntaxval/cjernawik/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache_2.0-0b6b55" alt="License: Apache 2.0"></a>
  <a href="https://cjernawik.pages.dev"><img src="https://img.shields.io/badge/live-cjernawik.pages.dev-1d31a8" alt="Live at cjernawik.pages.dev"></a>
  <img src="https://img.shields.io/badge/language-Polish_nonsense-b81c3a" alt="Language: Polish nonsense">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/JavaScript-no_framework-8f5a00?logo=javascript&logoColor=white" alt="JavaScript without a framework">
  <img src="https://img.shields.io/badge/Canvas-2D-1d31a8?logo=html5&logoColor=white" alt="Canvas 2D">
  <img src="https://img.shields.io/badge/build_step-none-14141c" alt="No build step">
  <img src="https://img.shields.io/badge/Cloudflare-b5803c?logo=cloudflare&logoColor=white" alt="Cloudflare">
</p>

<p align="center">
  <img src="docs/images/play.webp" alt="A goat called Urszula Mamka runs in with her name on a board. A hairy hand throws dynamite at her. Only two eyes, a moustache and a scrap of her coat are left, and then the next creature runs in." width="100%">
</p>

## What is this game?

It is a game about words that sound Polish and mean nothing. Each one comes alive, runs onto a page from a maths notebook, makes a noise and holds up a board with its name.

If it makes you laugh, put it in the jar. If it doesn't, a hairy hand throws something at it. Mate two of the ones in the jar and their children get a piece of each parent's word, head and legs. There is no goal and no score. The words only get sillier, because the game learns what you laugh at.

The site has its own page about this in Polish, [Co to za bezsĘs?](https://cjernawik.pages.dev/bezsens), which means "What is this nonsense?". You can make words, grow a creature from your own name and try a mating there.

## What it does

- **Every word is a creature.** The game makes up words that sound Polish and mean nothing. The word decides the body, the first name, the sex and the noise it makes. The same word gives the same creature on every computer.
- **The funny ones have children.** Catch a woman and a man in the jar, press "Gody" and vote on whether it is worth it. The babies get a piece of each parent's word.
- **The others get a sock.** Click a creature that isn't funny and a hairy hand throws something at it. There are six weapons, and one of them is a pieróg.
- **The game learns your taste.** Each blast counts against the syllables of that word, and each catch counts for them.
- **At night they change.** They grow fangs and burning eyes, and babies born at night stay mutants for life.
- **The best ones hang in a gallery.** It is shared by everyone who plays, and everyone can vote.
- **You can play with friends.** Send a link. Everyone in the room sees the same creatures and has one vote.

The game itself is in Polish. You don't need Polish to throw a sock.

## One word, one creature

<p align="center">
  <img src="docs/images/kinds.webp" alt="The words mrażul, szkicha and gogwęga, each drawn as a protozoan, an invertebrate, a vertebrate and a mutant." width="100%">
</p>

The word works like a genome. In an animal the first syllable is the head, the second one the body and the last one the legs and the tail. A SHA-256 hash of the whole word picks the details, such as the hat, the glasses and the shopping bag. A link to a creature needs only its word and its kind.

Babies are spelled from their parents, so a child can have its mother's face on its father's chicken legs. Kruzek and Brzuno had these two:

- **Kru**zek and **Brzuno** made Krubrzuno.
- **Brzu**no and Kru**zek** made Brzuzek.

[How it works inside](docs/how-it-works.md) explains how the words are made and how the genetic algorithm learns your taste.

Two parents of the same kind have babies one step up, from Protozoa to Invertebrata to Vertebrata. When more than half of your 30 creatures have moved up, a new era begins.

<p align="center">
  <img src="docs/images/vote.webp" alt="Roman Siucha, a hen with an udder and a traffic cone, meets Urszula Mamka, a goat with a moustache. Two buttons ask if it is worth it." width="100%">
  <br><sub>"They ran into each other. Worth it?" The buttons say "Worth it!" and "Waste of time".</sub>
</p>

## Day and night

A day takes 40 seconds. In the second half the moon comes up.

<p align="center">
  <img src="docs/images/day.webp" alt="Salomea Kraka by day, a blue pig in a yellow coat." width="49%">
  <img src="docs/images/night.webp" alt="Salomea Kraka at night, with three red eyes and fangs in front of a full moon." width="49%">
</p>

Once in a while two creatures find each other at night without your help. Then the night porter writes a poem about it. It is a new one each time, and it rhymes with their names.

<p align="center">
  <img src="docs/images/story.webp" alt="A page that announces two newborn mutants, shows the parents and the babies, and has a poem in three verses." width="85%">
</p>

## The gallery and the rooms

<p align="center">
  <img src="docs/images/hall.webp" alt="The hall of fame on a green board, with portraits in gold frames, names and votes." width="100%">
  <br><sub>Galeria sław, the hall of fame, filled with example creatures.</sub>
</p>

<p align="center">
  <img src="docs/images/room.webp" alt="Two phones in the same room show the same couple. One player has voted and the other one hasn't yet." width="75%">
  <br><sub>One room on two phones. Until the count you see how many have voted, but not what they chose.</sub>
</p>

## How it works

```mermaid
flowchart LR
    A[Browser<br>words, creatures, noises, poems] -->|hang a creature, vote| B[Pages Function]
    B --> C[(D1<br>hall of fame)]
    A <-->|WebSocket| D[Durable Object<br>one for each room]
    D <--> E[The other players]
```

Your browser does nearly all of it. It draws every creature on a canvas and makes every noise with Web Audio, so the repo has no picture or sound files for them. Your own world stays in your browser.

In a room one browser is the host. It decides who comes next and tells the others. If the host leaves, the next player takes over.

There are no accounts. It all fits in Cloudflare's free plan.

## Run it

You need Node 24 and pnpm.

```bash
pnpm install
pnpm db:local
pnpm dev
```

Open http://localhost:4020. `pnpm test` runs the tests.

To put your own copy online, make a Pages project and a D1 database at Cloudflare and write their names and the database's id into [`wrangler.jsonc`](wrangler.jsonc). Then run `pnpm db:live` and `pnpm run deploy`.

## What is in here

| Folder                       |                                                                                                      |
| :--------------------------- | :--------------------------------------------------------------------------------------------------- |
| [`site`](site)               | The game. Plain JavaScript modules                                                                   |
| [`worker`](worker)           | The hall of fame. [`functions`](functions) connects it to the site                                   |
| [`rooms`](rooms)             | The rooms and the count of who is online. A Worker with a Durable Object                             |
| [`migrations`](migrations)   | The database                                                                                         |
| [`site/v1`](site/v1) to `v10` | Earlier versions, from when the game was called Kleksy. They still run, for example at [`/v1/`](https://cjernawik.pages.dev/v1/) |

[The code](docs/code.md) says which file does what, and [the rules](docs/rules.md) explain every detail of the game.

## License

[Apache 2.0](LICENSE). The letters in the title come from the font [Playwrite PL](https://fonts.google.com/specimen/Playwrite+PL), which has the SIL Open Font License.

Made by [syntaxval](https://github.com/syntaxval).
