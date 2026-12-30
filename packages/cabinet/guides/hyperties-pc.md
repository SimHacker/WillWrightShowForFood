# HyperTIES on the IBM PC

[HyperTIES](https://en.wikipedia.org/wiki/The_Interactive_Encyclopedia_System) is the hypertext
system of [Ben Shneiderman](../../../characters/ben-shneiderman/README.md)'s Human-Computer
Interaction Lab at the University of Maryland, begun in 1983 as TIES, The Interactive
Encyclopedia System. Its links are words highlighted in the text itself, which you select where
you read them. [Cognetics Corporation](https://en.wikipedia.org/wiki/Cognetics_Corporation),
founded by Charles Kreitzberg, sold it for the IBM PC.

These pages run it on an IBM PC AT with VGA, in
[PCjs](https://www.pcjs.org/), [Jeff Parsons](https://github.com/jeffpar)'s IBM PC emulator,
booting PC DOS 3.30 from a hard disk built from HyperTIES's own files.

## Hypertext on Hypertext (ACM, 1988)

In July 1988 the *Communications of the ACM* published a special section on hypertext. ACM also
published it as a hypertext: *Hypertext on Hypertext*, the same articles linked together, on
disk, in three editions made independently, one of them HyperTIES on the IBM PC. The HCIL prepared
the PC edition. Its 307 articles include the issue's papers, a bibliography, and reports from the
Hypertext '87 conference.

[Jakob Nielsen](https://en.wikipedia.org/wiki/Jakob_Nielsen_(usability_consultant))'s 1989 trip
report counted 1,800 copies of the HyperTIES edition sold. Ben Shneiderman, in 2020, recalled
about 4,000. The two counts come from different times and haven't been reconciled.

## How to read it

Click the screen first, so the keys go to the PC. Then:

- **A click** at the title screen starts it; **?** shows its instructions.
- **The mouse** moves the selector box from link to link, and a click follows the one it is on.
  With the pointer locked (the Mouse panel), the PC's cursor moves as a real mouse moved it.
- **The arrow keys** move from one highlighted link to the next.
- **Enter** follows the highlighted link.
- The tabs along the top are the **Table of Contents**, the **Index** of all the articles,
  your **History**, and **Search**.
- **Return to** goes back to the article you came from.

This browser is Cognetics' 1988 HyperTIES, from another ACM disk of the same year, since the
folder that kept this database didn't keep the browser it ran with.

## The blue link

The Web's links are blue, and HyperTIES's highlighted links are one of the places that comes
from. This part of the story rests on records and on later recollections, and they are kept
apart here.

**What is on record.** [Tim Berners-Lee](https://en.wikipedia.org/wiki/Tim_Berners-Lee)'s
[1989 proposal](https://www.w3.org/History/1989/proposal.html) for what became the World Wide Web
cites *Hypertext on Hypertext* among its references, as the electronic edition of the CACM issue
for the Macintosh or the PC. So he knew it.

**The papers.** The lab published its work on links in the text itself in 1986:

- Larry Koved and Ben Shneiderman, "[Embedded Menus: Selecting Items in Context](https://doi.org/10.1145/5684.5687)", *Communications of the ACM*, April 1986.
- Ewing, Mehrabanzad, Sheck, Dan Ostroff and Shneiderman, "[An Experimental Comparison of a Mouse and Arrow-Jump Keys for an Interactive Encyclopedia](https://doi.org/10.1016/S0020-7373(86)80038-4)", *International Journal of Man-Machine Studies*, 1986.

They establish the highlighted, selectable link in the text and how people used it. They don't
compare link colors: the second study ran on a monochrome display.

## What Ben remembers

In an email that [Don Hopkins](../../../characters/don-hopkins/README.md) forwarded to the
[Internet History mailing list](https://elists.isoc.org/pipermail/internet-history/2020-April/005961.html)
in April 2020, Ben Shneiderman credits the design of highlighted links in the text, and the
experiments that tested it, to his idea around 1984 and to his graduate students, especially Dan
Ostroff and Larry Koved.

He recalls the color experiments too. Red made the links easiest to spot, but people remembered
less of what they read. Light blue kept them visible without hurting reading, so the lab chose it.
And he recalls Tim Berners-Lee telling him, at a conference, that the blue came from their work.

That last point is Ben's recollection, written down in 2020, not a statement from Tim at the
time. The colors, too, are Ben's account; the experiment itself hasn't been found yet. HyperTIES's
blue was a light blue, cyan on the PC's screens, and other systems of the time could color links
too. The Web's blue has more than one root, and this is one of them.

## Where the story has been told

[Elise Blanchard](https://blog.mozilla.org/en/internet-culture/deep-dives/why-are-hyperlinks-blue/)
asked "Why are hyperlinks blue?" for Mozilla. Don pointed her to Ben, she interviewed him,
and her [follow-up](https://blog.mozilla.org/en/internet-culture/why-are-hyperlinks-blue-revisited/)
tells his account and credits Dan Ostroff with implementing the light-blue link.

On Hacker News:

- [The January 2022 discussion of the follow-up](https://news.ycombinator.com/item?id=29897811).
- [Don's comment quoting Ben's account](https://news.ycombinator.com/item?id=29921532), and [his reply to the follow-up](https://news.ycombinator.com/item?id=29930003).
- [Sean Luke's comment](https://news.ycombinator.com/item?id=29899686), on the evidence that Tim's first browser, WorldWideWeb, could color links before Mosaic: a different question from the lab's work, and worth keeping beside it.
- [Don's October 2025 comment linking Ben's 2020 email](https://news.ycombinator.com/item?id=45485177).

The fuller account, with every source and what each one does and doesn't show, is in the
[HyperTIES corpus's discoveries](https://github.com/SimHacker/Hyperties/blob/main/docs/discoveries.md).

## HyperTIES 3.0 (1990)

The other disk here is Cognetics' sneak preview of HyperTIES 3.0, "Adventures in Hypermedia", in
VGA color: styled pages, pictures with areas you select, and the same links in the text. It uses
the keyboard: the arrows and Enter.

## Credits

- **HyperTIES**: Ben Shneiderman and the University of Maryland's Human-Computer Interaction Lab,
  with Dan Ostroff, Larry Koved and the lab's students; Cognetics Corporation, which sold it.
- **Hypertext on Hypertext**: ACM, 1988, prepared by the HCIL; the authors of its articles.
- **The corpus**: supplied by Ben Shneiderman, recovered in the
  [HyperTIES repository](https://github.com/SimHacker/Hyperties).
- **PCjs**: Jeff Parsons, MIT license, [pcjs.org](https://www.pcjs.org/), with his tools for
  building the disks.
- **IBM** PC DOS 3.30 and the AT and VGA BIOSes; **Microsoft**'s serial mouse driver.

How the machine is built is in [PCJS.md](../../../apps/ties/PCJS.md).
