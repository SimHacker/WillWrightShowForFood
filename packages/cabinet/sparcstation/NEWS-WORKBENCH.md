# The NeWS workbench: Don's SunOS 4.1 programming environment

One public disk for the emulated SPARCstation ([SPARCSTATION.md](../SPARCSTATION.md)), beside the
plain SunOS 4.1.3 and Solaris 2.1 installs. The NeWS 1.1 server source is the only piece that
stays off it:

- **The public disk:** SunOS 4.1.4 with NeMACS, the NeWS 1.1 SPARC runtime, OpenWindows 2.0
  and OpenWindows 3.0, Don's NeWS extensions (pie menus, tab windows), PSIBER, the HyperLook
  runtimes back to GoodNeWS, HyperTIES and Sun Forth. People can run and build against NeWS.
  The NeWS 1.1 server source stays off this disk.
- **The server source**, private: `SUN/src` from `~/GroundUp/Code/NeWS/NeWS`, kept so the
  NeWS 1.1 server can be rebuilt, and never copied onto the public disk.

Everything people run in the page comes from SunOS: 4.1.4 runs OpenWindows 3.0, so the NeWS
programs need no Solaris. The Solaris 2.1 cartridge stays as it is, for people to play with; no
NeWS development system is built on it.

Status: SunOS 4.1.4 is installed. `disks/sunos414.hd` boots multi-user
(`SunOS ss1 4.1.4 2 sun4c`, GENERIC built 14 October 1994), with OpenWindows 3's `xnews`
(26 September 1991, the same file as 4.1.3's) and `cc`. `/` has 3 MB used, `/usr` 147 MB,
`/home` is empty. `disks/sunos414-installed.hd` is an APFS clone of it before the startup
change below. Not yet: OpenWindows 2.0.

`/usr/NeWS` is the NeWS 1.1 SPARC runtime from `~/GroundUp/Code/NeWS/NeWS`,
without `SUN/src`. `news_server` runs `news_server.local` (30 August 1989);
`news_server-sparc` is the 10 February 1988 server. `cps`, `psh` and `libcps.a`
are the 1.1 SPARC ones. NeMACS is built and installed: sources in
`/usr/src/NeMACS`, `/usr/local/bin/emacs` is Unix Emacs V2.20 (11 September
1989), linked with OpenWindows 3's `libcps` before this runtime replaced it.
`pipechan.c` needed `<sys/fcntl.h>` for `O_NDELAY`. The clock is still
1 January 1970, and the NeMACS sources keep their 2026 dates, so `make`
rebuilds them.

OpenWindows comes up without the deskset. Started on the cgthree: a short console
`jet -C` at the top and a `jet` for a shell, no File Manager and no Help Viewer.
`/.openwin-init` and `/usr/openwin/lib/openwin-init` are `jet -C -r 4 -c 108` then
`jet -r 36 -c 84`. jet takes rows and columns and has no position flag, so olwm
cascades the shell over the lower part of the console. `/.cshrc` puts
`/usr/openwin/bin` first on the path: `/etc/openwin` is a directory, and with `/etc`
earlier in the path the command `openwin` is "permission denied". `/.user.ps`
autoloads the TNT pie menus and tab windows from `/usr/local/news/pie.ps` and `tab.ps`
(the `winit.ps` set). `/.startup.ps` makes `TabFrame` the default NeWS frame, from
`/usr/local/news/tabframe.ps`. The old `user.ps` debugger, journalling, net menu and
demos are not loaded.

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

Both disks are SunOS 4.1.4: the last of the line, with the fixes of the 4.1.3 updates. Its
`xnews` is the same file as 4.1.3's (sha1 `d8d027c0…`, built 26 September 1991), so what runs on
the 4.1.3 disk now runs the same there. It still has the sun4c kernel, adds sun4m, and bundles
`cc`. The 4.1.3 disk stays as it is, for the snapshots already published.

| Software | Runs on | Says who |
|---|---|---|
| GoodNeWS 1.2 (1989) | NeWS 1.1 | its README: "GoodNeWS now runs under the original NeWS1.1 environment"; 1.1 "worked OK on SPARC" |
| PSIBER | NeWS 1.1 | Don; it does not run on OpenWindows 3 |
| UniPress Emacs 2.20 NeWS interface (August 1989) | NeWS 1.1, and SGI's 4Sight | `emacs.ps` history, 21 August 1988; `tntmacs.ps` and `litntmacs.ps` are the later TNT and lite versions |
| Tab windows | `tabwin.ps`: NeWS 1.1's `DefaultWindow`. `tab.ps`: the NDE `TabFrame` of OpenWindows (May 1989) | the files, in `~/GroundUp/git/PieMenus/NeWS/` |
| HyperNeWS 1.4 (1990) | OpenWindows 2.0 | the distribution |
| HyperLook 1.5 runtime (July 1992) | OpenWindows 3.0, or 2.0 with Sun's TNT 2.0 | its `INSTALL`: "If you are using OpenWindows 2.0 you must obtain TNT 2.0 from Sun or upgrade to OpenWindows 3.0" |
| SimCity, HyperLook Edition (1992) | SunOS 4.1 and OpenWindows 3.0 | its `README` |

So the lineage needs all three servers: GoodNeWS and PSIBER on NeWS 1.1, HyperNeWS 1.4 on
OpenWindows 2.0, HyperLook 1.5 and SimCity on OpenWindows 3.0. They can share one SunOS 4.1.4
disk: NeWS 1.1 in `/usr/NeWS`, OpenWindows 2.0 in `/usr/openwin2` (its `openwin` script takes
`OPENWINHOME`), OpenWindows 3.0 in `/usr/openwin`. Each takes `/dev/fb`, so one runs at a time.
If OpenWindows 2.0 misbehaves on 4.1.4, the SunOS 4.1.1 CD below has a sun4c kernel, so a 4.1.1
disk is the fallback.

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
| `01_700-2825-10.tap` | **XView**: 1,594 entries, `lib/libxvin`, `lib/libxvol`, `clients/olwm`, examples, BDF fonts | 12,650,548 | `c76c50ddd9601cca22f970f79c5acc4d869a5c69` |
| `01_700-2826-10.tap` | **OLIT**: 602 entries, `usr.lib/libXol`, `usr.lib/libXt`, and 222 files under `usr.bin/xnews` | 4,651,596 | `16afc75b1f235861a5fbd8a646e41c0556df2f6c` |

`src2824/file01` is the X11/NeWS tar, split out of the tape. It is the source of the OpenWindows
2.0 `xnews` on the 4.1.1 CD (27 June 1990), so the workbench can rebuild that server, read it
beside NeWS 1.1's, and instrument it as an oracle for Noticias. Like the NeWS 1.1 source, it
stays on the private disk. `01_700-2737-10_tape1.tap` is another copy of SunOS 4.1 PSR A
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

## Getting files in and out

In: an ISO 9660 image on the CD-ROM target (SCSI 6), `mount -r -t hsfs /dev/sr0 /cdrom`, as
SimCity went in. MAME has the CD-ROM (`sunconsole.py serve --cdrom`); the emulator in
`src/sparc/` has only the disk on target 3, so installs run on MAME and the disk then boots in
the emulator. The workbench's sources come from git on the Mac, packed into one ISO per round.

Out: the reverse-engineering has to come back to git. A second raw disk on target 1: `tar cf
/dev/rsd1c ...` on the machine, `bsdtar -xf` on the image on the Mac. The emulator needs a second
`ScsiDisk` for that (and a CD-ROM target, to stop depending on MAME for installs).

Later: the LANCE to a host-side TCP/IP stack, as [the HyperLook repo's
MACHINE-ROOM.md](https://github.com/SimHacker/hyperlook/blob/main/MACHINE-ROOM.md) plans for
NeWS clients, so the machine can mount the Mac's checkout over NFS and NeMACS edits the git
tree directly.

## Order of work

1. **Done: SunOS 4.1.4.** The CD's own miniroot cannot do it. Its `newfs`, `ls` and `/bin/echo`
   die with a bus error or a memory fault under this MAME, while `tar`, `cp`, `cat` and `mkfs -N`
   run; the ones that die are the dynamically linked NMAGIC (`0410`) binaries, and `mkfs` dies
   when it actually writes. So the disk was built from the SunOS 4.1.3 system instead: the 4.1.4
   disk on SCSI target 1 (`sd1`), `newfs` of `a`, `g` and `h` there (SUN2.1G, which is format
   type 13 on the 4.1.4 CD and type 12 on the 4.1.3 one), the CD mounted `hsfs`, and the tars
   unpacked onto it. `installboot` wrote the 4.1.4 boot block. `fstab`, `hosts` and
   `hostname.le0` are the 4.1.3 ones (`ss1`, `192.168.60.2`). `ttya` is off: with no frame
   buffer the console is ttya, and a getty on both splits every keystroke. (The word `secure` on
   that line lost its last letter in the edit; it is off, so nothing reads it.)
   Next: OpenWindows 2.0 from the 4.1.1 CD into `/usr/openwin2`, and a login choice of window
   system. Check `xnews` 2.0 starts on the bwtwo and the cgthree.
2. **Done against OpenWindows 3:** NeMACS from `~/GroundUp/git/NeMACS`, in `/usr/src/NeMACS`,
   `sh einstall` with the NeWS driver linked to OpenWindows 3's `cps` and `libcps` through
   `/usr/NeWS`. The `O_NDELAY` fix is in the NeMACS repo. Still to do: build it again against
   NeWS 1.1 when that server is in `/usr/NeWS`, and load Don's `emacs.ps` at startup.
3. **Done:** NeWS 1.1 SPARC runtime from `~/GroundUp/Code/NeWS/NeWS` is in `/usr/NeWS`,
   without `SUN/src`. `news_server` is Don's August 1989 SPARC build. The server source
   stays on the Mac.
4. GoodNeWS 1.2 and PSIBER on NeWS 1.1; the C parts of GoodNeWS rebuilt for SPARC.
5. HyperNeWS 1.4 on OpenWindows 2.0; HyperLook 1.5 and SimCity on OpenWindows 3.0, as now;
   HyperNeWS 3.0 and PdB 2.1.1 for the steps between.
6. Sun Forth for SPARC, then HyperTIES rebuilt: `make` in the `ties` tree, the space telescope
   demo (`br newdb`) and the documentation (`ff doc`).
7. Publish this disk: NeMACS, the NeWS 1.1 runtime, and the rest of the NeWS software, with no
   NeWS 1.1 server source. Catalog entry and snapshots, as with `simcity-hyperlook.zip`.

## Risks

- NeWS 1.1 knows keyboards up to the Type 3 (`sun0_keys.ps` to `sun3_keys.ps`); the SS1 has a
  Type 4 or 5, and the emulator answers as a Type 5. A `sun4_keys.ps` may be needed, unless Don's
  SPARC build already has one.
- A NeWS 1.1 server built on SunOS 4.0 with static `libpixrect` may not know the cgthree; the
  bwtwo is the safe first screen.
- OpenWindows 2.0 was built for 4.1.1. On 4.1.4 the shared libraries should do, but that is to be
  checked.
- Anything shipped as Sun-3 binaries (GoodNeWS, HyperTIES, the 68k Forth dictionary) has to be
  rebuilt, and the Forth dictionaries depend on finding Sun Forth for SPARC.

↑ [SPARCSTATION.md](../SPARCSTATION.md) · [README.md](README.md)
