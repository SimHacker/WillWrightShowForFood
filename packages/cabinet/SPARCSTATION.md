# SPARCstation: a sun4c in the cabinet

A plan for emulating Don's SPARCstation 2 in the browser, in TypeScript: the SS2's own boot PROM,
SunOS 4.1.3 with OpenWindows 3 and its X11/NeWS server, and Solaris 2.2 with OpenWindows 3.2.
The first build is a hand-written interpreter tuned for V8. The Korz rungs come after it, checked
against it, as for the PDP-7, the Apple ][ and the KA10.

Status: the SPARCstation 1 and 2 run in Node and in the page. The one most people use is the NeWS
workstation, a SPARCstation 2 with 64 MB on SunOS 4.1.4 (sparcstation/NEWS-WORKBENCH.md). Below,
how it got here: the SPARCstation 1 from its boot PROM to SunOS 4.1.3 and Solaris 2.1
multi-user, on the serial console or on a bwtwo or cgthree with a Type 5 keyboard and a
mouse, and OpenWindows runs on both: 3 on SunOS 4.1.3 in monochrome and color, 3.1 on
Solaris 2.1 in color. The same machine runs in a page of the dev server and on the live site,
where both systems boot and start OpenWindows from the page's keyboard and mouse, and a saved
desktop opens with the boot already done. The disks, PROMs, NVRAM and snapshots are served at
`/packs/sparc/`, and the page keeps what it has fetched.
[Where it stands](#where-it-stands) has the details.

## Where it stands

The emulator is in [src/sparc/](src/sparc/) and runs from
[scripts/sparc-prom.mjs](scripts/sparc-prom.mjs), with `ttya` on the terminal. The model is
MAME's `sun4_60`: the SS1's PROM (`ss1v29.rom`, 2.9), 16 MB, and the disk images MAME boots,
read through a file descriptor. Writes to the disk stay in memory unless `--hd-write` is given.

- **`cpu.ts`**: the SPARC V7 integer unit with 7 windows (8 for the SS2), traps, annulled delay
  slots, and the FPU in single and double precision with deferred exceptions and its queue.
  Extended precision traps as unimplemented. It is a plain switch: the software TLB, the
  register-number maps in locals and the lazy condition codes of
  [the interpreter rules](#the-interpreter-written-for-v8) are not done.
- **`disasm.ts`**: Sun syntax with the synthetic instructions.
- **`sun4c.ts`**: the MMU (contexts, segment map, PMEGs, the boot state that fetches from the
  PROM, the synchronous and asynchronous error registers), RAM in sets, the counter-timers, the
  interrupt register, the M48T02 clock and NVRAM, auxio, and the DMA engine for the ESP, each
  after MAME's `sun4.cpp` and `sun4c_mmu.cpp`.
- **`z8530.ts`**: the two SCCs. **`i82072.ts`**: the floppy controller, with an empty drive.
- **`esp.ts`** and **`scsi.ts`**: the NCR 53C90 with MAME's registers, sequence steps and
  interrupt status, and a disk that answers as MAME's `nscsi` hard disk does, down to its
  geometry guess for a raw image and its INQUIRY bytes.
- **`am7990.ts`**: the LANCE, with its rings in memory through DVMA. `Sun4c.plug` connects the
  frames it sends to the cabinet's adapter ([`src/net/adapter.ts`](src/net/adapter.ts),
  [VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md)), and `receiveFrame` hands it frames back once they
  have crossed the wire at 10 Mbit/s. The adapter is the router at `192.168.60.1` and a 1:1 NAT
  to the switch ([`src/net/switch.ts`](src/net/switch.ts)), which routes between machines in the
  browser; two SPARCstations reach each other and `ping m1`.
- **`sbus.ts`** and **`bwtwo.ts`**: the three SBus slots at `0x0a000000` in type 1 space (an
  empty one times out) and the bwtwo, after MAME's `bwtwo.cpp`: its FCode PROM (`525-1081-01`,
  from MAME's `bwtwo.zip` in the work directory), 1 MB of video memory, and the video control
  block at `0x400010`, with control, status and the 72 Hz retrace interrupt on SBus level 5
  (processor level 7) as Don's cgthree patch for MAME has them. MAME leaves the bwtwo's
  registers unimplemented. Every video memory write marks its row, for the display to come.
- **`cgthree.ts`**, **`bt458.ts`** and **`fbc.ts`**: the cgthree after MAME's `cgthree.cpp`
  with Don's patch: its FCode PROM (`501-1415`, from `cgthree.zip`), the Bt458 color map at
  `0x400000` taking a word's bytes most significant first, the same video control block as the
  bwtwo (`fbc.ts`, shared) at 66 Hz, and a byte a pixel at `0x800000` and `0xbff800`.
- **`sunkbd.ts`**: the Type 5 keyboard and the mouse on the keyboard SCC at 1200 baud, after
  MAME's HLE devices: the self-test response `ff 04 7f`, the layout response `fe 21`, LEDs, make
  and break codes, and the mouse's five-byte packets. SunOS 4.1.3 under OpenWindows moves the
  cursor by a packet's first pair of deltas and ignores the second, so all the motion goes in the
  first pair, at most 127 pixels a packet, and a button change goes in a packet of its own. It
  maps `KeyboardEvent.code` names and characters to Type 5 scan codes.

What it does:

- **The PROM**: the banner, memory test and auto-boot, as in MAME. A BREAK on `ttya` during
  "Initializing Memory" stops at the `>` monitor; `n` gives the Forth `ok` prompt, where
  `banner`, `printenv` and `probe-scsi` work.
- **SunOS 4.1.3** (GENERIC) from `disks/sunos413.hd`: the PROM loads `vmunix` from `sd3`, the
  kernel probes the same devices with the same messages as MAME's console log, checks the file
  systems, and comes up multi-user to `ss1 login:` after about 140 emulated seconds, the
  PROM's memory test and the first boot's `fsck` and reboot included. The emulator runs 5 to 6
  times as fast as a real SS1 on an M4 Max, so that is about 25 seconds.
  Booted single-user (`b -s` at the `>` monitor), the shell runs `uname -a` (`SunOS ss1 4.1.3
  3 sun4c`, as on MAME), `df` and `ls /usr/openwin/bin`. Multi-user, every prompt comes out
  twice and typed characters are split between two readers, because the image's `/etc/ttytab`
  has both `console` and `ttya` on (Don turned `ttya` on in MAME), and they are the same port.
- **Solaris 2.1** (SunOS 5.1) from `solaris21/disks/solaris21.hd`, with 32 MB (`--ram 32`) and
  that machine's NVRAM, as MAME runs it: the same messages as the last boot in MAME's console
  log, apart from a "TOD clock not initialized" warning, up to `sol21 console login:` after
  about 200 emulated seconds (about 56 seconds). `root` logs in with no password; `uname -a`
  gives `SunOS sol21 5.1 Generic sun4c sparc`, and `df -k`, `ps -e` and
  `ls /usr/openwin/bin` (161 programs) run. Only `lo0` comes up, because the install has no
  `/etc/hostname.le0`; `ifconfig le0 plumb` and `ifconfig le0 10.0.2.15 up` bring up the LANCE.
  `init 0` shuts down to the PROM's `ok`.
  ```sh
  S=~/GroundUp/git/sparcstation/solaris21
  node scripts/sparc-prom.mjs --ram 32 --seconds 300 --hd $S/disks/solaris21.hd \
    --nvram $S/nvram/sun4_60/timekpr --when "login: " "root\r" --when "# " "uname -a\r"
  ```
  Solaris needed nothing beyond what SunOS 4.1.3 needed.
- **The screen, the keyboard and the mouse** (`--fb bwtwo --kbd`): the PROM finds the
  keyboard ("SPARCstation 1, Keyboard Present"), draws its console with the Sun logo on the
  bwtwo, and takes typing at the `>` monitor and the `ok` prompt. SunOS 4.1.3 probes
  `bwtwo0 at SBus slot 1 0x0 pri 7`, keeps its console on the screen and comes up to
  `ss1 login:` there, where `root` logs in. The screen console has its own getty, so the double
  prompts of `ttya` do not arise.

  ![SunOS 4.1.3 booting on the bwtwo](sparcstation/sunos413-bwtwo-boot.png)

  `/usr/openwin/bin/openwin` starts OpenWindows 3 (`xnews`) with the console `cmdtool`, File
  Manager and the Help Viewer, up within 70 emulated seconds. Moved by the emulated mouse onto
  Help Viewer's Next Page button and clicked, it turns to page 2 of 45:

  ![OpenWindows 3 on the bwtwo, after a click on Next Page](sparcstation/openwin3-bwtwo.png)

  The window system accelerates the pointer by 2 even at a pixel every 8 ms, so a scripted
  move lands at twice its distance; `xset m 1 1` turns that off. The harness takes
  `--keys-at S TEXT` (with `{stop-a}` and `{KeyName}`), `--mouse-at S DX DY`,
  `--mouse-fast-at`, `--click-at S BUTTON`, and writes the screen as a PNG with `--png-at S
  FILE` and `--png FILE`:
  ```sh
  node scripts/sparc-prom.mjs --seconds 280 --fb bwtwo --kbd --keys-at 165 "root\r" \
    --keys-at 172 "(sleep 50; /usr/openwin/bin/xset -display unix:0 m 1 1) & /usr/openwin/bin/openwin\r" \
    --mouse-fast-at 250 -1500 -1000 --mouse-at 255 1091 88 --click-at 266 0 --png /tmp/ow.png
  ```

- **Color** (`--fb cgthree`): the PROM's logo comes out purple, and both systems run
  OpenWindows in color. Solaris 2.1 needs the cgthree: Don installed it in MAME with one, so
  its `/dev/fb` is `/devices/sbus@1,f8000000/cgthree@1,0:cgthree0`, and on the bwtwo `xnews`
  exits with "Incorrect command line argument" (a reconfiguration boot, `reboot -- -r`, starts
  rebuilding `/devices` for the bwtwo). On the cgthree, `/usr/openwin/bin/openwin` brings up
  OpenWindows 3.1 with File Manager V3.1 and Help Viewer 1.1 within 70 emulated seconds:

  ![Solaris 2.1 with OpenWindows 3.1 on the cgthree](sparcstation/solaris21-openwin-cgthree.png)

  SunOS 4.1.3 on the same card:

  ![SunOS 4.1.3 with OpenWindows 3 on the cgthree](sparcstation/sunos413-openwin-cgthree.png)

- **The page** ([In the page](#in-the-page)): the Machine Room's Operating Systems folder has
  SunOS 4.1.3 on the cgthree, SunOS 4.1.3 on the bwtwo and Solaris 2.1, from
  the catalog's SPARCstation rooms ([machine-room/](machine-room/), inheriting machines/sparcstation, whose hub keeps the pattern every entry follows). `/packs/sparc/` is the disks, PROMs,
  NVRAM and snapshots. The dev server (`npm run dev` in `apps/ties`) serves them from the work
  directory (`SPARC_WORK`, by default `~/GroundUp/git/sparcstation`). The live site serves the
  same paths from the data disk (`bash packages/cabinet/scripts/sparc-packs-upload.sh`).
  `/machine/systems/sunos-4-1-3`
  boots SunOS to `ss1 login:` on the screen, running about 2.2 times as fast as an SS1 in
  Cursor's browser on an M4 Max, against 5 to 6 in Node. Typing `root` and
  `/usr/openwin/bin/openwin` on the page's keyboard brings up OpenWindows 3 about 45 seconds
  later. With the screen focused, moving onto Help Viewer's Next Page and clicking turns it to
  page 2 of 45. The boot reads about 90 MB of the 2 GB image.
  `/machine/systems/solaris-2-1` comes up to `sol21 console login:` in about 70 seconds, and
  OpenWindows 3.1 starts the same way, with 29 MB of the image read by then.

  ![The page, with SunOS 4.1.3 and OpenWindows 3 on the cgthree](sparcstation/page-sunos413-openwin.png)

- **Snapshots** ([src/sparc/snapshot.ts](src/sparc/snapshot.ts)): the machine's state in the cabinet's
  layout, `SNAPSHOT.yml` plus the RAM, the maps, the devices, the frame buffer and the disk
  blocks written since the image. The PROM and the disk image stay where they are. The harness
  writes one with `--save FILE` and resumes it with `--load FILE`. A snapshot taken 30 emulated
  seconds into a SunOS boot, during `fsck`, and run on to 40 seconds reaches the same PC, nPC,
  PSR, TBR and trap as a machine that ran those 40 seconds straight through. An entry with
  `runs.snapshot` set to a zip under `snaps/` in the work directory opens the page at that
  moment instead of at the PROM. The zip is not in this repo.
  A snapshot saved in the page's Snapshots node is kept in the browser and listed in the
  catalog's tree under the entry it was saved from (`entry:` in its `SNAPSHOT.yml`), wherever
  that entry appears; one saved before snapshots recorded their entry goes under the first
  entry with its cartridge that boots rather than resumes. Its link is the entry's address with
  `?snapshot=<slug>`: the page boots without the entry's own snapshot and loads the saved one
  as soon as the machine is running. The KA10, Apple ][+ and PDP-7 pages load one the same way.
  `?snapshot=sha1:<hash>` opens a shared one in any browser: `scripts/snapshot-share.mjs` uploads a
  downloaded zip and prints its link, and `apps/ties/scripts/snapshot-share-check.mjs` checks it.
  `apps/ties/scripts/snapshot-tree-check.mjs` saves one from OpenBoot and runs it from the tree.

Not built: the GX, the network beyond
the chip, Solaris 2.2 (the disk has 2.1), and the comparison against Unicorn.js and MAME traces that step 1 of the [order of work](#order-of-work)
calls for. So far the CPU is checked by the unit tests in `src/sparc/sparc.test.ts` and by
booting.

Two things found on the way, both differences from MAME:

- The SunOS floppy driver tells an 82072 from an 82077 by reading offset 2, which on the 82072
  mirrors the main status register (it decodes only A0) and reads `0x80`. MAME's `sun4.cpp`
  returns 0 at offsets 2 to 7 on the SS1; reading 0, the kernel takes the 82077 path, polls a
  status register that is not there and prints `fdc: no RQM`. MAME's console log does not show
  that line, which is not explained yet. The emulator mirrors the two registers across all
  eight offsets.
- A reset through the system enable register lands in the middle of a store. Taken at once, the
  store then finishes by advancing the new PC, and the PROM's first instruction is skipped; the
  reset waits for the next instruction boundary, as MAME's reset line does.

## What it should run

- **The boot PROM to `ok`.** The SS2's PROM is OpenBoot 2.x, Mitch Bradley's Forth, and the SBus
  cards carry FCode, tokenized Forth, in their own PROMs. MAME lists two SS2 PROMs, `525-1107-06`
  (version 2.2) and `ss2-29.rom` (version 2.9); TME's SS2 runs revision 2.9.
- **SunOS 4.1.3** from a disk image, then **OpenWindows 3**: the `xnews` server, which speaks X11
  and NeWS, with NeWS clients such as `psh`. The SS2 is supported from SunOS 4.1.1 on.
- **Solaris 2.2** (SunOS 5.2, SVR4) with OpenWindows 3.2. It is the last Solaris with X11/NeWS.
  SunSoft announced in February 1993 that "the last release of Solaris featuring X11/NeWS and TNT
  will ship in mid 1993", and Solaris 2.3 (November 1993) shipped OpenWindows 3.3, an X11R5 server
  with Display PostScript in place of NeWS.
- **The NeWS workstation**: SunOS 4.1.4 with NeWS 1.1, OpenWindows 2.0 and 3.0, NeMACS, Don's
  NeWS extensions, PSIBER, HyperLook back to GoodNeWS, both SimCitys and HyperTIES (Sun Forth is
  still missing), and a public source disk on SCSI target 1, mounted on `/src`. Sun's NeWS 1.1
  server source and the X11/NeWS tape stay on a private disk.
  [sparcstation/NEWS-WORKBENCH.md](sparcstation/NEWS-WORKBENCH.md) has the build, the plan and
  the media.
- **Self 4.0** on the NeWS workstation, under OpenWindows on the cgthree, with its VM and world
  sources on the source disk and gcc 2.7.2.3, libg++ 2.7.2 and GNU make 3.79.1, built on the
  machine with Sun's `cc`, to rebuild the VM. [guides/sparc-self.md](guides/sparc-self.md) is
  the guide: why Self matters, and Self compiling to SPARC, the emulator to JavaScript and V8 to
  native code. Self 2.0.1 and 3.0 were FTP-only and are not in the Internet Archive.

## The early SPARCstations are one machine with different numbers

Speed is the biggest difference, and it is not the only one. All the early desktop SPARCstations
are sun4c: a SPARC V7 integer unit, the Sun-4c MMU, a 64 KB write-through virtually indexed
cache, SBus slots, and the same set of on-board devices. Different models put different chips
and sizes behind that architecture:

| | SPARCstation 1 (4/60) | SPARCstation 1+ (4/65) | SPARCstation 2 (4/75) |
|---|---|---|---|
| Code name | Campus | Campus B | Calvin |
| Integer unit | Fujitsu MB86901A or LSI L64801 | LSI L64801 | Cypress CY7C601 |
| FPU | Weitek 3170 | Weitek 3172 | TI TMS390C602A |
| Clock | 20 MHz | 25 MHz | 40 MHz |
| Register windows | 7 | 7 | 8 |
| MMU contexts | 8 | 8 | 16 |
| PMEGs (page map entry groups) | 128, mapping 32 MB | 128, mapping 32 MB | 256, mapping 64 MB |
| Cache line | 16 bytes | 16 bytes | 32 bytes |
| Memory | 64 MB | 64 MB | 64 MB on the board, 128 MB with the expansion card |
| Speed | 12.5 MIPS | 15.8 MIPS | 28.5 MIPS |
| First SunOS | 4.0.3c | 4.0.3c | 4.1.1 |

The model rows come from the hardware notes at the top of MAME's
[sun4.cpp](https://github.com/mamedev/mame/blob/mame0289/src/mame/sun/sun4.cpp), and MAME's SS2
configuration sets 16 contexts, 256 PMEGs and 32-byte lines. The window counts are from the chip
manuals: "with 7 windows and eight global registers, the MB86901 has a total of 120 working
registers" (Fujitsu, 1988), and "the CY7C601 contains 8 windows (a total of 136 registers)"
(Cypress, 1988). The PMEG counts are from a November 1990
[sun-managers summary](https://sunmanagers.org/1990/0253.html): each PMEG holds 64 entries of 4 KB
pages, so it maps 256 KB of one segment. The SS1+ also has an improved SCSI controller. The IPC, IPX, SLC and ELC are the
same architecture in other boxes, two of them with a frame buffer on the board.

The software sees few of these differences. The boot PROM and the IDPROM tell the kernel which
model it is on, and a kernel can count the register windows and size the MMU at boot. So one
emulator covers the family, with the model as a parameter: the window count, the context and PMEG
counts, the clock, the PROM, the IDPROM machine type and the slot count. In Korz the model is a
dimension, as the PDP-7, PDP-9 and PDP-15 are ([KORZ-MACHINES.md](KORZ-MACHINES.md#where-it-goes)).

SPARC V8 added integer multiply and divide. The sun4c chips are V7: they have `MULScc`, the
multiply step, and no `UMUL`, `SMUL`, `UDIV` or `SDIV`. The emulator implements V7 exactly, and
the V8 additions sit behind the model, so on a sun4c they trap as illegal instructions, as on the
real machine.

## Which SPARCstation to emulate

**An emulated SS1 is slower than an emulated SS2 on the same computer.** The host decides how many
instructions a second the emulator runs. The model decides how many of those instructions are
the kernel managing the machine instead of running programs, and the SS1 makes the kernel do
more of that:

- **PMEGs.** The Sun-4c MMU keeps every page table in static RAM on the board. 128 PMEGs map at
  most 32 MB of virtual memory at once, and less in practice, because a PMEG maps only one
  256 KB segment and a process's text, data and stack each take their own. When the working set
  needs more, the kernel steals PMEGs and refills them on the next fault. Gordon Irlam measured
  it in July 1990 ([A Guide to Sun-4 Virtual Memory
  Performance](https://www.tuhs.org/Usenet/comp.sys.sun/1990-July/013390.html)): "Throughput on a
  Sparcstation drops substantially once the amount of active virtual memory exceeds 16M, and by
  the time it reaches 25M the machine can be running up to 10 times slower than normal." An
  OpenWindows desktop, with `xnews`, the window manager and the DeskSet tools, is that kind of
  working set. The SS2's 256 PMEGs double the limit.
- **Contexts.** With 8 contexts, a ninth active process makes the kernel take a context from
  another one and flush its mappings. The SS2 has 16.
- **Register windows.** Calls deeper than the windows trap to spill 16 registers to the stack,
  and returns trap to fill them. With 8 windows those traps come less often than with 7.
- **Memory.** 64 MB on the SS1, 128 MB on the SS2 with the expansion card.

Every program that runs on an SS1 runs on an SS2: they take the same SunOS releases from 4.1.1
on, the same Solaris releases and the same SBus cards. The emulated SS2 costs little beyond the
SS1, because the difference is the model parameters and the PROM.

**MAME's SS2.** MAME flags every Sun driver as not working; its testers say none of them "are
at state where anything can be guaranteed to work in all instances"
([MAME Testers 07753](https://mametesters.org/view.php?id=7753)). The SS1 is the one people
install SunOS on. The SS2's configuration differs from the SS1's only in the clock, the context
mask (16), the PMEG mask (256), the cache line (32 bytes) and the PROM, so what stops it is in
one of those or in what its PROM expects of the devices. No one has written down which.

**Ours boots SunOS on an SS2** (5 December 2026). `sparc-prom.mjs --model ss2 --ram 64` with
the SS2's OpenBoot 2.9 (`roms/sun4_300/ss2-29.rom`) and the NeWS workstation's disk: the PROM
tests and clears all 64 MB, `b sd()` boots, the kernel says `cpu = SUNW,Sun 4/75` and
`mem = 65536K`, and the console reaches `login:` at 170 emulated seconds, 19 s of wall time. The
IDPROM needed the SS2's machine type, 0x55; an SS1's NVRAM in an SS2 is rewritten for it.

The SS2's power-on self-tests check more of the board than the SS1's, and each difference is a
field of `Sun4cModel` in [sun4c.ts](src/sparc/sun4c.ts), so the SS1 keeps its old behaviour:

- `promWait`: cycles added to each boot PROM read, 39 on the SS2. The PROM times the level-14
  counter with a loop running from the PROM, and a PROM read that costs one cycle made the
  counter look too slow ("INTR (f3000000) Interrupt Level 14 Failure").
- `aerMask`, `aevaSignExtend` and `aedWritable`: which bits of the asynchronous error register
  stick (0x3f3 on the SS2, 0xb0 on the SS1), whether the error address register sign-extends a
  write, and whether the two error data registers keep what is written.
- `cacheDataSet`: a bit the SS1's cache data words always read as set, none on the SS2.
- `asyncErrorIrq`: a write timeout in type 1 space raises level 15, cleared when the interrupt
  register's enable bit is cleared.
- Parity, on every model: the memory error register's test bit makes writes store inverted
  parity, its check bit makes a read of such a word trap with the lane and address the PROM
  checks for.

- The cache, only while the PROM has it on in the boot state, which is its self-test, so it
  costs nothing once SunOS runs. The SS2's lines are 32 bytes and the SS1's 16. A read miss in a
  cacheable page fills the line and its tag (context, write and supervisor bits, valid, the
  address above the cache); a hit reads the line; a write goes through, into the line on a hit,
  and on a miss leaves it invalid; a page marked not cacheable leaves the cache alone. The
  flushes, ASIs 0xc to 0xe one line at a time and 5 to 7 a 4K block at once, clear the current
  context's user lines, or those of a segment or page that are the supervisor's or the
  context's; 0xf clears a block unconditionally. Out of the boot state the flush ASIs do nothing
  again, as before.
- The FPU's exceptions: an untrapped underflow needs an inexact result and a trapped one is
  underflow alone, as IEEE 754 has it; a product or quotient that rounds to zero underflows; a
  double result is inexact when the exact sum, product, quotient or root is not a double,
  found by TwoSum and by the odd parts of the significands; and a misaligned FP load or store
  traps before a pending FP exception (priority 10 against 11).

With these the SS2's self-test passes, the PROM boots by itself (`auto-boot?` is true), and the
machine is at `login:` 7 seconds of wall time after power-on. Before them it reported
"Power-On SelfTest FAILED ... Replace CPU Board" and waited at `>` for `b`. The SS2's NVRAM
(`nvram/sun4_75/timekpr` in the work directory) has `diag-switch?` false and `selftest-#megs`
1, set with SunOS's `eeprom`, so the PROM tests 1 MB rather than 64. With 256 PMEGs it maps all
64 MB at once, where the SS1 maps 32, and that is the difference for big working sets: HyperLook
on NeWS paged and stole PMEGs on the SS1, and Self 4.0 asks for 32 MB or more. The SS1 takes 64 MB too (`--ram 64`, the PROM tests it and
boots), but still maps only 32.

**For NeWS, the sun4c is the machine to build.** The systems with X11/NeWS are SunOS 4.1.x with
OpenWindows 2 and 3, and Solaris 2.0 to 2.2. The SS2 runs all of them. Among the sun4m machines,
the SS5 needs SunOS 4.1.4 and a Solaris release with no NeWS in it; the SS10 runs SunOS 4.1.3
and Solaris 2.2, and brings the SuperSPARC, the reference MMU, MBus and an I/O MMU with it. QEMU
already emulates the SS-5, SS-10 and SS-20 with their own PROMs. No emulator runs SunOS well on
a sun4c, so that is where a new one adds something.

**The configuration for OpenWindows:** an SS2 with 64 MB, which is what its 256 PMEGs can map,
a GX at 1152×900, a Type 4 keyboard and mouse, and a SCSI disk.

### Several CPUs

The sun4c has one CPU. Multiprocessing means sun4m (the SPARCserver 600MP, SS10 and SS20), and
the operating systems use it unevenly. SunOS 4.1.3's sun4m kernel has "a single kernel lock:
upon entry into the kernel, a processor requests the lock and will spin waiting for it if the
lock is held by another processor" ([sun4m Architecture Porting
Guide](http://temlib.org/pub/SparcStation/Hardware/sun4m-guide.pdf), Hal Stern, 1992), and Sun
supported 4.1.3 on more than one SuperSPARC only with Solaris 2.x. Solaris 2 is fully symmetric.

On a desktop, two CPUs would let `xnews` draw while a client computes. In a browser, each
emulated CPU would be a worker with guest memory in a `SharedArrayBuffer`, which needs the page
served cross-origin isolated, and `LDSTUB` and `SWAP` would become `Atomics` operations. The
cost is determinism. Two workers interleave differently on every run, so lockstep against an
oracle, replaying a recording, a snapshot that resumes the same way twice, and Korz's `why`
asking the same question twice would all stop working. The cabinet is built on those.

The host's other cores are used anyway: V8 compiles and collects garbage on background threads,
the page draws on the GPU, and devices and the Korz compiler can run in their own workers. Two
emulated machines in two workers, an SS2 beside a PDP-10, use two cores without giving up
determinism in either. Multiprocessing stays out of scope.

## The frame buffers

Don had a monochrome card and a GX.

More screens and more kinds without more slots, one emulated card with several heads made by
its own FCode: [sparcstation/MULTIHEAD.md](sparcstation/MULTIHEAD.md).

- **The monochrome SBus card is a bwtwo** (MG1 `501-1419`, MG2 `501-1455`; TME ships the FCode
  PROM of a `501-1561`). The name cgone belongs to a Sun-1 color board.
- **The GX is the cgsix**, project name LEGO, for Low End Graphics Option. It is an accelerated 8-bit
  frame buffer: the FBC does fills, blits and lines, and the TEC holds their coordinates. The
  sunhelp frame buffer FAQ lists the double-width GX as `501-1481` (revision 1) and `501-1645`
  (revision 2), each with 1 MB at 1152×900. A 1152×900 screen is 1,036,800 pixels, so 1 MB holds
  8 bits a pixel and nothing more.
- **The overlay and enable planes.** Sun's `cg6reg.h` from SunOS 4.1.1, posted to comp.sys.sun
  in February 1991, puts the color memory at `0x800000`, an enable plane at `0x600000`, and an
  overlay plane at `0x400000` with the comment `/* FAKE */`. With only 1 MB of memory on the board,
  those planes look like a cgfour-compatible view supplied by the driver. The cgfour (Sun-3/60
  and the VME Sun-4s) had real ones: 8 bits of color, a 1-bit overlay and a 1-bit enable plane.
  To confirm in a cgsix driver.
- **Don's overlay hack for NeWS 1.1 (1989).** It was for the cgfour. NeWS 1.1 opened only a
  cgfour's color plane, so Don's `CG4_ENABLE_HACK` in the server's `cg4_make` (in
  `dev/sunw/pixrectint.c`, after his first RCS check-in of the sources in December 1988; on
  with `-DCG4_ENABLE_HACK` in the server Makefile) chooses the plane by the device's name:
  `/dev/cgfour0_ovl` opens the overlay plane, `/dev/cgfour0_ove` the enable plane, anything
  else the color plane, with all three names linked to the same device (major 39). PSIBER's
  `overlay.ps` (class `OverlayWindow`; the patch is in its header) opens the three with
  `createdevice` and draws its rubber bands and highlights in the overlay, under the enable
  plane, without touching the color image; without them it falls back to exclusive-or, and
  X11/NeWS needed no patch. On the NeWS workstation, which has a cgthree, PSIBER logs
  `pr_open: open failed for /dev/cgfour0_ovl` and uses exclusive-or.

  To give it real planes later: the emulated cgthree could carry a 1-bit overlay and a 1-bit
  enable plane where a real one has nothing in its slot space, shown through the Bt458's
  overlay colors (which the cgthree's DAC has and its board never wires), the composite the
  WebGPU shader already plans for. The server would reach them without a new kernel driver
  through SunOS's `/dev/sbus0` to `/dev/sbus3` (the memory driver's window on each slot, major 3,
  minors 32 to 35, root only), by a `cg3_make` in `news11-server.py` that, like Don's hack,
  picks the plane by the name (`/dev/cgthree0_ovl`, `/dev/cgthree0_ove`), and `overlay.ps`
  told those names. The cgtwelve has real overlay and enable planes, for a later server.

The plan uses Sun's own boards in place of a custom device. A new 8- or 10-bit frame buffer
would need a kernel driver and server support in SunOS 4.1.3, in `xnews` and in Solaris 2.2. The
cgthree is the plain 8-bit frame buffer those systems already drive. In order:

1. **bwtwo.** One bit a pixel and almost no registers. It is enough for the PROM console,
   SunView and monochrome OpenWindows.
2. **cgthree.** Unaccelerated 8-bit color with a Brooktree colormap; TME ships its FCode PROM
   (`501-1415`). OpenWindows runs in color.
3. **GX.** The FBC and TEC drawing engine, from MAME's `turbogx`, Helios's CGsix, NetBSD's cgsix
   driver and `cg6reg.h`. Only part of the engine is known
   ([Drawing fast](#drawing-fast-which-level-to-emulate)).

**24 bits.** On hold (Don, 2026-12-05) while the bwtwo and cgthree screens come first. The sun4c's 24-bit boards are the cgtwelve (the GS, and the 1280×1024 GSXR) and
the GT; SunOS 4.1.4's sun4c `GENERIC` has drivers for both, and the cgeight is a P4 board for
the Sun-3/60 and the VME Sun-4s. The cgtwelve is the one to do. Its documentation is on the
SunOS 4.1.4 disk: `/usr/include/sbusdev/cg12reg.h` (1.13, 1991) has every register block
(USSC, DPU, APU, DAC, EIC, WSC) and the memory map: 24-bit color at `0x800000`, an 8-bit view,
a window ID plane at `0x600000`, two overlay planes, a z-buffer at `0xC00000`. With it are
`/usr/include/pixrect/cg12_var.h`, the kernel driver `cgtwelve.o` with its symbols in
`/usr/kvm/sys/sun4c/OBJ`, and `xnews`, which draws on it in 24, 8 and 4 bits, with window IDs
and z. The hard part is its graphics processor: the driver's message says `gpconfig` downloads
`/usr/lib/gs.ucode` (547,634 bytes) into it, and `xnews` waits on it (`cg12_flush_gp`, the
shared memory at `DRAM + 0xE0000`). The processor is a TI TMS320C3x DSP: `gs.ucode` is TI COFF
(magic `0x0093`, sections `vectors`, `.exp_tbl`), and its symbols are a 3D pipeline: transforms,
clip planes and clip lists (`SetClipPlanes`, `polygon_clip_zmax_xyzrgb`), lighting
(`SetLight`, `APPLYLIGHTMODEL`), shaded lines (`XfShadeLineF3`), `SetZBuf`. That is what the
z-buffer, the double buffering and the window IDs are for: a 3D accelerator, for XGL and PEX,
with a frame buffer the host can also map. Whether `xnews` asks it to draw, or only waits for it
and keeps it idle (then a stub that says idle is enough for a 24-bit desktop, and XGL needs a
TMS320C30 core running the microcode), is to read from `xnews` and the driver. No emulator has the board, and
there is no dump of its FCode PROM, so the PROM would be written here from the properties the
driver reads. On the WebGPU side it is a 4-byte-a-pixel plane, with the window ID plane choosing
24-bit or 8-bit and the overlay per pixel.

Its layers, from `cg12reg.h`, at 1152×900 (the GSXR's 1280×1024 has the same, bigger, at other
offsets). The memory is planes; each view is an access mode (1, 8, 16 or 32 bits a pixel) and a
plane select on one of three pages, which the DPU's host plane masks apply:

| layer | page, planes | host window | |
|---|---|---|---|
| 24-bit color | intensity, 0–23 | `0x800000`, 4 MB, 32 bits a pixel | direct color, double-buffer flag in the EIC |
| 8-bit indexed | intensity, read 0–7 | 1 MB view of the same planes | through the 256-entry 8-bit colormap |
| window ID | overlay, 16–21 | `0x600000`, 8 bits a pixel | 6 bits, 64 WIDs: per pixel, which buffer and colormap the DAC shows |
| enable | overlay, 22 | `0x780000`, 1 bit a pixel | |
| overlay | overlay, 23 | `0x700000`, 1 bit a pixel | with enable, a 2-bit overlay through its own small colormap |
| z-buffer | depth, 16 bits | `0xC00000`, 2 MB | |

About 7.5 MB of memory a board, so it is the card where allocating on first write counts.
Around them: the USSC, DPU (raster ops with ALU, plane masks, colors, scissor), APU (the mailbox
to the graphics processor, `imsg0`/`msg0`), DAC, EIC and WSC (the window ID lookup) registers at
`0x040000`, the processor's DRAM at `0x400000`, and the shared memory at `0x4E0000`. The board
has no console here: the bwtwo is the console, so its FCode PROM needs only the properties the
driver reads, no console words.

The screen is drawn with WebGPU. Each plane goes to the GPU as it sits in emulated memory, packed
(eight pixels a byte on the bwtwo, one on the color boards), in a storage buffer. A fragment
shader unpacks the pixel, looks the index up in a 256-entry palette buffer, and composites an
overlay and enable plane when a board has them. The worker holds the canvas through
`OffscreenCanvas` and writes only the rows that changed with `queue.writeBuffer`, so no frame
crosses to the page. A colormap change rewrites 1 KB of palette and no pixels. Where WebGPU is
missing, a Canvas 2D path does the same lookup in TypeScript.

## Emulators to triangulate on

There is no SIMH SPARC, so the reference rung comes from several emulators, each strong in a
different place.

| Emulator | What it emulates | sun4c status | How the cabinet uses it |
|---|---|---|---|
| [MAME](https://github.com/mamedev/mame/blob/mame0289/src/mame/sun/sun4.cpp) (Ryan Holtz and others) | SS1, SS1+, IPC, IPX, SLC, ELC, SS2, with SBus bwtwo, cgthree and turbogx cards | All flagged not working. The SS1 (`sun4_60`) installs and boots SunOS 4.1.x since [PR 10788](https://github.com/mamedev/mame/pull/10788) removed the broken cache emulation in January 2023. The SS2 (`sun4_75`) is marked preliminary. | Instruction traces from its debugger, the readable sun4c MMU and device code, the PROM set, a GX to read |
| [TME](https://people.csail.mit.edu/fredette/tme/) (Matt Fredette, 2007–2010; [phabrics fork](https://phabrics.github.io/tme.html/Guest-platforms.html) 0.12) | SS2 with cgthree or bwtwo, Type 4 keyboard and mouse, SCSI disk and tape | NetBSD tested. SunOS 4 installs with patches and is unstable ([nabijaczleweli, 2023](https://nabijaczleweli.xyz/content/blogue/010-tme-Sun-2-SunOS3-2023.html)). | The second SS2 reference; its PROM files `sun4-75-rev-2.9.bin`, `SUNW,501-1415.bin` and `SUNW,501-1561.bin`; its device list |
| [QEMU](https://www.qemu.org/docs/master/system/target-sparc.html) `qemu-system-sparc` | sun4m only: SS-5, SS-10, SS-20 and others | No sun4c. SunOS 4.1.4 (Solaris 1.1.2) and Solaris 2.x boot with the SS-5's real PROM ([Tarasenko](http://tyom.blogspot.com/2009/12/solaris-under-qemu-how-to.html)); Solaris 2.2 only in SS-20 mode. OpenWindows runs on SunOS 4.1.4 ([Millikin, 2023](https://john-millikin.com/running-sunos-4-in-qemu-sparc)). | `xnews` and NeWS running today, for comparing how the OS and the window system behave |
| [Browser SPARC](https://debian.wshosting.no/guides/browser-sparc/) | QEMU 11.1.3 compiled to WebAssembly, an SS-5 with OpenBIOS | sun4m | A measured browser baseline: QEMU has no WebAssembly code generator and interprets with TCI, booting takes about 2.5 minutes, so the page starts from a saved machine |
| [Helios](https://github.com/salvogendut/helios/) (Rust) | SS-5, SS-20, Axil 320, Ultra 5, with CGsix | sun4m and sun4u | A second readable cgsix |
| [Unicorn.js](https://github.com/alexaltea/unicorn.js/) | QEMU's SPARC CPU in WebAssembly, on npm as `@alexaltea/unicorn-js/sparc` | CPU only | An in-process oracle for the integer unit in Node tests: random user-mode instruction sequences, registers compared after each |
| [SparcV8_core](https://github.com/sitar-sim/SparcV8_core) | A C++ functional model of a V8 core with a 240-test instruction suite | CPU only | Test vectors, less the V8-only instructions |

The operating systems document the hardware too: NetBSD and OpenBSD still have sun4c code in
their sparc ports, and Linux carried a sun4c port until it was removed in 2012.

**Which model first.** The SS2 is the default ([above](#which-sparcstation-to-emulate)). MAME's
best sun4c is the SS1, and TME's is the SS2. With the model as a parameter from the start, the
SS1 runs against MAME on SunOS 4.1.x and the SS2 runs against TME on NetBSD, and the same code
serves both.

## The hardware to build

For the SS2, from MAME's and TME's device lists:

- **CPU**: the integer unit with its register windows, `PSR`, `WIM`, `TBR` and `Y`, traps, and
  delay slots with the annul bit; the FPU.
- **Sun-4c MMU**: per-context segment maps pointing at PMEGs of page table entries, reached
  through ASIs. MAME names them: 2 system space, 3 segment map, 4 page map, 8 to 11 user and
  supervisor instruction and data, 12 to 14 cache flushes by segment, page and context. The
  cache itself is not emulated, as MAME does not; the flush ASIs are accepted and do nothing.
- **On the board**: two counter-timers, the interrupt register, two Zilog Z8530 serial
  controllers (`ttya` and `ttyb`, and the keyboard and mouse), the MK48T02 clock and NVRAM with
  the IDPROM in it, the auxiliary I/O register, memory and synchronous error registers.
- **SCSI**: the DMA controller (LSI 64854 in TME) and the ESP (NCR 53C90), with disk, CD-ROM and
  tape.
- **Ethernet**: the AMD 7990 LANCE.
- **Audio**: the AMD 79C30 at obio `0xf7201000`, interrupt level 13. SunOS calls it `audio0`.
  It interrupts 8000 times a second while a program has `/dev/audio` open, one μ-law byte each
  time, and the page plays those bytes. The microphone reads as silence. It interrupts only
  while INIT selects an active mode, INIT bit 2 is clear, and MCR4 bit 3 enables the interrupt,
  which SunOS's attach sets. The snapshots taken before the chip's registers were saved hold no
  audio state; loading one puts the registers as SunOS's attach left them (`attached()` in
  `am79c30.ts`), since every one of them was taken with SunOS up. `sparc-prom.mjs --audio FILE`
  writes what the machine played as an 8000 Hz WAV and counts the samples that are not silent.
- **Floppy**, last.
- **SBus**: three slots, each card with its FCode PROM.

## The interpreter, written for V8

The first rung is a hand-written switch, like `Pdp7` and the 6502. These are the rules it is
built to, each to be measured as the PDP-7's rungs were ([BENCHMARKS.md](BENCHMARKS.md)).

- **32-bit words are native.** Arithmetic is `| 0`, unsigned compares use `>>> 0`, and nothing
  needs halves or BigInt, unlike the KA10 ([PDP10.md](PDP10.md#words-36-bits-in-a-53-bit-number)).
- **Hot state lives in locals and typed arrays.** A 32-bit value at or above 2^30 does not fit
  V8's small integers, so an object field holding an address like `0xF0000000` is a heap number.
  The run loop keeps `pc`, `npc`, the condition-code inputs and the cycle count in local
  variables, and the registers, `PSR`, `WIM`, `TBR` and `Y` in one `Int32Array`. Locals are
  written back when the loop leaves for a trap, a device or the end of a slice.
- **The register file is flat.** One `Int32Array` of 8 globals and 16 registers per window.
  Two 32-entry maps from register number to index are copied from a table on `SAVE`, `RESTORE`,
  a trap and `RETT`: one for reads, where `%g0` maps to a slot that is always zero, and one for writes,
  where `%g0` maps to a discard slot. An operand is then `R[rmap[rs1]]`, with no test for
  register 0.
- **Memory is one word per element**, as [DESIGN.md](DESIGN.md) asks: RAM is an `Int32Array` of
  big-endian words in guest order. A word load is one array read; a byte load is a shift and a
  mask. Disk and DMA data convert at the device boundary.
- **The MMU has a software TLB.** 8192 direct-mapped entries, tagged with the virtual page and
  the context. A hit on a RAM page is the word index of that page plus its permission bits, and
  the accessed and modified bits are set on the miss that fills the entry. A device access or a
  fault still walks the segment map and the PMEG. A store to either map drops the whole table.
  The context is part of the tag, so a context switch drops only the fetch cache.
- **Fetch remembers sixteen pages.** A hit reads the instruction straight out of RAM. The
  supervisor bit is part of the tag, and the cache is cleared with the TLB. The dispatch loop
  keeps the current page's base, so the instructions after the first do not look the tag up
  again. Leaving the loop drops it.
- **Data pages are cached too.** Sixty-four direct-mapped RAM pages. The write bit is set only
  once the page is already modified, so the first store still updates the page table. A hit
  loads or stores the word in RAM. A device page, a miss, or a clean page still goes through
  the bus.
- **Frame-buffer pages are cached the same way.** A page that is entirely pixels remembers the
  byte index in the card's video memory. A hit stores the bytes and marks the row dirty. The
  color map and the video control registers still go through the bus.
- **One dense switch decodes.** `op` and `op3` (or `op2`) together index one switch, which V8
  compiles to a jump table. The loop runs the common arithmetic, the branches and calls, `SAVE`
  and `RESTORE`, the multiply step, `RDPSR` and `WRPSR`, and cached loads and stores including a
  doubleword. A cache-flush ASI is a no-op there. A miss, a trap, the FPU, and the other
  alternate-space operations still go through `step`. Calls through a table of closures are
  avoided in the hot path: they defeated inlining on the PDP-7
  ([BENCHMARKS.md](BENCHMARKS.md#how-it-got-there)).
- **Condition codes are lazy.** A `cc` instruction records its operation, operands and result;
  `Bicc` evaluates its condition from those, and `N`, `Z`, `V` and `C` are worked out only when
  `RDPSR`, `ADDX` or a trap needs them.
- **Traps are returns, not exceptions.** A translation fault sets the trap type and leaves the
  instruction; nothing throws in the hot path. SunOS takes page faults all the time.
- **One class, one shape.** Every machine is an instance of the same class with fields set in
  the constructor in a fixed order, and generated code is shared between machines in a process
  ([BENCHMARKS.md](BENCHMARKS.md#how-it-got-there), the second machine).
- **Devices are rare calls.** Physical I/O goes through a per-page table to device objects. The
  call site there sees many classes and that is acceptable, because it runs once per device
  access and not once per instruction.
- **Time is events.** Devices schedule events on a cycle count, and the loop runs to the next
  one, as the cabinet's PDP-7 and KA10 devices do. SunOS's idle loop is a short poll of three
  flags. Once that branch has been taken twice and the instructions in between are only loads,
  `sethi`, tests into `%g0` and branches, the CPU jumps to the next timer interrupt or device
  event, and the counter-timers advance by that many microseconds in one step. A loop that
  counts down a register still runs, and so does one that walks a linked list: a register one lap
  leaves for the next means the loop is getting somewhere. The jump is a whole number of laps, so
  the machine is where running every lap would have it. A device or timer set to go off sooner than
  the run in hand ends that run, and a program reading a counter gets the time at that instruction.
  Together these make the machine's state depend only on its inputs and its cycle count, not on
  how the page divides up its runs, which a recording needs
  ([EVENT-STREAMS.md](EVENT-STREAMS.md#recording-on-the-apple-the-pdp-10-and-the-sparcstation)).
  `scripts/sparc-slices.mjs` checks it: one machine in long runs, one that never skips, one in
  random slices and one in slices with compiled blocks, held to the same registers every 100,000
  cycles through 42 seconds of OpenWindows starting. On the saved OpenWindows desktop that is most of the
  instructions ([BENCHMARKS.md](BENCHMARKS.md#sparcstation-1)). In Korz the same idea is an
  accelerator slot ([KORZ-MACHINES.md](KORZ-MACHINES.md#where-it-goes), "a UNIX idle loop").
- **No allocation in the loop**, so the garbage collector has nothing to collect while it runs.

**The speed to aim for.** An SS2 runs 28.5 MIPS. The PDP-7 switch runs 47 to 92 million
instructions a second in Node 26 on an M4 Max. A SPARC load or store checks a translation
cache, and a miss walks the page tables. On an M4 Max in Node 20, the
idle OpenWindows desktop runs at 369 times an SS1, starting OpenWindows runs at 7.4 times, and
the first three seconds of a cold boot, which is OpenBoot's Forth, run at 6.9 times
([BENCHMARKS.md](BENCHMARKS.md#sparcstation-1)). Running faster than a real SS2 in Chrome while
a program is drawing is still the goal.

## Faster than history

A machine no one built, tuned for an OpenWindows desktop, with the same SunOS and Solaris
binaries. Each change is a model parameter or a device option, so the historical SS2 stays one
setting away and lockstep against it still works. Counters decide which changes are worth
keeping: window traps, PMEG and context steals, TLB misses, disk waits, time idle, and
instructions per `xnews` frame.

In the order they are likely to pay:

1. **Disks with no seek or rotation.** A SCSI command completes on the next event. Much of a
   1990s desktop's waiting is the disk.
2. **Idle skipping** is in ([above](#the-interpreter-written-for-v8), and the number in
   [BENCHMARKS.md](BENCHMARKS.md#sparcstation-1)). What remains of OpenWindows starting is the
   dispatch of the instructions the desktop runs. No 64-byte block of that startup is more than
   about a tenth of any ten-second stretch, so one copied loop is a small piece of it. Disk
   waits are still in there too.
3. **Drawing as host code**, at the level of the drawing routines or of the GX engine
   ([Drawing fast](#drawing-fast-which-level-to-emulate)). A larger screen comes after that: the GX+ and TGX+ drove 1600×1280
   from 4 MB, and the drivers read the size from the card's PROM. A larger size needs a new
   FCode PROM, which is Forth.
4. **Accelerators for hot routines** ([KORZ-MACHINES.md](KORZ-MACHINES.md#where-it-goes), Korz Prime):
   `bcopy` and `bzero` in the kernel and libc as typed-array copies; the V7 multiply and divide
   routines (`.mul`, `.umul`, `.div`, `.udiv`, `.rem`, `.urem`), which every program calls in
   place of the instructions V8 added; the kernel's window overflow and underflow handlers. Each
   one is guarded by the bytes of the routine and checked in lockstep against the interpreter.
   Turning on the V8 instructions helps only code compiled for them, which SunOS's own binaries
   are not.
5. **More PMEGs and contexts.** The limit OpenWindows feels most on a real sun4c
   ([above](#which-sparcstation-to-emulate)). It depends on the kernel: an SS2 segment map entry
   holds a PMEG number in 8 bits, and SunOS may keep PMEG and context numbers in fields that
   width. NetBSD reads the counts from the PROM's `mmu-npmg` and `mmu-nctx` properties, which an
   `nvramrc` script could change before boot. Try NetBSD first, then SunOS.
6. **More register windows.** SPARC allows up to 32; `CWP` has 5 bits and `WIM` has 32. In the
   emulator a bigger register file is free: it is a longer `Int32Array`, and the register maps
   are rebuilt on `SAVE` and `RESTORE` whatever its size. The guest is the question. A kernel
   finds the count by writing all ones to `WIM` and reading back which bits stuck (the V8
   manual: "a bit vector in which the implemented windows (and only the implemented windows)
   are indicated by 1's"), and then has to use it. Linux's sparc32 trap handlers are written for
   8 windows and patched at boot for 7 ([wof.S](https://github.com/torvalds/linux/blob/v6.19/arch/sparc/kernel/wof.S)),
   so 16 would break them. SunOS 4 and the SS2's PROM handle both 7 and 8, and whether they go
   beyond that is unknown until tried. The gain would be modest: fewer overflow and underflow
   traps on deep calls, and more resident windows to write out at each context switch and
   window flush.
7. **More memory.** 128 MB, the SS2's limit, as soon as the PROM's memory probe and the kernel
   accept it. Beyond what the PMEGs map, memory serves as file cache.
8. **Host services on existing drivers.** An NFS server in the page, on the emulated Ethernet,
   would share the browser's files with SunOS through a driver SunOS already has. A small client
   bridging the X selection would share the clipboard.

## Overrides at an address (Don, 12 December 2026; not yet)

The interpreter can run host code in place of guest code at a chosen address, without waiting
for a compiler. An override names a program, an address in it, and the bytes it expects there,
and holds a JavaScript function. When the CPU is about to execute that address, and the bytes
match, the function runs instead: it reads and writes the registers and guest memory as the
instructions would have, and says where execution goes next, or it just watches and lets the
original instructions run. It costs nothing until installed: a page with an override on it is
marked, and only a fetch from a marked page checks the table. The address is virtual, in a
user program's MMU context, so the check also confirms which program is running (its context,
and the expected bytes, which a different program at the same address won't have). Compiled
blocks, when they come, end before an overridden address, as they end at a cache miss.

What goes in the table:

- **Accelerators,** as in item 4 of the list above: `bcopy`, the V7 multiply and divide routines,
  a program's hot loop, each checked in lockstep against the original it replaces.
- **Hooks for programs nobody will change again.** `xnews`'s `reshapecanvas` operator, so the
  page knows every shaped window's outline ([SCREEN-VIEWS.md](SCREEN-VIEWS.md#clipped-to-a-windows-shape-don-12-december-2026)).
  Finding such a function is reverse engineering: the symbol table if the binary kept one, the
  strings and tables that point at it otherwise. What is learned can also go into a patched
  binary that runs on the plain emulator.
- **Program-specific files.** A program's overrides live in a static file, checked into git
  beside the disk it is for, written by hand or by an LLM from a recorded profile, and checked
  by replaying in lockstep: the Korz Prime overlays of [KORZ-PRIME.md](KORZ-PRIME.md), for the
  SPARC, before there is a JIT. In Korz terms each override is a slot on the fetch dispatcher,
  guarded on its address ([KORZ-MACHINES.md](KORZ-MACHINES.md#where-it-goes)), and when Korz
  compiles SPARC code these files become its templates.

### Korz slots on the interpreter [partly built] (Don, 15 December 2026)

> korz naturally supports execution breakpoints and other kinds of watchpoints at an efficient
> level, but the procedural sparc emulator we already have could also. would be nice if it
> accepted korz expressions (the json or typescript objects describing slots that we create to
> add to various korz seas) to plug in, but the emulator understood a particular subset of korz
> break and watch points and could call them without slowing down measurably, or at least not
> slowing down when there are not any of them, like korz promises.

The interpreter takes the same slot specs a sea takes (`SlotSpec` in
[korz.ts](src/korz/korz.ts): `selector`, `guard`, `layer`, `by`, `run`, `doc`) and runs the ones
whose selector it knows ([slots.ts](src/sparc/slots.ts)):

| Selector | Guard dimensions | When it runs | |
| --- | --- | --- | --- |
| `exec` | `pc`, `ctx`, `s` (supervisor) | before the instruction at that address | built |
| `trap` | `tt`, `g1`, `ctx`, `s`, `pc` | when a trap is taken; `tt` 0x80 with `g1` the call number is a SunOS system call | built |
| `read`, `write` | `va` or `pa`, `ctx`, `size` | on a load or store that touches the range | proposed |

A guard's value is a number, a list, `{mask, match}` or `{start, length}`; from JSON, `"0x2290"`
is a number too. An `exec` guard's `pc` has to name addresses (a number, a list or a span), since
the table is keyed by them.

The layers mean what they mean in a sea:
- `observe` watches and lets the instruction run. **Built.**
- `patch` replaces it: the slot sets registers and memory and says where execution goes, which
  is an override as above. Proposed.
- A slot can stop the machine with a reason, which `mx` and the page report as a breakpoint.
  **Built.**

`run` gets a context: the CPU, `pc`, `npc`, the MMU context, the mode, the trap type, `%g1`,
`arg(i)` for `%o0`–`%o5`, `stop(reason)`, `emit(kind, ...args)`, and at a trap `onReturn(fn)`,
which gets `%o0`, `%o1` and the carry when the trap comes back to the instruction after it. A spec
can also be data, with no `run`, for a CLI or a JSON file: `{selector: "exec", guard: {pc:
0x2290, ctx: 3}, by: "mx/break", do: "stop"}`, or `do: "emit"` or `do: "count"`. Only data
crosses the machine link; TypeScript carries the overrides that need code. A slot that throws is
switched off, with its error in `slot ls` and an `error` event, and the machine runs on.

**Nothing installed costs nothing.** The interpreter has no test for slots anywhere: `cpu.ts`
and `sun4c.ts` are as they were. Installing the first slot in the process wraps `Sparc`'s `step`
and `trap` on the prototype, and the board's `rememberFetch`, the one place a page enters the
fetch cache. Removing the last one puts the originals back.
- **A page with an `exec` slot is kept out of the fetch cache.** The run loop's fast path reads
  instructions only from cached pages, so every instruction on that page goes through `step()`,
  and the wrapper looks its address up first. Installing evicts the page's entry, not the whole
  cache. Pages without slots run as before.
- **Compiled blocks** run only after a fetch-cache hit, so they never run on a marked page.
- **`trap()`** is called only from `step()`; its wrapper runs the trap slots before the trap.
- **A trap's return** is caught by a passing exec point at the instruction after the trap,
  guarded by the context and the stack pointer, so no `rett` hook is needed.
- **A stop halts the CPU the way error mode does**, which every run loop already obeys: it sets
  `errorMode` with `errorTT` −1 (`slotStopped`), and `resume` clears it. `sparc-recipe.mjs --live`
  freezes the whole run then, peers too, as under a debugger, and keeps answering the link.

Wrapping is there because tests are not free in this loop. With a null test in `step()`,
`trap()` and `rett` and two fields on `Sparc`, none of them ever true, `sparc-busy-bench`
ran 2.8% slower: 5.04 s against 4.90 s, six runs of each interleaved on Node 20.19, both ending
in `eba4401e`.

The cost of a slot is paid only while it is installed, on its own page, and by `step()` calls
looking up a map.

What it gives:
- breakpoints and watchpoints for `mx` (`break`, `watch`, `slot`, `resume`), the page and an IDE;
- the system call trace, `truss` from outside ([truss.ts](src/sparc/truss.ts), `mx truss` and
  `mx tap`, [LINES.md](LINES.md#mx-the-machine-x-ray-cli));
- `reshapecanvas` and the other hooks above;
- the accelerators of item 4.

**What it showed on tumtum** (15 December 2026): `mx truss` followed `/etc/rc.local`'s netnames
loop through `sh` writing a tftp script into `/tmp` and becoming `tftp`, which mapped `ld.so` and
`libc.so.1.9`. `mx truss 146`, on Don's `csh`, followed ``echo hello from `hostname` `` typed
with `mx type`: a pipe, a fork, `"tumtum\n"` read back, `wait4`, the terminal's process group
set, `write(1, "hello from tumtum\n", 18)`, the prompt. `mx break f8004800`, the system call
vector, stopped SunOS at the next call, in context 11; emulated time held while stopped, and
`mx resume` ran it to the next one, in context 12.

When Korz compiles SPARC code, the same specs go into its sea unchanged.

**Order of work:**
1. `exec` with `observe` and `stop`. **Built.**
2. `trap`, with the system call trace and the current process found from the kernel
   (`masterprocp`). **Built.**
3. `read` and `write`.
4. `patch`.
5. Data specs from `mx slot add` **(built)**, and from files beside a disk.
6. `truss -f`: follow a traced process's children through `fork`'s return.

## Compiling SPARC code (first try built, off)

**Where it is.** [compile.ts](src/sparc/compile.ts) is a first try, one function per block, and
it agrees with the interpreter in lockstep through OpenWindows starting, but it is slower, so
`cpu.compiled` is off ([BENCHMARKS.md](BENCHMARKS.md#compiled-blocks-first-try-right-and-slower)).
What it does: a block runs from one address through the delay slot of its first control
transfer, inside one page, keyed by physical word, supervisor bit and window; it checks its
words when entered; a load or store that misses the data cache, or anything the run loop's fast
path would hand to `step()`, ends it with the run loop's state; it calls the idle check where the
run loop does; the run loop enters it only if all its cycles start before the run's limit. What
was wrong is the shape: thousands of five-instruction functions that V8 mostly never optimizes,
each paying a call. The next try is a **page as one function**: the compiled instructions of a
physical page, entered at any of them through a `switch` on the word, with branches inside the
page continuing in the function, so a loop never leaves it. Far fewer functions, each hot, and
no dispatch for a branch that stays in the page. The window then cannot be in the key (a page's
code runs in every window), so registers go through the window's row as the interpreter's do,
or the page compiles once for each window it is hot in. The block rules above carry over:
check each straight run's words when a branch reaches it, leave exactly on a miss, keep the
limit and the idle check.

**After that, WebAssembly.** v86 compiles hot x86 pages to WebAssembly modules that share the
guest's memory with its interpreter ([v86's jit.rs](https://github.com/copy/v86/blob/master/src/rust/jit.rs)).
For SPARC that would put guest RAM and the register file in a `WebAssembly.Memory`, which the
JavaScript interpreter reads through the same typed arrays it uses now, and compile a hot page
to a module whose functions V8 compiles once, with no inline caches to go megamorphic and no
deoptimizing. The page as one JavaScript function comes first, because it shows whether the
shape pays before a second code generator is written.

**Speed without a compiler**, cheapest first, each measured against the dispatch loop's share:
the accelerators and disks with no seek of [Faster than history](#faster-than-history), the
interpreter rules not yet done (the software TLB, register maps in locals, lazy condition
codes), and drawing as host code. The SS2 with 64 MB is the other big step, and it is taken:
OpenWindows and HyperLook no longer steal PMEGs or page.

The plan as written before the first try. Busy work is what is left: starting OpenWindows runs at about 7.4× an SS1 (150 MIPS,
Node 20, M4 Max), and 67% of its samples are in the dispatch loop, decoding and switching on
every instruction every time it runs ([BENCHMARKS.md](BENCHMARKS.md#openwindows-starting)). A
block compiler removes that, as it did on the PDP-7, where UNIX went from 11 ns an instruction
in the switch to 5 compiled ([KORZ-COMPILER.md](KORZ-COMPILER.md)). The guess for SPARC is 2 to
3 times on busy code, to be measured. The method carries over: a run of instructions becomes one
JavaScript function, run under the batch contract until a device is due, and checked in lockstep
against the level below, here the hand-written interpreter. `compile7.ts` does not: there is no
SPARC sea yet. Built as Korz, a block's code comes from its slots' templates, so accelerators,
watches and patches are slots and `why` sees them.

- **Delay slots and annul.** A block ends after the delay slot of its last control transfer. A
  conditional branch compiles both paths, the annul bit deciding whether the slot runs on the
  path not taken. A control transfer in a delay slot goes to the interpreter. `JMPL` and `RETT`,
  whose target is known only when they run, end the block; an inline cache on the last target
  is for OpenBoot's Forth, whose inner interpreter is one `JMPL` a word, as NEXT is one `XCT` on
  the PDP-7.
- **Register windows.** The window at entry is part of the block's key (7 on the SS1), so every
  register is a fixed index into the flat file when compiling. The registers a block uses are
  JavaScript locals across it, written back where it leaves; `%g0` is a constant. `SAVE` and
  `RESTORE` go on with the next window's indices, and leave the block when they would trap.
- **Condition codes.** The compiler sees which flags the branch after a `cc` instruction reads, so
  `subcc` and `be` become one compare and the other flags are never made.
- **Blocks are keyed by physical page**, with the supervisor bit and the window. Shared text, libc
  in every process, compiles once, and a context switch drops nothing. Entering a block takes the
  fetch translation from the fetch cache. A block stays inside its page, since the next virtual
  page may map elsewhere or fault. The mapping cannot change inside a block: it changes by stores
  to the segment map, the page map or the context register, alternate-space stores that leave
  the loop now and end the block.
- **Loads and stores keep their translation**, inline through the 64-page data cache. Any of them
  can fault, and SunOS faults all the time, so the block's state is stored exactly before each
  access that can trap, and a fault leaves the machine where the interpreter would: SunOS
  restarts the instruction.
- **Invalidation by physical page.** The data cache already marks a page writable only once it is
  modified, so the first store goes through the bus. A page with compiled code loses that mark
  in every cache slot, and a store into it, by the CPU or by DMA paging text in from the disk,
  goes the slow way and drops the blocks compiled from that page.
- **Interrupts between blocks.** Blocks end at 64 instructions or when a device is due, so an
  interrupt is taken at most that late, at a block boundary; the lockstep compares at the same
  boundaries.

Measured for it ([BENCHMARKS.md](BENCHMARKS.md#openwindows-starting-timed-by-a-script)):
blocks will be short, 4.8 instructions on average between control transfers, so the dispatch
per block has to be cheap, and the hot code is small, 5,000 instructions covering 88%, so the
compiling is cheap. The kernel's cache flush loop, eight stores to a flush ASI that does
nothing here, is 6% of what OpenWindows starting runs: an accelerator can do its iterations
at once, as many as fit before the next event, so the state stays the same as stepping them.
Besides: the accelerators in the list above (`bcopy`, `bzero`, the V7 multiply and divide
routines, the window handlers), and disks with no seek.

### The interpreter, by Korz hands

The PDP-7 keeps a hand-written switch, a port of SIMH, as its reference rung, and the SPARC's
only rung is a hand-written interpreter tuned for V8. Korz can write that interpreter too.
Define the SPARC as a sea, with the instruction word's fields (`op`, `op2`, `op3`, `cond`, `i`)
as dimensions beside the model, the mode, the window and the ASI, give each slot the template
the compiler uses, and generate a switch from the sea: for each opcode, the chain that answers
it, its templates composed into one case. An interpreter is then the compiler applied to one
instruction at a time, ahead of time, for every opcode.

The hand-written interpreter stays as the oracle, in lockstep, until the generated one matches
it and is at least as fast. Then the sea is the one definition, and the interpreter, the
resolver's tables, the compiler's blocks, the disassembler and the KORZ panel all come from it.
What makes the hand-written one fast, such as each window's row of registers and the fetch and
data caches, becomes templates and generator rules, written once. Even if neither the generated
interpreter nor a compiler beats the hand-written one, the emulator already runs several times
as fast as an SS2, and that headroom pays for what the sea makes easy: hooks on any address,
watches, heat maps, a music engine driven by the machine, each one a slot installed.

### Self writes into its own code

Self is the hard case for invalidating by page, and nothing about it has been measured yet.
Self compiles Self into its code zone, in the emulated machine's memory: the fast compiler makes
code for each method the first time it runs, the inlining compiler recompiles the hot ones, and
inline caches rebind by rewriting the call instruction at each send site
([the Self guide](guides/sparc-self.md#compilers-all-the-way-down)). Each of those is a store
into a page that holds hot code. Dropping everything compiled from a page on any store into it
would recompile the code zone's pages over and over, and they would never warm up. Kernel text,
libc and `xnews` are written once, when they're paged in, and are the easy case.

A page function compiles only the words the interpreter has seen execute, since a page can hold
data as well as code, and a new entry point adds a case and recompiles the function. That's
cheap for stable text and ruinous for a page that keeps changing. What to try, in order:

1. **Measure.** Log the stores into pages that also execute, with the writer's PC, while Self
   starts and while it sits idle in Morphic. If the writes stop once Self is warm, most of the
   problem goes with them.
2. **Check instead of drop.** The page function already checks each straight run's words when a
   branch reaches it, so a store needn't drop the page. Only a run whose words changed goes back
   to the interpreter or is rebuilt: per word, like the PDP-7's `touch`.
3. **Stop assuming what keeps changing.** A word written after it was compiled is marked
   volatile, and from then on is compiled to read its target from memory as it runs, so later
   patches cost nothing. That's Self's deoptimization applied to Self.
4. **Leave busy pages to the interpreter.** A page written more than some number of times stays
   interpreted.

Which policy a page wants is the kind of question
[Korz Prime can answer while the machine runs](KORZ-PRIME.md#7-faulting-into-the-model-while-a-machine-runs),
from the store log, the Self VM's source and the listing.

## Drawing fast: which level to emulate

X11/NeWS draws at four levels, and the emulator can take over at any of them.

**The kernel driver** is the wrong level. The cgsix driver's entry points are the standard
frame buffer ones: `open`, `mmap`, and `ioctl`s such as `FBIOGATTR`, `FBIOPUTCMAP` and the cursor
calls. A window server opens the device, maps the registers and the memory into its own address
space, and from then on draws with loads and stores the kernel never sees. Replacing the driver
would speed up colormap changes and nothing else.

**The GX hardware** is known only in part. What is known is what the free drivers use: solid
rectangles, screen-to-screen blits, color expansion through the font register for text, the
raster op and plane mask, and the clip rectangle. MAME's `cgsix.cpp` stores the registers for
lines, triangles and quadrilaterals and renders only rectangles; its draw handler logs
"Unsupported prim type" for anything else. NetBSD's `cgsixreg.h` says: "We have been unable to
extract any documentation and most of the following are guesses based on a limited amount of
reverse engineering." Whether `xnews` uses more than the known part is not known yet. Logging its
register traffic on an emulated GX will tell.

**The window server's drawing routines** are the level that needs no hardware documentation. Run
`xnews` on a cgthree, the frame buffer with no engine, and every pixel it draws comes from its
own code: span fills, rectangle fills, blits, glyphs, lines. Each of those routines reads its
arguments and some memory and writes frame buffer memory, which is the shape of a Korz Prime
accelerator ([KORZ-MACHINES.md](KORZ-MACHINES.md#where-it-goes)):

1. A profile of `xnews` on the cgthree (the execution count per word,
   [PDP10.md](PDP10.md#room-beside-every-word)) finds the hot routines.
2. Each one gets a TypeScript replacement that does its whole job with typed-array operations,
   guarded by the bytes of the routine so a different `xnews` build never takes it.
3. Lockstep runs the replacement against the original on recorded calls and compares the
   frame buffer and registers after each. The original routine is the specification and the
   oracle; nothing has to be guessed.

The same works for SunView and `libpixrect`, and on the bwtwo.

**The GX, by difference.** The cgthree also gives an oracle for the GX's unknown parts. The same
`xnews` drawing the same scene on a cgthree and on a GX should leave the same pixels, so a guess
at what an undocumented primitive does can be checked against the software path pixel by pixel.

**The protocol** is the far end: a window server on the host, reached over the emulated
Ethernet, with the clients still running in SunOS. For X11 that could be an existing X server.
For NeWS it means writing one, and it would no longer be Sun's `xnews`.

The order: the cgthree with accelerated drawing routines first, because it needs no guesses. The
GX's known primitives next, as `fill` and `copyWithin`. The rest of the GX only if `xnews` turns
out to use it. Profiles decide all of it: with the interpreter several times faster than an SS2,
PostScript interpretation in `xnews` may cost more than its pixels.

## Reading NeWS from the inside

Don, 10 December 2026: "you could write partial evaluators that recorded every postscript
drawing command a NeWS application made. special interpreter for openwin ps interpreter that
understands its data structures in memory. just like pixie rings! we will also do this for its
lisp based processes, look into their sexprs and data."

The RINGS panel already reads PIXIE's rings out of a running SYMELEC's core and shows them live,
with changed cells lit ([TINY-TITAN.md](TINY-TITAN.md#rings-instead-of-json)). Heinz describes a
ring as like Lisp's conses. The Apple's readers do the same for Applesoft's tokenized program and
its variables ([TELETYPE-DASHER.md](TELETYPE-DASHER.md#completion-and-help-basic-on-the-apple-)).
`xnews` and the Lisps on the workstation can get the same treatment. None of this is built.

- **A process browser.** A panel lists every UNIX process, read from SunOS's process table
  through `/vmunix`'s symbols, as the debugger's kernel names already are. Opening a process
  maps its memory through its own MMU context, from outside, while it runs.
- **Recognizing what a process is.** The browser knows programs by the bytes of their text:
  `xnews` is a NeWS interpreter, NeMACS is an MLisp interpreter, Self is a Self world. A
  recognized program opens into a layer of its own.
- **NeWS, from the emulator layer.** Opening `xnews` shows the canvas tree; the NeWS processes
  with their operand, execution and dictionary stacks; their properties, events and interests;
  and any PostScript object or magic dictionary, including the class trees `class.ps` builds out
  of dictionaries. All of it is read from outside, without the server or any process knowing.
  PSIBER showed these objects from inside, in PostScript. The browser shows them from outside,
  and PSIBER running in the same server is its oracle. The layouts come from Sun's server
  sources on the private disk ([NEWS-WORKBENCH.md](sparcstation/NEWS-WORKBENCH.md)), checked
  against what OpenWindows 3's `xnews` actually does.
- **A TypeScript module per layer.** SunOS's processes, `xnews`'s NeWS and NeMACS's MLisp are
  each a module that knows its data structures and turns memory into nodes. They're read-only
  first. Later they read and write, and take commands, such as sending a NeWS process an event,
  stepping or killing it, or changing a dictionary entry, each made through the module so the
  program sees a change it could have made itself.
- **Every drawing command, recorded below PostScript.** A slot on the routine each paint
  operator runs (`fill`, `stroke`, `show`, `imagecanvas` and the rest) records the operator, its
  operands, the graphics state, the canvas and the process. That's the distillery of
  [ROADMAP §18](ROADMAP.md#18-neopsiber-the-outline-grows-into-psiber), done inside Sun's own
  server rather than in Noticias. Captures written in PostScript redefine the operators by name,
  so they miss bound procedures and other processes. A slot on the machine code misses nothing.
  The record gives every NeWS application a display list, and gives programs on the real server
  "point at the screen, see the code" ([POSTSCRIPT-VIEWS.md](POSTSCRIPT-VIEWS.md)).
- **Partial evaluation.** A procedure's recorded paints, with the dictionary lookups it made,
  are that procedure partially evaluated on those inputs: straight-line drawing, with holes
  where the inputs vary. Guarded on the procedure's body, its arguments and the bindings it
  looked up, the trace is a Korz slot. The host can redraw from it without running the
  interpreter, checked in lockstep against the original like the drawing routines above.
- **The Lisps.** The same kind of reader for the Lisp-based processes on the machine, starting
  with NeMACS's MLisp: its parsed expressions, symbols, variables and buffers, read out of the
  process's memory and shown as trees, the way the RINGS panel shows rings.

The order: the process browser and the NeWS module first, read-only and useful at once; then
the paint record; then partial evaluation, as overlays through [Korz Prime](KORZ-PRIME.md)'s checks.

**The goal for every machine.** The same for any CPU, any application and any game: open
whatever is in its RAM as the things the program thinks it has, and drag them out, onto a floppy
image, into another program, or through a converter. The pieces are already in the cabinet: the
RINGS panel, the Applesoft readers, PIXIE's rings lifted out of a running PDP-7 into files
([MANIFESTO.md](MANIFESTO.md#every-machine-can-see-every-other-machine)), and the Apple's disk
formats as universal converters
([PRESERVATION.md](PRESERVATION.md#unpacked-images-an-escalator-not-a-blob)). Each new program
adds a module. Why this belongs to Korz is in
[case-instrumentation.md](https://github.com/SimHacker/moollm/blob/main/designs/korz/case-instrumentation.md).

## In the page

Built, in `apps/ties`:

- **A worker** ([sparc-worker.js](../../apps/ties/src/lib/sparc-worker.js)) runs the machine, as
  the PDP-10 page does, and draws the frame buffer on an `OffscreenCanvas` the page hands it:
  every 16 ms it puts the band of rows written since the last frame, and a cgthree color map
  change redraws the whole screen. Its speed is the cabinet's notched slider (`RateSlider`):
  .01× to .2×, the real machines by their MIPS (SS1, SS1+, SS2), 2× to 10×, and MAX, each a
  multiple of the model's own pace. Each runs the machine's clock at that pace, idle time
  skipped up to it, so anything timed by `sleep` (PSIBER's demo, animations, the clock) runs
  at the slider's speed. MAX is flat out: idle time jumps to the next timer, so the machine's
  clock, `sleep` and timed games race, at 460× an SS2 and a busy host core with nothing to do.
  For a second after a key or a mouse button idle time keeps the wall clock, for double
  clicks; a held key keeps it anyway (`keysDown`). Pointer motion does not count: the
  browser's cursor resting on the screen sends it all the time.

  AUTO, the button beside the slider and the default, runs busy code as fast as it can and
  lets idle time pass at the wall clock's pace (the board's `idleBudget`). It is off the
  slider because it is fastest at busy code and 1× at idle time, so a timed demo runs at 1×.
  SunOS's idle loop is found reliably (the idle skip above), so the worker sleeps through it,
  and the window system's key repeat and double clicks, timed by the machine's clock, work.
  Waiting for the disk is not idle time: while an ESP event is pending the idle loop jumps
  without the budget, so the emulated disk stays instant. On the saved desktop, idle, AUTO
  takes 4% of a core of an M4 Max and MAX 72%; power-on reaches `login:` in under 25 seconds
  at AUTO.
- **The disk** is read by synchronous HTTP range requests in 64 KB chunks. A fetched chunk,
  and the PROM, NVRAM, FCode and snapshot, are appended to a cache in the browser's origin
  private file system, keyed by the file's sha1, and read back on the next visit. Writes made by
  a machine booted from the image are appended to a separate log there and played back over the
  image on the next boot, which checks the file systems as after a power cut. A page that opens
  a snapshot keeps no log and starts from the snapshot each visit. The snapshot holds the
  kernel's memory, and blocks written after it on an earlier visit disagree with that memory:
  SunOS 4.1.3 panicked with "free: freeing free frag" on the SimCity page when they were
  replayed. Loading a snapshot from the Snapshots node stops the boot log for the same reason.
- **One screen at a time**, side by side, or one above the other: the toolbar's screens control
  picks the layout, kept in the browser, and a screen. An entry starts with its `runs.layout`
  (`one`, `beside` or `stacked`), else one at a time. Stacked, the screens are at full size and
  the Sun's desktop still runs left to right: off a side edge the pointer goes on at the other
  side of the next screen, and the page scrolls to it. One at a time, the row above the toolbar shows one screen, and the
  pointer locked to it going off its left or right edge brings in the screen on that side,
  arriving at the edge it came from; when the Sun's own cursor crosses to another of its screens
  (an X desktop over several), the page shows that one. Left to right is `runs.arrange`, else
  slot order. The SS2 has three SBus slots, all in use (bwtwo, cgthree, cgthree); there is no
  24-bit card in the emulator.
- **The keyboard and mouse**
  ([SparcMachine.svelte](../../apps/ties/src/lib/machines/SparcMachine.svelte)). Under the screen
  is the same toolbar and outline as the other machines: the screen, the guides, the run, the
  disk, snapshots, serial port A, and preferences, each node reorderable. Each guide in
  `packages/cabinet/guides` for the page's system is a node of its own, the page's own guide
  open the first time. Keys go to the Type 5 keyboard while
  the screen is focused, the pointer is locked, or nothing else on the page is taking them.
  `KeyboardEvent.code` becomes the Type 5 make and break codes. The key a host labels Delete
  arrives as `Backspace` and goes out as the Sun Delete key, scan code `0x42`, the DEL that
  SunOS erases with. `keyForChar("\b")` is scan code `0x2b`. Esc is the Type 5 Escape key.
  The pointer ([sparc-pointer.js](../../apps/ties/src/lib/sparc-pointer.js)): pointer lock off,
  the page sends where the browser's cursor is over the screen, and the worker sends the Sun mouse
  the difference from where it believes the Sun cursor is, after first pushing the cursor into
  the top-left corner to know where it starts. That is exact while the window system moves the
  cursor a pixel for a pixel, which the desktop snapshots have from `xset m 1 1`. The worker
  finds the cursor OpenWindows draws by its picture, learned from the first clean move, in the
  rows of the frame buffer that changed; once it follows, the browser's cursor is hidden over the
  screen. Each picture's hot spot is measured from where moves leave it. A jump of more than 48
  pixels that no motion caused, as Open Look makes onto a menu or a notice's default button and
  back, is a warp: the belief takes the new place and the Pointer lock button lights for a few
  seconds. A machine just resumed stops answering the mouse for about eight seconds after its
  first motion and drops most of what is sent meanwhile, so the worker nudges the mouse to and fro
  as it starts, until the cursor is seen to move. With the pointer locked, pushing against an edge
  counts ("Keep pushing") only once the Sun's own cursor is seen there, or gone from where it was
  last seen with motion enough since to have reached it; crossing to the next screen puts the
  Sun's cursor at the side it comes in by (`apps/ties/scripts/sparc-edge-check.mjs`). A button
  waits until the motion before it has gone out. Pointer lock on, motion is
  the browser's movement scaled to the frame buffer. `node scripts/sparc-pointer-check.mjs
  snaps/sunos413-desktop.zip` drives the pointer against a loaded snapshot as the page does,
  stops at fixed and random places (`SEED`), clicks Next Page in the Help Viewer, and has the
  Exit notice warp the pointer onto Cancel and back. L1-A sends Stop with A. Full screen is the
  screen and its bar, with the Sun keys on it.
  The Sun keys ([SunKeys.svelte](../../apps/ties/src/lib/machines/SunKeys.svelte)), in **The
  Sun keyboard** node: a short row, in a new player's toolbar and on the full screen bar (Esc,
  Stop, Again, Props, Undo, Front, Copy, Open, Paste, Find, Cut, Help, Compose, ◆ Meta and
  L1-A), and the whole Type 5 below it, pinnable as a panel: the left block, Help, Esc and F1
  to F12, Print Screen, Scroll Lock and Pause, the volume and power keys, the main block with
  Control by A, Caps Lock under Shift, Alt, the ◆ Metas, Compose and Alt Graph, the editing keys
  and arrows, and the numeric pad. A click presses a key and lets it go; Stop, the Metas, Shift,
  Control, Alt and Alt Graph stay down until the next key from the page or the host keyboard,
  so Stop, then A, is L1-A. The Caps Lock, Num Lock, Scroll Lock and Compose keys show their
  lights as the host last set them (`SunKeyboard.leds`, in the worker's `stats`; the PROM sets
  none). `apps/ties/scripts/sparc-keys-check.mjs` checks the row, the latching, L1-A, Option as
  Meta, the board, and that a click locks the pointer until "A click locks the pointer" is unchecked.
  Settings say what the page does to the keys and the pointer, each a checkbox at home in its
  node, pinnable, kept in this browser (Preferences resets them):
  - **A click locks the pointer** (The screen, and in the toolbar and the full-screen bar beside
    the Pointer lock button), on at first, so nobody has to leave the screen to lock: a click on
    the screen locks the pointer, and Escape lets it go. Off, a click only takes the keys, the
    Sun cursor follows the browser's, and Escape is just a key, for vi and Emacs; the Pointer
    lock button locks. An Escape that ends a lock says so under the screen for a few seconds,
    and whether the Sun got it. It was off at first for a while, kept as `sparc-lock-on-click`;
    it is kept as `sparc-click-locks` now, so a browser that never chose starts with it on.
  - **Option is the Sun's ◆ Meta** (The Sun keyboard), on at first: Option on a Mac, Alt
    elsewhere, goes out as the left or right Meta, so Emacs's M-x is Option-x. Off, Option and
    Alt chords stay the browser's. Command's always do.
  - **Keys at real speed** (Run), on at first: while a key is held down, the worker runs no faster than the
    wall clock. The boot PROM, SunOS's console and X repeat a held key after a delay timed by the
    machine's clock, so flat out a quick tap lasted long enough there to repeat ("wwwwoooorrrdddd"
    at the `ok` prompt). The checkbox lights while it is slowing the machine (the worker's `held`
    message). `apps/ties/scripts/openboot-keys-check.mjs` types at the PROM;
    `sparc-settings-check.mjs` checks both settings.
  - **Escape goes to the Sun too** (The screen), on at first: off full screen the browser keeps Escape for
    ending pointer lock, and no page can stop it. With this on, a lock that ends unasked while the
    page has the focus presses the Sun's Escape, unless the browser handed the key on as well, so
    vi and Emacs get theirs; the Pointer lock button (or a click, with that checked) locks it again. Full screen,
    Keyboard Lock (`navigator.keyboard.lock(['Escape'])`, Chrome) gives the page Escape, so a press
    is the Sun's and holding it down lets go. Ctrl-[ is Escape to vi and Emacs in any case.
  "Screen in its own tab" moves the screen into a normal tab of its own, in front
  ([node-window.js](../../apps/ties/src/lib/node-window.js)), to drag out of the window, onto
  another monitor, into a tab group, and fill it there, and "Back to the page", or closing that
  tab, brings it back; the page keeps its
  toolbar and outline. Each place makes a new canvas and hands it to the worker with `view`,
  and the place left sends `unview`; with no view the worker draws nothing. The window has its
  own Pointer lock, Full screen and Sun keys, since each needs a click in that window; its keys
  are all the Sun's but Command ones, and Option ones when Option is not the Sun's Meta; the picture keeps its shape in a window of another
  shape, and the pointer's mapping allows for the bars beside it. The speaker plays while either
  the page or the window is in sight.
  A machine can have two screens, a card per SBus slot from `runs.screens` (the first is the
  console): `runs.show` says which are above the toolbar at the start, and the others wait in
  their own outline nodes, closed and not drawn. Each screen has its own node, its own tab
  and its own buttons; the toolbar's act on the screen last used. The Sun mouse is on one screen,
  `runs.desktop`; a click on another gives it the keys and nothing else, and "The mouse here" in
  its node moves it. `sparc-prom.mjs --fb bwtwo,cgthree` runs the harness with both and writes a
  PNG of each (`x.s1.png`, `x.s2.png`). [screens-check.mjs](../../apps/ties/scripts/screens-check.mjs)
  checks it headless, and [screen-window-check.mjs](../../apps/ties/scripts/screen-window-check.mjs),
  with `URL` on a one-screen page, the single screen. The CPU's direct path into frame buffer
  memory holds one card's at a time and forgets the other's pages when it changes
  (`rememberFrame` in `sun4c.ts`).
- **Looking inside** ([SparcSunos.svelte](../../apps/ties/src/lib/SparcSunos.svelte),
  [SparcMemory.svelte](../../apps/ties/src/lib/SparcMemory.svelte),
  [SparcMap.svelte](../../apps/ties/src/lib/SparcMap.svelte),
  [sparc-inspect.svelte.js](../../apps/ties/src/lib/sparc-inspect.svelte.js)). Three nodes read
  the machine without changing it, and only while they are open. The board's `peek`, `pteAt`
  and `mapOf` (sun4c.ts) go through the segment map and the page map entries without setting
  the accessed or modified bits. The flush ASIs have no effect there either.
  - **SunOS**: the host name, uptime, load, free memory, the CPU's split between user, nice,
    system and idle since the last look, the kernel's rates, the disk transfers, and a process
    table with `ps -axl`'s columns. All of it comes from the kernel's memory
    ([sunos.ts](src/sparc/sunos.ts)), with nothing run on the machine. The `struct proc`
    offsets come from the disk's own `<sys/proc.h>`. The command name is `u_comm`, 876 bytes
    into the u area (`<sun4c/pcb.h>` makes the pcb 868 bytes), and `u_procp` has to point back
    at the proc for it to count. A process asleep long enough has its u area swapped out, so
    its name isn't in memory; `ps` gets that from swap. The same reader follows a process's
    u area to its open files, vnodes, inodes and sockets, names them from the kernel's name
    cache, and reads the bytes queued in a socket (`sunosFiles`, `sunosSocket`,
    `sunosQueued`). `mx files` and `mx net` print them
    ([LINES.md](LINES.md#mx-the-machine-x-ray-cli)).
  - **Memory**: code or words through the MMU, in any context. It follows the PC, shows the
    registers, and goes to branch and call targets when they are clicked.
  - **Virtual memory**: each context's ranges, where their frames are, and their bits.

  The names come from `/vmunix`'s symbol table ([symbols.ts](src/sparc/symbols.ts)). The
  worker reads it once from the boot disk's root through `@wwsff/sunos-ufs`, over a device that
  refuses writes. `Ufs.readRange` fetches only the header, the symbols and the strings, about
  170 KB of the 1.7 MB file. The names count only once the kernel in memory has the version
  string at `_version`. Kernel addresses then read as `_idle+64`, the code has `_swtch:` labels
  and `call f8049be8 <_runqueues>`, and the address box takes a symbol name. Solaris 2.1's
  kernel is not an a.out, so it has no names here yet.
- **Start from a saved machine.** An entry's `runs.snapshot` is a zip under `snaps/` in the pack directory,
  fetched whole and loaded after the machine is built, so the screen comes up where the
  snapshot was taken. `snaps/sunos413-openwin.zip` is SunOS 4.1.3 at the OpenWindows 3 desktop,
  made with:
  ```sh
  node scripts/sparc-prom.mjs --seconds 400 --fb cgthree --kbd --keys-at 230 "root\r" \
    --keys-at 245 "/usr/openwin/bin/openwin\r" \
    --save ~/GroundUp/git/sparcstation/snaps/sunos413-openwin.zip
  ```
  That zip is 6.9 MB. The page shows the desktop straight away, with nothing read from the disk image.
  Root's csh has `/usr/openwin/bin` and `/usr/openwin/demo` at the front of `path`, in the shell
  that is running and in `/.cshrc` for the next one. The OpenWindows demos are in
  `/usr/openwin/demo`. `/usr/demo` stays on the default path.
  `snaps/sunos413-shell.zip` is the same boot stopped earlier, at a root shell, before
  `openwin` is typed. From there OpenWindows is up in 42 emulated seconds
  ([BENCHMARKS.md](BENCHMARKS.md#openwindows-starting)).
  `snaps/openboot.zip` is the boot PROM at the `ok` prompt, with the SunOS disk still attached.
  `snaps/sunos413-desktop.zip` is the OpenWindows desktop with `xset m 1 1` typed into the
  cmdtool, so the mouse moves the cursor a pixel for a pixel, made from `sunos413-openwin.zip`
  with:
  ```sh
  node scripts/sparc-prom.mjs --fb cgthree --kbd --load ~/GroundUp/git/sparcstation/snaps/sunos413-openwin.zip \
    --mouse-fast-at 420 -1500 -1000 --mouse-at 430 120 40 --click-at 433 0 \
    --keys-at 436 'xset m 1 1\rclear\r' --seconds 450 \
    --save ~/GroundUp/git/sparcstation/snaps/sunos413-desktop.zip
  ```
  `snaps/simcity-hyperlook.zip` is that desktop with HyperLook SimCity's Welcome window and the
  scenario chooser up, from `--keys-at 451 'setenv DISPLAY unix:0\rcd /home/SimCity\r(./SimCity
  >& /tmp/simcity.log &)\r' --seconds 700` on `sunos413-desktop.zip`. The clock the PROM reads is this computer's time, set after the machine
  is built and again after a snapshot loads. A blank IDPROM is rewritten as a SPARCstation 1:
  format 1, Ethernet `8:0:20:0:0:1`, host id `51000001`.

Not built:

- **WebGPU** for the frame buffer ([above](#the-frame-buffers)).
- **The network** later: the LANCE on the cabinet's virtual network
  ([VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md)): rooms met through hyperties.org, WebRTC between
  cabinets, and 1:1 NAT in each, so every snapshot keeps `192.168.60.2` and is still its own
  machine on the wire. Then a NeWS client outside the machine can reach `xnews`, and SimCity
  can add a player on another person's SPARCstation.

## Order of work

0. **Gather.** The SS2 PROM, the bwtwo, cgthree and GX FCode PROMs, kept in
   [roms/](roms/) as the Apple ROMs are; SunOS 4.1.3, OpenWindows 3 and Solaris 2.2 media. Get
   MAME's SS1 running SunOS 4.1.x, TME's SS2 running NetBSD, and QEMU's SS-5 running OpenWindows 3
   on SunOS 4.1.4, and record traces from the first two.
1. **The integer unit and FPU**, with a SPARC disassembler, run against Unicorn.js on random
   instruction sequences and against the SparcV8_core vectors.
2. **The MMU and the board devices**, enough for the PROM's self-test and the `ok` prompt on
   `ttya`, in Node, compared with MAME's trace of the same PROM.
3. **DMA, ESP and a disk**: SunOS 4.1.3 boots to multi-user on the serial console.
4. **The bwtwo, the keyboard and the mouse**: the console on the screen, then OpenWindows 3
   in monochrome and NeWS.
5. **The page**: the worker, the display path, disks in the browser, start from a snapshot.
   All four are built ([In the page](#in-the-page)).
6. **cgthree**, then **GX**.
7. **The LANCE** on the WebSocket transport.
8. **Solaris 2.2** with OpenWindows 3.2.
9. **Korz.** The dimensions are the model, the processor mode, the current window
   ([KORZ-MACHINES.md](KORZ-MACHINES.md#where-it-goes) lists register windows for SPARC), and
   the ASI, which is already a coordinate on every load and store. The compiler's blocks end
   after the delay slot of their last branch, and a store into a page with compiled code
   invalidates the page. The interpreter can be generated from the sea
   ([by Korz hands](#the-interpreter-by-korz-hands)), and Self's code zone needs a policy of its
   own ([Self writes into its own code](#self-writes-into-its-own-code)).
10. **A CD-ROM drive [built in Node; the page next] (Don, 26 December 2026).**
    [src/sparc/cdrom.ts](src/sparc/cdrom.ts), a read-only SCSI target beside `ScsiDisk`, on
    target 6 where Sun put its CD drive: SunOS 4.1.4 finds `sr0 at esp0 target 6 lun 0` at boot,
    and `mount -r -t hsfs /dev/sr0 /cdrom` reads an ISO 9660 image
    ([probe-cdrom.yml](sparcstation/recipes/news-workstation/probe-cdrom.yml) checks a file's sum
    against the Mac's). It answers inquiry as Sun's Sony CDU-8012, a removable CD-ROM; reads in
    512-byte blocks as Sun's drives were set to, and in 2048 when a mode select asks; and takes
    read capacity, read TOC (one data track, in blocks or minutes, seconds and frames), start and
    stop with eject, and prevent and allow medium removal. It refuses writes, answers not ready
    with no disc, and unit attention once after a change. A recipe puts a disc in with
    `machine.cdrom` and changes it with `event: [cdrom, insert, IMAGE]` or `[cdrom, eject]`; a
    snapshot keeps the drive's state and not its disc. The drive must be there when the kernel
    probes, so a recipe that uses it starts from power on or from a snapshot made with a drive.
    Next: the page's worker with a CD from a URL or a dropped `.iso`, and the cart's CD packs
    ([CARTRIDGES.md](CARTRIDGES.md)). Then Sun's own CDs install as they shipped: The Printer's
    Palette on SunOS 4.1, and NeWSprint 2.5 on Solaris 2.1 or later. The NeWSprint CD is no
    ISO: it is one UFS file system from its first block, with no label, written on Solaris 2 in
    June 1993, so SunOS mounts it with `mount -r -t 4.2 /dev/sr0 /cdrom` and
    [sunos-ufs](../sunos-ufs/) reads it on the Mac (`sunos-ufs ls newsprint-2.5.iso /`). Its
    software is SVR4 packages (SUNWabNPT, SUNWsteNP, printer sets for the SPARCprinter, the
    NeWSprinter 20, HP and PostScript printers) installed by `npcdm` or `npcdmanager`, so it
    waits for Solaris (step 8), except its PostScript, which is written for OpenWindows 3
    ([VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md), Sun's NeWSprint on OpenWindows 3's xnews).
    The Printer's Palette is on archive.org as a raw rip, 2352-byte sectors, which the drive
    reads as it is (`CdImageBlocks` in [scripts/sparc-host.mjs](scripts/sparc-host.mjs)); its
    UFS file system mounts on SunOS 4.1.4 with `mount -r -t 4.2 /dev/sr0 /cdrom`
    ([probe-cdrom-palette.yml](sparcstation/recipes/news-workstation/probe-cdrom-palette.yml)).
    It holds 33 products for SunOS 4.1: NeWSprint handlers for some 25 printers (Sun's
    SPARCprinter, Tektronix, CalComp, Seiko, Mitsubishi, Kodak, Talaris, Xerox and Versatec), four
    volumes of URW's F3 fonts (locked, each with `fontunlock`), CADleaf Plus (CAD files to raster
    and EPS), uShare (an AppleShare server on the Sun, a demo), and slide shows for each, run by
    `cdmanager` and `cdm`.

## To check

- Whether the GX's overlay and enable planes exist on the board or only in the driver.
- How SunOS 4.1.3 finds the window, context and PMEG counts.
- What stops MAME's SS2: boot `sun4_75` with `ss2-29.rom` beside `sun4_60` and compare.
- Which SunOS 4.1.3 and Solaris 2.2 images, and which OpenWindows 3 release, to install.

## Sources

- MAME, [sun4.cpp](https://github.com/mamedev/mame/blob/mame0289/src/mame/sun/sun4.cpp): model
  notes, SS2 MMU configuration, ASI names, PROM list; [PR 10788](https://github.com/mamedev/mame/pull/10788).
- Matt Fredette, [Emulate a SPARCstation 2 running NetBSD](https://people.csail.mit.edu/fredette/tme/sun4-75-nbsd.html) (2007).
- Fujitsu, [MB86901 product description](http://bitsavers.computerhistory.org/components/fujitsu/sparc/Fujitsu_MB86901_SPARC_Processor_Product_Description_1988.pdf) (1988);
  Cypress, [CY7C600 family user's guide](http://bitsavers.informatik.uni-stuttgart.de/components/cypress/sparc/1988_Cypress_RISC_7C600_Family_Users_Guide.pdf) (1988).
- sunhelp, [Frame Buffer FAQ](https://www.sunhelp.org/faq/FrameBuffer.html) and
  [Frame Buffer History](https://sunhelp.org/faq/FrameBufferHistory.html).
- Ken Hauck, [cg6reg.h](https://mirrors.nycbug.org/pub/The_Unix_Archive/Unix_Usenet/comp.sys.sun/1991-February/012271.html), comp.sys.sun, February 1991.
- SunFlash vol. 50 no. 7, [SunSoft's windows directions](http://egle.lanet.lv/ftp/sun-info/sunflash/1993/Feb/50.07.openwindows), February 1993.
- Gordon Irlam, [A Guide to Sun-4 Virtual Memory Performance](https://www.tuhs.org/Usenet/comp.sys.sun/1990-July/013390.html), comp.sys.sun, July 1990;
  Sid Stuart, [SparcStation 2 pmegs](https://sunmanagers.org/1990/0253.html), sun-managers, November 1990.
- Hal Stern, [sun4m Architecture Porting Guide](http://temlib.org/pub/SparcStation/Hardware/sun4m-guide.pdf), August 1992.
- Artyom Tarasenko, [Solaris/sparc under qemu how-to](http://tyom.blogspot.com/2009/12/solaris-under-qemu-how-to.html);
  John Millikin, [Running SunOS 4 in QEMU](https://john-millikin.com/running-sunos-4-in-qemu-sparc) (2023).
