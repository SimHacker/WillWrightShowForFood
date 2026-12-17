# Input stacks: each program usable from whatever the person has [in progress]

Don, 17 December 2026:

> make app specific adaptations of wildly different input configurations, especially including
> mobile. [...] these input mappings should be configurable combinations of
> enableable/disableable adaptor mappings that we just configure in the snapshot instead of
> writing a bunch of code or special app specific hacks.

The machines in the cabinet assume their own desks: a Sun's three buttons and its Type 5 with
Help, Copy, Props and Stop; a PDP-7's teletype, switches and light pen; an Apple ]['s keyboard and
paddles; ITS's SUPDUP terminals and Knight TVs. The person has a Mac trackpad, a Windows laptop,
a three-button mouse whose middle button is the wheel, or a phone, and the browser and the system
take some keys outright. This file is the plan for closing that gap with data instead of
per-program code: the devices described as data, the mappings as layers of options, and the
order to build it in. It makes the profiles of [PAGE-AND-GUEST.md](sparcstation/PAGE-AND-GUEST.md)
("Pointing") concrete, as the first adaptors of [EVENT-STREAMS.md](EVENT-STREAMS.md).

## The stack

Six kinds of layer, bottom to top. Each is a set of options, on or off with parameters; a layer
changes only what it names, and the layers above win.

| Layer | What it is | Sun examples | Chosen by |
|---|---|---|---|
| machine | the workstation: its devices and what every program on it shares | `sun-workstation` (Type 5, Sun mouse) | the machine |
| window-system | the window system or console the programs run under | `sunview`, `news-1.1`, `openwindows` | the catalog entry |
| toolkit | the toolkit a program is built on | `tnt`, `lite`, `xview`, `tk`, `hyperlook` | the entry, or extended by an app |
| app | one program | `goodnews`, `nemacs`, `psiber`, `simcity-x11` | the entry; later, what is under the pointer |
| devices | the person's own devices | `three-button-mouse`, `trackpad`, `two-button-mouse`, `touch` | the person, kept in their browser |
| user | the person's own settings | Option not the Sun's Meta | the person, kept in their browser |

A layer `extends` the layers under it (`nemacs` extends `lite`, which extends `news-1.1`, which
extends `sun-workstation`), so an entry names only the top one. Layers sort by kind whatever order
they are named in.

**Switching the app layer by what is running.** A snapshot made for one program names its layers
in the catalog (`runs.input`). On a desktop holding several programs, the app layer should follow
the pointer: owm and vwm know which window is which (an X window's `WM_CLASS`, a NeWS canvas's
class), and can tell the page through the link; `mx` and psh can ask; and Screen Angel can tell
from the picture. An option then carries `when:`, or the page swaps the app layer as the pointer
crosses into another program's window.

## Devices

A device is data in [input/devices/](input/devices/): a spec by id that `extends` others, so a
Type 4 is the Type 5 with its differences, a host's wheel mouse is a mouse with a wheel, and a
button box or a dial box is a device like any other. The same description drives:

- **the emulator's side**: a keyboard's keys with their scan codes, a mouse's buttons with their
  numbers;
- **the page's picture of it**: `rows` lay the keys out (`Tab/6`, `NumpadAdd/4x2`, `gap/2`, in
  quarters of a key), with legends, shifted legends, lights and tooltips. The page's Type 5 is
  drawn from [keyboards.yml](input/devices/keyboards.yml) now, key for key where the hand-written
  table had it;
- **the mappings**: a layer names device keys and buttons by id (`Copy`, `middle`).

Each key has a `role` (character, modifier, lock, function, command, edit, keypad, control,
system) and may be `sticky` (on the page's picture it stays down until the next key).

**What each device is, after Buxton.** Every device says what it senses and what it asks of the
person, after Buxton's taxonomy of input devices and "Lexical and Pragmatic Considerations of
Input Structures" (1983), and his three-state model of graphical input (1990):

- `senses`: keys, position, motion, pressure, light (a light pen senses the beam);
- `dimensions`, and `direct` (on the screen itself, as a finger or a light pen, or through an
  intermediary, as a mouse);
- `states`: which of 0 (out of range), 1 (tracking) and 2 (dragging) it has. A mouse has 1 and 2;
  a finger has 0 and 2, so it cannot point without pressing and anything a program does on hover
  needs a mapping; a light pen with its tip switch has all three;
- `pragmatics`: hands, chords, fine motor control, what is easy to do by accident.

**Marking up the transformations.** Each option says what it `needs` from the person (a chord,
two places at once, timing, a steady hand) and what it `relieves` (keys the host lacks, pointer
travel, pointer lock, a missing button). The Input panel can then say why an option is there,
warn when a stack leaves a person needing something their devices can't give, and offer the
option that relieves it. A device without tracking plus a program that needs hover is a gap the
stack can name.

## What is built (17 December 2026)

- **The library** (`src/input/`, exported as `@wwsff/cabinet/input`): specs with `extends`
  and deep merges (`library.ts`); devices and keyboard layout (`devices.ts`); layers, host
  conditions (`on: { mac: true, else: false }`) and the resolved stack, each option recording
  which layers set it (`stack.ts`); and the mapper from host keys and buttons to device keys and
  buttons (`mapper.ts`). Eleven tests (`input.test.ts`), among them one that the stack reproduces
  the page's former hand-coded mapping for every key.
- **The data**: [devices/keyboards.yml](input/devices/keyboards.yml) (the Type 5, 118 keys),
  [devices/pointers.yml](input/devices/pointers.yml) (the Sun mouse, host mice, trackpad, touch
  screen, the 340's light pen), [layers/sun.yml](input/layers/sun.yml) (the workstation, three
  window systems, five toolkits, seven programs), [layers/host.yml](input/layers/host.yml) (four
  device layers).
- **The SPARC page** takes its keys and buttons through the mapper, its picture of the Type 5 and
  its short row of Sun keys from the data, and the entry's `runs.input`:
  - **Keys at the anchor.** The Sun pointer's place is kept when it rests on the screen (400 ms),
    is clicked, or when the lock ends. A Sun key pressed on the page, away from the screen, first
    sends the pointer back there, and the worker presses the key once the motion has gone out. A
    ring marks the place while the pointer is away. Checked on the OpenWindows desktop: Help from
    the page brings up OPEN LOOK's spot help for the window the pointer rested on.
  - **Command chords on a Mac**: Command-C, X, V, Z, Shift-Z and F are the Sun's Copy, Cut,
    Paste, Undo, Again and Find; Command-/ is Help. NeMACS's layer turns them off.
  - **Command-click as the middle button**, with the trackpad or two-button mouse layer chosen.
  - **Hold keys** (SunView's layer): Copy, Paste, Cut and Find stay down when pressed on the page
    until pressed again, for gestures that hold a function key while the mouse selects.
- **Checks**: `apps/ties/scripts/sparc-keys-check.mjs` (the Sun keys as before) and
  `sparc-input-check.mjs` (chords, the anchor, the trackpad layer), headless against the dev
  server.

Not yet: the Input panel (devices are chosen with `localStorage['input-devices']` for now), the
wheel, touch, `runs.input` on the catalog's entries, `when:`.

## The options

**Keys at a place on the screen.** `keys-at-anchor` (built), `key-bar` (built, the short row),
`edit-keys` and `help-key` (built), `hold-keys` (built); `follow-on-click` (unlocked, the Sun
pointer moves only on a click, not on every pass of the browser's cursor); `paste-text` (the host
clipboard typed in, and later joined to the guest's selection service).

**Buttons.** `buttons` (built: host buttons, and chords of them, to device buttons); `pie-by` (a
dwell or Shift-click opens the program's right-button menu, still a press, a flick and a release).

**The wheel and the trackpad.** A Sun mouse has no wheel, so a wheel becomes something a program
understands: arrow keys, Page Up and Down, a middle-button drag (SimCity's pan), or keys the layer
names. The recognizer tells a notched wheel from a trackpad and accumulates a trackpad's small
deltas into steps. A pinch (a wheel event with Control in Chrome and Firefox, gesture events in
Safari) becomes a program's zoom. On a mouse whose wheel is its middle button, the press stays
the middle button and the roll gets the mapping.

**Touch.** No pointer lock on phones, so the pointer is absolute: a tap is a left click, a long
press the right button, two fingers dragged the layer's pan, two tapped the middle button, a
pinch the zoom; `touch-offset` draws the cursor above the finger; `soft-keyboard` brings up the
phone's keyboard through a hidden text field.

**Keys the browser or the system eats.** `emacs-keys` maps chosen keys to the Control chords a
host keeps (Control-W, N and T in Windows browsers; Control-Space and Control-arrows on macOS).
`keyboard-lock` uses Chrome's Keyboard Lock in full screen.

## The angel at the top

Some gestures will never map well onto a person's devices. SunView's secondary selection, as Don
remembers it, holds a function key the host lacks while the mouse selects text: today that is
`hold-keys`, a key held on the page while the real mouse moves back to the screen. The better
answer is not to leave the screen at all.

The top of the stack is the angel: Screen Angel's overlay (MicropolisCore's `apps/screen-angel`)
and the page's own. It sits over the machine's screen, knows from the stack what the program
under the pointer takes, and offers it there:

- **A context pie** that leaves the machine's pointer where it is and acts at that place: click
  any button, send the button or key its own trigger took, press Help, Copy, Paste, Props, Front,
  start a secondary selection and end it when the drag is done. Its slices are the options of the
  stack, so every option is reachable from the screen. Its trigger is an option too: a spare
  mouse button (the Logitech's side buttons), a chord the program doesn't use, a dwell, a long
  press on a phone. The keypad picks its slices, as Don's pies do.
- **Transient overlays** for activities with steps: a dialog the angel fills in, a drag it does
  with a modifier held, a sequence of menu choices.
- **Macros**: recorded at the person's page as events with meaning, not raw motion
  ([EVENT-STREAMS.md](EVENT-STREAMS.md), "The mapping happens at the person's page"),
  parameterized and placed relative to a window or a picture the angel finds, and played back
  through the stack's own mapper, so they work on another person's devices.
- **Programming by demonstration**: the person does a thing once, the angel generalizes the
  recording (which window, which item, which value varies), and it becomes a slice.

The pie layer is built on MicropolisCore's virtual pointer and pies
([virtual-pointer-and-pie-cursors.md](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/virtual-pointer-and-pie-cursors.md)).
On a desktop, Screen Angel can also take the keys no page can (Command-W, Control-arrows, the
Windows key) and remap a particular mouse's buttons before the browser sees them.

## Each machine

Every machine gets a machine layer naming its devices, and layers above for its systems and
programs. What each needs:

**SPARCstation** ([SPARCSTATION.md](SPARCSTATION.md)). Built as above. Next: `runs.input` on
every SPARC entry; per-program layers found by probes (NeWS 1.1's own use of the left keys and
Help, GoodNeWS's drawing tool's zoom, NeMACS's scroll commands for the wheel, PSIBER, HyperLook's
stacks and HyperDraw's zoom and pan, Self 4's buttons); the wheel for SimCity's pan; a Type 4
keyboard (`extends: [sun-type5]`) for the SS1 and SS2 as Sun shipped them.

**PDP-7 with the Type 340** ([README.md](README.md), [LIGHTPEN.md](LIGHTPEN.md),
[DEVICES.md](DEVICES.md)). Devices: the teletype's keyboard (upper case, its own control keys),
the console's switches and keys, the 340's Type 370 light pen (in pointers.yml), the DataHand and
the camera's hands. Machine layer: the host keyboard to the teletype (lower case folded, Return
and Line Feed), the switches from keys. The mouse as the light pen is an option of the machine
layer, with `states` doing the work: the pen sees only what is drawn, so a mouse over a blank
place is out of range. The 340 editing mode (`edit340`) is an app layer over it, as SYMELEC,
DUEL and the light pen demos are; the keyset and DataHand chords are devices with their own
layers. Dasher-style entry at the teletype ([TELETYPE-DASHER.md](TELETYPE-DASHER.md)) is a
transformation in the stack: text in, keys out, steered by the program's grammar.

**Apple ][+** ([APPLE2.md](APPLE2.md), [VIDEX.md](VIDEX.md)). Devices: the ][+'s keyboard (upper
case, no arrows up and down, Reset, Repeat), the two paddles and three buttons, the joystick
(paddles 0 and 1), the Videx's eighty columns and its keyboard shifts. Machine layer: the host
keyboard to the ][+ (lower case to upper, the arrows that exist, Reset on a chord so it isn't hit
by accident), the mouse or trackpad as the paddles, the host's mouse buttons as the paddle
buttons. Program layers: games that want a joystick, Little Computer People, Don's Forth with its
H19 terminal (Option-F, its command shift). microM8 has its own input, which the stack feeds as
another device.

**KA10 with ITS and TOPS-10** ([PDP10.md](PDP10.md), [MAPPING.md](MAPPING.md)). Devices: the
console teletype; SUPDUP display terminals (ITS's own protocol, its keyboard with Control and
Meta bits, and its display codes, PDP10.md "Terminals: SUPDUP first"); the Knight TV and its
keyboard (its shifts to find from ITS's TV code), and what pointing devices ITS's TV programs
read, to find; TOPS-10's terminals, the VT52, VT100 and the DECwriter (LA36), each a keyboard and
a printer or a screen with its own codes. Machine layers per terminal: Control and Meta from the
host for SUPDUP and Emacs; the DECwriter's paper; a VT100's keypad and PF keys from the host's
keypad or a key bar. Program layers: Zork, MacLisp, Logo's turtle, MACSYMA.

**Terminals as devices.** A terminal is a keyboard, a screen or paper, and a dialect of codes:
ASR-33, LA36 DECwriter, VT52, VT100, H19, SUPDUP, Datapoint. Described once each, with
`extends` (a VT100 extends the VT52's commands it keeps), they serve every machine that has one,
and the page draws their keyboards and key bars from the same data as the Type 5's.

**Others in the cabinet's plans**: the IBM 1620's console typewriter and switches
([RETRO-1620.md](RETRO-1620.md)); CAM-6's controls; button and dial boxes and the GT40's light
pen, when those machines come.

## Order of work

1. Done: the library, the devices and layers as data, the mapper, the Sun page on it, keys at the
   anchor, the Mac's Command chords, Command-click on trackpads, hold keys; tests and checks.
2. `runs.input` on the SPARC entries, from their window systems and programs.
3. The Input panel: the person's devices, each option with its `about`, `needs` and `relieves`,
   on and off, kept per entry; saved snapshots carrying the settings in `SNAPSHOT.yml`.
4. The wheel and the trackpad, then pinch: SimCity's pan and NeMACS's scrolling.
5. `emacs-keys`, once NeMACS works on OpenWindows 3.
6. Touch, then the phone's keyboard.
7. The PDP-7, the Apple ][ and the KA10 onto the stack, each with its machine layer: the
   teletype, the light pen from the mouse and the 340's editing mode; the Apple's keyboard and
   paddles; SUPDUP and the console. Their pages' own key handling moves into the mapper as the
   Sun's did.
8. Per-program layers, found by probes and checked by recipes, as each program gets its snapshot.
9. The angel: `when:` by the program under the pointer, the context pie, transient overlays,
   macros and programming by demonstration; Screen Angel's keys on a desktop.

↑ [PAGE-AND-GUEST.md](sparcstation/PAGE-AND-GUEST.md) · [EVENT-STREAMS.md](EVENT-STREAMS.md) ·
[WORKSTATIONS.md](WORKSTATIONS.md) · [sparcstation/WORK-CONTEXT.md](sparcstation/WORK-CONTEXT.md)
