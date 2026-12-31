# Your work, in files

This is for anyone with a body of work: a writer with forty years of articles, a programmer with
decades of code, a researcher with notebooks and data, an artist with a hard disk of pictures. It
says how I use an AI coding assistant to organize and publish mine, and points to the open source
tools in this repo that you can use for yours. Don Hopkins wrote it, from what he has been telling
friends who asked.

The model for all of it is [gwern.net](https://gwern.net/design): one site made of one writer's
essays and notes, every link annotated, every page reachable from every other. Gwern Branwen built
that over years, by hand. A coding assistant pointed at your files makes something like it
possible for people who don't have years to spare, and the tools here add a few things of their
own: collections you can move through, views you can keep, and the whole archive as plain text
files in git.

## Use an assistant that works on files

Use a coding assistant that runs in an editor and works on a folder of files: Claude Code in
Visual Studio Code is what I use; Cursor and GitHub Copilot work the same way. A chat page in a
browser is the wrong tool for this. It forgets what you told it, it can't see your files, and what
it writes stays in the chat.

**Write everything down in files.** The assistant forgets the conversation quickly, but it reads
files. Your instructions, your decisions, your style, what you're working on: put each in a file
in the folder, and it reads them again whenever it needs them.

**Name files and folders so the names say what's in them.** `articles/1995/nyt-column-on-digital-cash.md`,
not `doc17.txt`. The assistant reads the names to decide which files to open, so good names are
how it finds the right thing without reading everything.

## Throw it everything

You don't have to organize first. Put the whole pile in a folder: old articles, transcripts,
speeches, notes, mail you're allowed to keep, scanned pages, code, data. Ask it what's there. It
works out from the text what each thing is about and when it was written, splits files that hold
several things, files them where they belong, and finds the duplicates and near duplicates, which
a lifetime's archive is full of.

## The semantic pyramid

Then have it summarize: a line for each file, a paragraph for each folder in a README, and a
summary of the summaries at the top, each level written from the one below. That's a semantic
pyramid. It lets you see the breadth and depth of your own work, which is easy to lose track of
over a career, and it lets the assistant find things fast later, by reading the summaries before
the files. Indexes come next: by person, by year, by subject, each a file it keeps current.

## Carefully

The assistant is fast and confident and sometimes wrong. Read what it writes, correct it, and
iterate, many times; nothing it says is true just because it said it. Ask it for sources and check
them. Keep your own voice: when it rewrites your words, compare, and keep yours. The
[no-ai-slop skill](https://github.com/SimHacker/moollm/tree/main/skills/no-ai-slop) is a list of
what to stop it doing.

Keep the folder in git. Every change it makes is then a diff you can read, with a date, and any of
them can be undone. That is what makes it safe to let it work on the only copy of your life's work:
it isn't the only copy.

## Skills

A skill is a folder of small text files the assistant reads and follows, the way an interpreter
runs a program: a few lines saying what it's for (`GLANCE.yml`), what it offers (`CARD.yml`), the
whole procedure (`SKILL.md`), and a README for people. The assistant reads the smallest file that
answers its question and opens the bigger ones only when it needs them, so a hundred skills cost
almost nothing until one is used.

### Yours, and other people's

You can write your own for your own purposes: how you file a column, how you check a quotation,
how you want summaries written, how a speech becomes an article. And you can use other people's.
Skills compose: one names the skills it builds on, a room names the skills that apply in it, and
the assistant brings in the small files of each as it goes.

### Skills for writers

[MOOLLM](https://github.com/SimHacker/moollm) has about 160, each named for what it does
([the list](https://github.com/SimHacker/moollm/blob/main/skills/INDEX.md)). For writers:

- [no-ai-slop](https://github.com/SimHacker/moollm/tree/main/skills/no-ai-slop), with
  no-ai-hedging and no-ai-sycophancy: no padding, no "Great question!", no qualifiers stacked on
  qualifiers, no agreeing to please.
- [summarize](https://github.com/SimHacker/moollm/tree/main/skills/summarize): a short sidecar for
  each file, read before the file itself; the semantic pyramid's bottom layer.
- [content-rescue](https://github.com/SimHacker/moollm/tree/main/skills/content-rescue): your own
  writing pulled back out of Medium and other platforms into Markdown and pictures you control.
- [mail-digest](https://github.com/SimHacker/moollm/tree/main/skills/mail-digest): an exported
  correspondence with the quoting stripped out and each message kept once, so it can be read once.
- [research-notebook](https://github.com/SimHacker/moollm/tree/main/skills/research-notebook):
  questions, sources, findings and decisions, written down as you go.
- [adversarial-committee](https://github.com/SimHacker/moollm/tree/main/skills/adversarial-committee):
  several personas with opposing views argue over a draft, to find what you missed.
- [representation-ethics](https://github.com/SimHacker/moollm/tree/main/skills/representation-ethics):
  dignity, consent and context when you write about, or simulate, real people.

### The world underneath

Under all of them are the skills that make a repository a world, after [LambdaMOO](https://en.wikipedia.org/wiki/LambdaMOO) and the
[text adventures](https://en.wikipedia.org/wiki/Interactive_fiction): [room](https://github.com/SimHacker/moollm/tree/main/skills/room) (a directory is a
room, with contents and exits), [character](https://github.com/SimHacker/moollm/tree/main/skills/character)
(anyone who acts, a person or a model, is a character file with a location and an inventory), and
[adventure](https://github.com/SimHacker/moollm/tree/main/skills/adventure) (LOOK, GO, EXAMINE: you
walk your archive like a dungeon, and the model is the dungeon master).

### Advertisements, from The Sims

And from [The Sims](https://en.wikipedia.org/wiki/The_Sims), [advertisement](https://github.com/SimHacker/moollm/tree/main/skills/advertisement)
and [needs](https://github.com/SimHacker/moollm/tree/main/skills/needs). In The Sims a refrigerator
advertises "eat" to a hungry Sim, and the Sim picks the best offer for what it needs. In MOOLLM
every object, room, character and skill advertises the actions it offers, each with a score and
the conditions it applies under, and whoever acts, you or the model, picks from what's on offer
there. That is how the assistant decides what to do next without a script telling it: the things
in the room tell it what they're for.

## How it fits together

All of what follows is about the model's attention: focusing it, guiding it, bringing the right
information into its context when it's needed, as much as summarizing and forgetting
strategically when it isn't ([summarize](https://github.com/SimHacker/moollm/tree/main/skills/summarize),
[honest-forget](https://github.com/SimHacker/moollm/tree/main/skills/honest-forget)). Directories,
names, parents, skills and advertisements are the ways to say what belongs in its attention, and when.

Think of the file system as a tree of Self objects. There are two kinds of parent, and the
difference matters.

### The directory you're in is where you are

A file or folder gets its context and its location from the directory around it, as a thing in a room does: what room it's in, what else is there, which skills apply. It doesn't usually inherit behavior from it, though it can if you say so.

### Behavioral parents are the ones you name

Each file or directory can declare a list of parents to inherit from, in order, as objects do in [David Ungar](https://github.com/SimHacker/WillWrightShowForFood/tree/main/characters/david-ungar) and [Randall Smith](https://github.com/SimHacker/WillWrightShowForFood/tree/main/characters/randall-smith)'s [Self](https://en.wikipedia.org/wiki/Self_(programming_language)): what it doesn't say, it looks up in each in turn, and the first that has it wins, as in [CLOS](https://en.wikipedia.org/wiki/Common_Lisp_Object_System) [mixins](https://en.wikipedia.org/wiki/Mixin) and [NeWS](https://en.wikipedia.org/wiki/NeWS)'s `/Parents`.

A speech archive can inherit from your writing conventions and from a publishing template at once. Copy a directory and you have a new instance that only stores what's different ([Self and MOOLLM](https://github.com/SimHacker/moollm/blob/main/designs/object-system/SELF-AND-MOOLLM.md)).

### A parent can be a file, or a name, or a description

A relative URL points to another file or folder. A well-known name ("a 1990s newspaper column", "The Sims' Bella Goth") points into the model's latent space, and so can a detailed description in plain words: the model fills in what it knows. That is latent-space inheritance ([the design](https://github.com/SimHacker/moollm/blob/main/designs/object-system/LATENT-SPACE-INHERITANCE.md)).

### Latent space for the well known, files for the rest

A name works best for ideas well represented in what the model learned from. You can also have the model write out what it knows about a name as files, a lossy, non-deterministic snapshot of latent space, and then review and edit them by hand.

The file system becomes a detailed, editable, auditable cache of the concepts you got from latent space, and the home of the ones only you have: every change to it is a git diff you can read, a pull request someone can review, and a commit you can revert. A file is explicit, versioned and checkable; a name is fuzzy and can be wrong, so what has to be right goes in files.

If you've written a lot of papers, articles, and discussion group and social media posts, you're lucky: the model has already read a lot of your work. It may not know it in detail, but that's what makes the real thing click when you show it.

### A skill can be a parent

Put a skill's name or path in a parent list and the file or folder becomes an instance of that skill: the skill is its prototype, and it says only what's its own. A folder that inherits from `research-notebook` is a research notebook.

That is prototypes, as in Self, and it can also act like classes and instances, as in class-based object-oriented programming, without being limited to them: any instance can add to what it inherited, or override it, and can itself be the parent of the next.

### A file is a thing in a room

A YAML file for an object says what it is and what it advertises; the room lists its objects.

### A room names its skills

`skills: [summarize, no-ai-slop]` in an archive's `ROOM.yml` tells the assistant how to work there, for everything in that room.

### An advertisement is a skill's action, offered by a thing

A folder of speeches can advertise "summarize this speech" and "make it an article"; the assistant sees the offers where it is.

### Names are K-lines

[Marvin Minsky](https://github.com/SimHacker/WillWrightShowForFood/tree/main/characters/marvin-minsky)'s [K-lines](https://en.wikipedia.org/wiki/K-line_(artificial_intelligence)) are memories you wake by name: say the name and the whole constellation around it comes back. Skill and file names work that way for the model: "no-ai-slop" brings its rules with it, so a well-chosen name does work ([k-lines](https://github.com/SimHacker/moollm/tree/main/skills/k-lines)).

### Big-endian names

The most general part first, then more specific: `speech-1996-keynote`, `story-tour-amsterdam`. Related files sort next to each other in any listing, a prefix finds the whole family with grep, and the name says what the thing is without a lookup.

### Conventions that work together

These conventions are meant to work together. Names are K-lines, big-endian names group in listings, a listing of a room is an advertisement of what's in it, and inheritance means each folder only has to say what's different. So your archive itself tells the assistant how to work on it, and anyone who copies a folder gets its skills with it.

## Scripts you can run yourself

What the assistant does by hand, again and again, becomes a script: try it by hand, notice what
works, then lift the repeated steps into code
([play-learn-lift](https://github.com/SimHacker/moollm/tree/main/skills/play-learn-lift)). Each
script is its own documentation
([sister-script](https://github.com/SimHacker/moollm/tree/main/skills/sister-script)): the top of
the file says what it does and its command line, so `script --help` tells you, and the first lines
tell the assistant.

You and the assistant run the same scripts from the same command line, so
anything it does for you, you can do yourself, and see how.

The model does the judging, and the scripts do the repeating.

## Tools you can use

All of these are open source, in this repository and its neighbors, and you're welcome to them.

| What | What it does | Where |
|---|---|---|
| CraftSpace | A collection as a space you move through: each item a picture, searches as magnets that pull what matches | [packages/craftspace/](packages/craftspace/), [the guide](packages/cabinet/guides/craftspace.md) |
| Collections from files | A YAML list of your items (title, caption, tags, a picture) made into a CraftSpace | [media-pack.mjs](packages/craftspace/scripts/media-pack.mjs), [CatSpace's list](catalogs/catspace/CATSPACE.yml) |
| The catalog as rooms | A tree of folders of small YAML files, each a room: what it is, its tags, its picture, where it goes | [packages/cabinet/machine-room/](packages/cabinet/machine-room/) |
| The Reading Room | A body of writing as cards in a space, every tag a magnet, every person indexed | [hyperties.org/machine/applications/reading-room/](https://hyperties.org/machine/applications/reading-room/) |
| MOOLLM | A git repository organized for a language model: folders as objects, skills as files it reads and follows | [github.com/SimHacker/moollm](https://github.com/SimHacker/moollm) |
| The webtop | Views of a collection you can keep, share and combine, after gwern.net's popups | [designs/webtop-gwern-inheritance](https://github.com/SimHacker/moollm/tree/main/designs/webtop-gwern-inheritance) |

My own Patreon posts are kept the same way: each post a Markdown file in git, checked by a script
for walls of text and missing links, then published, and the same files become the Reading Room.

## Three examples

- **CatSpace**, the stress test: about 600 photos and memes of my cats that I sent my mom over the
  years. Claude Code looked at each picture and wrote a caption and tags from a shared list of
  keywords, in the style of titles I'd written for the first batch; I corrected them.
  <https://hyperties.org/machine/cats/catspace/>
- **The Reading Room**: my 100 Patreon posts, with their keywords, so a magnet for a person or a
  machine pulls every post about them.
  <https://hyperties.org/machine/applications/reading-room/>
- **The Machine Room's catalog**: every machine, program and snapshot of the emulators on
  hyperties.org, as rooms. <https://hyperties.org/machine/?map>

## How to start

1. Install Visual Studio Code and the Claude Code extension (or Cursor).
2. Make a folder, put it in git, and copy in a first pile of your work.
3. Write a README in your own words: who you are, what's in the pile, what you want from it.
4. Ask the assistant to list what's there and propose folders and names. Argue with it; then let
   it move things, and read the diff before you commit.
5. Ask for the summaries, folder by folder, and read every one.
6. When something is worth showing, make it a collection or a page, and publish it.

If you have a body of work and want help getting started, ask me. I'm taking requests.

## People

- [Gwern Branwen](characters/gwern/): gwern.net, the model for all of this.
- [Denise Caruso](characters/denise-caruso/): forty years of technology journalism, going back
  online.
- [Ben Cerveny](https://hyperties.org/machine/people/ben-cerveny/): SpaceCraft, which CraftSpace
  reimplements.
