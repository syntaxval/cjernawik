# How it works inside

Ćjernawik has three parts: a word generator with a small grammar, hash functions that turn a word into a body, and a small genetic algorithm. Your sense of humour decides who survives.

The same story in Polish, with examples you can play with, is on [the site](https://cjernawik.pages.dev/bezsens#zaawansowane).

## 1. Where the words come from

There is no dictionary and no AI. Every word is made of four random pieces: a start, a vowel, a middle and an ending. The endings are real Polish ones, such as `-ajło`, `-uś` and `-isko`. They make the nonsense sound as if it meant something.

| Start        | How often | Examples            | What follows                                                      |
| :----------- | :-------- | :------------------ | :---------------------------------------------------------------- |
| hard cluster | 40%       | szcz, chrz, bzd, gż | always an easy middle, because two clusters are hard to say       |
| soft         | 15%       | ci, dzi, pi, fi     | any vowel but "i" and "y"                                         |
| plain        | 45%       | b, p, k, g, ch      | a single consonant repeats 12% of the time, so "bu" becomes "bubu" |

The draw isn't even. `b`, `p`, `k` and `g` come up more often, because hard stops sound the funniest. For the same reason "u" is on the list of vowels four times, and "e" and "i" only once.

**Spelling.** Seven rules put the spelling right. Polish has no "ky", so it becomes "ki". In the same way "szi" becomes "szy" and "ke" becomes "kie".

**The gate.** A word passes if it has 4 to 8 letters, no five consonants in a row, no two vowels next to each other, and none of the rude words that the pieces could spell by accident. Only 40% of the words with eight letters pass. A word that fails is thrown away and drawn again, which is called rejection sampling.

Counting every combination of the pieces gives **254,519 different words**. The code is in [`site/words.js`](../site/words.js).

## 2. The word is the genome

The game cuts a word into pieces that are close to syllables. Each piece is a gene:

```text
parzyrnik  ->  pa + rzy + rnik
```

In the simplest kind, the protozoa, a gene is one segment of the body. Its letters say what grows there:

| Letters in the gene | What grows                                                      |
| :------------------ | :-------------------------------------------------------------- |
| sz, ch, cz, rz      | fringes                                                         |
| b, p, d, t, g, k    | legs                                                            |
| l, ł, r             | curled tentacles                                                |
| m, n, ń             | fins                                                            |
| s, z, ż, ź, ć, ś    | claws                                                           |
| w, f, j, h          | knobs on sticks                                                 |
| the vowel           | the girth: "o" makes the thickest segment and "i" the thinnest  |

A segment has at most two of these. In a vertebrate the first gene is the head, the second one the torso, and the last one the legs and the tail. If there are only two genes, the second one does both.

**What runs in the family.** An FNV-1a hash of the gene seeds a random number generator, mulberry32. Lengths, angles and inks come from there. The same gene always gives the same numbers, so "kru" gives the same head to a mother and her son, on every computer.

**What is only yours.** With genes alone, families would look too much alike. So a SHA-256 hash of the whole word picks the hat, the eyebrows, the teeth and the tint. Two more SHA-256 hashes pick the first name with the sex, and the mutation at night. One vertebrate in 256 is made of gold.

**The body.** It is drawn with metaballs. Every segment and limb is a row of circles that add their strength to one shared field. Where the sum plus some noise passes a threshold, there is ink. That gives the blotted edges. The heads, boots and hats of the vertebrates are ordinary curves on top.

The code is in [`site/creature.js`](../site/creature.js) and [`site/animals.js`](../site/animals.js).

## 3. Crossover

A child gets the front of one parent and the back of the other. This is crossover with a random cut in each parent:

```text
kru|zek  x  brzu|no   ->   kru + brzuno  =  krubrzuno
                           brzu + zek    =  brzuzek
```

- The front has one gene (60%) or two (40%). So does the back.
- In a quarter of the tries the back comes from nobody. The child gets the front of one parent and a new ending from the list.
- The same spelling rules and the same gate follow, but bred words may have 9 letters.

Mutation is only a safety net for parents who have run out of ideas. After 31 tries the game starts to change one thing in each child: the ending (40%), the start (30%) or a vowel (30%).

## 4. Selection by your taste

A genetic algorithm needs a fitness function. Nobody can write a formula for funny, so a person does the judging. This is called an interactive genetic algorithm.

The game splits every word you judge into features: its genes, its pairs of neighbouring letters and its last three letters. A catch adds one like to each of them, a blast adds one dislike, and hanging a word in the gallery adds two likes. The score of a new word is the average over its features:

```text
feature = (likes - dislikes) / (likes + dislikes + 2)
```

The 2 is there for smoothing, so that one blast doesn't condemn a syllable forever. An unknown feature counts as 0. The game remembers 800 features and forgets the ones it hasn't seen for the longest time.

Six new words compete for every free place, and the highest score wins. This is tournament selection. In one tournament out of five the winner is random, which is known as epsilon-greedy exploration. Without it the game would show the same things over and over.

A test with a pretend player, who hates "sz" and loves the endings "uś" and "uch":

| Words shown | New words with "sz" | New words in "uś" or "uch" |
| ----------: | ------------------: | -------------------------: |
|           0 |                 11% |                        14% |
|          20 |                  4% |                        32% |
|          60 |                  4% |                        42% |

The code is in [`site/taste.js`](../site/taste.js).

## 5. A world with 30 places

The population always has 30 creatures, half of them women. There are no generations in which everyone is replaced at once. After each mating the daughter takes her mother's place and the son takes his father's. This is a steady-state genetic algorithm.

- **A blast** frees a place. A child of two well-scored creatures gets it. The parents are drawn from the best four women and the best four men.
- **A stranger** is fresh blood. When you catch one, it moves in and someone makes room.
- **The dead don't come back.** The game remembers the last 120 dead and the last 120 blown up, and doesn't use those words again.
- **Like seeks like.** When creatures pair up without you, 75% of the time they look for someone of their own kind.

Kinds go up a ladder. Two of the same kind have children one step up, and in a mixed couple the higher kind wins. A new era begins when more than half of the world has reached the next step. In 1000 simulated worlds with random couples, invertebrates took over after 11 matings and vertebrates after 26. Both numbers are medians.

The code is in [`site/world.js`](../site/world.js) and [`site/evolution.js`](../site/evolution.js).

## 6. What it can't do

- It doesn't know what words mean. "Chlapuś" and "grobacz" differ only in their letters.
- Taste is a sum of pieces. If only the whole word makes you laugh, the game doesn't notice.
- Thirty creatures are a small village. After many matings everyone is related and the words grow alike. Strangers help against that.
- There is no best word that all of this moves towards. There is only your humour, and that changes too.
