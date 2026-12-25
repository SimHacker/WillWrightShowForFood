# Panel Library and Electropaint: the source

David A. Tristram's Panel Library, the user interface toolkit for Silicon Graphics workstations he
wrote at NASA Ames, and Electropaint, the program he built with it. Electropaint draws a stream of
triangles whose motion is set by a bank of sliders. Each slider can move by itself: it bounces or
wraps between its own lower and upper limits at its own speed, so the picture keeps changing with
nobody touching it, and its trail of triangles can be lengthened and shortened live.

Dave posted the Panel Library to the comp.sys.sgi newsgroup in 1988 and 1989, with Electropaint inside
it as a demonstration. After the 1989 USENIX graphics workshop in Monterey, where his paper
*Controlling Virtual Worlds with the Panel Library* and Don's PSIBER Space Deck were presented, he
sent Don the source ([the story](../../raster-masters-panel-library.md)).

## Where this copy comes from

From the [sgi-demos/igl](https://github.com/sgi-demos/igl) archive (commit `a477cfa`), which preserves
Matevž Bradač's IGL, a port of SGI's IrisGL to OpenGL. Its author writes that Dave allowed the Panel
Library and Electropaint sources to be included, from IGL 0.1.7 on; his account is in
[docs/igl-archive-README.md](docs/igl-archive-README.md) and [docs/history.txt](docs/history.txt).

Only the source text is copied here: the Panel Library ([panel/](panel/)), Electropaint and the other
demonstrations ([panel/D.app/](panel/D.app/)), and Electropaint's notes ([docs/electropaint.txt](docs/electropaint.txt)).

## Licence

Every file carries its notice: *Panel Library/Electropaint Copyright (c) 1986 David A. Tristram.
Electropaint (TM) is a Registered U.S. Trademark of Tristram Visual.* The files are distributed under
the GNU General Public License, version 2 or later, as their headers say; the full text is in
[LICENSE.txt](LICENSE.txt).

## Where to look

| File | What it is |
|---|---|
| [panel/D.app/ep.c](panel/D.app/ep.c) | Electropaint. `animateslider` moves each modulated slider: bounce reflects at the limits, wrap jumps to the other end, and the speed is scaled by the global speed slider. `MSLIDERVAL` reads them every frame into the triangle ring buffer, whose length the `n` slider sets. The smear button stops the screen being cleared. |
| [panel/slider.c](panel/slider.c), [panel/mslider.c](panel/mslider.c) | Sliders and multisliders: a value bar between two limit bars |
| [panel/slideroid.c](panel/slideroid.c) | The slideroid: a slider you drag finely, by difference or absolutely |
| [panel/script.c](panel/script.c) | Recording and playing back everything done to a panel: Electropaint's script, the reason its screensaver moved |
| [panel/panel.c](panel/panel.c), [panel/panel.h](panel/panel.h) | The library: panels, actuators, events |
| [panel/D.app/](panel/D.app/) | Demonstrations: `cam.c`, `colormod.c`, `fade.c`, `grav.c`, `stoa.c` |
| [docs/electropaint.txt](docs/electropaint.txt) | What each slider does (wheel, spin, flip, arm, wrist, size, zoom, twist, speed, n) and how a modulated slider is laid out |

## Where it lives on

VitaMoo's production numbers give each formation parameter Electropaint's modulated slider: lower and
upper limits inside its range, a speed, bounce or wrap (and smooth and drift), held still while you
hold it, and trails that stop erasing the picture
([vitamoo-production-numbers.md](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/vitamoo-production-numbers.md)).

## A Repo Show

This code is the centre of a Repo Show with Dave: reading `ep.c` and the Panel Library together, what
a slider that moves by itself does to a performer, scripting and playback as the heart of a live
graphics instrument, Raster Masters at Grateful Dead shows, and what the same ideas do for a crowd of
dancing Sims.
