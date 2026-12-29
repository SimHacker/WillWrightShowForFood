# The NeWS workbench: Don's SunOS 4.1 programming environment

The NeWS workstation is one cartridge for the emulated SPARCstation
([SPARCSTATION.md](../SPARCSTATION.md)): SunOS 4.1.4, the last of that line, on two disks, both
public. The page's entries are `systems/news-workstation/desktop` and
`systems/news-workstation/booted`, and their guide is
[guides/sparc-workbench.md](../guides/sparc-workbench.md), which says what is installed where.
Everything here that departs from a pure, accurate 1994 machine, in the emulator, the page, the
disk's setup and fixes to the period software, is listed in [UPCYCLING.md](UPCYCLING.md).

- **The system disk,** `disks/news-workstation.hd`, SCSI target 3: SunOS 4.1.4 with NeMACS,
  the NeWS 1.1 SPARC runtime, OpenWindows 2.0 and 3.0, Don's TNT pie menus and tab windows and
  his Open Window Manager, GoodNeWS, PSIBER, HyperNeWS 1.4, PdB 2.1.1, HyperTIES, the HyperLook
  runtime and stacks, both SimCitys (HyperLook and multi player X11) and the SimCity keygen.
  A `don` account. Sun Forth for SPARC is missing.
- **The public source disk,** `disks/news-workstation-src.hd`, SCSI target 1, mounted on `/src`
  at boot: NeMACS, NeWS 1.1 without Sun's server source, the hyperlook repo, PieMenus, PSIBER,
  the NeWS tape, HyperTIES and the SimCity distributions.
- **The private source disk,** `disks/sunos414-src.hd`, only used on the Mac: the public one's
  base, plus Sun's NeWS 1.1 server source (`NeWS/SUN/src`) and the OpenWindows 2.0 X11/NeWS
  source tape (`openwin/x11news`). Neither of those is published. XView and OLIT are not wanted
  on any disk.
- **The private source disk,** `disks/news-workstation-hidden.hd` (`build.sh hidden`,
  `hiddenfinish`): the private source disk above, with the Lucid Demo Pack CD whole in
  `lucid-demo-pack-1994` and OpenWindows 3.1's source, X11/NeWS 3.1 included, in `openwin-3.1`
  (from the Solaris 2.1 source CD, [zenfish/solaris-2.1.src](https://github.com/zenfish/solaris-2.1.src/tree/main/solaris2.1/ow);
  built for Solaris 2, not built here). It is in no machine by default. On the server it is
  `/packs/sparc/private/<code>/disk.hd`, and the code is the secret, given only to the people
  Don shares it with: typed into the page's private disk field (The disk, kept in the browser),
  or in a link as `#private=<code>`, it puts the disk in SCSI slot 2. Its `.mountpoint` says
  `/private ro`; in a machine resumed from a snapshot, root mounts it with
  `mount -r /dev/sd2h /private` (SunOS finds the disk the first time it is touched;
  `probe-slot-disk.yml`). A wrong code, or a disk taken away, leaves the slot empty and the
  machine starts without it. Locally it is mounted straight from the file, as the others are.
- **Optional disks** (12 December 2026): SCSI targets 1, 2 and 0 are slots, `sd1`, `sd2` and
  `sd3` to SunOS (its `GENERIC` config), and any image can go in one: a recipe's
  `machine: disks:`, and later the page. At boot `/etc/rc.disks` (`news-workstation/rc.disks`,
  run from `rc.local`) mounts each disk that is there where the disk says, in `.mountpoint` at
  its top (`/work ro`, say), and skips an empty slot. With no `.mountpoint`, `sd1` goes on `/src`
  and the others on `/sd2` and `/sd3`. No `fstab` line is needed. `probe-rc-disks.yml` tests it.
  A disk is swapped from power on, or into a snapshot taken with the slot empty, never under
  a running system that has it mounted. The page puts a disk in slot 2 or 0 when its address
  says `sd2=` or `sd3=`, a path under `/packs/sparc/`, in the hash or the query.
  - **Snapshots with disks mounted** (Don, 29 December 2026) [designed]: before a snapshot is
    saved, the page syncs and unmounts the slot disks in the machine and records in the
    snapshot which disk was mounted where; after it loads, the page mounts them again. So a
    snapshot never depends on an optional disk, and a source disk can change without making
    the snapshots again. The public source disk becomes one of these: in no snapshot, mounted
    on /src when the page loads. NFS from Titan goes the same way later (unmount before, mount
    after), and ND if we must.
  - **Disks in the browser's own storage** (Don, 12 December 2026): a slot whose disk is a file
    in the origin private file system, beside the page's snapshots (`cabinet-snapshots`, in
    `src/save/shelf.ts`), read and written block by block where it lies: a `BlockDevice`
    (`src/sparc/scsi.ts`) over a `FileSystemSyncAccessHandle`, which a worker, where the
    machine runs, can read and write synchronously, as `BlockDevice` does. Your own disk, kept
    across visits. With it, ways to make one (blank, or a copy of a published image), upload
    one from a file, download one, name and delete them, and, signed in to GitHub or Google
    Cloud with the right credentials, copy one to or from a repository's release or a bucket.

The machine is a SPARCstation 2 with 64 MB, a bwtwo console and two cgthrees, in SBus slots 1, 2
and 3. Most entries use the first cgthree and leave the second alone: nothing draws on it, and
the page draws it only when its view is opened. `simcity-x11-two.zip` runs OpenWindows on both.
Its snapshots are in `snaps/news-workstation/`, each named for its entry, as the catalog's
pattern says ([the SPARCstation's hub](../machine-room/06-machines/sparcstation/ROOM.yml)). `news-workstation-snapshotted.zip` is logged in as
`don` on the console with OpenWindows 3 up on the cgthree, saved 400 seconds after a fresh
boot of the two disks. `simcity-hyperlook.zip` is that desktop with SimCity, HyperLook Edition
running; `simcitynet-x11.zip` and `self-4.zip` are the same machine under olwm, with Multi
Player SimCity for X11 and Self 4.0 running; `openboot.zip` is the boot PROM at `ok`. Each
snapshot records the sha1 of both disks, and the page refuses it on any other image, so
rebuilding the disks means making all of them again (below). It replaces the `news-workbench` and `sunos414`
entries, `snaps/sunos414-jets.zip` and `disks/sunos414.hd` on the page. Those files stay on the
server, unused.

Everything people run in the page comes from SunOS: 4.1.4 runs OpenWindows 3.0, so the NeWS
programs need no Solaris. The Solaris 2.1 cartridge stays as it is, for people to play with; no
NeWS development system is built on it.

Status: SunOS 4.1.4 is installed. `disks/sunos414.hd` boots multi-user
(`SunOS ss1 4.1.4 2 sun4c`, GENERIC built 14 October 1994), with OpenWindows 3's `xnews`
(26 September 1991, the same file as 4.1.3's) and `cc`. `/` has 3 MB used, `/usr` 147 MB,
`/home` is empty. `disks/sunos414-installed.hd` is an APFS clone of it before the startup
change below. OpenWindows 2.0 is installed at `/usr/openwin2` (the sun4 packages from the
4.1.1 CD: users, programmers, demo, fonts; `xnews` is a SPARC dynamic binary, 27 June 1990
era). It has not been started. `OPENWINHOME=/usr/openwin2 /usr/openwin2/bin/openwin` is the
way in; OpenWindows 3 stays `/usr/openwin`.

`/usr/NeWS` is the NeWS 1.1 SPARC runtime from `~/GroundUp/Code/NeWS/NeWS`,
without `SUN/src`. `news_server` runs `news_server.local` (30 August 1989);
`news_server-sparc` is the 10 February 1988 server. `cps`, `psh` and `libcps.a`
are the 1.1 SPARC ones. NeMACS is built and installed against that
runtime. `/usr/local/bin/emacs` is Unix Emacs
V2.20 (11 September 1989), `TrmPS.c` compiled with the 1.1 `psio.h`,
`TrmPS.h` generated by `/usr/NeWS/bin/cps`, and the link is
`/usr/NeWS/lib/libcps.a` (10 February 1988, 28,740 bytes). `/.cshrc` sets
`PRESENTATION` to `/usr/local/lib/emacs/emacs.ps`, Don's NeWS 1.1 driver
(`TabEmacsWindow`, from `PieMenus/NeWS/emacs.ps`); Emacs runs that file in
the server instead of the copy compiled into `TrmPS.cps`. `pipechan.c`
needed `<sys/fcntl.h>` for `O_NDELAY`. The NeMACS sources were touched to 1 January 1970,
the date the machine had then, so `make` does not rebuild them on every run. They are not on
this disk anymore. Its library was not installed with it: `/usr/local/lib/emacs` held only `emacs.ps`, so Emacs
found no `NeWS.ml`, bound none of the sequences the driver sends, and typed them into the buffer
(`300z` before the text, the frame resumed message `\200\033[300z`), and its first frame came up
at the driver's 500 by 125 instead of `frame.ml`'s size. `build.sh nemacs` (12 December 2026)
installs what the Makefile's `installml`, `installps` and `installdb` do, flat: the `.ml` files
of maclib's `MACDIRS`, the `.ps` files of `ps`'s `PSDIRS`, the databases with their text files,
and `emacs.ps` from PieMenus. `/usr/src` is only the SunOS `sun` tree (`/usr/src` is a link to `share/src`).

**The clock.** Sun's kernels count the clock chip's year from 1968: 4.1.4 writes 58 for 2026, and
reads a chip that says 26 as "TOD clock not initialized", then falls back to the file system's
time. The boot PROM also checks that the clock runs: it sets the chip's read bit, reads the
seconds, clears the bit, 5,000 times, and if the seconds never change it restarts the clock at
1968. The browser emulator (`src/sparc/sun4c.ts`) now writes years from 1968. Its registers follow
the clock until the read or write bit holds them, so each hold sees the time move. It boots
`disks/sunos414.hd` with the host's time (`Thu Dec  3 21:43:44 GMT 2026` against the Mac's
21:43:27 UTC). The one warning left is "preposterous time in file system": every superblock on
the image says 1970. That changes with the next fresh build of the image, not on this one, since
the published desktop snapshot runs on it. MAME has the 1968 year (`mame-timekpr-year.patch`,
built), but its PROM check still finds the clock stopped. In the browser emulator the right time
holds only from power-on: after a reboot, such as the one `fsck` asks for on `sunos413.hd`, the
kernel says "TOD clock not initialized" again and takes the disk's time.

The source disk is `disks/sunos414-src.hd`, a second SUN2.1G image. SCSI target 1, which
SunOS calls `sd1`, partition `h` (996 MB), mounted on `/src`:

| On `/src` | What |
|---|---|
| `NeWS/` | Don's NeWS 1.1 tree, including `SUN/src` (the server) and `clientsrc` |
| `openwin/x11news` | the OpenWindows 2.0 X11/NeWS source tape, 700-2824 |
| `NeMACS/` | the built UniPress tree that was in `/usr/src/NeMACS` |

SunOS 4.1.4 probes SCSI at boot and has no way to rescan the bus later. A disk attached
when the emulator starts can be mounted any time after that, with no further reboot.
A disk inserted into a machine that is already up is invisible until the next boot.
This one is left out of `fstab`, so a boot without it does not wait and does not drop
to single user. With it:

```
sunconsole.py serve --hd disks/sunos414.hd --hd2 disks/sunos414-src.hd
```

Then, after login, `/usr/local/bin/mountsrc` runs `mount /dev/sd1h /src`. Without
`--hd2` the same command returns at once, `No such device or address`, and `/src` is
empty. Tried both ways: remount after `umount` on a running system, and a boot with
the target empty.

On the NeWS workstation `rc.local` mounts it at boot (`/src mounted` on the console) and says
nothing when target 1 is empty. The emulator has it now: the page's worker takes a list of
disks with their SCSI ids, each with its own chunk cache and write log, and `sparc-prom.mjs`
takes `--hd1 PATH`.

## Building the NeWS workstation

`news-workstation/build.sh` makes both disks with `sunos-ufs`, the machine off:

1. `build.sh system`: `disks/news-workstation-work.hd`, a clone of `sunos414.hd`, gets the
   `don` account, the startup files in `news-workstation/home/` (for root and don), the
   launchers in `news-workstation/bin/`, and every package, from the Mac's git trees and, for
   HyperLook SimCity and its runtime, from `sunos413.hd` (only read).
2. `machine.sh`: boots the work disks, logs in as root and runs `make-on-machine.sh`, which
   builds GoodNeWS's C programs into `bin.SUN4` and the keygen, then halts.
3. `build.sh source`: `disks/news-workstation-src-work.hd`, a clone of `sunos414-src.hd`
   without `NeWS/SUN` and `openwin`, with the source trees.
   `build.sh tools` then puts the gcc 2.7.2.3, libg++ 2.7.2 and GNU make 3.79.1 sources in
   `/src/gnu` and the Self 4.0 VM and world sources in `/src/self-4.0`, and the Self 4.0
   release in `/usr/local/self-4.0` with `/usr/local/bin/self`. `machine.sh 'sh
   /usr/local/src/make-tools.sh'` builds them on the machine: `gmake` with Sun's `cc`, gcc
   bootstrapped from `cc` (C and C++), libg++, and the Self VM into
   `/usr/local/self-4.0/Self.built`. Each step is skipped if its result is installed, and the
   logs are kept in `/usr/local/src/tools-logs`. The machine is an SS2 with 64 MB, whose PROM passes
   its self-test and boots by itself.

   Measured on 5 December 2026, at about 6.5 emulated minutes a minute of wall time: GNU make
   2.7 emulated minutes, gcc's first stage by `cc` 34, gcc by itself and its install 110,
   libg++ 15, the Self VM about 60. The VM needed changes for g++ 2.7, which
   `make-tools.sh` makes in its copy (V7 code in place of `-msupersparc`, no access control,
   `frame.o` with `private` as `public`, `hprofiler.o` without `-O`).

   Where Self stands. The release VM (`/usr/local/self-4.0/self/Self`, built for V8 but running
   on the SS2) loads the release world and comes up at its prompt, "Welcome to the Self system!
   (Version 4.0.2)", VM 4.0.5, in a `jet` under OpenWindows on the cgthree. Run it in the
   foreground: it reads the terminal, and csh stops it in the background. It opens its desktop
   by itself, "Welcome to Self 4.0", 991 by 730, in an owm frame; the root pie's Self item
   starts it in a jet of its own (`jet -r 24 -c 80 /usr/local/bin/self`; jet runs a command
   given after its options). Under owm it used to give only a tab, "Self N": its
   `WM_NORMAL_HINTS` ask for a size of 0 by 0, which owm took (plus 2 for the border), so the
   window was 2 by 2 in an open frame no bigger than its tab. The workstation's `owm.ps` takes a
   hinted size under 1 as none and keeps the window's own. Under olwm it works too: `openwin-olwm
   -dev /dev/cgthree0` sets `WINDOWMANAGER=olwm`, `.xinitrc` then starts olwm in place of
   `owm.ps`, and `self` in a `cmdtool` opens the "Welcome to Self 4.0" window by itself.
   `self-4.zip` is that, and `simcitynet-x11.zip` is SimCity for X11 under olwm.
   The VM built from source starts, but cannot read the 1995 world ("snapshot format error
   reading eden: bytes_top < bytes_bottom"); it needs a world built from `/src/self-4.0/objects`
   with it.
4. `build.sh finish`: fresh, packed images of both, `disks/news-workstation.hd` and
   `news-workstation-src.hd`, with free space zeroed, so nothing deleted from the private disk
   is left in the public one, and writes their `.sha1` sidecars. The snapshots record those
   sha1s, so after a `finish` the five below are made again; the page would refuse the old
   ones. Saved disk writes in the browser are keyed by the sha1 too, so a rebuilt image starts
   with none. The public source disk was searched for
   lines of the server and X11/NeWS sources and has none.
   With the finish, `guides/sparc-workbench.md` catches up with the work disk, which the
   published images do not have yet: the root pie, rooms and the Virtual Universe, Self under
   owm, NeWS 1.1 on the cgthree, the applications from Tenox's image, `~/README.txt`, the
   logs, and no `xset` to type.

### Applications from Tenox's image

Tenox's SunOS 4.1.4 image for QEMU ([virtuallyfun.com, 18 November
2026](https://virtuallyfun.com/2026/11/18/sunos-4-1-4-on-qemu-w-hi-res-graphics-and-apps/),
`sunos414-lemu.tar.lz`, 215 MB, from `files.42718.net/mirror/tenox/os/sunos/Virtual/qemu/SunOS414`)
has commercial programs installed that the workstation takes: FrameMaker 2.1.1 for OPEN LOOK, the
NeWS version, in `/home/framemaker`; Altsys Virtuoso 1.0, a NeWS drawing program, in
`/usr/virtuoso`; Netscape 1.0 (December 1994) in `/usr/netscape1`, Navigator 4.61 in
`/usr/netscape` and Mosaic 2.7b4 in `/usr/mosaic`. Its disk is a qcow2; `news-workstation/qcow2raw.py`
makes it a raw image, `$W/dl/lemu/lemu.hd`, which `build.sh apps` only reads. `apps` copies the
five trees to the same places, `/usr/lib/X11/XKeysymDB` (Motif's key names, which the Netscapes
and Mosaic look for), and launchers `maker`, `virtuoso`, `netscape1`, `netscape` and `mosaic` into
`/usr/local/bin`. It also puts the NeWS eyes from `PieMenus` in `/usr/local/news/eyes`: Red Eyes
(`eyes.ps`) and Floating Eyes (`eyes-home.ps`), Don's; `eye.ps`, NeWS 1's Eyeball window; and Sun's
`monaeyes`. The image's SunView programs (Micropolis for SunView among them) are not taken.

FrameMaker checks `.fminit2.0/framepasswd` lines, `P/hostid/product/date/password/`, which Frame
gave out by phone for a machine's hostid. Tenox's are for QEMU's SPARCstation 5, 80123456, and the
SS2's IDPROM gives 55000001 (the SS1's 51000001). `news-workstation/fmpasswd.py` makes them, from
the check in `maker2ol.exe` (statically linked and stripped; `gethostid` is the `ta 0` with `%g1`
142 at 0x2215c0, the license reader is at 0x18bd40 and the password at 0x18b3b8): the type, hostid
and date, with `/` made `.`, `o` made `0` and letters upper case, interleaved a character each into
24 characters; each 8 through DES `crypt(3)` with a salt for the product's first letter (`M` ZZ,
`I` BC, `V` LG, `D` BB, `W` NZ), keeping 4 characters after the salt; and of those 12, a letter
becomes its code mod 10 and `.` becomes 0. Tenox's three lines come out the same
(`fmpasswd.py --check`). `apps` writes lines for all three hostids, to 31 December 2099.

Virtuoso's license server (`issd`) is skipped by Tenox's patch to
`.solaris1/Virtuoso` (the 1993 one is `Virtuoso.orig`): the branches at 0x1b334c and 0x1da920 after
its two license checks are made never and always taken, so it runs on any host.

The snapshots, made on 6 December 2026 with `sparc-prom.mjs --model ss2 --ram 64
--nvram nvram/sun4_75/timekpr --hd disks/news-workstation.hd --hd1
disks/news-workstation-src.hd --fb bwtwo,cgthree --kbd --keys-at 30 'b\r' --keys-at 150
'don\r'`, then, by emulated second. The `b` at 30 was for the PROM's `>` prompt, where it waited
while its self-test failed; it now passes, and the PROM boots by itself.

All five are saved into `snaps/news-workstation/`. They are made by recipes now
([RECIPES.md](RECIPES.md)), with a sixth, `news-workstation-console.zip`, booted and don logged
in on the console, which the desktops start from; `sparc-snap.mjs rebuild` and `publish` put
them in the catalog and on the live site. What follows is how the first ones were made.

- `news-workstation-snapshotted.zip`: at 165 `openwin -dev /dev/cgthree0`; the mouse to
  the corner at 380 (`--mouse-fast-at 380 -2000 -2000`), `--mouse-at 383 150 30`, a click at
  388 into the shell jet, and at 390 `xset m 1 1; clear`; saved at 400.
- `simcity-hyperlook.zip`: the same, with `xset m 1 1; clear; simcity &` at 390; saved at
  800, with the Welcome window and the scenario chooser up.
- `openboot.zip`: no keys but Stop-A at 44 (`{stop-a}`), as the PROM starts to boot, `n` at 50
  for its new command mode, and `banner` at 54; saved at 60. Made again after the self-test
  passed, so its screen has no failure on it.
- `simcitynet-x11.zip`: at 160 `sh -c 'sleep 200; DISPLAY=unix:0; export DISPLAY; xset m
  1 1; cd /home/SimCity-X11; ./SimCity > /tmp/sim.log 2>&1' &`, at 168 `openwin-olwm -dev
  /dev/cgthree0`; saved at 900.
- `self-4.zip`: the same with `sleep 60` and `cmdtool -Wp 0 450 -Ws 900 400 self` in
  place of SimCity; saved at 900.

`xset m 1 1` turns off X's mouse acceleration, so the page's pointer moves the Sun's one for
one.

### Snapshot recipes (plan, Don, 12 December 2026; to do)

Don: "a snapshot cambinet could have a script to run to recreate it from a base snapshot. so you
could edit the script and re-run it to make a new snapshot. including the screen image snapshot."
And the same scripts as tests and as measurements, as the PDP-7's demo menu plays its scripts
(`src/symelec-demo.ts`, `src/session.ts`: inputs stamped in machine cycles, so a run is the same
at any speed, on the page or headless under Node).

Today the recipe of each snapshot above is a `sparc-prom.mjs` command line written in this
file, with every input at a fixed emulated second. The plan:

- **A recipe file beside each snapshot**, `snaps/<disk>/<ID>.recipe.yml`: the base (a boot from
  the PROM, or another snapshot by its sha1), the disks by sha1, then steps: type text, move or
  click the mouse, wait, check, shoot a PNG, save. The snapshot zip and its PNGs are what it
  makes; `SNAPSHOT.yml` names the recipe and its sha1, so a snapshot says how it was made.
- **Waits on what the machine shows, not on fixed seconds**: text on ttya, a region of the
  frame buffer matching a reference crop (its hash, or a tolerance), the screen still for N
  frames, or the CPU idle. Fixed seconds break whenever the emulator's timing changes; a recipe
  that waits for the `login:`, the console window or the HyperLook stack keeps working.
- **One runner, two hosts**: `scripts/sparc-recipe.mjs RECIPE` headless, and the page's demo
  menu, playing the same file the way the PDP-7's do, with captions.
- **Tests**: each check passes or fails, and a run fails at the first step whose wait times out,
  with the screen saved. Rebuilding every snapshot from its recipe after an emulator or disk
  change is then the regression test of the whole NeWS workstation.
- **Measurements**: each step's emulated seconds, instructions, wall time and instructions per
  wall second go into a report (`bench-results/`), so a change to the emulator shows where it
  got faster or slower, booting, starting OpenWindows, loading HyperLook.
- **Recording**: the page records what a person does as a session (inputs stamped in cycles),
  and exports it as a recipe to edit: the hand-made snapshots of "Snapshots from the page"
  become recipes too.
- **Narrated demos with chapters**: Don: "this will be GREAT for demonstrating Self. I want to
  record a self demo that plays back and you can link into different parts of it from the
  document narrating it. one underlying emulator switching snapshots." A demo is a recipe whose
  `mark`s are its chapters; a mark with `checkpoint: true` saves a snapshot there. A link in the
  narration names the recipe and a mark: the one emulator loads that checkpoint and plays on from
  the step after it, so any part starts at once, with no replay from the beginning. The Self demo,
  from `self-4.zip`, is the first.
- **Live figures in documents**: Don: "the screen snapshots in the manual can be emulator state
  snapshots that have clipped screenshot views embedded in the document, click to open up the
  live emulator view full size. embedded illustrations could even run live. cropped emulator
  screen." "this is what Prefab was doing!" (Dixon and Fogarty's Prefab, CHI 2010: reverse
  engineering an interface's widgets from its pixels, and changing them live.) A figure is a
  recipe: its snapshot, and a `shot` with a rectangle, which is the still in the document.
  Clicking the still resumes the snapshot in an emulator view cropped to that rectangle, live,
  and opens it full size. "multiple live windows into one or more emulators at the same or
  different states": a view is a machine and a rectangle, so one page can hold several views
  into one running machine (a stack and its property sheet, side by side) and views into
  several machines, each resumed from its own snapshot, at the same state or at different
  ones (before and after `Apply`). "we can do this treatment to the hyperlook and the simcity
  manuals! that is why we need a re-runnable tunable iteratable pipeline.": every figure of both
  manuals is a recipe, so when the emulator, a disk or a figure's setup changes, rerunning the
  recipes remakes every snapshot and every still, and a figure is tuned by editing its recipe
  and running it again. The HyperLook manual's screen figures are the first use; the
  screen angels' looks (`src/angel/`) are the same pixel matching, for finding where things are.

### Snapshots from the page

A snapshot can be made by hand on the page instead, set up the way a person would:

1. Run the machine on the page. Any NeWS workstation entry will do, Boot or Instant.
2. Open the Snapshots node, type the cartridge's id in the name box (`framemaker`, say), and
   press **Save + Download**. It saves the machine to this browser's shelf and downloads
   `<name>.zip`. Download downloads one saved before.
3. Pass the zip to an agent, or run the tool on it yourself (`packages/cabinet`):
   - `node scripts/sparc-snap.mjs latest` lists the snapshot zips in `~/Downloads`, newest first.
   - `node scripts/sparc-snap.mjs show ZIP` resumes the snapshot in `sparc-prom.mjs` and writes
     each screen's PNG, as saved and 5 emulated seconds later, to `/tmp/sparc-snap/<name>/`
     (`.s1` is the bwtwo, `.s2` the cgthree). The disk images are found by the sha1 the
     snapshot keeps for each one, among `disks/*.hd.sha1`. A snapshot made on an image with no
     sidecar needs `--hd` and `--hd1`.
   - `node scripts/sparc-snap.mjs install ZIP ID` puts it in `snaps/<system disk>/<ID>.zip` with
     its `.sha1` sidecar. The catalog entry is written by hand: `runs.snapshot` names that file.
     `--force` replaces an existing one.

The zip the page downloads has the same files as `sparc-prom.mjs --save` writes. Its
`SNAPSHOT.yml` also carries the name, cartridge and time it was saved with. So a catalog
snapshot also uploads into the page. Disk writes made in the browser go into the snapshot, as
with `--save`. A snapshot runs only on the images it was made on, so one made on the page
before `build.sh finish` publishes new images has to be made again after it.
`apps/ties/scripts/snapshot-download-check.mjs` checks the whole round on OpenBoot, headless:
Save + Download, the zip, then Upload and Load.

Fixes the build makes, found on the machine:

- **`%y` past 1999.** SunOS 4's `date` makes the tens digit of `%y` from the years since 1900,
  so 2026 prints as `<6`. HyperLook's `&InitSysDate` reads `date +'%a%d%h%y%H%M'`, gets a
  syntax error, and SimCity never opens a window. `/usr/local/bin/date`, first on the path,
  rewrites `%y` and `%D` to the right two digits. HyperLook adds 1900 to them; in its
  compressed `util.ps` that 1900 is the token `81 07 6c`, and the build makes it 2000
  (`81 07 d0`).
- **`owm.ps` alone.** Its sticky windows read `AutoSticky`, which only `vwm.ps` sets. Any X
  window with a `WM_CLASS` stopped the OWM event manager with `/undefined`, so X SimCity never
  showed. The installed copy sets the same empty list `vwm.ps` does.
- **`psh owm.ps` does not return,** since its listener keeps the connection, so `.xinitrc`
  runs it in the background and waits 20 seconds for it to wrap the jets.
- **Root's `/tmp/.sv_xv_sel_svc`** is removed, so don's session can make its own.
- **SunOS 4's `cc` is K&R.** The keygen's `//` comments and prototyped `main` are rewritten.

Testing in `sparc-prom.mjs`: the pointer starts in the middle of the screen, and a short
`--mouse-at` after a long idle can be lost or doubled. Pin it first with
`--mouse-fast-at S -2000 -2000`, then move from the top-left corner. Pin it twice, a few
seconds apart: one about 600 seconds in, as the console jet came up, stopped at 142,16. Without
`xset m 1 1` the X server accelerates motion, so a move of 176,176 lands near 352,352;
`.xinitrc` now sets it, and with it moves land to the pixel, slow or fast. Typing needs a
click into the jet first. A PNG is the full 1152 by 900; read coordinates off it, not off a
scaled view. The 4-row console jet hides NeWS errors; for a look at them,
put a `.xinitrc` with `jet -C -r 50 -c 100` on a clone of the disk.

OpenWindows comes up without the deskset. Started on the cgthree: a short console
`jet -C` at the top and a `jet` for a shell, no File Manager and no Help Viewer.
`/.openwin-init` and `/usr/openwin/lib/openwin-init` are `jet -C -r 4 -c 108` then
`jet -r 36 -c 84`. jet takes rows and columns and has no position flag, so olwm
cascades the shell over the lower part of the console. `/.cshrc` puts
`/usr/openwin/bin` first on the path: `/etc/openwin` is a directory, and with `/etc`
earlier in the path the command `openwin` is "permission denied". `.user.ps`
autoloads the TNT pie menus and tab windows from `/usr/local/news/pie.ps` and `tab.ps`
(the `winit.ps` set, version 3.0.2 for TNT 2 and 3). The old `user.ps` debugger, journalling,
net menu and demos are not loaded.

That was the first startup, on `sunos414.hd`. The NeWS workstation's, the same for root and
`don`, is in `news-workstation/home/`: `.xinitrc` starts Don's Open Window Manager,
`/usr/local/news/owm.ps` (`PieMenus/Misc/owm.ps`, 1.15 of 11 October 1991, with
`UseTabs? true`), instead of `olwm`, so the X windows get TNT 3.0.2 tabs as the NeWS ones do.
`/.startup.ps` and `tabframe.ps`, the transitional "tNt Tab Frames, release 1.0", are gone.
OpenWindows 3 reads `~/.user.ps`; NeWS 1.1 reads `~/user.ps`.

The server starts Unix programs with `(command) runprogram`. In the OpenWindows 2.0 source
(`server/nucleus/processes.c` and `npsi/os/sun/SunOSI.c`), it `vfork`s, puts the child in its own
process group with stdin from `/dev/null` and stdout and stderr still the server's, and `execvp`s
the words directly, or runs `$SHELL -c` when the command has any of `` !"$&()*;<>?[\]`{|}~' ``. It
returns no error when the program is not found (bug 1024872). NeWS 1.1 called it `forkunix`, and
OpenWindows 2.0 kept that name in `compat.ps` as `/forkunix { runprogram } def`. OpenWindows 3
has no `compat.ps`, so `.user.ps` defines `forkunix` again.

The colors are in `~/.Xdefaults`: `OpenWindows.WorkspaceColor` `#3f9fbf`, the teal the NeWS
server paints its own root with (`paintroot.ps`), and `OpenWindows.WindowColor` `#e0c8a0`, a tan,
for the frames. TNT's framebuffer class takes both from the resource database. olwm is what paints
the X root, so without it the workspace was X's black and white weave and the frames the OPEN
LOOK grey; `.xinitrc` now paints the X root with `xsetroot -solid` and the workspace color.

## What the workbench is for: from the HyperLook Runtime to the HyperLook Funtime

What shipped in 1992 was the HyperLook *Runtime*: stacks play, and nothing edits them. The 1.5
stack editor and property sheets are lost
([INVENTORY.md](https://github.com/SimHacker/hyperlook/blob/main/INVENTORY.md)). The workbench is
where they come back, and then go further, as the *Funtime*: the authoring environment
recreated, then reimagined as it might have grown had Sun not cancelled NeWS.

- **Reversed from the runtime.** The decoded 1.5 runtime carries the editor protocol and the
  hooks the editor used. HyperNeWS 1.4's editor and property stacks survive in full, and
  HyperNeWS 3.0's PdB source shows the step between. A recreated editor is checked on the
  machine against the real runtime, under the real `xnews`, not against a guess.
  [GOALS.md §2](https://github.com/SimHacker/hyperlook/blob/main/GOALS.md#2-rebuild-the-stack-editor-if-the-source-stays-lost)
  is the plan for that.
- **Psiberified.** PSIBER's view of the server, every dictionary, stack and canvas a thing to
  open, point at and drag, built into the editor so a stack and its PostScript are the same
  object seen two ways.
  [VISION.md: neoPSIBER, and HyperLook with PSIBER built in](https://github.com/SimHacker/hyperlook/blob/main/VISION.md#hyperlook-with-psiber-built-in-or-the-other-way-round).
- **HyperTIESified.** HyperTIES's links that say where they go before you follow them, its
  articles, previews and pie menus, as HyperLook objects; and its authoring, which was done in
  NeMACS (`ties.ml`, `ties-2.ml` and `tiemacs.ps` in the `ties` tree), as an editor among HyperLook's
  editors ([VISION.md: Many editors](https://github.com/SimHacker/hyperlook/blob/main/VISION.md#many-editors)).
- **NeMACS.** UniPress Emacs with its NeWS interface, as Don's 1988 mail spells it
  (`PieMenus/Emacs/to.jag.txt`): windows drawn by `emacs.ps`, tab windows, pie menus, MLisp
  talking PostScript to the server. It was the HyperTIES authoring environment, and it is the
  workbench's own editor. The source is Don's repo
  [SimHacker/NeMACS](https://github.com/SimHacker/NeMACS), checked out at `~/GroundUp/git/NeMACS`;
  the workbench installs it from there and builds it on the machine.

The originals on this disk are the oracles. What the Funtime becomes in the browser runs on
Noticias, checked against them ([MACHINE-ROOM.md](https://github.com/SimHacker/hyperlook/blob/main/MACHINE-ROOM.md)).

## Which system runs what

OpenWindows 3.0 runs on SunOS 4: it is the OpenWindows of SunOS 4.1.3 (Solaris 1.1), the one
already running on the emulated SS1, and of 4.1.4 (Solaris 1.1.2, November 1994), the last
SunOS 4 release. SunOS 4.1.1 and 4.1.2 (Solaris 1.0) came with OpenWindows 2.0. Solaris 2.x has
3.1 and later.

The public disk is SunOS 4.1.4, the last of the line, with the fixes of the 4.1.3 updates. Its
`xnews` is the same file as the 4.1.3 disk's (sha1 `d8d027c0…`, built 26 September 1991), so
what runs on that older image runs the same here. It still has the sun4c kernel, adds sun4m,
and bundles `cc`. `disks/sunos413.hd` is the image the published snapshots were taken from,
SimCity included. It is kept so those snapshots still boot. It is not a second workbench.
Solaris 2.1 stays a cartridge to play with.

On the page, from 4 December 2026: **NeWS Workstation Snapshotted**, now **📸 SPARCstation SunOS
4.1.4 NeWS Workstation**
(`systems/news-workstation/desktop`, first `systems/news-workstation`), system
`newsws` in `SparcMachine.svelte`, with both disks. It replaced **The NeWS workbench**
(`snaps/sunos414-jets.zip`) and **SunOS 4.1.4** (a fresh boot of `disks/sunos414.hd`).

| Software | Runs on | Says who |
|---|---|---|
| GoodNeWS 1.2 (1989) | NeWS 1.1 | its README: "GoodNeWS now runs under the original NeWS1.1 environment"; 1.1 "worked OK on SPARC" |
| PSIBER | NeWS 1.1 | Don; it does not run on OpenWindows 3 |
| UniPress Emacs 2.20 NeWS interface (August 1989) | NeWS 1.1, and SGI's 4Sight | `emacs.ps` history, 21 August 1988; `tntmacs.ps` and `litntmacs.ps` are the later TNT and lite versions |
| Tab windows | `tabwin.ps`: NeWS 1.1's `DefaultWindow`. `PieMenus/NeWS/tab.ps`: the NDE `TabFrame` of OpenWindows 1.0 (May 1989). `PieMenus/Misc/newtabframe.ps`: "tNt Tab Frames, release 1.0" (1990), still an `OpenLookFrame`. Those two are transitional; Don: the TNT 2 and 3 ones are much better | the files, in `~/GroundUp/git/PieMenus/` |
| Pie menus and tab windows 3.0.2 (1991) | TNT 2.0 on OpenWindows 2.0, TNT 3.0 on OpenWindows 3.0 | `PieMenus/Misc/pie.ps` and `tab.ps`: "It should work with TNT2.0fcs on OW2.0fcs and TNT3.0beta on OW3.0beta" |
| HyperNeWS 1.4 (1990) | OpenWindows 2.0 | the distribution |
| HyperLook 1.5 runtime (July 1992) | OpenWindows 3.0, or 2.0 with Sun's TNT 2.0 | its `INSTALL`: "If you are using OpenWindows 2.0 you must obtain TNT 2.0 from Sun or upgrade to OpenWindows 3.0" |
| SimCity, HyperLook Edition (1992) | SunOS 4.1 and OpenWindows 3.0 | its `README` |

So the lineage needs all three servers: GoodNeWS and PSIBER on NeWS 1.1, HyperNeWS 1.4 on
OpenWindows 2.0, HyperLook 1.5 and SimCity on OpenWindows 3.0. They can share one SunOS 4.1.4
disk: NeWS 1.1 in `/usr/NeWS`, OpenWindows 2.0 in `/usr/openwin2` (its `openwin` script takes
`OPENWINHOME`), OpenWindows 3.0 in `/usr/openwin`. Each takes `/dev/fb`, so one runs at a time.
If OpenWindows 2.0 misbehaves on 4.1.4, the SunOS 4.1.1 CD below has a sun4c kernel, so a 4.1.1
disk is the fallback.

### SunView

SunOS 4.1.4's SunView is all on the disk: `sunview`, its tools in `/usr/bin/sunview1` (`cmdtool`,
`shelltool`, `clock`, `perfmeter`, `mailtool`, `textedit`, `iconedit`, `fontedit`,
`defaultsedit`, `gfxtool`, `tektool`), `dbxtool`, Sun's root menu (`/usr/lib/rootmenu`), the
games `chesstool`, `gammontool`, `canfieldtool` and `boggletool` in `/usr/games`,
`/usr/demo/SUNVIEW`, and `libsuntool`, `libsunwindow`, `libpixrect` and their headers, to build
SunView programs on the machine (Mark Weiser's SDI, order of work item 10). Run `sunview` from
the console's shell; `sunview -d /dev/cgthree0` for the color screen.

Don ran it on 12 December 2026 and got the root pattern and nothing else. Two reasons. With no
`~/.sunview`, SunView reads `/usr/lib/.sunview`, which this disk lacks (it has the older
`.suntools`), and starts no tools. And `.cshrc` puts `/usr/openwin/bin` first on the path, so
`cmdtool`, `clock` and the rest, in `.sunview` and in the root menu, were OpenWindows' XView
programs, which found no X server and exited. `bin/sunview` (installed in `/usr/local/bin` by
`build.sh home`) puts SunView's own first, unsets `DISPLAY` and `LD_LIBRARY_PATH`, and runs
`/usr/bin/sunview`. `home/.sunview` is Don's desktop: the console and a shell on the left, the
clock (an icon, as it starts) and CPU and load meters along the top, and `textedit` on
`README.txt`, `mailtool`, `iconedit` and `chesstool` as icons along the bottom. The root menu's
Services, Save Layout, writes the file again from what is on the screen.
`probe-sunview-desktop.yml` brings it up and opens the root menu:

![SunView on the bwtwo with home/.sunview and the root menu](sunview-bwtwo.png)

Sun's mouse defaults (`/usr/lib/defaults/Input.d`) double every motion ("1st_ceiling" 65535,
"1st_factor" 2), so under SunView the pointer ran at twice the page's mouse, and a recipe's
`point` landed twice as far as it asked. `home/.defaults` sets the factor to 1, and the last
line of `.sunview` runs `input_from_defaults`, which gives the window system what the defaults
say. SunOS 4.1.4 has no `printf`, and don's shell is csh, so `>&` rather than `2>&1`.

**Mark Weiser's SDI** runs on it, built on the machine. `build.sh sdi` puts the 1988 version,
for Sun-3s and Sun-4s under SunOS 3 and 4.0, from `PieMenus/SunView/sdi.tgz`, in
`/usr/local/src/sdi`, don's, to read and build. The 1987 comp.sources.games posting (for Sun-3s
and SunOS 3) and its 1990 patch are in `PieMenus/SunView/sdi-1987/`. The patch is to the 1987 code and
doesn't apply to the 1988 one. `make-sdi.sh`, beside the source, builds it as root
(`machine.sh 'sh /usr/local/src/sdi/make-sdi.sh'`, and `make-on-machine.sh`): `make clean`, then
`make`, with `.` on the path for the makefile's own tools. The result goes in
`/usr/local/bin/sdi`, the man page in `/usr/local/man/man6/sdi.6`, and the score file, which
everyone writes, in `/usr/local/lib/sdi_scores`. All of its C compiles on SunOS 4.1.4 as it
is. The one change, made by `build.sh`, is an `exit(0)` at the end of `source_converter.c`'s
`main`, which ended without a return, so its exit status was whatever was left in a register,
and 4.1.4's `make` stopped on it. `source_converter` turns the game's own source, its man page
and its history into assembler, so the game can show them. The game is 335,872 bytes (its
README: "only 340k under 4.0"). `sunview-sdi.yml` starts SunView, runs `sdi` in the shell tool,
and saves the snapshot:

![SDI under SunView on the bwtwo: its control panel, friend cities and foe launch fields](sunview-sdi.png)

`sunview-sdi-stills.yml` plays on from the snapshot: a click in the friend cities starts a
game, level 1, with the first missiles coming up in the foe launch field. Then the control
panel's Things to Read button opens Mark's pie menu (`menu.c`: "Pie menu code -- patent applied
for."), "Things To Read ('pie' form)": About, Scores, Art, Man, Advice, History, Version and
Source, the last four the texts `source_converter` built into the game. Its About says "Sdi
was designed and coded by Mark Weiser while at the University of Maryland. If you like sdi,
send mark a picture postcard", to him at Xerox PARC's Computer Science Laboratory.

![An SDI game at level 1: the friend cities, the crosshair, and missiles rising in the foe launch field](sdi-playing.png)

![Mark Weiser's pie menu in SDI, Things To Read: About, Scores, Art, Man, Advice, History, Version, Source](sdi-pie.png)

After the resume the pointer goes where a recipe points. In the run that starts SunView it
lands about (143, 16) off, as if most of the push to the corner before the first point were
lost. That doesn't matter for typing into the shell tool, but clicks belong in the recipes
that start from the snapshot. About's Done button didn't take a click there, which is still
to look into.

## Media

In `~/GroundUp/git/sparcstation/dl/bitsavers/`, from Bitsavers' Sun directories (the mirror at
`archive.decromancer.ca/bitsavers.org/bits/Sun/`, since bitsavers.org refuses scripted
requests). Not yet in `sparc-fetch.sh`.

| File | What | Bytes | sha1 |
|---|---|---|---|
| `../SunOS-4.1.4-SPARC.iso` | the SunOS 4.1.4 install CD, from https://dogemicrosystems.ca/pub/Sun/SunOS/SunOS%204.1.4%20SPARC%20(CD)/ (`sunos_4.1.4_install.iso`). A raw dump: 160,790 sectors of 2,352 bytes, each with its sync header | 378,178,080 | `061adff57b4b64cd607fd12840cfb5e6821493a2` |
| `../SunOS-4.1.4-SPARC.cooked.iso` | the same, cut to the 2,048 data bytes of each sector, which `bsdtar` and MAME's CD-ROM read: kernels for sun4, sun4c and sun4m, all the categories of 4.1.3, OpenWindows 3.0 | 329,297,920 | `55f5fe20e1705266fc7ff4baff6f3d314d434ea9` |
| `SunOS_4.1.1_1991.zip` (`CD/`) | the SunOS 4.1.1 CD, `SunOS_4.1.1.iso` (360,423,424 bytes, sha1 `2baa1bb97e67d80b4c95e6f05ebd8af7505ea13c`), with photos of the case and disc. Sun-3 and Sun-4 executables, kernels for sun3, sun3x, sun4 and sun4c, and OpenWindows 2.0: `OPENWINDOWS_USERS` (2,402 entries, `xnews` of 27 June 1990), `_DEMO`, `_FONTS`, `_PROGRAMMERS` | 115,929,420 | not recorded; the ISO's is |
| `700-1603-10_NeWS_1.1.tar` (`sunDistributionTapes/`) | the NeWS 1.1 distribution tape, February 1988: `lib/NeWS/*.ps`, `libcps.a`, `cps`, `psh`, `psterm`, `nterm`, fonts. The servers are `news_server-mc68010` and `-mc68020`: Sun-2 and Sun-3 only | 16,386,048 | `0981442d455999dea063668e8c1843040cedf932` |
| `700-1603-10_NeWS_1.1.jpg` | its label | 165,011 | `1e4521fe1e0c60d9382b5724773cfbccef3e3b95` |
| `02_4.1.1_S4_tape2.tap` (`sunDistributionTapes/`) | SunOS 4.1.1 Sun-4, volume 2 (700-2721-10, 14 October 1990), in SIMH tape format: only `OpenWindows_Programmers` and the optional categories. Volume 1, with `OpenWindows_Users`, is not on Bitsavers; the CD has it | 16,623,388 | `2e17bf462278a61c822198af178e9fd4d5ef64ae` |

The OpenWindows Version 2 source tapes, Sun SOURCE, "Compatible with the SunOS 4.x release",
copyright 1989, 1990 Sun, the same directory:

| File | What | Bytes | sha1 |
|---|---|---|---|
| `01_700-2824-10.tap` | **X11/NeWS**: one tar of 2,659 entries. `usr.bin/xnews/xnews/server/`: `nucleus/` (the PostScript interpreter: `main.c`, `shape.c`, `canvasdict.c`, `fontdict.c`, ...), `cscript/` (canvases, fonts), `folio/` (the outline font renderer), `X11/` (the X server inside, `Xinterp.c`, `Xcanvas.c`, `dix/`), 149 C files in all; `graphics/` (`dd`, `di`); `etc/NeWS/` (155 PostScript files, NDE and lite); `client/NeWS/` and `client/X11/`; fonts; man pages; `usr.lib/libwire`, `libcps`, `libX11`, `libXext`, `libXau`. No TNT | 44,720,844 | `d4f62f221674e91726ce71eb289ab198247799b5` |
`src2824/file01` is the X11/NeWS tar, split out of the tape. It is the source of the OpenWindows
2.0 `xnews` on the 4.1.1 CD (27 June 1990), so the workbench can rebuild that server, read it
beside NeWS 1.1's, and instrument it as an oracle for Noticias. It is on the source disk at
`/src/openwin/x11news`, not on the public disk. The XView (700-2825) and OLIT (700-2826) source
tapes of the same set are not wanted and were deleted from the Mac. `01_700-2737-10_tape1.tap` is another copy of SunOS 4.1 PSR A
(700-2537-10), with no OpenWindows.

Already on the Mac:

| What | Where | Note |
|---|---|---|
| SunOS 4.1.3 CD | `dl/SunOS-4.1.3-SPARC.iso` | its `USR` category has `cc`, `as`, `ld`, `make`, `cpp`, `ccom` and `libpixrect`; `OPENWINDOWS_PROGRAMMERS` has `libcps.a`, `libwire.a` and the NeWS headers. The installed disk has both, so things build on the machine itself |
| NeMACS, UniPress Emacs 2.20 source (24 August 1989) | `~/GroundUp/git/NeMACS/`, from [SimHacker/NeMACS](https://github.com/SimHacker/NeMACS) (one commit, `b5e3422`, 3 June 2025) | `sh einstall`; the NeWS driver and `maclib/D.term/NeWS.ml`. `~/GroundUp/Code/UniPress-C-macs-and-EMACS-V2.20/` is the same tree, file for file |
| Don's NeWS code | `~/GroundUp/git/PieMenus/NeWS/` (236 files) | pie menus, `tabwin.ps`, `tab.ps`, `emacs.ps`, `tntmacs.ps`, `litntmacs.ps`, PSIBER (`cyber*.tgz`), `forth.ps` |
| The NeWS tape Don kept at UMD | `~/GroundUp/git/lloooomm-imports/news-tape/` | applications, utilities (`piemenus`, `cyber`, `distillery`, ...), documents (`psiber`), fixes (`goodnews`, `xnews`) |
| NeWS 1.1 PostScript, PSIBER | `~/GroundUp/git/noticias/news-1.1/`, `noticias/psiber/` | the same `lib/NeWS` files as the tape |
| GoodNeWS 1.2, HyperNeWS 1.4, HyperNeWS 3.0, HyperLook 1.5, PdB 2.1 | `~/GroundUp/git/hyperlook/` | GoodNeWS's binaries are Sun-3; PdB 2.1.1 has sun4 binaries |
| SimCity and the HyperLook runtime | `dl/hyperlook-simcity/`, `dl/simcity-hyperlook.iso` | installed and running on `sunos413.hd` |
| HyperTIES for NeWS (`cties`) | `~/GroundUp/git/lloooomm-imports/ties/` | C, `fmt.cps`, Forth (`fmt.f`, `clink.f`, `cload.f`, ...), PostScript (`piemenu.ps`, `tiemacs.ps`, `win.ps`), MLisp (`ties.ml`), the Forth `wrapper.c`, databases (`newdb`, `doc`). Its binaries (`forth`, `f.out`, the `.o` files) are Sun-3 (mc68020), and `fmt.exe` is a saved 68k Forth dictionary |

## Missing

- **NeWS 1.1 for SPARC is found.** `~/GroundUp/Code/NeWS/NeWS` has the runtime:
  `news_server-sparc` (10 February 1988) and `news_server.local` (30 August 1989, what
  `news_server` runs), both SunOS SPARC and both marked 1.1, plus `cps`, `psh`, `libcps.a`,
  fonts and `lib/NeWS`. The server source is `SUN/src` in that tree and stays off the public
  disk. Bitsavers' `700-1603-10` image is the 68k distribution of the same release, and is not
  what this disk is built from.
- **Sun Forth for SPARC**, the Unix-hosted Forthmacs with `wrapper.c`, `clink.f` and
  `save-forth`. HyperTIES needs it: its build loads the C objects into Forth and saves
  `fmt.exe`. Only the 68k build is here. (The SS1's boot PROM is Mitch's Forth on SPARC, but it
  has no Unix interface.)
- **TNT 2.0**, for the HyperLook 1.5 runtime on OpenWindows 2.0. The 4.1.1 CD's OpenWindows 2.0
  does not have it. Not needed on OpenWindows 3.0, whose TNT is 3.0.
- **OpenWindows 1.0** (X11/NeWS 2.0, SunOS 4.0.3), optional. Don: it was pretty bad, and the
  workbench does without it. If a SPARC copy turns up, it goes in for history, with the TNT 1.0
  era tab windows and pie menus.

## Getting files in and out

Now: [`@wwsff/sunos-ufs`](../../sunos-ufs/README.md) reads and writes the images directly from the Mac or
a page, with the machine off: `put`, `install` (a tar), `get`, `tar`, then `check`. SunOS's own
`fsck` passes what it writes. A saved machine's disk writes go into a new image with `flush`, and
`push` puts an image on the server. Its README has the round of boot, work, save, flush and push,
and what may not be done to an image a snapshot runs on.

Before that, and still possible: an ISO 9660 image on the CD-ROM target (SCSI 6), `mount -r -t hsfs /dev/sr0 /cdrom`, as
SimCity went in. MAME has the CD-ROM (`sunconsole.py serve --cdrom`); the emulator in
`src/sparc/` has only the disk on target 3, so installs run on MAME and the disk then boots in
the emulator. The workbench's sources come from git on the Mac, packed into one ISO per round.

Out: the reverse-engineering has to come back to git. The source disk on target 1 is a file
system the Mac reads with `sunos-ufs get` and `tar`, once the machine is off. The emulator still
has no CD-ROM target, so installs from CDs depend on MAME.

Next (Don chose it, 12 December 2026): a development disk, so new HyperLook files reach a
running snapshot without a boot. A snapshot holds the kernel's view of every mounted file
system (superblock, free maps, inodes and buffers), so a file changed under it would disagree
with that view and the next write could corrupt the disk; that is why a snapshot records each
disk's sha1. Both disks are mounted in every snapshot, so today a changed file means `build.sh`,
`finish` (which repacks 2 GB and changes the sha1, outdating every snapshot) and the recipes
again. The plan: a small third disk on SCSI target 2, present at boot so the kernel finds it
(sd2), and not mounted in the base snapshots. A file system that is not mounted leaves nothing
cached after `umount`, so its image can be rebuilt between runs; the snapshot check skips that
target's sha1 (marked swappable). The round: build the small disk from HyperLook's sources on
the Mac (seconds), resume the development snapshot, a recipe step mounts it and starts HyperLook
from it, and it is unmounted before saving. On the page it is a cartridge of its own. Later,
perhaps, files over serial port B to a receiver in the guest, for one PostScript file at a time.

Later: the LANCE to a host-side TCP/IP stack, as [the HyperLook repo's
MACHINE-ROOM.md](https://github.com/SimHacker/hyperlook/blob/main/MACHINE-ROOM.md) plans for
NeWS clients, so the machine can mount the Mac's checkout over NFS and NeMACS edits the git
tree directly.

## The cartridges (Don, 5 December 2026)

Every SPARCstation cartridge runs Don's NeWS workstation, the same two disks, and starts
instantly from a snapshot. They differ only in the window system and the frame buffer, and an
application cartridge is the same base with the program already open. Solaris 2.1 stays, as its
own system. The SunOS 4.1.3 entries (cold boot, desktop, NeWS, monochrome) and the color
OpenBoot are hidden (`enabled: false`); their disk and snapshots stay on the server unchanged.

| | monochrome (bwtwo) | 8-bit indexed (cgthree) | 24-bit (cgtwelve) |
|---|---|---|---|
| NeWS 1.1 | NeWS 1.1 mono | NeWS 1.1 indexed (important); NeMACS if not on OW3; PSIBER | none |
| OpenWindows 2.0 (NeWS 2.0) | OW2 mono | OW2 indexed | none |
| OpenWindows 3 | OW3 mono | OW3 indexed; SimCity HyperLook Edition; SimCity for X11 (Tcl/Tk, the multi-player license, for SimCityNet later); HyperLook without SimCity; NeMACS if it runs here | OW3 full |

Plus OpenBoot Forth, pre-booted to `ok`, in monochrome. Two screens on one SS1 (bwtwo and
cgthree) are built, below; later, two SPARCstations on an emulated Ethernet for SimCityNet.

**One machine with every screen (Don, proposed).** The SS1 gets all its frame buffers from
boot, one per SBus slot (bwtwo, cgthree, and the cgtwelve once it exists), so the hardware never
changes. A cartridge is then the software that is running and which screens are in use, plus where
their views sit, not a different machine. SunOS has no hotplug, and a snapshot records each slot's
card (`requires.slots` in `src/sparc/snapshot.ts`) and refuses a machine whose slots differ, so
the slot layout is fixed first and every snapshot is shot on it. Adding the cgtwelve later means
shooting them again.

- The order (Don): the bwtwo in the first slot, the console, where Forth's `ok` comes up; the
  cgthree next; the 24-bit board last. `output-device` names the bwtwo too, so the console does
  not depend on the order the PROM probes slots in. Don's own monochrome screen was high
  resolution: the bwtwo FCode (`bw2_525-1081-01.bin`, `bw2.fth 1.2 89/02/24`) has
  `monitor-sense`, `hres`, `vres` and `clksel`, so it may set its timing from the monitor sense
  bits in the status register, which the emulator reads as 0 (`fbc.ts`). To find from the FCode:
  which sense values give which resolutions, 1600×1280 among them or not. `bwtwo.ts` is fixed at
  1152×900 and would take the size from the sense it reports.
- A card no window system opens costs its video memory (128 KB bwtwo, 1 MB cgthree) and a
  compressible slot in the snapshot, and no time: the worker draws only screens that have a view.
  Which screens are used is the guest's choice: `openwin -dev /dev/cgthree0`, or OpenWindows 3 on
  two (`-dev /dev/cgthree0 -dev /dev/bwtwo0 left`, screens `:0.0` and `:0.1`). NeWS 1.1 drives
  one, named to `createdevice` (to check: how it is told which). The PROM's `output-device`
  chooses the console screen, where `ok`, the boot messages and `/dev/fb` go.
- Views are the page's alone, and reversible. Each screen's view is closed, in an outline node
  on the machine's page, or in a window the page opened (another monitor, full screen there).
  Each placement makes a fresh canvas, transfers it to the worker with
  `transferControlToOffscreen`, and the worker drops the old one and repaints the whole screen.
  Closing a window puts the view back in the main page or closes it. The guest never knows.
- Video memory on demand. The cards allocate it in their constructors (`bwtwo.ts` 1 MB of
  `Int32Array`, `cgthree.ts` 1 MB of `Uint8Array`), and the snapshot copies all of it
  (`vram.slice()`) and writes it back on restore (`set`), so even an untouched screen gets
  paged in. Instead: no buffer until the first write; reads before then return 0; cgthree's
  `framePage`, the CPU's direct path into its memory, allocates when first asked for a write.
  A snapshot of a card never written (or all zeros) says `blank: true` in its `state.yml` with no
  `vram.bin`, and restoring it leaves the card unallocated; snapshots that have a `vram.bin`
  load as now. This matters most for the cgtwelve, whose 24-bit, 8-bit, overlay, window-id and
  Z buffers come to several megabytes. To check: that nothing writes an unused card at boot
  (the PROM runs every card's FCode at probe, but only opens the console screen).
- Built (2026-12-05) for the bwtwo and the cgthree; the cgtwelve is on hold. The worker makes a
  card per slot, each with its own FCode PROM (`start` has `cards: [{kind, fcode}]`), and keeps a
  view per slot (`view {slot, id, canvas}`, `unview {slot, id}`). A catalog entry names its
  cards with `runs.screens`, the ones shown above the toolbar with `runs.show`, and the mouse's
  with `runs.desktop`; each screen has its own outline node, closed and not drawn until opened,
  and its own tab. The PROM makes the bwtwo in the first slot the console (`bwtwo0 at SBus
  slot 1`, `cgthree0 at SBus slot 2`). Every workstation entry uses it. "🥾 SPARCstation SunOS
  4.1.4 NeWS Workstation" boots on the console, the cgthree hidden. "📸 SPARCstation SunOS 4.1.4
  NeWS Workstation" is
  `snaps/news-workstation/news-workstation-snapshotted.zip`: logged in on the console, `openwin -dev /dev/cgthree0`,
  so the boot and the kernel's messages stay on the hidden bwtwo and OpenWindows is on the
  cgthree, the only screen shown. How it is made is under
  [Building the NeWS workstation](#building-the-news-workstation).
  The `xset` is typed into the upper jet because the session on that image does not run it,
  and the page's pointer needs a pixel a pixel; `openwin`'s own `-a 1 -t 1` leaves the cgthree
  white. The work disk's `.xinitrc` runs it, so the next snapshot needs no typing.
- One keyboard and one mouse. The page's absolute pointer (`sparc-pointer.js`) assumed one
  screen; with OpenWindows on two, a view's pointer has to land on that screen, through the X
  screen layout (left or right), since the guest decides which screen the pointer is on. Built
  (12 December 2026) for two cgthrees, below.
- **Two color screens (Don, 12 December 2026).** The base machine has a second cgthree in SBus
  slot 3 (`cgthree1 at SBus slot 3 0x0 pri 7`): SunOS 4.1.4's sun4c kernel attaches frame
  buffers from the PROM's device tree (`device-driver cgthree`), so GENERIC takes it, and
  `build.sh home` makes `/dev/cgthree1` (character 55, 1), which MAKEDEV had not. Every
  workstation entry has `screens: [bwtwo, cgthree, cgthree]`; the snapshots were all made again
  on it. `openwin -dev /dev/cgthree0 -dev /dev/cgthree1` (or `openwin-olwm`) runs one X server
  on both, screens `unix:0.0` and `unix:0.1`; `unix:1` would be a second server. Measured with
  recipes: the cursor goes off the right edge of `:0.0` onto the left of `:0.1`, the motion
  carried across to the pixel, and stops at the outer edges, with no wrapping.
  `simcity-x11-two.yml` starts SimCity for X11 on `unix:0.0`, and its SimCity menu's Add
  Player... puts the second player on `unix:0.1`: the entry "Multi Player SimCity for X11 on
  Two Screens" (`systems/news-workstation/simcity-x11/two-screens`), both screens shown. In the catalog `runs.show` and
  `runs.desktop` name a screen by number from 1 or by kind (the first of that kind);
  `desktop: [2, 3]` makes the two one desktop for the mouse. Locked, the page sends motion and
  the guest moves the cursor from one screen to the other; unlocked, the worker's pointer is
  2304 pixels wide, a view's x offset by its place on the desktop, and each cgthree has its own
  cursor watch. `apps/ties/scripts/screens-check.mjs` checks it headless: both color screens get
  a view, the second cgthree has its own node, and the pointer over the middle of the second
  screen goes to x 1728 (1152 + 576). Still to check by hand: the cursor crossing in view, locked
  and unlocked.
  Found on the way: just after a snapshot is resumed, OpenWindows on two screens dropped most of
  the first motion, 1,200 to 6,000 pixels of a long push, and none after; the mouse's state is
  saved and put back whole (`SunMouse.state`), so it is the guest's. Not chased; recipes home
  twice. Whether the page sees it too, as a cursor that does not follow for the first moves after
  a load, is to check.

First: NeMACS on NeWS 1.1. Before any snapshot, the disk work (all snapshots depend on it):

- Done on the work disk: NeMACS opens its window under NeWS 1.1 on the bwtwo and the cgthree.
  `news11-lib.py` puts back the RCS heads of six lib/NeWS files that 2011 edits broke and
  teaches `UI.ps` the Type 4 keyboard. NeWS 1.1 had no cgthree: its pixrect drivers stop at the
  cg4, and on 4.1.4 libpixrect's own `cg3_make` hands it a too-short ops vector, so it aborts.
  `news11-build.sh` rebuilds the server on the machine from Sun's 1991 tree, readied by
  `news11-server.py` (the cg3 driver, and what 4.1.4's cc and headers need), into
  `/usr/NeWS/bin/news_server.ss1`. `bin/news11` runs it on port 2000, like OpenWindows, so
  `NEWSSERVER=2130706433.2000;localhost` reaches either. NeMACS uses NeWS only when `NEWSSERVER`
  is set, so the workstation's `.cshrc` sets it, with `newsserverstr localhost 2000`: NeWS 1.1's
  library passes the part before the port straight to `inet_addr`, so `localhost.2000` would not
  connect. OpenWindows 3's own clients find the local server without it.
- psterm stops with "Unknown terminal type": the installed one is Grasshopper's 2.x, whose
  termcap (`clientsrc/client/psterm/psterm.tcap`) goes into `/etc/termcap`.

- Done on the work disk: `PATH` with `/usr/openwin/demo` and, after OpenWindows' (both have a
  `psh`), `/usr/NeWS/bin`, and the environment set in `.cshrc`: `OPENWINHOME`,
  `LD_LIBRARY_PATH`, `MANPATH` (with NeWS 1.1's), `HELPPATH`, `NEWSSERVER` (NeMACS uses NeWS
  only when it is set, or when the terminal type is `ps`; OpenWindows 3 sets only `DISPLAY`).
  Checked in a jet: the path, `which psh` is OpenWindows'. Then (December 2026) all the NeWS and
  OpenWindows variables, so every program is told where to connect: `NEWSHOME` (`/usr/NeWS`),
  `FONTPATH`, `XFILESEARCHPATH`, and `DISPLAY` (`:0`) beside `NEWSSERVER`, each of the two kept
  when given from outside. `openwin` sets its own again, the same (its `addpath` does not double
  a directory), and `xnews` reads only `OPENWINHOME` and `FONTPATH`, so `NEWSHOME` does not
  reach it. Checked in a jet: all nine set.
- Done on the work disk: `README.txt` in `/` and `~don` (`home/README.txt`): starting each
  window system, the root pie and the rooms, the logs, each program, the keys, where things
  are. X11 SimCity 2.17 (`/home/SimCity-X11`, `simcity-x11 &`): a window's "Add Player..."
  takes an X display, `:0` for a second player on this screen, `host:0` for another machine
  once the emulator has a network. `simcity-keygen` makes new keys.
- Done on the work disk (12 December 2026): SimCity for X11 plays its sounds. It was silent
  because its sound server, `res/sounddev`, died on the first sound. Found by running the
  server under `trace` and reading its `core` with `adb`. It opens `/dev/audio`, does
  `AUDIO_GETINFO` twice, and segfaults at 0x4e58 storing a μ-law byte through a null
  pointer. The server mixes into a 16-bit buffer and converts that into a second, μ-law
  buffer for the Am79C30, and its test for growing the second one is backwards (`cmp n, size;
  bge`), so that buffer is never made. SimCity sends with `send -quick`, which waits for no
  answer, so nothing reported the dead server: `winfo interps` still listed `Sound` until the
  first sound. `build.sh sounddev` turns the compare round at 0x4de0 (`cmp size, n`, as the
  mix buffer's test at 0x4bc8 has it) and keeps DUX's binary as `res/sounddev.dux`. Checked:
  `UIMakeSound fancy Computer`, typed on the Talk line and evaluated with Escape, plays 21,689
  samples from the rebuilt `simcitynet-x11.zip`.
- Done on the disk (12 December 2026): SimCity for X11's Tcl, modernized for SimCityNet
  (`build.sh simcitynet`, [UPCYCLING.md](UPCYCLING.md#changed-on-purpose-simcity-for-x11s-tcl-modernized)):
  Open on My Other Screen in the SimCity menu, a vote per screen as 2.17 has it, and a
  quitting player's budget vote cleared. Tried first on the console snapshot by typing the file in
  with a recipe and installing it with `su root`, then built onto the disk, finished, and every
  snapshot remade (`rebuild --all --no-upload`, 95 s); `simcitynet-x11-other-screen.yml` tests it
  in each rebuild. Also fixed in `build.sh`: `system` ran `sounddev` before SimCity for X11 was on
  the disk; it runs after now.
- Done on the disks (16 December 2026): SimCity for X11 version 5.0 in `/home/SimCity-X11` in
  place of 2.17 (`build.sh simcity5`, [UPCYCLING.md](UPCYCLING.md)): 2.17's interface and DUX's
  Tcl on the 2007 C, built from source on this machine with gcc 2.7.2.3; only the binary and
  its files go on the disk. Its Tk keys bitmaps, pixmaps and cursors by display as well as X
  identifier, so a player whose X server hands out the same identifiers as another's gets
  whole palettes and pies ([VIRTUAL-NETWORK.md](../VIRTUAL-NETWORK.md)), and the page no
  longer holds X client slots open to prevent it. Open on My Other Screen is in its own SimCity
  menu, and `simcitynet.tcl` is sourced at the end of `simcity.tcl`. `sounddev` is still
  DUX's, patched. Checked on the emulator: every tool, the budget, each disaster, save and
  load, and the sounds; two and three players on servers that all gave out the same
  identifiers. `build.sh simmulti` and `build.sh simcitynet` are gone; `patch-sim.py` stays,
  for running 2.17 itself.
- Done on the work disk: `xset m 1 1` in `.xinitrc`, so the page's absolute pointer lands
  where the browser's is (the snapshots made before it type it into the upper jet).
- Done on the work disk: server errors in `~/openwin.log` and `~/news11.log`, copied to ttya,
  which the page shows as Serial port A: `.cshrc` aliases `openwin` to itself through `tee`,
  and `news11` pipes the server through it (`build.sh home` now installs the `/usr/local/bin`
  scripts). Checked: a line written to `/dev/ttya` reaches the harness's serial output, and
  OpenWindows and NeWS 1.1 still come up. NeWS 1.1's log shows `mimsy: unknown host` at
  startup, from Don's 1989 `lib/user.ps` (mimsy is in its Net menu of UMD hosts); not chased.
- The root menu: `news-workstation/rootmenu.ps`, which `.xinitrc` loads after owm and
  `build.sh home` installs (on the work disk, not yet in a published image or snapshot).
  OpenWindows 3's root menu is olwm's, and owm only has the hooks (`SetRootMenu`, and `SPAWN`,
  which writes to a C client that is not there). Each frame buffer gets a TNT pie menu, a
  promoted `PieMenuStart` and `PieMenuStop` (which the pie sends its client as it goes down;
  without it every choice ended in an error in the menu's event manager, and the menu never came
  up again) and its own event manager, as a client of `PieMenuService`. Programs start with
  `runprogram`, a PostScript one as a `psh` of its own, so its errors stay in its connection.
  The pies come from olwm's menu file, `~/.openwin-menu` (`home/.openwin-menu`, installed by
  `build.sh home`), else `$OPENWINHOME/lib/openwin-menu`: see the plan below, built. A pie
  stays on the screen: near an edge `pie.ps` moves it in and the pointer with it (checked at the
  bottom right corner; the cut-off noted before was not seen again). The first pop-up after
  login takes a few seconds.
- Trying each launch (December 2026), on clones of the work disk under owm on the cgthree:
  FrameMaker, Virtuoso, Netscape 1.0, Mosaic, SimCity HyperLook Edition and SimCity for X11 come
  up. Three were broken, and are fixed on the work disk:
  - Netscape 4.61 gave only a tab, "Netscape: License Agreement", and its two "Netscape: Error"
    dialogs the same, each window 1 by 1 at (106, 48). Motif asks for a dialog's size with a
    ConfigureRequest before mapping it and waits for the ConfigureNotify; owm reshaped a window
    it had not framed yet but sent none, so Motif took the resize as refused and asked for 1 by
    1 again; and at the map owm's `preferredsize` took the 1 by 1 size hint Motif leaves from
    before. `owm.ps` now sends the ConfigureNotify, and `preferredsize` takes the window's own
    size or the hint, whichever is bigger (this also covers Self's 0 by 0). The licence comes
    up whole, Accept brings Navigator 4.61's about page, and the errors after it are only that
    there is no network (home.netscape.com, and the hosts it lists, unknown). Self's desktop and
    Framed XCalc checked again with it.
  - Framed XCalc came up small with few buttons framed once `vwm.ps` was loaded: its `rooms` (on
    each window's map) and its room menu (in `validate`) looked for `/ActiveRooms` on the
    window's frame buffer, and a window inside a window has the outer client's canvas for one,
    so each MapRequest ended in `/undefined` in owm's event manager. `vwm.ps` leaves such windows
    out of rooms (`InRooms?`).
  - NeMACS from the root pie: `bin/nemacs` runs Emacs on the server `NEWSSERVER` names, in its
    own windows. On OpenWindows 3 the driver begins the Lite package first, and the server runs
    with `-noauth`, since NeWS 1.1's `libcps` sends no cookie (14 December 2026,
    [NEWS-HACKERS.md](NEWS-HACKERS.md), "NeMACS on OpenWindows 3"). Before that it ran in a jet
    as a terminal editor. `PieMenus/NeWS/tntmacs.ps` is Don's start on a TNT driver, unfinished.
  - NeMACS and PSIBER on NeWS 1.1 from the pies (17 December 2026,
    [probe-news11.yml](recipes/news-workstation/probe-news11.yml)): one Emacs binary, one
    `emacs.ps` and one `bin/nemacs` serve both servers. NeWS 1.1 starts a menu's program with
    `TERM=PostScript`, and Emacs then takes the server's name from `EMACS_DEVICE`, not
    `NEWSSERVER` (`TrmPS.c`, `MayFindServer`), so `bin/nemacs` sets it. Frame 0 takes typing,
    moves with the middle button and opens Don's frame pie with the right one, as NeWS 1.1's
    `litewin.ps` binds them (left brings a frame to the top). `bin/psiber` asks the server
    whether it is OpenWindows, as `~/.NeWS` does: OpenWindows' `checkOW` only finds a server on
    port 2000, where `news11` is too. `~/.NeWS` loads the pie menus, tab windows, `snap.ps`,
    `keypad.ps`, the journalling menus and Don's 1989 additions, and flips the root menu to pies
    last, redefining the submenu names, or what is inserted afterwards goes into the old menus.
    The guest's clock runs at about half the emulated rate, so a guest `sleep N` takes about 2N
    emulated seconds. The Deck's reader reads its executive's connection with `SafeReadLine`
    (`psiber11.py`), which reads a character at a time so a long line from Spike on
    OpenWindows 3 is no rangecheck; on NeWS 1.1 that `read` is an ioerror where `readline` waits
    for the line, so there it is `readline`. An error in the reader prints with its name and
    operator, waits a second, and after ten the reader gives up ("Lost it!") instead of looping
    ([probe-news11-psiber.yml](recipes/news-workstation/probe-news11-psiber.yml)). The catalog's
    NeWS 1.1 folder, `systems/news-workstation/news11/`, has the desktop
    ([news11.yml](recipes/news-workstation/news11.yml)), NeMACS with README.txt
    ([news11-nemacs.yml](recipes/news-workstation/news11-nemacs.yml)) and PSIBER
    ([news11-psiber.yml](recipes/news-workstation/news11-psiber.yml)); made on the disks of
    17 December, not uploaded yet.
  - GoodNeWS 1.2 on NeWS 1.1 (17 December 2026,
    [probe-goodnews.yml](recipes/news-workstation/probe-goodnews.yml),
    [goodnews.yml](recipes/news-workstation/goodnews.yml), the catalog's
    `systems/news-workstation/news11/goodnews`). `bin/goodnews` starts the server as `news11`
    does, in `/usr/local/goodnews`, where `(user.ps) LoadFile` finds GoodNeWS's `user.ps` before
    the library's. That `user.ps` starts the Console, `mconsole`, before the server listens, so
    its `psh` cannot connect; the launcher waits for the server and has it start `mconsole` and
    `input_from_defaults`, without which NeWS 1.1 doubles every move of the mouse. The build on
    the machine had installed `mterm.ps` as `mterm`: `Makefile.param`'s `.ps` rule makes
    `tools/mterm/mterm` of it. `make-on-machine.sh` and `build.sh goodnews` put the script back
    from `bin.SUN3`. The root menu is GoodNeWS's, on the right button; released on an item with
    a submenu it chooses the submenu's first item (Tools: the drawing tool).
  - HyperNeWS before 1.4 is not in the archive. GoodNeWS 1.2's `HYPERNEWS` (Arthur, 7 June 1989):
    HyperNeWS 1.2 was left out of that release, not yet ported to the release NeWS 1.1. Neither
    the Turing tapes' listings (`projects.dir`, `people.dir`), Arthur's home directory tape, nor
    `hypernews.tar.gz` has an earlier one; they have HyperNeWS 1.4 (for OpenWindows 2.0, in
    `/usr/local/hypernews`), the 1990 sources in `hyperlook/hypernews-1990`, and the GoodNeWS and
    HyperNeWS graph tools in `hyperlook/turing/goodnews-graph`.
  Not tried yet: HyperLook's stacks and cam, the eyes, the NeWS demos, `simcity -n` and the
  scenarios.
- The console jet at the top of the screen and the shell jet under it, no overlap: jet takes no
  position, so `.xinitrc` runs `tilejets.ps` (installed by `build.sh home`) beside them, in
  `( )` so it is not the console jet's child. It waits for both jet windows to be mapped (a
  jet's terminal canvas has `/Rows`, 4 for the console), moves them once and ends. Two things
  found doing it: OpenWindows 3's `sleep` takes `[seconds microseconds]` (NeWS 1's took
  minutes), and a jet window's `/move` does `moved_tag tagprint` with a name from the jet's own
  connection, so `tilejets.ps` defines one and the tag goes to `~/tilejets.log`. Checked at
  boot: both tiled, their tabs with them.
  Testing with sparc-prom.mjs: `--mouse-at` moves a pixel each 8 ms and `--mouse-fast-at` 4 each
  10 ms, so a move of 2000 takes 5 s; a click or keys scheduled before a move ends land on the
  way. With the moves done first, a click on a jet gives it the keys (click to type), and what
  is typed arrives: what looked like a jet without the keyboard focus was that.

All in on owm (Don, 6 December 2026). What it has and lacks:
- `owm.ps`'s menu support is the server half of an OpenWindows 2 interface ("CPS interface"):
  `MakeMenu` and `InitMenu` build linear TNT menus, `SetRootMenu` puts one on every frame
  buffer, `SPAWN` writes a tagged command line back on the connection for a client to fork, and
  `PROPERTIES`, `SAVE_WORKSPACE` (owplaces), `EXIT` (a notice), `REFRESH`, `POSTSCRIPT` and the
  `*_SELN` window operations are there for menu items to call. The client half, a C program
  that read the menu file into those calls and forked what `SPAWN` sent, is in none of
  PieMenus, the OpenWindows 2 tape (only X11 olwm, whose `usermenu.c` reads `~/.openwin-menu`
  for its own menus) or the NeWS code. So under owm nothing has read a `.openwin-menu`.
- Built (December 2026): `rootmenu.ps` reads olwm's menu file itself, in the server:
  `~/.openwin-menu`, else `$OPENWINHOME/lib/openwin-menu`; `"Label" command` (after `exec` or
  not), `"Label" MENU` ... `END [PIN]`, `"Label" MENU file`, `TITLE`, `SEPARATOR`, `DEFAULT`
  (the item goes to the top of its pie), `INCLUDE file`, `#` comments, `$NAME` and `~/` from the
  server's environment, and olwm's keywords as procedures of owm's names, its own since owm's
  are in owm's connection: `REFRESH`, `PROPERTIES`, `SAVE_WORKSPACE`, `EXIT` (the confirm
  notice), `OPEN_CLOSE_SELN`, `FULL_RESTORE_SIZE_SELN`, `BACK_SELN`, `QUIT_SELN`; and `RELOAD`
  and `POSTSCRIPT`. Each `MENU` is a pie; one with more than eight items keeps seven and puts the
  rest under More. The workstation's file has eight slices: Shell (the default, at the top), Apps,
  Games, HyperLook, NeWS, Self, NeMACS and Workspace, which brings in OpenWindows' own Programs,
  Utilities and Demos files. A file it cannot read gives a pie of Shell and Reload Menu, and
  `~/rootmenu.log` says which file it read, or the error. Under olwm
  the same file is olwm's menus; olwm runs `RELOAD` as a command, which fails. Checked on a
  clone: the pies from the file, Workspace, Programs with More, Command Tool from it
  (`$OPENWINHOME` expanded), a pie at the corner, Exit's notice, and Reload after a line typed
  into a jet added a ninth item (More took its place).
- The workstation has its own `owm.ps` (`news-workstation/owm.ps`, which `build.sh home`
  installs): 1.15 from `PieMenus/Misc`, committed unchanged first, so each fix is a diff of its
  own. Tabs on and the empty `AutoSticky`, which the build used to patch in with `sed`.
- Self, fixed (above, "Where Self stands"): its window hints a size of 0 by 0, and owm's
  `preferredsize` made it 2 by 2. Checked on a clone: the desktop opens framed and stays up.
  Testing it taught one thing about the session: a program `.xinitrc` starts with `&` before
  `exec jet -C` is the console jet's child, and when it ends the jet takes it for its shell and
  quits, which ends the session (the server, killed in an ioctl, says `osi_setkeyboardtranslation():
  ioctl(KIOCSLED): [errno=4, Interrupted system call]`). Start such things as `(cmd &)`.
- Rooms and a virtual desktop: `PieMenus/Misc/vwm.ps`, Sun's "Virtual Window Manager
  Prototype" (SCCS 1.9, 11 October 1991), has both: `ClassVirtualCanvas`, a desktop bigger
  than the screen with a `VirtualWindowPane` that shows all of it, and rooms (`room_list`,
  `ActiveRooms` as a bit mask, each window's `room_state`, a room menu on each window). It
  overrides TNT 3's `window.ps` 1.110 and `menu.ps` 1.71, the OpenWindows 3 toolkit on the disk,
  so it is to be merged with owm's tab windows, not loaded beside them (owm takes only its empty
  `AutoSticky` today). `NeWS/pan.ps` is a panner, and `piewm` (pie menus on tvtwm's virtual
  desktop) the X11 design to follow. The root pie gets Rooms and the panner.
- Rooms and the panner, built: loaded beside owm after all. The workstation has its own
  `vwm.ps` (`news-workstation/vwm.ps`, 1.9 committed with its fixes; `build.sh home` installs
  it), and `.xinitrc` runs `psh /usr/local/news/vwm.ps &` after the root menu. Its Virtual
  Universe window sits in the bottom right corner, stuck, on every room: three room buttons
  (room1, room2, room3, any number at once) over a map of a desktop twice the screen each way.
  A drag of the view's outline in the map pans: every window not stuck moves. A drag of a
  window in the map moves the window, nine pixels for one. A room button off unmaps the windows
  in no room shown; a new window goes in the rooms showing. owm's X frames and tab windows are
  `ClassWindow`s, so they go with their rooms and pan like the rest. The root pie's
  Workspace has Rooms: Virtual Universe (shows or hides the window), Room 1, 2, 3 and All
  Rooms, rootmenu.ps's `VIRTUAL_UNIVERSE`, `[n] ShowRooms` and `ALL_ROOMS`. They find the
  window and the rooms on the frame buffer, where vwm leaves them (`VWMUniverse`, `VWMRooms`).
  Three fixes made it work under owm and the disk's TNT:
  - `view_size` left the defaults dictionary on the stack when `zwm.size` is not set (it never
    is here), so every paint and every click in the map was a dictionary off; a click on a
    window in the map was a `/typecheck` in `InWindowFrame?`.
  - Loaded by a psh that ends, the Virtual Universe window is an object no one holds, and the
    first event after it showed (a `KBMappingNotify`) had TNT destroy it as obsolete. vwm's
    own `/destroy` then failed (`/typecheck` in `if`: TNT's window.ps 1.109 leaves a dictionary
    on the stack where vwm's override, written for 1.110, wants `Mapped`). The file now waits at
    its end, as owm's listener does, until a `/VWMQuit` event; the destroy brackets the
    leftovers with a mark.
  - The window's own `ClassEventMgr` never got the room buttons' clicks; TNT's
    `GlobalEventMgr`, which tracks the frames, does.

  Checked on clones: a click in each room button, a pan, a drag of a window in the map, and
  from the root pie Room 2, Room 1, Virtual Universe off and on again. To do (Don, 12 December
  2026): teach it lite and HyperLook windows; it notices only TNT ones, since `Windows` keeps
  only canvases that are `ClassWindow` objects ([NEWS-HACKERS.md](NEWS-HACKERS.md)). `FindVRoom` is still
  not written: with vwm moving the windows themselves, owm puts a new frame on the frame
  buffer where it maps, which is the view.
- How they fitted together, from Don on Hacker News ([25 and 26 May
  2025](https://news.ycombinator.com/item?id=44090686), on Plwm, a window manager in Prolog): the
  tab windows, the pie menus, the virtual scrolling desktop and the rooms were "all independent
  of each other and could be used separately, but worked together synergistically" with owm's
  X windows. The seam is still in `owm.ps`: `BuildWindow` calls `FindVRoom` if it is defined, to
  pick the canvas a new X window's frame goes in (a room's, or the virtual desktop's, in place of
  the frame buffer). Neither `vwm.ps` 1.9 nor anything else in PieMenus, `~/GroundUp/Code/NeWS`
  or [Don's NeWS archive](https://donhopkins.com/home/archive/NeWS/) defines it, so the merge
  writes `FindVRoom`: the current room's or the virtual canvas of the frame buffer it is given.
- Two `owm.ps`: `PieMenus/Misc/owm.ps`, SCCS 1.15 of 11 October 1991 (the same day as
  `vwm.ps` 1.9), is the one `build.sh` installs; `PieMenus/NeWS/owm.ps` is earlier, the same
  as the archive's [`owm.ps.txt`](https://donhopkins.com/home/archive/NeWS/owm.ps.txt), and
  has an easter egg 1.15 dropped. At startup it looks for a top-level X window whose `WM_NAME`
  starts with "Calculator", wraps it and its first child (the one holding the buttons) in
  `ClassXClientCanvas`, and adds that child to `FrameBuffers`, so owm frames every XCalc button
  in a window of its own: move, resize, close to an icon, zoom a digit to the calculator's size.
  It was for the Athena layout, which rescales the button grid in floating point and rounds it,
  so XCalc drifts apart with each resize. Don's comments on the code are in the thread. As it
  stood it only caught an XCalc up before owm started, and owm starts first here.
- Framed XCalc, built in the workstation's `owm.ps`: a client whose name (`WM_CLASS`) or
  `WM_NAME` begins with "Framed" gets each window in its first child framed when it maps
  (`FrameInside`), whenever that is; the NeWS pie's "Framed XCalc" is `xcalc -name Framed`.
  (`-title` does not take: XCalc names itself "Calculator".) Then owm doubles the client's frame,
  XCalc's form lays the buttons out again, and each move reaches owm as a `ConfigureRequest`
  from inside. What it took: plain frames inside (`ClassX11InsideWindow`; a tab frame keeps 106
  pixels for its tab, so the button sat outside the calculator), and a y-up `/Matrix` on the
  form (`Upright`): an X window's canvas has the device's coordinates, y down (a screen's
  default is `[1 0 0 -1 0 h]`), so the frames were upside down; XCalc resizes the form, so
  owm sets it again before each `ConfigureRequest` from inside. `WrapAllWindows` is now
  `WrapChildren` over the screens. Checked on a clone: 40 buttons and the display, each in a
  frame, upright, in XCalc's order; each frame's header covers the bottom of the button above,
  since a frame adds about 32 pixels to a button 35 high.
- The archive's [`win/`](https://donhopkins.com/home/archive/NeWS/win/) also has `xwm.ps`, "Tab
  X Windows for TNT" (1991): `ClassXPieWindow`, X windows put in TNT pie menu windows, driven
  by `x.ps`, which waits for `MapNotify`. It is not in PieMenus; a smaller, separate try at
  what owm does. Design notes for owm and ICCCM windows: `PieMenus/NeWS/i39l.txt`
  ([`i39l.txt`](https://donhopkins.com/home/archive/NeWS/i39l.txt)).

The page: a pointer-lock checkbox (a click on the screen locks it when checked) that goes with
full screen, and an on-screen Sun keyboard, full (the Type 5's rows) or short (Stop, Again,
Props, Undo, Front, Copy, Open, Paste, Find, Cut, Help and L1-A on one row), and the Meta and
Help keys a Mac lacks. The missing cursor under pointer lock is to be found.
- Escape, in layers (SPARCSTATION.md, "In the page"), built: a click locked the pointer, so an
  Escape for vi ended a lock nobody asked for. Now no lock on a click unless "A click locks the
  pointer" is checked, so the Sun cursor follows the browser's and Escape is only a key. (On 12
  December 2026 Don asked for it checked at first, in the toolbar beside Pointer lock, so a
  click locks without going out to the button; unchecking it gives the above.) Locked,
  Escape goes to the Sun too, and a note under the screen says so. Full screen, Keyboard Lock
  (Chrome and Edge; Firefox and Safari have none) gives Escape to the Sun, and holding it leaves.
  And the Esc among the Sun keys, and Ctrl-[. Not tried by hand yet: the real lock's Escape in
  Chrome, Firefox and Safari, and full screen.
- A telnet-style escape (press Escape twice to send one, or Q to leave) can only work where the
  page hears Escape, which is full screen with Keyboard Lock, where holding Escape already
  leaves; elsewhere the first press ends the lock before the page hears it. It would also make
  every Escape for vi two, and change what Emacs reads (ESC ESC is a prefix). Not the default.
- The Sun keys, built (`SunKeys.svelte`, SPARCSTATION.md "In the page"): the short row in the
  toolbar and on the full screen bar, the whole Type 5 in The Sun keyboard node, latching Stop,
  Metas, Shifts, Control, Alt and Alt Graph, the lights, and "Option is the Sun's ◆ Meta". To
  see: the lights under SunOS (the PROM sets none), and Meta in NeMACS and in Emacs under X.

The guides on the SPARCstation page become pinnable, one at a time, so only the guide for what
you are doing sits between the screen and what you read. Then a nested guide to Mitch Bradley's
OpenBoot Forth, for Forth people and Sun alumni who get a link to the live `ok` prompt: the
story of the Forth in the boot PROM (Forth Monitor, Open Boot, IEEE 1275 Open Firmware), cool
things to do with this machine's own devices, and links to what is about it on the internet,
which open in panels you read and dismiss (shift-click for a new tab), including Mitch's repos
and his PDP-7 Forth with its live demo.

## Order of work

Now (Don, 17 December 2026): NeWS 1.1 and OpenWindows 3 only; OpenWindows 2.0 and HyperNeWS 1.4
are not wanted. First the NeWS 1.1 demos made excellent: GoodNeWS's (Pete's movie, Cheryl's
picture, the chess editor, Scrabble, the color and gray pallets, the performance monitor, the
manual, a drawing in the drawing tool) and NeWS 1.1's own, each probed, fixed and a snapshot.
Then NeMACS and PSIBER on OpenWindows 3: the Lite window frames, the left button's drag, the
right button's pie, the hang.

GoodNeWS's demos, probed 17 December 2026 (`probe-goodnews-demos*.yml`, `probe-goodnews-draw.yml`),
all run: Pete's movie, Cheryl's picture, chess, Scrabble, the pallets, newsmon, the drawing tool
with `draw/garfield` opened, and the manual in the TeX Previewer. Two fixes. The Console's csh
lacked GoodNeWS's bin (`home/.cshrc` puts it first when `GNHOME` is set). `gf2vfont`, which
dvinews runs to make a TeX font for NeWS, fell off the end of `main`, so on SPARC it exited
with whatever the register held and dvinews gave up; `make-on-machine.sh` now adds `exit(0)`,
and `goodnews/gf2vfont` is that build, compiled on the machine (`probe-goodnews-gf.yml`), which
`build.sh goodnews` installs. GoodNeWS gives the keyboard to the window under the pointer, so
a recipe points into a dialog before typing. Next: the snapshots for these, then NeWS 1.1's own
demos (`/usr/NeWS/demo`: psh scripts plus SPARC go, gammon, ico, roundclock; the Preview menu
needs `/usr/NeWS/smi`, which the disk lacks).

1. **Done: SunOS 4.1.4.** The CD's own miniroot cannot do it. Its `newfs`, `ls` and `/bin/echo`
   die with a bus error or a memory fault under this MAME, while `tar`, `cp`, `cat` and `mkfs -N`
   run; the ones that die are the dynamically linked NMAGIC (`0410`) binaries, and `mkfs` dies
   when it actually writes. So the disk was built from the SunOS 4.1.3 system instead: the 4.1.4
   disk on SCSI target 1 (`sd1`), `newfs` of `a`, `g` and `h` there (SUN2.1G, which is format
   type 13 on the 4.1.4 CD and type 12 on the 4.1.3 one), the CD mounted `hsfs`, and the tars
   unpacked onto it. `installboot` wrote the 4.1.4 boot block. `fstab`, `hosts` and
   `hostname.le0` are the 4.1.3 ones (`ss1`, `192.168.60.2`); the workstation's `build.sh system`
   renames it `bongo`, Don's SPARCstation 2, with room in `/etc/hosts` for more names. `ttya` is off: with no frame
   buffer the console is ttya, and a getty on both splits every keystroke. (The word `secure` on
   that line lost its last letter in the edit; it is off, so nothing reads it.)
   OpenWindows 2.0 is in `/usr/openwin2`. Still to do: a login choice of window system, and
   check that `xnews` 2.0 starts on the bwtwo and the cgthree.
2. **Done:** NeMACS from `~/GroundUp/git/NeMACS`, built on the machine, the binary left in
   `/usr/local/bin/emacs`. The source tree now lives on the source disk at `/src/NeMACS`,
   not on the public disk. The `O_NDELAY` fix is in the NeMACS repo. Don's `emacs.ps`
   is what a new shell gives Emacs through `PRESENTATION`.
3. **Done:** NeWS 1.1 SPARC runtime from `~/GroundUp/Code/NeWS/NeWS` is in `/usr/NeWS`,
   without `SUN/src`. `news_server` is Don's August 1989 SPARC build. `SUN/src` is on the
   source disk, and still on the Mac.
4. GoodNeWS 1.2 and PSIBER. Installed, and GoodNeWS's C parts are rebuilt for SPARC. Neither
   runs yet. December 2026, on the work disk (`build.sh news11`): `news11` sets `FONTPATH` to
   NeWS 1.1's own fonts (the `.cshrc` one is OpenWindows', and the server died on
   `/Times-Roman` in `init.ps`) and takes `-dev /dev/cgthree0`; it comes up on the cgthree.
   `~/.NeWS`, which Don's `lib/user.ps` loads last, loads PSIBER's `piemenu.ps` (21 November
   1989), flips the root menu to pies with a PSIBER item, and makes `tabwin.ps`'s `TabWindow`
   the default window; the root pie shows on the cgthree. PSIBER is now the NeWS 1.1 one,
   `litecyber.ps` of 31 March 1990 from `PieMenus/NeWS/cyber3.tgz`, the latest with color and
   highlighting from a backing canvas (`ti-litecyber.ps` of August 1990 is the same with
   OpenWindows 2 ports; the December 1991 `litecyber.ps` is for OpenWindows 2). Its font pie
   menus are for X11/NeWS's Folio faces, which NeWS 1.1 never had; `psiber11.py` makes the
   missing ones stand in as Times-Roman. It loads, and its window is swept out with two clicks
   (NeWS 1.1's `getwholerect`: click a corner, move, click the other). The structures are drawn
   into a 1-bit backing canvas and imaged from it with X11/NeWS's `setbackcolor`; on NeWS 1.1
   `psiber11.py` paints the fill color and masks the text color through it instead, scaled to
   the canvas, since NeWS 1.1's `imagecanvas` fills the unit square. The deck now paints its
   values on the cgthree (`proc(input_wait,'awaitevent')`, `{4}`) with no errors. The
   highlighting as the pointer tracks over the tree uses the same masking, still to be tried by
   hand: SunOS accelerates relative mouse moves, so a scripted pointer misses its target.
   `build.sh finish` was run on 12 December 2026 for Don to set up the PSIBER demo snapshot
   (NeMACS with frames on interesting files) on the dev page; the images the other snapshots
   ran on are kept as `disks/news-workstation{,-src}.hd.before-news11`. Nothing is published.
   Before that, the old notes: The NeWS 1.1 server loads its PostScript but draws nothing on the cgthree (on a
   bwtwo it paints its desktop). GoodNeWS's `user.ps` then crashes it with SIGSEGV. The PSIBER
   here is `xncyber.ps`, the X11/NeWS version; on OpenWindows 3 its `systemdict ... put` is
   `invalidaccess`. Next: NeWS 1.1 on the bwtwo, PSIBER on OpenWindows 2.0 or ported.
5. **Done on OpenWindows 3.0:** HyperLook 1.5 and SimCity (HyperLook and X11) on the NeWS
   workstation. HyperNeWS 1.4 and PdB 2.1.1 are installed, not tried; HyperNeWS 1.4 wants
   OpenWindows 2.0.
6. Sun Forth for SPARC, then HyperTIES rebuilt: `make` in the `ties` tree, the space telescope
   demo (`br newdb`) and the documentation (`ff doc`). Don will ask [Mitch Bradley](../../../characters/mitch-bradley/) for Sun Forth
   for SPARC (12 December 2026). Meanwhile (Don, 12 December 2026), HyperTIES recompiled on
   SPARC without Forth, if it can be: the formatter is already C (`fmt.c`, `hindmat.c`, Don's,
   with the index manager, `index.c`, `entry.c` and `master-index.c`, that Don's note to Bill
   Weiland is about), but its
   storyboard interpreter is Forth (`fmt.f`). It reads storyboards with Forth's own word parser,
   so a link has to be written `.~ Hubble Space Telescope~`, the `.~` word and a space, as
   all of `newdb` is; MS-DOS Hyperties wrote `~Hubble Space Telescope~`. Don remembers a
   version where Bill wrote his own markup interpreter and fixed that. It is not in
   `lloooomm-imports/ties`, `lloooomm-imports/archive/HyperTIES` or `~/GroundUp/Code`; what is
   there of Bill's is Don's note to him about the index manager (`to.bill.txt`) and "The
   Hyperties Database Format" (Weiland, Plaisant-Schwenn and Shneiderman, 1 March 1988,
   `doc/billtext.cps`). If it does not turn up, a C storyboard interpreter driving the C
   formatter, reading both link forms.
7. **Done:** published as the NeWS workstation, two disks and its snapshots, with
   no Sun server or X11/NeWS source.
8. Later (Don, 12 December 2026): overlay and enable planes for PSIBER's `OverlayWindow`, which
   Don's 1989 `CG4_ENABLE_HACK` gave NeWS 1.1 on a cgfour. On the cgthree it uses
   exclusive-or. The plan, through `/dev/sbusN` and the Bt458's overlay colors, is in
   [SPARCSTATION.md](../SPARCSTATION.md) under the overlay and enable planes.
9. **Next (Don, 12 December 2026): NeWS 1.1's programs on OpenWindows 3**, so the workstation is
   fit to show NeWS's own people (James Gosling, David Rosenthal, Mike Gallaher of UniPress
   Emacs, Stan Switzer, who wrote most of FrameMaker's NeWS version, which already runs here
   and is The NeWS Toolkit's showcase): NeMACS with its NeWS driver, in windows of its own, not as a terminal
   editor in a jet or an xterm; PSIBER on the desktop, not only under news11; then HyperTIES's
   NeWS parts. Both programs fail on OpenWindows 3 the same two ways: they write into
   `systemdict`, and they are built on NeWS 1.1's lite toolkit, which OpenWindows 3 doesn't
   have. The probe [probe-ow3-dicts.yml](recipes/news-workstation/probe-ow3-dicts.yml) found
   what a client may write there (12 December 2026):
   - `systemdict` is read-only (`systemdict readonly` is the last line of OpenWindows'
     `init.ps`), and a put into it fails.
   - A `psh` session's dictionary stack is `systemdict` and `userdict`, two deep, and each
     session has its own `userdict`: a key one session puts there, the next doesn't see.
   - `shareddict` is writable and shared, so a key one session puts there, the next finds; but
     it is not on the dictionary stack, so a name in it has to be looked up, or the dictionary
     begun.
   - `Object` and the lite classes are not defined in a plain session (OpenWindows 3's classes
     are in its `NeWS` package), so they can't stand in for `systemdict`.

   Why PSIBER writes into `systemdict` (`litecyber.ps`): settings that the files it loads and a
   second `psh` session have to see (`CyberDir`, which the `psiber` launcher puts there from one
   session for the next; `XNeWS?`, `NewWorld?`, `DontSetDefaultMenu`); stand-ins for procedures
   a server lacked (`popmsg`, `errored`, `mapcanvas`, `truetype`, `quicksort`, `ClassName`),
   added only where missing; patches to system classes for X11/NeWS beta 2
   (`Object /InstanceVarDict`, `MessageItem /printf undef`); and the Deck's own procedures and
   classes (`array?`, `rd`, which reaps dead debuggers, `NeWSScrollbar` for `textcan.ps`). Only
   the last needs to be everywhere, because the Deck reaches into other processes; the rest is
   convenience. The plan for both programs: a NeWS 1.1 dictionary kept in `shareddict`, holding
   NeWS 1.1's `class.ps` and lite toolkit (`litewin.ps`, `litemenu.ps`, `liteitem.ps`,
   `liteUI.ps`, `litetext.ps`, all on the disk in `/usr/NeWS/lib/NeWS`) and what they and the
   programs used to put in `systemdict`; a program begins it and loads unchanged but for
   `systemdict` made that dictionary, as `psiber11.py` patches the Deck for news11.

   Done so far (12 December 2026): that dictionary is a package,
   [Lite.ps.3.0](news-workstation/Lite.ps.3.0), begun as `/Lite 3 0 findpackage beginpackage`.
   The version is the server's, as with NeWS 3.0, TNT 3.0 and X11 3.0. NeWS 1.1 and
   OpenWindows 2 have lite built in, so a program for all three begins the package only where
   `LiteWindow` is missing. Its lite files are OpenWindows 2's, from FrameMaker's copy of that
   NeWS library. All of them load. Lite windows and menus can be created, painted and reshaped,
   and a `LiteWindow` maps with its frame, controls and client painted: `forkeventmgr` blocked
   the input queue and deadlocked, `EMgrEventLoop` looped on an operator, `HandleColormap` stored
   into a read-only colormap, and the copied autoload stub for `showicon` loaded `icon.ps`
   forever. The whole account, for NeWS people, is [NEWS-HACKERS.md](NEWS-HACKERS.md). Then, joining lite to
   OpenWindows 3's own services (Don, 12 December 2026):
   - **Selections**: OpenWindows 2's `selcompat.ps` connected lite programs to the new
     selection service. Brought up to OpenWindows 3's `selection.ps`, and through
     `Xselection.ps` to X11's, it lets NeMACS and PSIBER cut and paste with xterm, FrameMaker
     and the TNT programs.
   - **Keys and focus**: `kbdcompat.ps` did the same for the keyboard; OpenWindows 3's
     `keysint.ps`, `keyboard.ps` and `focus.ps` give function keys and the same focus rules as
     every other window.
   - **Tracking the mouse**: lite's `getclick`, `getrect` and `interactivemove` run their own
     event loops; built on `track.ps` and `fullscreen.ps` instead, they track the way TNT's
     windows do.
   - **Window frames and menus**: lite windows draw their own frames. They could take owm's
     tabbed frames and pie menus instead, so a lite program looks like the rest of the desktop.
   - **Help, damage, defaults**: OpenWindows 3's help, damage and defaults services, for the Help
     key, repainting, and the user's colors and fonts.
   - **Instance variables**: OpenWindows 2 gave each instance its own copy of an instance
     variable's array or dictionary, and OpenWindows 3 shares one among all of them (the
     warnings on the console as lite loads). Those initial values belong in each class's `new`,
     or two lite windows can share one list.

10. **Later (Don, 12 December 2026): a Sun-3**, a 68020 machine in the cabinet beside the SPARC,
    for what only ever ran on 68k Suns. Its software is already here: the SunOS 4.1.1 CD has
    the Sun-3 executables and the sun3 and sun3x kernels, and the NeWS 1.1 tape's servers are
    `news_server-mc68010` and `-mc68020`. What it is for:
    - **Sun-3 Forth**, the 68k build HyperTIES was made with, and HyperTIES's own 68k binaries
      (`forth`, `f.out`, the `.o` files) and `fmt.exe`, its saved Forth dictionary, as they are.
    - **GoodNeWS 1.2**'s Sun-3 binaries, unrebuilt.
    - **uwm with Don's square pie menus on X10**, if it can be dug up, on an X10 server for the
      Sun-3.
    - **[Mark Weiser](../../../characters/mark-weiser/)'s SDI with pie menus, on SunView.** SunView also runs on the SPARC's SunOS
      4.1.4, so with the source it can run there too; a Sun-3 runs a 68k binary as it is.

    MAME has Sun-3 machines, as it had the SS1 that was this machine's oracle.

11. **Later (Don, 12 December 2026): stories in the machine.** [Theranos World](https://www.theranos.world/)
    (Bo Lau, October 2026; [Hacker News](https://news.ycombinator.com/item?id=50009295)) puts you
    at Elizabeth Holmes's desk in 2016, with her MacBook, her iPhone and an Edison to run, and her
    real mail, texts and machine records from the trial exhibits. The desktop is drawn to look
    like the Mac's programs. Here the programs are real. A story here is a user to log in as, whose mail
    in `mailtool` (SunView's or OpenWindows') tells it, and says what to do next with the
    machine: a file to find, a program to run, a NeWS window to open, a host to telnet to (ITS,
    once the network carries it), a stack in HyperLook, a word at the PROM after Stop-A. Each
    clue is something the vintage software really does, so a recipe that plays the story
    through is its test, and a snapshot keeps a player's place. The mail goes in
    `/var/spool/mail` from `build.sh`, like the home directories.

    Don's first story (12 December 2026):
    - **Found by accident.** You have broken into a Sun 4 and are snooping around, and someone
      else's mail is there to read, as everyone's was on ITS. Nothing announces it as a game.
    - **Bruce's BBS.** The mail replays how Don learned to play Zork: "Some dude named Bruce who
      had a BBS (Bruce's NorthStar Horizon in Northern Virginia) told me how to do it step by
      step", dial the NBS TIP, `@L 134` to MIT-AI, apply for a tourist account to learn Lisp,
      then `@L 70` to MIT-DM as URANUS
      ([Don's 2017 comment](../../../characters/don-hopkins/mit-ai-lab-grateful-tourist-hn.md#15080221)).
      The BBS is a fictional one, a simulation on the network, room for more BBSes later.
      **Todo (Don, 17 December 2026): a NorthStar Horizon emulator** for Bruce's BBS to run on,
      so it is a real Z80 S-100 machine answering the call, not a script. SIMH's AltairZ80
      (`simh/AltairZ80`) already has the North Star floppy controllers (`s100_mdsa.c`,
      `s100_mdsad.c`); start there, and find a BBS program and North Star DOS or CP/M disks for it.
    - **The time-traveling magic ARPANET** carries you between machines of different decades,
      which explains the anachronisms: a 1994 Sun reaching a 1980s BBS and a PDP-10 running ITS.
    - **The next clue is in INFO** (Don): on ITS, something you have to look up in EMACS's
      INFO, as the tourists learned ITS and Lisp from its documentation. EMACS and INFO are
      at their best over SUPDUP, so the puzzle wants a SUPDUP terminal (Don: "you need a
      supdup terminal emulator for the best experience"), which is SoftTTY's SUPDUP, below,
      finished. On a glass TTY it is still possible, only harder, and a screen angel watching
      can grade the player on the difficulty they chose by how they connected, and on what
      they managed on the way: finding SoftTTY in NeWS's pie menus and starting it, say.
    - **The other emulators start when you connect to them** over the virtual network
      ([VIRTUAL-NETWORK.md](../VIRTUAL-NETWORK.md)): ITS for Zork, the BBS, and others.
    - **Different ways of connecting**, each one a lesson: `telnet` from a shell, a jet, SunView's
      `shelltool`, and SoftTTY, Don's PostScript terminal emulator, run in NeWS with its `telnet`
      (`PieMenus/NeWS/telterm.ps`). SUPDUP to ITS where the terminal speaks it.
    - **A time-traveling interactive network mystery room** (Don). Solving it means running
      the demos on every window system here (SunView, NeWS 1.1, OpenWindows, X11), and on the
      other machines too, down to their hardware. On the PDP-7 with PIXIE, say: start Forth,
      run its ring demo, and look at the rings it builds, in the PIXIE rings panel's 3D view
      and in the outline
      ([the ring outliner](../TINY-TITAN.md#the-ring-outliner)). The word they show is the
      password for logging in to some other computer. A clue like that can only be read by
      running the real program on the real machine. Another, found by running the Forth demo
      ([`forthDemo` in `src/forth.ts`](../src/forth.ts)) to its end: the octal address of the
      tip of the daisy's top petal. That is 1707, the vector word `213032` that ends at
      (560, 784), the highest point on the 340, and the word at 1710 starts back down from
      it. `CS` starts the display list over, so the same lines give the same address every
      time. You read it by clicking the stroke or looking in the memory panel.
    - **Mailboxes on ITS** (Don, 16 December 2026). ITS has no file protection: anyone can
      `:print` anyone's mail (`MINSKY; MINSKY MAIL`) or list their directory, so snooping is
      just using the system. The packs' home directories (`MINSKY`, `RMS`, `CSTACY`, `A2DEH`,
      ...) get logins ([PDP10.md](../PDP10.md#accounts-inquir-and-pword-planned)), and their
      mail is part of the room.
      - **Real people get only real mail.** Nothing is written in the name of Marvin Minsky,
        RMS, Chris Stacy or anyone else who lived. `MINSKY`'s mailbox holds real messages:
        his 11 March 1981 `*BBOARD` Universal Turing Machine
        ([teco-utm](../../../characters/marvin-minsky/sources/teco-utm/)), and what Henry
        Minsky chooses from his archive of Marvin's email. That needs Henry's go-ahead, and his
        say over which letters, since the other side of each letter is a real person too.
      - **Fictional users tell the story.** Made-up people with their own user names, INQUIR
        entries, home directories, files, and mail to each other: they carry the clues, the
        passwords and the plot. Each name is checked against the real ITS user names
        (INQUIR, the PDP-10/its tree, its-vault) so that none borrows a real person's, and the
        repo keeps the list of who is fictional. Their mail can mention real programs, memos and
        events; it doesn't put words in real people's mouths.
      - **Passwords as clues.** With PWORD on, a fictional user's password is found in
        someone's mail or files, or by running something, as with the PDP-7 rings above.
    - **Order the pizza** (Don, 26 December 2026). Somewhere in the room, in a fictional user's
      ITS mail, a HyperLook stack's notes or a listing on the PDP-7's printer, is an order: a
      size, a style, the toppings (half and half, say), whether it is delivered or to go, and the
      special instructions word for word. The player finds PizzaTool on the Sun
      (`/usr/openwin/demo/pizzatool`), builds that pizza with its pie menus, fills in the
      fields and sends it. The order goes by mail to Titan's pizza server, is rendered through
      the `newsprint` queue, and comes out of the fax machine in the room as a page and a PDF
      ([VIRTUAL-NETWORK.md](../VIRTUAL-NETWORK.md), PizzaTool's fax). The parlor judges the
      order from the mail's text, so it is the machine that decides:
      - **the right order** gets a reply, mailed back to the address in PizzaTool's Email
        field on the guest: the order number on the fax is a password, or the reply says where
        to go next;
      - **a wrong order** gets the parlor calling back, as a reply that says what it can't
        make, which is a hint ("we're out of anchovies; did you mean the other half?");
      - **the PDF itself** carries something to use: the fax header's time, or a line that
        reads only once the page is printed or held up to the light, for a puzzle on another
        machine.
      A probe recipe plays the right order through and checks the reply, as every goal's test.
    - **Souvenirs** (Don, 26 December 2026). Everything the room prints is kept as a souvenir,
      each with its machine, program and date: the pizza fax, a SimCity map printed from
      HyperLook, a PDP-7 listing on green bar, an XGP page from ITS, a hires picture printed from
      the Apple, a cassette saved from it. They are listed in Titan's printed jobs and can be
      downloaded as PDFs. Signed in, they go into the person's own storage and come back on the
      next visit, and can be shared like any medium
      ([CARTRIDGES.md](../CARTRIDGES.md#7a-the-catalog-one-browser-for-every-machine), media
      packs). Finishing the room hands over the whole set as one pack.
    - **Paper is the score** (Don, 26 December 2026). What proves a puzzle solved is a page
      printed, a PDF that can be downloaded and printed on real paper, and shown or shared:
      - **Different for everyone.** The room is seeded per player, so each person's passwords,
        secret words and names are their own; one player's printout proves nothing for
        another's, and copying an answer does not work.
      - **Interlinked.** The clues feed each other across machines: a password found on the
        PDP-7 logs in to an ITS account, whose mail holds a secret word that must be written in
        the pizza's special instructions, alongside a name found in a HyperLook stack. The
        page that comes out carries all of them, and the server that prints it checks the
        chain.
      - **Checkable.** Titan stamps each page it prints with the machine, the program, the
        time, the player and the chain of tokens, signed with the room's key, and prints a
        short code for it. Anyone given the PDF, or a photo of the paper, can check it on
        Titan's web: this player made this page on this machine, with these answers.
      - **The reward is paper too**: a memorable screen dump or printout earned at the end of a
        chain, such as the whole city in color, the PDP-7's display list drawn at full size, or
        a certificate set in the type of the time.
      - **Leak it to the press.** A fictional user's secret memo, found on their machine, can be
        printed and mailed or faxed to the room's newspaper, a fictional one with its address on
        Titan. The paper runs the scoop: a front page with the player's name on the byline,
        printed as a souvenir. The memos are written for the room, by fictional people, as the
        mail above is.
    - **An open world** (Don: "grand theft auto simulated world freedom to do things in any
      order"). The clues are not a single line to follow: the machines are all there and can
      be tried in any order. The mailbox you found is the map you keep coming back to.
      Things that happen in the world send it mail with next steps: a login on ITS, a daisy
      drawn on the PDP-7, a password used. The mail arrives as real mail, the way mail did
      then: mailtool's flag goes up, `biff` rings, `from` lists it. Once the LANCE carries
      traffic it comes in through the Sun's own `sendmail`, from the machine where it happened.
    - **An Apple II BBS to dial into** (Don): a classic BBS program running on the cabinet's
      Apple II, answering on a modem card, with its message bases and files as a source of
      clues. It is the other side of the Apple II angel and modem serial cards in
      [PAGE-AND-GUEST.md](PAGE-AND-GUEST.md).
    - **RMS's Symbolics message, a clue to find** (Don remembers): RMS put a hack in EMACS that
      knew from the SUPDUP screen size that you were on a Symbolics Lisp Machine, and printed
      a snarky message about supporting Symbolics. The clue would be a SoftTTY pie menu item
      that opens SUPDUP at exactly that size, so ITS EMACS prints it. The Lisp Machine's
      SUPDUP (`LMWIN; SUPDUP`) sends its window's height and width in characters as TCMXV
      and TCMXH, which is what EMACS sees. Not found yet (12 December 2026) in the
      PDP-10/its tree, sources, docs and tapes, binary files included, or in mdw's MIT-AI
      dump (`ftp.distorted.org.uk/u/mdw/its-ai/`: EMACS, EMACS1, .TECO., INFO, .INFO., SYS
      to SYS3, SYSNEW, SYSEN1, SYSEN2, SYSENG, HUMOR, HUMOR1, LMWIN), searched for
      "Symbolics", "Lisp Machine", "LMI", "proprietary" and comparisons of FS WIDTH and
      FS HEIGHT against numbers. Still to search: the MC and OZ dumps, the rest of the AI
      dump, and the MIT Lisp Machine sources' own SUPDUP and ZWEI.
    - **Then we write it** (Don): TECO in an RMS account on ITS, in his EMACS init file
      (`RMS EMACS` in his directory; EMACS reads `EMACS; * EMACS`, the default init, when a
      user has none). It looks at the screen size SUPDUP sent (`FS WIDTH`, `FS HEIGHT`) and
      scolds you when it is the one size the seed picked, so it doesn't have to be a Lisp
      Machine's. He can scold you for something else, such as using NeWS, which is
      proprietary. The SoftTTY pie menu item opens SUPDUP at that size. What he says can come
      from Don's real mail with him. In `PieMenus/NeWS/rms.news.txt`, RMS wrote on 15
      December 1986 that "X is better than NeWS because X is free and NeWS is not", and Don
      answered at length. `PieMenus/Misc/freenews.txt` is Don's February 1989 "Freeing NeWS
      1.1" mail to him. There is also a thread where Don tried to get Sun to release XView
      under a license RMS approved of (not yet found on the Mac).
    - **Unlock SimCity on a host it doesn't know** (Don): the angel gives the machine a
      random host ID (the `hostid` override in [PAGE-AND-GUEST.md](PAGE-AND-GUEST.md)), so
      SimCity asks for a key. You log in as don, find the SimCity key generator's directory
      and its source, type `make`, and run it with that host ID. The key unlocks SimCity, and
      that sends you mail with the next clue. The key generator is built in
      `/usr/local/src/simcity-keygen` now (`make-on-machine.sh`). The story wants a copy in
      don's home, with a makefile, to be found. It works on both SimCities, X11 and
      HyperLook. The HyperLook one has you put a drawing of the city on your HyperLook
      clipboard (Don). The angel takes it out of the NeWS server and mails it to you as an
      attachment, with the next clue. SunView's `mailtool` shows text only. OpenWindows 3's
      (`/usr/openwin/bin/mailtool`, September 1991) has an attachments pane: its strings
      have `attach_canvas.c`, `attach_ce.c` (the classing engine, which `binder` sets up),
      "Add Attachment", "Show Attachments" and "Export Attachment". So that mail is read
      there, and the drawing opens from the pane. Or in Netscape Messenger. The Navigator
      4.61 in `/usr/netscape` is Netscape Communicator (its binary: "`-mail` Same as
      `-messenger`", "Show Messenger Mailbox (INBOX)", IMAP folders), so it reads MIME mail
      with attachments and pictures in the message, from the spool or over POP3 and IMAP.
      Netscape 1.0 sends mail but doesn't read it.
      The mission (Don, 15 December 2026): get a key for another SPARCstation, one without
      one, so a character can play SimCity. There can be several characters, each playing a
      very different game: good or evil, greedy or generous. Their recordings carry their
      chat comments too, read out loud in each one's own voice (the page's cast of voices).
      Which characters is open. A joining player's
      machine is unlicensed already ([PAGE-AND-GUEST.md](PAGE-AND-GUEST.md#the-machines-id-a-link-that-breaks-the-key),
      item 4), so that machine can be the one. When the key works, the character plays: the
      machine is given that character's recorded input events, keys and mouse, as an event
      stream ([EVENT-STREAMS.md](../EVENT-STREAMS.md)), so you watch them play. You can
      interrupt at any time and keep playing yourself, and resume theirs from where they were.
      The events were recorded against another city, so resumed ones may or may not still do
      what they did, and that's part of the game. It needs the screen angel to play
      recordings with take-over and resume, which a recipe player and an expect engine
      shared by all the machines will give ([LINES.md](../LINES.md)).
    - **Old browsers for different clues** (Don): Netscape 1.0 (1994), Mosaic 2.7b4 and
      Netscape 4.61 (1999) render the same page differently and know different things
      (tables, frames, JavaScript, Java), so a page can hide a URL or a file name where only
      one of them shows it.
    - **SunView is the base** (Don). You start in SunView, and its `mailtool`, with a mailbox
      of its own, has the first mail: plain text from long ago, telling you about the other
      window systems and the programs to run in each, a little at a time. It is the root
      menu of the whole experience, and where more mail arrives. Each window system has
      tasks of its own and none is forced on you, so you go across them in any order. The
      mail readers on the other window systems (OpenWindows' `mailtool`, Netscape
      Messenger, EMACS's RMAIL) each have their own mailbox, with mail about what you can
      do there.
    - **Computer Crimeshare Corporation** (Don): a "fictitious" timeshare company that sells
      its customers time on other people's computers. It plays on the timesharing firms of
      the time, such as Tymshare, and Seattle's Computer Center Corporation, where Lakeside
      School's students got computer time for finding bugs. It can be the company behind the
      mail, the BBS's sponsor, and the reason a stranger's account works on a machine you
      broke into. Crimesharing is the evil career the player is offered (Don: "Crimesharing
      sounds like a great evil career!").
    - **crack-ollie.ops5 on the MILNET** (Don): Don's OPS5 break-in program for CMSC421
      at the University of Maryland ("A useful OPS-5 program", Project 6;
      [`crack-ollie.ops5.txt`](../../../characters/don-hopkins/sources/crack-ollie.ops5.txt)),
      an expert system that follows `.rhosts` trust, guessed and missing passwords and a
      writable `passwd` from host to host. Its world becomes hosts on a simulated MILNET:
      `tycho`, `basement` (users ron, casey, fawn and ollie), `intimus-007s` ("the ace of
      security paper shredders", where ollie's `diary` is), `mimsy`, `dormouse`, and `prep`
      with rms. Its goal is to mail the diary and the notes to `post-talk-rumor` at `ucbvax`.
      The paper shredder is a host you can log in to. Later, with a VAX emulator, Maryland's
      own machines come back, mimsy, brillig and gyre (gymble was a Pyramid), so the rlogin
      pie menus have real hosts to reach.
    - **The Morris worm on the network** (Don): Robert Morris's worm of 2 November 1988, the
      one that targeted exactly these machines, the VAX and the Sun-3, loosed on the sandboxed
      network where it can spread and nothing escapes the browser. The reconstructed source and
      a note on what it takes to run it (a vulnerable `fingerd` and `sendmail`, two hosts to
      jump between, passwords and `.rhosts` the angel seeds) are in
      [`sources/morris-worm/`](sources/morris-worm/README.md). It bites the VAX through the
      `fingerd` overflow and both the VAX and the Sun through `sendmail` DEBUG; the SPARCstation
      runs SunOS on SPARC, which the 1988 worm had no payload for, so it watches and runs the
      cleanup tools, as the real defenders did. An anachronism to run on purpose, next to the
      crack-ollie shredder, with unpatched 1988 daemons the point rather than a bug.
    - **Titles** (13 December 2026, not yet chosen): Don's "Grand Theft Network" and "Grant
      Theft Edu" (the labs ran on grants, and the hosts are `.edu`) sit close to Grand Theft
      Auto's name, so they fit better inside the game: the BBS's name, the first mail's
      subject, a chapter. For the title: Tourist Account (Don's MIT-AI tourist account),
      HOSTS.TXT (the ARPANET's host table, the map of the network), Time Sharing, The Magic
      ARPANET.
    - **A seed per player** (Don): the clues come from a random seed, so everyone's are
      different and a shared answer works only for whoever found it. A walkthrough can still
      teach the way. For example, a turn before the daisy (`CS 17 RT DAISY HT`) changes which
      petal is on top and which word draws its tip. The seed also picks the word the PIXIE
      rings spell, the mail you find and the host it sends you to. The seed is kept with the
      player's snapshot, the screen angel checks answers against it, and a recipe with a fixed
      seed plays the story through as its test.
    - **The angel deals the cards** (Don). The screen angel running the game can read and
      write every machine's core and devices, so it can put the seed's choices into the
      machines themselves: IP addresses and host names in the host tables, user names and
      passwords in the password files, the word in the PIXIE ring. It doesn't have to decide
      all of this up front. A detail is generated the first time the story needs it, then
      cached with the seed, so it stays the same for that player afterwards.

    **SoftTTY's SUPDUP and line saving**, as the files have them (`PieMenus/NeWS`): every version
    (`telterm.ps`, `term.ps`, `term-1.ps`, `term-2.ps`, `newterm.ps`, `fasterm.ps`, `dumb.ps`,
    `tnterm.ps`, and `term.ps` in the `ties` tree) has the start of SUPDUP, `start-supdup` (in
    `tnterm.ps` `StartSupdup`), which collects a code's arguments and calls its function, but
    nothing calls it, and no dispatch table has SUPDUP's `%TD` display codes, bytes 128 to 255:
    `telterm.ps` ignores them, `tnterm.ps` prints them. Line saving was begun and commented out,
    in all but `tnterm.ps`: `/SavedSize 258 def` and `/SavedLines SavedSize array def`. No copy on the Mac (the PieMenus tree, `~/GroundUp/Code`,
    the NeWS tapes, `lloooomm-imports`) has more. So SUPDUP with line saving is to write: the
    `%TD` codes of the SUPDUP protocol on `start-supdup`, and `SavedLines` for its line saving,
    tested against ITS's SUPDUP server.

12. **To do (Don, 13 December 2026): switch window systems from the root menu**, with no
    command line ("don't make people go through the command line!"). Every window system's
    root menu gets the others: SunView's (`/usr/lib/rootmenu`, or don's own through the
    `/SunView/Rootmenu_filename` default, in `.defaults`), OpenWindows' (`home/.openwin-menu`), NeWS 1.1's
    (in `.user.ps`), and X11's window manager's. One way: a console loop, started from
    `.login`, runs the window system named in a file in don's home. A menu item writes the
    name of the next one there and exits the one running, and the loop starts the next.

13. **To do (Don, 13 December 2026): an Apache server on the SPARCstation**, for the
    browsers on the other machines and on this one, and for the story's pages.

## Risks

- The emulator answers as a Type 5 keyboard. `sun4_keys.ps` is already in
  `/usr/NeWS/lib/NeWS`, with `sun0_keys.ps` through `sun3_keys.ps`. Whether the 1989
  `news_server.local` (dynamic) or the February 1988 `news_server-sparc` (static) actually
  starts on 4.1.4 has not been tried.
- A NeWS 1.1 server built on SunOS 4.0 with static `libpixrect` may not know the cgthree; the
  bwtwo is the safe first screen.
- OpenWindows 2.0 was built for 4.1.1. On 4.1.4 the shared libraries should do, but that is to be
  checked.
- Anything shipped as Sun-3 binaries (GoodNeWS, HyperTIES, the 68k Forth dictionary) has to be
  rebuilt, and the Forth dictionaries depend on finding Sun Forth for SPARC.

↑ [SPARCSTATION.md](../SPARCSTATION.md) · [README.md](README.md)

## Laying the disk out for paging

The page reads the disk by HTTP range requests, 64 KB at a time
([SPARCSTATION.md](../SPARCSTATION.md), "In the page"), so a visitor pays for the chunks a
program touches, not for the disk. What is on the disk costs nothing until it is used. Two
things decide how many chunks a program touches: how big it is, and how scattered its blocks
are. The second is a choice the build can make.

Today the build adds each package to a clone of a disk that has been written and rewritten, so
a program's files are wherever the free blocks were, and a chunk fetched for one program is
mostly other programs' blocks. `build.sh finish` already writes fresh images; it could also
write them in order:

- **By application.** Each package (FrameMaker, the Netscapes, SimCity, CMU CL and Garnet, the
  MUDs) goes in its own contiguous run of cylinder groups, its directories first, then its
  files in the order the program opens them, so starting one fetches a few runs of adjacent
  chunks.
- **The common part first.** What every boot reads (the kernel, `/etc`, libc, OpenWindows'
  server and fonts) together at the front, so every snapshot shares the same first chunks and
  the browser's cache is warm for all of them.
- **Order learned from use.** The emulator can log every block a snapshot reads, in order,
  while a recipe drives the program. Those logs say both where to put the files and what to
  fetch ahead: a snapshot can carry the list of chunks its program will want next, and the page
  can fetch them before the guest asks, while the person is reading the first screen. Later the
  list can be learned from real visits, merged across them, so the page pre-pages what people
  actually go on to do.

**A snapshot's caching hint.** The list of chunks travels with the snapshot, in the order
they were first read, each with the emulated time it was first wanted. The page uses it in one
of three ways, chosen per snapshot and remembered:

- **Off:** nothing is fetched until the guest asks for it, as now.
- **Behind:** the list is fetched in the background while the machine runs, ahead of where the
  guest has got to, and paused while the guest is waiting on a read of its own.
- **First:** the machine waits until the list is in, then starts, so nothing it does stalls on
  the network. For a demo in front of an audience, or a slow connection.

**The control and the readout.** A node in the outline, "The disk", beside the run and the
snapshots, and a slot for it in the toolbar:

- what is cached and what is not: chunks held of chunks in the hint, of chunks on the disk, in
  bytes, and how fast they are coming;
- a strip of the disk, a cell a chunk, lit when it is held, outlined when the hint wants it, and
  flashing when the guest is reading it now, so the layout and the reading can both be seen;
- off, behind and first; pause and resume; start now without waiting; and forget what this
  browser has kept;
- what the guest has stalled on: how many reads waited for the network, and for how long.

While the machine waits for the hint, the page says something while it loads, a line at a time,
in the spirit of the loading screens of SimCity 2000 and The Sims ("Reticulating splines"):
lines of the period and the machine. A few to start:

- Warming the cgthree's colour map
- Seeking to cylinder 171
- Consulting the yellow pages
- Reticulating the NeWS canvas hierarchy
- Waiting for the DECtape to stop spinning (wrong machine)
- Asking the Sun for its hostid nicely
- Compiling PostScript in reverse Polish
- Persuading the phosphor
- Paging in the good parts first

The lines are data, per machine and per snapshot, so a snapshot of SimCity can reticulate and
one of Garnet can constrain its formulas.

Every snapshot names the sha1 of the disk it was made on, so a relaid disk means remaking the
snapshots, as any `finish` does now. A relaid disk is a good point to add many more programs:
the cost of carrying them is the size of the image on the server, not anyone's download.

