# Benchmarks

Every speed measurement of the cabinet's emulated machines, in one place. The numbers are
copied from the notes where each was first measured, which are linked, and those notes have the
details of the method. When a number changes, change it there and here.

The real machines, for scale:

| Machine | Speed |
|---|---|
| PDP-7 | about 0.3 million instructions a second; a 1.75 µs memory cycle |
| Apple ][+ | 1.020 MHz |
| Commodore 64, PAL | 0.985 MHz |

## Running them

| Command | What it measures |
|---|---|
| `npm run bench:korz` | the PDP-7 on UNIX v0, every rung ([korz-bench.mjs](scripts/korz-bench.mjs)) |
| `node scripts/korz-bench.mjs hand` | the PDP-7 on `ULTIMATE-HAND` in Forth |
| `node scripts/korz-bench.mjs turing` | the PDP-7 with the Turing engine running free |
| `node scripts/apple-bench.mjs` | the Apple ][ on every Korz rung ([apple-bench.mjs](scripts/apple-bench.mjs)) |
| `node scripts/c64-bench.mjs` | the Commodore 64 on every Korz rung ([c64-bench.mjs](scripts/c64-bench.mjs)) |
| `node scripts/microm8-bench.mjs` | microM8's WebAssembly build ([microm8-bench.mjs](scripts/microm8-bench.mjs)) |
| `node scripts/sparc-bench.mjs` | the SPARCstation 1 on the saved OpenWindows desktop ([sparc-bench.mjs](scripts/sparc-bench.mjs)) |
| `node scripts/sparc-busy-bench.mjs` | the SPARCstation 1 starting OpenWindows, in Node ([sparc-busy.mjs](scripts/sparc-busy.mjs)) |
| `node scripts/sparc-busy-chrome.mjs` | the same in headless Chrome, in a worker the ties dev server serves |
| `node scripts/sparc-mix.mjs` | what the SPARCstation runs while OpenWindows starts: straight runs, hot code, mix |
| `node scripts/sparc-lockstep.mjs` | compiled blocks against the interpreter, the same run side by side; prints the first difference |

`korz-bench.mjs --record` appends a result to [bench-results/korz.jsonl](bench-results/korz.jsonl)
with the commit, the Node version and the machine. `--check` compares a run with the last one
recorded on the same machine, Node version, workload, rung and step count, and fails if the end
state changed or the time per step is more than 10% slower.

## The four rungs

The same core image runs on four implementations of the CPU, each checked against the one below
it on the same bytes.

- **switch**: `Pdp7`, a straight port of SIMH's PDP-7, a switch on the opcode
  ([plugins/pdp7.ts](src/plugins/pdp7.ts)). For the Apple, the hand-written 6502
  ([m6502.ts](src/m6502/m6502.ts)).
- **interpreter**: Korz, the instruction set as a table of guarded slots, searched on every
  dispatch. It is the oracle, slow on purpose.
- **resolver**: the same table compiled into one function per operation
  ([korz/pdp7.ts](src/korz/pdp7.ts), [korz/m6502.ts](src/korz/m6502.ts)).
- **compiler**: a straight run of instructions pasted into one JavaScript function
  ([compile7.ts](src/korz/compile7.ts), [compile65.ts](src/korz/compile65.ts)). The live pages
  run on this one.

## PDP-7

Nanoseconds per emulated instruction, including all the devices. Node 26, Apple M4 Max. A new
machine each round, best of rounds 2 to 5, devices event-driven, each workload and rung in its own
process. Repeated runs differ by up to 8%. From [KORZ-DISPATCH.md](KORZ-DISPATCH.md) and
[A sea of slots](SEA-OF-SLOTS.md#the-numbers).

| Workload | switch | compiler | resolver | interpreter |
|---|---:|---:|---:|---:|
| UNIX v0 boot, 3M instructions ([live](https://hyperties.org/machine/unix/)) | 11 | 5 | 30 | 777 |
| Forth with the 340, DataHand and Ultimate Machine, 10M ([live](https://hyperties.org/machine/ultimate-hand/)) | 21 | 13 | 44 | 763 |
| Turing engine running free, 5M ([live](https://hyperties.org/machine/turing/)) | 67 | 71 | 118 | 1,210 |

The same, in instructions a second:

| Workload | switch | compiler | resolver | interpreter |
|---|---:|---:|---:|---:|
| UNIX v0 boot | 92 M | 189 M | 34 M | 1.3 M |
| Forth, `ULTIMATE-HAND` | 47 M | 74 M | 23 M | 1.3 M |
| Turing engine | 15 M | 14 M | 8.5 M | 0.83 M |

On UNIX the compiler is about 600 times a real PDP-7, and the interpreter about four times. On the
Turing engine the compiler ties the switch, because the engine needs attention every three cycles,
so a compiled run is three instructions long. All four rungs end every workload in the same state:
the same PC, and on the other two workloads the same press count and frames, or the same
transition count, state and head.

### How it got there

From [KORZ-MACHINES.md](KORZ-MACHINES.md) and [KORZ-DISPATCH.md](KORZ-DISPATCH.md). UNIX v0 unless
it says otherwise.

| Change | Before | After |
|---|---:|---:|
| Profiling the resolver: inlined index computation, `bind` instead of a generation check, fetch as a coordinate on `read`, one set of generated functions shared by every machine | 105 ns | 46 ns |
| Event-driven devices: the resolver | 46 ns | 29 ns |
| Event-driven devices: the switch | 30 ns | 15 ns |
| The 340 running ahead from a snapshot, `ULTIMATE-HAND`: the switch | 75 ns | 23 ns |
| The 340 running ahead from a snapshot, `ULTIMATE-HAND`: the resolver | 102 ns | 43 ns |
| Node 20 to Node 26: the switch | 15 ns | 11 ns |
| The compiler, against the switch's 11 ns | | 5 ns |

A second machine in the same process once ran at 71–80 ns a step against the first one's 55,
because each machine's slots were its own closures and V8 gave up on call sites that saw a
second target. Building every slot function once per process fixed it. Now later machines are
faster than the first, which pays for warm-up.

### The Forth device

The device runs one Forth thread cell per fetch of NEXT. From [FORTH-DEVICE.md](FORTH-DEVICE.md).

| 30,000 passes of `I +` | PDP-7 cycles |
|---|---:|
| Mitch's kernel, in software | 890,000 |
| the Forth device, one cell a cycle | 107,000 |
| the Forth device, eight cells a cycle | 29,000 |

These are cycles of the emulated machine, not host time.

Host time is another matter (`node scripts/forth-device-bench.mjs`; Node 20, Apple M4 Max, three million passes, `100 0 DO 30000 BUSY
LOOP`, best of three after a warm-up, 29 December 2026):

| CPU | device off | one cell a cycle | eight cells a cycle |
|---|---:|---:|---:|
| `Pdp7` (switch) | 1,712 ms | | |
| Korz interpreter | 70,091 ms | 15,508 ms | 10,188 ms |
| Korz resolver | 4,859 ms | 1,603 ms | 1,098 ms |
| Korz compiler | **510 ms** | 1,119 ms | 643 ms |

The device cuts the emulated cycles by ten at every level (87.0 M, 9.0 M, 1.1 M) and is a win in
host time on the interpreter and the resolver, but on the compiler it is slower: its slot has
`run` and no `emit`, so each fetch of NEXT ends the compiled block and calls a TypeScript loop
that interprets the cells through `read` and `write`, where the host JIT cannot follow, while
without it the compiler compiles the word each `xct i 10` names (Mitch's tagged threaded code:
the thread cells are PDP-7 instructions). The fastest Forth is Mitch's kernel on the compiler,
3.4 times the switch and about 300 times a real PDP-7 (87 million cycles of 1.75 µs). An `emit`
for the device's primitives, or the planned thread block ([KORZ-COMPILER.md](KORZ-COMPILER.md#threaded-code-planned)),
is what would change that.

## Apple ][

Times a real Apple ][+. Node 20.19, Apple M4 Max. The Korz figures are the quicker round after a
cold one. microM8 is its WebAssembly build at warp 100: two seconds of its cycle counter once the
program is spinning, and the whole boot for DOS. From
[GO-AND-TYPESCRIPT.md](microm8/GO-AND-TYPESCRIPT.md#the-wasm-build-compared-with-the-korz-engines).

| Workload | switch | compiler | resolver | microM8 (Wasm) | interpreter |
|---|---:|---:|---:|---:|---:|
| `DEX` / `JMP` in RAM | 128× | 150× | 88× | 2.9× | 1.7× |
| DOS 3.3 boot to `]` | 80× | 38× | 70× | 2.5× | 1.9× |
| Applesoft `10 GOTO 10` | 93× | 78× | 68× | 2.9× | 2.1× |

Here the switch leads on the DOS boot and on Applesoft, and the compiler leads on the
two-instruction loop. The Korz switch computes the beam address on every bus cycle and still runs
near 130 million cycles a second. microM8's Wasm module is 41,316,183 bytes, and the Go runtime,
the scheduler and the garbage collector share its one thread with the CPU loop. Why it lands next
to the Korz interpreter is written up in
[GO-AND-TYPESCRIPT.md](microm8/GO-AND-TYPESCRIPT.md#the-wasm-build-compared-with-the-korz-engines).

### The same rungs, 31 December 2026

`apple-bench.mjs` again, on the same M4 Max and Node 20.19, for the C64 table below to stand
beside. Times a real Apple ][+:

| Workload | switch | compiler | resolver | interpreter |
|---|---:|---:|---:|---:|
| `DEX` / `JMP` in RAM | 259× | 296× | 188× | 1.6× |
| DOS 3.3 boot to `]` | 120× | 26× | 93× | 1.8× |
| Applesoft `10 GOTO 10` | 144× | 89× | 107× | 1.8× |

Every rung but the interpreter is faster than in the table above, by 1.5 to 2 times, with the
same Node. Why is not known yet; the table above stands as it was measured. The order of the rungs is the
same: the compiler leads only on the loop that stays in one block.

### A fast wait

When Little Computer People moves in, the page runs the Apple at max and paints one picture a
game second ([src/korz/apple2/README.md](src/korz/apple2/README.md#a-fast-wait)). The page's
status line shows the speed it is getting. On 21 November 2026, in Chrome on the same M4 Max, it
read 88.04 MHz while the guestbook side loaded and 30.49 MHz in the house. Those are readings of a
live page, not a benchmark.

## Commodore 64

The Korz C64 ([KORZ-C64.md](KORZ-C64.md)) on the same 6502 and the same rungs as the Apple. Times
a real PAL C64. Node 20.19, Apple M4 Max, 31 December 2026, the quicker of two rounds in a fresh
process per rung ([c64-bench.mjs](scripts/c64-bench.mjs)).

| Workload | switch | compiler | resolver | interpreter |
|---|---:|---:|---:|---:|
| `DEX` / `JMP` in RAM, CIAs and VIC-II running | 44× | 51× | 39× | 1.5× |
| KERNAL reset to `READY.` | 55× | 29× | 47× | 2.1× |
| BASIC V2 `10 GOTO 10` | 39× | 37× | 36× | 1.8× |
| SimCity, `LOAD"*",8,1` to its edit screen | 63× | 36× | 59× | 2.2× |

SimCity's line is 27.9 million emulated cycles, 28 C64 seconds, nearly all of it the game
building its map. The switch runs it in 0.40 seconds, the compiler in 0.70. Its eight files come
through the virtual drive, so loading them costs nothing.

### Beside the Apple

Per cycle the C64 runs at a third to a sixth of the Apple's speed on the same rung. The 6502 is
the same; the difference is the board. Every C64 cycle calls into two CIAs and the VIC-II, where
the Apple's board computes one scanner address. Stage 3's VIC-II, which runs ahead to its next
event instead of being called every cycle (KORZ-C64.md, "What the 6502 already has"), is where
that cost comes back.

The rungs fall in the Apple's order. The switch leads everywhere but the tight loop: the KERNAL,
BASIC and SimCity are full of `JSR`, `RTS` and interrupts, which end a compiled block.

### Beside vc64web

vc64web, VirtualC64 in WebAssembly, at full speed (WARP_ALWAYS) in headless Chrome on the same
M4 Max, its cycle counter over ten seconds of wall time:

| Workload | vc64web at full speed | Korz switch | Korz compiler |
|---|---:|---:|---:|
| BASIC V2 `10 GOTO 10` | 31× | 39× | 37× |
| SimCity, `LOAD"*",8,1` to its edit screen | 5 to 7 s | 0.40 s | 0.70 s |

The two aren't the same machine, and the table says so. vc64web draws by the cycle, models the
SID and runs a real 1541, whose CPU and serial bus it emulates bit by bit; the Korz C64 draws by
the line, and its drive is the virtual one. So for SimCity vc64web runs 78 to 125 million
emulated cycles, most of them the 1541 sending eight files over the serial bus, where the Korz
C64 runs 27.9 million. On BASIC, where the drive is idle, the two are close: the Korz switch in
Node is a little ahead of the Wasm build in Chrome.

The SimCity figure for vc64web is from the dev server earlier the same day, polled every
second and a half. The same steps against hyperties.org in headless Chrome stayed on SimCity's
title screen with the clock running at full speed, and why is not known yet; the C64 page in a
browser loads it.

## NES

The Korz NES ([KORZ-NES.md](KORZ-NES.md)) running SimCity's city, on the compiler. Times a real
NES, 60 frames a second. Node 20.19, Apple M4 Max, 31 December 2026.

| Run | Times real |
|---|---:|
| The city, every frame drawn | 15.7 to 16.1× |
| The same, nothing drawn (a tangent run's numbers only) | 17.7× |
| Five tangent questions of ten seconds each, the side machine kept warm | 23.6× |

Drawing nothing leaves the city byte for byte the same in SimCity, which a test checks. A CPU
profile of the city: the compiler's dispatch between blocks 28 %, the PPU's drawing 17 %, the
board's reads 9 % and the MMC5's 7 %, compiling 3.5 %.

### Blocks kept for each bank

SimCity calls across the MMC5's banks, and a bank switch changes the code at an address. Before the
compiler knew about banks, a run built 2,794 blocks and dropped 443 of them: each far call found
the other bank's block at its address, failed its check, and built it again. The bus now says which
bank is at an address (`Bus.bankAt`), and each block remembers the bank it was compiled from. The
compiler's table of 65,536 entries holds the block for the bank there now; when the bank differs,
that block is set aside in a map keyed by bank × 65,536 + address, and the right one comes back
from it. The lookup in the common case is the one array read it always was, plus a call to
`bankAt`.

| The same run | Built | Dropped | Brought back from another bank |
|---|---:|---:|---:|
| One table for every bank | 2,794 | 443 | — |
| Blocks kept for each bank | 2,454 | 0 | 668 |

That is the city about a tenth faster above, and the tangent questions gain the most, 19 to 22× before
and 23.6× now, since their side machine switches banks as often and has less time to warm up.

### Pulling state from the live machine

A tangent run brings its side machine up to date before each question. Saving a snapshot of the
live machine and loading it copies out the whole state first, the MMC5's 64K of RAM with it. Pulling
reads straight from the live machine (`Nes.pull`, `NesMachine.pull`, which `Tangent` uses when a
machine has it). Both write only the RAM that differs and keep the compiled code unless what it came
from changed, so the side machine's code stays warm either way: in 200 takes two frames apart, the
code's count moved between 0 and 12 times, and no block was dropped.

| Bringing the side machine up to date | Each take |
|---|---:|
| Save the live machine, load the snapshot | 40 to 43 µs |
| Pull from the live machine | 16 to 20 µs |

Against a question of even five frames, 3 to 6 ms, either is small. Pulling matters for many short
questions, such as a preview that asks one frame ahead for each of a dozen choices.

## SPARCstation 2, the NeWS workstation

The machine the Machine Room runs: an SS2 with 64 MB, SunOS 4.1.4 and OpenWindows 3. Measured by
the recipe runner, whose report gives emulated seconds per wall second, 60 emulated seconds from a
saved snapshot (`probe-bench-ow3.yml` and `probe-bench-ow3-simcity.yml` in
`sparcstation/recipes/news-workstation/`). Node 20.19, Apple M4 Max, 1 January 2027.

| From the snapshot | Times a real SS2 |
|---|---:|
| SimCity for HyperLook running Detroit (`simcity-hyperlook-detroit`) | 6.1× |
| The OpenWindows 3 desktop, idle (`news-workstation-snapshotted`); the idle loop skips to the next interrupt | 184× |

## SPARCstation 1

The saved OpenWindows desktop, `snaps/sunos413-openwin.zip`, with the cgthree, the Type 5 keyboard
and the mouse, and disk writes kept in memory. Node 20.19, Apple M4 Max.
[sparc-bench.mjs](scripts/sparc-bench.mjs) warms up for 2 emulated seconds, then times three runs
of 8 emulated seconds. The multiple is instructions a second divided by 20 million, the SS1's
clock. The best of the three rounds is the one in the table.

| | 8 emulated seconds | MIPS | × an SS1 |
|---|---:|---:|---:|
| Every instruction, including the idle poll | 2354 ms | 68.0 | 3.40 |
| The idle poll jumps to the next interrupt | 36 ms | 4468 | 223 |
| The same, and RAM translations are cached | 25 ms | 6377 | 319 |
| RAM pages cached, common instructions in the dispatch loop | 22 ms | 7381 | 369 |

The first round after the change took 155 ms (52×) while the host was still warming up. The
second and third were both 36 ms, 223× and 220×. Sampling the PC every 4000 instructions for one
more emulated second lands 99.7% of the samples on `f8110500`, the delay slot of the idle branch.

One emulated second with the skip and without it ends on the same timer counts, the same page
tables and the same screen. Five words of RAM differ. They are saved PCs inside that idle loop:
the clock interrupt arrives at the branch instead of at whichever instruction the poll had
reached.

The skip runs when a backward branch within 96 bytes has been taken twice, the instructions
executed between the two trips are loads, `sethi`, tests that write `%g0` and branches, and the
delay slot does not load or store. The jump stops at the sooner of the next counter-timer limit,
the next serial event and the next scheduled device event, and the two counters advance by that
many microseconds together. A loop that counts a register down still runs one instruction at a
time. The counter-timers used to step one microsecond at a time, which is 20 cycles, so the jump
was also a change to how those counters advance.

The cached row keeps sixteen instruction pages and 8192 data translations. The best round was
25 ms (319×). The round before it was 27 ms (293×). The clock interrupt is the work that is left
in this benchmark, and it got faster with the cache. The 99.7% sample on `f8110500` did not move.

The last row adds a 64-page cache of RAM on the CPU, so a load or store of a page already
translated does not call the bus, and runs the common arithmetic, branches, calls and cached
loads and stores in `run` with `pc`, `npc`, the condition codes and the cycle count in local
variables. A miss, a trap, a privileged instruction, or the lap the idle check is still
recording, still goes through `step`. The best round was 22 ms (369×). The best of the run
before it was 22 ms (365×). The first round of each was 109 ms and 111 ms while that loop was
still being compiled. The sample on `f8110500` stayed at 99.7%.

### A cold boot

The first 3 emulated seconds from reset, on the same disk and the same Node, with no snapshot.
That stretch is OpenBoot running its Forth. At 3 seconds the PC is `ffef0004` in every run, the
second instruction of the inner interpreter: fetch a token, fetch its handler, and jump to it.

| | 3 emulated seconds | MIPS | × an SS1 |
|---|---:|---:|---:|
| A page-table walk on every access | 905 ms | 66.3 | 3.32 |
| Translations cached | 538 ms | 112 | 5.58 |
| RAM pages cached, common instructions in the dispatch loop | 435 ms | 138 | 6.90 |

The cached figure is the quicker of two warmed runs (538 ms and 544 ms). In the second that
follows, about half the samples are the seven instructions of that inner interpreter, and the
other half are the token bodies, spread over about fourteen pages. The last row is the quicker
of two warmed runs (435 ms and 438 ms), and the PC at 3 seconds is still `ffef0004`.

### OpenWindows starting

`snaps/sunos413-shell.zip` is SunOS 4.1.3 at a root shell, `ss1#`, 242 emulated seconds from
reset, before `openwin` is typed. It is 3.3 MB. From that snapshot the benchmark types
`/usr/openwin/bin/openwin` and watches the screen. The pixels stop changing at 42 emulated
seconds, and they are still the same at 99 seconds. The picture then is the console `cmdtool`,
File Manager at `/`, Help Viewer on page 1 of 45, and the wastebasket. With the translation
caches, two runs took 7.6 and 7.7 seconds of host time, 5.5× and 5.4× an SS1, 110 and 109 MIPS.
A profile of that startup put 42% of the host samples in the dispatch, 17% in loads and stores
and 4% in the branch condition. The instruction cache missed 0.67% of 455 million fetches, and
the translation cache walked the page tables for 3.0% of 91 million data reads. The frame
buffer was written 1.7 million times. A 64-page cache of RAM, and running the common
instructions inside the dispatch loop, brought two further runs to 5.9 and 6.0 seconds, 7.1×
and 7.0× an SS1, 141 and 139 MIPS. Caching frame-buffer pages, so a pixel store skips the page
walk, left a later run at 5.9 seconds: the startup writes the screen 1.7 million times, and that
is not where the seconds go. Multiply steps, doubleword loads and stores, `SAVE`, `RESTORE` and
the cache-flush stores were the instructions still leaving that loop: together 22 million of the
30 million that did, over those 42 seconds. Running them in the loop as well left two runs at
5.9 and 6.0 seconds, the same picture. A profile of the first 20 seconds then put 67% of the
samples in the dispatch loop and 6% in the rest of the interpreter. Keeping the current
instruction page in the loop, so those instructions do not look the tag up again, brought three
runs to 5.6, 5.7 and 5.8 seconds, 7.5×, 7.4× and 7.3× an SS1, 150, 148 and 145 MIPS. The changed-pixel counts at
20, 30, 40 and 42 seconds are
the same as the earlier runs. The splash with the OpenWindows 3 logo is on the screen at 20
emulated seconds, and the `cmdtool` is up at 30.

### OpenWindows starting, timed by a script

`sparc-busy.mjs` is the run above as a script that Node and a browser's worker both run: load
`snaps/sunos413-shell.zip`, type `/usr/openwin/bin/openwin`, run 42 emulated seconds flat out. A
warm-up run, then each timed run from the snapshot again. It ends by hashing the cgthree's
memory, the registers and the cycle count, so a change to the emulator can be checked to end in
the same state; every run below ended in `eba4401e`. The multiple of an SS1 counts emulated
cycles, the idle skip's included; "run" counts the cycles instructions took (a load takes 2, a
store 3), 620 million of the 840 million cycles, the rest being the idle skip. Apple M4 Max, best
of two timed runs, 5 December 2026.

| | Node 20.19 | Chrome 151 |
|---|---:|---:|
| Before | 4.99 s, 8.4× an SS1 | 4.55 s, 9.2× an SS1 |
| A window change takes a row of maps (below) | 4.62 s, 9.1×; 134 MIPS run | 4.32 s, 9.7×; 144 MIPS run |

A V8 profile of the first column put 76% of the samples in the CPU's run loop, and 11% in
`windows()`, which copied the two 32-entry register maps on every `SAVE`, `RESTORE`, trap and
`RETT`. The maps are now built once for each CWP, and a window change takes a row. Of the rest
of the run loop, the loop's own checks (the limit, the interrupt test, the annul test, the fetch
tag and the fetch) were about 30% of the samples: the dispatch that compiling removes.

`sparc-mix.mjs` runs 10 million instructions one at a time from 20 emulated seconds and leaves
out SunOS's idle loop, which `run(1)` cannot skip. Of the 4.7 million that remain, 45% are in
supervisor mode. The straight runs between control transfers average 4.8 instructions; half
of the instructions are in runs of 5 or fewer and 90% in runs of 14 or fewer. 53,010 distinct
instructions ran; the hottest 1,000 cover 66% and the hottest 5,000 88%. The kernel's cache
flush loop at `f8125e10`, a `subcc`, eight `sta` to ASI `0xd` (a cache flush, a no-op here) and a
branch, is 6% of them. There were 2,378 window overflow and 2,029 underflow traps.

### Compiled blocks, first try: right, and slower

[compile.ts](src/sparc/compile.ts) compiles a block, the instructions from one address to the
delay slot of the first control transfer, into a JavaScript function that does what the run
loop's fast path does (SPARCSTATION.md, "Compiling SPARC code"). `sparc-lockstep.mjs` runs a
compiled machine and an interpreted one side by side through the 42 seconds and compares the
registers every 20,000 cycles and the RAM at the end: they agree, and every compiled run ends in
`eba4401e`. Node 20.19, one timed run each, after the window-map change; `SPARC_HEAT` is how many
times a start is seen before it is compiled:

| | Wall time | Blocks | Cycles in blocks |
|---|---:|---:|---:|
| Interpreted | 4.86 s | | |
| Heat 200 | 11.10 s | 23,415 | 86% |
| Heat 2,000 | 7.17 s | 4,740 | 64% |
| Heat 20,000 | 6.31 s | 733 | 40% |

The blocks are slower than the interpreter, and the more of the run they take, the slower it is.
A profile at heat 200 put 34% of the samples in the blocks, about 7.8 ns per cycle, no faster
than interpreting; 41% in the run loop, which ran 13% of the cycles but dispatched and called
every block; and 10% compiling. Of the 9,172 blocks in the table 15 emulated seconds in, V8 had
optimized 1,948; 5,306 were baseline code and 1,842 still interpreted bytecode.
`--always-sparkplug` and `--maglev` changed nothing. Thousands of small functions, each warm
but none hot, are what V8 tiers worst, and a block averages five instructions, so the call
costs about what it saves. The run loop is one function that is always hot.

So the blocks are off by default (`cpu.compiled`; `SPARC_COMPILED=1` for the benchmark). Off,
the dispatch costs nothing: 4.85 s with it and 4.85 s with it compiled out, the same session. The
next shape is fewer and longer functions, so each is hot: a page of code as one function whose
branches inside the page stay in it (SPARCSTATION.md).

The first try's mistakes, for the next one. A block whose first load missed returned the state
it was given, and the run loop entered it again forever; now a block that spends no cycles is
treated as declined, so the loop cannot spin. Counting heat by hash slot rather than by start
compiled whatever cold start was 32nd in a slot: 300,000 blocks and a gigabyte. And the
interpreter writes `jmpl`'s return address to the `%g0` sink, which the hash includes, so a
block writes the sink too.

## Not measured yet

- The Apple ][ rungs under Node 26.
- The idle desktop and the cold boot in Chrome. OpenWindows starting is measured in both.
- Any of it in Firefox or Safari.
- A whole Forth colon definition compiled as one function, which is not built
  ([FORTH-DAY.md](FORTH-DAY.md#a-whole-colon-definition-as-one-function)).
