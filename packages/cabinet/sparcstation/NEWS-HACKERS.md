# For NeWS hackers: the old programs on the last server

This is for people who wrote NeWS, wrote for it, or used it every day: what we have done to run
the old software again, how, and what is still broken. The machine is an emulated SPARCstation 2
in a web page, running SunOS 4.1.4 with all three NeWS servers on its disk, the NeWS
workstation of [NEWS-WORKBENCH.md](NEWS-WORKBENCH.md). Everything here was found and checked on
that machine, by scripts that type into it and read its screen and its serial port
([RECIPES.md](RECIPES.md)). What NeWS was, who made it and why it lost, from Don's accounts on
Hacker News, is [NEWS-HISTORY.md](NEWS-HISTORY.md).

## The goal

Run as much of the old NeWS software as we can, and run it well enough to use, not just to see
start. And anything X11 the machine will run, beside it, under the same window manager.

- **One best server.** OpenWindows 3.0's `xnews` (the SunOS 4.1.4 file, built 26 September
  1991) is the newest server on SunOS 4 and runs X11 and NeWS side by side. The aim is to bring
  NeWS 1.1 and OpenWindows 2 programs up on it, so one desktop holds PSIBER, NeMACS, HyperLook,
  FrameMaker and SimCity together, cutting and pasting between them.
- **The old servers stay.** NeWS 1.1 (`/usr/NeWS`, started by `news11`) and OpenWindows 2.0
  (`/usr/openwin2`) stay on the disk, to play with and to demo what will not be ported, such as
  GoodNeWS, and to check a port against the program on the server it was written for.
- **Patch the toolkit, not the programs.** Don, 12 December 2026: "better to do it less
  intrusively if possible, patching the toolkit for backwards compat over patching individual
  apps." A program we do not control should load unchanged. What it needs from the server it was
  written for comes from a compatibility layer loaded under it. Changing OpenWindows' own
  services, TNT's event manager say, is for emergencies.
- **Every fix written down.** What differs from the 1994 originals, and where to get the
  original back, is in [UPCYCLING.md](UPCYCLING.md). The journal of how each was found is
  [NEWS-WORKBENCH.md](NEWS-WORKBENCH.md).

## The three servers

| Server | On the disk | State |
|---|---|---|
| NeWS 1.1 | `/usr/NeWS`, `news11` | Rebuilt on the machine from Sun's 1991 tree, with a cgthree driver NeWS 1.1 never had (its pixrect drivers stopped at the cg4, and 4.1.4's libpixrect hands it a short ops vector). Six `lib/NeWS` files that 2011 edits broke are back at their RCS heads; `UI.ps` knows the Type 4 keyboard. Listens on port 2000, as OpenWindows does, so one `NEWSSERVER` reaches either |
| OpenWindows 2.0 | `/usr/openwin2` | The sun4 packages from the SunOS 4.1.1 CD. Not started yet |
| OpenWindows 3.0 | `/usr/openwin` | Runs, on the bwtwo and on both cgthrees, with Don's Open Window Manager (`owm.ps`) framing the X windows with TNT tab windows |

The server source stays private. The NeWS 1.1 server is built from it on a scratch disk that is
thrown away, and only the binary reaches the published disk.

## What runs where

| Program | Server | State |
|---|---|---|
| HyperLook 1.5 runtime, SimCity HyperLook Edition | OpenWindows 3 | runs |
| FrameMaker 2.1.1 for OPEN LOOK, the NeWS version | OpenWindows 3, TNT 3.0 | runs. Stan Switzer wrote most of it; it is the TNT showcase, with full keyboard navigation TNT 2.0 lacked |
| Altsys Virtuoso 1.0 | OpenWindows 3 | runs |
| TNT pie menus and tab windows 3.0.2, `owm.ps`, `vwm.ps` (rooms and the Virtual Universe) | OpenWindows 3 | run, with fixes below |
| PSIBER, the CyberSpace Deck (`litecyber.ps`, March 1990) | NeWS 1.1 | runs under news11, and on OpenWindows 3 through the Lite package, with pie menus and typing |
| NeMACS, UniPress Emacs 2.20 with Don's `emacs.ps` | NeWS 1.1 | opens its own windows under news11, and on OpenWindows 3 through the Lite package |
| GoodNeWS 1.2 | NeWS 1.1 | runs under `goodnews`, its C parts rebuilt for SPARC: the Console, terminals, the drawing tool |
| HyperNeWS 1.4, PdB 2.1.1 | OpenWindows 2 | installed, not tried; no earlier HyperNeWS survives |
| X11: SimCity for X11 5.0, Self 4.0, Netscape 1.0 and 4.61, Mosaic 2.7b4, xcalc | OpenWindows 3 | run, under owm or olwm |

## Lite on OpenWindows 3: a package

PSIBER and NeMACS fail on OpenWindows 3 the same two ways: they are built on the lite toolkit
(`DefaultWindow`, `LiteWindow`, `LiteMenu`, `getclick`, `forkeventmgr`), which OpenWindows 3
dropped, and they write into `systemdict`, which OpenWindows 3 makes read-only (`systemdict
readonly` is the last line of its `init.ps`). OpenWindows 2 still had lite; FrameMaker 2.1.1
carries a copy of that NeWS library in `/home/framemaker/NeWS` (its `init.ps` is 23.15,
91/02/11), and those are the lite files we use.

[Lite.ps.3.0](news-workstation/Lite.ps.3.0) puts them in an OpenWindows 3 package:

```postscript
/Lite 3 0 findpackage beginpackage
```

The version is the server's, as with `NeWS 3 0`, `TNT 3 0` and `X11 3 0` in
`/usr/openwin/share/etc/NeWS/packages`. A program meant for every server begins it only where
lite is missing:

```postscript
/LiteWindow where { pop } { /Lite 3 0 findpackage beginpackage } ifelse
```

How it is put together:

- **A systemdict of its own.** The package dictionary starts as a copy of `systemdict` and of
  the `NeWS 3 0` package, and defines `/systemdict` as itself, so `systemdict /Item known` and
  the like find lite. The per-session entries (`userdict`, `errordict`, `statusdict`, `$error`,
  and the session's `userdict` keys) are left out of the copy, so each session still sees its
  own. `definepackage` makes it read-only, so once it is loaded `systemdict` in the package
  names `LiteSystem` (below), a writable copy.
- **Everything before `definepackage`.** `definepackage` makes the dictionary read-only, so the
  lite files are run inside the `/Lite 3000 dict dup begin ... end definepackage` bracket, as
  TNT's own package file does with its `init.ps`.
- **A loader with a log.** `findpackage` loads the file in a bare process with no `userdict`
  and no output. Each file is run through `LiteTry`, which writes `ok` or the error, with the
  operand and execution stacks, to `/tmp/Lite.log`.
- **util.ps's missing half.** OpenWindows 3's `util.ps` is half the size of OpenWindows 2's (23
  KB to 48) and lacks about fifty of its procedures, among them `forkeventmgr`, `eventmgrinterest`,
  `getclick`, `getrect`, `getanimated`, `interactivemove`, `fillcanvas`, `strokecanvas` and
  `setshade`. OpenWindows 2's `util.ps` is run into a scratch dictionary, and only the names
  OpenWindows 3 does not already have are kept.

What OpenWindows 3 broke, found one at a time on the machine:

| Symptom | Cause | Fix |
|---|---|---|
| `typecheck` loading `util.ps` | its `nullprocess` and `nullevent` lines (`/TimeStamp 0 put` into an event) | the two lines left out when `util.ps` is installed |
| `killprocess` at load | the `SLEEPSLOP` calibration, `100 {0 reallysleep} timefor` | a constant |
| `map` of a lite window hangs the client | `forkeventmgr` does `null blockinputqueue`, forks, and pauses; on OpenWindows 3 the child, expressing its interests, waits on the queue its parent blocked | fork as OpenWindows 3's `ClassEventMgr` does, with no block |
| the event manager dies on its first event, `typecheck` in `loop` | `EMgrEventLoop` is `/awaitevent load loop`, an operator, and OpenWindows 3's `loop` wants a procedure | `{ awaitevent } loop` |
| `invalidaccess` in `put` on every EnterEvent | `HandleColormap` stores `/Installed true` in the frame's colormap, read-only on OpenWindows 3 | `installcolormap`, only if it is not installed; olwm and owm look after the default |
| the frame paints its label and stops; the server is busy forever | the stub that autoloads `showicon`, copied into the package, finds itself again after loading `icon.ps`, and loads it again | the copy of an autoload stub fetches the name from the stub's own dictionary at each call |
| an error in a callback or a paint goes unseen | lite paints in a forked process, and the event manager's errors kill it quietly | the event manager keeps running through callback errors, and `CallPaintProcs` is wrapped; both log to `/tmp/Lite.log` with `ErrorDetailLevel 2` |

With those, a `LiteWindow` comes up on OpenWindows 3 with its frame, label, close and stretch
controls, focus lines and a client that paints, and a `DefaultMenu` can be made
([probe-ow3-lite.yml](recipes/news-workstation/probe-ow3-lite.yml)):

![A LiteWindow on OpenWindows 3](news-workstation-lite-ow3.png)

OpenWindows 3's `classend` prints on the console, for each class, the instance variables whose
initial value is a writable array, string or dictionary ("may not be initialized to a writable
version of a compound object"), those a superclass has too ("is duplicate instance variable"),
and a redefined class whose instance variables changed. NeWS 1.1's checked none of these. Both
put the initial value into each instance as it is, so a writable one is shared by every
instance, and a subclass's value replaces its superclass's. The package's `classend` hands
OpenWindows 3's an empty `NewInsVars` and puts the class's own into its `InstanceVars` after,
with the same result and no messages.

### What the old programs still trip on

Found by loading them unchanged
([probe-ow3-nemacs.yml](recipes/news-workstation/probe-ow3-nemacs.yml),
[probe-ow3-softtty.yml](recipes/news-workstation/probe-ow3-softtty.yml)):

- **Writing into systemdict: fixed.** In the read-only package, `systemdict /x 1 put` and
  `systemdict begin /x 1 def end` were `invalidaccess`, and NeMACS's `emacs.ps`, PSIBER and
  SoftTTY all define their classes that way. Now the package ends by copying itself into
  `LiteSystem`, a writable dictionary in shared VM, which is `systemdict` inside the package and
  inside itself. `LiteBegin` begins it above the package and the session's `userdict` above
  that, so a top-level `def` still goes to the session and a `systemdict begin` goes to the
  shared one, where every later session finds it, as on NeWS 1.1. The prelude for a program
  that writes into systemdict:

  ```postscript
  /LiteWindow where { pop } { /Lite 3 0 findpackage beginpackage LiteBegin } ifelse
  ```

  [probe-ow3-systemdict.yml](recipes/news-workstation/probe-ow3-systemdict.yml), on the machine:
  in one session `def` and `put` into `systemdict` work and `emacs.ps` loads with no error; a
  second session finds both names and `EmacsDict`, and not the first session's top-level `def`.
  OpenWindows 3 stores a private object in a shared dictionary without complaint, so sessions
  stay in private VM (`LiteBegin` would make the session shared where a server refused). The
  package also defines NeWS 1.1's `errored`, `stopped` by its old name, which OpenWindows 3 lacks.
- **`//name` for a name that is not defined.** NeWS 1.1's scanner looks an immediate name up on
  the dictionary stack and, if it is not there, leaves the plain literal name, with no error
  (`PostScript.c`). OpenWindows 3's raises `undefined` in `.psparse_token` and the file stops.
  SoftTTY's escape table names `//HTS`, `//CTC`, `//ECH` and `//TBC`, which it never defines, and
  `//stack`. That is the server's behavior, not the program's, so it goes in the package's
  loader: `run` reads the file, finds its `//` names, and puts each one that is not yet defined
  in a dictionary under the program's as itself, which is what NeWS 1.1 gave.
- **Emacs's connection.** NeMACS's first request to the server, `ps_runfile` for
  `PRESENTATION`, is `{ (file) run } errored 0 1 ifelse`, and OpenWindows 3 has no `errored`, so
  it failed before `emacs.ps` was read, and Emacs printed nothing more than its banner. NeMACS
  now sends `ps_lite` first, the prelude above as a `cdef` in `TrmPS.cps`, which does nothing on
  NeWS 1.1 and OpenWindows 2 (they have `LiteWindow`). That and the rest are in "NeMACS on
  OpenWindows 3" below.

Also for the package: Don's lite pie menus (`PieMenus/NeWS/piemenu.ps`, which PSIBER loads) and
`tabwin.ps`'s `TabWindow`, which `emacs.ps` uses when they are there (`systemdict /PieMenu
known`), so every lite program gets pies and tabs. And NeWS 1.1's own widget demo,
`demo/itemdemo` ("ItemClass for Play!": cycle, radio, button, slider, text, message and array
items), as the test of `liteitem.ps`; it sizes its window with `reshapefromuser`, so it also
tests the tracking.

### Next for lite: joined to OpenWindows 3's services

- **Tracking the mouse.** `getclick`, `getrect`, `getanimated` and `interactivemove` run their
  own event loops. Don took the uses of `getanimated` out of HyperNeWS 1.5 when he moved
  it onto TNT for HyperLook, but we do not control all the code, so the package gets replacements with the same
  interfaces, built on `track.ps` (`ClassTrackInterest`) and `fullscreen.ps`, that service
  events and pause the way TNT's own tracking does. SoftTTY's `reshapefromuser` is the first
  caller. Begun: the package's `getanimated` holds `ClassFullScreenInterest` while it runs, as
  TNT's trackers do, so X does not take the button-up and `getclick` ends (PSIBER, below).
- **Selections: done for NeMACS.** OpenWindows 2's `selcompat.ps` joined lite programs to the
  selection service. The package puts a lite selection into OpenWindows 3's `SelectionRegistry`,
  which `Xselection.ps` joins to X11's PRIMARY and CLIPBOARD, and NeMACS cuts and pastes with
  xterm both ways (14 December 2026, below). PSIBER, FrameMaker and the TNT programs are not
  tried.
- **Keys and focus: begun.** `kbdcompat.ps` did the same for the keyboard. The package's
  `addkbdinterests` now makes a lite canvas a `KeyService` client that takes the focus on a
  click, and typing into PSIBER works (14 December 2026, below); function keys, Meta and the
  edit keys are still to pass.
- **Frames and menus.** Lite windows draw their own frames. They could take owm's tabbed frames
  and TNT pie menus, the way Don subclassed and mixed into TNT's classes for tab windows and
  pie menus, so a lite program looks like the rest of the desktop.
- **Rooms and the panner.** To do (Don, 12 December 2026): `vwm.ps` only notices TNT windows.
  Its `Windows` walks the frame buffer's children and keeps the canvases that are objects
  descended from `ClassWindow`, and its room and pan methods are installed in `ClassWindow`. A
  lite window's frame is a plain canvas, and HyperLook's windows are not `ClassWindow`s, so both
  stay put when the view pans and show in every room. vwm should take any top-level canvas,
  moving a plain one with `movecanvas` and keeping its room in the canvas, and the Lite package
  can tell it which canvas is a lite window's frame.
- **Help, damage, defaults**: the Help key, repainting, the user's colors and fonts.
- **Installed: done.** `build.sh lite` puts `Lite.ps.3.0` in `NeWS/packages`, the lite files and
  OpenWindows 2's `compat.ps` and `debug.ps` in `NeWS/lite`, and `psiber` in `/usr/local/bin`.

Then the programs: NeMACS's `emacs.ps` (and NeMACS can be patched and rebuilt too), PSIBER's
`litecyber.ps`, SoftTTY, and the rest of the NeWS tape.

### PSIBER on OpenWindows 3 (14 December 2026)

`psiber` on OpenWindows 3 runs `litecyber.ps` through the package. It loads with no error, the
Deck's rectangle is swept out, and the CyberSpace Deck comes up with its Stack and text. A line
typed there ("3 4 add (cyber) 1 2 3", Return) runs in the Deck's debugged process, Spike, and
its stack shows as 7, (cyber), 1, 2 and 3 above the process
([probe-ow3-psiber.yml](recipes/news-workstation/probe-ow3-psiber.yml)). The pie menus pop
up, take mouse-ahead with Wocka feedback and choose, and a double-click in the text selects and
executes ([probe-ow3-psiber-dev.yml](recipes/news-workstation/probe-ow3-psiber-dev.yml)).
Function keys and Meta are not tried yet. What it took, all in the package or `build.sh lite`,
so every lite program gets it:

- **`self` in `/new`.** Lite's `/new` methods do `/new super send begin ... /x self send`, where
  in NeWS 1.1 `self` is the new instance. OpenWindows 3's `send` keeps it the class.
  `build.sh lite` makes `liteitem.ps`'s two (`maketrackinterests`, `setrange`) send to
  `currentdict`.
- **OpenWindows 2's `compat.ps` and `debug.ps`**, from `/usr/openwin2`: `ColorDisplay?` and the
  other NeWS 1.1 names, and the debugger PSIBER's Debug menu calls. `compat.ps` is cut before
  `/set`, which autoloads `kbdcompat.ps` and `selcompat.ps`.
- **NeWS 1.1's `if` and `ifelse`**, which executed whatever was chosen, procedure or not
  (`Shift 1 -1 ifelse`); OpenWindows 3's want procedures.
- **Numbers.** NeWS 1.1's were all fixed point, so `idiv` and `mod` took reals, and an array's
  or a string's index could be 2.0 in `get` and `put` (PSIBER's text rows).
- **Time.** NeWS 1.1's `currenttime` was minutes, added to and compared as a number.
  OpenWindows 3's is a timeval, `[seconds microseconds]`. In the package `currenttime` is minutes
  since Lite loaded; `sleep` takes minutes, and `def` and `put` of a `TimeStamp` in an event turn
  minutes into a timeval, since an OpenWindows 3 event refuses a number there. `get` of an
  event's `TimeStamp` and `lasteventtime` give minutes, so the pie menus' Wocka feedback
  ("CurrentEvent /TimeStamp get WockaTime add") works, and `blockinputqueue` takes minutes.
  OpenWindows 3's own code is bound to the operators and still sees timevals.
- **Selections.** A NeWS 1.1 selection is a dictionary of what it renders as (`ContentsAscii`),
  with the `Canvas` and the `SelectionHolder` process. The package's `setselection` puts it into
  OpenWindows 3's `SelectionRegistry` inside a `LiteSelection`, a `ClassSelection` that answers
  requests from the dictionary and sends the holder NeWS 1.1's `/DeSelect` when another program
  takes the rank. `getselection` of another program's selection is a dictionary of its
  `ContentsAscii`. `selection.ps` loads after the package, so the class is made at the first
  selection, and until then a program keeps its own selections by rank. A selection's `Holder`
  is its canvas, as `selcompat.ps` made it (PSIBER's double-click asks for it).
- **The sweep.** `reshapefromuser` is `getclick`, then `getrect` to the next click, both in
  `getanimated` loops. Under X a click on the root starts a grab that takes the button-up, so
  `getclick` never ended. The package's `getanimated` activates `ClassFullScreenInterest`, TNT's
  backstop on the root, while it runs, as TNT's trackers do.
- **Keys.** `addkbdinterests` makes the canvas an object (`NewMagic`) with its own
  `ClassEventMgr`, a client of TNT's `KeyService`, whose `/KeyStart`, `/StandardKey` and
  `/KeyStop` send the canvas the events `kbdcompat.ps` sent: integer Names on DownTransition,
  `/RestoreFocus`, `/DeSelect` with `/InputFocus`. `addselectioninterests`,
  `revokekbdinterests` and the function key interests are there too; function keys, Meta and
  the edit keys do not come through yet.
- **Focus on a click.** `ClassFocus` gives the focus to a client canvas on a click in it, but a
  lite canvas's items are canvases inside it whose own interests take the click first, and the
  event names the item's plain canvas. The client also gets a pre-child interest on that click
  (`IsPreChild`, not exclusive), which names the client's canvas in the event and hands it to
  `ClassFocus` as its click-to-type would.
- **The connection back.** The Deck's text talks to the server through a socket it opens back
  to it: it sends `executive` and `_ReadyProcess`, which forks Spike under the debugger, then
  the lines typed. OpenWindows 3's listener reads a connection's first two tokens as an
  authorization method and its data when the server checks them (openwin's `-auth` cookie);
  `executive` and `_ReadyProcess` failed, and the connection was closed ("Lost it!"). And in
  NeWS 1.1 the connection found what the program put in systemdict. So a client socket a lite
  program opens (`%socketc`) starts with `/MIT-MAGIC-COOKIE-1` and the server's own cookie,
  then `LiteBegin`.
- **The debugger's operators.** OpenWindows 2's `debug.ps` calls `getprocesses`, which
  OpenWindows 3 keeps in `debugdict` for its own debug package. The package copies `debugdict`'s
  names in before it loads `debug.ps`.
- **TNTCore under the package.** A `send` keeps only the dictionaries the process began with,
  so TNT's code, run in a lite program's process (KeyService taking the canvas), found none of
  its names. The package copies TNTCore's names it does not have itself.
- **`XNeWS?` true**, as OpenWindows 2's `basics.ps` set it; PSIBER takes its X11/NeWS branches
  on it. And `breakpoint`, PSIBER's last line, suspends the process, so `psh` stays connected.

[probe-ow3-psiber-dev.yml](recipes/news-workstation/probe-ow3-psiber-dev.yml) tries the repo's
`Lite.ps.3.0` and `bin/psiber` without a disk change, in 5 s (RECIPES.md, "Files from the
repo").

**A long line back from Spike killed the Deck** (Don, 15 December 2026; fixed 16 December).
After `stack` in the Deck printed `process(0x3fd470, 'Spike', runnable) (don@DonHopkins.com)
array{4} 3`, the Deck's reader process stopped with `/rangecheck` in `readline`, in the loop
`psh-socket CanWidth string readline ... writeatcaret`. OpenWindows 3's `readline` gives a
rangecheck when the line is longer than its string, and the Deck took no more input.
[psiber11.py](news-workstation/psiber11.py) (`reader`) changes the installed `litecyber.ps`:
- `SafeReadLine` reads a character at a time and returns the string full, so a long line comes
  in pieces;
- an error in the reader's loop prints "An error in the Deck's reader; it reads on." in the
  Deck, and the loop goes on.

[probe-ow3-psiber-dev.yml](recipes/news-workstation/probe-ow3-psiber-dev.yml) has Spike print
1000 A's, then `3 4 add =`: the A's come back in pieces and 7 follows. With `readline` put back
and the catch kept, each piece printed the error line and 7 still followed. On the disk at the
next `build.sh news11`.

### NeMACS on OpenWindows 3 (14 December 2026)

`nemacs README.txt`, or NeMACS in the root pie's Emacs pie, runs Emacs as a NeWS client of OpenWindows 3. The
driver begins the package, `emacs.ps` makes its frames, and `NeWS.ml` opens the file in "Frame
1: README.txt" beside "Frame 0: main". A click in the text moves point there, and typing goes
into the buffer, its mode line marked modified
([probe-ow3-nemacs.yml](recipes/news-workstation/probe-ow3-nemacs.yml); the `-dev` probe tries
the repo's `Lite.ps.3.0` and `bin/nemacs` in 5 s):

![NeMACS on OpenWindows 3: README.txt with a typed line](news-workstation-nemacs-ow3.png)

What it took:

- **No magic cookie.** With openwin's cookie the listener reads a client's first two tokens as
  its authorization, and NeWS 1.1's `libcps` sends none, so the driver's first requests were
  eaten and Emacs printed only its banner. `.cshrc`'s `openwin` and `openwin-olwm` start the
  server with `-noauth`, Sun's way for older clients; `.xinitrc`'s `xhost +` already let every
  host in. NeMACS needs no OpenWindows 3 `libcps`: the wire protocol is the same.
- **The driver, rebuilt.** The binary on the disk predated `ps_lite`. `build.sh nemacs` puts the
  NeMACS repo's `TrmPS.cps` and `TrmPS.c` and
  [make-nemacs.sh](news-workstation/make-nemacs.sh) on the system disk, and `machine.sh 'sh
  /usr/local/src/nemacs/make-nemacs.sh'` makes the driver and `temacs` again in `/src/NeMACS`
  and installs `/usr/local/bin/emacs`.
- **The library path.** The binary looks for `/usr/local/lib/emacs/emacs/maclib` and so on, one
  level below where the library is installed, so it found no `NeWS.ml` and typed the driver's
  sequences into the buffer ("300z"). `build.sh nemacs` links `/usr/local/lib/emacs/emacs` to
  `.`.
- **`self`.** NeWS 1.1's is the topmost object on the dictionary stack; OpenWindows 3's operator
  is the object sent to. `EmacsFrame`'s `/new` does `/new super send begin` and stores `self`,
  the new frame, in its terminal's table, where OpenWindows 3 stored the class, and the frames'
  timers then sent to the class. The package defines `self` as OpenWindows 3's own `class.ps`
  does for a server without the operator.
- **`IsFixedPitch`.** `SetFrameFont` asks for a NeWS 1.1 font's `IsFixedPitch` unless `version`
  is (2.0); an OpenWindows 3 font has `isFixedPitch`. The package's `get` gives that.
- **The bitwise operators** took reals, as `idiv` and `mod` did (`encode16` on a frame's size).
- **`clipcanvas`.** NeWS 1.1's consumed the path (`sh_clipcanvas` ends with `cs_newpath`), and
  a path of a single current point made no clip; OpenWindows 3's keeps the path, which is why
  TNT writes `damagepath clipcanvas newpath`. `setframelabel` does `rectpath clipcanvas` on the
  tab, paints in a `gsave` and ends `initclip clipcanvas`, which on OpenWindows 3 clipped the
  frame, and the client canvas inside it, to the tab: the first screen stayed and nothing drawn
  after it showed. The package's `clipcanvas` and `eoclipcanvas` do as 1.1's did.
- **A frame's first repaint.** Emacs draws a new frame before it is mapped. `EmacsFrame`'s
  `/resume` maps it, in a forked process whose paint clears it and asks Emacs for it again
  (`FCDAM`), and only then sets `isResumed`; `poststring` drops what a frame sends while it is
  not resumed. On OpenWindows 3 the paint could come first, or its damage reach Emacs before
  there was anything to repair, and "Frame 0: main" stayed blank. `build.sh nemacs` installs
  `emacs.ps` with the frame resumed first and, once mapped, asking Emacs to draw all of it
  (`FCPNT`).
- **Meta.** `sendascii` took Meta from the key event's `KeyState`, which held `/Meta` on NeWS
  1.1. OpenWindows 3's holds key codes and cannot be written (putting `/Meta` there was
  `invalidaccess`, and the keyboard process died). The package sends a Meta key as its code plus
  128, as X11/NeWS did, and `build.sh nemacs` makes `sendascii` turn that bit into `PC_META`.
  Meta-x prompts.
- **Function keys.** TNT's `KeyService` sends a function or arrow key as a string, F1 as
  `(\033[224z)`; the package passes it on as an `InsertValue`, as NeWS 1.1's
  `addfunctionstringsinterest` did. F1 opens a frame.
- **Pie menus.** NeWS 1.1's `init.ps` loaded `piemenu.ps`, which made `PieMenu` the
  `DefaultMenu`, and NeMACS makes its menus from what `DefaultMenu` was when `emacs.ps` loaded.
  `build.sh lite` installs NeWS 1.1's `piemenu.ps` with the lite files and the package loads it,
  with `overlayerase` (gone from OpenWindows 3) as `erasepage`. The first right click loads the
  menus and shows the main pie; Help > History shows the key history.
- **`ThisWindow`.** A menu item sends to `ThisWindow`, the first window on the send stack. In
  OpenWindows 3 a forked process keeps its dictionary stack but not its sends, and reading
  `SendStack` in a menu's process or a window's event manager brought xnews down (`SIGSEGV`) or
  hung it. A send also takes the sender's dictionaries off the stack, so the first menu, shown by
  `/showat MainMenu {send} /doit curDsp send`, has no window on the stack either. Each `showat`
  now keeps a window in the menu: one on the dictionary stack, the parent menu's, or the topmost
  lite window under the pointer, which each frame canvas names. (`canvasesunderpoint` gives the
  topmost canvas and its ancestors only, and there the topmost canvas is "Loading menus...".)
- **`popmsg`.** OpenWindows 2's stays up until it is clicked, and "Loading menus..." stayed. The
  package's goes when the pointer leaves it too, as NeWS 1.1's did.
- **Selections.** A region dragged out with the left button is the primary selection, and a
  middle click pastes it into an xterm. Text selected in an xterm comes into Emacs with M-x
  `stuff-primary-selection`. `emacs.ps`'s `stuff-selection` asked `selectionrequest where`
  with no slash, which ran `selectionrequest` with the frame under the rank as the request, and
  the answer put `/UnknownRequest` in every key of the frame; its input process died at the next
  drag. `build.sh nemacs` adds the slash.
- **Lines left behind.** After M-v, the frame's last line showed the line that had been there
  before, with the new one drawn over it. Emacs's line insert and delete (`CalcID` in
  `DspVScreen.c`) asks for one inserted line at the bottom of the scrolling region and then draws
  the new line as if on a blank one. With no lines left to move, the driver's `PsInslines` and
  `PsDellines` returned without doing anything, where a terminal blanks the rows from the
  cursor down. They now blank them (`TrmPS.c`). OpenWindows 3's `copyarea` was not the cause:
  it moves every row it is given, in `emacs.ps`'s flipped character-cell matrix too
  ([probe-copyarea](recipes/news-workstation/probe-copyarea.yml)).
  [probe-nemacs-redisplay](recipes/news-workstation/probe-nemacs-redisplay.yml) scrolls, opens
  and kills lines, with [nemacs-trace.ps](news-workstation/nemacs-trace.ps) logging every
  call the driver makes to `emacs.ps`.
  [probe-nemacs-driver-dev](recipes/news-workstation/probe-nemacs-driver-dev.yml) builds
  the repo's `TrmPS.c` into the running snapshot and tries it, with no disks made.
- **Frame menus 20 seconds late.** A right press on a frame or its tab brought the frame pie
  up only when xnews printed "input queue lock broken!". OpenWindows 3 makes an expressed
  interest in a mouse button `Synchronous`: delivering its event blocks the input queue until
  the process unblocks it, which no NeWS 1.1 program does. `Lite.ps.3.0`'s `expressinterest` and
  `forkeventmgr` set `Synchronous` false once an interest is expressed. The pie now comes up on
  its own delay and tracks.
- **A frame that stopped taking clicks.** An uncaught error ends a process's whole group in
  OpenWindows 3, where NeWS 1.1 ended the process. Menus and moves fork inside the frame's event
  manager, so one failing item (Close sent to a null `ThisWindow`) ended the frame with it, and
  later presses fell through to owm's root menu. Lite's `fork` runs the procedure under `stopped`
  and logs the error.
- **The left button drags.** NeWS 1.1's and OpenWindows 2's lite frames bring a window to the
  top on a left click and move it only with the middle button. On this desktop owm's and TNT's
  tabbed windows drag with the left button, so the package's `clicktotop` brings the window to
  the top and then slides it until the button goes up; a click without moving only raises it.
- **Fonts it doesn't have.** NeMACS's font menus ask for Boston and Cyrillic, and OpenWindows
  3's `findfont` stops with `invalidfont`, so `menu-defs.ps` stopped at its More menu and every
  menu after it (Helvetica, Courier, Other, Color) was undefined. The package's `findfont`
  gives Courier for a font the server lacks, as a PostScript printer does.
- **Whole numbers.** The font menus label a size `point round (% point) sprintf` and send Emacs
  `set-frame-font` with `Family.Point` from the label. OpenWindows 3's `round` gives a real,
  printed `24.0`, and Emacs had no font `Times-Roman.24.0`. The package's `sprintf` prints a
  whole real as an integer, as NeWS 1.1's fixed-point numbers printed, and fills the first `%`
  from the argument nearest the format, as NeWS 1.1's `util.ps` did.
- **Colors.** A color chosen from the Color pie came out black or white. The pie quantizes
  hue, saturation and brightness with `cvfixed`, `16384 mul floor cvi -14 bitshift`, which kept
  14 bits of fraction of a NeWS 1.1 16.16 fixed-point number; on OpenWindows 3 it leaves 0 or 1.
  `build.sh nemacs` makes it `16384 mul floor 16384 div`. Then the frame sends Emacs its color
  scheme with `colortorgb`, which OpenWindows 3 lacks, and `5 string cvs` of each component, a
  `rangecheck` for `0.734375`. The package defines `colortorgb` and `colortohsb`, and its `cvs`
  of a real writes as many digits as fit, as NeWS 1.1's short numbers did.
- **The tab had no window.** A menu found its window by the frame's rectangle, and a tabbed
  window's tab lies past `FrameWidth`. It now walks up from the canvas of the event it shows at
  to the frame canvas, then asks `canvasesunderpoint`, then the old rectangles.

To look at: after the first menu, Emacs leaves a piece of the main pie's edge on the frame until
the next full redraw, and the minibuffer's message can be drawn over the last one. A NeMACS pie
left up in click mode keeps its exclusive right-button interests while owm's root pie comes up
over it. The first move outline after a while flashed a screen from minutes before, and
`interactivemove`'s outline is drawn under TNT windows with its horizontal lines running to the
screen's edge.

### GNU Emacs 18 on TNT

GNU Emacs 18.57.98 with Don's TNT interface (May 1991, after Chris Maio's) is a TNT client, not
a lite one, so it needs no package. `tnt.c` talks to the server through OpenWindows 3's `libcps`
and `libwire`, and `tnt.ps`, loaded into the server, draws Emacs's own window and tracks the
mouse with TNT's `ClassTrack`. A selection dragged past the window's edge keeps scrolling on
TNT's track timer (`/TrackTimer`, `track:selection-timer`, and `tnt-auto-scroll` in
`tnt-win.el`). NeMACS scrolls only when the mouse moves.
[build.sh](news-workstation/build.sh) `emacs18` puts the source
([PieMenus/Emacs/emacs-18.57-tnt](https://github.com/SimHacker/PieMenus/tree/main/Emacs/emacs-18.57-tnt))
in `/usr/emacs` without its 1991 objects and executables, and
[make-emacs18.sh](news-workstation/make-emacs18.sh) builds it there on the machine with Sun's
`cc`, in about 370 emulated seconds; `emacs18` runs it, and the root pie's Emacs pie has it
beside NeMACS ([emacs18.yml](recipes/news-workstation/emacs18.yml)).

### Lucid Emacs 19

Lucid Emacs 19.9 (January 1994) is the Emacs Lucid, Inc. made for its Energize C and C++
environment and gave away; after Lucid closed it went on as XEmacs. It is a plain X client, with
its own menubar, scrollbars and dialog boxes drawn by Lucid's widget library, `lwlib`.
[build.sh](news-workstation/build.sh) `lemacs` takes it from the
[Lucid Demo Pack CD](https://archive.org/details/lucid_demo_pack_cdrom) (February 1994, put on
the Internet Archive by jwz): the source distribution and the ready-made SunOS 4.1 executable,
unpacked together into `/usr/local/lib/lemacs-19.9` as the CD's `README.executables` says, so
the executable finds its Lisp library beside it. X and `lwlib` are linked into the executable,
so nothing is built on the machine. [lemacs](news-workstation/bin/lemacs) runs it, and the root
pie's Emacs pie has it beside the other two ([lemacs.yml](recipes/news-workstation/lemacs.yml)).

The same CD's Lucid C 3.1, Lucid C++ 3.1p1 and Energize 2.5 are installed beside it and wait
for license keys: [lucid/README.md](news-workstation/lucid/README.md) says how they were
installed, what Lucid's FLEXlm license files hold, and what is left to do.

The NeMACS snapshot shows NeMACS with Don's letter of 17 August 1988 to James Gosling and the
NeWS team about text selection in NeMACS, and beside it in `pageview` Gosling's "A Redisplay
Algorithm", the redisplay UniPress Emacs kept from his Emacs and rms rewrote for GNU Emacs. The
paper is a scan; [scan2ps.py](news-workstation/scan2ps.py) makes it PostScript Level 1 that
`pageview` shows, one `imagemask` a page.

## psh, then and now

Old scripts are run with `psh`, and the two psh's differ. NeWS 1.1's (`clientsrc/client/psh.c`,
9.7 of 88/02/10) takes one file, pastes up to nine more arguments into its text where it says
`$1` to `$9`, turns a `#` at the very start into `%` so a `#!` line is a comment, and sends
` quit ` at the end. OpenWindows 3's (24,576 bytes, 26 September 1991) sends any number of files
and stdin in order over one connection, has `-i` (which sends `$PSHRC`, `~/.pshrc` or
`$OPENWINHOME/lib/pshrc` first), `-s string` and `-display`, and, its man page says, "no
mechanism for passing command line arguments to the script itself".

The server gives no hook: each connection's process runs `clearpackagestack` and then executes
what the client sends (`listener.ps`). So the prelude goes in from the client. For scripts that
take no arguments, `psh begin.ps old.ps` already works. For the rest, a `psh11` built on the
machine from the 1.1 source, linked with OpenWindows 3's `libcps`, keeping 1.1's `$1`
substitution and sending the Lite prelude first, runs NeWS 1.1 scripts unchanged.

## The rest of the desktop

Fixes and additions for OpenWindows 3, each in [UPCYCLING.md](UPCYCLING.md):

- **owm.ps** (1.15, 11 October 1991): Motif dialogs came up 1 by 1, because owm resized a
  window it had not framed without the ConfigureNotify Motif waits for, and took the 1 by 1
  size hint Motif leaves behind; Self's windows, hinting 0 by 0, came up 2 by 2. `AutoSticky`,
  which only `vwm.ps` set, stopped owm on any X window with a `WM_CLASS`. The easter egg from the
  earlier owm is back as Framed XCalc: every button of an xcalc in a TNT frame of its own.
- **vwm.ps** (Sun's Virtual Window Manager Prototype, 1.9): rooms and the Virtual Universe
  panner beside owm, after three fixes (a defaults dictionary left on the stack, a window
  object nobody held, and room button clicks that went to TNT's `GlobalEventMgr`).
- **rootmenu.ps**, new: olwm's own menu file, `~/.openwin-menu`, read in the server and made
  into TNT pie menus, with olwm's keywords as procedures.
- **forkunix** defined again over `runprogram` (OpenWindows 3 has no `compat.ps`).
  OpenWindows 3's `sleep` takes `[seconds microseconds]`; NeWS 1's took minutes.
- **HyperLook 1.5** counts two-digit years from 2000; SunOS 4's `date` printed 2026 as `<6`.

## On the network

The emulated LANCE reaches the cabinet's router, `192.168.60.1`, which is Titan: a TCP stack
that answers rsh, HTTP, TFTP and SimCity's calls on port 7777 ([VIRTUAL-NETWORK.md](../VIRTUAL-NETWORK.md),
"Titan on the network"). NeWS's own socket files work over it as they did: `(%socketcPORT.HOST) (r) file`
connects from the server, and `(%socketlPORT)` listens. X11 programs reach other players'
screens, as SimCity's Add Player... does (SimCityNet, [SIMCITYNET.md](../SIMCITYNET.md)).

Don, 12 December 2026: "love to telnet out with the postscript terminal emulator to the pdp-10
and play zork in it." The terminal is SoftTTY (`PieMenus/NeWS/telterm.ps`), Don's 1987
PostScript terminal emulator for Wedge Computer: a `TTY` subclass of lite's `DefaultWindow`,
whose `telnet` opens `(%socketc23.)` plus the host name from inside the server, with no Unix
process at all (the file has it at port 25 now; 23 is telnet). It needs the Lite package and
the tracking replacements for its `reshapefromuser`. The PDP-10 is the cabinet's KA10 running
ITS, in the same browser or another player's, with Zork. ITS's own TCP needs the IMP, the
biggest piece and not built; the planned way in is shorter: the cabinet's router (`192.168.60.1`)
will answer telnet from the Sun and join the connection to one of ITS's MTY terminal lines, the
first network step in [PDP10.md](../PDP10.md#one-its-for-everyone-the-server-and-its-backplane).
ITS sees a terminal, SoftTTY sees a socket, and Zork sees a player.

SoftTTY's SUPDUP was begun, not finished: every version has `start-supdup`, to gather a display
code's arguments, and nothing that calls it, and its line saving (`SavedLines`) is commented
out. What is there and what is to write is in
[NEWS-WORKBENCH.md](NEWS-WORKBENCH.md#order-of-work), item 11, with the story it is for: mail
found on a broken-into Sun 4 that leads, over a time-traveling magic ARPANET, to a fictional BBS
and to Zork on ITS.

## Who this is for

The people who made NeWS and its programs, so the workstation is fit to show them: James
Gosling, David Rosenthal, Mike Gallaher of UniPress Emacs, Stan Switzer, and everyone who wrote
for the NeWS tape. If you wrote something that ran on NeWS and it is not here, or you know why
something here is broken, Don would like to hear from you.

↑ [NEWS-WORKBENCH.md](NEWS-WORKBENCH.md) · [UPCYCLING.md](UPCYCLING.md) · [SPARCSTATION.md](../SPARCSTATION.md)
