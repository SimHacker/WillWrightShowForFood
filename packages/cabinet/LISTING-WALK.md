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

## Other programs

Nothing here is particular to PIXIE. Any program with a source map gets the walk: DEC's light
pen test, the Forth kernel, PDP-7 Unix. Where there is no scan, the paper is the listing the
assembler makes, set in a lineprinter face. Two programs side by side at the same scale compare
their sizes directly.

## Order of work

1. The heat map and the spot on the existing flat listing view: per-line counts in the run loop,
   beside the per-bit counts the lamps need. No 3D. This is useful on its own.
2. The grid of scanned pages in 2D, all in view, with the spot, the heat and zoom to a page.
3. The strip in 3D, with a corridor and a building to measure it against, and a free camera.
4. The camera that follows the counter: close, cluster, and travel.
5. Recorded input beside the strip, on one clock, with scrubbing.
6. The sections cut at the program's joints, then the memory palace.
7. The printer, printing and folding.
