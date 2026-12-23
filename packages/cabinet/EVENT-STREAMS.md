# Event streams: what reaches a device, in its own words [proposed]

One format for everything that reaches a machine's devices from outside: a person's keys, pens,
switches and hands, a demo's scripted moves, another player's input over a room, a recording
played back. A device's events are independent of the CPU it is plugged into, so a light pen
stream recorded on the PDP-7's Type 340 plays into the 340 on the KA10, and would play into a
340 bound to an Apple ][ or a SPARCstation, unchanged.

This is the port format [DESIGN.md](DESIGN.md#placement-what-can-run-where) already requires
("plain data stamped with machine time"), written down: what a generic device says, before
its adaptor turns it into what one CPU wants ([DEVICES.md](DEVICES.md#three-parts-and-a-toolkit)). Recordings in a cartridge are made of
it ([CARTRIDGES.md §3a](CARTRIDGES.md#3a-branching-from-a-running-machine-proposed)).

## Each device speaks its own dialect

There is no universal keyboard, and no hub that every keymap translates into and out of. A Sun
Type 5 stream says Type 5 key codes; an Apple ][ keyboard stream says the byte `$C000` shows; a
KSR-33 says 7-bit codes; a 340 pen says positions in the 340's 1024 by 1024 grid. A device's
dialect is its own short vocabulary of kinds and arguments, in its own units, defined beside the
device's code and validated against that definition.

A shared schema is defined only where one really is shared:

- **The envelope**: every event is `[t, device, kind, ...args]`.
- **The header**: the timebase, the devices by name with their dialects, the snapshot it starts
  from.
- **Control kinds** any stream may carry: `mark`, `say`, `shot`, `snapshot`.
- **`text`**: a string for any device that types characters. Each dialect turns it into its own
  events and refuses what it cannot type, as the SPARC recipes' `type` does today through
  `keyForChar`.
- **`hand21`**: MediaPipe's 21 hand landmarks with handedness, the instrument every hand tracker
  already reports.
- **`point`** in a program: a pixel on screen *n*, which each machine's adapter reaches with its
  own pointing device (the Sun mouse by relative moves from a known corner, a pen by `at`).

Translation between two dialects is a named adapter written when someone wants it (Type 5 to
Apple ][ keys, a mouse to a pen), never a required step.

## The stream

```yaml
stream: symelec-pick
timebase: 571428            # ticks a second: the PDP-7's memory cycles
machine: pdp7               # for events only this machine understands (poke)
from: { snapshot: 3f9c0a... }
devices:
  pen0: { dialect: type340-pen, color: '#ffd27a' }
  pen1: { dialect: type340-pen, color: '#7ad8ff' }
  tty:  { dialect: ksr33 }
  sw:   { dialect: pdp7-switches }
events:
  - [0, sw, set, 0o200000]
  - [41250, pen0, at, 512, 600, 1]
  - [62000, tty, text, "ANIMAL\r"]
```

- **Time** is in ticks of the stream's timebase, counted from its start. Played on the machine
  it was recorded on, each event lands on the same cycle, so a replay is exact. Played on
  another, ticks become seconds and seconds become the nearest cycle of that machine's clock.
- **Devices** are named by the stream; the cartridge binds the names to its devices. Several of
  one kind are several names (`pen0`, `pen1`), each with its own properties.
- **Unknown devices and kinds are skipped**, as `replaySession` does today, so a newer stream
  still plays on an older page, with what it can.
- A device's events mean the same on any machine; what they do depends on what the program
  shows. A raw stream is open loop. A program (below) waits for what it expects to see.

## Dialects, the first ones

| Dialect | Kinds | From |
|---|---|---|
| `type340-pen` | `at x y down`, `aperture n`, `color #rrggbb` (the page's, until the 340 has color, [ROADMAP row 22](ROADMAP.md)) | `LightPen`, `session.ts` `pen` |
| `ksr33` | `key code`, `text` | `session.ts` `tty` |
| `pdp7-switches`, `ka10-switches` | `set word` | `session.ts` `sw` |
| `page-state` | `set id json`: a piece of the page around the machine, whole ([below](#the-page-in-a-recording)) | `session.ts` `page`, `page-state.svelte.js` |
| `pdp7-core` | `poke addr word...`, `go pc` (bound to the machine) | `session.ts` `poke`, `go` |
| `sun-type5` | `down code`, `up code`, `text` | `sunkbd.ts` |
| `sun-mouse` | `move dx dy`, `button n down` | `sunkbd.ts` |
| `serial` | `text`, `break` | the recipes' `serial` |
| `apple2-keyboard` | `key byte`, `text` | the Apple ][ pages |
| `apple2-board` | `reset`, `flip bit`, `panel byte...`, `insert drive name file protect profile` | `korz-apple.svelte.js` |
| `ka10-its` | `line line on`, `text line text`, `present tty`, `log tty` | `its-worker.js` |
| `apple2-gameport` | `paddle n value`, `button n down` | planned ([DEVICES.md](DEVICES.md#built-and-planned)) |
| `datahand` | `frame` as `hand21` | `hand.ts` |

Each is defined where its device is: the kinds, their arguments and units, how to apply one to
the device, and how the device's input is recorded as one.

## Adaptors: the code between the device and the CPU

Plugging a generic device into the backplane beside a CPU means one adaptor between them
([DEVICES.md](DEVICES.md#three-parts-and-a-toolkit)). An adaptor is a TypeScript class with its
own state, free to do anything that makes the machine easier and more powerful to use:

- translate between the device's dialect and what the CPU wants (the hand's floating point as
  scaled 18-bit integers in the Forth turtle's units, a pen as a Sun mouse, Type 5 keys as
  Apple ][ bytes);
- eat events, change them, and make events of any kind on any schedule;
- be the device on the CPU's bus: answer its instructions, raise flags and interrupts, read and
  write memory;
- look at the machine: its screens as pictures, its text, its memory (where the SYMELEC cross
  is);
- keep state across events: a chord half pressed, a drag in progress, a word half spoken.

It is written with the adaptor toolkit, so it stays short: fixed point, vectors, register files,
machine-time scheduling, recognizers (gestures, chords, pie menus, the mouse profiles of
[PAGE-AND-GUEST.md](sparcstation/PAGE-AND-GUEST.md), the pen's interpolation between browser
frames), and for each CPU its instructions, interrupts and memory mapping, declared once for
both the procedural and the Korz emulators.

```ts
interface Adaptor<Event> {
	readonly name: string;
	attach(ctx: AdaptorContext): void; // now(), at(t, fn), emit(e), screens(), text(), memory
	event(e: Event): void;             // from the generic device: use it, keep it, eat it, emit others
	save(): unknown;                   // its state, kept in the machine's snapshots
	restore(s: unknown): void;
	// and the CPU's own device interface: iot() and korzSlots() on the PDP-7, soft switches on the Apple ][
}
```

- **Time.** An adaptor is where the person's time meets the machine's. What it emits is stamped
  in machine time, and what it schedules goes through `at`, on the machine's clock, so a replay
  comes out the same. The person's timings (a double click, a dwell) are measured on the stamps
  of the events coming in.
- **Snapshots** hold every adaptor's state, so a resumed machine has the same half-typed chord
  it was saved with.
- **Recordings** are of generic devices, in their dialects. A recording says which one: the hand,
  to play again through a better recognizer later, or the keyset made from it.
- **Trust.** Adaptors are code in the repo, reviewed like any device. A cartridge names the ones
  it wants and sets their options; what arrives inside a cartridge stays data.

The screen angel works in the gaps the same way, at the page: it watches the screens and feeds
the devices' streams, typing what the person means, waiting out the dialog, offering the moves
that work now, and playing programs.

## The page in a recording

A recording of a machine's page keeps the page as well as the machine: which nodes are open and how
tall, what is out of Places, the outline's order, the toolbar, the music (style, tempo, tracks, on or
off), and on the PDP-7 the memory view, the speed, the screen's size and the tool. Each piece registers with
[`page-state.svelte.js`](../../apps/ties/src/lib/page-state.svelte.js) under an id. The whole page is
in the recording at cycle 0, and each piece again when it changes, as `page id json`.

Page events never reach the machine, so a replay computes the same with them or without. A player
with no handler for them skips them. A replay shows the recorded page and saves none of it; at the
end each piece goes back to what the viewer had, or to what the viewer changed it to meanwhile.
**Replay page changes**, beside Replay, turns that off: the machine plays and the page is left
alone. Turned off or on during a replay, it takes effect at once.

Volume and mute are not recorded: how loud it is is the listener's. Scrolling, the 3D views' camera
and which menu is open are not recorded yet.

## Recording on the Apple, the PDP-10 and the SPARCstation

**Record and replay**, in Places under the machine, records on these three pages. Record takes a
snapshot of the machine as it is, then logs what reaches its devices and what changes on the page,
each at the machine's own count of time. Replay puts the snapshot back and does it all again, at
any speed. A recording is that snapshot with one more file, `RECORDING.json`, a stream in the format
above, so the snapshot shelf, the zip and its upload hold it unchanged.

- [`Tape`](https://github.com/SimHacker/MicropolisCore/blob/main/packages/stream/src/tape.ts) (in MicropolisCore's `@micropolis/stream`) sits in the machine's run loop. The loop asks `until(end)` how far it
  may run before the next event and calls `poll()` when it gets there. Input is recorded where it
  reaches the device, after any pacing or queueing, so a replay needs neither. It is
  stamped when it began, since some take time themselves: a 6502's reset is 7 cycles.
- [`MachineTape`](../../apps/ties/src/lib/machine-tape.svelte.js) and `TapePanel.svelte` are the
  page's half, the same on all three.
- A machine that reads the wall clock reads `wall()` instead: during a replay, the time it was when
  the recording was made.
- `sum` is a hash of the snapshot taken where the recording stops. A replay takes the same hash at
  the same point, and the panel says whether the machine ended exactly as it did.
- A key or a button from the person during a replay takes over: the replay stops, their page comes
  back, and the machine is theirs from there.

Not recorded: what arrives over the SPARCstation's network, what is on the PDP-10's display screen
(a replay starts it blank, and `^L` has ITS draw it), Zork's map view and the object browser's open
rows. A reboot ends a recording: the Apple keeps what it has, the other two lose it. microM8 has no
snapshots, so it does not record.

`apps/ties/scripts/apple-tape-check.mjs`, `pdp10-tape-check.mjs` and `sparc-tape-check.mjs` record,
replay and check the end on each page.

## Programs: the same words, with control

A program is YAML whose steps are a device's own kinds, addressed by the device's name, plus a
few control steps, so anything recorded can be copied into a program and edited:

```yaml
params: { animal: CAT }
steps:
  - tty: { text: "ANIMAL\r" }
  - wait: { see: question.png }
  - pen0: { at: [512, 600], down: 1 }
  - repeat: 3
    steps: [{ pen0: { at: [520, 600] } }, { wait: 0.5 }]
  - switch:
      - see: yes.png
        steps: [{ tty: { text: "${animal}\r" } }]
      - else: [{ say: "it did not ask" }]
```

Control is `wait` (seconds, `see`, `stable`, `console`), `if`, `switch` on what is on screen,
`repeat`, `until`, `call` with parameters, `mark`, `shot` and `save`. The SPARC recipe language
is the first version of this, and its `type`, `click` and `drag` stay, as definitions in a
library for each machine. The screen angel is the interpreter: its looks are the `see` tests, and
its states are a `switch` it runs continuously. It plays a program on any machine whose adapter
gives it screens as pictures and devices by name.

Programs are data from a fixed vocabulary and never JavaScript, since cartridges arrive by URL.
Loops are allowed with a budget: each `repeat` and `until` has a cap on iterations and on machine
seconds, so a looping program stops instead of hanging the page.

### A drag is a turtle's walk

Building in SimCity is Logo already: a pie menu gesture picks the tool, which is choosing the
pen, and a drag lays a long road or rail, paints a park or a row of buildings, which is walking
the turtle with the pen down. A recorded session of that, scooped into a program, reads as
turtle steps in the game's own units, tiles:

```yaml
define:
  ring-road:
    params: [side]
    steps:
      - pick: road                 # the tool pie's slice; the adaptor draws the stroke
      - pendown
      - repeat: 4
        steps: [{ forward: '${side}' }, { right: 90 }]
      - penup
steps:
  - call: ring-road
    side: 20
  - pick: residential
  - repeat: 6
    steps: [stamp, { forward: 3 }]
```

Then Logo's ideas apply as they are: procedures with inputs, `repeat`, a grid of avenues from a
square, a row of houses from a stamp and a step. The adaptor for that machine turns tiles into
its pointing device's moves, through where the map view is scrolled and how far it is zoomed.

- **A pie selection is a turtle stroke too**: a heading and a distance from where the button
  went down. Mark-ahead, drawing the gesture without waiting for the menu to show, is the same
  stroke, so a recorded gesture plays back as one, and a program can say `pick: road` and leave
  the stroke to the adaptor.
- **Turning a drag into steps** uses the toolkit's rounding that carries each step's error into
  the next, as the DataHand plans a hand as turtle moves, so the program's road ends on the tile
  where the drag did.
- **The same turtle** draws on the PDP-7's 340 in Forth, walks the floor in
  [LOGO-TURTLE.md](LOGO-TURTLE.md), and lays roads in SimCity, so a child's square is a ring
  road on one machine and a picture on another. In a SimCityNet room the other players' strokes
  arrive as the same events.

## Sources

A stream can be stored, computed or live, and the player cannot tell which:

- **Stored**: a recording in a cartridge, `recordings/<slug>.yml`.
- **Computed**: a generator that makes events from machine time. The DataHand's synthetic hand,
  `wavingHand(t)`, and the light pen demos (`symelec-demo.ts`, `lp370.ts`, `hilo.ts`,
  `lander.ts`) are this today, each in its own form.
- **Live**: the mouse, the camera, the keyboard, or another player's devices over a room's data
  channel ([VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md)).

Any source can be recorded, and any recording can be a source.

### The mapping happens at the person's page (Don, 15 December 2026)

The page where the person sits turns their raw input into the events that mean something:
mouse deltas into a pie slice, a stroke or a point on screen *n*; key presses into text; hand
landmarks into a chord. Those events go over the network, and those are what is recorded.
Cursor Camp sends `emote {slice}`, never the motion that picked it
([CURSOR-CAMP.md](CURSOR-CAMP.md)).

- Fewer, smaller messages on a room's data channel.
- A recording that reads as what was done, and edits by hand in its YAML: change a slice, cut a
  stroke, retime a click.
- Playback on another machine through its own adapter, whatever mouse or tuning the person had.
- The raw input stays local, kept only when wanted, to run through a better recognizer later,
  as the hand already is (`hand21` beside the keyset made from it, above).

The pointer under all of this is the virtual pointer, under pointer lock, from MicropolisCore's
[virtual-pointer-and-pie-cursors.md](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/virtual-pointer-and-pie-cursors.md)
(`VirtualPointerController`), with pies that pick by angle, by direction of motion, or both.

## What changes in the code

1. `src/stream/`: the envelope, header, recorder and player, the dialect registry, the adaptor
   interface, and the program interpreter, beside the adaptor toolkit
   ([DEVICES.md](DEVICES.md#built-and-planned)). `SessionRecorder` and `replaySession` become
   the recorder and the raw player; version 2 sessions are read by mapping `sw`, `pen`, `tty`, `poke` and `go` to their
   dialects.
2. The PDP-7 page records every pen by number with its color, not only the mouse's pen.
3. The light pen demos emit `type340-pen` events in seconds, so a demo plays on the KA10's 340
   as it does on the PDP-7's.
4. The DataHand's `source(t)` becomes a stream source, and the camera's hands can be recorded as
   `hand21` frames and played back as the synthetic hand is.
5. The SPARC recipes' ops become `sun-type5`, `sun-mouse` and `serial` events, and `RecipeHost`
   becomes the SPARCstation's machine adapter.
6. The Apple ][ angel's looks and states run in the same interpreter, with `apple2-keyboard`,
   and the angel works on every machine.
7. The KA10: its switches, teletype and pens, each through a KA10 adaptor.

### The layout being built [in progress] (Don, 15 December 2026)

Don asked for the recording, playback and transformation code to be one set that every
emulator uses, so the machines and their devices can talk to each other, and for the screen
angel to do everything expect does and more, on terminals, serial ports and window system apps.
The layout:

- `src/angel/picture.ts`: picture matching shared by the Apple angel and the SPARC recipes:
  `mismatch`, `findPicture` and `rectHash`. Written.
- `src/stream/expect.ts`: `ExpectBuffer` (exact text, glob or regular expression, first
  pattern in order wins, consumed through the match, captures as `${0}`..`${9}`, `sync` for a
  transcript) and `Expecter`, which uses promises, for a page. Written.
- `@micropolis/stream` in MicropolisCore (`packages/stream`), shared with Micropolis, holds the
  stream itself; the Machine Room imports it.
- Its `stream.ts`: `Stream`, `StreamEvent`, `Sink`, `Bindings`; `Recorder` (level kinds
  coalesce at one tick), `StreamPlayer` (poll by ticks, `stop`, `resume`), `streamScript` (the
  PDP-7 demo runner's generator form), and the transforms `retime`, `shift`, `select`, `rename`,
  `merge` and `mapEvents`. Written.
- Its `dialects.ts`: the dialect registry (kinds, arity, levels, `text` expansion), the page's
  and the browser's dialects (`page-state`, `web-pointer`, `web-keys`), named translators, and a
  `Patchbay` that connects a source of one dialect to a device of another; its `tape.ts`, `Tape`.
- `src/stream/machine-dialects.ts`: the machines' dialects from the table above, and the
  translators between them, registered with that registry.
- `src/stream/machine.ts`: `MachineAdapter`: a clock (`now()` in ticks, `hz`, `wake(t)`),
  screens (`picture()`, `stamp()`, width), ports by name (`text()`, `send()`), paced `KeyDriver`
  and `PointerDriver`, devices as sinks, and `shot`, `save`, `say` and `log`.
- `src/stream/program.ts`: the program expander and player, generic over a `MachineAdapter`,
  taken from `RecipePlayer` and `expandRecipe` unchanged in what they do. New steps: `expect`
  on a port with cases (each with its steps), `again` (expect's `exp_continue`), `timeout`;
  `send` to a port; `event` to a device. The cases compile to linear ops with jumps, so marks
  and `afterMark` still work. Text in `type`, `send` and `say` fills `${0}`..`${9}` from the
  last match when it plays.
- `src/sparc/recipe.ts`: the SPARCstation's adapter (`SunKeys` and `SunPointer` keep the
  Type 5 and mouse pacing as tuned, screens through `screenPicture` and the frame buffer's
  hash, ports `a` and `b`) and `RecipePlayer`, a subclass of the program player with the same
  constructor and members, so `sparc-recipe.mjs`, `sparc-snap.mjs` and the tests are unchanged.
- `src/session.ts`: version 2 sessions read and written through the stream recorder and player,
  with `SessionRecorder`, `replaySession` and `isSession` keeping their signatures.
- Then the Apple angel's states as a program on an Apple adapter, the PDP-7's pens as
  `type340-pen`, and live sources over a room's data channel through the patchbay.

## Open questions

- A compact form for long `hand21` recordings: deltas, or binary beside the YAML.
- Merging several people's streams into one: by time, then by device name.
- Dialect versions (`type340-pen/2`) when a device grows.

↑ [cabinet](README.md)
