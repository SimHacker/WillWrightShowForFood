# Input profiles: each program usable from whatever the person has [proposed]

Don, 17 December 2026:

> make app specific adaptations of wildly different input configurations, especially including
> mobile. [...] these input mappings should be configurable combinations of
> enableable/disableable adaptor mappings that we just configure in the snapshot instead of
> writing a bunch of code or special app specific hacks.

The SPARCstation's programs assume a Sun desk: three buttons, a Type 5 keyboard with Help,
Copy, Paste, Props, Front and Stop, and Control, Meta and Escape that nobody else wants. The
person has a Mac trackpad, a Windows laptop, a Logitech mouse whose middle button is the wheel,
or a phone. The browser takes some keys outright, the system takes more, and pointer lock costs
Escape. This file is the plan for closing that gap with data instead of per-program code, and the
order to build it in. It makes the profiles of [PAGE-AND-GUEST.md](sparcstation/PAGE-AND-GUEST.md)
("Pointing") concrete, as the first adaptors of [EVENT-STREAMS.md](EVENT-STREAMS.md).

## What the page does now [built]

In [SparcMachine.svelte](../../apps/ties/src/lib/machines/SparcMachine.svelte) and
[sparc-pointer.js](../../apps/ties/src/lib/sparc-pointer.js)
([UPCYCLING.md](sparcstation/UPCYCLING.md#the-page)):

- Browser buttons go to the Sun's one for one: left, middle, right. The screen's `mousedown`
  is default-prevented, so the browser's middle-button autoscroll does not start, and its context
  menu is off.
- An absolute pointer without lock (the Sun cursor follows the browser's over the screen), or
  pointer lock with relative motion. A click locks, if that setting is on; Escape unlocks and is
  also sent to the Sun.
- Option is the Sun's Meta. Command chords, and Option chords when Option is not Meta, stay the
  browser's.
- The keys a host lacks are a row of buttons and a Type 5 panel, with Stop and the modifiers
  latching until the next key.

Nothing handles the wheel, a trackpad's gestures or touch, and nothing differs by program.

## The failure this has to fix

Help in OPEN LOOK, NeWS and HyperLook acts on what is under the pointer. To press Help on a
button today: unlock with Escape, move the browser's cursor to the panel, press Help. But the
unlocked Sun cursor follows the browser's across the screen on the way, so Help lands on whatever
the path crossed last. Copy, Paste, Props and Front have the same problem. Any key that
only the panel can send, at a place on the screen, can't be used. That is a design failure, and an
accessibility one: the person who can't chord, or has no keyboard, has no way at all.

## The model

```
host events ──▶ recognizers ──▶ options (a profile) ──▶ Sun mouse and Type 5
  mouse, wheel,   notch vs. trackpad,    each on or off,           the packets the
  trackpad, keys,  pinch, long press,     with parameters           emulator already takes
  touch, panel     two-finger drag
```

- **An option** is one mapping, on or off, with parameters: "wheel sends arrow keys, 3 per
  notch", "Command-C is the Sun's Copy", "two-finger drag is a middle-button drag". Each option is
  a small adaptor in the repo, reviewed like any device, written once and shared by every
  machine that has a mouse and keys.
- **A profile** is data: a named set of option settings, extending other profiles. `sun` for
  every Sun program, `open-look` and `news11` on it, `simcity` or `nemacs` on those. No program
  gets code of its own; it gets a profile that turns on and tunes options everyone has.
- **The catalog entry names the profile** (`runs.input`), with overrides. A snapshot made for a
  program carries its profile, so resuming GoodNeWS gives GoodNeWS's mappings.
- **The person can change any of it.** An Input panel on the page lists the active options with
  checkboxes and parameters, grouped by the profile they came from. Changes are kept in the
  browser per entry, with "Back to this entry's". A snapshot saved on the page writes the active
  settings into its `SNAPSHOT.yml` (`input:`), and `sparc-snap.mjs publish` keeps them, so a
  hand-tuned setup can become the entry's default.
- **Per host.** An option can say `on: { mac: true, windows: false, touch: true }`, because the
  same gap needs different fixes on each.

```yaml
# packages/cabinet/sparcstation/input-profiles.yml (proposed)
sun:
  options:
    option-meta: { on: { mac: true } }
    edit-keys: { on: true, map: { Mod+KeyC: Copy, Mod+KeyX: Cut, Mod+KeyV: Paste, Mod+KeyZ: Undo, Mod+KeyF: Find } }
    keys-at-anchor: { on: true }
    middle-by: { on: { trackpad: true }, chord: Mod+click }
    wheel: { on: false }
open-look:
  extends: [sun]
  options:
    key-bar: { on: true, keys: [Help, Props, Front, Open, Copy, Paste, Cut, Undo, Again, Find, Stop] }
simcity:
  extends: [open-look]
  options:
    wheel: { on: true, as: middle-drag }
    pinch: { on: false }
    pie-by: { on: { trackpad: true, touch: true }, shift-click: true, dwell-ms: 500 }
```

```yaml
# a catalog entry
runs: { system: newsws, snapshot: snaps/news-workstation/goodnews.zip, input: [goodnews] }
# or with overrides
runs: { ..., input: { use: [simcity], set: { wheel: { as: arrows, per-notch: 2 } } } }
```

`Mod` is Command on a Mac and Control elsewhere. Where a combination can't be had on a host,
the option says so in the panel, not by silently doing nothing.

## The options

**Keys at a place on the screen.**

- `keys-at-anchor`: the Sun pointer's place is remembered when the person leaves the screen
  (Escape out of the lock, or the browser cursor leaving the canvas). A key from the panel or the
  key bar first moves the Sun pointer back to that place, then presses the key there. A marker
  shows the place; Alt-click (or a long press) on the screen sets it without clicking the Sun.
  This fixes Help, Copy, Paste, Props and Front for every program at once.
- `follow-on-click`: unlocked, the Sun pointer moves only when the screen is clicked or the
  anchor set, not on every pass of the browser's cursor.
- `key-bar`: a short row of the keys this program uses, in place of the whole Type 5 panel,
  each one sent at the anchor.
- `edit-keys`: the host's own Copy, Cut, Paste, Undo and Find chords become the Sun's keys. A
  page can take Command-C, -X, -V, -Z and -F from the browser; it can't take Command-W, -Q, -T
  or -N, nor Control-W, -T or -N on Windows.
- `help-key`: a host key that no program here needs (a chosen F-key, or `§` and backquote) is
  the Sun's Help.
- `paste-text`: the host clipboard's text typed into the Sun as keys, for programs that take
  typing (a Console, NeMACS, a text field); later, a real join to the Sun selection through
  NeWS's selection service.

**Buttons.**

- `middle-by`: the middle button from a modifier-click or a held key, for trackpads and
  one-button mice. Control-click on a Mac arrives as a right click, so the chord is a parameter.
- `right-by`: the same for the right button.
- `pie-by`: a press held still for a time (a dwell), or Shift-click, opens the program's right
  button menu. It is still a press, a flick and a release, so mouse-ahead still works.
- `swap`: any button to any button, for left-handed use and two-button mice.

**The wheel and the trackpad.** A Sun mouse has no wheel, so a wheel has to become something a
program already understands. The recognizer tells a notched wheel from a trackpad (delta mode
and size; the person can say which) and accumulates small trackpad deltas into steps.

- `wheel: { as: arrows | page-keys | middle-drag | keys, ... }`: arrow keys or Page Up and Down
  per step; a middle-button drag, the pan in SimCity's editor and many X programs; or a key
  sequence the profile gives (NeMACS's scroll commands, say).
- `wheel-modified`: Shift-wheel for horizontal, `Mod`-wheel for something else, per profile.
- `pinch`: a trackpad pinch (a wheel event with Control set, in Chrome and Firefox; gesture
  events in Safari) as a zoom the program has: keys, a menu choice, or a button sequence.
- On a mouse with a wheel button, the press stays the Sun's middle and the scroll gets the
  mapping, so Don's three-button Logitech keeps working as a Sun mouse.

**Touch.** No pointer lock exists on phones, so the pointer is absolute.

- A tap is a left click where it lands; a long press is the right button (the pie, held until
  release); two fingers dragged are the profile's pan (the middle-button drag); two fingers
  tapped are the middle button; a pinch is the profile's zoom.
- `touch-offset`: the Sun cursor drawn above the finger, with the click where the cursor is, for
  small targets.
- `soft-keyboard`: a hidden text field that brings up the phone's keyboard; what it types goes
  to the Type 5, with sticky Control and Meta on the key bar.

**Keys the browser or the system eats.**

- `emacs-keys`: alternatives for the Control keys a host takes. Windows browsers keep
  Control-W, -N and -T outside full screen; macOS keeps Control-Space (Emacs's set-mark) for input
  sources, and Control-arrows for Mission Control. The profile maps a chosen key to each.
- `keyboard-lock`: in Chrome's full screen, the Keyboard Lock API gives the page Escape and most
  browser shortcuts (the system's, such as Command-Tab, still go to the system). An option,
  because it takes them from the person too.

## Per program: the first profiles

What each program needs, from the guides and the probes so far. "To find" is for a probe to
answer before its profile is written.

| Program | Profile | What it needs |
|---|---|---|
| Every Sun program | `sun` | keys at the anchor, edit keys, middle by a chord on trackpads, Option as Meta on a Mac |
| OpenWindows 3, TNT, owm | `open-look` | the key bar (Help, Props, Front, Open, Copy, Paste, Cut, Undo, Again, Find); select, adjust and menu as left, middle and right |
| NeWS 1.1 frames | `news11` | left brings a window forward, middle moves it, right is its menu; right on the background is the root pie; Help to find |
| GoodNeWS 1.2 | `goodnews` on `news11` | right is the root menu, and in the drawing tool sizing; focus follows the pointer, so keys at the anchor matter; the drawing tool's zoom (Magnification menu) on pinch, to find |
| NeMACS | `nemacs` | Option as Meta; Emacs's Control keys on Windows and Control-Space on a Mac (`emacs-keys`); the wheel as its scroll commands, to find in `NeWS.ml`; paste-text into the buffer |
| PSIBER | `psiber` | pies on the right with mouse-ahead; typing into the Deck; the wheel scrolling the Deck, to find |
| HyperLook, HyperDraw | `hyperlook` | its stacks' buttons and the editor's zoom and pan, to find from the stacks; pinch and the wheel onto those |
| SimCity HyperLook Edition | `simcity-hyperlook` | as `simcity` once its editor's bindings are read from the stacks |
| Multi Player SimCity for X11 | `simcity` | middle-drag pans (wheel and two fingers), right is the tool pie (Shift-click and dwell on trackpads and touch), Control-left constrains (a key that is not Control on a Mac), arrow keys pan, Tab applies the tool ([PAGE-AND-GUEST.md](sparcstation/PAGE-AND-GUEST.md)) |
| FrameMaker 2.1.1 | `framemaker` on `open-look` | Copy and Paste keys, the key bar; the rest to find |
| Self 4.0 | `self` | its three buttons' roles in the Self 4 interface, to find |

Each profile is checked by a recipe that plays the Sun-side events it should produce, and the
mappings themselves by unit tests on synthetic browser events.

## Knowing which program is under the pointer [later]

One snapshot's desktop holds several programs. An option can carry `when:`, so it applies only
over one: an X window's `WM_CLASS` or a NeWS canvas's class, which the page can ask the guest
through `mx` and psh, or a picture the angel recognizes on the screen. Until then, a snapshot
made for one program carries that program's profile.

## The pie layer [the goal]

A pie menu of the page's own, over the Sun's screen, that leaves the Sun pointer where it is
and acts there: click left, middle or right at that place; send the button or key the pie's
trigger took, so nothing it eats is lost; Help, Copy, Paste, Props, Front, Undo; switch an
option set; lock and unlock; zoom the page's view. Its trigger is a profile option: a chord
that the program doesn't need, a dwell, a long press on a phone. The keypad picks its slices.
It is built on MicropolisCore's virtual pointer and pies
([virtual-pointer-and-pie-cursors.md](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/virtual-pointer-and-pie-cursors.md)),
and the options here are its slices: once it exists, each option can be a slice as well as a
binding.

## Where Screen Angel comes in [later]

Screen Angel (MicropolisCore's `apps/screen-angel`) works outside the browser. On a desktop it
can take the keys no page can (Command-W, Control-arrows, the Windows key), deliver them to the
page, and do what the page can't, such as remapping a particular mouse's buttons. It can also
watch the screen as the angel does and switch profiles by what it sees. The page's options stay
the base, and Screen Angel adds a few more for people who install it.

## Order of work

Smallest and widest first. The first three ship inside the profile module, as its first
options, so nothing is built twice.

1. **The profile module** (`packages/cabinet/src/input/`, pure TypeScript with tests; the page
   hosts it between its DOM handlers and `send`): options, profiles extending profiles, host
   detection, `runs.input` in the catalog, and the person's overrides kept per entry. Small.
2. **Keys at the anchor, the key bar, edit keys, a Help key.** Fixes Help, Copy and Paste for
   every program. Small.
3. **Middle and right by a chord**, for trackpads. Small.
4. **The wheel and the trackpad**: the recognizer, then `arrows`, `page-keys`, `middle-drag`
   and `keys`; pinch. SimCity's pan and NeMACS's scrolling. Medium.
5. **The Input panel**, and saved snapshots writing `input:` into `SNAPSHOT.yml`. Medium.
6. **`emacs-keys`** for NeMACS on Windows and a Mac. Small, once NeMACS works on OpenWindows 3.
7. **Touch**: taps, long press, two fingers, the offset cursor; then the phone's keyboard.
   Medium.
8. **The per-program profiles**, each found by a probe and checked by a recipe, in the order the
   programs get their snapshots: GoodNeWS and NeWS 1.1's demos, then NeMACS and PSIBER, then
   HyperLook, the SimCitys, FrameMaker and Self. Ongoing.
9. Later: `when:` by the program under the pointer; the pie layer; Screen Angel's keys; NeWS
   events sent into the server for programs that ask for them, such as a wheel event.

↑ [PAGE-AND-GUEST.md](sparcstation/PAGE-AND-GUEST.md) · [EVENT-STREAMS.md](EVENT-STREAMS.md) ·
[WORKSTATIONS.md](WORKSTATIONS.md) · [sparcstation/WORK-CONTEXT.md](sparcstation/WORK-CONTEXT.md)
