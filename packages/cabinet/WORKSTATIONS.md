# Workstations: screens and input devices on one desk, in a room [proposed]

Don, 15 December 2026:

> we need a good way to support cursor-lock over multiple screens by making a "desktop" div
> around every "display" we want to move the cursor across. then the emulator can position or
> show or hide (even dynamically as you move between screens) the multiple screens in vertical
> outline layout, new tabs, at the top of the emulator grouped together. [...] a "workstation"
> [...] that's a better name for a group of monitors, keyboards, mice, light pens, etc. and a
> room can contain multiple workstations.

## Words

- **Room**: people and machines on one virtual network ([VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md)).
- **Workstation**: one person's desk in a room. It holds screens and input devices: keyboards,
  mice, light pens, a DataHand, game paddles, switches. One browser page has one workstation,
  or more when two people share the page.
- **Screen**: one display of one machine: a SPARCstation's bwtwo or cgthree, the PDP-7's 340,
  the Apple's monitor, the PDP-10's console.

A workstation is not a machine. One workstation can hold the screens of several machines, and
one machine's screens can sit on two workstations, as with SimCityNet's two-screen vote
([SIMCITYNET.md](SIMCITYNET.md)). "The NeWS workstation" elsewhere in these docs is the guest
machine; "workstation" here is always the person's desk.

## One pointer lock for the whole desk

The page wraps every screen of a workstation in one element, and pointer lock goes on that
element, not on a screen's canvas. Under the lock the page owns all mouse motion, so the
virtual pointer
([`VirtualPointerController`](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/virtual-pointer-and-pie-cursors.md))
moves through an **arrangement**: where each screen sits beside the others, as in a Mac's
Displays settings. Pushing off the right edge of one screen enters the next.

- **The arrangement is separate from the page's layout.** Don, 15 December 2026: "a workstation
  will describe the physical position of the screens so it can lay them out and track the cursor
  across them, even if the user has made non-1:1 layouts [...] so we don't need to leave cursor
  lock in one div and re-enter it by clicking in another, so we can glide between screens
  smoothly no matter how they are laid out on the browser document."

  The page's layout can be anything: screens stacked in the outline, one at a time, a vertical
  column or a horizontal strip to swipe on a phone, tabs, their own browser tabs
  ([node-window.js](../../apps/ties/src/lib/node-window.js)), grouped at the top of the
  emulator, or live crops embedded in a document ([SCREEN-VIEWS.md](SCREEN-VIEWS.md)). The
  pointer moves by the arrangement in every one of them.
- **The lock doesn't have to hold the screens.** Under pointer lock, motion goes to the one
  locked element wherever it is, and the page draws the cursor itself. So the lock stays on
  while the pointer crosses from one view to another anywhere on the page, with no click to
  leave one element and enter the next. The cursor is drawn in every view that shows the place
  it is at: the screen's own view, a crop that contains it, a thumbnail.
- **When no view shows where the pointer is**, the workstation says so: an arrow at the edge of
  the nearest view, pointing to it, or a small window that follows it, by a setting. A crop
  that is too narrow for its use can grow to follow the pointer.
- **The layout can follow the pointer.** Crossing into a screen that is closed or in a hidden
  tab can open it, bring its tab forward, or show it in a small window by the edge, as the
  workstation's settings say.
- **Each screen's machine gets motion in its own dialect** ([EVENT-STREAMS.md](EVENT-STREAMS.md)):
  relative counts for a Sun mouse, an absolute position for the 340's light pen, paddle values
  for the Apple.
- **The keyboard follows the pointer**, or stays with a screen until a click, by a setting.
- **Escape still ends the lock**, as the browser requires. The SPARC page's rules for that carry
  over ([UPCYCLING.md](sparcstation/UPCYCLING.md#the-page)).

The SPARC page already does part of this inside one machine:
- `runs.desktop` makes OpenWindows one pointer across two cgthrees;
- "The mouse here" moves the Sun mouse to another screen;
- the screens above the toolbar share one pointer lock (below);
- a screen full screen or in its own tab has its own lock.

The workstation takes that out of `SparcMachine.svelte` and makes it work across machines.

### The SPARC's screens above the toolbar [built] (Don, 16 December 2026)

Don: "how about for sparc at least make all the screens in the top of the page in the same div
that is the target for pointer capture, so you don't have to esc-move-click between screens."

The screens above the toolbar sit side by side in one row, `.screens` in `SparcMachine.svelte`,
and a click on any of them locks the pointer to the row. Their order in the row is the
arrangement: Screen 1 (the bwtwo console) on the left when it is there, then the cgthrees.
- **On the Sun mouse's screens** (`runs.desktop`, or the one "The mouse here" picked), motion
  goes to the Sun as counts, as before, and the Sun draws its cursor. The page keeps where the
  pointer is, and the worker's cursor watch corrects it from where the Sun's cursor is drawn.
  Between two desktop screens the Sun crosses by itself.
- **Past the outer edge of the Sun's desktop**, onto a screen the Sun's mouse isn't on, the page
  moves the pointer and draws an arrow there. Buttons there do nothing.
- **Back onto a mouse screen**, the page puts the Sun's cursor where the pointer comes in, with
  the absolute move the unlocked page uses.
- **Full screen and own tabs** lock their own canvas, as before.

Every machine's screens sit in the same kind of row, `.screens`, a workstation holding any
number of views, with no lock where none is needed yet:
- the PDP-7's 340 in `CabinetApplet.svelte`: the light pen points at the tube;
- the Apple's glass in `MicroM8.svelte`: the monitor and the Videoterm share it;
- the PDP-10's console in `Pdp10Machine.svelte`: paper, glass or display, one at a time.

A second view goes in beside the first, and a lock goes on the row when a screen wants one.

### The Apple's views: both hi-res pages, and the Videoterm apart [planned] (Don, 16 December 2026)

Don: "you could have a hgr view and an hgr2 view to watch double buffered drawing happen!" And a
separate 80-column card view, so the Apple's own 40-column text, GR or HGR page shows at the same
time as the Videoterm.

Today the glass shows one picture: what the soft switches select, with the Videoterm's canvas on
top of it while the Videoterm is showing. The plan is more views in the Apple's row, each one
opened, closed and moved like the SPARC's screens:
- **HGR and HGR2**: hi-res pages 1 (`$2000`) and 2 (`$4000`) painted from RAM every frame,
  whichever one the switches show. A program that draws on one page while showing the other
  draws in plain sight. `paint` in `korz-apple.svelte.js` already does it with the mode fixed:
  `{ graphics: true, hires: true, mixed: false, page2 }`.
- **TEXT, TEXT2, GR and GR2** the same way, from `$400` and `$800`, for programs that flip text
  or lo-res pages.
- **The Videoterm** as its own view, painted every frame whether it is showing or not
  (`Videx.paint`), and the monitor showing the Apple's own video under it, not covered. Then
  the 40-column screen and the 80 columns are both readable at once.
- **Which page is showing** is marked on its view, from the soft switches   (`modes()`: `HGR2`,
  `TEXT`, `MIXED`).

On the Korz rungs only: microM8 keeps its memory behind the Go core. The Apple //e's 80 columns
interleave two 40-column pages, main and auxiliary memory, so a view of one text page shows
every other character. The Korz Apples are ][+ boards whose 80 columns come from the
Videoterm's own screen RAM, so that case doesn't come up.

This is what x2x (1990s, X11), Synergy (2001), Microsoft's Mouse without Borders and Apple's
Universal Control do across real computers: one mouse and keyboard, many screens, an
arrangement of edges.

## In a room

A room holds workstations. Each person's page announces its workstation: the screens on it and
the devices it has. The room shows who sits where. A screen moves to another person's
workstation when they are given it, and that person's devices drive it within their role. Events
cross the network in the form of [EVENT-STREAMS.md](EVENT-STREAMS.md#the-mapping-happens-at-the-persons-page-don-15-december-2026):
the gesture, not the motion.

## Order of work

1. A `Workstation` object: its arrangement (each screen's size and place on the desk), its
   devices, and the views that show its screens, each view mapping page pixels to screen
   pixels. One pointer lock for all of them, with the SPARC's two screens moved onto it.
2. Crossing between screens of different machines: the SPARC and the Apple on one desk.
3. Layouts that follow the pointer: tabs, the outline, own-tab windows.
4. Workstations in the room's presence, and handing a screen to someone else.
