# HyperCard: the program that let everyone make software

If you've never heard of HyperCard, this is for you. It was a program Apple gave away with every
Macintosh from 1987, and for a few years it let millions of people who weren't programmers, kids,
teachers, artists, writers, make their own interactive software, and share it. Some of them made
games you've heard of. Written by [Don Hopkins](characters/don-hopkins/), who built a descendant of
it, HyperLook, in the early 1990s.

## What it was

A HyperCard document was a **stack** of **cards**, like a stack of index cards on the screen. Each
card could hold text, pictures, and **buttons** and **fields** you drew yourself with the same tools
as a paint program. Cards could share a **background**, so a stack of recipes or a dungeon's rooms
kept the same look while each card held its own contents.

Then you made it do things. Click a button and go to another card, play a sound, show a picture,
ask a question. You wrote that in **HyperTalk**, a scripting language that read almost like
English:

```
on mouseUp
  play "boing"
  go to next card
end mouseUp
```

That's the whole trick. Anyone who could use a Macintosh could open a stack, see how it worked,
change it, and make their own. There was no compiler to install, no separate "developer version":
the program you used was the program you made things with, and every stack you got was a lesson in
how to make one.

[Bill Atkinson](characters/bill-atkinson/), who had written MacPaint, created it; Dan Winkler
designed HyperTalk. [Wikipedia](https://en.wikipedia.org/wiki/HyperCard) has the history.

## Why it mattered

[Alan Kay](characters/alan-kay/), who helped get it shipped, tells it this way
([his account](characters/alan-kay/media/quora-recaps/hypercard-personal-computing-breakthrough.md)):
the people who invented personal computing at ARPA and Xerox PARC meant it to be **symmetric**:
whatever professionals could do with a computer, everyone else should be able to do too, including
programming. The Macintosh shipped the part that let you use a computer. HyperCard shipped, for the
first time at scale, the part that let you make things with it.

Within a few years Apple counted more than **four million** HyperTalk applications written by
different people, which Kay believes is still the largest adoption in history of a media system
with real programming in it for everyone.

## What people made

Some of the best-loved software of its time began as HyperCard stacks, made by small teams and
single people:

- **Myst**, by Rand and Robyn Miller's Cyan, one of the best-selling computer games ever, and
  their earlier **The Manhole**, **Cosmic Osmo and the Worlds Beyond the Mackerel** and
  **Spelunx and the Caves of Mr. Seudo** ([Myst](https://en.wikipedia.org/wiki/Myst));
- **You Don't Know Jack**, first prototyped in it;
- **Caper in the Castro**, by C. M. Ralph, a murder mystery set in San Francisco's gay
  neighborhood, thought lost for decades
  ([Caper in the Castro](https://en.wikipedia.org/wiki/Caper_in_the_Castro));
- **AmandaStories**, Amanda Goodenough's interactive stories for children;
- **A Silly Noisy House**, **Shattered Stone**, **The Trials of Achenar**, **Desk Fighter**,
  **Get Rich Quick**, and thousands more games, reference works, lesson plans, databases, art and
  jokes, many of them traded on floppy disks and bulletin boards.

Ward Cunningham's first wiki grew out of a HyperCard stack he'd made to keep track of people and
ideas, and the people who built the early web knew HyperCard well: links between cards were
hypertext for millions before the web.

## Why some people hated it

HyperCard was looked down on in its day, for the same reason some people now look down on making
things with AI: it let too many people make software who hadn't earned it the hard way. Real
programmers wrote real programs; HyperCard stacks were toys, amateur, slow, not serious.

Myst was a HyperCard stack. The point of a tool that lets more people make things is the things
they make, and the people who would never have made anything without it. That argument was
settled by what came out of HyperCard, and it's worth remembering now.

## What happened to it

Apple never knew what to do with it. It stopped shipping HyperCard free, moved it to its software subsidiary, Claris,
let it fall behind the rest of the Macintosh, and stopped selling it in 2004. Color came late,
it never went to Windows, and, most of all, it never went on the network. Alan Kay:
"It deserved to be successful. And Apple blew it by not making the design framework the basis of
a web browser."

## What came after

Its ideas went everywhere: SuperCard, Asymetrix ToolBook, HyperStudio in schools, Macromedia
Director and Flash, LiveCode, and [Decker](https://beyondloom.com/decker/), a loving modern
recreation.

On Sun workstations, Arthur van Hoff's HyperLook (from GoodNeWS and HyperNeWS) did what Apple
didn't: HyperCard's stacks and scripts with PostScript graphics, on the network. Don ported SimCity
to it in 1992, and it runs again in the Machine Room, on an emulated SPARCstation in your browser:
[SimCity on HyperLook](https://hyperties.org/machine/systems/news-workstation/simcity-hyperlook/)
([more](https://github.com/SimHacker/moollm/blob/main/designs/webtop/HYPERLOOK.md)).

## Try it

The Internet Archive runs thousands of HyperCard stacks in your browser, on an emulated Macintosh,
in its [HyperCard collection](https://archive.org/details/hypercardstacks), which
[Jason Scott](characters/jason-scott/) gathered. Open a few, hold down Command and Option to see
where the buttons are, and look at their scripts: that's how everyone learned.

## Why we keep it in mind

Everything in this repository, the Machine Room's emulators, CraftSpace, MOOLLM, comes from the
same idea HyperCard shipped: the thing you use should be the thing you make things with, and
everyone should get to make things. See [YOUR-WORK-IN-FILES.md](YOUR-WORK-IN-FILES.md) for what
that looks like with today's tools.
