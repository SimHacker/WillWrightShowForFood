# Heinz Lemke's 128 pages: the PIXIE listing, running, and how we want to show it

Don Hopkins, December 2026. For Heinz Lemke, the CARS session on HCI and modelling, and students
and teachers who might want to work on this.

PIXIE survives as one lineprinter listing: 128 pages of PDP-7 assembly code, assembled at
Cambridge on 12 February 1972, kept by Heinz for 54 years and scanned by him in 2026. This page
says what has been done with those pages, and what we want to build next: ways to see the whole
listing at its real size, and to watch the machine run over it while a person uses the light
pen.

## How big 128 pages is

Unfolded and hung down the side of a building, 128 pages of fanfold paper reach from the roof
to the ground of a ten-storey building. That is the measure we propose to use, for this program
and for others:

- **Unfolded: one storey is about 13 pages,** or about 700 lines of code. PIXIE is ten storeys.
- **Folded: one storey of stacked paper is about 40,000 pages,** or about 2.2 million lines,
  some 300 PIXIEs. PIXIE's own stack is a little over a centimetre.

The first measure is for programs a person could write; the second for the ones no person could
read. (Taken with a page 11 inches deep, 55 lines to a page as in this listing, a sheet 0.09 mm
thick and a storey of 3.6 m. The real paper's size is a question for Heinz.)

There is a 1969 photograph of Margaret Hamilton beside the listings of the Apollo guidance
software, the work of the team she led, stacked as tall as she is. It tells anyone at a glance
what a line count does not. We want to make that picture for PIXIE, and then for any program,
on any medium: the same code as a deck of punched cards (about 6,100 cards, a little over a
metre tall), as paper tape (about 420 metres of source), or on a USB stick, where it cannot be
found without a microscope.

## What has been done

The full account, with its sources, is [Restoring PIXIE](PIXIE-RESTORATION.md). In short:

- **Transcribed.** All 128 pages were read into text by language models working a page at a
  time, then checked mechanically: every octal digit, the continuity of the addresses, and each
  instruction's opcode against its mnemonic. What the checks could not catch was found by running
  the program ([the bug journal](BUG-JOURNAL.md)).
- **Assembled.** A new assembler for the Cambridge dialect assembles the transcribed source and
  must reproduce the listing's octal, word for word.
- **Running.** A PDP-7 and Type 340 display written for the browser run the program unchanged,
  with a light pen driven by the mouse or a finger, a Teletype, and a small stand-in for Titan at
  the other end of the link. It is at
  [hyperties.org](https://hyperties.org/databases/playground/pixie-live/).
- **Mapped to the paper.** Every word in core is linked to the line that assembled it, and every
  line to its rectangle on Heinz's scanned page. Stepping the machine already highlights the
  line on the scan.
- **Recorded.** A session is kept as pen positions and keystrokes and played back into the
  running program. Anyone watching can stop it and take the pen.
- **The rings drawn.** The ring structure the program builds is shown in 3D as it changes.

## Seeing the listing

The design is in [LISTING-WALK.md](LISTING-WALK.md). None of what follows is built yet.

**As paper.** A lineprinter prints the listing from the scans and folds it into its stack. The
stack unfolds down a corridor or a building, with a person standing by it. Pull back and the
whole of it is in view: too far to read, but the shape of the code shows, its dense columns,
its tables, its gaps. Point anywhere and zoom in to a readable page.

**Cleaned.** The scanned pages are straightened and brought to one size, so the lines sit on the
printer's own grid. Then the page can be drawn again from the transcription, every character in
its place, sharp at any size and in any typeface, lying exactly over the scan. A reader chooses
the original ink or the clean text. The paper is drawn again as well, from a description of the
stock, and the marks of a real printer and of fifty years can be put back on, as settings: uneven
strike, a worn ribbon, yellowing, creases. A coffee stain marks code that someone has studied and
written a note about, and opens the note. Where the two differ is either a mistake in the
transcription or a pencil mark of Heinz's.

**Without pages.** The page headings and margins are taken out and the pages joined into one
continuous listing. That is cut at the program's own joints into pieces, each a routine or a
table, so every line of code appears once, among the code it belongs with.

**As a place.** The pieces are laid out on a map by how they relate: routines that call each
other are neighbours, the interrupt handler is in the middle, and the ring structure processor,
a library of its own, is off to one side. People remember where things are in a place far better
than where they are in a text. After a while in this one, a person knows where pen tracking
lives, and recognises it when the machine goes there.

**With what was written about it.** Lines of the listing link to the places that describe
them: the thesis and its user manual, the 1969 paper, Heinz's notebooks and handwritten notes,
the films, his letters. A reader goes from a routine to the page that explains it and back,
and from there down to the memory it is running in ([PAPER-STACK.md](PAPER-STACK.md)).

## Watching it run

On any of those views, with the machine running:

- **A light** on the line being executed.
- **A trail** behind it that fades, like an aircraft's, so the path of the last moments can be
  read.
- **Heat:** each line tinted by how often it has run. After a session it shows how much of the
  program ran at all, what ran all the time, what ran once, and what never did.
- **The camera** follows the program: close along straight-line code, drawn back to hold a whole
  loop, and travelling the length of the paper for a call to somewhere far away.
- **The person** beside it, on the same clock: the pen on the tube and the keys of the Teletype,
  with the code they reach lighting as they reach it. A recorded session can be slowed, stopped
  and run backwards, and the light follows.

Parts of the program we most want to watch this way:

- **The pen tracking loop.** The cross that follows the pen is redrawn at the place the pen was
  last seen, and a small spiral search catches the pen when it slips off
  ([TRACKING.md](TRACKING.md)). It runs many times a second, in a few dozen instructions, in
  step with the hand.
- **The one interrupt.** Every device, the pen, the display, the Teletype, the clock, comes in
  through one handler that asks each in turn. Everything the program does starts there.
- **The light buttons,** each of which plants the address of its own handler as it is drawn, so
  a pen hit knows where to go.
- **The keyboard,** a key at a time from the Teletype.
- **The link to Titan,** sending the ring structure in checksummed blocks and waiting for the
  answer.
- **Compiling the picture.** The drawing is kept as rings. Each time an element is finished, the
  program walks the rings and writes a fresh display file, a program for the Type 340, into core.

## The display's own program

The Type 340 is a second processor. It runs display instructions out of the same core as the
PDP-7, and for the picture those instructions are not in the listing: PIXIE writes them while it
runs. There is no source for them, but they can be read out of core as they are written and
shown as what they are, set points, vectors, characters and jumps.

So the place has two kinds of thing in it. The code from the listing stays where it is put. The
display file each piece of code writes appears beside it as it is written, grows and is
rewritten as the person draws, and has a light of its own moving over it, the 340's, many times
faster than the PDP-7's. Three things can then be watched together: the hand moving the pen, the
PDP-7 code answering it, and the display program that code writes being drawn on the tube. Each
stroke on the tube is already linked to the display word that drew it.

## Who we are looking for

This is work for students and their teachers, undergraduate and graduate, in human-computer
interaction, visualization, computing history, and software engineering. Pieces of it stand on
their own as projects:

- registering the scanned pages and redrawing the listing over them;
- cutting the listing into its pieces and naming them, which means reading and understanding
  the program;
- laying the pieces out as a place, by hand and by the call graph, and finding out whether
  people do learn a program better that way;
- the light, the trail and the heat, and the camera that follows the program;
- the generated display file beside its code;
- the same views for other programs: DEC's light pen test, PDP-7 Unix, Forth;
- the printer, the paper, the cards and the tape, in 3D.

Everything is open source, in this repository. The emulator and its tools are described in the
[README](README.md), and the way in for a student is [TEACHING.md](TEACHING.md). To take part,
write to Don Hopkins.
