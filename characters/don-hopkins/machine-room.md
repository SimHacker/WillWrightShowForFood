# The open stack

The public work a company can clone and run. The one-page portfolio is
[landing.md](landing.md). The career is on [the main page](README.md). The
day job is on [leela.md](leela.md). The offer is [hire-me.md](hire-me.md).

## moollm

[moollm](https://github.com/SimHacker/moollm) is a microworld operating system
for language models, MIT licensed. A git repository is the world. Directories
are rooms. Skills are programs the model executes, written as Markdown and
YAML, and the runtime and tools are Python. It takes The Sims' object
advertising and LambdaMOO and applies them to how a model reads and changes a
real codebase. Don built it. The team work in his career is elsewhere: The
Sims, Leela, and the PIXIE circle.

## The machine room

The driving application is the [machine room](../../packages/cabinet/README.md),
a set of emulators that share one core and run together in the browser and on
Node. Live pages are at [hyperties.org/machine/](https://hyperties.org/machine/).

What runs:

- A PDP-7 with a Type 340 display and a light pen, running Heinz Lemke's
  PIXIE from his 1972 assembler listing, along with PDP-7 Unix, Forth, and
  the other programs listed in the cabinet notes.
  [PIXIE live](https://hyperties.org/machine/symelec/).
  [Unix live](https://hyperties.org/machine/unix/).
- A KA10 PDP-10 that boots ITS and TOPS-10. It shares devices with the PDP-7,
  including the Type 340, and the machine-room page runs it in the browser.
  On ITS a person can log in and run Zork, Maclisp, MDL, MACSYMA, and EMACS.
  The Korz compiler rung for this CPU is not built yet. The machine that boots
  is. See [PDP10.md](../../packages/cabinet/PDP10.md).
- An Apple II running the ProDOS Forth Don wrote, fig-FORTH extended to
  Forth-83, and the H19 terminal emulator he built on it in 1986. That
  terminal is how he reached the ARPANET. The disk boots in the browser:
  [Don's ProDOS Forth](https://hyperties.org/machine/languages/don-hopkins-prodos-forth/).
  The notes are in
  [Apple2Forth](artifacts/Apple2Forth/README.md).
- A SPARCstation that boots its PROM, SunOS, and Solaris, and starts
  OpenWindows, in Node and in the page. See
  [SPARCSTATION.md](../../packages/cabinet/SPARCSTATION.md).

## A story you can run

As a high school student in Maryland, Don used the MIT AI Lab's PDP-10s under
the lab's tourist policy. He dialed in from the Apple II, through the H19
terminal he had written in his own Forth, and lived on MIT-MC. He played Zork,
learned Lisp, explored MACSYMA, and got deep into EMACS, on the ARPANET. The
posts are in [Grateful tourist](mit-ai-lab-grateful-tourist-hn.md).

The machine room is that story built so someone else can do it. The PDP-10
runs the ITS he logged into, and Zork, Lisp, MACSYMA, and EMACS run on it. The
Apple runs the terminal he typed on. The two ends of the path are in the same
room. The phone call between them, the modem and the Terminal IMP, is designed
and not wired up yet: [TINY-ARPA.md](../../packages/cabinet/TINY-ARPA.md).

## Why so many machines

One room, because the lab was one room. The personal goal is to model the MIT
AI Lab's own machines: the PDP-7, the KA10 called MIT-AI, on the local
Chaosnet and out through an ARPA IMP, in shared memory with the lab's other
PDP-10s and its PDP-6, a Type 340, a Logo framebuffer, a GT40, the Knight TV,
and the elevator caller and the door buzzer. The shared-memory hardware, from
the surviving sources, is
[MAPPING.md](../../packages/cabinet/MAPPING.md). The elevator and the door are
[Call me an elevator](../kent-pitman/elevator-and-door.md). The cross-machine
map is designed and not built. The PDP-11 behind the GT40 and the Knight TV
is planned.

SIMH already runs much of that lab.
[Lars Brinkhoff](../lars-brinkhoff/README.md) did the work that makes the ITS
machines and the PDP-7's Type 340 available, on top of Bob Supnik's SIMH.
The cabinet takes parts
of that monolithic desktop program and rebuilds them as pieces you plug
together in the browser. The Korz compiler is the JIT. On the Apple it has
been measured at about 15 to 52 times April and Melody Ayres-Griffiths's
[microM8](../../packages/cabinet/microm8/README.md) WebAssembly build,
depending on the workload
([BENCHMARKS.md](../../packages/cabinet/BENCHMARKS.md)). SIMH remains the
oracle the new machines are checked against. The aim is to be faster than
SIMH as well.

The credit is part of the work. SIMH, Lars's ITS and display code, and
microM8 are open source this room is built on, inspired by, and in places
cloned. That is what open source is for, and it is what this room is for.
Imitation is the sincerest form of flattery.

Two more processors are meant to sit on that bus and join in.
[Vanessa Freudenberg](../vanessa-freudenberg/README.md)'s SqueakJS, and
[Jens Mönig](../jens-monig/README.md)'s Snap!, with Brian Harvey. The
architecture already says how Snap! plugs in: as a bus master whose program
is blocks, driving the display and the teletype, or as a device another
processor calls
([ARCHITECTURE-AND-LINEAGE.md](../../packages/cabinet/ARCHITECTURE-AND-LINEAGE.md)).
SqueakJS is the same kind of seat. The Korz compiler already follows her
argument for generating JavaScript a host JIT can optimize. The fun they
join includes the HyperLook Funtime, PSIBER, HyperCard, and UserLand
Frontier: authoring environments where the thing you see and the program
that draws it are the same object. The Funtime, from the 1992 HyperLook
runtime toward an editor with PSIBER built in, is
[the workbench note](../../packages/cabinet/sparcstation/NEWS-WORKBENCH.md).
Neither SqueakJS nor Snap! is wired to the room yet.

More machines are planned, written one CPU at a time and checked against an
existing emulator. The shared core is what makes the room a place rather than
a pile of simulators. Several machines run at once, in the browser and on Node
servers, for live programming, for recreating the historical systems, and for
sitting a modern module in the same process. Micropolis, the GPL release of
SimCity, was designed to be that module. The engine runs. The wire into the
room is still to be made, and the design always included it. The room is
the bus they share. Its interface is the city's interface, and the city's
views are devices the other machines use. They converge there, and they
drive one another. The account is
[seeing the source](seeing-the-source.md). The engine is
[MicropolisCore](https://github.com/SimHacker/MicropolisCore).

## PIXIE

PIXIE is a graphical editor for graph-theoretic models that Heinz Lemke wrote
at the Cambridge University Mathematical Laboratory with Neil Wiseman and John
Hiles, published in 1969. It ran on a PDP-7 with 8K words, a Teletype, a Type
340, and a light pen. Its menu pops up around the tracking cross, which makes
it one of the earliest radial menus.

The restoration is a running conversation with Heinz Lemke, Alan Kay, Lars
Brinkhoff, and others. What survived of the program is 128 pages of line-printer
listing from 1972, commented PDP-7 assembly beside the octal it assembled to.
A language model transcribed every page against a shared spec. A checker then
tested the octal alphabet, the address continuity, and whether each mnemonic
encodes as the word printed beside it. The transcription is the text. The scan
stays the paper.

That pass is a pipeline, and the pipeline carries a source map. Each corrected
line is tied to the rectangles of its label, statement, and comment on the
scanned page. The cabinet's own assembler suite then assembles the recovered
source and emits a second map, from the generated machine word back to the
text line that produced it. The two maps meet at the address. The listing notes
are [pixie-assembler-listing-1972](../heinz-lemke/sources/pixie-assembler-listing-1972/README.md).
The assembler is [ASSEMBLERS.md](../../packages/cabinet/ASSEMBLERS.md).

The payoff is the view while the machine runs. For the word of core the PDP-7
is executing, the page can show the raw octal, the instruction disassembled
and explained with its symbols, the original commented source line, and the
scan of the line-printer page that line was printed on. It does this while the
Type 340 draws and the light pen tracks. The same run goes at the machine's
own pace, slowed until every step is visible, or on the Korz compiler the live
pages use. Against the slot interpreter that compiler is about 60 times faster
on the Forth with the 340, and about 150 times faster on UNIX v0, one to two
orders of magnitude. The numbers are in
[BENCHMARKS.md](../../packages/cabinet/BENCHMARKS.md).

A browser source map runs from minified JavaScript back to the TypeScript it
was compiled from. This one runs the same way, one step further, back to the
line-printer paper. The point is live programming a person can follow, with a
model that can be checked against the scan instead of trusted. The writeup is
[PIXIE-RESTORATION.md](../../packages/cabinet/PIXIE-RESTORATION.md).

## The same line, still open

Don worked with Will Wright on The Sims at Maxis, and later persuaded
Electronic Arts to release SimCity's source under the GPL as Micropolis.
[Soul City](../../catalogs/soul-city/README.md) is the current attempt at
characters that move from one game to another.
[Screen Angel](https://github.com/SimHacker/MicropolisCore/blob/main/apps/screen-angel/README.md)
is a way to script a bad interface from outside the program. How SimCity's
source came out is
[open-sourcing SimCity for OLPC](open-sourcing-simcity-for-olpc.md). Why that
history suits a company buying an engineer's judgment on a real codebase,
and the city as a coprocessor the other machines can script, is
[seeing the source](seeing-the-source.md). Pie menus,
from PIXIE through CHI '88 and The Sims, are
[pie menus](pie-menus-chi-88-and-beyond.md).

## From here

[Portfolio](landing.md) · [Leela](leela.md) · [Hire me](hire-me.md) ·
[Career](README.md) · [Grateful tourist](mit-ai-lab-grateful-tourist-hn.md)
