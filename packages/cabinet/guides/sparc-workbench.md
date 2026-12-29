# The NeWS workstation: SunOS 4.1.4

Don's NeWS workstation on SunOS 4.1.4 (Solaris 1.1.2, 1994), the last SunOS 4. A SPARCstation 2
with 64 MB, two screens and two disks. The screens are a bwtwo, monochrome, in SBus slot 1, the
console, where the boot PROM and the kernel's messages go, and a cgthree, 8-bit color, in slot 2.
The disks are the system on SCSI target 3 (`sd0`) and a
source disk on target 1 (`sd1`), mounted on `/src` at boot. How it is built, and the history,
are in [NEWS-WORKBENCH.md](../sparcstation/NEWS-WORKBENCH.md).

Click the screen first so the keyboard and the mouse reach the machine. The window you click in
gets the keyboard.

## Starting

The page opens logged in as `don`, with OpenWindows 3 up on the color screen
(`openwin -dev /dev/cgthree0`): a short console `jet` at the top and a `jet` with a shell under
it. The monochrome console is put away: 🥧 Places, Screens, "Screen 1: bwtwo" brings it out, to
read the boot and the messages SunOS writes there. Either screen can go to a tab of its own,
to drag to another monitor and fill it. The X windows are framed by Don's Open Window Manager (`owm.ps`)
with TNT 3.0.2 tab windows, not by `olwm`, and the NeWS windows get the same tabs from
`~/.user.ps`, which loads the TNT pie menus too. There is no deskset.

Booted from power on, the boot PROM tests the board and boots SunOS by itself. Log in as `don` (or `root`; neither has a password) on the
console and type `openwin` for OpenWindows there, or `openwin -dev /dev/cgthree0` for it on the
color screen, then open that screen's node.

## Programs

Type these in the shell jet. Each one starts in the background with `&`.

| Command | What |
|---|---|
| `simcity &` | SimCity, HyperLook Edition 1.0 (DUX, 1992), with the patched `sim` that needs no key: the Welcome window and the scenario chooser |
| `simcity-x11 &` | SimCity for X11 version 5.0: Multi Player SimCity for X11 (DUX, 1994), Tcl/Tk, built from source in 2026 and needing no key; its windows get tabs from `owm.ps` |
| `hyperlook &` | the HyperLook 1.5 runtime by itself, with its licence and Info window |
| `/usr/openwin/demo/pizzatool &` | PizzaTool (1991), Don's program for designing a pizza and ordering it by fax: Topping... picks what's on it, Preview... shows it round, in a hollow window. Drag the pizza to spin it. Saved spinning, beside RasterRap, as a page of its own |
| `emacs file` | NeMACS: UniPress Emacs 2.20 with Don's NeWS driver, `emacs.ps` |
| `emacs18 file &` | GNU Emacs 18.57 with Don's TNT interface (1991), drawing its own TNT window |
| `lemacs file &` | Lucid Emacs 19.9 (Lucid, 1994), the Emacs Lucid made for its Energize environment, which became XEmacs: an X window with a menubar, scrollbars and dialog boxes. The root pie's Emacs pie starts all three Emacses |
| `self` | Self 4.0 (Sun Labs, 1995), in the foreground in a `cmdtool`; its windows need olwm, see [Self](sparc-self.md) |
| `lcc`, `lucid-c` | Lucid C++ 3.1p1 and Lucid C 3.1 (1993), installed from Lucid's demo CD and waiting for license keys, as Energize 2.5 in `/home/lucid/energize` is; `/home/lucid/README.txt` says how to put keys in ([lucid/README.md](../sparcstation/news-workstation/lucid/README.md)) |
| `gcc`, `g++`, `gmake` | gcc 2.7.2.3 with libg++ 2.7.2, and GNU make 3.79.1, built on this machine |
| `simcity-keygen type host name email` | the key generator for SimCity's later Unix versions, built on this machine. `simcity-keygen 1 ss1 "Don Hopkins" don@donhopkins.com` gives `AUEUAFTT8P` |

`openwin-olwm -dev /dev/cgthree0`, in place of `openwin`, starts OpenWindows with olwm, Open Look's
own window manager, instead of `owm.ps`; Self 4.0 and Multi Player SimCity for X11 are saved
running that way as cartridges of their own.

Tried: the SimCity, HyperLook and Emacs commands open their windows; HyperLook SimCity also from the saved desktop. Playing a
whole city has not been tried. NeMACS opening its own NeWS window has not been tried either.

## What is on the system disk

| Where | What |
|---|---|
| `/home/SimCity` | SimCity, HyperLook Edition, as on the 4.1.3 disk. `Resources/sim` is the patched binary; DUX's is `Resources/sim.dux` |
| `/home/HyperLook1.5-runtime` | the HyperLook 1.5 runtime (July 1992), `$HLHOME` |
| `/home/SimCity-X11` | SimCity for X11 version 5.0; DUX's 2.11 and 2.17 are in `/src/simcity/x11` |
| `/usr/local/hyperlook-stacks` | the HyperLook stacks of the OpenLook CD-ROM: CAM, Happy, HyperLook-Clocks, Flowers |
| `/usr/local/hypernews` | HyperNeWS 1.4 (1990), for OpenWindows 2.0. Not tried |
| `/usr/local/pdb` | PdB 2.1.1, the sun4 binaries. Not tried |
| `/usr/local/goodnews` | GoodNeWS 1.2 for NeWS 1.1, with its C programs rebuilt for SPARC in `bin.SUN4` (`bin` points there); `goodnews` starts it |
| `/usr/local/psiber` | PSIBER, the CyberSpace Deck; `psiber` loads it into OpenWindows |
| `/usr/local/ties` | HyperTIES: its PostScript, MLisp, databases and C. The Forth parts need Sun Forth for SPARC, which is missing |
| `/usr/local/bin/emacs` | NeMACS, built on this machine against NeWS 1.1 |
| `/usr/local/lib/lemacs-19.9` | Lucid Emacs 19.9: its source and Lisp library and the SunOS 4.1 executable, from the [Lucid Demo Pack CD](https://archive.org/details/lucid_demo_pack_cdrom) of February 1994 |
| `/usr/local/lucid`, `/home/lucid` | Lucid C 3.1, Lucid C++ 3.1p1 and Energize 2.5 with ObjectStore 2.0.1, from the same CD, installed with placeholder keys; the CD's Energize kit, manuals and video demos in `/home/lucid/cd` |
| `/usr/local/news` | the TNT 3.0.2 pie menus and tab windows (`pie.ps`, `tab.ps`, `winit.ps`) and `owm.ps` |
| `/usr/NeWS` | the NeWS 1.1 SPARC runtime: `news_server` (Don's August 1989 build), `cps`, `psh`, `lib/NeWS`; `news11` starts it |
| `/usr/local/self-4.0` | the Self 4.0 release: the VM (4.0.5) and its world (4.0.2), and `Self.built`, the VM built here from `/src/self-4.0` |
| `/usr/local/bin`, `/usr/local/lib` | gcc 2.7.2.3, libg++ 2.7.2 and GNU make, built here from `/src/gnu` by `make-tools.sh` |
| `/usr/openwin` | OpenWindows 3.0. `/usr/openwin2` is OpenWindows 2.0, not tried |
| `/usr/local/src` | `simcity-keygen/keygen.c` and `make-on-machine.sh`, which built GoodNeWS and the keygen here |

`/usr/local/bin/date` stands in front of `/bin/date`. SunOS 4's `date` prints the year 2026 as
`<6` for `%y`, and HyperLook stopped with a syntax error reading it; this one prints `26`.
HyperLook's runtime has been changed to count those two digits from 2000.

## The source disk, `/src`

| On `/src` | What |
|---|---|
| `NeMACS/` | the UniPress Emacs 2.20 tree NeMACS was built from |
| `NeWS/` | the NeWS 1.1 tree without Sun's server source: `clientsrc`, `lib`, `bin`, `include`, `demo`, fonts |
| `hyperlook/` | Don's hyperlook repo: HyperLook 1.5 runtime and its decoded PostScript, HyperNeWS 1.4 and 3.0, GoodNeWS 1.2, PdB 2.1, the SimCity stacks |
| `PieMenus/` | Don's pie menu and tab window code for NeWS, X and the rest, without the media files |
| `psiber/`, `news-tape/`, `ties/` | PSIBER, the NeWS tape Don kept at UMD, HyperTIES |
| `simcity/` | X11 SimCity 2.11 and 2.17, the HyperLook SimCity distribution, `keygen/keygen.c` |

## Old NeWS programs on the newest server

The goal is to run as much of the old NeWS software as possible, well enough to use, together
with anything X11 the machine will run. OpenWindows 3 is the one server everything should run
on: NeWS 1.1 and OpenWindows 2 programs are brought up on it with compatibility layers under
them, the toolkit patched rather than each program. NeWS 1.1 and OpenWindows 2 stay on the disk
for what will not be ported, GoodNeWS among them.

The first layer is lite, the toolkit PSIBER, NeMACS's `emacs.ps` and SoftTTY are built on,
which OpenWindows 3 dropped. It is now an OpenWindows 3 package, begun with
`/Lite 3 0 findpackage beginpackage`, and a lite window comes up on OpenWindows 3 with its frame,
controls and paint. It is not on the published disk yet. What was changed and why, the fixes,
the psh differences and what comes next are in
[NEWS-HACKERS.md](../sparcstation/NEWS-HACKERS.md), written for people who know NeWS.

## Not working yet

- **NeWS 1.1, GoodNeWS.** The NeWS 1.1 server loads its PostScript but does not draw on the
  cgthree; on a bwtwo it paints its desktop. GoodNeWS's `user.ps` then crashes the server
  (SIGSEGV). Quit OpenWindows first: each server takes the whole screen.
- **PSIBER.** It writes into `systemdict`, which OpenWindows 3 makes read-only
  (`invalidaccess`).
- **HyperTIES** needs Sun Forth for SPARC, which has not been found.

**L1-A** is Stop and A, back to the boot PROM.

## Source

- How this machine is built: [sparcstation/news-workstation](https://github.com/SimHacker/WillWrightShowForFood/tree/main/packages/cabinet/sparcstation/news-workstation) (`build.sh`, the Lisp and Garnet scripts), its recipes in [sparcstation/recipes/news-workstation](https://github.com/SimHacker/WillWrightShowForFood/tree/main/packages/cabinet/sparcstation/recipes/news-workstation), and the story in [NEWS-WORKBENCH.md](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/cabinet/sparcstation/NEWS-WORKBENCH.md).
- The free software on its source disk is in `/src`, as built here.
