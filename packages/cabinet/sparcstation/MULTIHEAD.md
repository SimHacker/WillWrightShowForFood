# One SBus card, many screens: a multi-head frame buffer written in FCode

The SPARCstation 2 has three SBus slots, and the NeWS workstation fills them with a bwtwo and two
cgthrees. This is a plan for more screens, of more kinds, without more slots: one emulated card
whose FCode PROM puts several frame buffers into the device tree, each driven by a driver SunOS
already has. Nothing here is built.

## Why not more slots

On a sun4c the SBus is a 128 MB window of physical address space from 0x08000000: slot 0 is the
board's own SCSI, Ethernet and DMA, and slots 1 to 3 are 32 MB each at 0x0a000000, 0x0c000000 and
0x0e000000, as the emulator maps them ([sun4c.ts](../src/sparc/sun4c.ts)). The third ends at
0x10000000, the top of what a sun4c page table entry reaches, and the boot PROM and SunOS look
only at slots 1 to 3. An SS10 or SS20 (sun4m) has four slots and more room, and is a new machine:
a new MMU, interrupts and PROMs.

## Many devices on one card

A slot's 32 MB is far more than a frame buffer needs, and on OpenBoot a card's FCode PROM builds
its own nodes in the device tree, as many as it likes: real cards put SCSI and Ethernet on one
board. SunOS attaches a driver to each node by its name, at the addresses in its `reg` property,
and numbers the units in order (`cgthree0`, `cgthree1`, ...). So one emulated card can be several
screens.

## What SunOS 4.1.4 can drive already

The SS2's kernel (`/vmunix` on the workstation's disk) has drivers for:

| Driver | What it is | Planes |
|---|---|---|
| `bwtwo` | monochrome | 1 bit |
| `cgthree` | the dumb 8-bit colour card | 8 bit and a colour map |
| `cgsix` | the GX, accelerated 8-bit | 8 bit, and an accelerator `xnews` uses |
| `cgtwelve` | the GS | 24 bit, 8 bit, a 1-bit overlay and a 1-bit enable plane, and a graphics processor |

The `cgtwelve` driver has a path for drawing without the accelerator (`_cg12_no_accel_rop`), and
OpenWindows 3's `xnews` has cgtwelve overlay code (`_cg12_overlay_info`) as well as the cgfour's
(`_sh_cg4_open`, `_ops_cursor_cg4`, `_cg4_curs_ove_ctx`, the cursor kept in the overlay). So a GS
without its graphics processor is the "lobotomized lego": colour, an overlay and an enable plane,
which `xnews` already knows how to use for its cursor and NeWS's overlay canvases, with no driver
of our own. What its driver asks of the graphics processor when it starts is the unknown, to be
answered by trial against the driver.

The cgfour itself (`/usr/include/sundev/cg4reg.h` documents it) was a P4-bus card of the Sun-4s,
and the sun4c kernel has no driver for it; a cgfour head would need a small loadable driver
(`modload` is on the disk), built with the gcc on the machine.

## How many fit

| Head | Memory at 1152 by 900 | Per 32 MB slot |
|---|---|---|
| bwtwo | about 128 KB | many |
| cgthree | about 1 MB | about twenty, if its driver wants its colour map and pixels at fixed distances from the head's base and the heads are interleaved at 1 MB steps; more if it takes them from `reg` |
| cgtwelve | a large map of registers and planes | probably one |

Three slots give 96 MB. The ceilings are elsewhere: the number of units of each driver the
GENERIC kernel was configured for, the `/dev` nodes, and the number of screens one X server takes
(MAXSCREENS, small in X11 of this time; to be confirmed for this `xnews`). Past them, several X
displays (`:0`, `:1`), or NeWS 1.1 and PostScript, bound only by the kernel.

## Configured by data, fixed per boot

FCode runs when the PROM probes, at power-on, and SunOS attaches its drivers once, at boot. So:

- **One FCode program, written once.** The emulated card shows a small table of its heads in its
  own ROM space: for each, its kind, width, height, depth and bytes per line. The FCode reads the
  table and makes a node for each head, with its name, `reg`, `width`, `height`, `depth` and
  `linebytes`, the properties the drivers read.
- **The table is the machine's.** It comes from the catalog entry, for example
  `runs.screens: [cgtwelve 1152x900, cgthree 1024x768, bwtwo]`, so each machine has its own layout
  as data.
- **A change is a reboot.** A snapshot holds a kernel that attached exactly those heads, so it
  records the card's table, as it records its disk's sha1, and is resumed only with the same one.
- **Resolutions are free within what the drivers accept:** the bwtwo and cgthree drivers read
  their size from the tree, and `xnews` asks its driver.

The FCode is Forth, tokenized; Mitch Bradley wrote Open Firmware.

## The page

The page already draws any number of screens, one at a time (the default) or side by side, and
moves the pointer from one to the next at their edges ([SPARCSTATION.md](../SPARCSTATION.md)).
Overlay and enable planes are drawn as the hardware composes them: the overlay where the enable
plane is set, the colour planes elsewhere.

### Pushing against the edges [built]

With the pointer locked to the screens, the edges are a buffer you can feel and read, not a
trap. One screen at a time, pushing past the left or right edge builds up, with a glow along
that edge and a label naming the next screen; push far enough and it comes up. Pushing past the
top or bottom the same way lets go of pointer lock, and a ring closes on the spot where the
browser puts the pointer back, where the lock began. Moving back in, or a pause, springs the
push back, so brushing an edge never switches or leaves. Screens side by side are crossed
straight over. Entering the lock is always a click, and leaving returns there. The order is the
screens' left-to-right list; arbitrary arrangement isn't needed in a browser showing one screen
at a time, and in a tiling or overlapping layout each screen is its own window.

### Edge bars [later]

The push buffer at an edge can grow into a bar of its own, like the Mac's icon bar along the
bottom: a few inches deep, standing in for a menu bar a mile high. Crossing the window's bottom
edge into the top of the bar starts it sliding into view, carrying the cursor with it like a
character on a moving platform. Backing off drops it again; moving on through it performs the
edge's command (leave, or switch screens). While it is out, it holds things: toolbar icons, menus
that pop up from it, and a pie of commands for the emulator, the screen and the application. At
the least it explains itself and says what going over the edge will do.

A bar with controls in it can be moved the way a physical thing would be:

- **Out from under.** It starts beneath the screen's edge. Slide it out past the window's edge,
  so it no longer overlaps the screen and is now fully visible beside it.
- **Raised and pushed back on top.** Lift it and push it back over the screen, now above it.
- **Into the flow.** Let it take space in the page: what is below it moves down to make room.
- **Tucked away.** Slide it back under, out of sight, until the edge is pushed again.

Where it stays is chosen with a push pin with more than one way to pin. The bar has a pin hole;
clicking the hole pops up a pie of places to pin it:

- in the page's flow, where it is
- in a window of its own, or a browser tab
- as a node in the outline
- on the clipboard
- cloned: a new object made from this one as its prototype, pinned wherever the clone goes,
  while the original stays

Each choice is a different pin, drawn so you can see which one holds it.

## Order of work

1. One slot, two cgthree heads, from FCode of our own: does the cgthree driver take its addresses
   from the tree?
2. The table-driven FCode and the card, with bwtwo and cgthree heads of any size.
3. A cgtwelve head without its graphics processor: what the driver asks of it at start, answered
   by trial.
4. `xnews` over several heads, and its MAXSCREENS.
5. A cgfour head and its loadable driver, if the cgtwelve doesn't give the overlays.
