# HyperCard: the program that let everyone make software

If you've never heard of HyperCard, this is for you. It was a program Apple gave away with every
Macintosh from 1987, and for a few years it let millions of people who weren't programmers, kids,
teachers, artists, writers, make their own interactive software, and share it. Some of them made
games you've heard of. Written by [Don Hopkins](../don-hopkins/), who built a descendant of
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

[Bill Atkinson](./), who had written MacPaint, created it; Dan Winkler
designed HyperTalk. [Wikipedia](https://en.wikipedia.org/wiki/HyperCard) has the history.

## Why it mattered

[Alan Kay](../alan-kay/), who helped get it shipped, tells it this way
([his account](../alan-kay/media/quora-recaps/hypercard-personal-computing-breakthrough.md)):
the people who invented personal computing at ARPA and Xerox PARC meant it to be **symmetric**:
whatever professionals could do with a computer, everyone else should be able to do too, including
programming. The Macintosh shipped the part that let you use a computer. HyperCard shipped, for the
first time at scale, the part that let you make things with it.

Within a few years Apple counted more than **four million** HyperTalk applications written by
different people, which Kay believes is still the largest adoption in history of a media system
with real programming in it for everyone.

## Bill tells it himself

Bill Atkinson gave a guest lecture to [Brad Myers](https://www.cs.cmu.edu/~bam/)'s Interaction
Techniques class at Carnegie Mellon on 4 February 2019, about the Lisa, the Macintosh, MacPaint and
HyperCard, with his polaroids of the Lisa and Mac in development. When a student asked what the
impetus for HyperCard was, he answered with a question, "How many of you guys have done a
psychedelic?", and told the story of a night in 1985 on a park bench in Los Gatos: the street lamps
below him like pools of knowledge, each separated from the next by darkness, poets, artists,
physicists and economists all unable to share what they knew. HyperCard was how he'd connect them.

- [The transcript, proofread](talks/2019-02-04-cmu/transcript.md), with every moment linked to the video
- [The talk on YouTube](https://www.youtube.com/watch?v=tjjyTjIU5QQ), and
  [the LSD story, at 1:03:43](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=3823s)
- [The original video](https://www.cs.cmu.edu/~bam/uicourse/05440inter2019/Bill-Atkinson-2019-Feb-04_default.mp4)
  and [his Lisa development polaroids](https://www.cs.cmu.edu/~bam/uicourse/05440inter2019/Bill_Atkinson_Photos/)
  (and [our copy, with his captions](https://hyperties.org/machine/applications/lisa-polaroids/)),
  on [the class's 2019 schedule](https://www.cs.cmu.edu/~bam/uicourse/05440inter2019/schedule.html)
- [As above, so below](polaroids/vision/README.md): the plan to perform this story in AtkinsonSpace, to his voice

Don spoke to the same class the next week, about pie menus, a tough act to follow
([his talk's transcript](../don-hopkins/talks/2019-02-11-cmu/transcript.md)). He opened his
HyperCard part with a question of his own, pausing long enough for a class still recovering from
the week before to fear the worst: "Have any of you ever used... HyperCard?" Then he told how it
changed his life when Mike Gallagher showed it to him in 1987: a scripting language, and above all
a program you could put into edit mode and change while it ran.

- [Don's talk on YouTube](https://www.youtube.com/watch?v=c85i5SzHIpY), and
  [the question, at 37:12](https://www.youtube.com/watch?v=c85i5SzHIpY&t=2232s)
- [The original video](https://www.cs.cmu.edu/~bam/uicourse/05440inter2019/Don-Hopkins-2019-Feb-11_default.mp4)

Both are on YouTube as well as Brad's server, because videos disappear: the class's 2019 guest
lectures went missing for a while in 2026, until Brad restored them. YouTube's automatic
transcripts are kept beside this file, as first drafts to proofread
([talks/](talks/)).

## What people made

Some of the best-loved software of its time began as HyperCard stacks, made by small teams and
single people:

- **Myst**, by Rand and Robyn Miller's Cyan, which sold more than six million copies and was the
  best-selling PC game for nearly a decade, until Will Wright's The Sims overtook it in 2002
  ([GameSpot, 22 March 2002](https://web.archive.org/web/20100119043947/http://www.gamespot.com/pc/strategy/simslivinlarge/news_2857556.html)),
  and their earlier **The Manhole**, **Cosmic Osmo and the Worlds Beyond the Mackerel** and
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

The press of the time said so. In November 1988 Tony Tyler, a columnist for The Guardian, called
it "fundamentally useless"; reviewers doubted it was fit for business applications
([Computer Chronicles Revisited](https://www.smoliva.blog/post/computer-chronicles-revisited-092-hypercard-focal-point-national-gallery-art-laserguide/)).
A 1988 essay, [HyperAngst](https://www.gregraven.org/articles/md_HyperAngst), wondered whether it
would survive as a real program if Apple didn't give it away with every Macintosh. The Washington
Post wrote in 1989 that programmers complained about its tools for building stacks, and that stacks
hadn't rolled over old-fashioned Macintosh programs the way some had predicted
([Improving Apple's HyperCard](https://www.washingtonpost.com/archive/business/1989/08/21/improving-apples-hypercard/dc271318-397f-4df7-af5c-0315cc11271c/)).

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

The newest way needs no emulated Mac at all. [HC](https://github.com/cleobuline/hc), by [Patricia
Benedetto](../patricia-benedetto/) with Claude, is a careful clean-room HyperCard that opens the original stacks and runs
their scripts as they are, and [HC-Web](https://hc-web.labynet.fr) is its kernel in WebAssembly,
in your browser. The Machine Room plans to build on it:
[a HyperCard player, and then an editor](../../packages/cabinet/HYPERCARD-PLAYER.md).


And the Internet Archive runs thousands of HyperCard stacks in your browser, on an emulated Macintosh,
in its [HyperCard collection](https://archive.org/details/hypercardstacks), which
[Jason Scott](../jason-scott/) gathered. Open a few, hold down Command and Option to see
where the buttons are, and look at their scripts: that's how everyone learned.

## Why we keep it in mind

Everything in this repository, the Machine Room's emulators, CraftSpace, MOOLLM, comes from the
same idea HyperCard shipped: the thing you use should be the thing you make things with, and
everyone should get to make things. See [YOUR-WORK-IN-FILES.md](../../YOUR-WORK-IN-FILES.md) for what
that looks like with today's tools.
