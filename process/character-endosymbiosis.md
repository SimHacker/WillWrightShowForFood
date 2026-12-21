# Character Endosymbiosis

*A way of describing how characters, rooms, environments, objects and stories move between games,
using the biology of how complex cells formed.*

The same ideas as structured data: [`character-endosymbiosis.yml`](character-endosymbiosis.yml).
How the game bridges are laid out:
[`../repo-shows/INDEX.yml#bridges-architecture`](../repo-shows/INDEX.yml)

---

## Summary

Each game is treated as a cell. Each piece of content (a character, a room, an object, a story)
is treated as something that can live inside a cell's membrane, cross it, and settle in another
cell. Soul City, the shared hub where characters from different games are kept, plays the part of
the cytoplasm: the medium all the cells sit in and trade through. In these terms, moving a Sim into
Stardew Valley is a transfer between cells rather than a file conversion.

## Endosymbiosis in biology

For most of life's history, cells were simple. At some point, roughly a billion or more years ago,
a large cell took in a smaller free-living microbe and, instead of digesting it, kept it alive and
used it. That microbe became the mitochondrion, which produces most of a cell's energy and still
carries its own DNA inside your cells today. Plants got their chloroplasts the same way. This is
endosymbiosis, the theory Lynn Margulis spent years getting accepted: a complex cell is a group of
once-independent organisms living together behind shared membranes. It describes evolution by
cooperation and merger as well as by competition.

Three facts from biology are used in the mapping below:

1. Membranes are selectively permeable. They decide what crosses, in which direction, and under
   what conditions.
2. Things diffuse. A concentration in one compartment spreads into its neighbors.
3. Trade needs a currency. Cells run on ATP and move value across membranes with carrier and
   exchanger proteins.

## The mapping

| Biology | Here |
|---|---|
| Cell / organelle | A game (Sims, Spore, Stardew, Mind Mirror, Afterlife…) |
| Cytoplasm / host | Soul City, the hub checked into git that content passes through between games |
| Organelles, parallel and nested | Subdirectories. The filesystem holds the cell; a directory inside a directory is an organelle inside an organelle |
| Membrane | Each game's import/export boundary, which lets some things through and not others |
| Molecules / genes | Characters, rooms, environments, objects and stories: the content that moves |
| Diffusion | A trait, mood, relationship or story event spreading into sibling content |
| Selective permeability | Player-defined constraints, workflows and transformations, which act as the membrane's channels and pumps |
| Active transport | Import/export: round-tripping content out through Soul City and into another game |
| Currency exchange | Schema mapping between games that store values differently, at an exchange rate |

The line organelles = subdirectories is the one the rest depends on. A directory is a compartment
with a boundary. A directory inside a directory is an organelle inside an organelle, like a
mitochondrion with its own internal structures and its own small genome (its own files and
rules). The directory tree is the structure that holds everything.

## Diffusion, constraints, and the exchange rate

When a character crosses from one game into another, three things happen, as they do at a cell
membrane:

- Permeability decides whether it crosses at all. Your constraints are the membrane's channels:
  one game accepts faces and relationships but not inventory; another wants needs and skills.
- Diffusion spreads what got through. A Mind Mirror personality reading doesn't have to stay
  with one character. It can spread into siblings and shift a whole household, strongest where
  it started and weaker further away.
- Currency exchange changes the values. Two games rarely use the same units, so crossing means
  converting: a transform maps one game's schema to the other's. Recognizing which schema a save
  uses gives you the exchange rate. A lossless round trip is a fair, reversible rate that never
  drops part of your character along the way.

Some organelles are unusual. An emulated runtime, such as a real Apple ][ binary running in a web
emulator (Timothy Leary's *Mind Mirror*, 1986), is an organelle that still runs its original
code. You give it a character and read the character back, changed by the program.

## Why use this framing

It combines three vocabularies into one picture: the filesystem (directories and data), biology
(cells, organelles, membranes, diffusion) and economics (currency and exchange). With it, the
architecture can be explained without a specification: permeable membranes, diffusion, selective
transport and fair exchange rates.

It also connects data portability to something much older. Complex life didn't grow by one cell
doing everything. It grew by letting independent things live together, keep their own nature,
share a medium and trade across membranes. That is the plan here: worlds built by letting
content live in many membranes at once, round-trippable, diffusing and trading.

The build order follows from this. First build the generic hub and spokes, so that every game
round-trips cleanly with Soul City. Then add shortcuts: direct paths and mutual schema recognition
between compatible games, the way symbiotic organisms over time develop dedicated channels to the
partners they trade with most.

## A similar idea in Lem's *The Cyberiad*

Stanisław Lem described something similar in fiction. In a passage of *The Cyberiad* that was left
out of the English translation, the constructor Trurl tries to build happy worlds: first whole
cultures, then a civilization in a small box, then hundreds of miniature worlds on microscope
slides that he has to watch through a lens. The slide worlds develop travel between slides
(connections between organelles), and Trurl eventually builds a computer to do the research,
which instead expands itself and creates sub-Trurls. The story has small worlds in boxes, traffic
between them and a medium that copies itself, told as a cautionary tale. (Don's summary of the
untranslated passage: [HN](https://news.ycombinator.com/item?id=12634472).)

---

See also: [`character-endosymbiosis.yml`](character-endosymbiosis.yml) ·
[`spore-rethinks-multiplayer-time-ownership.md`](spore-rethinks-multiplayer-time-ownership.md)
(what asynchronous content sharing does to multiplayer, time and ownership; this page covers how
content moves, that one covers what it means) ·
[`../repo-shows/INDEX.yml`](../repo-shows/INDEX.yml) (the bridges) ·
[`crazy-idea-jam.yml`](crazy-idea-jam.yml) (Mind Mirror diffusion, emulated runtimes, ZombieSims)
