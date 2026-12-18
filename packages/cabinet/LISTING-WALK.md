# The listing walk: seeing how much code there is, and where the machine is in it

PIXIE is 128 pages of lineprinter listing, about 7,000 lines. Printed on 11-inch fanfold and
unfolded, it is a strip about 36 metres long: the length of a corridor, or the height of a
ten-storey building. A number does not tell anyone that, and a scrolling text panel hides it.
This is a plan for views that show the whole listing as a physical thing, at its real size, and
then show the running program moving over it.

It is one more view of the same machine, like the [portrait](PORTRAIT.md) it stands in. It adds
nothing to the emulator and reads what is already there:

| What the view shows | What it reads |
|---|---|
| the paper | the scanned pages of the listing ([the archive](../../characters/heinz-lemke/sources/pixie-assembler-listing-1972/README.md)) |
| where a word of core is on the paper | the source map: address → line → page and rectangle on the scan ([ASSEMBLERS.md](ASSEMBLERS.md), "Source maps of several types") |
| where the machine is | the program counter, each cycle |
| what the person did | the recorded pen and Teletype events ([PORTRAIT.md](PORTRAIT.md), "One history, several views") |

## The printer

A 3D lineprinter beside the cabinet, with the scanned pages mapped onto its paper. It prints the
listing a line at a time: the paper advances, each line appears as the hammers reach it, and the
fanfold folds itself into the stack behind. Left alone it prints all 128 pages, at the printer's
real speed or faster. The sound is the printer's own.

Watching the whole run is the first measure of size: how long it takes, and how tall the stack
gets.

To find: which printer made this listing (its header reads "12,44,57 BY HL1470"), for the model,
the speed and the paper.

## The strip

Take the stack and unfold it to its full length. Two settings, each with something to measure it
against:

- **Down a corridor,** on the floor, as people laid out listings to read them whole. A person
  stands at one end.
- **Down the side of a building,** with the floors and a person at the door.

Then the camera pulls back until the whole strip is in view. At that distance no line can be
read, but the shape of the code can: the dense columns of instructions, the gaps between
routines, the tables of constants, the comment blocks, and the pencil marks. Pointing anywhere
and zooming in arrives at a readable page.

## Following the program counter

With the machine running, the camera follows the program counter over the strip, framed the way
a person reading along would:

- **Straight-line code:** the camera stays close and moves down with it.
- **A local branch or a loop:** it pulls out just far enough to hold the whole of the cluster of
  code the counter is moving within, and stays there while the loop runs.
- **A jump or a subroutine call far away:** it pulls back until both ends are in view, travels up
  or down the strip, and zooms in at the other end. The return travels back.

How far the camera pulls out and how long it travels is itself the information: a call across
thirty metres of paper looks different from a branch three lines down. At real machine speed the
counter moves far faster than a camera can, so the framing follows a short running window of
where the counter has been, not each instruction, and slowing the machine with the speed control
tightens the window until it is following single instructions.

## The light and the heat

Two marks on the paper, from the same counter:

- **The spot.** A spotlight or a laser dot on the line being executed, bright where the counter
  is and fading behind it, so its recent path is a trail. A lamp's brightness in the portrait is
  the share of cycles its bit was up; the spot is the same thing for a line of code.
- **The heat map.** A count per line of how often it has run, drawn as a tint on the paper. Over
  a session it shows how much of the listing ran at all, which parts ran constantly (the display
  loop, the pen tracking), which ran once, and which never did. A second map shows order: the
  tint is when a line first ran, so the path of a session through the code can be read off the
  strip afterwards.

Both run with the recorded input. The person points the light pen and types on the Teletype in
one view; the strip shows in the same instant which code those actions reached. Scrubbing the
recording scrubs both. Pressing a light button and seeing a region of the strip thirty metres
away light up is the link from the gesture to the source that
[PORTRAIT.md](PORTRAIT.md), "From pen contact to executing source", follows one event at a time;
this view shows all of them at once.

## Segments: the unit every arrangement is made of

A routine rarely starts at the top of a page or ends at the bottom. Cutting the listing at the
program's joints cuts most pages into a top, a bottom, or a middle that belong to different
pieces of code. So the unit is not the page but the **segment**:

```yaml
segment:
  id: pen-tracking
  title: Pen tracking
  about: Follows the cross under the light pen, one increment a frame.
  clips:                 # in order, top to bottom
    - { page: 41, y0: 612, y1: 1980 }    # the bottom of one page
    - { page: 42 }                       # a whole page
    - { page: 43, y0: 0,   y1: 744 }     # the top of the next
```

A segment is a series of pages, each with the rectangle of it that belongs. Drawn, the clips
are stacked one under the next with the page furniture between them left out, and that one tall
piece of paper is what a person sees and what is placed in the world. Every line of the listing
is in exactly one segment, so each line of code appears once, among the code it belongs with.

The clip edges come from the source map, which already has each line's rectangle on its page: a
segment is a first and a last line, and its clips are the union of the line rectangles between
them, page by page. The same map run the other way takes an address to its segment and to the
place within it, which is all the spot, the heat and the camera need. They work the same on a
segment as on the strip.

What goes in is the multi-page scan and the line-by-line source map. What comes out is the
segments, each a piece of paper of its own size, laid out on a flat map. That is the memory
palace in 2D, and it needs no 3D model of anything. A check comes with it: the segments' lines,
taken together, are the listing's lines, none missing and none twice.

Deciding where the cuts go is the work. A first pass takes them from the listing itself: page
headings, comment banners, labels that are called from elsewhere, the runs of constants. A
person then names the segments, joins and splits them, and the result is kept as data beside
the listing.

## Other arrangements of the same paper

One strip gives the true length but is too tall to read while it is all in view. The same pages,
with the same maps, spots and heat, laid out other ways:

- **A grid of pages,** in reading order, so the whole listing fits the screen at once. The spot
  jumps between sheets, and a line can be drawn for each jump.
- **Cut at the program's own joints.** Sections by routine or by subject (the display file, pen
  tracking, the light buttons, the ring structure processor, the Titan link), each a column or a
  sheet of its own, named. Regular page breaks fall in the middle of routines; these don't.
- **A memory palace.** The sections placed in a space by how they relate: routines that call each
  other near each other, the main loop in the middle, libraries (RSPPIX, the ring structure
  processor) off to the side as rooms of their own. The counter then spends its time moving
  within a neighbourhood and makes few long trips, and a long trip means something. People
  remember where things are in a place far better than where they are in a text, so after some
  time in the palace a person knows where pen tracking is, recognises it when the light goes
  there, and can find it again. The layout can be drawn by hand, or computed from the call graph
  and from which lines ran together in recorded sessions, then adjusted by hand and kept.

The arrangements are views a person switches between, with the paper moving from one to the
next so nothing is lost track of: the strip folds into the grid, the grid's sheets walk to their
rooms.

The segments also fold back the other way. In page order, their clips are the listing again, so
the paper the printer prints on is the same paper. When the 3D printer exists, a page comes out
of it, is cut along its segment edges, and each piece flies to its place in the world and joins
the piece before it. Printing the listing builds the palace.

## Other programs

Nothing here is particular to PIXIE. Any program with a source map gets the walk: DEC's light
pen test, the Forth kernel, PDP-7 Unix. Where there is no scan, the paper is the listing the
assembler makes, set in a lineprinter face. Two programs side by side at the same scale compare
their sizes directly.

## Any software, on any medium

There is a photograph from 1969 of Margaret Hamilton, who led the software team for the Apollo
guidance computers at the MIT Instrumentation Laboratory, standing beside the listings of that
software, stacked as tall as she is. Nobody needs the line count explained after seeing it. The
listing walk is that photograph for PIXIE, and the Machine Room should be able to take it of
anything: any program or data it holds, rendered at true size on any medium, the medium it came
on or one from another era.

A medium is data, like a device in the input stack ([INPUT-PROFILES.md](INPUT-PROFILES.md)): how
much it holds per unit, the unit's real dimensions, how units pile up, and how it looks.

```yaml
medium:
  id: punched-card-80
  title: 80-column punched cards
  holds: { text: one line of up to 80 characters a card }
  unit: { width: 187.3mm, height: 82.6mm, thick: 0.18mm }
  piles: { as: deck, box: 2000 }
  draws: the holes of each card's own characters, and the line printed along its top
```

What goes on it is real: a card is punched with that line's characters, a tape with that word's
bits, so zooming in on any unit reads back the data it carries, and the source map still runs
from an address to the card, the frame or the line. The spot and the heat work on a card deck as
they do on paper.

PIXIE's two programs, by the files in [tapes/symelec](tapes/symelec/README.md) (6,068 lines and
about 165,000 characters of source; 5,407 words of core), to be computed by the tool and not
taken from this table:

| Medium | PIXIE on it |
|---|---|
| lineprinter fanfold, 11 inch | 128 pages, about 36 m unfolded |
| 80-column cards, the source | about 6,100 cards: a deck a little over a metre tall, three boxes |
| paper tape, the source, 10 characters an inch | about 420 m |
| paper tape, the binary, three frames a word | about 41 m |
| a 64 GB USB stick, the source | one part in about 390,000 of it |

Media to have: fanfold listings, punched cards, paper tape, DECtape, magnetic tape reels, core
planes (the bits as cores, at their real pitch), disk packs, 8 and 5¼ and 3½ inch floppies,
cartridges and ROM chips, CD-ROM, USB sticks and SD cards. Printed books too, for the size of
documentation.

Then the comparison. Programs from different eras stand side by side on one medium, at one
scale, with a person among them: PIXIE, PDP-7 Unix, the Apollo guidance software, ITS, SunOS,
NeWS, SimCity, a web browser of today. The same program can stand on several media at once. The
anachronisms are the point: a modern browser as a card deck is a building, and PIXIE on a USB
stick cannot be found without a microscope. Sizes that differ by a factor of a million fit no
single view, so the camera moves between scales the way the listing walk's does, and a ruler in
the scene always says what the scale is.

## Order of work

1. The heat map and the spot on the existing flat listing view: per-line counts in the run loop,
   beside the per-bit counts the lamps need. No 3D. This is useful on its own.
2. Segments: the data, the first cut from the listing, the check that every line is in one
   segment once, and a segment drawn as its clips stacked.
3. The 2D map: the grid of whole pages, and the segments laid out as the memory palace, each
   with the spot, the heat, and zoom down to a readable line.
4. The camera that follows the counter over the map: close, cluster, and travel.
5. Recorded input beside the map, on one clock, with scrubbing.
6. The strip in 3D, with a corridor and a building to measure it against.
7. The printer, printing and folding, and the pages cut and flown to their places.
8. Media as data, and the tool that renders anything on any of them at true size: cards and
   paper tape first, drawn from the real characters and bits.
9. Programs side by side on one medium, with a person and a ruler.
