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
