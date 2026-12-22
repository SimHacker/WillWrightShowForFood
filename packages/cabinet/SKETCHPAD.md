# Sketchpad in Machine Room

Status: Sketchpad runs beside its own live data at
[`/machine/applications/sketchpad/`](https://hyperties.org/machine/applications/sketchpad/), in the catalog with its [guide](guides/sketchpad.md) and Alex's videos. The tour, the room and the TX-2 are plans.

[Ivan Sutherland's Sketchpad](../../characters/ivan-sutherland/sketchpad-and-descendants.md) (1963)
ran on the TX-2 at MIT's Lincoln Laboratory. The TX-2 is gone, and no running copy of the original
is known, though a listing of its source survives ([below](#the-same-drawing-at-several-levels)). Alex Warth has rebuilt Sketchpad at [Ink & Switch](https://www.inkandswitch.com/project/sketchpad/)
for the iPad and the browser ([try it](https://alexwarth.github.io/projects/sutherland/),
[source](https://github.com/alexwarth/sutherland), MIT license). This is a plan for a guided tour
of Sketchpad that you can step into, in the same room as
[PIXIE](https://hyperties.org/machine/applications/pixie-symelec/), which followed it in Cambridge
in 1969.

## A tour you can step into

Each stop is a saved Sketchpad drawing, running. The pen draws while the narration explains. At any
moment you can pause, take the pen, and try something of your own. Your version branches off, and
the tour waits where you left it. You can also skip the narration and just play with each stop.

A stop needs three things:

- **A snapshot**: the drawings, their constraints, and which drawing is showing.
- **A recording**: the pen, the buttons and the knobs, with times ([EVENT-STREAMS.md](EVENT-STREAMS.md)).
- **The words**: narration tied to moments in the recording, each with its source.

## In step with a video

A plan. What works now is recording Sketchpad and replaying it exactly, from a snapshot
([guide](guides/sketchpad.md#recording-and-snapshots)).

A narrated video and the live program show the same moment. Skip in the video and the program goes
there. Pick a snapshot and the video goes there. Pause, take the pen, and the video waits. The video
can show the narrator, a diagram or the demonstration itself, since the live program is beside it.

**Snapshots with the way there.** Each snapshot names its parent. It should also keep the events
that lead from the parent to it. Then a tour is a path through the tree: load the first snapshot and
play from each to the next. To skip to a moment, load the nearest snapshot before it and play the
rest as fast as the computer can, without showing it. How far apart the snapshots are sets how long
a skip takes. Playing from one snapshot to the next should end at exactly the next one, so each
stretch checks itself. A person who takes the pen starts a branch, and the tour's own path is
untouched.

**One clock.** The video leads, because sound can't be stretched and the program can. A recording
already notes, twice a second, how many milliseconds have gone by at which of the program's frames.
A tour adds a list of pairs, a time in the video and a time in the recording, and what is between
two pairs is spread evenly. If the video stops to load, the program waits.

There are two ways to make one:

- **From a video that exists**, such as Alex's *A Guided Tour of Sketchpad*: eleven parts, about 24
  minutes. Someone does each demonstration again in Machine Room, then marks the moments that match.
  Between the marks it is close, not exact.
- **From a new take**: the narrator demonstrates in Machine Room while the camera and microphone
  run. The page notes the video's time as it records, so the two match without marking. It can be
  edited afterwards: a cut in the video is one more pair in the list, and a snapshot goes at the cut.

It can be many short videos or one long one with chapters, each chapter a snapshot. None of this is
about Sketchpad alone. Any machine here that records and replays exactly could have a tour like this.

## Worlds and snapshots

Alex's Sketchpad keeps its edit history as a tree of Worlds. Changing the past sprouts a new branch,
and you can scrub through the tree. Machine Room's snapshots each name the snapshot they continued
from, so they make a tree too. The two fit: a snapshot of Sketchpad should carry its tree of Worlds.

His program saves its drawings, constraints and view as JSON in the browser's local storage
([persistence.ts](https://github.com/alexwarth/sutherland/blob/main/src/persistence.ts)). The tree of
Worlds isn't saved. The page exports and imports that JSON as a file. The tree is next.

## The same drawing at several levels

- **Alex's Sketchpad**: a new program in TypeScript that behaves as the 1963 thesis describes. It runs
  none of the original's instructions or source.
- **The original, on an emulated TX-2.** Sutherland gave the Computer History Museum a listing of his
  source. [TX-2/Sketchpad](https://github.com/TX-2/Sketchpad) is a transcription of it, about 6,900
  lines, by Jurij Smakov and the TX-2 project. Their [emulator and assembler](https://github.com/TX-2/TX-2-simulator)
  are in Rust, with a web build in WebAssembly. The source does not assemble all the way through yet,
  some characters in the photocopy can't be read, and the display and light pen are still to be written.
- **Others**: a version in PDP-7 code drawing on the 340.

If they all read the same drawing, you can switch from one to another in the middle of a tour and see
what each level shows and hides.

## The room and the people

Sketchpad was used with the whole body: a light pen in one hand, the other on a box of buttons, knobs
to turn and zoom the picture, and switches to throw. The room should show the furniture, the display,
the controls, and somebody using them.

Several people can take part, from one room or from many
([PLAYING-TOGETHER.md](PLAYING-TOGETHER.md)). Each control is a thing somebody can hold:

- An iPad and its pencil are the light pen.
- A phone is the knobs, or the button box.
- A big screen is the display. Another screen shows the room, with everyone's hands on the controls.

## Who demonstrates it

A Sims-style character could stand at the console and explain Sketchpad in Sutherland's own words, as
[Heinz's would show PIXIE](PORTRAIT.md). Our [portrayal standards](../../schemas/portrayal-standards.md)
set the terms:

- Ivan Sutherland is living, so this waits for his consent. Until then a narrator who isn't him does
  the talking.
- The character says only what he wrote or said, word for word, with the source on screen: the
  [1963 thesis](https://www.cl.cam.ac.uk/techreports/UCAM-CL-TR-574.html), his papers and his talks.
- His voice is never cloned.

## Seeing inside while it runs

Machine Room already shows what running programs have in memory, without changing them:

- **PIXIE's rings**, as an outline and in 3D, exported and imported as YAML, JSON or PIXIE's own words.
- **MacLisp's and MDL's objects** on ITS: globals, types and the garbage collector's roots, in
  MACSYMA and Zork among others ([PDP10.md](PDP10.md#lisp-mdl-and-zork-read-out-of-core)).
- **Jobs and processes** on ITS, TOPS-10 and SunOS, read from the system's own tables, and SunOS's
  system calls as they happen ([LINES.md](LINES.md#mx-the-machine-x-ray-cli)).

Each comes from a TypeScript module that knows one program's data structures and turns memory into
objects. Sketchpad has its own ([read.js](../../apps/ties/src/lib/sketchpad/read.js)). Beside the drawing, the
page lists its instances, lines, arcs, points and constraints, ten times a second as you draw, and maps
which refers to which. Point at one anywhere and it lights in the list, the map and the drawing. A
point's numbers can be typed in, and the drawings go out to a file and come back. Alex's program is not
changed: the reader walks its objects from outside. The original's ring structures, in an emulated
TX-2's core, would open the same way.

The modules, the command line, and the tools that read and write the machines' disks are the parts
to build other things from: a screen angel that knows the state of the game it is helping with, a
script that runs several machines at once, or a drawing carried from PIXIE into Sketchpad.

## Driving it from outside

The controls the pen and buttons use should also be open to scripts, the way the other machines'
are: a command line, a test that replays each stop and checks the drawing at the end, and an AI
tutor that can look at your drawing and show you the next step. Remote people and remote programs
use the same connection.

## Other live systems

Sketchpad would be the first program in the room that is neither an emulator nor written for it. What
it needs (save, load, record, replay, hand over the controls, draw into a screen in the room) is
what SqueakJS, Lively, Snap! and WebAssembly engines such as Micropolis would need too. Those six
should become one small interface, worked out on Sketchpad first.

## Steps

1. Add the tree of Worlds to the exported file, and show it.
2. Open one in Machine Room from a snapshot link.
3. Record and replay the pen and the buttons (done), and the knobs.
4. Keep in each snapshot the events that lead to it from its parent, and skip to any moment.
5. Make one stop of the tour in step with one short video, with pause, play and return.
6. Let a second person hold the knobs from another device.
7. Build the room, then the character, if Ivan Sutherland agrees.
