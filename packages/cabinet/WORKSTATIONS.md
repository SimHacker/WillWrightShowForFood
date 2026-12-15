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

- **The arrangement is separate from the page's layout.** Screens may be stacked in the outline,
  in tabs, in their own browser tabs ([node-window.js](../../apps/ties/src/lib/node-window.js)),
  or grouped at the top of the emulator. The pointer still moves by the arrangement.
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
- each place a screen can go has its own pointer lock.

The workstation takes that out of `SparcMachine.svelte` and makes it work across machines.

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

1. A `Workstation` element and its arrangement, with the SPARC's two screens moved onto it.
2. Crossing between screens of different machines: the SPARC and the Apple on one desk.
3. Layouts that follow the pointer: tabs, the outline, own-tab windows.
4. Workstations in the room's presence, and handing a screen to someone else.
