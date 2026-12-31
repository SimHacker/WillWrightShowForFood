# Roadmap: what the bench needs next, in order

Everything designed in the 2026-10-02 session with Heinz's feedback in hand, sorted and
deduplicated, and the November 2026 plans for the tools, Forth hardware and 340-Windows (rows 19
to 25). Where a design already has a home it is linked, not repeated:
[TAGS-AND-PIES.md](TAGS-AND-PIES.md) owns the tag word, focus and pies;
[TINY-ITS.md](TINY-ITS.md) owns the command language; [TRACKING.md](TRACKING.md) owns the
1972 tracking machinery. This file owns the order, and the designs that had no home.

## Order of work

| # | What | Why first | Section |
|---|---|---|---|
| 1 | Pen interpolation | Heinz's first complaint; cause measured, fix proven | [§1](#1-tracking-the-pen-is-sampled-once-per-browser-frame) |
| 2 | Display knobs in CONFIG | Heinz's second; half done | [§2](#2-contrast-display-knobs-in-config) |
| 3 | Tooltip hold and fade | small, felt on every hover | [§3](#3-tooltips-titles-and-tips) |
| 4 | Answers to Heinz's other points | owed | [§4](#4-heinzs-seven-points) |
| 5 | Forth `wait` and `say"` | Forth programs that draw while they speak | [§5](#5-forth-that-draws-and-speaks) |
| 6 | Round screen | the 25 cm question, historically framed | [§6](#6-round-screen) |
| 7 | The UI driver, on tiny-bus; tests become driver scripts | everything below drives the bench through it | [§8](#8-driving-the-ui) |
| 8 | The Engelbart Cursor Party: several pens, several users, the LP370 test as the demo | promised in DESIGN.md; the first multi-pen script | [§7](#7-several-pens-the-engelbart-cursor-party) |
| 9 | One transport, and a demo library | demos, sessions, the PC and macros share one set of controls | [§11](#11-one-transport-and-a-demo-library) |
| 10 | Tags, focus, the first pie (Target/Pie/Slice/Item, NeWS 1.1 skin, callbacks, tiny-cursor, in HyperTIES) | [TAGS-AND-PIES §12](TAGS-AND-PIES.md#12-order-of-work) steps 2–7 | [§9](#9-the-first-pie-target-pie-slice-item-in-a-news-11-skin) |
| 11 | Info goes upstairs: the definition window | PIXIE embedded in HyperTIES, the showcase | [§10](#10-info-goes-upstairs-the-definition-window) |
| 12 | The Engelbart mouse and chorded keyset | the simulated pair is built, on four machines; next from bare hands, then digital twins of Don's pair | [§12](#12-the-engelbart-mouse-and-chorded-keyset) |
| 13 | Emulation mash-ups: virtual devices on machines they were never built for | the keyset and the glove, on the PDP-7 and the Apple ][ | [§13](#13-emulation-mash-ups) |
| 14 | The big dive | TAGS-AND-PIES §12 steps 8–10, mostly MicropolisCore | — |
| 15 | DUEL from tape to source, proven by round trip | a showpiece, not a blocker: DUEL already runs and explains its halt | [§15](#15-duel-from-tape-to-source) |
| 16 | Forth turtle with a 340 and a PIXIE back end; Forth symbols as subpictures; drag a vertex on the tube | Forth drawings PIXIE can edit; needs serve-back and the element decode | [DESIGN.md](DESIGN.md#the-application-layer-packagespixie-separate-module) |
| 17 | Cartridges as files: build cache, `parents` and mixins, eggs, live decode, GitHub commits and PRs, CI | many programs from one Forth; edits that end up deployed | [CARTRIDGES.md](CARTRIDGES.md#8-order-of-work) |
| 18 | Turtle programming by demonstration, after CADroid's `?[ ][ ]` | drag and key the turtle, get Forth; loops and branches by acting out the first pass | [§16](#16-programming-the-turtle-by-demonstration) |
| 19 | The assembler core: MIDAS macros, relocations, a linker across dialects, the 340 as a front end, source maps with columns and tiers | every tool below shares it | [ASSEMBLERS.md, Next](ASSEMBLERS.md#next) |
| 20 | Don's Apple ][ Forth, decompiled back to source with a 6502 macro assembler | the source is lost; only the saved image survives | [Apple2Forth: getting the source back](../../characters/don-hopkins/artifacts/Apple2Forth/README.md#plan-getting-the-source-back) |
| 21 | 340-Windows: views of a machine's memory, drawn by your own 340, local first, then over tiny-titan | remote displays, shared screens, embedded apps | [340-WINDOWS.md, order of work](340-WINDOWS.md#what-is-built-and-the-order-of-work) |
| 22 | Color on the 340: a style extension to the tag word, Forth `COLOR`, a drawing program where switching pens switches color | needs the tag word from row 10; the default stays green | [TAGS-AND-PIES.md, style](TAGS-AND-PIES.md#style-color-and-intensity-planned) |
| 23 | The Korz IDE from the Onward! 2014 paper: slot views, objects as projections, navigation by dimension, the why browser | the inspector is read-only today | [KORZ-INSPECT.md, the Korz IDE](KORZ-INSPECT.md#the-korz-ide-in-the-paper-and-what-it-takes-here) |
| 24 | Mitch's metacompiler in TypeScript on Korz; a Forth CPU device for the display terminal | after the linker (row 19) | [ASSEMBLERS.md, the metacompiler](ASSEMBLERS.md#mitchs-metacompiler-in-typescript-on-korz) |
| 25 | Other Forth hardware: a Novix NC4016 running cmForth, a GA144 running arrayForth | after the Forth device is stable | [FORTH-DEVICE.md, other Forth hardware](FORTH-DEVICE.md#other-forth-hardware) |
| 26 | A Micropolis CPU: the C++ WebAssembly engine as the oracle, a TypeScript engine, then Korz interpret, resolve and compile rungs; every phase a slot to watch, swap or extend; Chaim's reverse diagrams live on it, and more | SimCity opened all the way, as Alan Kay asked of software; the same rungs the PDP-7 and Apple have | [§17](#17-a-micropolis-cpu) |
| 27 | neoPSIBER: the outliner grows into PSIBER's successor, with window modes (outline, tiled, overlapping, tabbed, zooming, pie menus) and views that persist, can be shared, and interpolate; Noticias as a NeWS CPU beside the Micropolis one | the outline and the pinned toolbar are the start of it already; every CPU's state is nodes | [§18](#18-neopsiber-the-outline-grows-into-psiber) |
| 28 | Korz Prime: warm-up runs from recorded, scripted or generated input; a profile from them; overlays of Korz slots made from it ahead of time, checked into git, reviewed, and replayed in lockstep in CI | the emulator stays deterministic and the inference runs afterwards, offline; files in git join them. The debug dump is built and is the profile's format | [KORZ-PRIME.md, order of work](KORZ-PRIME.md#order-of-work); [KORZ-DUMP.md](KORZ-DUMP.md) |
| 29 | SimCityNet on the floor: SimCity for X11's Tcl modernized, the virtual network, shards on the server, the splash and the floor, then lockstep Micropolis and Soul City's characters | the walk-up demo of InterCHI '93, as a link anyone can click | [SIMCITYNET.md](SIMCITYNET.md#the-order-of-work) |
| 30 | Every SimCity, on the machine it shipped for: DOS on the IBM PC first, then the original Macintosh on a 68000 emulator, then the Amiga and the Atari ST | the definitive collection: each version as it played, beside Micropolis, SimCity HyperLook and SimCityNet | [§19](#19-every-simcity-on-the-machine-it-shipped-for) |

Odds and ends are in [§14](#14-small-items).

## 1. Tracking: the pen is sampled once per browser frame

Heinz: *"Press on the cross and drag slowly; too fast and the cross is left behind"
wasn't much of a problem in 1969!* He is right, and it is our bug, not 1972's.

**Measured** (a throwaway script against `dist/`):

- A SYMELEC refresh frame is about 201 machine cycles, so the 340 redraws the picture
  about 47 times in one 60 Hz browser frame at 1× (about 9,500 cycles).
- The applet calls `pen.point(x, y)` once per pointer event, so for all 47 refreshes
  the pen sits still, then jumps.
- PIXIE's `SRAST` net reacquires up to about 16 units per jump. At 32 units or more per
  browser frame (about 28 cm/s on a 15 cm tube) the cross is lost. A 1969 pen was
  sampled by every refresh, so it never jumped.

**Fix:** slice each frame's cycles and move the pen along the path from the last
position to the new one, so every refresh sees a small step.

| units per browser frame | 1 slice (today) | 8 slices | 32 slices |
|---|---|---|---|
| 32 | lost | follows | follows |
| 64 | lost | follows | follows |
| 128 | lost | follows | follows |
| 256 (about 225 cm/s) | lost | lost | follows |

- In `runMachine`, split the cycles into slices and call `pen.point` with the
  interpolated position before each slice.
- Use `PointerEvent.getCoalescedEvents()`, so the path is the real path, not a chord.
- Recording and replay store the same path, so a replay tracks the same way.
- Then: drop "drag slowly" from [cabinet-symelec.md](../../apps/ties/examples/pixie/articles/cabinet-symelec.md)
  and [lp370.ts](src/lp370.ts); fix TRACKING.md's "period-correct maximum drag speed",
  which was really our sampling rate; add a fast-drag test to `cabinet.test.ts`.

**Accept:** a test drags 128 units per 9,500 cycles and the cross follows; the
existing "lose" test still loses when the pen jumps with no path.

## 2. Contrast: display knobs in CONFIG

Heinz: contrast is low and reading the buttons takes concentration. The floor and
gamma lift in 57afbf7b helped, but the four numbers in `PHOSPHOR` are hard-coded.

- A **Display** section in CONFIG, beside Teletype: brightness, contrast, gamma, floor
  sliders, each with a reset, stored with `store()` like the other settings.
- A "high contrast" preset for reading, next to the period look.

## 3. Tooltips, titles and tips

**Hold and fade.** Switch to a new tip at once; hold it about 1–1.5 s after the last
switch (today 300 ms); then fade over about 150 ms. A pen sweeping across strokes
then shows one steady caption instead of flicker.

**Two channels, two switches.** A tag's **title** is its name and its **tip** is the
body (tag records: [TAGS-AND-PIES §1](TAGS-AND-PIES.md#1-the-tag-word-dtg)).

| Titles | Tips | Hover shows |
|---|---|---|
| off | off | nothing |
| on | off | a title chip |
| off | on | the tooltip |
| on | on | the title in large bold upper case, then the tooltip |

Self-voicing (browser speech for users without a screen reader) is a third switch, so
it never talks over a screen reader.

**Tabs and pins** (after the pie; webtop owns the windows):

- Each frame's distinct titles form a tab strip, a live table of contents. Hovering a
  tab lights that object's strokes; opening it shows its tip in a window beside it, as
  gwern.net popups do.
- The pushpin follows OPEN LOOK exactly: pressed in only while the pointer is over
  it with the button down, popping back out if you drag off; release over it commits;
  a second press pulls it out and closes the window.

## 4. Heinz's seven points

| # | Heinz | Answer | Work |
|---|---|---|---|
| 1 | tracking is slow | our sampling, not 1969 | §1 |
| 2 | contrast is low | half fixed | §2 |
| 3 | 15 cm window, not 25 cm | the tube can be dragged larger; a true-size button needs the screen's pixels per cm | §6 |
| 4 | what do the 17 switches do? | the console's ACCUMULATOR switches, read by `OAS`/`LAS`. SYMELEC never reads them; DUEL's players fly with them | label them per tape, and say so on SYMELEC's page |
| 5 | a line printout of the house | 🖨️ opens the tube as SVG in a new tab, with DJS subpictures as groups; `toYaml` gives the display list as text | add YAML and PNG to the button, and tell him |
| 6 | the RSP data of his Bayesian network | PIXIE exchange, [TAGS-AND-PIES §7](TAGS-AND-PIES.md#7-pixie-as-the-exchange-format) | walk the structure from core, export as YAML and `encodeTransfer`; a "save structure" button |
| 7 | a lit line catches the cross | authentic 1972 behavior, and he agrees he'd now program it differently | none; it stays, documented in TRACKING.md |

## 5. Forth that draws and speaks

The turtle in [turtle.fs](tapes/pdp7forth/turtle.fs) already draws. Two words let it draw
at a set pace and speak:

- **`wait ( n -- )`**: let the 340 refresh for n sixtieths of a second before the next
  stroke, timed in machine cycles from the clock, so a drawing unfolds at a pace you
  can watch and a recording replays the same.
- **`say" text"`**: speak text. The PDP-7 sends it through a cabinet IOT (or a teletype
  escape), and the applet hands it to `speechSynthesis`. Speech blocks the next `say"`
  until done, so `say"` and `wait` pace each other.

```forth
say" a square"  4 0 do 200 fd 30 wait 90 rt loop
say" and a star" 5 0 do 300 fd 30 wait 144 rt loop
```

Later, with tags, `title"` announces what is drawn and `talk` makes `fd` and `rt`
announce each move ([TAGS-AND-PIES §1](TAGS-AND-PIES.md#in-forth)).

**To do: turtle shapes, as in Logo's `SETSHAPE`.** `hideturtle` and `showturtle` (`ht`, `st`)
are already in turtle.fs; the turtle itself is a fixed triangle built by `redraw`. Let it wear
any symbol drawn with the turtle:

```forth
shape: bug  4 0 do 10 fd 90 rt loop  5 fd 8 lt 6 fd  ;shape
bug wear   200 fd   90 rt   200 fd
```

- `shape: … ;shape` records the moves into a shape (the emitter seam,
  [DESIGN.md](DESIGN.md#the-application-layer-packagespixie-separate-module)), as relative
  steps, so it draws wherever the turtle is. It is the same thing as a tile or a symbol.
- `wear ( shape -- )` makes the turtle draw as that shape, rotated to the heading. The 340
  can't rotate a subroutine, so we rotate its words ourselves:
  - **The ideal shape** is kept unrotated, as absolute points in the turtle's 1/64-pixel fixed
    point, never as 340 words.
  - **One reserved subroutine** of fixed length, called by a `DJS` from the turtle's spot in the
    display list. A heading change rotates the ideal points with `sin`/`cos`, rounds each to a
    pixel, and pokes the differences into the subroutine as vector words. The call site never
    changes; only the words behind it do.
  - **Rounding never drifts.** Deltas come from rounded absolute points, not rotated deltas, so a
    closed shape stays closed at every heading.
  - **It always fits.** `shape:` refuses a step longer than 127 pixels end to end, so no rotation
    pushes either axis past a vector word's 127, and a shape of n steps always takes exactly n
    words. A shorter one pads with dark zero-length words, so the slot never moves.
  - **Or precompute.** For a shape worn often, rotate it once into 24 subroutines, a 15° step
    each, and turning only rewrites the `DJS` target: one word per turn, more core.

  The same transform is the edit tools' rotate and scale, and works for tiles and symbols.

**To do: `atan2` and `towards`.** turtle.fs has `sin` and `cos` from a 91-entry table, whole
degrees, scaled by 16384, and no inverse. Rotating a shape doesn't need one; aiming does:
Logo's `towards`, a turtle that follows the pen, a shape whose heading comes from a drag,
DUEL-style ships steered at a target.

- `atan2 ( dy dx -- degrees )` by binary search on the same `sines` table: fold into the first
  octant by swapping and negating, so the ratio is at most 1; scale it to 16384 with `*/`;
  search the 46 entries for 0–45°; then unfold. About six comparisons, whole degrees like `sin`,
  and no new table.
- `towards ( x y -- degrees )` and `distance ( x y -- n )`. `distance` needs a square root:
  Newton's method on integers in a few steps, or `dx cos + dy sin` once the angle is known,
  which needs no root at all.
- Heading 0 is up and turns are clockwise, as in Logo, so `atan2`'s answer is fed `dx dy` in
  that order to match.

**To do: many turtles, as sprites, and a Forth Spacewar.** Once a turtle can wear a shape, several
can share the screen:

- **A sprite is a record**: x, y, heading, velocity, a shape, and a reserved slot in the display
  list holding two POINT words and the shape's rotated vector words. The display list is a run of
  `DJS` calls, one per sprite. Moving a sprite pokes its two POINT words; turning rewrites its
  vector words, or picks one of 24 precomputed rotations by rewriting the `DJS` target.
- **`turtle ( n -- )`** selects which sprite `fd`, `rt`, `wear` and friends act on, so every
  existing turtle word drives any sprite, and one turtle drawing lines is just sprite 0 with its
  pen down.
- **A game loop in Forth**, paced by the clock (`wait`, §5): read controls, move, test hits with
  `distance`, aim with `towards`, redraw by poking. Thrust adds `cos`/`sin` of the heading to the
  velocity; a star at the center pulls with `atan2` and `distance`.
- **Controls**: the console switches, as DUEL reads them, so the same `keys` table, the keyboard
  and two game controllers (§14) fly both ships.
- **The lineage**, credited on the page: Spacewar! on the PDP-1 (1962), DUEL on Cambridge's PDP-7
  (1968, already in this cabinet, from the tape), and this one in Mitch's Forth, 2026, with ships
  anyone can redraw with the turtle.

**To do: diffusion-limited aggregation, with turtles as the walkers.** Witten and Sander's DLA
(1981): walkers wander at random until they touch the cluster, then stick, and a branching
coral grows from a seed. On the 340 it is a demo for the tube and the slow phosphor.

- **The walkers are sprites**, each wearing a small shape and wandering by `random rt 4 fd`, so
  their paths are visible. A few dozen at a time, launched on a circle just outside the cluster and
  dropped if they wander too far, as the classic speedups do.
- **The cluster is a grid of bits**, 64 by 64 in 128 words of core, for the stuck test, and a
  display list that only grows. A walker that sticks stamps its shape (or a point) into it at
  its spot and is reborn on the launch circle.
- **Color by age.** Intensity steps down as the cluster grows, so the oldest branches are
  brightest and the phosphor shows its history.
- **Forth needs `random`.** Neither the kernel nor turtle.fs has one; HILO counts a seed while it
  waits for a key. A 17-bit linear feedback shift register in a few words of Forth is enough,
  seeded the same way, or from the clock.
- **It is close to a cellular automaton.** The stuck grid is the CA machinery's two-layer cell array, the stamps
  are its tiles, and the same rule-cartridge shape holds it.

**Memory: Forth already has all of it.** The FORTH cartridge runs with 8K, every word a PDP-7
without the memory extension can address (13-bit addresses, `ADDR = 0o17777`), and the kernel
uses it all: its literal pool grows down from 20000. After the prelude and turtle load,
measured 3 Oct, 4,455 words are free between the dictionary (7175) and the pool (17744), and the
display list is a fixed 1,024 words at 1260. Budget for sprites:

- Pre-rotated, 24 rotations of an n-step shape is 24n words: a 12-step ship is 288 per ship.
  Two ships, torpedoes and a star fit with room for the game.
- Dynamic rotation, scale and intensity keep one copy (n ideal points, 2n words) and one live
  slot per sprite, so twenty sprites cost less than one pre-rotated ship.
- More than 8K means the Type 148 memory extension: extend mode, 15-bit addresses, banks of 8K.
  The CPU emulates it now, and [xmem.fs](tapes/pdp7forth/xmem.fs) gives Forth `X@`, `X!` and
  block copies into the high banks; the kernel itself stays in bank 0, and so do display lists,
  since the 340 addresses 13 bits ([FORTH-HIGH-MEMORY.md](FORTH-HIGH-MEMORY.md)).

**Order: pre-rotated first, then live transforms.** Start with the 24 precomputed rotations,
which only rewrite a `DJS` target per turn. Then dynamic, about the sprite's center: one rotate
and scale pass over the ideal points, `x' = (x cos − y sin) * s`, the same `*/` the turtle uses,
re-encoded into the slot. Scale up to the 127 limit per step, refused past it. Intensity is a
PARAM word at the head of the slot (`intensity`, 0–7, the 340's own eight levels), so fading,
flashing and a hit's flare are one poke, no recompile.

**And on the slow phosphor.** A spinning, growing ship leaves its own trail on a P7 tube, the
fast blue flash fading into the long yellow-green: the phosphor rendering of DESIGN.md order of
work item 6, the dual-phosphor simulation. Intensity steps show up as the trail's brightness, so an
explosion is a few frames of rising intensity and scale, followed by the phosphor's decay.
- `shapes` lists them; `triangle wear` puts the old turtle back.
- With the round screen and tags, a worn shape can carry a title, so pointing at the turtle
  says what it is.

## 6. Round screen

The 340's tube is round, about 10 inches across, with the square drawing area inside.

- A **round screen** mode draws a circular bezel with the 1:1 square inscribed, in
  the real proportions.
- Drag the rim to change the radius; the square always stays 1:1 inside it.
- A **true size** setting: calibrate once (hold a credit card to the screen), then the
  tube shows at 25 cm, Heinz's point 3.

## 7. Several pens: the Engelbart Cursor Party

A multi-user click and drag demo. In 1968 Engelbart and Bill Paxton shared one NLS
screen from two cities, each with a cursor (Engelbart's a bug, Paxton's a dot). The
cabinet's 340 takes any number of pens, so it can do the same on 1964 hardware.

**What is built.** The 340 takes a list of pens, all sharing the one LPHIT flag, as
on the real hardware. IDPN (device 011, a cabinet extension) reports which pen fired
([DESIGN.md](DESIGN.md), IOT table). Pens have colors (`PEN_COLORS`, pen 0 amber).
The applet drives one pen from one pointer (`pressedId`).

**Who holds a pen.**

- **Every pointer is a pen.** Each `pointerId` (mouse, each finger, each stylus) gets
  its own `LightPen`, colored and labeled, created on press and kept while it
  hovers. Two hands on a touch screen are two pens.
- **Every user is a pen.** A watcher on another node ([DESIGN.md](DESIGN.md),
  watchers and pens) sends pen events over tiny-its; the host adds a pen for them.
  Who may hold a pen is the host's choice: watch only, one pen, or open to all.
- **Every script is a pen.** A driver script (§8) takes `pen: n`, so a test or demo can
  play several users at once, and a recording stores which pen did what.
- **Each pen is a vehicle** ([TAGS-AND-PIES §8](TAGS-AND-PIES.md#8-cursors-are-vehicles)):
  a cursor in its color with its owner's name, and its own coverage and hit feedback.

**The demo.** It runs on the LP370 diagnostic:

- Upgrade the LP370 program so each hit is drawn in the color of the pen that made
  it (read with IDPN), with a per-pen hit count; stock LP370 still runs unchanged.
- A demo with three scripted users at once. One drags the box corner, one sweeps
  the lines, one holds still on a dot, so you see three trackers and three colors
  sharing one flag, and where 1964's single flag makes them collide.
- Then the Engelbart tributes from DESIGN.md: two pens drag two corners of one
  rectangle; two pies open at once; up to eight pens.
- **With the AM radio** ([AM-RADIO.md](AM-RADIO.md)): each user's pen changes what the
  program does, and the program's loops are audible on the radio, so collisions between
  pens can be heard as well as seen.

**Tests are multi-pen scripts.** The light pen tests move onto the driver (§8): find the
box, `dragAlong` it with pen 1 while pen 2 taps a line, and assert on the
`cabinet.pen.hit` events, each with its pen number. The same script, with a caption
per step, is the demo; the same script, recorded, is the replay.

- Stock programs are unaffected: they never issue IDPN, and the first pen is pen 0.

**Accept:** two scripted pens on LP370 produce hits tagged with the right pen numbers;
two fingers on a touch screen drive two pens; a remote watcher's pen shows up in its
own color on the host and in the recording.

## 8. Driving the UI

Anything tiny-its can do, a pie menu can do. One async TypeScript layer finds things
on the tube and works the pen there, so menus, macros, tests, demos, tiny-its and an
LLM all drive the bench the same way: through the input path, as a user.

**The display list is an accessibility DOM.** Segments with their provenance and
tags are a tree of things on the screen, with names, roles and bounds, which is all an
accessibility tree is. So `find` is
[aQuery](https://web.archive.org/web/20180826132551/http://donhopkins.com/mediawiki/index.php/AQuery)
for the 340: selectors over the tree, and actions on what they select, as
[MANIFESTO.md](MANIFESTO.md) traces from Triggers and Prefab. Here we own both the
tree and the input path, so nothing has to be scraped or guessed.

**Find.** `find(pattern)` matches display-list items, from segments and their
provenance (`addr`, `subr`, `block`, `kind`, `ch`, `pen`) and, once tags exist, the
tag's title, id or numeric id:

```ts
type Pattern = {
  id?: string | [number, number];   // tag id or 36-bit numeric id
  title?: string | RegExp;
  kind?: SegmentKind;
  addr?: number | string;           // display address, or "SYMBOL+offset" from the listing
  subr?: number | string;           // DJS subpicture
  text?: string | RegExp;           // characters drawn
};
```

Results are items (strokes grouped by tag, then subpicture, then block) with a bounding
box and their strokes. Symbol names come from the assembler's symbol table.

**Act.**

| call | does |
|---|---|
| `tapOn(item, where)` | pen down and up on the item; `where` is a point along a stroke, a fraction of the box, or "center" |
| `penTo(x, y)` | move the pen without touching |
| `dragAlong(path, duration)` | pen down, follow the path over time, pen up; interpolated as in §1 |
| `key(text)`, `switches(n)` | keyboard and switch register |
| `waitFor(pattern)` | resolve when a match appears on the tube |
| `as(pen, script)` | run calls with pen n, so one script plays several users (§7) |

All of them are `async`, timed in machine cycles like `DemoPlayer` in
[symelec-demo.ts](src/symelec-demo.ts), which this generalizes: its `tap`, `drag`,
`glide` and `tapMenu` become calls on the driver, with `find` replacing hard-coded
coordinates. So a script still works when the picture moves.

**Who calls it.**

- **Pie items:** an advertised action is a driver script ([TAGS-AND-PIES §6](TAGS-AND-PIES.md#6-what-items-can-do)).
  The trust rules there still hold: tape memory can name only input-event macros.
- **tiny-its:** a pie item can send a tiny-its command, and tiny-its can send driver
  calls to a PIXIE VM, so a macro on one node can work the light pen on another
  ([TINY-ITS.md](TINY-ITS.md#macros-handlers-nodes-users)).
- **Tests and demos:** the acceptance tests and the SYMELEC demo move to it. A test
  is a script that navigates the screen and works the inputs, then asserts on events;
  with captions it is a demo, and recorded it is a session (§11).
- **Rides:** a running script is a vehicle ([TAGS-AND-PIES §8](TAGS-AND-PIES.md#8-cursors-are-vehicles)):
  you watch the pen move, and Escape stops it.

**On tiny-bus.** Commands and events ride **tiny-bus**, which lives in tiny-titan
([TINY-TITAN.md](TINY-TITAN.md#tiny-bus-the-backplane-between-machines)). Its shape follows the command bus
in the MicropolisCore repo (`apps/micropolis/src/lib/CommandBus.ts`): commands are
data, every surface dispatches the same ids, and an LLM proposes while a person
approves. The names are our own: `TinyCommand`, `TinyEvent`, `TinyBus`. The city
simulator's name is used under a generous but limited permission, so none of our
classes, ids or wire formats carry it.

- **Commands in.** Driver calls and bench controls register as commands with
  big-endian ids: `cabinet.pen.tap`, `cabinet.pen.drag`,
  `cabinet.key.type`, `cabinet.switches.set`, `cabinet.tape.load`, `cabinet.run.toggle`.
  Pie items, buttons, keys, tiny-its (`source: 'script'`), MCP and LLMs all dispatch
  them, so a pie item is a command id plus args, not a closure.
- **Policy.** Pen, key and switch commands are `reversible`; loading a tape or clearing
  core is `destructive`, so an LLM previews and proposes, and the user approves. Tape
  memory naming only input-event macros (TAGS-AND-PIES §6) becomes: a tag may name only
  `cabinet.pen.*` and `cabinet.key.*` ids.
- **Events out.** The bench reports facts as `TinyEvent`s: `cabinet.pen.hit`,
  `cabinet.picture.changed`, `cabinet.tag.focused`, `cabinet.teletype.printed`,
  stamped with the machine cycle. `waitFor` subscribes to these instead of polling, and
  the recorder writes them as the replay log.
- **Across nodes.** tiny-its forwards commands and events between buses, so a macro on
  one node drives the pen on another, and the same log replays on either.

tiny-bus is ours, small, and stays (the reasoning, a reply to Gabriel's Worse is Better, is in
[TINY-TITAN.md](TINY-TITAN.md#tiny-bus-the-backplane-between-machines)). If the bus in the
MicropolisCore repo is ever lifted into a package, an adapter maps one envelope onto
the other at the edge (TAGS-AND-PIES §12 step 8).

**Accept:** the SYMELEC demo, rewritten on `find` and `dragAlong`, still draws the
same picture; a test finds a lightbutton by symbol name and taps it; and the same tap,
dispatched as `cabinet.pen.tap` from a pie item and from a script, produces the same
`cabinet.pen.hit` event.

## 9. The first pie: Target, Pie, Slice, Item, in a NeWS 1.1 skin

Plan only; nothing here is built yet. We start simple and iterate on the design: the
new slice model with a retro skin first, and fancier fake-3D skins later. HyperTIES
(`apps/ties`) gets it as soon as it works.

**Model.** The cabinet gets a small pie that follows MicropolisCore's
[PIE-MENU-MODEL.md](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/piecraft/PIE-MENU-MODEL.md)
in shape and in names, exactly:

| Layer | In the cabinet |
|---|---|
| **Target** | a surface (the tube, a HyperTIES link, a button); `findPie(event)` picks the pie |
| **Pie** | a fixed list of slices, plus an optional `onshowpie` that may refill them |
| **Slice** | a fixed direction; the slice count (4, 8, 12) is chosen first and does not change when items come and go |
| **Item** | label, optional icon, and a command id with args ([§8](#8-driving-the-ui)), dispatched with `source: 'pie-menu'` |

- **Selection** follows the model's §3: the slice comes from the angle from the center,
  and the item from the distance along the slice. Inside the numb radius nothing is
  selected; there is no outer limit, so moving further out only adds precision.
- **First iteration:** one item per slice, which is exactly the NeWS 1.1 case. An empty
  slice keeps its wedge and selects nothing. Several items per slice, and pull-out
  strips, come in the next iteration without moving any other slice.
- **Advertisers** (TAGS-AND-PIES §6) only fill slices with items. They never see the
  geometry, the skin or the event code. That is the only contract, so the
  cabinet can swap to MicropolisCore's pie and cursor packages, when they exist, with no
  change to any advertiser (TAGS-AND-PIES §12 step 8).
- **Placement policies (later).** A slice, or a whole pie, may carry
  a policy that decides where an incoming item lands: by tag, by kind, by command id
  prefix, by score. Throw an item at the root of a nested pie and it falls through to
  the most fitting submenu, as a room in a map editor takes the exit that matches.
  Advertisers don't see the policy; they offer items and the pie places them.
- **Direct-manipulation editor (later).** Users grab an item and drag it to another
  slice, into a submenu or out to another pie; dragging a submenu onto a slice links
  it there, like kissing two rooms together in a map editor. The edit is a
  `TinyCommand`, so it is undoable, recordable and scriptable, and the result is
  saved as data. Prior art: the ActiveX pie menu editor in the PieMenus repo.
- **Where it lives.** The model, layout and selection are plain TypeScript in
  `packages/cabinet`, tested with the rest. Layout returns a list of paint operations;
  a small Svelte component beside `CabinetApplet.svelte` draws them on a canvas, so
  HyperTIES can use it outside the cabinet too.
- **Skins** are separate from the model: a skin takes the laid-out pie and the
  selected slice, and paints. The NeWS 1.1 skin is the first; fake-3D skins (see
  `fake-5d.ps` and friends in the PieMenus repo) come later on the same interface.

**Callbacks.** The best-developed callback sets are Don's later ones, not NeWS's:
[jquery-pie](https://github.com/SimHacker/CAM6/tree/master/jquery-pie) and the Unity
C# pie menus (`PieMenus/Misc/Unity3DPieMenu/PieMenu.cs`). Take their coverage, not
their names:

- **Three levels:** the pie, each slice, each item, every hook available at each, so
  an item can preview itself while a slice highlights and the pie updates its center.
- **Lifecycle:** down, up, start, show (after mouse-ahead delay), update (every move,
  with direction and distance), enter and leave of a slice or item, pin and unpin
  (click-up mode), select, submenu, cancel, stop, and a timer for dwell.
- **Scope:** handlers per pie and global ones for every pie (Unity's `onGlobal…`),
  so a recorder or a screen reader hears all pies without being wired into each.
- **Each call gets** the pie, the slice and item if any, direction and distance, and
  the pen that drives it (§7), so two pies opened by two pens stay apart.
- **On the bus:** every lifecycle step is also a `TinyEvent` (`cabinet.pie.show`,
  `cabinet.pie.select` …), so tests and scripts wait on them like anything else.

**tiny-cursor.** NeWS pie menus warped the cursor (screen edge, Ker), and the pie
rides need parked pens, a pie cursor and a warp back. The browser cannot warp the
real pointer, so the cabinet draws its own: **tiny-cursor**, virtual cursors with
pointer grab, warp, park, hide, per-pen ownership and nesting rides
([TAGS-AND-PIES §8](TAGS-AND-PIES.md#8-cursors-are-vehicles)). Pointer Lock gives
raw motion when a ride needs it. Same approach as tiny-bus: minimal but complete,
ready to grow, alongside the bigger virtual cursor design in the MicropolisCore repo
with the same shape, so either can replace the other, or the tiny one is kept.
Merging two versions with an LLM is cheap, and the plan relies on that.

**The NeWS 1.1 skin.** Black and white, stencil and paint, specified from Don's
`SimplePieMenu` in
[PieMenus/NeWS/piemenu.ps](https://github.com/SimHacker/PieMenus/blob/master/NeWS/piemenu.ps)
(1987, rewritten for NeWS 1.1's `litemenu.ps` for SIGGRAPH). Numbers are its class
variables (lines 308–354); units are pixels at 1×, PostScript y up. No PostScript
renderer or interpreter: take the spirit, the measurements and the styles, not its
APIs or naming conventions.

- **Font:** Helvetica-Bold 12, black on white.
- **Angles:** slice 0 points up (`PieInitialAngle 90`) and slices go clockwise. Slice
  width is 360/n. MicropolisCore's `sliceDirection` maps onto this; the skin converts.
- **Label placement** (`layout`, line 366): each label sits at its slice angle on a
  circle of `LabelRadius`. Within 0.05 of straight up or down (|cos| < .05) it is
  centered horizontally, above the point at the top and hanging below it at the bottom.
  Otherwise it is left-justified on the right half, right-justified on the left half,
  and centered vertically.
- **Label radius:** start at `LabelMinRadius` 25 and step out by `LabelRadiusStep` 5
  until no two neighboring label boxes overlap, then add `LabelRadiusExtra` 10.
- **Pie radius:** the farthest label-box corner from the center, plus `Gap` 9, plus
  `Border` 3, rounded. The menu is a circle of that radius.
- **Frame** (`PaintMenuFrame`, line 577): fill the circle white, then a black ring
  `Border` 3 wide inside the edge (even-odd fill between the two circles).
- **Items** (`PaintMenuItems`, line 592): each label in black, and a hairline (line
  width 0, round cap) on each slice boundary, at angle − width/2, from `NumbRadius` 14
  out to `LabelRadius − Gap`.
- **Highlight** (`PaintSlice`, line 823), painted in XOR (raster op 5), so painting it
  again removes it:
  - an arrow along the slice, with r = `LabelRadius − Gap`: from (14, 0) to
    (0.6r, 0.6r·sin(w/3)), (0.9r, 0), (0.6r, −0.6r·sin(w/3)), closed and filled;
  - the label box grown by 4 on every side, as a filled round rect. `insetrrect` with
    delta −4 and radius 2 makes the corner radius 2 − (−4) = 6.

  On black and white, XOR is invert: the arrow and the label turn white on black.
- **Mouse-ahead** (`MapLongDelay`, `MapShortDelay`, `NoMapDist`, lines 349–351): the
  menu waits 0.6 s (a submenu 0.25 s) before it shows, and does not show at all if the
  pointer has already moved 10 out. A quick flick selects without the menu ever
  appearing.
- **Wocka** (`popdown`, line 739): if the menu was never shown, a black wedge (the
  whole slice, out to `PieRadius`) flashes for 0.05 s at the chosen slice, so a flick
  still shows what it picked.
- **Screen edge:** a pie that would not fit is pushed on screen, and the pointer is
  warped by the same amount, so it stays over the same spot.
- **Ker and Chunk** (`KerProc`, `ChunkProc`, lines 682–693): the adjust button (middle,
  or a modifier on one-button devices) pulls the pointer back to the center on press,
  and pops back to the parent menu on release.
- **Submenus** are items whose command opens a pie; they show where the button came up.
- **Cursor:** the `beye` cursor (line 456) while the pie is up.

**Accept:** a pie of 4, 6 and 8 labels rendered by the skin matches, side by side,
a period NeWS screenshot; the slice and highlight geometry have
unit tests against the numbers above; a flick selects with no menu shown and the wocka
flashes; and a HyperTIES link pops a pie whose items dispatch command-bus ids.

## 10. Info goes upstairs: the definition window

Plan only. PIXIE embedded in HyperTIES is the showcase, so the tube keeps its
phosphor and the information goes to the frame.

Popping text up at the cursor covers the picture you are pointing at. A light pen
already gives coverage and hit feedback on the glass in real time; what the thing
*is* belongs out of the way, in the HyperTIES definition
window at the bottom of the screen, as in the LispM's mouse documentation line and
the Emacs mode line.

- **Tap selects.** A tap latches the tagged graphic (TAGS-AND-PIES §2–§3) and shows
  its title, definition and links in the pile's definition window, through
  `browser.definition.preview`, exactly as a HyperTIES link or picture target does
  ([definition-previews.md](../../apps/ties/examples/hyperties/articles/definition-previews.md)).
  No overlay on the tube.
- **Double tap goes.** Follows the tag's link or invokes its command: the "Double
  Click to Go" of `DefinitionWindow.svelte`, same armed state.
- **The definition has its own links.** You can point at them and follow them there,
  like any definition.
- **Mechanism.** `CabinetApplet` gets `onpreview` and `onnavigate` props, as
  `TargetApplet` has. A tag's record (TAGS-AND-PIES §1) becomes a definition: a
  corpus article when the tag names one, otherwise a small synthetic article built
  from the tag's title, tip and links.
- **Standalone** (no pile around it), the light tooltip (§3) stays, and a setting picks
  tooltip, definition, or both.
- Hover can still write a one-line documentation line in the definition window's
  title bar, LispM style, without taking the window from the last tap.

**Accept:** in a HyperTIES article, tapping a tagged lightbutton puts its definition
in the bottom window with nothing drawn over the tube; double tap follows it; a link
inside that definition is followable.

## 11. One transport, and a demo library

Todo. Today each program has one `demo` generator, there is one recorded session per
program in localStorage, and DEMO, 📼, ▶️/⏸️ and ⏭️ are separate controls with separate
logic.

**One playback head.** The PC, demos, sessions, tiny-its macros and pie macros are
all a head moving along something. One interface, one component, the same buttons
everywhere:

```ts
type HeadState = "idle" | "playing" | "paused" | "recording";
interface PlayHead {
  state: HeadState;
  position: number;          // cycles, events or steps
  length?: number;           // unknown for the PC and for live recording
  play(): void; pause(): void; stop(): void;
  step(): void;              // one event, one instruction, one script yield
  seek?(to: number): void;   // replay from boot to `to`, so seeking is exact
  record?(): void;
  speed?: number;
}
```

- A `Transport.svelte` shows ⏺️ ▶️ ⏸️ ⏭️ ⏹️, a position bar when `length` is known, and
  speed. The CPU's run/pause/step becomes one `PlayHead`; a demo script another; a
  session replay another.

**A demo library.** The cartridge (the program's entry in `cabinet-programs.js`)
carries a list instead of one function:

```ts
type Demo = {
  id: string;
  dc: { title: string; description?: string; creator?: string; date?: string; subject?: string[] };
  switches?: number;
  script?: (h: DemoHost) => DemoScript;   // built in, written as a driver script
  session?: Session;                      // recorded events
};
```

- A picker beside DEMO lists the cartridge's demos and the user's own; DEMO plays the
  selected one.
- CRUD for the user's: record new, edit the Dublin Core fields, duplicate, delete,
  export and import as JSON (and YAML). Built-ins are read only; duplicate to edit.
- Stored in localStorage per program, replacing the single `cabinet-session-${id}`,
  which migrates in as the first user demo.
- The multi-pen demo (§7) and Heinz's walkthroughs ship as built-ins.

**Apple ][ apps get demos too.** An app in `disks/apple2/APPS.yml` carries a `demos` list,
written as steps instead of a generator, so the YAML is the demo:

```yaml
demos:
  - id: move-in
    title: "Moving In"
    description: "Sign the guestbook, wait for him, then feed him and ask for a song."
    steps:
      - start: play                    # a start, as the Start buttons do
      - until: flip                    # a screen angel state; the angel turns the disk itself
      - until: name
        say: "The guestbook wants the researcher's name: that is you"
        answer: "DON HOPKINS"          # filled into the angel's field, then OK
      - until: date
        answer: "11/03/86"
      - until: home
        say: "He moves in; the keyboard works once he has"
      - do: "Food"
        say: "Control-F puts food at his front door"
      - wait: 30
      - answer: "PLEASE PLAY THE PIANO"
```

- **The moves are the demo's vocabulary.** `do` presses the same action button a player
  presses, so a demo shows the interface as well as the game, and every action a demo needs
  becomes a button first. `answer` fills the screen angel's field the way a player would.
- **Wait for the machine, not the clock.** `until` names a state of the app's screen angel
  (`angels/<app>/ANGEL.yml`), which keeps the game's state from the machine's own 560x192
  pixels, so a prompt drawn in hi-res is as visible as one on the text page. `wait` is in
  emulated seconds from the cycle counter, so a demo holds at 1× and at max, and the runner
  may warp through long waits.
- **`say` is the caption,** shown under the screen as the PDP-7 demos show theirs.
- **Characters come along.** A Wizardry demo can roll a party into the scenario disk through
  the character interface, then play with it.

**Programming by demonstration.** ⏺ on an Apple app records Start presses, action presses,
inserts, answers and typed keys, each with the cycle and the screen angel's state at that
moment. Saving turns the recording into steps, with the angel's state as each step's `until`,
so it replays by what it saw instead of when. The same holds for the PDP-7: the teletype's last line is
the guard. A recording edited and titled is a demo, in the same picker as the built-ins.

**Accept:** the PC, a demo and a recording all run from the same transport component
with the same buttons; a recorded demo can be titled, saved, reloaded, single
stepped and exported.

## 12. The Engelbart mouse and chorded keyset

Don has an actual pair. The simulated pair is **built**: [hyperties.org/machine/engelbart](https://hyperties.org/machine/engelbart/),
and Keyset in the Places menu of the PDP-7, PDP-10, Apple ][ and Sun. The mouse's wheel size and
turns are placeholders until the originals are measured. Bare hands come next, then digital twins.

- **Simulated.** An on-screen three-button mouse and five-key chord keyset, driven by
  the real mouse and keyboard keys, or tapped. A chord is the five keys as a binary
  number, `a` = 1 through `z` = 26, with the mouse buttons as case and mode shifts
  (tables taken from the NLS documentation, not guessed). The keyset sends
  characters to the teletype and to tiny-its; the mouse buttons are its pen buttons.
- **A teaching toy.** The keyset shows the chord it is reading and the character, so
  you learn the code by watching, and a practice mode drills it.
- **One more input device on the bus.** Chords become `cabinet.key.type` commands
  (§8), so scripts, recordings and the multi-pen demo (§7) treat the keyset like any keyboard.
- **Digital twins.** Measured from Don's pair: 3D models, printable shells, a maker
  kit, and finished Bluetooth HID devices that work with the simulator and with any
  computer. The hardware project gets its own home when it starts; this bench is its
  first software.
- **From two bare hands.** The design goal: the webcam tracks both hands, one plays the keyset
  with its fingers and the other drives a simulated mouse, wheels and buttons included, over
  3D models of the pair: [DEVICES.md](DEVICES.md#the-design-goal-engelbarts-keyset-and-mouse-from-two-bare-hands).

## 13. Emulation mash-ups

Plug virtual devices into virtual machines they were never built for: a VPL DataGlove on a
PDP-7, tracking your real hand with computer vision; an Engelbart mouse and keyset on
the PDP-7, or on an Apple ][ as PDL(0), PDL(1) and three buttons.

A generic device, a CPU and one adaptor between them, with a toolkit of recognizers for
gestures and accessibility, and what's built: [DEVICES.md](DEVICES.md).

**Split the device from the port.** A device is two halves:

- **The instrument**: what the hand does, machine-free. Mouse: relative x, y and
  three buttons. Keyset: five keys. Glove: per-finger flex, hand position and
  orientation. Fed by real hardware, a simulation on screen, a recording, or a
  driver script (§8), so every instrument can be scripted, recorded and used in the
  multi-pen demo (§7).
- **The port**: how one machine sees it. On the PDP-7, a `Device` on the IOT bus
  ([bus.ts](src/bus.ts)). On the Apple ][, the game port: paddle timers read through
  `$C070`/`$C064`–`$C067` (`PDL(n)` in BASIC) and pushbuttons at `$C061`–`$C063`.
  Any instrument plugs into any port that has an adapter between them.

**Adapters.**

| Instrument | PDP-7 | Apple ][ |
|---|---|---|
| Engelbart mouse | a pen: integrated x, y aim the light pen, a button enables it, so PIXIE programs run unchanged; or raw counts on a new IOT | integrated x, y clamp to 0–255 as PDL(0), PDL(1); the three buttons are PB0–PB2 |
| Chord keyset | chords as teletype characters, so DDT, Forth and tiny-its take them as typing | chords as keys at `$C000`, so any program takes them |
| DataGlove | a pinch is pen-down at the hand's position; flex and position on a new IOT for programs written for it | position as PDL(0), PDL(1); fist, point and pinch as PB0–PB2 |

- The new IOTs are cabinet extensions, like IDPN: free device codes, marked "not
  1972" in DESIGN.md's IOT table, never touched by stock software.
- The glove's camera half runs in the browser: a hand-landmark model on the webcam
  gives finger joints and hand position, mapped to the DataGlove's flex and tracker
  values. Video stays on the machine; only the instrument values leave it.
- The Apple ][ needs a 6502 machine in the cabinet (DESIGN.md already plans a 6502
  description for the disassembler). Until then the Apple column is design only.

**Accept:** the simulated keyset types into PDP-7 Forth; the mouse draws in SYMELEC
through the pen adapter; a webcam pinch draws in SYMELEC; and the same instruments,
unchanged, drive an Apple ][ paddle program once the 6502 runs.

**Done: the DataHand on the PDP-7** ([HAND-TRACKING.md](HAND-TRACKING.md)), after VPL's
DataGlove. Device 57 reports a webcam hand (MediaPipe, in the browser) as a palm frame and
twenty 3D-turtle bones, in pixels, degrees and 16384ths.
[turtle3d.fs](tapes/pdp7forth/turtle3d.fs) and [datahand.fs](tapes/pdp7forth/datahand.fs)
draw it on the 340, as DATAHAND on the menu.
[ultimate-hand.fs](tapes/pdp7forth/ultimate-hand.fs) makes your hand the Ultimate
Machine's: ULTIMATE HAND, where the box's arm carries your hand out and your fingertip
switches it off.

**To do: HAND TURTLE, then hand-driven Spacewar.** [Design and experiments in
HAND-TRACKING.md](HAND-TRACKING.md#design-hand-turtle-then-hand-driven-spacewar),
not implemented. Start with one person, one hand, one turtle: gestures for
`PU`, `PD`, `RT`, `LT`, `FD`, and `BK`. Compare discrete commands, continuous
movement, and direct heading; the trail makes the controls visible. Then
try one player, one ship: gestures for turning, thrust, and fire.
Compare direct heading with indirect turn-rate control: "point up for straight"
means screen-up in the former, zero turn in the latter. Try finger curl for
thrust and pinch or flick for firing, checking that they work together.
Then explore two players with one hand each, and one player with two hands
in complementary steering and throttle/fire roles. Two-hand tracking needs
camera/controller/device extensions and stable player association, not
handedness alone. Either adapt controls to unchanged DUEL's console switches
or build continuous controls into a future Forth Spacewar; direct heading
control for DUEL would also need ship-state feedback. Select mappings through
flight experiments, with visible feedback and explicit tracking-loss behavior.

Still to do, beside it: the pinch as a light pen, the Apple ][ port, and RB2's two-person world. For RB2,
either more CPU types, or a tiny-Isaac renderer that emulates the conversation rather
than the computer, as tiny-titan does
([HAND-TRACKING.md](HAND-TRACKING.md#to-do)).

## 14. Small items

- TRACKING.md: a note on `SRAST`'s diagonal step 6.
- Replace the dead Prefab and aQuery links with Wayback copies in
  [cars-2027-medicine.md](../../characters/heinz-lemke/cars-2027-medicine.md) and
  [voystick-correspondence-lineage.md](../../characters/don-hopkins/sources/voystick-correspondence-lineage.md).
- Find the GRID point display in the listing.
- Panel order: drag the tabs left and right; a pie on a tab with first, last, earlier,
  later. Once order is the user's, the bottom-most open resizable panel takes the spare
  height instead of the last opened.
- **DUEL with two game controllers.** The Gamepad API (`navigator.getGamepads()`, polled
  each frame; Bluetooth pads appear like USB ones) maps each pad to one player's five
  switches: stick or d-pad left and right turn, up thrust, down back, A fire. The keyboard
  stays as it is, so one pad and one keyboard player also works. Same `keys` table shape as
  today, with `pad: { index, button | axis }` entries, so any switch program can take pads.
- **Drag text and symbols, not just corners.** The ✋ edit mode moves one vector corner
  ([edit340.ts](src/edit340.ts)). A string or a subpicture moves as a whole by moving the
  beam before it: the POINT words that set x and y, or for a `DJS`-called symbol, the point
  words in front of the call. The hover already groups strokes by block and subroutine
  (`hoverAt`), so grab the group, find the point words that open it, and poke those; a
  shared subroutine stays shared, since only the call site moves. Ephemeral like corners:
  PIXIE's next recompile puts its picture back.
- **Color.** Pens become a palette of RGB colors, one property per pen (`LightPen.color`,
  today a CSS string from `PEN_COLORS`, becomes `{ r, g, b }`), editable in CONFIG; choosing a
  pen or changing its color are both allowed. What a pen draws (the turtle under that pen's
  hand, an element PIXIE builds while that pen tracks) is painted in its color, carried on the
  segment as RGB, not an index. Default stays P7 green. Procedural color later: gradients,
  marching ants, fading blink, flicker; the WebGPU phosphor takes color as a uniform.
- **Watch the beam.** At slow speeds draw each segment growing from its start at the 340's own
  pace, using the cycle stamps segments already carry, with the beam's spot on top.
- **Prefab controls for PIXIE.** Sliders and buttons outside the tube that drive PIXIE through
  its own inputs, not around them: a scale slider that selects the item and taps `SC` until the
  scale matches, an intensity slider on `IN`, zoom as a tag-aware pan over the tube. They read
  the result from core by symbol (`BSWOR`, `MBLINK`) to stay in sync, and sit beside the memory
  panel, pokes and the teletype, so every level stays open. After Morgan Dixon and James
  Fogarty's Prefab (2010), which reverse engineered GUIs from their pixels to add behavior
  without the source; here the program's own buttons are the API.
- **A 3D PDP-1 for the PDP-1 cabinet.** [PDP-1 Computer](https://sketchfab.com/3d-models/pdp-1-computer-2bf2f166747643eea4a82030b33e461e)
  by [eastcoastinteractive](https://sketchfab.com/eastcoastinteractive), made for the intro to
  their Spacewar! mobile game. It has 70k triangles and is licensed
  [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/), so credit it wherever it is shown,
  e.g. "PDP-1 Computer by eastcoastinteractive, CC BY 4.0". The model shows the console's lights
  and switches, the paper tape reader, the Type 30's round scope on the desk, and the
  typewriter: the units the PDP-1 plugin
  ([ARCHITECTURE-AND-LINEAGE.md](ARCHITECTURE-AND-LINEAGE.md)) would emulate. Use it as the
  cabinet's front: the live phosphor as the scope face's texture, the console lamps driven
  from the CPU registers, and the switches, tape reader and typewriter as hit targets that open
  their panels. It is not in the repo yet. Download the glTF (a Sketchfab login is needed),
  then check it in with its credit beside it before it is used.
- **The Spacewar! trophy.** [Intergalactic Spacewar Olympics 45th Trophy](https://sketchfab.com/3d-models/intergalactic-spacewar-olympics-45th-trophy-6bf8e590522e49659d40c4d2a52b41ca)
  by [Hunter Irving](https://sketchfab.com/hunterirving), [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/),
  credited as "Intergalactic Spacewar Olympics 45th Trophy by Hunter Irving, CC BY 4.0". It is a
  Type 30 scope on a fluted column, made for 3D printing and given to the winner of the
  Spacewar! 45th anniversary tournament at Living Computers: Museum + Labs in October 2017. The
  model has 6.5k triangles. Its round face is the place to show phosphor: the winner's last
  frame, or a live Spacewar! once the PDP-1 runs. It could also be the prize for a DUEL or
  Spacewar! tournament in the cabinet (two pads, §14, and several pens, §7). It is not in the repo
  yet. Download it as the PDP-1 above, and check in its credit with it.
- **Interrupts in Forth.** An assembly thunk at location 1 saves AC, link, MQ and the Forth
  registers (IP at 010, the stack pointers at 011 and 012), points IP at a handler word's body
  and enters `next`; the handler is ordinary Forth ending in a word that restores the registers,
  `ION`s and returns through `JMP I 0`. A table maps device skip IOTs to handler xts, set with
  `' my-pen-handler 7 handler!`. Handlers must not allocate or touch `tbuf`; keep them short and
  let the main loop do the work, from a queue the handler fills. Pen hits, keys and the clock
  then drive Forth programs without polling, and `pen-hit ( x y n tag -- )` handlers can run the
  tag's title as Forth (needs `EVALUATE`). Test under SIMH and propose to Mitch.

## 16. Programming the turtle by demonstration

This is CADroid again (1987, Don with Mitch Bradley at Sun:
[cadroid-cforth-1987.md](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/cadroid-cforth-1987.md)),
with the turtle as the drawing. There, every user interface action became a command in a text
language; we replaced its interpreter with Forth and a friendlier outer loop that prompted for
missing parameters and applied defaults; and Mitch's `?[ ][ ]` let you record a loop or branch by
acting out its first pass. Mitch's PDP-7 Forth already has the hard part: interpretive control
structures that compile into `tbuf` and run when the outermost one closes (`kernel.s`,
"interpretive control structures"). That is the 1987 temporary compilation buffer.

**Every gesture is a Forth word, and the word is what runs.** The emulator never moves the turtle
itself. A drag or a key becomes text typed at Forth's prompt, Forth runs it, and the turtle
redraws itself as it always does. So the picture can never disagree with the program, and the
teletype shows every step as it happens:

| Gesture | Types |
|---|---|
| Drag the turtle's nose to aim it | `35 rt` (the angle from the drag, by `atan2`, §5) |
| Drag the turtle forward | `120 fd` (the distance along its heading) |
| W / S, A / D | `10 fd` / `10 bk`, `15 lt` / `15 rt`; held, they repeat and merge into one word: `40 fd` |
| P | `pu` or `pd`, toggling |
| Rubout | undo the last step |
| Shift-Rubout | redo it |

Undo replays: the recording is the history, so undo is "clear the screen and run the recording
without its last word". Turtle programs are cheap to rerun, which is what makes this practical.
Shneiderman's direct manipulation, rapid, incremental and reversible, with the program as its
log.

**Recording.** ⏺ starts a definition: `: shape` goes in, and every gesture both runs and
compiles. ⏹ ends it with `;`. The new word is in the dictionary, listed by `WORDS`, and its text
is kept as source for LIVE CODING.

**Moves are relative, so loops need no adjustment.** CADroid's first rule: `fd`, `rt` and `lt` are
deltas from wherever the turtle is, so a recorded body repeated n times walks on, just as one
recorded wire became 32.

**Four ways into a loop.** All four make the same Forth, so they can be mixed and edited between:

1. **Count first.** Say how many, act out one pass, close. `4 [`, then drag a side and turn,
   then `]`: the first pass ran as you did it, and on `]` the other three run at once. This is
   `?[ ][ ]` as it was.
2. **Begin first, count after.** Press *begin*, act out a pass, then *loop 3 more*. The body is
   already compiled, so it runs three more times.
3. **Repeat by pressing.** Act out a pass, then press *repeat* five times: each press runs the
   last pass again and counts. When you stop, the count becomes the loop: `6 [ … ]`.
4. **Afterwards.** You did four things, then realized they should loop. Select them in the
   history (or mark the first with *from here*), choose *loop*, give a count. The recording is
   rewritten around them.

**Branches.** `flag [ yes ][ no ]` and `count [ body ][ zero ]`, as in CADroid: the branch
that applies now runs as you act it out, and the other is recorded without running. `0 [`
compiles without running; `][` switches to compile and run for the zero case; `]` goes back to
the top level. The tests come from the turtle (`seen?`, `onscreen?`, `distance`), so "if the
turtle would leave the screen, turn around" is demonstrable.

**Prompting.** A gesture that needs a number and didn't give one (a menu choice, a typed word
without its argument) prompts for it, with a default. Answering with a number bakes it in;
answering with a prompt string records the prompt, so the macro asks each time it runs.
CADroid's "prompts are first-class data".

**One program, several views.** The Forth text in LIVE CODING; the recording's history as a
list you can select from; the turtle's path on the tube; and later a pie menu of the words. An
edit in any one is an edit to the text, and the others redraw from it.

**Underneath.** The emulator only reads and writes what Forth publishes by name: the turtle's
variables (`tx`, `ty`, `th`, `pen`) through the symbol table to place the drag handles, and the
teletype to send words. Poking the turtle's display words directly (the edit tool) stays as the
other, lower route: it changes the picture without changing the program.

Needs: `atan2` and `distance` (§5), a word for the turtle's state that the emulator can read in
one go, and the keyboard and drag bindings in the applet. Forth's `tbuf` is 100 words; a long
demonstration may need it bigger.

## 15. DUEL from tape to source

DUEL survives only as a symbol-less FunnyFormat tape ([tapes/duel](tapes/duel/README.md)).
The goal is a `duel.dec` that `asm/dec.ts` assembles to the tape's core image word for word,
with the test as the proof; the tape stays the program.

1. **Core image.** Boot the tape headless without the SIMH patches; record the loaded
   ranges from the FunnyFormat blocks (cross-check Frode's analysis log in
   `DECUS.7-40.DUEL.zip`). Save them as a fixture.
2. **Code or data.** Trace from 4000 and the interrupt entry: follow `jmp`, `jms`, skips
   and indirect calls through known tables. Reached words are code; the rest data.
   Run the game in the emulator with an execution map as a second witness.
3. **Labels.** One label per jump/call target and per data reference, named by address
   (`l1157`) at first.
4. **Emit.** `duel.dec` in the dialect `dec.ts` reads; data as octal words, 340 display
   lists as display words.
5. **Round trip test.** Assemble, compare with the fixture, fail on any word.
6. **Names.** By hand, test green after each: `hit` (1157), the ship records 1471/1514,
   torpedoes, the switch reader, the display list builder. Comments one line each.
7. **Patches.** Frode's five words stay a load-time overlay, never in the source.
8. **Show it.** The cabinet's source view and symbols for DUEL, the halt panel citing
   `hit` by name; the same tool then serves other symbol-less tapes from Oslo.

All of it runs in the page as a panel, verifying on every edit:
[CARTRIDGES.md §4](CARTRIDGES.md#4-live-decoding-from-a-binary-back-to-source).

## 17. A Micropolis CPU

Don's note, 2026-11-27: make a Micropolis CPU, with the WebAssembly C++ code as the baseline, then
a TypeScript engine, then a Korz interpreter, table and compiler. Open SimCity up the way Alan Kay
asked of software, for instrumentation, modules and extension. Hook up Chaim Gingold's live
diagrams, and design many more.

**GOAL** (Don, 2026-12-23): reverse engineer the Micropolis simulator into Korz and let kids add
slots and guards themselves: their own rules beside the original ones, the more specific guard
winning, either switched off to compare (MicropolisCore
`documentation/designs/micropolis-machine-room/IDEAS.md`, under Alan Kay).

Nothing here is built yet. The plan treats the simulator as a processor. Its instruction set
is the simulation's phases, and its memory is the city: the tile map, the overlay maps, the
census, the budget and the random number state. The rungs follow [KORZ-CPU.md](KORZ-CPU.md#the-rungs).

| Rung | What it is | Plays the part of |
|---|---|---|
| `wasm` | MicropolisCore's C++ engine (`packages/micropolis-engine/src`, Emscripten), unchanged | microM8 on the Apple: the oracle |
| `switch` | A TypeScript port, one function per phase, plain arrays for the maps | `M6502`, `Pdp7` |
| `interpret` | Each phase a slot in a Korz sea, looked up on every dispatch | the kit's interpreter |
| `resolve` | The same slots bound once into tables: the table | the kit's default |
| `compile` | Phases fused into one step for a given set of slots, rebuilt when a slot changes | the PDP-7 and Apple compilers |

**The phases are the instructions.** The engine's simulation loop (`simulate.cpp`) is a 16-step
cycle. Step 0 sets the RCI demand valves and clears the census. Steps 1 to 8 scan the map in
eight strips, growing zones. Step 9 takes the census and collects tax, and step 10 decays the
traffic and growth maps. Steps 11 to 14 are the power scan, then pollution, terrain and land
value, then crime, then population density. Step 15 does the fire and police analysis and the
disasters. The budget runs outside the cycle. Each step becomes a slot with named inputs and
outputs, keyed by phase and city, in the same way Korz keys an opcode by machine and mode.

**The oracle check.** Every rung loads the same `.cty`, seeds the same random number generator
(`random.cpp`, ported exactly), and runs the same ticks. After each phase, the maps, census and
budget are compared with the `wasm` rung, and the first cell that differs, with its phase and
tick, fails the test. This is how the PDP-7 and Apple rungs are kept honest. It needs a WASM
build that can stop between phases and hand over its arrays. Adding that hook is the first change
to MicropolisCore.

**Open, in Alan Kay's sense.** With the phases as slots, a person can:

- **Watch** any slot's inputs and outputs as they change: a probe on the traffic phase, a
  graph of one tile's land value over time, a log of why a zone did not grow.
- **Swap** a phase for another one, such as a different traffic model, a pollution rule from
  a lesson plan, or the original 1989 rule beside the 2008 GPL one, and run them side by side
  on one city.
- **Extend** the city with new phases and new maps (water, noise, a festival) that reach the
  others only through slots, so the base rules stay untouched.
- **Script** all of it through the UI driver ([§8](#8-driving-the-ui)), which the tests use too.

**Chaim's diagrams, live.** Chaim Gingold's reverse diagrams draw SimCity's loop and its
cellular automata from the source. Here, each box would be bound to its slot and redrawn every
tick from the running city, so the diagram becomes a view into the simulation. His book and
diagrams are his work. Ask him before using them, in his way: one small, self-contained
request at a time ([characters/chaim-gingold](../../characters/chaim-gingold/README.md);
[constructionist-simcity-response.md](../../process/constructionist-simcity-response.md)).
More diagrams to design: power flow, traffic trips as they search, the zone growth decision
for one tile, the RCI demand valves, the budget as a flow chart, and a heat map per slot of
where the time goes.

**Multiplayer in lockstep.** Don's note, 2026-12-01: reimplement the X11 Tcl/Tk multiplayer
interface (SimCityNet, 1993, in the GPL `micropolis-activity` release) "without the gross X11
stuff though. lockstep simulators." Don's `MultiPlayerIdeas.txt` in MicropolisCore said it
earlier: log enough to replay every edit, "the key to high level multi player protocol between
multiple parallel lock-step simulations". Each player runs their own Micropolis CPU from the
same city, seed and tick. Only commands travel (tools, budget, tax, speed, disasters, and the
X11 version's votes on expensive builds, budget, city and quitting), each stamped with the tick
it takes effect, and no copy steps past a tick until it has every player's commands for it.
Views, cursors, chalk and chat stay local or are broadcast without a tick. Copies exchange a
hash of the city every so many ticks, and a mismatch is replayed and located with the same
first-difference compare as the oracle check above and `src/ka10/lockstep.ts`. Players on
different rungs can share one game, which makes every game an oracle check too.

**Order.** (1) a WASM build that steps one phase at a time and exposes its arrays; (2) the
`wasm` rung as a cabinet machine page, with the map drawn by MicropolisCore's tile renderer;
(3) the TypeScript `switch` rung, phase by phase, with each phase passing the oracle check before
the next is started; (4) the Korz `interpret`, `resolve` and `compile` rungs on the CPU kit;
(5) probes, phase swapping and new phases in the outline; (6) the live diagrams.

The engine is GPL-3.0, and the name "Micropolis" has its own license (`MicropolisPublicNameLicense.md`
in MicropolisCore). Read both before any announcement.

## 18. neoPSIBER: the outline grows into PSIBER

Don's note, 2026-12-01: "The new existing machine room outliner ui with pinning controls on
toolbars and adding new nodes to the outline and dragging them around will grow into psiber, with
the addition of window management (outline / tiled / overlapping / tabbed / zooming / pie
menus), persistent sharable interpolatable views, these are all building blocks of neoPSIBER."

PSIBER is Don's PostScript debugger for NeWS, 1989
([The Shape of PSIBER Space](https://donhopkins.com/home/catalog/psiber/psiber.html)): objects
in tab windows, the operand stack as a spike, compound objects opening to the right or below with
a point size and shrink factor per subtree, peripheral editors attached beside an object (step,
shift, digit, boolean, definition, scroller, class, canvas), the NeWS debugger on the graphical
stack, single stepping through a metacircular interpreter, pull-out pie menus, and a fish-eye
visualizer for structures of any depth.

**What exists.** The machine pages are outlines (`apps/ties/src/lib/Outline.svelte`): a node
opens and closes, keeps that and its height per browser, resizes, and moves by its grip or
Alt+Up and Alt+Down. A control at its home can be pinned to the toolbar and taken out again
(`Pinnable.svelte`, `toolbar.svelte.js`), and the pinned copy leads back to its home.

**What it grows.** Each building block has a PSIBER ancestor:

| Building block | In PSIBER |
|---|---|
| outline (exists) | compound objects opened below their label |
| tiled | the deck's text window, spike and selection field kept in place |
| overlapping | tab windows on the deck, dragged by their tabs |
| tabbed | the tabs, showing each object's type |
| zooming | the fish-eye visualizer, and the shrink factor with depth |
| pie menus | the pull-out pies over objects and tabs ([TAGS-AND-PIES.md](TAGS-AND-PIES.md)) |
| pinning (exists) | peripheral controls: attached beside an object, not inside it |
| adding and dragging nodes | drag and drop: onto a slot stores, onto empty space opens a view, onto the spike pushes |
| persistent views | view characteristics set for a window or any subtree |
| sharable views | the deck printed as distilled PostScript; here a view is a value that can be sent |
| interpolatable views | new: every numeric parameter of two views of the same objects (positions, sizes, zoom, shrink, scroll) blended, for animated transitions, tours and comparisons |

A view is data: which nodes are open, in which mode, with which sizes, zoom and order. It is
kept in the browser now, and later in files and links. It works on any CPU, because every CPU's
state is already nodes: a PDP-10's memory, the Korz slots ([KORZ-INSPECT.md](KORZ-INSPECT.md)),
the Micropolis city ([§17](#17-a-micropolis-cpu)), and a NeWS CPU: Duncan Mak's
[Noticias](https://github.com/noticias-ps/noticias), NeWS in TypeScript drawing to an HTML
canvas (it already runs PSIBER's sources), wrapped like Micropolis, whose step is one object off
a PostScript process's execution stack. That last is where PSIBER came from, and where its
debugger, its metacircular interpreter as the trace hook, and Arthur van Hoff's PdB compiled and
reloaded one function at a time come back.

**Noticias's own distillery.** Don's note, 2026-12-01: Noticias "could implement partial
evaluation against the postscript stencil paint graphics model and fonts -- i.e. the
distillery!" Glenn Reid's Distillery, Don's NeWS `distill.ps` (1989), and the captures in TNT
and HyperLook all work in PostScript, redefining the paint operators by name, so they miss bound
procedures and other processes, and they lose precision as they write. Recording inside
Noticias, below the operators it implements, catches every stencil, paint and clip exactly. With
some inputs left unknown, the residue is a small drawing program with holes. A record of who
painted each pixel also gives neoPSIBER a "why is this pixel this color" view.

**Many editors.** Don's note, 2026-12-01: "the stack editor sits alongside the other editors,
pluggable and customizable (let there be many different editors)". HyperLook's stack editor
was already a plug-in: an object installed in each stack, reached through ten messages
(`EditModeOn`, `EditModeOff`, `SelectObject` and the rest), which the runtime version replaced
with a dummy. The other editors sit beside it:

- the 340 instruction editor (built) and drawing editor;
- PSIBER's peripheral editors;
- the PostScript instruction editor;
- a PdB source editor;
- the Korz slot editors;
- the Micropolis tools and phase slots.

What an editor needs from a container (a stack, card, outline node, canvas or 340 view, nested
to any depth) is three hooks: input capture, to see events before the objects do and keep the
ones on its handles; pre-draw, for grids and guides under the objects; and post-draw, for
selection and move and resize handles over them. "That's about all! Not as complex as OLE."
HyperLook 1.5 had the post-draw hook (`DrawSelect`); the other two are to add. Each editor claims
the kinds of things it can edit, several can be open on one thing, and an edit in one shows in
the rest. Editors are made of what they edit, so they can be edited too. "Edit" in
the outline or a pie offers every editor that claims the thing.

**Everything the 340 does, with PostScript.** Pointing at any part of the screen to see the code
that drew it, the light pen in instruction edit mode, the shadow pass, tags, pies, captures and
flat display lists all carry over to Noticias's paints: [POSTSCRIPT-VIEWS.md](POSTSCRIPT-VIEWS.md).

## 19. Every SimCity, on the machine it shipped for

The Machine Room has SimCity as Don shipped it on HyperLook for NeWS (1992), as SimCityNet for X11
(1993), and as Micropolis, its open source descendant, native to the browser. The definitive
collection adds the versions Maxis shipped, each on the machine it was made for, as it played.

- **The IBM PC, DOS (1989).** SimCity 1.07 for DOS runs now on PCjs's IBM PC AT, with EGA and
  the mouse, on a disk built from its files and installed by its own installer
  ([apps/ties/PCJS.md](../../apps/ties/PCJS.md)). Its screen angel answers the Red Sheet
  question by itself. The Terrain Editor and the Graphics Sets (Ancient Cities, Future Cities
  with its Moon Colony) go with it.
- **The Macintosh (1989).** SimCity first came out for the Macintosh, in black and white, and the
  Amiga, in 1989. The Mac version needs a 68000 Macintosh emulator, on the list for the Machine Room in its own right: Mini vMac and the
  browser builds of Mac emulators show it can be done.
- **The Amiga and the Atari ST.** Both had SimCity, and both have custom chips for graphics and
  sound that make them harder to emulate well than the PC. They come after the Mac.

- **The Commodore 64 (1989).** SimCity for the C64 runs now, disk SIMCITY1.1 with its eight
  scenarios, loading from a 1541 drive on VirtualC64, Dirk W. Hoffmann's emulator, as vc64web,
  mithrendal's browser port ([apps/ties/C64.md](../../apps/ties/C64.md)). Next are its screen angel
  and its city files.

- **The NES and the Super NES (1991).** Nintendo made SimCity for the Super NES, released in
  1991 with Dr. Wright, and for the NES, never released. The Video Game History Foundation
  recovered the NES prototype ("Recovering Nintendo's Lost SimCity for the NES",
  https://gamehistory.org/simcity/), and the Internet Archive keeps its files (item
  simcity-nes). The NES's CPU is a 6502 without decimal mode, which the Korz 6502 already has as
  its `nes` flavor; the board needs the PPU, the APU and the cartridge's mapper, as the C64's
  board did ([KORZ-C64.md](KORZ-C64.md)). The Super NES's CPU is the 65C816, the 6502's 16-bit
  descendant: a new chip file on the Korz host.

**Live coding the 6502 SimCities.** The NES prototype comes with CaH4e3's complete, commented
disassembly, in the Video Game History Foundation's archive. The cabinet already has a 6502
assembler for ca65's syntax (src/asm/ca65.ts) and a recoverer that turns machine code back into
source that assembles to the same bytes, and checks that it does (src/asm/recover65.ts). With a
6502 machine running under Korz, the loop is: change the source, reassemble into the running
machine's memory, and the compiler drops the blocks whose bytes changed, on the next step. NES
SimCity starts from CaH4e3's names and comments; C64 SimCity starts from recover65's source of
its own disk. Either is then a game to read, change and play at once, with the screen angel
reading the same names.

**Moving a city between versions.** Each version's screen angel has a menu of every SimCity in the
Machine Room, with the one you are in disabled ("you're playing in it!"). Choosing another has
SimCity save the city to a file, starts the other version, and loads the file there: the versions
share Maxis's city file format, and Micropolis reads it too, so one city can be played on DOS, the
Mac, HyperLook, SimCityNet and Micropolis in turn.

### The SimCity Time Capsule

The demo of all this is one city's save file, the Time Capsule. It goes forward in time from the
1989 DOS and Mac versions to SimCityNet, HyperLook and Micropolis. On each it is played and edited
a while, then saved and carried on, reborn on every machine. It can go back in time too: a city
built in Micropolis today loads into the 1989 versions.

It is Will Wright's idea of moving data between programs, with a twist: here the programs are one
program, ported across thirty years of machines. It makes the case for putting the data first: the
city file is what lasts, and the programs come and go around it.

The Machine Room's own code is one more place the file comes alive. The Micropolis bridge in Soul
City, and the Micropolis command line and server tools, read, write and understand the same city
files in TypeScript. So the Time Capsule can be opened, mapped, graphed and edited outside any
version of the game, then loaded back into any of them.

Each version gets the Machine Room's own treatment: its manual and box beside it, a screen angel
that knows its screens, pie menus for its tools, snapshots of famous cities, and credit to Will
Wright, Jeff Braun and the Maxis team who made it and to the people who ported it.

↑ [README](README.md) · [DESIGN](DESIGN.md) · [TAGS-AND-PIES](TAGS-AND-PIES.md)
