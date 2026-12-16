# Upcycling the SPARCstation: what is not 1994

The SPARCstation in the cabinet is emulated to be the machine: the SPARC integer unit and FPU,
the sun4c MMU, the SBus cards' own FCode PROMs, the boot PROM, the disk, the audio chip, the
keyboard and mouse protocols. SunOS 4.1.4 and everything on it run unmodified binaries. But
nobody here wants a museum piece that is miserable to use. Where a 1994 Sun, a browser and a
person in 2026 do not fit together, we changed something, on purpose. This file lists all of it:
what is different from a pure, accurate port, why, where it lives, and how to get the original
back where that is possible.

There are four kinds of change, and they are kept apart:

- **The machine and the emulator**: how the hardware is configured, and where the emulator
  takes liberties with time, the disk and sound.
- **The page**: ways to use the machine that a Sun never had: the pointer, the keys, screens in
  tabs and full screen, looking inside, snapshots.
- **The disk's setup**: the software configured for this page, with new files beside the old
  ones and no original changed.
- **Fixes and patches to the period software**: bugs in 1989 to 1994 programs fixed, and
  license checks removed. Each patched binary keeps the original beside it.

The journal of how each was found is [NEWS-WORKBENCH.md](NEWS-WORKBENCH.md) (the disk) and
[SPARCSTATION.md](../SPARCSTATION.md) (the emulator and the page). This file is the list.

## The machine

- **Three screens.** The NeWS workstation has a bwtwo in SBus slot 1, the console, and two
  cgthrees in slots 2 and 3 (`fb: [bwtwo, cgthree, cgthree]` in
  [recipes/news-workstation/lib.yml](recipes/news-workstation/lib.yml)). A real SPARCstation 2
  could hold the same three cards. The second cgthree is there so two players, or two window
  systems, can each have one. A screen nobody is looking at is not drawn
  and costs nothing. `build.sh home` makes `/dev/cgthree1`, which MAKEDEV had not.
- **64 MB** of memory.
- **The IDPROM.** A blank one is written for the model: Ethernet `8:0:20:0:0:1`, host id
  `51000001` on a SPARCstation 1 and `55000001` on an SS2. Real machines had a unique one from
  the factory. A `hostid` parameter on the link, to show licenses failing, is designed in
  [PAGE-AND-GUEST.md](PAGE-AND-GUEST.md#the-machines-id-a-link-that-breaks-the-key).
- **The clock** is the host's time, set when the machine is built and again when a snapshot is
  loaded, so a machine resumed from a snapshot made last month knows today's date.
- **The hostname** is `tumtum`, the name of Don's Sun 4/110. ttya's getty is off, since with no frame
  buffer the console is ttya and two readers would split every keystroke.

## The emulator: time, the disk, sound, the screen

- **Speed.** The default, MAX, runs busy code as fast as the host can and lets idle time pass at
  the wall clock's pace, so the window system's key repeat and double clicks, which SunOS times
  by the machine's clock, still work. SKIP also jumps through idle time, so `sleep` and timed
  games race. The real speeds are on the same slider: SS1, SS1+ and SS2 by their MIPS. One
  thing to know: the guest's `sleep` is not an emulated second for an emulated second, so a
  recipe's long delays in the guest come out later than the recipe's own waits.
- **Keys at real speed** (on at first): while a key is held, the machine runs no faster than
  the wall clock, because the PROM, the console and X repeat a held key after a delay on the
  machine's clock, and flat out a tap lasted long enough to repeat.
- **The disk is instant.** While the SCSI controller has a transfer pending, the idle loop
  does not wait, so no seek or rotation time is spent. The disk image is fetched from the site
  in 64 KB pieces as the machine reads it, cached in the browser, and writes are kept in the
  browser and played back over the image on the next boot. A page that opens a snapshot keeps no
  writes and starts from the snapshot each visit.
- **Sound.** The Am79C30's MAP gain filters are stored and not applied: the byte the driver
  writes is the sample. The browser will not play sound before a click or a key, so the speaker
  opens on the first one. The sound stops while the page and its screens' tabs are all out of
  sight.
- **The screen** is drawn every 16 ms, the band of rows written since the last frame, not
  scanned out line by line as the card did.
- **The network is one router so far.** `le0` is plugged into the cabinet's adapter, which
  answers ARP and ping for `192.168.60.1` and drops everything else
  ([VIRTUAL-NETWORK.md](../VIRTUAL-NETWORK.md)). The other machines, the switch and the router's
  services come next.

## The page

All in [SparcMachine.svelte](../../../apps/ties/src/lib/machines/SparcMachine.svelte) and
[sparc-pointer.js](../../../apps/ties/src/lib/sparc-pointer.js) unless said; the settings are
kept in the browser, and Preferences resets them.

- **An absolute pointer on a relative mouse.** A Sun mouse only reports motion. With pointer lock
  off, the page sends where the browser's cursor is and the worker moves the Sun mouse by the
  difference, after first pushing the cursor into a corner to know where it starts. It finds the
  cursor X draws by its picture, so once the Sun cursor is seen following, the browser's own is
  hidden over the screen and there is one cursor. When a program moves the cursor itself, as
  Open Look does onto a menu or a notice's default button, that jump is noticed and followed.
  This needs X to move the cursor a pixel for a pixel, which `xset m 1 1` in `.xinitrc` gives.
- **Pointer lock**, for relative motion as the mouse really was. **A click locks the pointer**
  (on at first): a click on the screen locks it, and Escape lets it go.
- **Escape.** The browser keeps Escape for ending pointer lock, and no page can stop it. **Escape
  goes to the Sun too** (on at first) presses the Sun's Escape when a lock ends that way, so vi
  and Emacs get theirs. Full screen in Chrome, Keyboard Lock gives the page Escape outright, and
  holding it down lets go.
- **The keyboard.** Keys go to the Type 5 while the screen has the focus, the pointer is locked,
  or nothing else on the page is taking them. The key a Mac labels Delete goes out as the Sun's
  Delete, the DEL SunOS erases with. **Option is the Sun's ◆ Meta** (on at first), so Emacs's M-x
  is Option-x. The keys a host keyboard lacks (Stop, Again, Props, Undo, Front, Copy, Open,
  Paste, Find, Cut, Help, Compose, the Metas, L1-A) are a row of buttons, and the whole Type 5 is
  a panel, with Stop and the modifiers staying down until the next key, so Stop then A is L1-A.
- **Screens anywhere.** Each screen can be above the toolbar, in its node in the outline, in a
  tab of its own (to drag onto another monitor), or full screen. Full screen is the Sun's screen
  and nothing else; with the pointer unlocked, the top edge brings the bar down. Each place has
  its own pointer lock, full screen and keys.
- **One desktop across two screens** (`runs.desktop`): with OpenWindows on both cgthrees, the
  mouse is one pointer, off the right edge of one onto the next, as on a two-headed Sun.
- **Looking inside.** The SunOS, Memory and Virtual memory nodes read the running kernel without
  changing it: processes, load and memory as `ps` and `vmstat` would show them, code and words
  through the MMU with `/vmunix`'s symbol names, each context's mappings. They read through the
  page tables without setting the accessed or modified bits, so looking leaves no trace.
- **Serial port A** is shown as a node; the workstation copies OpenWindows' and NeWS 1.1's server
  errors to it.

## Snapshots and recipes

- **Resumed, not booted.** Almost every page starts from a snapshot, the machine's memory and
  state saved at a desktop with a program up, in seconds instead of a boot and a login. A
  snapshot records the sha1 of the disks it was made on, and the page refuses it on others.
- **Recipes** ([RECIPES.md](RECIPES.md)) make the snapshots: typed commands, pointer moves and
  waits for pictures on the screen, played on the emulator off the page, so every snapshot can be
  made again after the disk changes (`sparc-snap.mjs rebuild --all`).
- **Snapshots saved in the browser** are listed in the catalog tree under their entries.
- **Found and worked around, not fixed:** just after a resume, OpenWindows on two screens drops
  most of the first mouse motion; recipes send the pointer home twice.

## The disk's setup

New files and settings on the NeWS workstation's disk, made by
[news-workstation/build.sh](news-workstation/build.sh). Of what came with SunOS or a program,
only `/etc/rc.local` (lines added) and `/etc/sendmail.cf` (made from Sun's, below) are changed
here.

- **`.xinitrc`**: `xset m 1 1` (no mouse acceleration, for the page's pointer), `xhost +` (the
  room's trust, below), `tilejets.ps` (the console jet and the shell jet side by side instead of
  on top of each other), and the root menu.
- **The network's names and trust** ([../VIRTUAL-NETWORK.md](../VIRTUAL-NETWORK.md)): `/etc/hosts`
  names every machine of a room the same way in every cabinet (`m1`, `player1`, `m2.player1`),
  `/etc/defaultrouter` is the cabinet's adapter, `192.168.60.1`, and root's and don's `.rhosts`
  say `+`, as a 1993 lab's did. SunOS already came with `+` in `/etc/hosts.equiv`.
- **The root menu** ([rootmenu.ps](news-workstation/rootmenu.ps)): new code. OpenWindows 3's
  root menu is olwm's, and owm had only the hooks for one. `rootmenu.ps` reads olwm's own menu
  file, `~/.openwin-menu`, in the server, and makes each menu a TNT pie menu.
- **`.cshrc`**: the paths and every NeWS and OpenWindows variable (`OPENWINHOME`, `NEWSHOME`,
  `NEWSSERVER`, `FONTPATH`, `DISPLAY` and the rest), so every program finds its server; the
  server logs to `~/openwin.log` and `~/news11.log`, and to ttya.
- **`/usr/local/bin`** launchers ([news-workstation/bin](news-workstation/bin)): `simcity`,
  `simcity-x11`, `cam`, `nemacs`, `news11`, `psiber`, `openwin-olwm` and the rest, each starting
  its program from the right directory with the right environment. `simcity-sound` starts SimCity
  for X11's sound server alone, on the display of a player whose windows another machine's
  SimCity opens. `nemacs` runs NeMACS in its own
  NeWS windows, under OpenWindows 3 through the Lite package (NEWS-HACKERS.md).
- **`date`**: SunOS 4's `date` takes the tens digit of `%y` from the years since 1900, so 2026
  comes out as `<6`. The wrapper in `/usr/local/bin` gives two digits; HyperLook's clock reads it.
- **`README.txt`** in `/` and `~don`: how to start each window system and each program.
- **NeMACS's library**, `maclib`, `ps` and the databases, installed where the binary looks.
- **psterm's termcap** in `/etc/termcap`.
- **Mail between a room's machines** ([../VIRTUAL-NETWORK.md](../VIRTUAL-NETWORK.md#mail-14-december-2026)):
  `/etc/sendmail.cf` is made from Sun's subsidiary one with the machine's name in the room, which
  `netnames` asks the router for by TFTP every 15 seconds (from `rc.local`), and two rules that
  send mail for the room's machines straight to them. Every snapshot is tumtum inside; without
  this, mail went to a `mailhost` there is none of, and went out from `@tumtum`.
- **Apache 1.3.42** (2010) in `/usr/local/apache`, built on the machine with gcc 2.7.2.3 by
  [make-apache.sh](news-workstation/make-apache.sh) and started by `rc.local`: newer than the
  machine by sixteen years, as gcc 2.7.2.3 is by three. Its home page, `http://tumtum/`, is a
  site about the machine made from markdown ([news-workstation/www](news-workstation/www),
  [www.py](news-workstation/www.py)) as HTML and GIF that Netscape 1.0 can read, and the browsers'
  launchers open it when given no address.
- **TinyMUD 1.5.5 and LambdaMOO 1.8.1** in `/home/mud`, built on the machine with gcc 2.7.2.3 by
  [make-muds.sh](news-workstation/make-muds.sh) and started at boot by
  [muds](news-workstation/bin/muds): `telnet localhost 4201` for TinyMUD, which starts from
  `small.db`, the core of the original TinyMUD universe, and `telnet localhost 7777` for the
  MOO, with LambdaCore (2004; the December 1995 core is beside it). Sources are in `/usr/local/src`.
  These are the best, most playable versions of each that people will recognize (Don, 15
  December 2026). This machine is a museum of the mid-1980s to 1990s, of old software recovered,
  not a catalog of recent versions. More versions can come later: the first surviving ones are
  TinyMUD 1.4.1 and LambdaMOO 1.7.8p4 (1994).
- **FrameMaker 2.1's passwords** for this machine's host id, worked out by
  [fmpasswd.py](news-workstation/fmpasswd.py) from how `maker2ol` checks them, since Frame gave
  them out by phone.

## Fixes and patches to the period software

Bugs that were in the originals, fixed. Where a binary is patched, the original is kept beside it.

- **SimCity for X11's sound server** (`res/sounddev`, DUX 1994). Its test for growing its μ-law
  buffer is backwards, so the buffer is never made, and the first sound is written through a
  null pointer. The server dies and SimCity never notices, because it sends without waiting for
  an answer, so the game was silent. One instruction swapped (`build.sh sounddev`); DUX's is
  `res/sounddev.dux`.
- **HyperLook's year.** `SysDate` in HyperLook 1.5's `util.ps` adds 1900 to a two-digit year, so
  after 1999 the date is a century off. The constant is 2000 now, in the compressed PostScript
  (`build.sh hyperlook`).
- **HyperLook's own window.** The system stack, with Tools, Draw, Open and Exit, saved its place
  at the bottom left, where SimCity's scenario chooser covers it. Its saved `ScreenX` and
  `ScreenY` are the top right now, the same 14 and 13 pixels in from the corner, in the
  runtime's `stacks/system/system.stack`, so it opens there for every user (`build.sh hyperlook`).
- **owm and Motif** ([owm.ps](news-workstation/owm.ps)). Netscape 4.61's license and error
  dialogs came up 1 by 1 pixel: owm resized a window it had not framed yet without sending the
  ConfigureNotify Motif waits for, and took the 1 by 1 size hint Motif leaves behind. owm now
  sends it and takes the bigger of the window's size and the hint. This also fixed Self's
  windows, which came up 0 by 0.
- **Rooms and windows in windows** ([vwm.ps](news-workstation/vwm.ps)): every map of a window
  inside another window's canvas, such as Framed XCalc's, ended in an error in owm's event
  manager. `vwm.ps` leaves those out of rooms.
- **NeWS 1.1 on SunOS 4.1.4** ([news11-lib.py](news-workstation/news11-lib.py),
  [news11-server.py](news-workstation/news11-server.py),
  [news11-build.sh](news-workstation/news11-build.sh)). Six files of NeWS 1.1's PostScript
  library were broken by 2011 edits; their RCS heads are put back. `UI.ps` learns the Type 4
  keyboard. NeWS 1.1 had no cgthree driver, and 4.1.4's libpixrect hands it a short ops
  vector, so the server is rebuilt on the machine from Sun's 1991 source with a cg3 driver. It
  listens on port 2000, as OpenWindows does, so one `NEWSSERVER` reaches either.
- **PSIBER on NeWS 1.1** ([psiber11.py](news-workstation/psiber11.py)): its font menus named
  X11/NeWS's Folio faces, which NeWS 1.1 never had, so Times-Roman stands in; and it drew through
  X11/NeWS's `setbackcolor`, which NeWS 1.1 lacks, so it masks the text color through the backing
  canvas instead.
- **NeMACS**: the `O_NDELAY` fix, in the NeMACS repository.

Licenses, removed so the programs run on this machine. This is an archive for study.

- **SimCity HyperLook Edition**: `sim` is a patched binary that needs no key (Tenox's); DUX's is
  kept as `sim.dux`. `simcity-keygen`, built on the machine, makes keys for the later Unix
  versions.
- **SimCity for X11 version 5.0** (`build.sh simcity5`), in `/home/SimCity-X11` in place of
  Multi Player SimCity for X11 2.17: 2.17's interface, DUX's Tcl, on the 2007 C, built from
  source on this machine. It has no license: the key window, its handlers and the Multi Player
  check are gone. Tk's pixmap, bitmap and cursor tables are keyed by display and ID, so a
  joiner's icons keep their sizes ([VIRTUAL-NETWORK.md](../VIRTUAL-NETWORK.md)); the city's name
  is kept as a copy; the bulldozer's sound stops; and the plane crash is back. DUX's 2.11 and
  2.17 are on the source disk, in `/simcity/x11`.
- **More than one player on SimCity for X11 2.17** (`patch-sim.py`). DUX's Tk opens a second X
  display only when two words, `_MultiEnabled` and `_YesYes`, are equal, which a Multi Player
  license made them. Tenox's patch skips the license but leaves them unequal, so `AddPlayer`
  on any other display fails with "couldn't connect to display" before any socket is made.
  Screens of one display share its connection, which is why two cgthrees worked. One `bne`
  after their compare in Tk's `GetScreen`, at `0x4cbec`, is a `nop`. `patch-sim.py sim.tenox
  sim` makes the patched binary from Tenox's, checking the old bytes before each patch.
- **SimCity 2.17's city name** (`patch-sim.py`). `setAnyCityName` kept the pointer it was given
  instead of a copy, and `sim CityName NAME` gives it an argument word from Tcl's `Tcl_Eval`,
  which lives in a buffer the next command reuses. So `sim CityName` answered with pieces of
  later Tcl source, and a city saved after a rename carried the garbage. Its body now calls a
  routine in the zero padding at `0xf3d40` that copies the name with `malloc` and `strcpy`
  (keeping the original pointer if `malloc` fails) and stores the copy in `CityName`. The old
  name is never freed: the first is a string constant. The same fix is in the OLPC source,
  `micropolis-activity/src/sim/w_util.c`.
- **Virtuoso 1.0**: Tenox's patch, two branches changed so it skips its license server.

## Changed on purpose: SimCity for X11's Tcl, modernized

SimCityNet should be fun and easy to play from the first click ([SIMCITYNET.md](../SIMCITYNET.md)),
and SimCity for X11's interface is Tcl that it loads at start, so it is ours to change. The
changes are one file, [simcitynet.tcl](news-workstation/simcitynet.tcl), which `build.sh
simcity5` puts in `res/` and SimCity 5.0's `simcity.tcl` sources at its end; without it the
game runs on its own. It can also be sourced into a running SimCity from the Talk line.

![The SimCity menu with Open on My Other Screen](simcitynet-menu.png)

- **A vote per screen**, as 2.17 counts players: `unix:0.0` and `unix:0.1` are two players, so
  one workstation with two screens is a two-player game, the way to show multiplayer with one
  emulated Sun. The local host's names (`unix`, `localhost`, its own name, none) are one host,
  so `unix:0.1` and `:0.1` are the same player.
- **Open on My Other Screen**, under Add Player... in the SimCity menu, opens SimCity on the next
  screen of the window's own display that has none yet, with no dialog and no display name to
  type.
- **Quitting**: a player with two sets of windows on one screen, from Add Player... of a screen
  already playing, can close just one; "I quit!" with others playing closes both.
- **A 2.17 bug, fixed on the way**: a player who quit left their budget vote behind
  (`CrushHead` cleaned only the other votes). A closed set of windows' votes go to the player's
  other set on that screen, if there is one, and are dropped if not.

Tested by [simcitynet-x11-other-screen.yml](recipes/news-workstation/simcitynet-x11-other-screen.yml),
which every rebuild plays: Open on My Other Screen, then Use This Map on each screen, one vote
of two and then the second, starts the game on both.

## Kept as it was, though it looks like a hack

- **SimCity's Talk line evaluates Tcl.** In SimCity for X11, Escape in the Talk entry evaluates
  the line as Tcl in the game (`DoEvalMessage` in `whead.tcl`) and posts the result to every
  player's Controls window. Any player can run anything, `exec` included, as `don` on the Sun.
  DUX shipped it. In a machine sandboxed in a browser it is harmless, and it is how the sound bug
  was found.

## Not changed, known

- `emacs.ps`, NeMACS's NeWS driver, is NeWS 1.1's; on OpenWindows 3 it runs through the Lite
  package. Don's TNT driver, `PieMenus/NeWS/tntmacs.ps`, is unfinished.
- NeWS 1.1's log says `mimsy: unknown host` at startup, from Don's 1989 `lib/user.ps`.
