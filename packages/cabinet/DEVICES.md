# Devices: a generic device, a CPU, and one adaptor between them

The goal: plug a data hand into any emulated machine, through any gesture recognizer or
accessibility interface; put Engelbart's mouse and keyset on any computer; run the Turing engine
on a PDP-7, a PDP-10 or an 8-bit Apple ][; give any machine a configurable frame buffer, tile
engine or vector display list. To do that, a device is a generic device, the machine is a CPU,
and one adaptor joins the two. Only the adaptor knows which machine it is plugged into.

This is the device half of [the package is not the emulator](CARTRIDGES.md#the-goal-the-package-is-not-the-emulator):
a cartridge says which devices a program needs and which adaptors plug them in, and each emulator
supplies its CPU.

## Three parts and a toolkit

| Part | What it is | Knows the machine? | Examples |
|---|---|---|---|
| **Generic device** | What a person, a tracker or a program produces, in its own schema: floating point, a JSON tree, its own units | No | the hand: 21 landmarks, flex and pinch a frame; mouse deltas and three buttons; five keyset keys; a 340 pen in the 340's grid; eye gaze; one switch; the Turing engine; a frame buffer |
| **Adaptor** | One TypeScript class from one generic device to one CPU. It converts the data and is the device on that CPU's bus: it answers instructions, raises flags and interrupts, reads and writes memory, keeps its own state, and eats or makes events on any schedule | Yes | `datahand.ts`: the hand as scaled 18-bit integers in the Forth turtle's units, on PDP-7 device 57 |
| **CPU** | The emulator and its bus: a procedural interpreter with a switch on the opcode, or Korz slots | It is the machine | `plugins/pdp7.ts` and `korz/pdp7.ts`; the KA10; the 6502 of the Apple ][; microM8 or SIMH, through their input calls and sockets |

Three parts, not a stack of thin layers: whatever sits between a person and a machine is
either in the generic device (a gesture recognizer that turns a hand into keyset chords makes a
new generic device, a keyset) or in the adaptor. Both are written with an **adaptor toolkit**,
shared modules of utilities that keep adaptors short:

- **Generic**: fixed point (scaling by `ONE`, signed words of any width, masks); vectors and
  frames; rounding that carries each step's error into the next, as the DataHand plans the
  turtle's moves; register files with an index, a latch, a flag and an interrupt enable;
  machine-time scheduling; recognizers (gestures, chords, pie menus, dwell) any adaptor can call.
- **For each CPU**: the PDP-7's pulse groups, skip gates and interrupt line, with one declaration
  of a device's instructions that makes both `iot()` for the procedural interpreter and
  `korzSlots()` for Korz (`korz/iop.ts` and the bus-free kit in `korz/device.ts` are the start);
  the Apple ]['s soft switches, paddle timers and IRQ; the PDP-10's `CONO`, `CONI`, `DATAO`,
  `DATAI` and priority interrupt levels; memory mapping through a `MemoryPort` with packing
  ([MAPPING.md](MAPPING.md), [CORE-LINKS.md](CORE-LINKS.md)).

What this buys:

- **Any input, any machine.** A person who can't use a mouse picks a different generic device,
  and the adaptor hands the program the same pointer. Accessibility is written once, in generic
  devices and the toolkit, and reaches every machine, including programs written in 1968.
- **Any device, any CPU.** The adaptor is the only per-architecture code, and each machine keeps
  its own I/O.
- **Any emulator.** An adaptor for a machine in microM8 or SIMH goes in through that emulator's
  calls; the generic device doesn't change.

What reaches a generic device from outside is an event stream, in the device's own dialect, so a
recording, a demo or another player's input plays into the same device on any machine
([EVENT-STREAMS.md](EVENT-STREAMS.md)).

## The DataHand, part by part

The DataHand shows what each part is for. The generic device is cross-platform and in floating
point; the adaptor is one machine's, and is written to fit that machine's software.

- **Generic device (built).** A webcam and MediaPipe in the browser give 21 hand landmarks a frame,
  in floating point. A synthetic waving hand or finger sliders stand in when no hand is seen.
  Video never leaves the browser. [`hand.ts`](src/plugins/hand.ts)
- **Recognizers in the toolkit (planned).** Everything that's useful on every machine is
  written once: gesture recognition; finger pie menus, where a pinch opens a pie and the hand's direction picks a slice
  ([TAGS-AND-PIES.md](TAGS-AND-PIES.md) has the cabinet's pies); knobs, where a twist of the
  wrist turns a value; pointing as a pointer. Any adaptor can use them to hand a machine a
  pointer, a button or a key.
- **PDP-7 adaptor (built).** [`datahand.ts`](src/plugins/datahand.ts), device 57, turns the
  floating-point rotations and translations into 18-bit integers in the ranges PDP-7 Forth's
  turtle graphics already use: positions in Type 340 pixels (0 to 1023), angles in whole
  degrees, and fractions scaled by 16384, which is `90 SIN` in turtle.fs's integer sine table.
  It reports the hand as turtle moves: the palm's frame, then twenty bones as yaw, pitch and
  forward length. It plans those moves with the turtle's own integer rounding, so one bone's
  error is made up by the next and never adds up along a finger
  ([HAND-TRACKING.md](HAND-TRACKING.md#units-the-pdp-7s-not-the-browsers)). Besides the
  numbers, it is the device on the bus: eight instructions on device 57 to skip on a new frame,
  latch it, step through its registers and enable the interrupt, which it raises on each frame.
  It writes those eight twice today, as `iot()` for the procedural PDP-7 and as `korzSlots()`
  for Korz; with the toolkit's PDP-7 kit they are declared once.

The adaptor does the conversion, so the PDP-7 program stays simple. A Forth program draws the hand by
reading registers and walking the turtle through them, with no floating point and no
trigonometry of its own. Then it can turn the picture with `60 VIEW DATAHAND`, spin it, or ask
`BIRD?` ([datahand.fs](tapes/pdp7forth/datahand.fs)). An adaptor fits a device to the
machine's best programming environment, not only its I/O bus. On the Apple ][ one adaptor would
give the same hand to every program as paddles and pushbuttons, and another to Logo programs in
its turtle units.

## The design goal: Engelbart's keyset and mouse, from two bare hands

One hand plays the chord keyset and the other drives the mouse, both tracked by the webcam,
with no hardware. The parts are the same as the DataHand's, with two hands in and two
Engelbart devices out:

- **The hands, a generic device.** Both hands from the same video frame, with handedness. MediaPipe's hand
  landmarker tracks more than one hand; the cabinet's camera asks for one today
  (`numHands: 1` in `apps/ties/src/lib/hand-camera.js`).
- **The keyset, a generic device made from a hand.** Each of the five fingers, up or down, is one of the keyset's
  five keys, and the five together are a chord, read with NLS's own tables
  ([ROADMAP §12](ROADMAP.md#12-the-engelbart-mouse-and-chorded-keyset)). Flex thresholds have
  hysteresis, and the recognizer decides when a chord is complete, so a finger moving slowly
  doesn't type the chords in between.
- **The mouse, a generic device made from the other hand.** The hand holds a virtual Engelbart mouse. Its position moves
  the mouse, and its rotation turns the mouse body. The simulation keeps the original's two
  wheels at right angles: each wheel reports only motion along its own rolling direction, in
  the body's frame, so a turned mouse moves the cursor at an angle the way the real one did.
  Three finger curls are its three buttons.
- **The picture.** Photorealistic 3D models of the keyset and the mouse, measured from Don's
  pair, sit under the tracked hands: keys go down under the fingers, and the wheels turn as the
  mouse moves.
- **Adaptors.** The keyset gives chords and the mouse gives motion and buttons, and each
  machine's adaptor takes them its own way: on the PDP-7, chords as teletype characters and the mouse as
  the light pen; on the Apple ][, chords as keys at `$C000` and the mouse as `PDL(0)`, `PDL(1)`
  and PB0–PB2 ([ROADMAP §13](ROADMAP.md#13-emulation-mash-ups)). The same hands then work
  in the cabinet, in microM8 or in any emulator with those adaptors.
- **Roles.** Keyset left and mouse right by default, as in the 1968 demo, and swappable.
  Handedness picks the role, but the two hands are tracked by continuity, so crossing them
  doesn't swap them ([HAND-TRACKING.md](HAND-TRACKING.md#later-two-hands-two-arrangements)).

**Built**: the keyset with SRI's chord table, the mouse with its wheels, and 3D models of both, on
the PDP-7, PDP-10, Apple ][ and Sun and on [a page of their own](https://hyperties.org/machine/engelbart/)
(`src/engelbart`, `apps/ties/src/lib/EngelbartPanel.svelte`). They take the pointer and the host's
keyboard. One-hand tracking and the DataHand are built too. **Not built**: anything that turns a
tracked hand into chords or mouse motion, and two hands at once.

In order:

1. **An air keyset beside a real mouse.** It needs one hand, which the camera already tracks, and
   the person's own mouse does the pointing. `flexes()` (`plugins/hand.ts`) gives each finger's bend; two
   thresholds, one to press and a lower one to let go, make it a key for the `Chorder`. The chord
   goes when the last finger comes up, as on the real keyset, so fingers needn't land together.
   Practice mode measures the mistakes, finger by finger. The thumb is the one to watch: its bend
   is the hardest to see from the front.
2. **The air mouse.** The palm moves it, not the fingertips, which move when a button is pressed.
   Index, middle and ring fingers are the buttons. Opening the hand flat lifts the mouse, so it can
   be put back in reach; `WheelMouse.lifted` already stops the wheels. The position is smoothed
   more when the hand is slow than when it is fast.
3. **Both at once**, with `numHands: 2`, from one frame.
4. **Any computer.** All of it speaks the `Port` interface (`src/engelbart/adapters.ts`), so a machine
   that takes the models takes the hands. New machines need only a `Port`.

A camera sees a finger bend but not a key's click or a desk's edge, so the models show each key go
down and the chord so far, and a sound for each would help.

## How a device reaches a machine

An adaptor uses whatever the architecture already has, and adds nothing the CPU plugin hasn't
agreed to:

- **I/O instructions**: PDP-7 IOTs on a free device code, marked as cabinet extensions, never
  used by stock software. Built for the DataHand (57), Turing engine (54) and Ultimate Machine (56).
- **Memory-mapped registers**: Apple ][ `$C0xx` soft switches and the game port; on the PDP-10,
  a device register mapped into a job's address space the way the DOOR server mapped the TV-11's
  ([MAPPING.md](MAPPING.md)).
- **Interrupts and flags**: the adaptor raises the CPU's interrupt line, sets its skip flag, or
  leaves a status for its polling loop.
- **Serial ports**: anything that can be a character stream (a keyset's chords, Dasher's words)
  goes to a teletype or UART on any machine that has one.
- **Shared memory**: devices that work on memory (Turing engine, display devices) see it only
  through a `MemoryPort` and a shape (word size, packing), so the same engine runs on 18-bit,
  36-bit or 8-bit memory ([TURING-ENGINE.md](TURING-ENGINE.md#portability-any-host-any-memory-shape),
  [CORE-LINKS.md](CORE-LINKS.md)).
- **New instructions**, only when the CPU plugin binds them to valid, unused encodings and defines
  their effects. Machines with no room for them use the mechanisms above.

## Output devices are the same, in reverse

A display device reads a region of a machine's memory through a read-only link and draws it: a
frame buffer (RGBA or indexed), a tile engine (the Apple's text page from a character atlas, a
SimCity map from Micropolis's tile renderer), or a vector display list (the Type 340's). Each is
one generic device configured by source, codec, output, layout and view, so the Apple ][ hi-res
page, the 340 and an invented heat map are the same kind of thing with different settings
([DISPLAY-DEVICES.md](DISPLAY-DEVICES.md)).

## Built and planned

**Built:**

- The hand is split in two: `hand.ts`, the generic device (landmarks, flex, pinch), and
  `datahand.ts`, its PDP-7 adaptor, IOTs on device 57 ([HAND-TRACKING.md](HAND-TRACKING.md)).
- The Turing engine is a portable device: it sees memory only through `MemoryPort` and a shape,
  with three adapters: a PDP-7 device, the whole cabinet's CPU, and no machine at all
  ([TURING-ENGINE.md](TURING-ENGINE.md)).
- The Type 340 runs as a vector display device reading the PDP-7's core.

**Not built:**

- The backplane's `Device` interface in `bus.ts` is PDP-7-shaped (IOT select codes and pulses):
  the interface of PDP-7 adaptors, as it should be, but other CPUs need theirs.
- The toolkit is scattered: the vector maths, fixed point and error-carrying rounding are
  private to `datahand.ts`, and the PDP-7 kit in `korz/iop.ts` serves Korz only, so adaptors
  write their instructions twice.
- No recognizers yet. The DataHand's `GESTURES` are poses the synthetic demo hand acts out, not
  a recognizer; the one recognizer, `BIRD?`, is Forth running on the PDP-7
  ([datahand.fs](tapes/pdp7forth/datahand.fs)).

**Planned, in order:**

1. The adaptor toolkit: the generic utilities out of `datahand.ts` into a shared module, and a
   PDP-7 kit where one table of a device's instructions makes both `iot()` and `korzSlots()`;
   the DataHand, the Turing engine and the Ultimate Machine moved onto it, their tests unchanged.
2. Recognizers in the toolkit: gestures (pinch, fist, point, open hand), swappable, then finger
   pie menus and wrist knobs, usable from any adaptor.
3. The Engelbart mouse and chord keyset from bare hands
   ([above](#the-design-goal-engelbarts-keyset-and-mouse-from-two-bare-hands)); the simulated pair is built.
4. A second adaptor for each on the Apple ][: pointer as `PDL(0)`, `PDL(1)` and
   PB0–PB2, keyset chords as keys at `$C000` ([ROADMAP §13](ROADMAP.md#13-emulation-mash-ups)),
   through microM8's input calls ([MICROM8.md](MICROM8.md)).
5. The Turing engine on the Apple ][ with byte-pair words, then on the KA10 with SIXBIT.
6. Display devices beyond the 340: the Apple ][ text, lo-res and hi-res pages through the codec
   and tile renderer.
7. Devices and their adaptors declared in `cartridge.yml`, with adaptor code that only one
   emulator can use kept in that emulator's organelle
   ([UPCYCLING-FORMATS.md](UPCYCLING-FORMATS.md#organelles-nesting-without-flattening)).

## Why

A device written for one machine in one emulator is used once. Split into a generic device
and an adaptor, one hand tracker, one gesture recognizer or one display engine serves every machine the cabinet or its
peers can run, old programs get modern input without changing a word of them, and an
accessibility interface written once reaches all of it.

↑ [cabinet](README.md)
