# The NeWS workbench: Don's SunOS 4.1 programming environment

Two disks for the emulated SPARCstation ([SPARCSTATION.md](../SPARCSTATION.md)), beside the plain
SunOS 4.1.3 and Solaris 2.1 installs:

- **The workbench**, private: SunOS 4.1.3 with three window systems on one disk, NeWS 1.1,
  OpenWindows 2.0 and OpenWindows 3.0, chosen at login, plus UniPress Emacs 2.20 with its NeWS
  interface, Don's NeWS extensions (pie menus, tab windows), PSIBER, every version of HyperLook
  back to GoodNeWS, HyperTIES and Mitch Bradley's Sun Forth for SPARC, with their sources, the
  compilers and `cps`. The place to rebuild, recreate and reverse-engineer all of it. It holds
  the NeWS 1.1 server source, so it never goes to the packs.
- **The OpenWindows 3 runtime**, public: SunOS 4.1.3 and OpenWindows 3.0 with runtime versions
  of what runs best there: the HyperLook 1.5 runtime, SimCity, the HyperLook stacks, Don's TNT
  tab frames and pie menus. No sources.

Status: planned. The media below are downloaded and checked; nothing is installed yet.

## Which system runs what

OpenWindows 3.0 runs on SunOS 4: it is the OpenWindows of SunOS 4.1.3 (Solaris 1.1), the one
already running on the emulated SS1. SunOS 4.1.1 and 4.1.2 (Solaris 1.0) came with OpenWindows
2.0. Solaris 2.x has 3.1 and later.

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
OpenWindows 2.0, HyperLook 1.5 and SimCity on OpenWindows 3.0. They can share one SunOS 4.1.3
disk: NeWS 1.1 in `/usr/NeWS`, OpenWindows 2.0 in `/usr/openwin2` (its `openwin` script takes
`OPENWINHOME`), OpenWindows 3.0 in `/usr/openwin`. Each takes `/dev/fb`, so one runs at a time.
If OpenWindows 2.0 misbehaves on 4.1.3, the SunOS 4.1.1 CD below has a sun4c kernel, so a 4.1.1
disk is the fallback.

## Media

In `~/GroundUp/git/sparcstation/dl/bitsavers/`, from Bitsavers' Sun directories (the mirror at
`archive.decromancer.ca/bitsavers.org/bits/Sun/`, since bitsavers.org refuses scripted
requests). Not yet in `sparc-fetch.sh`.

| File | What | Bytes | sha1 |
|---|---|---|---|
| `SunOS_4.1.1_1991.zip` (`CD/`) | the SunOS 4.1.1 CD, `SunOS_4.1.1.iso` (360,423,424 bytes, sha1 `2baa1bb97e67d80b4c95e6f05ebd8af7505ea13c`), with photos of the case and disc. Sun-3 and Sun-4 executables, kernels for sun3, sun3x, sun4 and sun4c, and OpenWindows 2.0: `OPENWINDOWS_USERS` (2,402 entries, `xnews` of 27 June 1990), `_DEMO`, `_FONTS`, `_PROGRAMMERS` | 115,929,420 | not recorded; the ISO's is |
| `700-1603-10_NeWS_1.1.tar` (`sunDistributionTapes/`) | the NeWS 1.1 distribution tape, February 1988: `lib/NeWS/*.ps`, `libcps.a`, `cps`, `psh`, `psterm`, `nterm`, fonts. The servers are `news_server-mc68010` and `-mc68020`: Sun-2 and Sun-3 only | 16,386,048 | `0981442d455999dea063668e8c1843040cedf932` |
| `700-1603-10_NeWS_1.1.jpg` | its label | 165,011 | `1e4521fe1e0c60d9382b5724773cfbccef3e3b95` |
| `02_4.1.1_S4_tape2.tap` (`sunDistributionTapes/`) | SunOS 4.1.1 Sun-4, volume 2 (700-2721-10, 14 October 1990), in SIMH tape format: only `OpenWindows_Programmers` and the optional categories. Volume 1, with `OpenWindows_Users`, is not on Bitsavers; the CD has it | 16,623,388 | `2e17bf462278a61c822198af178e9fd4d5ef64ae` |

Also on Bitsavers, not fetched: `01_700-2824-10.tap`, the OpenWindows 2 X11/NeWS **source**
tape (42.6 MiB), and `01_700-2825-10.tap` and `01_700-2826-10.tap`, the XView and OLIT sources.
`01_700-2737-10_tape1.tap` is another copy of SunOS 4.1 PSR A (700-2537-10), with no
OpenWindows.

Already on the Mac:

| What | Where | Note |
|---|---|---|
| SunOS 4.1.3 CD | `dl/SunOS-4.1.3-SPARC.iso` | its `USR` category has `cc`, `as`, `ld`, `make`, `cpp`, `ccom` and `libpixrect`; `OPENWINDOWS_PROGRAMMERS` has `libcps.a`, `libwire.a` and the NeWS headers. The installed disk has both, so things build on the machine itself |
| UniPress Emacs 2.20 source | `~/GroundUp/Code/UniPress-C-macs-and-EMACS-V2.20/` | `sh einstall`; the NeWS driver and `maclib/D.term/NeWS.ml` |
| Don's NeWS code | `~/GroundUp/git/PieMenus/NeWS/` (236 files) | pie menus, `tabwin.ps`, `tab.ps`, `emacs.ps`, `tntmacs.ps`, `litntmacs.ps`, PSIBER (`cyber*.tgz`), `forth.ps` |
| The NeWS tape Don kept at UMD | `~/GroundUp/git/lloooomm-imports/news-tape/` | applications, utilities (`piemenus`, `cyber`, `distillery`, ...), documents (`psiber`), fixes (`goodnews`, `xnews`) |
| NeWS 1.1 PostScript, PSIBER | `~/GroundUp/git/noticias/news-1.1/`, `noticias/psiber/` | the same `lib/NeWS` files as the tape |
| GoodNeWS 1.2, HyperNeWS 1.4, HyperNeWS 3.0, HyperLook 1.5, PdB 2.1 | `~/GroundUp/git/hyperlook/` | GoodNeWS's binaries are Sun-3; PdB 2.1.1 has sun4 binaries |
| SimCity and the HyperLook runtime | `dl/hyperlook-simcity/`, `dl/simcity-hyperlook.iso` | installed and running on `sunos413.hd` |
| HyperTIES for NeWS (`cties`) | `~/GroundUp/git/lloooomm-imports/ties/` | C, `fmt.cps`, Forth (`fmt.f`, `clink.f`, `cload.f`, ...), PostScript (`piemenu.ps`, `tiemacs.ps`, `win.ps`), MLisp (`ties.ml`), the Forth `wrapper.c`, databases (`newdb`, `doc`). Its binaries (`forth`, `f.out`, the `.o` files) are Sun-3 (mc68020), and `fmt.exe` is a saved 68k Forth dictionary |

## Missing

- **NeWS 1.1 for SPARC.** The Bitsavers tape is 68k only. Don keeps a private disk image with the
  NeWS 1.1 source and a SPARC build; where it is, and which server is "the best NeWS 1.1", is the
  first thing to settle. Rebuilt on the machine, it links SunOS 4.1.3's `libpixrect`, which knows
  the SS1's cgthree.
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
NeWS clients, so the machine can mount the Mac's checkout over NFS and UniPress Emacs edits the
git tree directly.

## Order of work

1. OpenWindows 2.0 from the 4.1.1 CD into `/usr/openwin2` on a clone of `sunos413-installed.hd`,
   and a login choice of window system. Check `xnews` 2.0 starts on the bwtwo and the cgthree.
2. UniPress Emacs 2.20: `einstall` with the NeWS driver, under OpenWindows 3's NeWS first (its
   `cps` and `libcps`), then NeWS 1.1. Don's `emacs.ps`, tab windows and pie menus loaded at
   startup.
3. NeWS 1.1 from Don's private image into `/usr/NeWS`, rebuilt on the machine; its source in
   `/usr/src/NeWS`, which is why the workbench stays private.
4. GoodNeWS 1.2 and PSIBER on NeWS 1.1; the C parts of GoodNeWS rebuilt for SPARC.
5. HyperNeWS 1.4 on OpenWindows 2.0; HyperLook 1.5 and SimCity on OpenWindows 3.0, as now;
   HyperNeWS 3.0 and PdB 2.1.1 for the steps between.
6. Sun Forth for SPARC, then HyperTIES rebuilt: `make` in the `ties` tree, the space telescope
   demo (`br newdb`) and the documentation (`ff doc`).
7. The OpenWindows 3 runtime disk, from the plain install plus the runtime pieces, uploaded with
   the other packs and given a catalog entry and snapshots like `simcity-hyperlook.zip`.

## Risks

- NeWS 1.1 knows keyboards up to the Type 3 (`sun0_keys.ps` to `sun3_keys.ps`); the SS1 has a
  Type 4 or 5, and the emulator answers as a Type 5. A `sun4_keys.ps` may be needed, unless Don's
  SPARC build already has one.
- A NeWS 1.1 server built on SunOS 4.0 with static `libpixrect` may not know the cgthree; the
  bwtwo is the safe first screen.
- OpenWindows 2.0 was built for 4.1.1. On 4.1.3 the shared libraries should do, but that is to be
  checked.
- Anything shipped as Sun-3 binaries (GoodNeWS, HyperTIES, the 68k Forth dictionary) has to be
  rebuilt, and the Forth dictionaries depend on finding Sun Forth for SPARC.

↑ [SPARCSTATION.md](../SPARCSTATION.md) · [README.md](README.md)
