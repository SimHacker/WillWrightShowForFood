# Programs

Under OpenWindows with owm, the right button on the background is the root pie menu,
read from `~/.openwin-menu`. Workspace, Reload Menu reads it again. Most programs are in
it; all of them start from a shell, a jet, with `&` after the command.

## Window systems, from the console

| Command | What it starts |
|---|---|
| `openwin -dev /dev/cgthree0` | OpenWindows 3 on the color screen, windows framed by owm.ps with TNT tab windows |
| `openwin-olwm -dev /dev/cgthree0` | the same with olwm, Open Look's window manager |
| `news11` | the NeWS 1.1 server, with OpenWindows not running, on the console screen |
| `goodnews` | GoodNeWS 1.2 on NeWS 1.1, like `news11`: `goodnews -dev /dev/cgthree0` for the color screen. Its root menu is on the right button |

## Applications

| Menu | Command | What it is |
|---|---|---|
| Apps, FrameMaker | `maker` | FrameMaker 2.1.1 for OPEN LOOK; try `/home/framemaker/docs/Demo.doc` |
| Apps, Virtuoso | `virtuoso` | Altsys Virtuoso 1.0; drawings in `/usr/virtuoso/SampleArt` |
| Apps, Netscape 1.0 | `netscape1` | Netscape Navigator 1.0 (1994) |
| Apps, Navigator 4.61 | `netscape` | Netscape Navigator 4.61 (1999) |
| Apps, Mosaic | `mosaic` | NCSA Mosaic 2.7b4 (1996) |
| NeMACS | `nemacs file` | UniPress Emacs 2.20 with Don's NeWS driver, in its own windows |
| Self | `self` | Self 4.0 (Sun Labs, 1995), in a jet |
| NeWS, PSIBER | `psiber` | PSIBER, the CyberSpace Deck of March 1990, under news11 |

The browsers open this site's home page when started with no address.

## Games

| Menu | Command | What it is |
|---|---|---|
| Games, SimCity | `simcity` | SimCity, HyperLook Edition (DUX, 1992) |
| Games, Scenarios | `simcity -s Tokyo` | a scenario: Bern Boston Rio_de_Janeiro Detroit San_Francisco Dullsville Tokyo Hamburg |
| Games, SimCity X11 | `simcity-x11` | SimCity for X11 version 5.0: Multi Player SimCity for X11 (DUX, 1994), built from source in 2026 |

Multi Player SimCity's SimCity menu opens a second player on another X display with
Add Player, or on this workstation's other screen with Open on My Other Screen:

![SimCity Controls, with its SimCity menu open](images/simcitynet-menu.png)

Playing with other machines and other players is on [the network page](network.md).

## HyperLook

| Menu | Command | What it is |
|---|---|---|
| HyperLook, Introduction | `hyperlook` | the HyperLook 1.5 runtime |
| HyperLook, CAM | `cam` | Don's Cellular Automata Machine for HyperLook, with the Lava Lamp |

## Compilers

`gcc`, `g++` and `gmake`: gcc 2.7.2.3, libg++ 2.7.2 and GNU make 3.79.1, built on this
machine. Their sources, and the rest, are on the source disk in `/src`.
