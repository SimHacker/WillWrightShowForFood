# Cartridges: what you plug in, how it builds, and where your changes go

[DESIGN.md](DESIGN.md#cartridges-and-live-coding) named the cartridge and sketched one. This file
owns the format: what a cartridge may carry, how it is built and cached, how one cartridge
is built on others, how code comes back out of a binary, and how an edit made in the page ends up
in a git repo, built by CI and deployed. The LIVE CODING panel, variants and pen scripts stay
in DESIGN.md. How cartridges compare with microM8's microPAK and other emulators' formats, and how
they nest, is in [UPCYCLING-FORMATS.md](UPCYCLING-FORMATS.md).

## The goal: the package is not the emulator

A cartridge defines what to run: the machine it needs, the media, sources, symbols and patches,
how to build and load it, its devices and settings, and the help and views around it. An emulator
is one way to run it. The two are kept separate so that the same cartridge can run in the cabinet,
in SIMH, in microM8 natively or compiled to WebAssembly, or in an emulator nobody has written yet,
and so that it outlives any of them.

## A cartridge boots from empty

A cartridge says what a program requires and how that maps onto a cabinet. It does not list the devices. Those are installed once on the cabinet, from `devices/` and `cpus/`. UNIX requires a paper-tape reader and an RB09. Forth requires a teletype and a 340. The same PDP-7 cabinet satisfies both. The cartridge's build and boot steps bring the installed devices from empty to the program's initial state: assemble, read in a tape, mount the platter it names. That initial state is computed. The cartridge does not carry a machine image.

The image of a run is a snapshot ([SAVE-FILES.md](SAVE-FILES.md)). Reset throws the cabinet's state away and boots the cartridge again. That is the robust-first path, in Dave Ackley's sense ([ARCHITECTURE-AND-LINEAGE.md](ARCHITECTURE-AND-LINEAGE.md)). A snapshot lives inside the cartridge it was saved on, since it only makes sense there, and one cartridge has as many as there are saved runs. A snapshot names the cabinet it requires, and may override it, as any selfish object may. A cartridge branched from another starts from a snapshot instead of from empty ([§3a](#3a-branching-from-a-running-machine-proposed)), and that snapshot is computed too: the parent's start plus the cartridge's recording, cached and rebuilt like a build step.

The running state, the player state, belongs to the cabinet while that cartridge is inserted. The SNAPSHOTS tab lists the snapshots of the cartridge that is selected, and creates, renames, and deletes them by name, slug, and time.

- **The model: the Internet Archive.** Its software library already has three layers: the
  content is an archive item (a disk or tape image), the emulators are separate (MAME, DOSBox and
  others compiled for the browser, started by the Emularity loader), and a few metadata fields on
  the item connect them. For example, the 1980 MECC disk *Elementary Volume 2*
  ([item](https://archive.org/details/a2woz_A-703_Elementary_Volume_2_1980_MECC_v3.1)) says
  `emulator: apple2woz` and `emulator_ext: woz`. The item doesn't contain the emulator, and the
  emulator doesn't contain the item. The cabinet's cartridge is the same idea, with a richer
  description of the content: sources, symbols, builds, views and help, not only the image. A
  cartridge should be able to live in the Archive as an item
  ([PRESERVATION.md](PRESERVATION.md)), and [Jason Scott](../../characters/jason-scott/README.md),
  who proposed JSMESS in 2011 and recruited the people who built the Archive's in-browser
  emulation, is the person to ask what metadata it should carry.
- **Why.** Emulators come and go, and a program's preservation shouldn't depend on one of them.
  Each emulator already has its own package format: microM8's microPAK, SIMH's `.ini` scripts,
  MAME's software lists. A cartridge describes a program once, and each emulator reads the parts
  that apply to it. It also lets museums and archives keep the package
  without keeping our code ([FOR-MUSEUMS.md](FOR-MUSEUMS.md)).
- **How: endosymbiosis.** Borrowed from MOOLLM's
  [character endosymbiosis](https://github.com/SimHacker/moollm/blob/main/skills/soul-city/CHARACTER-ENDOSYMBIOSIS.md),
  after Lynn Margulis: a complex cell keeps once-independent organisms alive inside it, each
  with its own DNA. The cartridge is the cell. Everything specific to one emulator lives inside
  it as that emulator's organelle, a folder that keeps its own format and is never flattened
  into a shared schema:
  - **configuration**: microM8's `.cfg` files, SIMH's `.ini` script, MAME's software-list entry;
  - **plumbing**: how that emulator attaches the media, boots, maps keys and connects devices;
  - **code**: microM8's Applesoft control programs, a SIMH do-file, the cabinet's per-program
    helpers such as the SIGWINCH handler that finds Forth's constant.

  `cartridge.yml` is the membrane. It describes the program in neutral terms and says which
  neutral fields each organelle translates to, so a tool can carry a setting from one
  emulator's organelle to another's without either losing its original. An emulator takes the
  neutral part and its own organelle and ignores the rest, and any organelle can be lifted out
  whole and run by its emulator alone. The layout and the rules are in
  [UPCYCLING-FORMATS.md](UPCYCLING-FORMATS.md#organelles-nesting-without-flattening).
- **Done.** Not yet. Today a cartridge is a JavaScript object in
  [`cabinet-programs.js`](../../apps/ties/src/lib/cabinet-programs.js), with its loading written
  as code for the cabinet only.
- **Planned.** The directory format below, with `cartridge.yml`; loaders in the cabinet that read
  it instead of code; then a second runner reading the same cartridges, SIMH first since it is
  already the cabinet's oracle, and microM8 for the Apple ][.

Every cartridge in `cabinet-programs.js` already does one of the things below by hand:

| Today | Does | Becomes |
|---|---|---|
| DUEL | binary tape, a loader tape, a five-word patch overlay | `tape` resources, a `load` step, a `patch` resource |
| SYMELEC | `.oct` image, symbols TSV, the 1972 listing, and its address-to-source map | `image`, `symbols`, `listing`, `source-map` |
| LP370 | three sources assembled together, DEC dialect | `source` × 3, an `assemble` step |
| HILO, LANDER | a program plus a shared library, `tapes/lib/readln.s` | `source` plus a `library` |
| FORTH | `sop.s kernel.s end.s` by `as7`, then two Forth files compiled on the machine | `assemble` with concatenation, then `tape-compile` |
| UNIX | a gzipped RB09 platter and a RIM boot tape | `platter`, `tape`, `read-in` |

## 1. A cartridge is a directory

Cartridges live in `cartridges/`, one directory per cartridge. That plural is the array of cartridges, the same layout as `cabinets/`, `devices/` and `cpus/` in [SAVE-FILES.md](SAVE-FILES.md#the-layout).

```
cartridges/forth-flowers/
  cartridge.yml        what it is, what it carries, how to build it
  flowers.fs           its own files, any kind
  README.md            the help article; HyperTIES renders it beside the machine
```

`cartridge.yml` lists **resources** and **build steps**, and refers to everything else by path.
What it says should make sense to any emulator of the machine. Anything only one emulator can
use goes in that emulator's organelle folder (`cabinet/`, `simh/`, `micropak/`), as described in
[the goal](#the-goal-the-package-is-not-the-emulator) above.
The design target is broader: the cartridge also declares the machine configuration: CPU,
memory, devices, ports, mappings, timing, interrupts, and host-facing adapters. Today the
cartridges are still JavaScript objects in `cabinet-programs.js`; the YAML below is a sketch of
the file format, and not every machine field is parsed and wired yet.

```yaml
id: forth-flowers
label: FLOWERS (2026)
parents: [forth]                     # everything of forth's, then these changes
machine:
  cpu: pdp7
  memory: { core_words: 8192 }
  devices: [teletype, clock, papertape, type340]
listing: { user: A2DEH }
resources:
  - { path: flowers.fs, kind: source, lang: forth }
build:
  - { step: tape-compile, image: $parent, tape: [flowers.fs] }   # on top of forth's image
demo: flowers
help: README.md
```

The parent `forth` cartridge can supply the machine wiring, so this child only needs to declare
the program-specific additions. A machine declaration is a **wiring plan** for the selected CPU.
It does not assume that all CPUs share one bus:

- **CPU and memory** identify the instruction-set plugin, word/address dimensions, memory banks,
  and regions or devices visible in the address space.
- **Devices** declare their abstract interface: methods, properties, status flags, events, and
  optional memory regions. The cartridge binds those interfaces to the selected CPU's actual
  mechanisms: PDP-7 IOT device/pulse/AC conventions; Apple II soft switches and game-port registers;
  PDP-10 channels, byte pointers, or interrupts.
- **Instruction contributions** are optional. A device may describe operations that can be exposed
  as guest instructions, but the CPU plugin must explicitly bind them to valid encodings and define
  their architectural effects. Fixed or incompatible ISAs use their native I/O mechanism instead.
- **Interrupts, flags, and timing** are mapped by the cartridge to the CPU's interrupt lines and
  scheduling rules. A device's abstract event does not assume every CPU has the same flag or
  interrupt model.
- **Adapters** translate between device interfaces and machine-specific protocols. A cartridge
  may select a built-in adapter or, where permitted, a trusted JavaScript module. Arbitrary
  JavaScript from URL-loaded cartridges is not evaluated: today's cartridge scripts use a
  constrained declarative vocabulary, and adapter code needs an explicit trust/capability boundary.

The layers a device is split into, from the person's hand to the emulator, are in
[DEVICES.md](DEVICES.md). This separation lets one device plug into unlike machines. For example, a mouse/keyset
instrument can become a PDP-7 light pen plus teletype input, or Apple II paddle values, pushbuttons,
and keyboard events. Only the cartridge's adapter changes; each machine keeps its own I/O. The configuration itself is inspectable and testable, so wiring
errors (overlapping addresses, unclaimed ports, invalid opcode bindings, or an interrupt with no
CPU route) can fail before a program starts.

**Resource kinds** are open-ended, and each one names who reads it:

| Kind | Example | Read by |
|---|---|---|
| `tape` | `duel.pt`, `rim.pt`, `boot.rim` | the paper tape reader, or a `read-in` step |
| `source` | `.s` (as7, dec, cambridge), `.fs` (Forth), a talk tape | an assembler or a compile step |
| `library` | `readln.s`, `rsp.fs`, `pen-to-tty.yml` | the same, shared by path across cartridges |
| `template` | a CA rule, a talk tape skeleton | `expand`, below |
| `image` | a core image (`.oct`, `a7out`, a saved core) | `boot` |
| `platter` | the UNIX RB09 image | the disk device |
| `patch` | DUEL's five words | applied after load, never folded into source |
| `symbols` | `symelec-symbols.tsv` | disassembler, memory panel, source view |
| `listing` | the 1972 assembler listing | listing/source view; parsed to build an address-to-source map |
| `source-map` | core address → listing line and expected word | memory panel, execution trace, source view; highlights source and detects divergence |
| `scan-map` *(planned)* | authoritative listing line → page and normalized rectangle(s) in the original scan, aligned through OCR tokens | synchronized scan/listing viewer; OCR text is a fuzzy-match witness, never replacement source |
| `table` | a cellular automaton lookup table | a device, or a deposit at a label |
| `session`, `demo` | recorded input ([session.ts](src/session.ts)) | the transport ([ROADMAP §11](ROADMAP.md#11-one-transport-and-a-demo-library)) |
| `save` | a Forth Animal tree, a SYMELEC ring file, a UNIX file | the program, by typing or the tape reader |
| `scripts` | pen and key handlers | the cabinet ([DESIGN.md](DESIGN.md#pen-events-and-cartridge-scripts)) |
| `doc` | a HyperTIES article, a picture | the reader |
| `model` *(planned)* | a glTF of a cabinet, the 340's round tube, a Teletype, a desk, a chair, a light pen | the scene (§6a); shared models live in a library cartridge |
| `character` *(planned)* | a Sims 1 person: skeleton, skin, suit, in VitaMoo's formats | the scene; Heinz, Mitch, Ken, dmr, Don, the robot |
| `animation` *(planned)* | a VitaMoo animation: sit, type at the Teletype, point the light pen, thread a tape | a character, driven by events (§6a) |
| `scene` *(planned)* | where models and characters stand, which device is bound to which model, and what each animation listens for | the scene view |

An unknown kind is carried and ignored, the way an older page plays a session with new event
kinds. A cartridge that uses a newer kind still loads in an older page, without that kind's
feature.

**Panels are opted into.** A cartridge lists the panels it needs, and a panel's chip appears
only when the running cartridge asks for it. RINGS already works this way: it shows only for
a program that says where its ring structure lives (`rings: { beg, end, roots }`), today
SYMELEC and the Forth with `rsp.fs`. The same entry turns on hearing the rings in the dance;
`rings.listen` tunes it (`{ quiet, most, say }`: how long the rings hold still before the
dance plays them, how many tones at most, whether to say what was drawn) or turns it off
with `false`. A Forth cartridge built on the base that adds `rsp.fs` and names its ring area gets
the 3D ring viewer, live on the rings the Forth is building, the same viewer PIXIE's
rings use. DUEL's game panel, read from core through its symbols, is the next opt-in panel.

## 2. Build steps, and the cache

A build is a short list of steps from a fixed vocabulary, the same rule as cartridge scripts:
data, no eval, because a cartridge arrives by URL.

| Step | In | Out |
|---|---|---|
| `concat` | files, in order | one source; the source map remembers which file each line came from |
| `expand` | a template and its parameters | a source |
| `assemble` | sources, a dialect (`as7`, `dec`, `cambridge`) | image, symbols, source map, listing |
| `tape-compile` | an image, Forth sources on tape | a new image, compiled on the emulated machine |
| `load` / `read-in` | tapes | core, the way the hardware does it |
| `patch` | core, a patch | core |
| `decode` | core, hints | sources (§4) |
| `verify` | two images | pass, or the first differing word |
| `table` | a rule | a lookup table (§5) |

`as7` has always assembled several files as one (`sop.s kernel.s end.s`), so concatenation is
just the order of the list. Our assemblers keep each line's file and line number, so an error
or a trace in `kernel.s` points at `kernel.s`, not at line 4,000 of a joined file.

**Content-addressed cache.** Each step's output is stored under the hash of everything that
went in: the step, the tool's version, its options and the hash of every input. Building the
same thing twice is a lookup. Changing one Forth file reruns only the steps downstream of it.
Forty cartridges that share one Forth kernel assemble it once. The cache lives in IndexedDB in
the page and in a directory under Node. Because the emulator is deterministic, the hash also
names the result, and CI can check it (§7).

## 3. Parents and mixins: many cartridges, one Forth

`parents` lists the cartridges a child is built on, in order. The first is its base, what it
is; any later ones are mixins, one capability each (a device, a library, a player's settings).
[@wwsff/flavors](../flavors/README.md) composes them: C3 precedence, the later parent winning,
`resources` matched by `path` and `build` steps by `id`. The child gets every resource and step
of its parents, then:

- adds resources;
- replaces a resource by giving the same path;
- removes one with `{ path: …, remove: true }`;
- appends build steps, or replaces one by id.

The parent can be in this repo (`forth`), in another (`gh:mitch/pdp7forth-carts/turtle@main`),
or at a URL. A child records the parent's content hash when it is saved, so a parent that
changes later doesn't silently change the child; updating is a choice, shown as a diff.

That gives the family Don asked for: one `forth` base, and any number of small cartridges that
are a single user-written `.fs` file each. The same goes for HILO's talk tapes, for CA rules
over one CAM base, and for SYMELEC with different saved drawings.

## 3a. Branching from a running machine [proposed]

To work out while flying the plane; this is the shape. A cartridge can start where its parent
left off. It has a parent, the parent's snapshot it starts from, a **recording** of what was done
from there, and its own starting snapshot, which is the machine after the recording plays. The
recording is the source; the snapshot is its cached result.

**Branch here.** Start a cartridge, record, and at any point stop and save a new cartridge: its
parent is the one running, its recording is what you just did, and its starting snapshot is the
machine as it is now. It is laying an egg ([§6](#6-live-coding-saving-and-laying-eggs)) with a
recording and a snapshot in it. Then branch again from there.

**A cartridge holds its own snapshots.** The branch is seeded with one snapshot, taken then, in
its own `snapshots/`. It never points into its parent's directory for a snapshot, and snapshots
never move between cartridges. A cartridge runs from what it holds; it needs its parent's
snapshot only to rebuild, and names that one by sha1 (`from: { cartridge: newsws-boot, snapshot:
<sha1> }`), never by path.

**Nothing is rewritten.** A saved snapshot, recording or disk image never changes. Saving again
makes a new one beside it, and the cartridge's `start` says which is current. So a rewritten
parent cannot break a child: the child still runs from its own seed, and the build sees that the
parent's sha1 is no longer the one recorded and offers the rebuild. Disks follow the same rule,
since a snapshot holds the kernel's memory and is valid only on the exact disk it was saved on
(SunOS 4.1.3 panicked with "free: freeing free frag" when blocks from an earlier visit were played under
one, [SPARCSTATION.md](SPARCSTATION.md)): a snapshot names its disks by sha1, and a changed disk is
a new version, the old one kept while anything names it. Storage keeps identical bytes once, by
sha1, so a copy costs nothing; a branch costs its one snapshot, 8 to 27 MB on the SPARCstation,
since a snapshot already carries only the blocks written over its disks.

**The NeWS workstation is the case in point.** One shared disk image with everything installed,
a cartridge that boots it, and every window system and demo a branch. A disk image is an object
of its own, with an id, which any number of cartridges refer to; people make their own too, in
the browser, and sync them to the server when they choose.

```
disks newsws-sd0, newsws-sd1   the system and source disks, everything installed

newsws-boot                 boots them; its snapshot is the login prompt
    newsws-openwin          log in as don, start OpenWindows 3 with owm
      newsws-nemacs         start NeMACS
        nemacs-pie-menus    a demo, which can have demos of its own, in sequence or as a tree
      newsws-hyperlook  newsws-psiber  newsws-hyperties ...
    newsws-news11           NeWS 1.1 on the console
    newsws-x11-olwm         X11 with olwm
```

Each child is small: a recording and a snapshot, and everything else inherited. A demo's children
are its next steps: a chain of them is a sequence, several are a menu of where to go next, the way
a cartridge's hot views are ([§6b](#6b-making-and-showing-views-todo-design-only)).

**Rebuilding the tree.** A child records its parent's content hash (§3) and the sha1 of the
snapshot it started from, so a new disk version or a fixed `Lite.ps.3.0` in a parent marks every
branch below it as out of date. The build replays
each child's recording from its parent's new start, base first, and saves new snapshots. Updating
stays a choice, shown as a diff. The SPARCstation does this now for its recipes
([sparcstation/RECIPES.md](sparcstation/RECIPES.md)): a recipe starts `from: { snapshot }`, plays
steps and saves a snapshot, and `sparc-snap.mjs rebuild` replays every recipe that starts from a
rebuilt one. The cartridge tree is that, for every machine and every person.

**A recording is a program.** It is written into the cartridge as YAML, `recordings/<slug>.yml`,
with the sha1 of the parent snapshot it was applied to. An interpreter runs it against a snapshot
of a virtual machine and returns the machine, and a snapshot if it saves one. The YAML is code and
editable data at once: clean enough to read, edit, copy and paste, parameterized, spun into
loops and woven into conditionals. Doing things on the machine is how the code gets written:
programming by demonstration, Snap! from the ground up, with blocks as another view of the same
YAML. Its steps are the devices' own events, each device in its own dialect, so a recording made
on one machine plays into the same devices on another
([EVENT-STREAMS.md](EVENT-STREAMS.md)).

The SPARCstation's recipes ([sparcstation/RECIPES.md](sparcstation/RECIPES.md)) are the first
version of the language, and run today: `type`, `click`, `point` and `drag`; waits on what the
machine shows (`wait: { see: png }`, `wait: { stable: S }`, `wait: { console: text }`); `check`;
`shot`; `save`, which returns a snapshot; `define`, named steps with an argument; and `repeat`,
with `${n}` the pass. What it needs next:

- **Parameters**: a recording declares its inputs with defaults (a user name, a file, which
  window system), as a catalog entry's `inputs` do (§7a), so one recording serves many branches.
- **Conditionals**: `if` and `else` on what the machine shows (`see`, `console`, a `check`);
  `switch` on which of several pictures is on the screen, the way a select picks the first
  ready input; and `until` for waiting loops. So a recording copes with a dialog that appears
  only sometimes, and a demo goes one way or another by what came up.
- **Loops over scripts**: a demo or a macro played over and over, or over a list (each window
  system, each file), as a step of another script.
- **Recording into this form.** The page turns what a person does into these steps: typed text
  as `type`, a click as `click` at a place found by a picture of it where one can be cut, and a
  `wait` on what appeared wherever the machine took time. The raw events, keys and mouse by time,
  are kept beside it, since only they replay exactly from an identical start; the steps are what
  replays after the parent changes, and what a person edits.
- **The other machines.** The same vocabulary over each machine's own devices: the PDP-7's
  teletype, light pen and switches, the Apple's keyboard and paddles, the PDP-10's terminal.

**The screen angel plays them.** The interpreter is the screen angel, which already reads the
screen to offer or perform an app's moves (§7a). It plays recordings, demos and macros, with
their switches, ifs and loops, against whatever machine it sits on. It is to every program on
every machine here what keyboard macros and the Elisp interpreter are to Emacs: record what you
do, replay it, edit it as text, give it a counter and a question to ask, and grow it into a
program. Emacs could do that only inside Emacs; the angel does it from outside, by what is on
the screen and what goes into the keyboard and mouse, so the programs it drives need no changes.

**People's own.** Anyone signed in with `snapshot:save` branches cartridges of their own, kept in
their own storage ([ACCOUNTS-AND-LIBRARY.md](../../server/ACCOUNTS-AND-LIBRARY.md)); publishing
puts one in the library.

**In the same microworld.** SqueakJS and Snap! come in as cartridges with engines of their own,
a Squeak image as the snapshot and a Snap! project as the files, in the same room as Self 4.0 on
the SPARCstation: Morphic in Self, and in the Squeak it went on to, side by side. Snap! as a CPU
or a device of the cabinet is in
[ARCHITECTURE-AND-LINEAGE.md](ARCHITECTURE-AND-LINEAGE.md).

**[open]**, to settle as it gets built:
- who owns a branch of someone else's cartridge, and what changes when the parent's owner
  updates it;
- import and export: a branch as a zip, as a git directory, as an Internet Archive item;
- how much of the raw events a recording's steps keep, and how a picture to wait for is cut
  from the screen when it is recorded;
- branching and merging: two branches of one parent can't merge their memory, so a merge
  combines recordings and replays them.

## 4. Live decoding: from a binary back to source

The disassembler already runs in the page ([disasm.ts](src/disasm.ts)), and the assemblers do
too. So decoding runs in the page, as a panel and as a build step.

1. **Load the binary** the way the cartridge always did (DUEL: RIM, FunnyFormat, patches after).
   Record which words the loader wrote.
2. **Code or data.** Trace from the start address and the interrupt entry through `jmp`, `jms`,
   skips and known tables. Running the game with an execution map is a second witness: every
   word the CPU fetched as an instruction is code, every word the 340 fetched is a display word.
3. **Emit sources**, one file per region, with labels named by address (`l1157`). Data as octal,
   display lists as display words.
4. **Assemble them and verify**, word for word against step 1. This runs on every edit, so the
   panel shows a green bar while the decode is still exact and the first differing word when it
   isn't.
5. **Name and comment**, by hand or with an LLM's help, one name at a time, verify green after
   each. Names and comments are the only change; the words stay identical.
6. **Factor.** Lift a routine that recurs into a `library`, a fragment into a snippet, a family
   of near-copies into a `template` with parameters. Verify still green.

The result is a new cartridge whose parent is the binary one, replacing the tape with sources,
with `verify` in its build against the original image. The tape stays in the cartridge as the
witness. [ROADMAP §15](ROADMAP.md#15-duel-from-tape-to-source) is this, done for DUEL first;
the same panel then serves every symbol-less tape from Oslo.

**Templates** are sources with named holes and a parameter list with types and defaults. `expand`
fills them, and nothing else: no conditionals, no loops. Anything cleverer is a variant
([DESIGN.md](DESIGN.md#cartridges-and-live-coding), "Variants are copies, not ifdefs") or code
on the machine.

## 5. The cellular automata machine, as cartridges

The CAM base ([DESIGN.md](DESIGN.md#cam-on-the-pdp-7-a-cam-off)) is a cartridge: Mitch's Forth,
Don's rule compiler in Forth, the CAM-6 device. Each rule is a child of it with one file:

```yaml
id: cam-life
parents: [cam6]
resources:
  - { path: life.fs, kind: source, lang: forth }       # the rule, in CAM-6 Forth
  - { path: life.lut, kind: table, built: true }       # compiled by the machine, kept
  - { path: README.md, kind: doc }                     # the CelLab-style article
build:
  - { step: tape-compile, image: $parent, tape: [life.fs], type: "TAPE\r" }
  - { step: table, from: device, out: life.lut }       # read the table the Forth built
```

- **The Forth builds the lookup table** on the emulated machine, exactly as on a 1987 CAM-6.
  The `table` step reads it back out, and the cartridge saves it as a resource.
- **Save all three**: the rule's source, its compiled table, and a core image with the rule
  loaded. The source is the truth; the table and image are cached results with their hashes,
  so loading one is instant and rebuilding it proves it.
- The CAM-off's plain-assembly side is the same rule as a `template` expanded into PDP-7
  assembly: one card, two implementations, both from cartridges.

## 6a. Scenes: the machine, the room, and the people at it

A cartridge can carry a scene: 3D models of the computer, its racks, the desk, the input devices,
and the people operating it, animated by what the machine is actually doing. The look is in
[MANIFESTO.md](MANIFESTO.md) (abstract people, real machines) and [PORTRAIT.md](PORTRAIT.md)
(the tube on curved glass). This is how a cartridge carries it.

**Like a Sims object.** A Sims 1 object came with its own models, animations and code (its
behavior trees), and dropped into any house. A cartridge is the same kind of thing: tape, sources
and docs, and also the models and characters that show it being used.

- **PIXIE** carries a Sims 1 Heinz Lemke at the PDP-7, working the light pen and the Teletype,
  in the Eames shell chair.
- **UNIX v0** carries Ken Thompson and Dennis Ritchie, with their own animations.
- **FORTH** carries Mitch Bradley.

The characters are retro Sims 1 people animated by [VitaMoo](https://vitamoo.space), Don's open
source TypeScript reimplementation of The Sims 1 character animation system.

**Shared models, by mixins and `library`.** The machine itself, its optional devices, round
vector displays (the 340, the Type 30), large raster framebuffers, keyboards, mice, light pens,
joysticks, buttons and paddles are models in a shared library cartridge. A program's cartridge
picks the ones its machine configuration has. A PDP-7 without a 340 has no round tube in the room.
The scene follows the configuration, so it can never show a device the machine doesn't have.

**The model is bound to the device.** Each model in the scene is bound to a cabinet device or a
device event:

- the 340 model's tube face is the phosphor texture of the 340 device;
- the Teletype's platen is the teletype panel's paper;
- the console lamps are the CPU's registers;
- the light pen model goes where the pen device is pointing.

A character's animations listen for the same events: a keystroke plays a typing gesture, a pen hit
plays a point-and-press, a tape mount plays threading the reader. Animation is decoration driven
by the machine, never the other way round. It can't change what the program does.

**Virtual devices, driven by real ones or by demos.** The scene models the *virtual* input devices,
the ones the emulated machine sees. A real person moves them with real devices: a mouse or a touch
as the light pen, a keyboard as the Teletype, a gamepad as the console switches. A recorded
`session` or `demo` moves them the same way. So a demo plays back as Heinz at the machine, pointing
and typing exactly what the session recorded, and a live user's own input appears as the
character's hands. The binding from a real device to a virtual one is the cartridge's, as it is
today for keys and switches.

## 6b. Making and showing: views [todo, design only]

To design, not to build yet. Starting a cartridge is two steps that are mixed together today.

**Making the stuff.** The cartridge builds everything it has on the page: any number of
machines and CPUs (a SimCityNet host and its guests, a PDP-7 beside its 340, an Apple II), each
one's devices and displays, and every panel and component (memory, trace, source, snapshots,
network). Making a display does not show it. A display with no view costs nothing, as the
SPARCstation worker already works: a screen is drawn only while it has a canvas.

**Showing the parts.** Then a **view configuration** loads, which says which displays and panels
are open, where, how big, popped out or not, zoomed and scrolled. A view is data: named, saved,
and many per cartridge. Switching views changes only what is shown, never what runs.

The catalog's `runs` mixes the two now: `screens: [bwtwo, cgthree, cgthree]` and `desktop` build
the machine, and `show: [cgthree]` is a view. `show` moves into a `views` list with a default.

**Hot views.** A cartridge offers a menu of named views. Picking one goes there, and ECG blends
between view configurations ([VIEW-BLENDING.md](../ecg/VIEW-BLENDING.md)), so going to another
view is a move rather than a jump, and resizing a panel moves the blend toward the views where it
is that size.

**The window manager.** A display and panel manager more capable than today's outline, popout and
to-top replaces them, and its saved state is a view. A user's own views go in their library
directory in storage and published ones in their cartridges in the library ([ACCOUNTS-AND-LIBRARY.md](../../server/ACCOUNTS-AND-LIBRARY.md)).

## 6. Live coding, saving, and laying eggs

Every edit in the page, of any resource, makes a **working copy**: the cartridge plus a stack
of changes, kept in IndexedDB, never lost on reload. Things that become resources the moment you
make them:

- an edited source, or a new one;
- a save file: the running Forth's Animal tree printed as source, a SYMELEC ring file, a file
  written inside UNIX;
- a recording or a demo, from the transport;
- a core image, saved from a running machine;
- a decoded and commented source (§4).

**Laying an egg** turns a working copy into a new cartridge: a child whose parent is the one it
came from, carrying only what changed, with a name, a label and who made it. It lands as a
visible object (the cabinet's menu, the rack), unhatched until it goes somewhere. This is
Screen Angel's egg ([EGGS.yml](https://github.com/SimHacker/MicropolisCore/blob/main/apps/screen-angel/EGGS.yml)), "a promise
with a location": the pending thing is the publication, and the egg shows where that has got to
(§7). Hatching is the merge and deploy. An egg can also be downloaded as a zip and never
hatched.

**Clone** is laying an egg from a cartridge without changing anything, to start from it.

## 7. Git: your own repo, a pull request, CI, deploy

A cartridge directory is plain files, so git is the store and GitHub is the sharing. The page
offers three destinations ([KEEP-AND-SHARE.md](KEEP-AND-SHARE.md) extends them to every
snapshot, with hyperties.org between the browser and GitHub):

| Where | Who | How |
|---|---|---|
| **This browser** | anyone | IndexedDB; download and upload as a zip |
| **Your own repo** | you, with push rights | a commit straight to the branch you choose |
| **Someone else's repo** | anyone with a GitHub account | fork, branch, commit, open a pull request |

The page decides which path from the repo's permissions, not from a setting: if you can push,
it commits; if you can't, it forks and opens a PR, the same way everyone contributes to anything
on GitHub. Writing to your own repo needs nothing from this one. A cartridge loads straight
from any repo (`/machine/?cart=gh:you/your-carts/flowers@main`), built in your page, so your
repo is already a published cartridge library, no CI needed.

**Committing from the page.** GitHub's Git Data API writes blobs, a tree and a commit, and
moves the branch, in one round of requests; no clone. A one-file change is one commit with one
blob.

**Credentials.** A GitHub App, asking only for repository contents and pull requests, and only
on the repositories the user picks. The token is held by the ties server in the user's session
(the session cookie already exists, [auth.js](../../apps/ties/src/lib/server/auth.js)), never
in the page's storage, where any script on the page could read it. The page asks the server to
commit; the server checks the request and makes the call.

**CI.** [`pr-checks.yml`](../../.github/workflows/pr-checks.yml) already builds every app on
every PR. It gains a cartridge check, headless under Node, the way the tests already boot
programs:

- `cartridge.yml` parses against the schema, every path resolves, every kind is known or
  carried;
- every build runs, and every `verify` passes;
- a cartridge that records `expect` hashes for its outputs reproduces them, so a PR that
  claims to change only a comment can't change a word;
- size and step limits, so a PR can't make CI build forever.

The PR shows the result as a comment: what changed, the built image's hash, and a link to try
it (the PR's own branch, loaded by URL). Merging to main deploys through
[`server-deploy.sh`](../../scripts/server-deploy.sh) as now, and the cartridge appears on
hyperties.org. The egg's states are the PR's: laid, pushed, checks running, checks passed,
merged, live. Each is a GitHub event, so the egg can show it without polling a person.

**What review is for.** A cartridge can't escape the emulator, and its scripts can't run
JavaScript, so a reviewer is judging content and taste, not reading for exploits. Two things
are still checked by people: help articles (rendered markdown, sanitized like every article)
and anything that claims to be a period program, which needs its provenance said in its README.

## 7a. The catalog: one browser for every machine

The PDP-7 and the Apple ][ run under one interface: a browser of everything that can run, the
running machine's display, and the panels that machine supports. What the browser shows is a
**catalog**, assembled from entries that can live anywhere.

**Items point at cartridges [proposed].** Cartridges are one flat set, each with a unique id,
inheriting from each other by id, never nested in each other. What a list shows is an **item**: a
light reference to a cartridge, like a post with a link in it, that says something about it in
that context. An item delegates everything to its cartridge and overrides what the context needs:
a better title or description for that list, extra tags. One cartridge can be an item in any
number of lists: a category, a "top ten", a guide's tour, a person's favorites. Today an entry is a
cartridge and its one item at once, and `also:` lists it in more places with no overrides. The
split gives each listing its own words, and leaves the cartridge one object.

**An entry declares where it appears.** The tree the user browses is independent of where files
sit on disk. The Machine Room's own catalog is a tree of rooms, after MOOLLM's room skill
([machine-room/](machine-room/), [packages/catalog](../catalog/README.md)). A `catalog.yml` holds one entry, or `entries:` and `folders:` lists, and can sit beside
the thing it describes, in another package, at a URL, in a `gh:` repo, or in the browser's own
storage:

```yaml
entries:
  - id: lcp-4am
    title: Little Computer People (4am crack)
    path: games/simulations/little-computer-people   # its home, and its URL
    also: [people/david-crane]                         # listed here too
    was: [apple2/lcp]                                  # old paths, redirected
    tags: { machine: apple2, year: 1985, publisher: activision, by: [david-crane] }
    runs: { machine: apple2, disk: little-computer-people/lcp-4am-side-a.dsk }
folders:
  - { path: games, title: Games }
  - { path: games/simulations, title: Simulations }
```

- **Paths are slugs.** Lower case, digits and hyphens, one per level. A folder's title is declared
  once, in a `folders:` entry; without one, the browser title-cases the slug. Titles can then
  change and carry any punctuation ("Apple ][") without breaking a link.
- **Folders come from paths.** A folder exists when some entry's path passes through it. A folder
  entry adds a title, a description or an order, nothing more.
- **Runnable is a property, not a kind.** An entry with `runs:` boots something; one without is a
  container. An entry can be both, such as a program whose saved games sit under it.
- **`also:`** lists the entry in more places; its URL stays its `path`, so a link means one thing.
  **`was:`** keeps old links working after a move.
- **Titles are named for the person reading a list**, every cabinet's alike, so that all the
  titles together, or a folder such as Games that holds several machines, fall into clumps by
  machine, and each says what you will get:
  - **The machine first**, as people called it: "PDP-7", "PDP-10", "Apple ][", "SPARCstation",
    and later "Macintosh" and the rest. It is the title of the machine's saved filter here,
    `machines/<slug>`, which is what the `machine` tag's value reads as.
  - **Then the program, without its system or versions** (Don, 27 December 2026): "PDP-10
    Zork", "PDP-10 MUD", "SPARCstation Self", "SPARCstation HyperLook". The system and the
    versions are in the description. The system is in the title only when the entry is the
    system ("PDP-10 ITS", "SPARCstation Solaris 2.1"; on the Apple its system disks and
    environments, "Apple ][ DOS 3.3", "Apple ][ ProDOS 8", "Apple ][ Pascal"), and a version
    only when two entries would otherwise share a title ("SPARCstation Netscape 1.0" and
    "SPARCstation Netscape Navigator 4.61"), or a window system tells two apart ("SPARCstation
    NeMACS" and "SPARCstation NeMACS on NeWS 1.1").
  - **Then the thing, by its own historic name and spelling**: DUEL, MACSYMA, "SimCity,
    HyperLook Edition".
  - **How it starts is a glyph, not a word.** The catalog's lists, the page's heading and the
    tab's title put 🥾 before an entry that boots from power on and 📸 before one that resumes a
    snapshot (`runs.snapshot`), ready to use. A system with both is two entries with one title,
    "🥾 SPARCstation SunOS 4.1.4 NeWS Workstation" and "📸 SPARCstation SunOS 4.1.4 NeWS
    Workstation". A screen reader hears "boots from power on" or "resumes a snapshot" after the
    title instead of the glyph's name. A snapshot saved in the browser is listed under its entry
    with 📸 too.
  - **Each entry has a picture of itself, and the cartridge says how to make it again.**
    `picture:` is the thumbnail in the tree and the picture on the entry's card; a machine's
    defaults give its panel or nameplate until an entry has its own. `shot:` is how it is made,
    so it can be made again whenever the program, the snapshot or the emulator changes:
    - `from`: what is pictured. `paper` is the console's last lines as text (ITS, TOPS-10, the
      PDP-7's teletype programs such as HILO and LANDER); `340` is the Type 340's last frame
      (DUEL, SYMELEC); `screen` is the framebuffer (the SPARCstation, whose snapshot recipes
      already save it).
    - `steps`: input that brings the program to a moment that looks like itself, run after the
      snapshot loads, or after the boot when there is none: `type` (text; `\r` is Return, `\e`
      Altmode, `^X` Control-X), `wait` (text the console prints), `run` (seconds of machine
      time). Zork opens the mailbox and reads the leaflet; MACSYMA integrates; the TOPS-10
      monitor types HELLO.MAC and runs it; MUD makes a new persona and walks west; SYMELEC and
      the light pen test play their own Demo (`demo`); DUEL's ships fly on its console
      switches (`switches`, held down is 0); HILO halves its way to the secret, which the
      headless machine picks the same every time; LANDER flies the tracking pilot's burns to a
      perfect landing; Mitch Bradley's Forth draws a flower of squares with the turtle; Turing,
      the Data Hand and the Ultimate Data Hand take the word the page types ahead for them;
      PDP-7 UNIX logs ken in and runs `ls` and `date`. The steps run on a copy, so the snapshot
      stays as it was made.
    - `rows` and `cols`: how much of the paper is pictured, its last lines. `refresh`: how many
      cycles of the 340's strokes make its picture, each stroke once at its brightest, since a
      frame arrives in pieces. A Forth program that draws a frame every 600,000 cycles, such as
      the Data Hand, needs that many; more lays two frames over each other.
    - `shots:` (planned): several moments instead of one, each a `shot` whose steps go on from
      the one before, so a catalog card can step through them: Zork from the mailbox to the
      house, DUEL's ships closing, a city before and after its monster. Each is made the way
      one `shot` is, so the whole series can be made again.

    `scripts/catalog-pictures.mjs [id...]` replays each entry's `shot` headless (ITS from its
    snapshot; TOPS-10 booted from its packs and logged in as the page does it, for the monitor
    and MUD; the PDP-7's programs booted fresh, HILO, LANDER and UNIX on paper, SYMELEC, the
    light pen test, DUEL and the Forth programs on the 340; the Forth programs built as the
    page builds them, kernel and rings assembled, their files compiled on the machine, with
    their devices and the page's waving hand; the Apple apps in `disks/apple2/APPS.yml` booted
    on the Korz Apple ][+ from their first start's disks, or the shot's `start`, with `insert`
    and `actions` steps that do what the app's action buttons do, pictured as a PNG; not the
    SPARCstation, whose snapshot recipes save their own screen), writes
    `apps/ties/static/pictures/shots/<id>.svg`, and sets the entry's `picture:` to it with
    `?` and the first eight hex digits of its SHA-1, leaving the YAML's comments alone. Paper
    and 340 pictures are SVG: the paper's lines (`src/save/picture.ts` `paperSvg`) in a
    monospaced face on its color, as wide as the longest line and then made 4:3, and the 340's
    segments as `media.ts` `toSvg` draws them. A snapshot saved in the browser gets its picture
    the moment it is saved: the machine's page draws what its console or screen shows into
    `PICTURE.svg` or `PICTURE.png` in the snapshot's directory, the name `sparc-snap.mjs`
    already gives a SPARCstation snapshot's main screen, and the tree and the snapshots panel
    show it.
  - **The tags say all of it and more**, for search and the trees by facet: the machine always,
    the system even where the title leaves it out, and the year, the authors, the publisher and
    the language.
  - **Slugs stay when titles change.** Links to them are out in the world. A slug that has to
    change keeps the old one in `was:`, and the old URL redirects.
- **The main tree is by machine, then system, then program, then variation**:
  `pdp-10/its/its-zork`, `pdp-10/tops-10/mud`, `sparcstation/sunos-4-1-4/self-4`,
  `apple-ii/apple2-zork`. Telling the hardware from the system is the directories' job, not the
  slug's, but a slug is unique across the whole catalog, so it means one thing wherever it
  turns up: when two things share a name, the slug carries the shortest qualifier that tells
  them apart (`its-zork`, `apple2-zork`), never the whole path (not `pdp-10-its-zork`). An id is
  unique too.
  - **A pack and its variations**: the Apple's Zork I, II and III are one cartridge, and which
    game comes up is a choice made at run time from its starts. A variation can also be a
    child cartridge that inherits the pack and picks the start (`apple2-zork-ii`, Zork II first),
    when one is worth a link and a title of its own.
  - **The categories pull entries in by tags**: Games, Languages, Applications, Operating
    Systems, Diagnostics and Devices are saved filters (`query:`) on facets such as `kind` and
    `genre`, so an entry is in every category its tags put it in, and in other places by
    `also:`, while its URL stays its home in the main tree.
  - **Now it is the other way round**: the categories are the folders (`games/zork`) and
    `machines/<slug>` the filters. The move to the main tree keeps each entry's slug, puts its
    old path in `was:`, and tags every entry with what its old folder said, so no link breaks
    and no category loses anything. On the way there: a saved filter can hold narrower ones,
    listed before its entries, so each machine starts with its systems
    (`machines/sparcstation/sunos-4-1-4`, query `system: sunos-4-1-4`; `machines/pdp-10/its`), and
    an empty one is not shown. Other categories across the machines are filters on the tags
    that matter: Window Systems (`window-system`: `news`, `x11`), People and Companies (`by`) and
    Decades (`year`, a decade's ten values). A filter on one value names that value wherever
    the tag is shown and searched (`system: its` reads "ITS").
  - **Lists sort numerically** ("PDP-7" before "PDP-10"), and an entry's `order` ranks it only
    among its own machine's entries, so a sequence such as the PDP-7's Forth programs never
    breaks another machine's clump.
  - **A new machine** gets its `machines/<slug>` filter with its name, its `machine` tag, and
    entries titled with that name; the cabinet's catalog test fails on a title that does not
    start with its machine's.
- **Tags have facets**: `machine`, `year`, `genre`, `by`, `needs`, any key. A value is a string or
  a list. Besides the tree, the browser offers a flat list filtered by tags and a tree by one
  facet (by year, by machine). A folder entry with `query:` instead of children is a saved filter,
  like Steam's dynamic collections: `{ path: forths, query: { tags: { language: forth } } }`.

**URLs use the same hierarchy.** `/machine/<path>` opens the entry at that path. A path in some
entry's `was:` redirects to its new home. The query adds run-time configuration:

```
/machine/languages/forth/apple-ii-forth/forth/?with=player/don&baud=19200&speed=4
```

- **`with=`** adds mixins after the entry's own parents, in order, so later ones win: the same rule
  as `parents`.
- **Every other parameter is a value**, by dotted path (`serial.baud`) or by an alias the entry
  declares (`baud`), applied last.
- **A link is something anyone can send anyone**, so the entry decides what a URL may change. It
  lists the mixins a URL may add (`mixins: [forth-ok, player/*]`) and its **inputs**, each with a
  type and a default (`inputs: { baud: { path: serial.baud, type: integer, default: 9600 } }`).
  Anything else is ignored, and the page says what it ignored. A mixin from a `gh:` repo or a URL
  loads only if the entry allows that source.
- **The address follows the machine.** Changing the speed or plugging in a card rewrites the URL
  with `replaceState`, so the address always reproduces what is on screen, and **save as entry**
  turns it into a catalog file of your own (an egg, [§6](#6-live-coding-saving-and-laying-eggs)).
- **Entries, URLs and fences convert to each other.** An entry (`parents`, `with`, values), a URL (path, `with=`,
  values) and an article's `yaml cabinet` fence say the same things, and each converts to the
  others. [`cabinet-url.js`](../../apps/ties/src/lib/cabinet-url.js) already makes a URL into the
  fence's spec; the catalog generalizes it.
- **Composition happens in the page.** `@wwsff/flavors` composes in the browser, with files loaded
  only when used. A baked entry runs without composing; an entry with run-time mixins is composed
  once and cached by the entry, its mixins and its values.

**Everything loads when used.** The catalog index is small: ids, titles, paths, tags, what each
entry runs on and needs. It is the only thing the browser loads up front. Machines, devices,
panels, tapes, disks and sources are dynamic `import()`s, fetched when an entry boots that needs
them, the way the microM8 module and its disks already are. The offline bundle still carries
every chunk, precached rather than inlined.

**Panels are matched to machines.** A machine adapter (the PDP-7, microM8, the Turing engine,
later CAM-6) boots a composed entry and declares what it **implements**; a panel declares what it
**requires**, and its chip shows only when the running machine implements all of it. A panel that
belongs to one program (RINGS, DUEL's game panel) also needs the entry to ask for it.

| Panel | Requires | PDP-7 | Apple ][ |
|---|---|---|---|
| memory, heat map | `memory`: word size, address space, read | yes | after the memory port ([MICROM8.md](MICROM8.md#order-of-work) step 3) |
| registers | `cpu.pdp7`, `cpu.6502` | yes | a 6502 panel |
| teletype | `serial` | yes | the 2651 card's line |
| drives | `drives` | | yes |
| rings, DUEL | the entry asks | per program | |

**Where the names come from.** Each of these solved one part already:

- [Desktop Menu Specification](https://specifications.freedesktop.org/menu-spec/latest/):
  `.desktop` files declare `Categories=`; a separate menu file lays out the tree.
- Smalltalk's System Browser: each class declares its category string, and the browser builds the
  tree from the strings, wherever the code came from.
- The Sims' Buy Mode: each object declares a function sort and a room sort, two facets of one
  catalog, independent of the file it shipped in.
- Gmail's nested labels: a label with slashes is a tag and a place in a tree at once.
- [Debtags](https://wiki.debian.org/Debtags): faceted tags, `facet::value`.
- VS Code's `contributes` and `activationEvents`, and Eclipse's `plugin.xml` before it: the
  manifest is read up front, the code loads on activation.
- COM component categories: Implemented and Required Categories, so a container hosts only the
  controls it can support. Here, machines and panels.
- MAME: machines made of devices in slots, software lists matched by `compatible`, parents and
  clones.
- [libretro](https://docs.libretro.com/): cores loaded on demand, info files that declare what each
  core runs, and Explore, a faceted browser over a database of games.
- Hugo's `aliases`, and MediaWiki's redirects: old addresses kept alive after a move.

**Done:** [`@wwsff/catalog`](../catalog/README.md): entries, the tree, facets, search, and URLs
with run-time mixins and inputs, with entries for every cabinet program and every Apple app.
The shell at `/machine/<path>/` (`apps/ties/src/lib/CatalogShell.svelte`): the catalog as a tree,
a list or by any facet, with search and tag chips, beside the entry it shows. Every catalog path
and old program path is a prerendered page; old paths and `?program=` move to the entry's own
path. Machine adapters (`machines.js`) are imported when an entry first needs one; a link to an
entry on the other machine reloads the page. One PDP-7 applet serves every PDP-7 entry: its
program menu goes to the picked program's entry, and a new entry switches its program.
An Apple entry is an app (`disks/apple2/APPS.yml`), not a floppy: its disks named by what they
are for, its starts (which disk goes in which drive), its moves (a disk to insert and a key to
press when the program asks, such as turning Little Computer People over), and a character
bridge (Wizardry) that reads the characters off the disk the game writes. `AppleApp.svelte` puts
every one of these on a button, so a player does by hand what a screen angel would do for them;
a start that needs another profile reloads and starts after. `/microm8/` lists every app's disks.
An entry or app with `enabled: false` is one that does not work yet (in November 2026, Wizardry
and Apple Logo II): it keeps its address, which says so, and the tree, list, facets, featured
entries and the Apple page's disk menu leave it out unless the URL has `?all`. The default is
`SHOW_ALL` in `@wwsff/catalog`, until a settings page lets a person choose.
**Planned:** a screen angel that reads the screen and offers or performs an app's moves at the
prompt it names; writing edited characters back to a disk; the capability registry and panels
chosen by it, URL write-back for inputs, save as entry, then the steps below.

**Media packs [to do] (Don, 26 December 2026).** A cart carries packs of removable media beside
its disk images: a CD pack, a floppy pack, a tape rack. Each medium has a title, a description, a
URL for its image (fetched by range, as the SPARCstation's disks are) and where it came from, and
the pack is paged through as the disk images are. Picking one puts it in the running machine's
drive: an ISO in the SPARCstation's CD drive ([SPARCSTATION.md](SPARCSTATION.md), `sr0` on SCSI
target 6), a floppy in its floppy drive or the Apple's Disk II, a tape on the PDP-10's drive; eject
takes it out. A person can add their own media to a pack, kept in the browser's storage beside
their written blocks, and a cart can take a pack from another cart. The Node player already does
this for a recipe (`machine.cdrom`, `event: [cdrom, insert, IMAGE]`), which is how software is
installed from Sun's CDs onto a disk image; the first CDs are NeWSprint 2.5 and The Printer's
Palette, volume 1, which wait to be published until their packs exist.

**Cassettes.** The Apple ]['s cassette port reads and writes audio: a tape is a sound file (WAV),
played into the port for `LOAD` and recorded from it for `SAVE`, so a tape pack holds sound files
as a CD pack holds ISOs, and old tapes captured as audio load as they did. Once a person signs in
and has storage of their own, `SAVE` records to a new tape in it, named and described like any
medium, and a tape can be shared with others, as a link or into a cart's pack.

## 7b. Programs from other sites: framed, or mounted

A program that already runs in the browser on its own site can be an entry without being
copied here. There are two ways in, and an entry says which (`runs.machine`).

- **Framed** [built for Micropolis]: the machine page puts the program's own site in an iframe
  and talks to it by message. The program answers a small set of calls from the origins it
  allows: `take` and `put` for snapshots, and whatever else it offers (Micropolis: `ticks`,
  `restart`, `step`, `dispatch` a command), each `{ <name>: 'call', id, method, args }`
  answered by `{ <name>: 'reply', id, ok, result | error }`, and it says `ready` to its parent.
  The page's shelf, snapshots and outline work as for any machine
  (`apps/ties/src/lib/machines/MicropolisMachine.svelte`). The frame keeps the program's styles,
  keys and settings apart from the page's, it always runs the program's latest deploy, and its
  site keeps its own settings. Every answer is copied across, and the page can read only what
  the program chooses to send.
- **Mounted** [built for Micropolis]: the page loads the same deployed code from the program's
  site (GitHub Pages sends `Access-Control-Allow-Origin: *`) and mounts it into a box on the
  page: `import('https://micropolisweb.com/embed/micropolis.js')`, then `mount(box)`, which
  returns the port itself. One source and one deploy serve both. The page then shares memory
  with the program: the engine's heap and maps as typed arrays, its functions to call, its
  command bus to subscribe to, with nothing copied. That is what live views of the engine's
  structs and maps need, and links from a panel to the code behind it. The cost is sharing a
  page: styles must be scoped, window key listeners must yield to the page's, two Svelte
  runtimes run side by side, and the program's settings live under hyperties.org.

Micropolis has both, as two entries (`applications/micropolis` and `applications/micropolis-mounted`, one adapter, `MicropolisMachine.svelte`), so the trade-offs can be seen and measured: load time,
memory, input latency, snapshot time. Other programs suited to framing with a message bridge:
Snap!, SqueakJS, Craig Latta's Caffeine, and Unity WebGL builds, which already talk to their
page through `SendMessage` and `.jslib` plugins.

Once programs answer by message, the room can wire them to each other as well as to itself:
Snap! sending its turtle's strokes to the PDP-7's or PDP-10's 340 display to be drawn, or
asking Micropolis for its population and drawing the graph, or a city's disaster ringing the
PDP-10's console. The room is the switchboard: each program offers its calls and events, and a
page connects one's events to another's calls.

## 8. Order of work

0. **The catalog** ([§7a](#7a-the-catalog-one-browser-for-every-machine)): entries for every
   program and disk where they are, then one browser page over them; machine adapters for the
   PDP-7 and microM8 behind one shell, with panels chosen by what the machine implements; the
   PDP-7 programs and microM8 imported lazily. Accept: `/machine/` and `/microm8/` boot
   everything they boot today, from one page.
1. **Cartridges as files.** Move each object in `cabinet-programs.js` into
   `tapes/<id>/cartridge.yml`, with a loader that interprets the steps. Accept: every program
   boots the same, and its tests pass unchanged.
2. **Build cache.** Content-addressed, IndexedDB and Node. Accept: a second boot of FORTH
   assembles nothing.
3. **`parents`**, composed by [@wwsff/flavors](../flavors/README.md). Accept: a one-file Forth
   cartridge boots with its words loaded.
4. **Working copies and eggs**, local only, with zip download and upload.
5. **Live decode** on DUEL ([ROADMAP §15](ROADMAP.md#15-duel-from-tape-to-source)), in the page.
6. **The cartridge check in CI.**
7. **GitHub**: the App, commit to your own repo, fork and PR for anyone else's, load by `gh:` URL.
8. **CAM** cartridges, once the CAM-6 device exists.

↑ [README](README.md) · [DESIGN](DESIGN.md) · [ROADMAP](ROADMAP.md)
