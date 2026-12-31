# The Korz Commodore 64

A plan for a Commodore 64 emulator in TypeScript, built on the Korz 6502 that already runs the
Apple ][ ([src/korz/apple2/](src/korz/apple2/README.md)). It is for whoever builds it: what the
machine is, what the existing emulators teach, what makes loading slow, and the order to build it
in. The Machine Room runs SimCity on vc64web today ([apps/ties/C64.md](../../apps/ties/C64.md));
vc64web stays beside the new emulator as its oracle, as microM8 does for the Apple.

## Why build one

vc64web is excellent, and it is a sealed WebAssembly module. The Machine Room's other machines are
JavaScript in the page that anyone can read and change, one slot at a time. A Korz C64 gets what
they have:

- **Slots for everything.** A watch on an address, a trap on a KERNAL entry, a screen angel's
  hook, a faster loader: each is a slot installed in the sea, not a patch to the emulator
  ([KORZ-MACHINES.md](KORZ-MACHINES.md)).
- **The page's own tools.** Inspect, dump, snapshots and save files
  ([KORZ-INSPECT.md](KORZ-INSPECT.md), [SAVE-FILES.md](SAVE-FILES.md)), journals and replays, and
  the screen angels reading memory, not pixels.
- **Files that come alive.** The C64's disks, SimCity's cities and Little Computer People's houses
  read and written in TypeScript ([src/c64/](src/c64/)), mounted straight into the drive and
  carried to the other machines: the SimCity Time Capsule ([ROADMAP.md](ROADMAP.md), §19).

## Where the load time goes

SimCity took over a minute to come up on vc64web at real speed, and five seconds at full speed.
Most of that minute is not the CPU. The 1541 talks to the C64 over a serial bus, bit by bit,
and the KERNAL's own protocol moves about 400 bytes a second. SimCity also spends a long stretch
building its map on a 1 MHz 6502.

Every accurate emulator is that slow at real speed, so the fix is in how fast it can run when
nobody is watching each frame. There are three ways, and the Korz C64 has all three:

- **Run flat out.** The page runs the machine as fast as it can until the program is ready, as
  the Apple does for Little Computer People. The Korz 6502 runs the Apple at 30 to 90 times real
  speed ([BENCHMARKS.md](BENCHMARKS.md)). The C64 has more chips to keep in step, so the target
  is 20 to 50 times.
- **A virtual drive.** A slot on the KERNAL's LOAD, or on the serial bus itself, hands the file
  over at once. Programs that load through the KERNAL load instantly. Programs with their own
  fast loader still need the real drive.
- **The real drive, compiled.** The 1541 is a second 6502 with two 6522 VIAs and a GCR disk. The
  Korz compiler compiles its code too, and the drive runs only when the bus needs it.

## The machine

The parts, and what each needs to be right. The references are the standard ones every emulator
author reads; each is named so a builder can find it.

### The CPU and the memory map

- **The 6510.** The 6502 with an I/O port at $00 and $01, whose low three bits bank the ROMs and
  I/O. Undocumented opcodes matter on the C64: games and loaders use them. The Korz 6502 already
  passes SingleStepTests' NMOS set, every bus cycle.
- **The PLA.** Maps the 64K: RAM, BASIC at $A000, the KERNAL at $E000, the character ROM or I/O at
  $D000, by the $01 bits and the cartridge's GAME and EXROM lines. Its table is small and exactly
  known, which makes it a Korz guard, not code.
### Video and sound

- **The VIC-II** (6569 PAL, 6567 NTSC). The hard part. It steals cycles from the CPU on bad lines
  and for sprites, so the CPU's timing depends on what is on the screen. Text, bitmap and
  multicolor modes, eight sprites with collisions, raster interrupts, and the border tricks that
  demos use. The reference is Christian Bauer's "The MOS 6567/6569 video controller (VIC-II) and
  its application in the Commodore 64" (1996), cycle by cycle.
- **The SID** (6581, 8580). Three voices, their envelopes and the analog filter. reSID, by Dag
  Lem, is the reference model; the browser plays it from an AudioWorklet.
### Timers, keyboard and the drive

- **Two CIAs** (6526). Timers, the keyboard matrix and joysticks on CIA 1, the VIC bank and the
  serial bus on CIA 2, and the time-of-day clocks.
- **The 1541.** A 6502, 2K of RAM, the DOS ROM, two 6522 VIAs (one for the serial bus, one for
  the head and motor), and the disk itself as GCR bit streams. A .d64 holds sectors and is turned
  into GCR on the fly; a .g64 holds the bit streams, copy protection and all.
- **The rest.** The datasette, the cartridge port (Action Replay, freezers, game cartridges), the
  1351 mouse, the REU, and the user port.

## What the 6502 already has

The C64's chips steal cycles from the CPU through one pin, RDY. The VIC-II drops BA three cycles
before a bad line or a sprite fetch. The 6510 finishes any writes it is in the middle of, since
an NMOS 6502 ignores RDY on a write, and stops on its next read until the VIC-II lets go.

The Korz 6502 has that pin already, as `ready`, in both rungs. In the switch
([m6502.ts](src/m6502/m6502.ts)) every read is `do { cycles++; bus.read(a) } while (!ready)`, and
a write never waits. The compiler ([compile65.ts](src/korz/compile65.ts)) writes the same loop
into every read it inlines. The 6502 needs no change to be a 6510 that a VIC-II can stall.

What the C64 adds is on its board, not in the CPU:

- **The bus clocks the VIC-II.** Each cycle's read or write first brings the VIC-II up to that
  cycle, and the VIC-II sets `ready` for it. While it holds the bus, the CPU's repeated read
  touches nothing: on a real C64 the CPU is off the bus then, so a CIA's register that clears on
  read is not read twice.
- **The 6510's port** at $00 and $01 is two bytes on the board, banking the PLA.
- **The VIC-II catches up lazily.** It need not run every cycle as code: it can run to the cycle
  an access lands on, or to the next bad line, sprite fetch or raster interrupt, whichever comes
  first. That keeps the per-cycle cost low when the screen is not changing.
- **The 1541 is a second Korz 6502**, on its own bus. The two meet only at the serial port, so
  each runs ahead until the other touches it.

In Korz terms, who is on the bus is a coordinate, and the VIC-II's turn is a slot over the cycle,
not a special case inside the CPU ([KORZ-MACHINES.md](KORZ-MACHINES.md)).

The Apple ][ loses nothing. Its board never clears `ready`, the loop's one test was there when
[BENCHMARKS.md](BENCHMARKS.md) measured it, and the C64's board, VIC-II, CIAs and drive are new
files the Apple never loads.

## The emulators, and what each teaches

Browser-runnable or not, these are the ones to read before building. Each has made choices the
Korz C64 can learn from, and their source is the place to check a hard case.

- **VICE** (since 1993; x64sc is its cycle-exact C64): the reference for compatibility, and its
  test programs (vice-emu testprogs) are the test suite every C64 emulator runs.
- **VirtualC64**, Dirk W. Hoffmann (since 2006), and **vc64web**, mithrendal's browser port: a
  clean C++ design, cycle-exact, already in the Machine Room as the oracle.
- **Hoxs64**, David Horrocks: Windows, famous for the accuracy of its VIC-II and disk timing.
- **Denise**, PiCiJi: a modern cycle-exact C64 and Amiga emulator, with careful SID and drive work.
- **Frodo**, Christian Bauer (1994): the line-based emulator from the author of the VIC-II paper,
  with a single-cycle mode. It shows how far a simpler model gets.
- **CCS64**, Per Håkan Sundell: one of the first cycle-exact ones.
- **micro64**, **Z64K**, **EmuC64**, **MAME**'s c64 driver: other careful takes, each with its
  own documentation of corner cases.
### Small and in the browser

- **chips**, Andre Weissflog (floooh): small C headers, a C64 among them, compiled to WebAssembly
  in a few kilobytes. It shows the chips as pin-level functions, one call per cycle.
- **JavaScript and TypeScript ones**: viciious (luxocrates), ts-emu-c64 (davervw), c64-emu
  (nippur72), c64js, JaC64 (a Java applet, the first in a browser). They show what the browser
  costs, and where a straight port of a C design is slow in JavaScript.

The Korz C64 is written from the chips' documentation and these emulators' published behavior,
in its own design. It credits every one it learns from, in the code where the lesson is used, in
the docs and on its page.

## The plan

Each stage ends with a test that passes and something on the page. Stages 1 and 2 are built
([src/korz/c64/](src/korz/c64/README.md)): the KERNAL boots to READY on both Korz rungs, and
SimCity's original disk loads through the virtual drive and reaches its edit screen in 0.84
seconds on an M4 Max, 34 times real speed. The page comes in stage 7.

### First, SimCity

1. **The board, to READY.** The 6510's port, the PLA, 64K of RAM, the three ROMs, CIA 1's timer
   interrupt and the keyboard matrix, and a VIC-II that draws text mode a line at a time. The
   KERNAL boots to `READY.`, a typed `PRINT 2+2` answers 4, and the picture matches vc64web's.
2. **The virtual drive.** Device 8 as a slot on the KERNAL's serial calls, reading a .d64 with
   [d64.ts](src/c64/d64.ts). `LOAD"*",8,1` is instant. SimCity's disk is the test: if its loader
   goes through the KERNAL, it comes up in a second.
### Then, every program

3. **The VIC-II, cycle-exact.** Bad lines, sprites, collisions, raster interrupts, all modes. The
   VICE VIC-II test programs pass, and SimCity's screens match vc64web's frame for frame. The
   pixels can go to the GPU (below).
4. **The CIAs and the 6510, whole.** Both CIAs exactly, TOD, undocumented opcodes, the Lorenz
   test suite (Wolfgang Lorenz's 6502 and CIA tests) passing.
5. **The SID.** A reSID-style model in an AudioWorklet, both chips. SimCity's sound and
   the SID test tunes sound right beside vc64web's.
6. **The real 1541.** Its 6502 and two VIAs, GCR from .d64 and .g64, the serial bus at the
   bit level. Fast loaders and copy protected disks load. The drive's code is compiled, and the
   drive sleeps when the bus is idle.
7. **The Machine Room.** The C64 page switches between vc64web and Korz. Snapshots, save files,
   journals, the screen angel's hooks, disk writes kept in the browser, and the Time Capsule's
   city files in and out of the drive.

## The picture on the GPU

The VIC-II suits a GPU unusually well. What it draws on a line is fixed by a few things: its
registers, the 16K bank it reads, color RAM, and the bytes its bad lines fetched. None of it
depends on the pixels next to it. So the CPU side keeps the VIC-II's timing, the bad lines, the
stolen cycles, the raster interrupt and the registers as they change, and logs each change by
raster line and cycle. Once a frame, the page sends the GPU the bank, color RAM and that log, and
one WebGPU pass draws every pixel of the frame: border, text, bitmap and sprites, with priorities.

Mid-line changes, the border tricks and FLI, are cycle stamps in the log, so the shader sees them
where they happened. Sprite collisions are the one thing the CPU reads back during the frame, so
those stay on the CPU side, or come from the previous frame's pass where a program allows it. On a
browser without WebGPU, the same log draws in JavaScript, as stage 1 draws today.

## Size

Stages 1 and 2 are a few days: the board is small and the 6502 is done. Stage 3 is the most work,
a couple of weeks to match the VIC-II test programs. Stages 4 and 5 are about a week each, and
stage 6 another one or two. With the page integration, the whole machine is one to two months of
steady work, with SimCity running on it from stage 2.
