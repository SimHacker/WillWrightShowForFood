# TODO: the cabinet's loose ends, ranked

Things with no other home. Designs that have one are linked, not repeated: the order of the big
work is [ROADMAP.md](ROADMAP.md), the editor is [DESIGN.md](DESIGN.md#a-universal-340-editor),
the long-term edit questions are [DRAWING-CONSTRAINTS.md](DRAWING-CONSTRAINTS.md). Anyone may
take an item; say so in the commit.

Status: **next** · **will** · **could** · **won't**.

## Next

1. **Copy the screen as a YAML display list**, beside 🖨️ SVG and 📷 PNG. `toYaml(frame)`
   exists in `media.ts`; the applet doesn't offer it yet.
2. **Point at the display, find what drew it.** A memory-panel button like the browser
   inspector's: hover the tube, the panel scrolls to the display word (octal or disassembled
   340), or to its source line if it was assembled. Segments already carry `addr`, `block` and
   `subr`.
3. **The disassembler explains itself.** One short English comment per word ("load AC from
   1234", "skip if the pen fired"), and 340 display words decoded as display words. Which is
   which: the source map knows for assembled code; for generated lists, the caller says (the
   340's start address, `DJS` targets, the cartridge's `display:` buffers), and the shadow 340
   marks every word it fetched.
4. **Deploy** the commits since `f7f10ff6` to hyperties.org.
5. **The universal drawing and the paused drawing editor**
   ([DESIGN.md](DESIGN.md#a-universal-340-editor)).

Done 4 October: the guide split into [reference/GUIDE.md](reference/GUIDE.md) and one
`GUIDE-<TOPIC>.md` per subject; the reference library moved into the cabinet; memory extension
to 32K.

## Will

- **The Apple's views**: HGR and HGR2 side by side to watch double-buffered drawing, the text
  and lo-res pages, and the Videoterm as its own view beside the Apple's 40 columns
  ([WORKSTATIONS.md](WORKSTATIONS.md#the-apples-views-both-hi-res-pages-and-the-videoterm-apart-planned-don-16-december-2026)).
- **Separate pens mode** (cabinet setting): a hit flag, coordinates and tag latch per pen
  ([DESIGN.md, The light pen](DESIGN.md#the-light-pen)).
- **Forth pen words** `pen?`, `pen@`, `resume`, `tag@`, and Forth interrupt handlers
  ([ROADMAP §14](ROADMAP.md#14-small-items)).
- **RGB pen colors**, watch the beam, Prefab-style controls for PIXIE (ROADMAP §14).
- **A display instruction that sets the color**, as DTG sets the tag: everything drawn after it is
  in that color until the next one, IDLA resets it, and DJS saves and restores it. Segments carry
  `color` beside `intensity`, and `toSvg`, the phosphor, and the video draw it. Candidates for the
  bits: PARAM bits 9 and 10, which no program the tests run has ever set (TAGS-AND-PIES.md §1), or
  a color word in the DTG tag record. Old programs never set it, so they look as they do now.
- **Full-names Forth**: the cabinet's Forth now; next, the PRs to Mitch and the Open Firmware name words ([VARIANTS.yml](tapes/pdp7forth/VARIANTS.yml)).
- **DUEL game panel**: ship records at 1471 and 1514, torpedoes 1537–1544.
- **Instruction editor:** grab POINT words and whole strings; skip dark vectors when picking.
- **Forth `random`, `atan2`, shapes** (ROADMAP §5); **gamepads** (ROADMAP §14).

- **Ask Lars** to add a license to [crt-simulation](https://github.com/larsbrinkhoff/crt-simulation),
  then port its phosphor shaders to the cabinet ([WEB-BENCH.md](WEB-BENCH.md#the-field)).
- **A PDP-10 in TypeScript**, the KA10 running ITS ([PDP10.md](PDP10.md)), on the PDP-7's
  framework: same backplane, devices, memory map and panels. CPU by CPU, with SIMH's `pdp10-ka`
  as the oracle; SIMH is not compiled to WebAssembly.
- **A PDP-11 in TypeScript**, the 11/05 behind the GT40 and the Knight TV's TV-11, on the same
  framework, with Angelo Papenhoff's `aap/pdp11` and SIMH's `pdp11` as references.
- **The 10/11 interface between them**: the PDP-10 maps PDP-11 memory and the PDP-7's into its
  own address space through `MapEntry` and `MemoryPort` ([MAPPING.md](MAPPING.md)).

Done: **the Apple ][ in the cabinet**, microM8 compiled to WebAssembly and running in the page
([MICROM8.md](MICROM8.md)), good enough for now. ROADMAP §13's mash-ups have a machine.

- **Character ROMs are media, and a burner writes them.** An EEPROM is a medium the way a floppy
  is ([SAVE-FILES.md](SAVE-FILES.md)): the burner is a reader/writer, the chip is what it writes,
  and a socket is where that chip plugs in. Two sockets on the ][+, and they are not the same
  part. The motherboard character generator is 40×24, a 7×8 cell on the 560×192 raster, 64
  glyphs, one byte per scan line, the low 7 bits, bit 0 at the left. The Videx Videoterm is
  80×24, its own 6845 timing, 9 dots by 9 lines (720×216), 128 glyphs of 16 bytes, bit 7 at the
  left ([reference/apple2/videx/SPEC.md](reference/apple2/videx/SPEC.md)). A font burned for one
  socket does not drop into the other; the medium names the socket and the geometry. The source
  the burner reads is a hires character-generator font on a virtual floppy, the same industry of
  fonts people already have on disk.

- **][+ devices and accelerators still to build.** The motherboard, the language card, and the Disk II
  sector path are already in. The rest, in order of priority
  ([microm8/STACK.md](microm8/STACK.md)):
  - **Character ROMs**, both sockets, as media. The burner reads a hires font off a floppy and
    writes the EEPROM.
  - **Serial.** The 2651 card we already wrote for microM8, then the Super Serial Card's 6551.
  - **Speech for the Mockingboard**, the SSI 263 or SC-01 some of them carried. The sound half is
    built ([mockingboard.ts](src/korz/apple2/mockingboard.ts)).
  - **Mouse**, slot 4 or another, with its interrupts, for pie menus on an Apple. The board has the
    IRQ line and timed events a card needs ([README](src/korz/apple2/README.md#the-mockingboard)).
  - **Z80 SoftCard**, for CP/M on the Apple. Not started, and waiting for Don's word. The Z80 is a
    Korz machine of its own, not part of the card, because a NorthStar Horizon wants the same one:
    build the Z80 once, with its instruction tests, then the SoftCard's address map and its turns
    on the Apple's bus, then the Horizon's disk controller and serial ports around it.
  - **ThunderClock**, date and time for ProDOS.
  - **The //e**: the Enhanced one is built ([iie.ts](src/korz/apple2/iie.ts)). Still to do: a mouse
    card, memory cards past 128K, and more of the 65C02 inlined by the compiler.
  - **Accelerators**, a fetch in place of a routine, declining when the bytes have changed or a
    breakpoint sits inside ([microm8/STACK.md](microm8/STACK.md#accelerators-typescript-in-place-of-a-6502-routine)).
    `WAIT` at `$FCA8`, then `MOVE` at `$FE2C`, the memory blit. DOS 3.3 RWTS at `$BD00`: a read
    or a write is a blit of the sector, and the cycle count is what the 6502 routine would have
    spent. The Disk II sequencer still runs when RWTS declines. ProDOS block calls are that same
    blit for the hard disk. After those, Applesoft's floating point and its garbage collector,
    the hires line and fill, and a game's own inner loop installed by its cartridge.

## Could

- **The Morris worm, on a sealed network of its own.** Its original source, recovered by
  Sebastian Garcia in December 2026, is on the Internet Archive
  ([morris_worm_source_code_release](https://archive.org/details/morris_worm_source_code_release);
  his account: [Hunting for the Worm](https://www.stratosphereips.org/blog/2026/12/26/hunting-for-the-worm)).
  It attacks VAXes running 4.3BSD and Sun-3s, so it needs a VAX or 68k emulator first, and a room
  of them on a network nothing outside can reach ([VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md)): the 1988
  Internet in miniature, with the worm's fingerd overflow, sendmail attack and password guessing
  to watch, slowed down.
- **A SPARCstation 2**: sun4c in TypeScript, SunOS 4.1.3 and Solaris 2.2 with X11/NeWS. The plan,
  the emulators to check against, and why the SS2 and one CPU are in
  [SPARCSTATION.md](SPARCSTATION.md).
- **Longer term: expose more of microM8's Go to the TypeScript wrapper**, as patches on our branch: its memory
  on the backplane's map, its CPU behind the `Cpu` interface, the trace and breakpoints
  ([MICROM8.md](MICROM8.md#microm8-as-a-webassembly-module-called-directly)).
- **Translate microM8's Go to TypeScript**, so the Apple shares code and framework with the other
  machines the way the PDP-7 does. apple2js and Apple2TS are references.

- **Wizardry worlds, the rest** ([worlds/wizardry/](worlds/wizardry/README.md)): read the monster picture format (ENEMYPIC in COMBAT, PIC2SCRN
  in REWARDS) so PICTURES.yml becomes art; name the bits of `vs_type`, `resists` and
  `abilities` from the source; empty a roster slot from YAML (import now only writes slots
  the files name).

- **Saved lives, the rest** ([worlds/mind-mirror/](worlds/mind-mirror/README.md),
  [worlds/little-computer-people/](worlds/little-computer-people/README.md)): disassemble Mind
  Mirror's `SAVE.OVR` and `R1.OVR`–`R4.OVR` to name RAVEN's seventeen scores and ten bytes;
  decode the rest of Little Computer People's research data (moods, needs, house); read the
  Apple II record on track 8, the one-file C64 cracks, the Atari disk and the ZX Spectrum
  snapshots; fetch the archive.org item `432_Little_Computer_People_Disk_2`, which failed to
  download, and the disk-label photos in `electronic-arts-mind-mirror-a2-ph`.

- **Our own PDP-10 Forth, triangulated from three others, with credit to each.**
  [Mitch Bradley's PDP-7 Forth](tapes/pdp7forth/README.md) (MIT: `xct` threading, NEXT in three
  instructions); [Open Firmware](https://github.com/MitchBradley/OpenFirmware) and
  [CForth](https://github.com/MitchBradley/cforth), whose names and practices the cabinet's Forth
  already follows ([PDP7-FORTH.md](reference/PDP7-FORTH.md#aligning-with-open-firmware)); and
  Angelo Papenhoff's [tenth](https://github.com/aap/tenth) (MIT), a bare-metal PDP-10 Forth from
  2015–16 in 947 lines of assembly with its own assembler, which packs names five 7-bit characters
  to a 36-bit word with the PDP-10's byte instructions. tenth is a port of his PDP-11 Forth
  [ainliforth](https://github.com/aap/ainliforth) (2015, hand-assembled octal with `sed` filling
  in labels, loaded from paper tape in SIMH's `pdp11`), the Forth to read for the GT40 and the
  Knight TV, both PDP-11/05s. tenth runs in Open SIMH's KS10 `pdp10` once its tape has the
  RIM10B loader block current SIMH expects and plain-sum checksums (`as.c` writes negated ones),
  with input typed one character per console poll; there `+` leaves the instruction word
  `262700000000` on the stack instead of the sum, and a `DO … LOOP` definition panics. Its
  console is the KS10's: characters pass through the front end's words 32 and 33 with a
  `WRAPR 12000`. The cabinet's KA10 ([PDP10.md](PDP10.md)) has the console teletype as device
  120 instead, so the I/O words change there.

- **A PDP-1, and L Peter Deutsch's PDP-1 Lisp with its scans.** A CPU plugin and a Type 30
  device, with SIMH's `PDP1/` as the oracle (it already has `spacewar1/`), and a front end for
  the PDP-1's assembler dialect. Then the first full test of the
  [transclusion model](DESIGN.md#source-maps-as-transclusion-layers-spans-links): Deutsch's
  Lisp, with layers for its transcribed source, rectangles on the scans of his listings, his
  documentation (Deutsch and Berkeley's 1964 "The LISP Implementation for the PDP-1 Computer"),
  and the walkthroughs others have written, all linked to the words they explain. Spacewar!
  can follow the same route. Harvest first: find and check the scans and their licenses, and
  record them in [characters/l-peter-deutsch](../../characters/l-peter-deutsch/CHARACTER.yml),
  which has no PDP-1 material yet.
- **Knuth's MIX in the cabinet, running his own examples**, alongside the Apple ][ and PDP-10
  ([ARCHITECTURE-AND-LINEAGE.md](ARCHITECTURE-AND-LINEAGE.md)): a CPU plugin, a machine
  description, and a MIXAL front end on the shared assembler back end, for symbols and source
  maps. Acceptance: TAOCP's programs give the results and timings Knuth prints, in both byte
  sizes, with GNU MDK (GPL) as the oracle. MMIX after, with Knuth's `mmix-sim`/`mmixal` as its
  oracle.
- **Re-implement the CAM-6 Forth environment**, as Mitch's Forth was done here: the original
  Toffoli–Margolus CAM-6 Forth vocabulary (rule definitions, plane and table words, the
  run/step/display controls), rebuilt on Mitch's PDP-7 Forth and driving the CAM6 device. Don's
  CAM6 simulator (`CAM6/javascript/CAM6.js`) is the reference: its rules are JavaScript (the
  `jsforth.js` beside it was never used), and the Forth versions must produce the same tables. The
  cells show on the raster display's 8-bit color map and on MicropolisCore's `tile-renderer`,
  SimCity's tile engine, as a PDP-7 display device
  ([DESIGN.md, CAM on the PDP-7](DESIGN.md#cam-on-the-pdp-7-a-cam-off)).

- **Skewmorphic lineprinter viewer (student project).** Link each authoritative line in the
  1972 transcription to one or more rectangles on its original A3 scan, then make the listing
  and page view navigate each other. Keep OCR's job geometric, not editorial: retain cheap OCR
  token boxes, fuzzy-match their noisy text to the corrected transcription using page, sequence,
  address and octal anchors, and store normalized rectangles. The transcription stays the source
  of truth; low OCR confidence must not rewrite it. Pipeline notes and assets:
  [listing scan archive](../../characters/heinz-lemke/sources/pixie-assembler-listing-1972/README.md).
- **Raster, in order** ([DESIGN.md, Raster](DESIGN.md#raster-a-vanilla-virtual-video-display-and-a-cell-renderer)):
  1. the framebuffer device: descriptor with byte-pointer base, width, height, colbytes,
     rowbytes, flips, monochrome / indexed / RGB, color map in core; a canvas beside the tube;
  2. Forth `fb!`, `pixel!`, `pixel@`, `cmap!`; a Life cartridge on a 256² monochrome screen in
     bank 0;
  3. the cell renderer device: cells through a color map into the framebuffer, with color-map
     animation; then tiles, a picture per state (and per neighbor pattern), animated too;
  4. the CAM6 device and the CAM-off against PDP-7 assembly;
  5. RGB planes in banks 1–3, after `far@`;
  6. sprites.
- **Check the Apple ][ column** of that comparison against the 1978 Apple ][ Reference Manual.

- **Scenes in cartridges**: 3D models of the machine, room and input devices, plus Sims 1
  characters animated by VitaMoo and driven by device events. Heinz with PIXIE, Ken and dmr with
  UNIX, Mitch with FORTH. Shared device models come from a library cartridge, chosen by the
  machine configuration, and the virtual devices are moved by real input or by demo playback
  ([CARTRIDGES.md §6a](CARTRIDGES.md#6a-scenes-the-machine-the-room-and-the-people-at-it)).
- **The cabinet as a Snap! library.** Blocks to load a cartridge, step and run, peek and poke
  core, type at the teletype, and draw the 340's segments on the stage; hat blocks on halts and
  pen hits. A Snap! script can also be a native CPU (below). Show seed:
  [snap-logo-brian-jens](../../repo-shows/snap-logo-brian-jens/README.md), with Micropolis and
  CAM6 as the other two engines.
- **Cabinets and front panels for the wrapped engines**: CAM-6, Micropolis, the Turing machine
  and Minsky's UTM, the MFM's snap-together T2-style tiles, von Neumann's 29 states on a
  split-flap station board (a tile-engine specialization with photographic flap tiles). Every control is
  bound to real state ([PORTRAIT.md](PORTRAIT.md#cabinets-for-machines-that-never-had-one)).
- **The PDP-7 operator console, and a null job to light it.** The console has no lights register
  for programs to write: its lamps show the machine's registers live (AC, MB, MA, PC, MQ with the
  EAE, link, PIE, RUN, the FETCH/DEFER/EXECUTE/BREAK states, SINGLE STEP, SINGLE INST, REPEAT,
  TRAP, EXTEND, POWER), and programs read the eighteen ACCUMULATOR switches with OAS or LAS, an
  operate-class microinstruction, not an IOT (Table 28 of the
  [User Handbook](reference/F-75_PDP-7userHbk_Jun65.pdf), Figure 36; the indicator panel's
  device lamps are Table 29, Figure 37). So a null job just keeps its pattern in AC.
  1. **Null job.** Ric Werme's Stanford NULL job at 18 bits: rotate right, complement bit 0 when
     the bit rotated into bit 1 is clear, delay, repeat. Decide whether the link joins the ring
     (RAR rotates 19 bits) or stays out (CLL first), and run both to compare the periods.
  2. **In the shared keyboard wait.** Move `getc` into `tapes/lib/` (HILO and LANDER each have
     their own copy now; HILO's also steps its random seed) and step the pattern while KSF
     waits, with an ISZ delay so it changes at a visible rate at 1.75 µs a cycle. The AC is
     free while waiting; the key goes in AC only after KRB.
  3. **Console model.** Expose MB, MA, IR and the major state from `Pdp7Cpu` alongside `ac`,
     `link`, `pc` and `switches`, and keys for START, STOP, CONTINUE, EXAMINE (NEXT), DEPOSIT
     (NEXT), READ-IN, SINGLE STEP, SINGLE INST and REPEAT with the SPEED controls.
  4. **Canvas 2D panel.** Draw the console from Figure 36, period photographs, and the ICM's photos
     of sn 129 ([Boeing's PDP-7a](https://icm.museum/blog/?p=352); it is a PDP-7A, so check its
     panel against the 1965 handbook's); lamps with
     persistence (average each lamp over the frame, so a running machine glows at duty-cycle
     brightness instead of flickering); switches and keys bound to the console model; lazy-loaded
     like the other panels.
- **tiny-mabell, tiny-tip and tiny-arpa.** A Hayes modem for any serial port, a phone exchange
  with a number directory on tiny-titan's server, a Terminal IMP with `@` commands, and a
  `HOSTS.TXT` host table. First call: Don's 1986 Apple ][ H19 terminal dials the PDP-7 UNIX in the
  same page, then MIT-MC's ITS ([TINY-ARPA.md](TINY-ARPA.md)).
- **tiny-titan's `type` service**: deliver a Forth (or any) file by typing it into the teletype at
  a fast, configurable rate, waiting for ` ok` per line, errors returned. The live-coding path into
  a running Forth without rebuilding the image ([TINY-TITAN.md](TINY-TITAN.md)).
- **Power switches on every device**, and **Minsky's Ultimate Machine** as the first device that
  uses one: switch it on and it switches itself off. **Done:** `power` and `offIot` on `Device`;
  the `Cabinet` skips unpowered devices' ticks, interrupts and IOTs; `setPower` resets on the way
  on; [ultimate.ts](src/plugins/ultimate.ts), device 56
  ([TURING-ENGINE.md](TURING-ENGINE.md#the-ultimate-machine),
  [PORTRAIT.md](PORTRAIT.md#minskys-ultimate-machine)). Still to do: the front panel.
- **The Turing engine.** **Done:** a co-processor in shared core, device 54, with host or engine
  paging of an unbounded tape; `TuringCpu` as a stand-alone cabinet; TM-Forth; Minsky's UTM and
  all of Cherniak's PCOMP machines; a PDP-7 paging driver
  ([TURING-ENGINE.md](TURING-ENGINE.md)). Still to do: spill the tape to RB09, DECtape and paper
  tape from the driver; guard bands; the TM vocabulary in the PDP-7 Forth; the glass-case panel
  ([PORTRAIT.md](PORTRAIT.md#turing-machine-and-minskys-universal-machine)).
- **Several processors per cabinet.** CPUs are devices: the 340 already is a processor running
  off shared core. Add a `Processor` interface shared by the PDP-7 and the 340, and a list of
  processors the `Cabinet` ticks beside its devices, so CAM-6, a Turing engine, raster layers and
  tile/sprite engines can sit on one backplane, each with its own PC, trace and source maps
  ([ARCHITECTURE-AND-LINEAGE.md](ARCHITECTURE-AND-LINEAGE.md#cpus-are-devices)).
- **A new CAM engine, on CAM-8's machine model** (stub). Margolus's CAM-8
  ([summary](../../characters/norman-margolus/sources/cam8.md)) replaces fixed neighborhoods with
  bit-fields kicked across space and 16-bit lookup events, behind a small machine language that runs
  unchanged on any number of modules, or none. Plan to fill in:
  - **Core model**: an N-dimensional periodic space, bit-fields as typed arrays, kicks as index
    offsets (CAM-8's scan-offset trick, no copying), lookup events, event counters, step programs.
  - **CAM-6 as a library** over it: Moore, von Neumann and Margolus neighborhoods, echo and heat,
    as Margolus did on CAM-8. CAM6.js's tables and the CelLab rules must run bit for bit.
  - **Zero-module scalability**: one step program on plain JS, on workers splitting space into
    modules with halos (the generalized gutter), and on the GPU (lookups and kicks as shaders).
  - **The cabinet device**: IOTs for the machine language (load table, kick, run, read counters),
    so PDP-7 Forth drives it; the CAM-off against plain PDP-7 assembly.
  - **First test**: the paper's Figure 8 HPP gas, then DLA, then Critters running backward.

  Related: [DESIGN.md, CAM-off](DESIGN.md#cam-on-the-pdp-7-a-cam-off) ·
  [CARTRIDGES.md §5](CARTRIDGES.md#5-the-cellular-automata-machine-as-cartridges) ·
  [engine wrappers](ARCHITECTURE-AND-LINEAGE.md) ·
  [PORTRAIT.md, CAM-6 cabinet](PORTRAIT.md#cabinets-for-machines-that-never-had-one) ·
  [CAM6.js](https://github.com/SimHacker/CAM6/blob/master/javascript/CAM6.js) ·
  [CAM6 engine techniques](../../characters/don-hopkins/sources/cam6-simulator-wiki/engine-techniques.md) ·
  moollm's [CAM Construction Set](https://github.com/SimHacker/moollm/blob/main/designs/cellular-automata/cam-construction-set.md),
  [schedulers](https://github.com/SimHacker/moollm/blob/main/designs/cellular-automata/schedulers.md),
  [turn tables](https://github.com/SimHacker/moollm/blob/main/designs/cellular-automata/turn-tables.md),
  [CAM6](https://github.com/SimHacker/moollm/blob/main/designs/cellular-automata/cam6-cellular-automata-machine.md) ·
  [CelLab rules](../../characters/rudy-rucker/sources/cellab-celdoc/README.md) ·
  [the CAM book](../../characters/norman-margolus/sources/README.md) ·
  [Snap! show](../../repo-shows/snap-logo-brian-jens/README.md).
- **Engine wrappers**: CPUs and devices around existing TypeScript libraries: CAM-6, Micropolis,
  the Turing machine with Minsky's UTM, the Movable Feast Machine, von Neumann's 29-state CA
  ([ARCHITECTURE-AND-LINEAGE.md](ARCHITECTURE-AND-LINEAGE.md)). CAM-6 first, since the
  CAM-off needs it.
- **A native CPU**: a TypeScript app as the CPU plugin, driving devices through their own APIs
  with no instruction set ([ARCHITECTURE-AND-LINEAGE.md](ARCHITECTURE-AND-LINEAGE.md)). The first
  one could be the CAM-off's JavaScript leg, or a 340 drawing app.
- **Zero or more source maps per image, picked in the dev tools.** *Step one done (7 Oct):* maps
  carry `meta` (id, label, kind, dialect, origin, scanUrl) and lines carry file, line and scan
  page; a program's `sources()` returns several, and the memory panel picks one at a time. SYMELEC
  offers the 1972 listing, the Cambridge source and the as7 translation, with a link from the PC or
  focused line to its scan page; the code view disassembles as7 when the as7 map is shown. The
  scan map is done too: every line knows its rectangles on the page, and the source view shows the
  line outlined on a strip of the scan
  ([pixie listing README](../../characters/heinz-lemke/sources/pixie-assembler-listing-1972/README.md#geometric-source-map-scanmap)).
  Next: the other direction (click the paper, find the line), RSPPIX as a program, then
  several at once, and the span/link model below. The model is
  [DESIGN.md, Source maps as transclusion](DESIGN.md#source-maps-as-transclusion-layers-spans-links).
  One image can have several
  maps over the same words. SYMELEC and RSPPIX already have two each, the 1972 Cambridge source
  and its generated as7 translation, which assemble to the same octal (`src/asm/cambridge-as7.ts`).
  Let the memory panel, trace and debugger show none, one, or several side by side. That covers:
  - parallel dialects of one program;
  - stacked layers, e.g. Forth or a higher-level language over the intermediate as7 it emits
    over the octal, with a click going down a layer
    ([DESIGN.md, The layers, shown](DESIGN.md#cam-on-the-pdp-7-a-cam-off));
  - **vertical literacy**: a map from addresses to sections of a markup document that explains
    the code and its design, so a routine's words carry their prose as well as their source. It's
    literate programming turned sideways: you walk the memory, and the source and the documentation
    are transcluded in at each location.

  The general idea: a linked image, one module or many, is an address space. Code and
  documentation are transcluded into it through source maps of many kinds and depths, all the
  way back to the originals:
  - source lines in any dialect, and the intermediate code a compiler emitted;
  - sections of Markdown design docs;
  - rectangles on scans: the printed lines of a lineprinter listing (see the skeuomorphic
    lineprinter viewer below), handwritten notes, typewritten papers;
  - regions of PDFs, scanned or typeset.

  A map can point at another map: an address goes to an as7 line, that line to its Cambridge
  line, and that to a rectangle on Heinz's A3 page. The live programming environment doesn't own
  any of these formats. It brings them together by transcluding each one into core addresses.

  A link between layers is many-to-many, between spans, not one line to one line. Each layer
  keeps its own spans. Cases it must represent:
  - **one to many**, a split: one Cambridge line becomes several as7 lines, or one Forth word
    compiles to many cells;
  - **many to one**, coalescing: several source lines make one word, as with a label line and the
    line under it, or a long expression continued over several lines;
  - **interleaved**: an optimizer's or translator's spans cross over each other;
  - **broken spans**: one logical line split across a page break of the scan, a routine that
    starts on page 113 and ends on 114, a doc section in two places;
  - **generated with no source**: literal pools, variables, alias labels, padding.
- **Attention overlays** per memory word: last read, write and execute by the PDP-7, the 340
  and Forth's IP (010), with counts ([DRAWING-CONSTRAINTS.md §4](DRAWING-CONSTRAINTS.md#4-attention-overlays-could)).
- **Use the 32K.** The CPU has it; Forth needs `far@`, `far!` and bank moves, and CONFIG a
  memory size ([GUIDE-PDP7](reference/GUIDE-PDP7.md#memory-beyond-8k)). PIXIE's rings in upper
  banks ([DRAWING-CONSTRAINTS.md §6](DRAWING-CONSTRAINTS.md#6-extended-memory-could)).
- **Verify Supnik's "upside down and backward" PDP-4 loader** (Architectural Evolution, p. 10):
  how the loader read the tape reversed. A frame is 8 holes; at about 300 frames a second there
  are a few hundred instructions between frames, plenty to reverse bits, but read the source.
- **How PIXIE uses names as `JMS` words.** A name is `JMS` (100000) plus an address, so it is a
  pointer you can also execute, and NIL is `JMS 0`. Find the places PIXIE indirects or `XCT`s
  through one, and compare with Mitch's Forth, whose thread cells are instructions run by
  `xct i 010`. Add the answer to [GUIDE-RINGS](reference/GUIDE-RINGS.md#names-are-jms-words).
- **Mark Weiser / Severe Tire Damage** source page: the 1995 Computer Chronicles band segment
  (4:00–7:27), std.org setlists, footage, people.

## Won't

- **Replace the instruction editor.** It stays, as the low-level way to poke 340 words live; the
  drawing editor sits beside it.

↑ [README](README.md) · [ROADMAP](ROADMAP.md) · [DESIGN](DESIGN.md)
