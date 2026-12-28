# @wwsff/cabinet: the Machine Room

The Machine Room, at [hyperties.org/machine/](https://hyperties.org/machine/), is a place in
the web browser for running old and new software, simulating it, and making things with it. It
brings together many different programs and machines and joins them deeply, so they work with
each other. Most of what it contains comes from real work: Don Hopkins's own life's work, and
the life's work of other people, made and used over decades. Little of it is invented for the
Machine Room. It documents each of those works, runs or simulates it, and then reimagines and
rebuilds it in TypeScript in the browser.

Don Hopkins, 28 December 2026:

> Machine Room's goal is not to simulate this or that, [...] or anything specific like that,
> it's to be an emulation, simulation, and just doing stuff environment, that deeply
> integrates many different things, and draws from my life's work and other people's life's
> work, not just making stuff up. and is interactive historical (and contemporary) executable
> simulation literature. At the same level (not production level, but on the literary level,
> I'll let others deconstruct that) as masterpieces of social commentary like GTA-6. All the
> things it draws from it can document, simulate, and then reimagine and reimplement in the
> modern context of typescript in the web browser, the de-facto universal solvent Ubik.

Ubik is the product in Philip K. Dick's 1969 novel *Ubik*, sold in a spray can and good for
anything. In the novel the world decays backward: cigarettes go stale, coins turn into old
coins, a new car turns into an old model. A spray of Ubik stops the decay and brings things
back. The browser plays that part here. Whatever a program first ran on, it can run in the
browser. Bringing an old program there fights the decay that would otherwise lose it, and
gives it a modern form while keeping its character and meaning. That is what this project
calls upcycling.

What runs today includes:
- a DEC PDP-7 from the 1960s with its vector display and light pen, running PIXIE, UNIX's
  first version and Forth;
- PDP-10s running MIT's ITS and DEC's TOPS-10;
- an Apple II;
- a SPARCstation 2 running SunOS with NeWS, HyperLook and SimCity;
- Snap!, Micropolis (the open-source SimCity) and VitaMoo (a 3D dance stage for characters
  from The Sims), running natively in the browser.

The catalog at [/machine/](https://hyperties.org/machine/) lists them all.

**The Machine Room and its cabinets.** A cabinet is one machine: a backplane (the `Cabinet`
class) with one CPU and the devices plugged into it. The Machine Room is the whole, and the
step out of the cabinet into the room, where the people are: machines of different kinds side
by side and linked, the consoles and views that watch them, the tools to write and change their
code while they run, and above all how people used them, in their own context and time. Seen
close up, x-rayed (memory, the bus, the CPU's state), slowed down, hyperlinked to the listings
and papers, followed by a camera on a hand, and played with music. The package and the site's
`/machine/` addresses keep the older name.

Run it: [hyperties.org/machine/unix/](https://hyperties.org/machine/unix/),
[forth](https://hyperties.org/machine/forth/), [symelec](https://hyperties.org/machine/symelec/),
[duel](https://hyperties.org/machine/duel/), [ultimate](https://hyperties.org/machine/ultimate/),
[turing](https://hyperties.org/machine/turing/). Design principles: [MANIFESTO.md](MANIFESTO.md).
The historical and philosophical architecture: [ARCHITECTURE-AND-LINEAGE.md](ARCHITECTURE-AND-LINEAGE.md).
Forth, the 340 and co-processors from a teaching angle, and where CAM-6 fits: [TEACHING.md](TEACHING.md).
Sketchpad beside its live data, and the plan for its tour and room: [SKETCHPAD.md](SKETCHPAD.md).

**Why it is part of the show.** Many of the people Will Wright Show For Food wants to interview
wrote software that no longer runs. The Machine Room brings it back so the interview can happen
inside it, live and with several people at the controls: PIXIE with Heinz Lemke, NeWS and NeMACS
with its authors, Adventure with Don Woods, Scott Adams's adventures, SimCityNet with Will Wright.
What each guest's software needs is in
[interviews over running software](../../process/live-software-interviews.md).

## Where this is going, and why

**Done.** One machine, a PDP-7 emulated in TypeScript and running in the browser: the whole
instruction set, with the EAE and 32K of memory, a Type 340 display, light pen, teletype, paper
tape and disk. It runs 1960s and 1970s programs from their own binaries: SYMELEC, DUEL, PDP-7
UNIX and Forth among them. The programs are listed [below](#the-rungs-climbed-so-far). It also
has devices no PDP-7 ever had: a [Turing engine](TURING-ENGINE.md), Minsky's Ultimate Machine
(Shannon built it), and a [DataHand](DEVICES.md#the-datahand-part-by-part) driven by camera
hand tracking.

**Next: invented devices, more CPUs, and features across all of them.**

- More devices: frame buffers, tile engines, and the CAM-6 cellular automata machine
  ([CARTRIDGES.md §5](CARTRIDGES.md#5-the-cellular-automata-machine-as-cartridges)). Other CPUs
  use the same devices through adaptors, as in
  [DEVICES.md](DEVICES.md#how-a-device-reaches-a-machine).
- More CPUs in TypeScript, sharing the PDP-7's framework, devices and memory map: a KA10
  running ITS ([PDP10.md](PDP10.md)) and a PDP-11 for the GT40 and the Knight TV, joined by
  MIT-AI's 10/11 shared memory ([MAPPING.md](MAPPING.md)). They are written one CPU at a time
  and checked against SIMH, rather than by porting all of SIMH to WebAssembly.
- microM8, already compiled to WebAssembly and running in the cabinet's page, the way the
  Micropolis engine runs in MicropolisCore
  ([MICROM8.md](MICROM8.md#microm8-as-a-webassembly-module-called-directly)), integrated less
  tightly than the PDP-7. Longer term, on our branch, its Go exposes more to the TypeScript
  wrapper: memory mapped between machines, per-address heat maps, causality tracing, and rewind
  across all of it ([MICROM8.md](MICROM8.md#a-branch-of-microm8)). More ambitious still:
  translate the Go to TypeScript.
  Features can also move the other way: what microM8 already has (live rewind, full CPU
  recording, a heat map, a debugger and an MCP server) can be built for the PDP-7 or for every
  CPU in the cabinet.
- A time machine: git as the machine's history. Snapshots and recordings are commits, a branch
  is a different future from the same moment, and rewinding is checking out an earlier commit.

**The goal: separate the package from the emulator.** A program should be described once, with
its media, sources, symbols, builds, help and views. Then any emulator that can run it should
be able to: this cabinet, SIMH, microM8, or one nobody has written yet. The Internet Archive
already works this way. Its software items hold the content, separate emulators run it, and a
few metadata fields connect them. The cabinet's package is called a cartridge.

- [CARTRIDGES.md: the cartridge format](CARTRIDGES.md#the-goal-the-package-is-not-the-emulator):
  why the package is kept apart from the emulator, the Internet Archive as the model, a
  cartridge as a directory with `cartridge.yml`, and building, extending and sharing cartridges.
  Today's cartridges are still JavaScript objects; the directory format is planned.
- [UPCYCLING-FORMATS.md: other emulators' formats inside a cartridge](UPCYCLING-FORMATS.md#organelles-nesting-without-flattening):
  the endosymbiosis approach. Each emulator's configuration, plumbing and code lives in its own
  folder inside the cartridge, kept in its own format: microM8's microPAK, SIMH's scripts,
  MAME's software lists. No folder is privileged, the cabinet's included, and any one can be
  copied out and run by its emulator alone.
- [DEVICES.md: devices in layers](DEVICES.md): instrument, interpreter, abstract device, binding
  to an architecture, and the host emulator, so a data hand, an Engelbart mouse and keyset, a
  gesture recognizer or an accessibility interface can plug into any machine, and the Turing
  engine, frame buffers, tile engines and vector displays can run on any of them. The hand and
  the Turing engine are already split this way; the rest is planned.
- [EVENT-STREAMS.md: what reaches a device, in its own words](EVENT-STREAMS.md): one envelope
  for recordings, demos, live input and other players' input, each device in its own dialect,
  so a light pen stream plays into a 340 on any machine; programs are the same words with
  waits, switches and loops (proposed).
- [MANIFESTO.md: a federation of emulators](MANIFESTO.md#a-federation-of-emulators-after-microm8):
  other emulators join as peers that trade messages and memory, not as ports into this one.
  The attitude comes from microM8, which "upcycles" the Apple ][.
- [UPCYCLING-LCP.md: Little Computer People, upcycled](UPCYCLING-LCP.md): the first Apple game
  made easy to play all the way. The Korz Apple runs the move-in in seconds, the screen angel
  turns the disk over and asks for the name and date in a field, buttons replace the control
  keys, and the game guide sits beside it. The game is not patched.
- [WEB-BENCH.md: the Apple \]\[ is microM8](WEB-BENCH.md#decisions-for-the-cabinets-browser-bench): browser emulators compared, and
  microM8's MIT-licensed Go compiled to WebAssembly, built and running.
  [MICROM8.md](MICROM8.md) covers what microM8 exposes: an HTTP API, an MCP server and a debugger.
  [microm8/STACK.md](microm8/STACK.md) plans its successor: a transparent, teaching Apple in
  TypeScript, with microM8 as the oracle.
- [SAVE-FILES.md: the whole machine, at rest](SAVE-FILES.md): planned. One save format for every
  machine, extended by each card that is plugged in, and read, edited, rendered and run from a
  command line and a library without starting the emulator.
- [KORZ-DISPATCH.md: one sea of guarded slots](KORZ-DISPATCH.md): built for the PDP-7, planned for
  the Apple. Every handler, mapping, soft switch, opcode, trap and watch as a Korz slot, dispatched
  to the most specific match; an interpreter, then resolved tables, then generated JavaScript
  ([KORZ-COMPILER.md](KORZ-COMPILER.md)), each tested against the one below. What every processor
  shares, including a second instruction set stacked on the first, is
  [KORZ-CPU.md](KORZ-CPU.md).
  [KORZ-MACHINES.md](KORZ-MACHINES.md) is a note addressed to David Ungar, Randall Smith, Alan
  Kay, Lars Brinkhoff, Bob Supnik and others. The same TypeScript runs in Node and in the
  browser.
- [ASSEMBLERS.md: three PDP-7 assemblers on one core](ASSEMBLERS.md): built for the DEC, Cambridge
  and `as7` dialects, with listings and source maps down to the scanned printout. Planned: MIDAS's
  macros, a linker across dialects and instruction sets, Mitch's metacompiler on Korz, and a 6502
  macro assembler to recover Don's Apple ][ Forth.
- [340-WINDOWS.md: views of a machine's memory, drawn by your own 340](340-WINDOWS.md): planned.
  Map another machine's display segments into your own core by symbol, run them on your own
  Type 340, handle the pen locally in Forth, write edits back, and show several machines on one
  screen.
- [KORZ-INSPECT.md: inspecting Korz](KORZ-INSPECT.md): the read-only tree of seas, slots and
  compiled blocks that is built, and a plan for the IDE that Ungar, Ossher and Kimelman describe
  in their 2014 Korz paper.
- [MAPPING.md: shared memory between machines](MAPPING.md): planned, after MIT's Rubin 10/11
  interface, which let the AI Lab's PDP-10 map PDP-11 memory and device registers into its own
  address space. [CORE-LINKS.md](CORE-LINKS.md) extends it to machines that disagree on word
  size, byte order and character set.
- [CraftSpace](../craftspace/README.md): designed. Any collection as a space you move through,
  steered from phones, with searches as magnets; the Machine Room's catalog and snapshots first.
- [KEEP-AND-SHARE.md: mirrors, accounts, and snapshots from the browser to GitHub](KEEP-AND-SHARE.md):
  designed. A copy of everything the room loads from elsewhere, accounts joined to GitHub and
  others, and every snapshot saved in the browser, on hyperties.org, or in your own repo, a
  branch with one commit for each save.
- [PRESERVATION.md: what preservation asks of the cabinet](PRESERVATION.md): read against
  David Rosenthal's 2015 report on emulation for the Mellon Foundation, including cartridges as
  Internet Archive items. [FOR-MUSEUMS.md](FOR-MUSEUMS.md) is an open letter to museums and
  archives.

**Running beside the PDP-7:** the Apple ][, through microM8 compiled to WebAssembly
([APPLE2.md](APPLE2.md)). Planned for it: a font shop, to play text adventures in any typeface
([FONT-SHOP.md](FONT-SHOP.md)).

**Planned machines,** each in TypeScript on the PDP-7's framework: a KA10 running ITS
([PDP10.md](PDP10.md)), a PDP-11 (the GT40 and the Knight TV), a PDP-8, a PDP-1, and Knuth's MIX. They're listed with their sources [below](#next).

```ts
import { Cabinet, Pdp7, Type340, LightPen } from "@wwsff/cabinet";

const cpu = new Pdp7({ coreWords: 8192 });
const pen = new LightPen({ aperture: 12, name: "pointer" });
const crt = new Type340({
	fetch: (a) => cpu.read(a),
	store: (a, w) => cpu.write(a, w),
	pens: [pen],
});
const box = new Cabinet({ cpu, devices: [crt] });
box.step();
```

## Simulation vs emulation

**Emulation** reproduces the *interface* of a machine so software written
for the hardware runs. The test is whether Heinz's listing behaves as
it did. The guest program cannot tell that the accumulator is a
JavaScript number.

**Simulation** models a *process* at a chosen fidelity: weather, traffic,
phosphor decay. It can be looser or more physical than anything the
original program saw.

SIMH, Bob Supnik's Computer History Simulation project, calls itself a
simulator. What it mostly does is emulate instruction sets so historic
binaries run. This package emulates cabinets; a P7 phosphor afterglow
on the canvas would be a simulation inside the emulator. "Sim" stays out
of the name: SIMH already uses it, and in this repo it also means SimCity.

## Why cabinet

DEC sold instruction sets in cabinets. Plugging in a device adds its IOTs;
unplugging it turns them into no-ops. This is the package's extension point.
A later ISA is added as another cabinet on the same backplane, not as a fork.

Runners-up we did not pick: *backplane* (the wiring, not the thing on
the floor), *afterglow* (the tube, not the CPU), *understudy* (a Repo Show
reference, opaque on npm).

## The PDP-7 the bezel is drawn from

![PDP-7A serial 113, Paul G. Allen collection](reference/iron/pdp7a-allen-collection-christies.jpg)

The portrait reads the two DECtape 555 reels as eyes, the console's bit rows as a mouth and the
maintenance panel's lights as a brow. This is
[serial no. 113](https://onlineonly.christies.com/s/firsts-history-computing-paul-g-allen-collection/pdp-7a-minicomputer-117/230055),
which did isotope analysis at the University of Oregon's nuclear physics accelerator lab for
five decades before the Allen collection bought it. Provenance is in
[reference/iron/SOURCES.yml](reference/iron/SOURCES.yml). The web page's bezel is drawn from
this machine, not from a rack diagram. The 3D plan, with lamps lit by duty cycle, phosphor on
curved glass, and a Heinz whose pen tip is the light pen input, is [PORTRAIT.md](PORTRAIT.md).

## How the cabinet grows: one program at a time

The cabinet started with one program, SYMELEC, and built what its listing used. Each program
since brought what it needed: DUEL the paper tape reader and switch register, PDP-7 UNIX the
RB09 disk. The CPU is now the whole PDP-7 instruction set, all sixteen opcodes with the EAE and
the 32K memory extension, ported from SIMH's `pdp18b_cpu.c`. Devices are still added only when a program uses
them, and each is tested by running that program. An IOT to a device that isn't plugged in does
nothing, as in SIMH.

[tiny-teco](../tiny-teco/README.md) uses the same method more strictly. It implements only the
TECO commands that Minsky's 1981 Universal Turing Machine uses, and throws on any other. Because
that program is a universal machine, every other Turing machine runs on it as data, so one
program was enough. A PDP-7 has no such shortcut: the next program can always need another
device.

## What we lift from SIMH, and thank

Full inventory and mapping: [SIMH-MAP.md](SIMH-MAP.md).
Browser precedents and API decisions: [WEB-BENCH.md](WEB-BENCH.md).
What to take from Paul Kimpel's IBM 1620 emulator, with a plan:
[RETRO-1620.md](RETRO-1620.md).

[Open SIMH](https://github.com/open-simh/simh) is the reference bench.
Bob Supnik built the 18-bit family. Lars Brinkhoff wrote the Type 340
glue (`PDP18B/pdp18b_dpy.c`). Philip Budne and Douglas Gwyn wrote the
XY display core (`display/`), where the light pen hits if it is near the
last intensified point. The cabinet uses both designs.

The Type 342 character generator's letterforms survive on no known paper, so **Lars Brinkhoff
recovered the glyph shapes from MIT AI Lab film footage**, frame by frame, and filled the gaps
from the Knight TV font. The `chars[]` table in SIMH's `display/type340.c` gives a source per
glyph: `Source: AI film 75`, `Source: AI film 104`, `Source: Knight TV`. When PIXIE draws text
on the 342, the cabinet's stroke tables come from that table. This repo does the same with
OCR'd listings and 1969 films.

The cabinet leaves out the rest of SIMH: SDL / X11 / Win32 / Carbon backends, remote telnet
console, one tree for fifty architectures, pthreads, `dlopen`, every
DEC option PIXIE never had. SIMH's Graphic-2 display is left out because PIXIE used the 340.
One SIMH behaviour is kept: an unknown IOT is a no-op, as with SIMH's `stop_inst = 0`.

When the cabinet and SIMH disagree on a stepped instruction, SIMH is taken as correct unless
a DEC manual says otherwise.

## Extension points (do not grow them until a plugin needs them)

| Knob | Now | Later |
|------|-----|-------|
| `wordBits` | 18 | another CPU plugin sets its own |
| `coreWords` | 8192 | 16384 if the floor machine had it |
| `unknownIot` | `noop` | never "trap" unless a diagnostic says so |
| `Device.iot` | claimed select codes only | Titan link is a device, not a new bus |
| `Type340.segments` | the picture | canvas / WebGPU / dump consume this |
| `LightPen` | hit-test aperture | Type 370 IOTs when PIXIE points |
| `TitanPort` | in-process `BlockletHost` | same five calls behind a WebSocket |

A plugin must not mention another plugin's architecture. The CPU
issues `{ device, pulse, ac }`. The 340 returns segments. The pen
reads segments and a pointer. tiny-titan claims devs 22–23 and talks
to a `TitanPort`. Those are the only interfaces between plugins.

## What this is not yet

Not built:

- 340 DMA
- Wiseman's link in the Titan → PDP direction (serving drawings back). The codec and a
  diagnostic are ready in `packages/pixie`; `BlockletHost.serving` is what's missing
  ([DESIGN.md](DESIGN.md#the-application-layer-packagespixie-separate-module))

### The rungs climbed so far

Each rung has an acceptance test in `src/` (75 tests pass, 3 Oct 2026). Every program on the
menu has its own page: `/machine/<program>/` on hyperties.org.

| Rung | What runs | Notes |
|------|-----------|-------|
| **1. Boot** | SYMELEC boots, deposits `JMP INT` at 1, turns interrupts on, issues `IDLA`. | The catch was the 1972 assembler's literal pool: listing pages 105–106, absent from the `.oct`. `scripts/extract-literals.mjs` derives `symelec-literals.oct`. |
| **2. Display** | The 340 executes SYMELEC's own boot display file: mode machine, 347 subroutines, 342 characters from Lars's glyphs, segments with provenance, SVG/YAML export. | [snapshots/symelec-boot.svg](snapshots/symelec-boot.svg) |
| **3. Tracking** | The 1972 tracking loop follows a virtual pen: acquire, drag, and lose the cross, with `TRCR`/`POSCR` patching core. | [TRACKING.md](TRACKING.md) |
| **4. Titan** | Type `TITAN` on the teletype and SYMELEC phones [tiny-titan](TINY-TITAN.md): headers, checksum, `PXID` first word on the wire, its own ring file streamed and recorded. | Command language and the transport-agnostic `TitanPort` seam: [DESIGN.md](DESIGN.md#tiny-titan) |
| **5. Drawing** | Draw with the lightbuttons: S, drag, F, several lines, HV staircases and RU straight lines, all lit. | Needs the `core8k` patch: as printed, the display file holds one line. |
| **6. Demo** | A scripted pen draws a house under a rising sun, a tree, a hedge, a flag, and a circuit with a resistor, battery and switch, headless or on the page's **Demo** button, with the pen drawn over the tube. | [src/symelec-demo.ts](src/symelec-demo.ts): time is machine cycles, so every speed draws the same picture. The picture fills memory and needs our `bigpic` patch ([BUG-JOURNAL](BUG-JOURNAL.md#the-big-picture-vanished)). [snapshots/symelec-house-demo.svg](snapshots/symelec-house-demo.svg) |
| **7. DUEL** | A second program on the same cabinet: DUEL, DECUS 7-40 (Cambridge, 1968), from the Oslo paper tape. A RIM loader reads the tape's own FunnyFormat loader, which reads the game; the console switches fly the two ships. | Adds a paper tape reader and the switch register, neither of which SYMELEC uses. [tapes/duel/](tapes/duel/README.md), [snapshots/duel-circling.png](snapshots/duel-circling.png). In the browser at [/machine/duel/](https://hyperties.org/machine/duel/), two players on one keyboard; the cabinet reads the halt from core to say who won and keep a tally, without touching the program. |
| **7a. Light pen test** | DEC's 1964 Type 370 light pen diagnostic (C. Stein, DEC-4-45-M): sensitivity, follow and field of view, [/machine/lp370/](https://hyperties.org/machine/lp370/). | Hand-transcribed and assembled by our DEC-dialect assembler; page 6 is missing from the scan and reconstructed. [tapes/lp370/](tapes/lp370/README.md) |
| **7b. Teletype games** | HILO and LANDER, written for the cabinet in 2026, not period programs: typed or spoken numbers on the KSR-33. | They share the `READLN` line library, [tapes/lib/readln.s](tapes/lib/readln.s). [tapes/hilo/](tapes/hilo/README.md), [tapes/lander/](tapes/lander/README.md) |
| **8. UNIX** | PDP-7 UNIX (1969) boots from an emulated RB09 fixed-head disk, from the pdp7-unix image: `login:`, ken, `ls`, `cp`, `date`, files kept across reboots. In the browser too: [/machine/unix/](https://hyperties.org/machine/unix/). | The RB09 is ported from SIMH's `pdp18b_rb.c`, and the keyboard follows SIMH's `set tti unix`. The platter is in [tapes/unixv0/](tapes/unixv0/README.md). [UNIX-V0.md](UNIX-V0.md), which also covers sn 129's JK09 and the letter to the museum. |
| **9. Forth** | Mitch Bradley's PDP-7 Forth boots, compiles its prelude and turtle from paper tape, and the turtle draws on the 340: [/machine/forth/](https://hyperties.org/machine/forth/), with a demo. WORDS fits the paper, because the teletype writes its width into Forth (`setForthColumns`). | Mitch's kernel as his `as7` built it ([tapes/pdp7forth/](tapes/pdp7forth/README.md)). The SIMH step of his build, compiling the prelude, runs on the cabinet instead: [src/forth.ts](src/forth.ts). Why and how: [MANIFESTO.md](MANIFESTO.md). |

### Next

The order, and Heinz's feedback answered: [ROADMAP.md](ROADMAP.md).

- Tags, focus and pies: a 340 word that tags what it draws with a title, link and
  36-bit id; tapping focuses it, and a pie offers what can be done with it:
  [TAGS-AND-PIES.md](TAGS-AND-PIES.md).
- Serve a structure *back* over the link.
- Forth, self-hosted: assemble Mitch's `kernel.s` in the page with an `as7` dialect of our
  assembler, so it has source maps and a symbol table, and live-code it in a LIVE CODING
  panel. The plan: [DESIGN.md](DESIGN.md#cartridges-and-live-coding). The ring vocabulary
  in [FORTH-TURTLE-340.md](reference/FORTH-TURTLE-340.md)
  then has a real Forth to live in.
- Every program has a link of its own, without the HyperTIES frame: `/machine/<program>/`,
  or `/machine/?program=forth&size=768`.
- Cartridges as files: binaries and sources, built in the page and cached, extended by
  other cartridges, decoded back to verified source, saved as eggs, and committed to your
  own repo or sent as a pull request, with CI building and deploying them:
  [CARTRIDGES.md](CARTRIDGES.md).
- PDP-7 Unix runs: rung 8, [UNIX-V0.md](UNIX-V0.md). Still to come there: the platter
  saved in IndexedDB, sn 129's JK09 disk beside the RB09, and
  the Graphic-2. Languages come with it: `as`, and B. B compiled to threaded
  code, a third threaded interpreter on this machine beside Mitch's Forth; its
  interpreter `bi.s` and loader `bl.s` are in the scans. The compiler is not; Robert
  Swierczek rebuilt it in 2016 as `src/other/b.b`, bootstrapped by `tools/b.c`. A B
  program is `bl.s`, its own `.s` and `bi.s` assembled together, the same way RSP would
  join a program. No C and no BCPL on the
  PDP-7: C came on the PDP-11, and B was Thompson's cut-down BCPL. A problem for shared
  windows: Unix swaps whole user processes (010000 up) to disk, so a window in user
  space would be swapped with them. The fix follows Unix's own display-buffer swap:
  [DESIGN.md](DESIGN.md#the-application-layer-packagespixie-separate-module),
  "Shared segments under Unix".
- A live view and editor of PIXIE's ring structures, in core while it
  runs and in tiny-titan's stored files, side by side
  ([DESIGN.md](DESIGN.md#the-application-layer-packagespixie-separate-module)).
- An AM radio beside the cabinet, so it plays munching tunes the way the LCM's PDP-7 did,
  and Munching Squares to play them: [AM-RADIO.md](AM-RADIO.md). It needs memory-cycle
  timing first; today every instruction counts as one cycle.
- One event followed from the hand on the light pen, through flags, interrupts and handlers, to
  the phosphor and back, each step linked to its source line and scan: [CAUSE-AND-EFFECT.md](CAUSE-AND-EFFECT.md).
- The first Logo turtles, with the children, the Teletypes, the phone line to the AI Lab and the
  room, driven by the period's own Logo from ITS: [LOGO-TURTLE.md](LOGO-TURTLE.md). What preservation asks of the cabinet,
  after David Rosenthal's 2015 report: [PRESERVATION.md](PRESERVATION.md). Slow motion
  down to the beam and the light pen's photocell: [BEAM-AND-PEN.md](BEAM-AND-PEN.md). How much
  light a program puts on the 340, with load averages and a burn map that ^T shows:
  [LIGHT-ODOMETER.md](LIGHT-ODOMETER.md).
- SIMH remains the oracle that the cabinet is checked against.
- Later, not yet: more DEC machines in the cabinet, each written in TypeScript
  from its SIMH counterpart, CPU by CPU, sharing the PDP-7's framework, devices
  and memory map. SIMH itself is not compiled to WebAssembly: it is large, and
  it would arrive as one sealed module instead of machines that share code. No
  VAX for now.
  - A PDP-11, one CPU for two machines: the GT40 (PDP-11/05 and VT11 display),
    to run Jack Burness's 1973 MOONLANDER from its own binary, and the AI Lab's
    TV-11, the PDP-11 behind the Knight TV, mapped into the PDP-10 (Angelo
    Papenhoff's `aap/pdp11` and `aap/tv11` are the C references). SIMH has the
    GT40's pieces: `PDP11/lunar11/` (source `gtlem.mac` and notes; the README
    says the source does not match the binaries), the binary as
    `PDP11/pdp11_vt_lunar_rom.h`, and `display/vt11.c`.
  - A PDP-10 that runs ITS: the 36-bit KA10, from `PDP10/ka10_*.c`
    ([PDP10.md](PDP10.md)), sharing devices and memory with the PDP-7 and the
    PDP-11 through MIT-AI's memory mapping between machines
    ([MAPPING.md](MAPPING.md)).
  - A PDP-8, from `PDP8/`.
  - A PDP-1, from `PDP1/`, with the Type 30 display. It runs Spacewar! and L Peter
    Deutsch's PDP-1 Lisp, and those programs get source maps all the way down: to the
    scans of Deutsch's listings and his documentation, and to the walkthroughs and
    explanations others have written since.
  - The Apple ][, the first machine that isn't DEC's, is already running: April
    Ayres-Griffiths's microM8, the cabinet's inspiration, MIT-licensed Go compiled
    to WebAssembly ([MICROM8.md](MICROM8.md)). Still to do: it joins tiny-its as one more job, with
    messages, device events and a symbol table. It trades messages rather than rings,
    since it has 8-bit bytes, not 18-bit words, and its screen is raster memory, so
    its frames are screen memory instead of 340 segments. Apple Logo brings its own
    turtle.
  - Knuth's MIX, a machine that only ever existed on paper, so the spec is TAOCP itself and
    the oracle is GNU MDK (GPL, run beside it, not lifted). Words are a sign and five bytes
    of either size, and MIXAL is one more assembler front end, so TAOCP's programs get
    symbols and source maps. The acceptance tests are the book's programs giving the results
    and timings Knuth prints, in both byte sizes. Its line printer drives the lineprinter
    viewer.

### Where the bugs are written down

- [OFF-BY-ONE.md](OFF-BY-ONE.md): the boundary bugs met on the way up
  each rung, including the one where SYMELEC's 1972 link code NAK'd our host for sending a
  blocklet one word too long.
- [BUG-JOURNAL.md](BUG-JOURNAL.md): every bug since, including the
  browser page's: wrong words in the transcription, and a PDP-7 whose
  speed was set by the monitor it was shown on.

↑ [packages](../README.md)
