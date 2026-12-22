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

## The measure

128 pages unfolded is a ten-storey building. Use that as the benchmark, since a building with a
person at its door is something everyone has stood beside:

- **Unfolded, a storey is about 13 pages,** about 700 lines. PIXIE is ten storeys.
- **Folded, a storey of stacked fanfold is about 40,000 pages,** about 2.2 million lines, some
  300 PIXIEs. PIXIE's own stack is a little over a centimetre.

Small programs are measured in storeys of unfolded paper and large ones in storeys of stack.
(A page 11 inches deep and 55 lines long, as this listing's are taken to be, a sheet 0.09 mm
thick, a storey 3.6 m. To check against the real paper.) For readers: [PIXIE-LISTING.md](PIXIE-LISTING.md).

The layers this needs, the tool for looking at and repairing them, and the same stack for other
documents (design documents, handwritten notes, disassemblies): [PAPER-STACK.md](PAPER-STACK.md).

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
  is and fading behind it, so its recent path is a trail, like an aircraft's contrail. A lamp's brightness in the portrait is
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

## The paper, in four stages

Each stage is made from the one before and kept, with the transform between them, so a place in
any stage can be taken to the same place in any other.

1. **The scans, as they are.** One image a page, skewed and shifted as the scanner left them,
   with the sprocket holes and margins. `scripts/scanmap.py` in
   [the archive](../../characters/heinz-lemke/sources/pixie-assembler-listing-1972/README.md)
   has measured a rectangle for each line from its ink (`ScanRect` in [source.ts](src/source.ts)).
   This is the evidence, and it is never altered.
2. **The pages, registered.** Each page gets a correction: rotate, scale, translate, clip. After
   it every page is the same size, its lines are level, and its print area is in the same place,
   since a lineprinter prints on a fixed grid of columns and lines. The sprocket holes and the
   printed grid give the fit. The line rectangles go through the same correction, then are
   cleaned against the grid: fragments of one line joined, baselines levelled, heights and left
   edges made equal, each box snapped to its row and columns. From here a rectangle is a row and
   a span of columns, and a character has a cell.
3. **The listing, resynthesized.** With every character in a known cell, the page can be drawn
   again from the transcription: the same characters in the same places, at any resolution, in
   any face, a lineprinter face or a modern one. It lies exactly over the registered scan, so
   the two can be switched or faded between, and a difference between them is a transcription
   error or a mark on the paper worth looking at.
   The paper behind the text is resynthesized too, from a style sheet: the sheet's size, its
   colour, the ruled or green-barred bands and their pitch, the sprocket holes and their spacing,
   the perforations at the fold and the tear-off edges, any printed form heading, and images
   where a texture does better than a rule. A style sheet describes a kind of paper, so the
   same listing can be put on plain stock, green bar, or the paper Heinz's was printed on, and
   other programs get paper by naming one.

   On top of the clean result, procedural effects make it look like what a lineprinter made,
   each one a named setting that can be turned off: uneven hammer strike from column to column,
   characters a little high or low on the drum or chain, ribbon wear and fading across the
   width, ink spread into the paper, smudges and ghost strikes, a slightly skewed feed. And age:
   yellowing from the edges in, foxing, fold creases, faded ink, pencil and coffee. All of it is
   seeded, so a page looks the same each time, and all of it is labelled as synthetic: the scan
   is the evidence and this is a rendering. The settings can be fitted to the real scans, so
   the synthetic page is tuned until it is hard to tell from Heinz's, which is also a measure of
   how well the printer is understood.

   **Coffee stains mark where someone has been.** A stain on the paper is the sign that a
   person stopped over that code: it is put where a note is attached, a ring for a note, a
   spill for a long one, more rings where more people have written. From far off the stains
   show which parts of the listing have been studied and which nobody has looked at yet, the
   way wear does on a real printout. Pointing at a stain opens its notes: what the code does,
   a bug found there, a question for Heinz. Notes are attached to lines, so they follow the code
   into every arrangement, and a stain is the one aged mark that is not noise: it is turned on
   and off separately from the rest.

   **Pencil and handwriting.** Heinz's pencilled corrections and notes are on the scan already.
   Each is outlined, transcribed and tied to the line it is about, and can be shown on the
   resynthesized page in a pencil's line. New ones can be written the same way: a correction
   pencilled over a line, a note in the margin, each with its author.

4. **The listing, pageless.** Each registered page is clipped to its lines, dropping its heading,
   margins and the fold, and the clipped pages are joined top to bottom at the line pitch into
   one tall listing with no sign that it was ever in pages. Both versions exist at this stage:
   the scanned ink and the resynthesized text. A line's place is its number times the pitch.

The memory panel's listing view shows any of these for the code it is disassembling: the
original scan, the registered page, or the clean listing in the face a person chooses.

The printer prints stage 2 and the strip is stage 2 unfolded, since those are paper with pages.
Segments are cut from stage 4.

## Segments: the unit every arrangement is made of

A routine rarely starts at the top of a page or ends at the bottom, so the unit is not the page
but the **segment**: a horizontal slice of the pageless listing, from one line to another.

```yaml
segment:
  id: pen-tracking
  title: Pen tracking
  about: Follows the cross under the light pen, one increment a frame.
  lines: [2114, 2236]    # first and last line of the listing
```

Cut from the pageless listing, a segment is already one piece of paper, and that piece is what
a person sees and what is placed in the world. Every line of the listing is in exactly one
segment, so each line of code appears once, among the code it belongs with.

Going back through the stages gives the segment on the paper it came from: a series of pages,
each with the rectangle of it that belongs (the bottom of one page, a whole page, the top of the
next). The printer needs that to know where to cut. The source map takes an address to a line,
so to its segment and its place within it, which is all the spot, the heat and the camera need.

What goes in is the multi-page scan and the line-by-line source map. What comes out is the
segments, each a piece of paper of its own size, laid out on a flat map. That is the memory
palace in 2D, and it needs no 3D model of anything. A check comes with it: the segments' lines,
taken together, are the listing's lines, none missing and none twice.

Deciding where the cuts go is the work. A first pass takes them from the listing itself: page
headings, comment banners, labels that are called from elsewhere, the runs of constants. A
person then names the segments, joins and splits them, and the result is kept as data beside
the listing.

**Built, a first version on the PDP-7 itself.** A second PDP-7 runs SYMELEC's house demo out of
sight; the telemeter (device 53) reports what it executes; and Forth on the watching PDP-7 draws
SYMELEC's core as a palace of labelled rooms on its own 340, a point at each instruction as it
runs, from a ring of the last 256. The busiest code is struck on every pass and glows. The
page's Phosphor screen lets the glow fade in real time, so slowing the machine shows the 340's
beam drawing the palace a stroke at a time. It is on the menu as "Watching PIXIE": tests in
[telemeter.test.ts](src/telemeter.test.ts), the Forth in [watch.fs](tapes/pdp7forth/watch.fs),
and the next step, reading the watched core straight out of the watcher's own memory banks, in
[CORE-LINKS.md](CORE-LINKS.md), "Spying".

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

### Sutherland's Sketchpad

The Computer History Museum has two listings of the 1963 source as scanned photocopies, 152 and 155
pages on letter paper. At 11 inches a page each is about 42 metres unfolded, 12 storeys to PIXIE's
10, and the two side by side make a pair of towers. (That is the photocopies' size; the size of the
original paper isn't known here.)

Jurij Smakov's [transcription](https://github.com/TX-2/Sketchpad) already marks where every scanned
page begins, so what is missing is the rectangle for each line. `scanmap.py` can't find them as it is:
it anchors on the address printed on each PIXIE line, and Sketchpad's code pages show source with no
address column. It needs a second way in, matching the lines of a page in order to the rows of ink,
with the labels and comments the OCR reads well as anchors. That is also the general case, for any
listing without addresses.

The printing is evenly pitched, so the page can be drawn again from the transcription as PIXIE's
will be, with the places the transcriber marked as guesses shown as guesses. The TX-2's characters
include some Unicode lacks, so it needs its own glyphs, traced from the scan. The same drawn page is
the 2D view and the texture on the 3D paper.

Each routine can then link to the same feature in [Alex Warth's Sketchpad](SKETCHPAD.md) running
beside it: his constraints, instances and pen next to Sutherland's.

The museum allows no commercial use of the scans without written permission, so until it says
otherwise the pages here link to its files, and only the rectangles are published. L Peter Deutsch's
PDP-1 Lisp ([TODO.md](TODO.md)) is the next one after it, when its scans are found.

## Code that is written while it runs

The Type 340 runs display instructions from the same core as the PDP-7. The light buttons'
display file is in the listing, but the picture's is not: `COMPIL` writes `PERMDF` from the
rings each time an element is finished, and `TEMPDF` is rewritten as an element is drawn. There
is no source for those words. The view makes one:

- The display file is disassembled from core as 340 instructions (parameter, point, vector,
  increment, character, subroutine), each word drawn as a line of generated listing in the same
  face as the rest.
- A generated segment is placed in the palace beside the code that wrote it, found from the
  address of the instruction that stored each word. It grows, shrinks and is rewritten as the
  program runs, and the words just written are marked.
- The 340 has a spot and heat of its own, in another colour, moving over the display file at the
  display's rate. A stroke on the tube already carries the address of the word that drew it
  (`Segment.addr`), so pointing at a stroke finds its line, the code that wrote the line, and
  the pen event that code was answering.

The same holds for any data a program writes: the ring structure, tables, buffers for the Titan
link. A generated segment is a view of a range of core with a format, placed by who writes it.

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
2. The paper's stages: pages registered and rectangles cleaned to the grid; the listing
   resynthesized over the scan in a chosen face, on paper from a style sheet, with the printer's
   and age's effects as settings; the pageless listing. The listing view shows
   whichever is asked for.
3. Segments: the data, the first cut from the listing, the check that every line is in one
   segment once.
4. The 2D map: the grid of whole pages, and the segments laid out as the memory palace, each
   with the spot, the heat, and zoom down to a readable line.
5. The camera that follows the counter over the map: close, cluster, and travel.
6. Recorded input beside the map, on one clock, with scrubbing.
7. The strip in 3D, with a corridor and a building to measure it against.
8. The printer, printing and folding, and the pages cut and flown to their places.
9. Media as data, and the tool that renders anything on any of them at true size: cards and
   paper tape first, drawn from the real characters and bits.
10. Programs side by side on one medium, with a person and a ruler.
