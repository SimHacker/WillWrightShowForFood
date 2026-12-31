# CS547 as a CraftSpace: a proposal to talk over

For Terry Winograd, and the librarians, archivists and historians at Stanford who keep the CS547
recordings (Special Collections SC1217). Written by Don Hopkins, to start a conversation.

## The idea

[CatSpace](https://hyperties.org/machine/cats/catspace/) is about 600 photos of my cats on a plane
you pan and zoom, with searches that act like magnets and pull the pictures they match. This is the
same thing with seminars, ideas and people instead of cats: every talk of the seminar, from November 1990 to this year, and every
CS547 tape in the finding aid, laid out so you can see the whole history of the seminar at once.

Put a magnet on a year and you see who came that year. A magnet on "agents" or "virtual reality" or
"web" pulls the talks on it across thirty-six years. A magnet on a speaker gathers everything they
gave; one on an organization (Xerox PARC, Interval, Apple, Microsoft Research) shows what came out
of it. Two magnets at once, and the talks that belong to both settle between them.

## What's built

The collection's list, [SeminarSpace](../../../catalogs/seminarspace/SEMINARSPACE.yml), is made by
[seminarspace.py](seminarspace.py) from three sources: the seminar's own site, every talk from 1990 to
now with its abstract, bio, video and the speaker's photo ([seminar-fetch.py](seminar-fetch.py), cached
in [seminar/](seminar/)); the tapes in [cs547-archive.yml](cs547-archive.yml), 339 talks with their
box and format; and the Stanford Digital Repository's records of the scanned tapes, with their
players and thumbnails. How a talk goes further, transcript to review to simulations you play
along with: [SEMINAR-PUBLISHING.md](SEMINAR-PUBLISHING.md). Each talk gets:

- magnets by **year**, **decade**, **speaker**, **organization** and **topic**, and whether it is
  **online** (scanned, on YouTube) or still only on tape;
- a picture: the speaker's photo from the seminar's site, or the scan's thumbnail, or else a
  **title card** (speaker, title, date, place, colored by year);
- a page with its abstract and bio, its video playing where there is one (the seminar's YouTube
  recording, or Stanford's player for a scanned tape), its tape, its credits and links, and a link
  to the speaker's page here when there is one.

Topics are a first pass from the titles and abstracts, by keyword. They need a person who knows the
talks.

## What it could become, with your help

- **Pictures.** A frame from each scanned talk instead of a title card: the speaker at the lectern,
  the demo on the screen.
- **More scans.** Seventeen talks are known to be scanned; many more are likely on SearchWorks
  already, or easy to scan. The space shows at a glance what's online and what's still on tape, so
  it could help choose what to digitize next (Rich Gold's last talk, October 2002, Box 7, is one).
- **Curation.** [Denise Caruso](../../denise-caruso/), who covered this industry from 1984 and taught
  in Terry's program, is the person we'd most like to curate and narrate it: which talks were
  landmarks, what they meant then, and how they look now.
- **Transcripts and clips**, with the permission the collection requires: the space links to the
  scans where Stanford keeps them, and plays nothing it hasn't been allowed to.
- **People.** Each speaker linked to who they are and what they did next.
- **A home at Stanford.** The tools are open source and make a static site, so the space could live
  with the collection itself, kept by the library.

## Questions for you

- What's scanned that the catalog here doesn't know about, and what's the path to scanning more?
- What can be shown: frames, clips, transcripts, the full talks?
- Would the library want its own copy, under its own name, and who would keep it?
- Who else should be in the conversation?

The tools: [CraftSpace](../../../packages/craftspace/), and how a collection is made from a list:
[media-pack.mjs](../../../packages/craftspace/scripts/media-pack.mjs).
