# Event streams: what reaches a device, in its own words [proposed]

One format for everything that reaches a machine's devices from outside: a person's keys, pens,
switches and hands, a demo's scripted moves, another player's input over a room, a recording
played back. A device's events are independent of the CPU it is plugged into, so a light pen
stream recorded on the PDP-7's Type 340 plays into the 340 on the KA10, and would play into a
340 bound to an Apple ][ or a SPARCstation, unchanged.

This is the port format [DESIGN.md](DESIGN.md#placement-what-can-run-where) already requires
("plain data stamped with machine time"), written down, at layer 3 of
[DEVICES.md](DEVICES.md#the-layers), the abstract device. Recordings in a cartridge are made of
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
| `pdp7-core` | `poke addr word...`, `go pc` (bound to the machine) | `session.ts` `poke`, `go` |
| `sun-type5` | `down code`, `up code`, `text` | `sunkbd.ts` |
| `sun-mouse` | `move dx dy`, `button n down` | `sunkbd.ts` |
| `serial` | `text`, `break` | the recipes' `serial` |
| `apple2-keyboard` | `key byte`, `text` | the Apple ][ pages |
| `apple2-gameport` | `paddle n value`, `button n down` | planned ([DEVICES.md](DEVICES.md#built-and-planned)) |
| `datahand` | `frame` as `hand21` | `hand.ts` |

Each is defined where its device is: the kinds, their arguments and units, how to apply one to
the device, and how the device's input is recorded as one.

## Transformers: code between the person and the machine

Plugging a device into the backplane beside a CPU puts a chain of transformers between the
device's stream and its binding. A transformer is a TypeScript class with its own state, free to
do anything that makes the machine easier and more powerful to use:

- translate between dialects, and between a device's dialect and what the CPU's binding wants
  (a pen as a Sun mouse, `hand21` as keyset chords, Type 5 keys as Apple ][ bytes);
- eat events, change them, and synthesize events of any kind on any schedule;
- look at the machine through its adapter: its screens as pictures, its text, what a binding can
  read of its memory (where the SYMELEC cross is);
- keep state across events: a chord half pressed, a drag in progress, a word half spoken.

DEVICES.md's interpreter layer is made of these: gesture recognizers, chord tables, Dasher, pie
menus, the mouse profiles of [PAGE-AND-GUEST.md](sparcstation/PAGE-AND-GUEST.md) (Shift-click
pies, dwell, sticky modifiers, mouse keys), the pen's interpolation between browser frames, and
the choice between the camera's hand, the sliders and the demo hand that `hand-controller.js`
makes today. The screen angel is one too, working in the gaps: it watches the screens and the
stream, types what the person means, waits out the dialog, offers the moves that work now, and
plays programs.

```ts
interface Transformer {
	readonly name: string;
	attach(ctx: TransformerContext): void; // now(), at(t, fn), emit(e), screens(), text(), say()
	event(e: StreamEvent): void;           // pass it on, change it, eat it, or emit others
	save(): unknown;                       // its state, kept in the machine's snapshots
	restore(s: unknown): void;
}
```

- **Time.** A transformer is where the person's time meets the machine's. What it emits is
  stamped in machine time, and what it schedules goes through `at`, on the machine's clock, so a
  replay comes out the same. The person's timings (a double click, a dwell) are measured on the
  stamps of the events coming in.
- **Snapshots** hold every transformer's state, so a resumed machine has the same half-typed
  chord it was saved with.
- **Recording** taps the chain at either end: before it, the instrument's events, to play again
  through a better recognizer later; after it, the device's events, which replay exactly without
  the transformers. A recording says which.
- **Trust.** Transformers are code in the repo, reviewed like any device. A cartridge names the
  ones it wants and sets their options; what arrives inside a cartridge stays data.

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

## Sources

A stream can be stored, computed or live, and the player cannot tell which:

- **Stored**: a recording in a cartridge, `recordings/<slug>.yml`.
- **Computed**: a generator that makes events from machine time. The DataHand's synthetic hand,
  `wavingHand(t)`, and the light pen demos (`symelec-demo.ts`, `lp370.ts`, `hilo.ts`,
  `lander.ts`) are this today, each in its own form.
- **Live**: the mouse, the camera, the keyboard, or another player's devices over a room's data
  channel ([VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md)).

Any source can be recorded, and any recording can be a source.

## What changes in the code

1. `src/stream/`: the envelope, header, recorder and player, the dialect registry, the
   transformer chain, and the program interpreter. `SessionRecorder` and `replaySession` become the recorder and the raw
   player; version 2 sessions are read by mapping `sw`, `pen`, `tty`, `poke` and `go` to their
   dialects.
2. The PDP-7 page records every pen by number with its color, not only the mouse's pen.
3. The light pen demos emit `type340-pen` events in seconds, so a demo plays on the KA10's 340
   as it does on the PDP-7's.
4. The DataHand's `source(t)` becomes a stream source, and the camera's hands can be recorded as
   `hand21` frames and played back as the synthetic hand is.
5. The SPARC recipes' ops become `sun-type5`, `sun-mouse` and `serial` events, and `RecipeHost`
   becomes the SPARCstation's machine adapter.
6. The Apple ][ angel's looks and states run in the same interpreter, with `apple2-keyboard`,
   and the angel becomes a transformer on every machine; `hand-controller.js`'s choice of hand
   becomes one too.
7. The KA10: its switches, teletype and pens.

## Open questions

- A compact form for long `hand21` recordings: deltas, or binary beside the YAML.
- Merging several people's streams into one: by time, then by device name.
- Dialect versions (`type340-pen/2`) when a device grows.

↑ [cabinet](README.md)
