# Our PDP-10 and its neighbours: SIMH, the ITS project, klh10, arpanet-zoo, Lisp Machines

A survey (20 December 2026) of what runs ITS and its networks today, how our KA10 compares, and
what to build next. It was read from the local clones of open-simh (`a1f57fa3`), PDP-10/its,
klh10, pdp6 and arpanet-zoo (`934065a`), plus the web. Our side is described in
[PDP10.md](PDP10.md), and the ARPANET side in [ARPANET-ZOO-ARCHITECTURE.md](ARPANET-ZOO-ARCHITECTURE.md)
and [ARPA-GATEWAY.md](ARPA-GATEWAY.md).

## Who emulates what

| Project | Machines | Systems | Runs in a browser |
|---|---|---|---|
| **Ours** (`src/ka10/`) | KA10 only, with the ITS pager and DEC relocation | ITS 1652, TOPS-10 6.03 | Yes, in one Web Worker |
| **open-simh** `PDP10/` (Rich Cornwell's `kx10`) | KA10, KI10, KL10, KS10, PDP-6. The KA has ITS, BBN and WAITS paging. | ITS, TOPS-10, TOPS-20 V2–V7, TENEX, WAITS | No |
| **Lars Brinkhoff's and aap's ka10-simh fork** | The same, plus the IMP interface's NCP mode | What the ITS project and arpanet-zoo run | No |
| **open-simh** `pdp10` (Supnik) | KS10 | ITS, TOPS-10, TOPS-20 | No |
| **klh10** | KL10, KS10 (no KA) | TOPS-20, TOPS-10, ITS on the KS | No |
| **aap's pdp6** | PDP-6 at pulse level, plus a Verilog version | ITS 138 on DECtape | No |
| **arpanet-zoo** | Runs the above, plus H316 IMPs, an 11/45 for ELF, DPS8M for Multics | TENEX, TOPS-20AN, ITS, WAITS, ELF, Multics | Its control room page only |
| **webcadr** ([stass.github.io/webcadr](https://stass.github.io/webcadr/), Dec 2026) | MIT CADR, one microinstruction at a time, checked against usim | System 100 and 304 | Yes, as WebAssembly |
| **Nankervis pdp10-js**, **PCjs KA10** | KA10 | TOPS-10 6.03 (PCjs calls its KA10 "in development") | Yes |

Nobody else runs ITS in a browser. webcadr is the one other project doing what we do, for the
Lisp Machine: a C emulator compiled to WebAssembly, with save and resume in the browser and disk
writes kept in an overlay. Its Chaosnet is a file server inside the page; it isn't joined to the
real Chaosnet. Browser support is out of scope for open-simh, the ITS project and arpanet-zoo.

## Ours against SIMH on this Mac

Two measurements, on the same Mac and under the same load.

**Raw speed: a bare loop.** `SOJG 1,.` counting down 100 million, then HALT. No operating system
and no clock are involved.

| | Wall time | Speed |
|---|---|---|
| SIMH `pdp10-ka`, the build in `~/GroundUp/git/simh` | 1.96 s | about 51 MIPS |
| SIMH `pdp10-ka`, rebuilt at `-O3` | 1.87 s | about 53 MIPS |
| Ours, halves rung, under Node | 2.14 s | 46.8 MIPS |

Per instruction, the halves rung is within about 10% of native SIMH. The SIMH port in TypeScript
runs about a third as fast on the ITS boot (6.6 against 20.8 MIPS), because it keeps SIMH's
64-bit words as BigInts. The halves rung
keeps a word as a double below 2^36 and core as two `Uint32Array`s of 18-bit halves. V8 compiles
that to integer and float operations, with no BigInt and no allocation.

**Booting ITS.** From the same four RP03 packs, along the same path: DSKDMP, then `its` and
Altmode G, to `KA ITS 1652 IN OPERATION`.

| | Wall time | What ITS's clock read |
|---|---|---|
| SIMH `pdp10-ka`, `set cpu noidle` | 2.4–2.7 s | 5.4 s: 323 ticks at 60 Hz, calibrated to the wall clock |
| Ours, halves rung | 0.96 s | 59.6 s, on 19.1 million instructions |

Ours is 2.5 times faster to boot, but the CPU isn't the reason. ITS's boot waits on its clock.
SIMH's clock follows the wall: ITS's waits take real time, and SIMH spins at full speed through
them. Ours follows a KA10's instruction times: a wait costs what a real KA10 would have executed
in it, and the simulated clock runs ahead of the wall. A real KA10 ran about 0.35 MIPS, so our
59.6 simulated seconds are about what the real machine took. SIMH's `set clock nocalibrate` did
not change its calibration in this build.

Feature by feature:

| | SIMH / ITS project | Ours |
|---|---|---|
| **Idling** | `set cpu idle` sleeps when PC is below 020 on an AOJ/SOJ-class instruction (the ITS null job), or on a UUO at 041 (`kx10_cpu.c:4904`). WAITS can't idle. The H316 needs arpanet-zoo's patch. | No idle-loop detection. The worker throttles instead: KA10 pace, flat out while the console is busy, slow after 3 s of quiet. |
| **Hooks** | Breakpoints, history, `expect`/`send` scripting | Breakpoints, read and write watchpoints, SIMH-format history, lockstep between rungs. Also ITS's job table read the way PEEK reads it, TOPS-10's through GETTAB, exec DDT symbols, and counters of UUOs and interrupts. |
| **Snapshots** | Generic `SAVE`/`RESTORE` of registers and memory. Attached files are reattached by name, so disks aren't saved, and peers on sockets (tv11, the IMP, cbridge) lose their state. klh10 and arpanet-zoo have none. | A zip with the CPU, core, event queue, devices and only the disk blocks written. Under 1 MB, it resumes in the page, and it moves between rungs. |
| **Devices** | Everything at AI: DC10 disk, TK10, MTY, DPK, 340, Spacewar consoles, IMX, TEN11, AUXCPU, CH10, IMP, magtape, DECtape, LPT, plus the Stanford and KL/KS devices | CTY, paper tape, RP10/RP03, DF10, PD clock. The TK10 is built but not wired to the page. |
| **Networks** | CH10 over CHUDP to cbridge. IMP over Ethernet/IP (open-simh) or NCP (the fork). MLDEV between sites. | None on the PDP-10 yet |
| **Shared memory** | TEN11 and AUXCPU send one TCP message per memory cycle. klh10 shares SysV memory with its device processes. `sim_shmem` is used only by the PDP-15/UC15. | None. Deliberately no SharedArrayBuffer, because COOP/COEP headers would break embeds. |

## AI's 10-11 interface, the Knight TV, the XGP, the Dover

- **The 10-11 interface.** SIMH's `ka10_ten11.c` is the Rubin interface at MIT-AI. It maps eight
  Unibuses into the KA10's address space at 03000000 through a 256-entry pager.
  - Each Unibus cycle is sent as a DATI/DATO message over TCP to a separate program. The
    programs are aap's `tv11` (the TV-11 PDP-11, on line 0, port 10011), `tvcon` (the screen) and
    `xgp11` (the XGP's PDP-11, on line 1, port 10021).
  - open-simh's own PDP-11 has no peer for it.
  - The ITS project starts them with `./start tv11 tvcon xgp11`.
  - These programs work only with `pdp10-ka`.
- **Ours could share memory for real.** The KA10 runs in one worker. A TypeScript PDP-11 in the
  same worker, stepped between the KA10's instructions, would read and write the KA10's core
  through the 10-11 map with no messages at all. This is the T11MP map that
  [MAPPING.md](MAPPING.md) plans. It gives the Knight TV, and then the XGP, with no
  SharedArrayBuffer.
- **The XGP** is printed by `xgp11` from the 10's spooler. [doc/printing.md in the ITS
  project](https://github.com/PDP-10/its/blob/master/doc/printing.md) turns XGP and scan files into
  PBM or PDF. For us, a page image would go to the cabinet's paper.
- **The Dover** isn't emulated anywhere. Press files can be converted, not printed.
- **The PDP-6** is AUXCPU at device 020, base 03000000. The same message-per-cycle protocol goes
  to aap's pulse-level PDP-6. We plan it in the same worker, as with the 10-11.

## Sites, file systems and Chaosnet

- **Which sites.** The ITS project builds generic systems, not AI, ML, MC or DM.
  - `build/mchn/` has BC, DB, HX, KA, KL, PT and TT. KA is in effect AI's hardware.
  - `build/dm.tcl` adds DM's programs when the machine is DM.
  - Our packs are that generic KA build, at `f2d00b83`. arpanet-zoo runs MIT-AI, MIT-ML and
    MIT-DMS as separate KA10s on Oscar Vermeulen's packs.
  - The live emulated ITS hosts on the Chaosnet are SV, UP, ES, NO, SJ and XM
    (`doc/machines.md`).
- **Sharing AI:, ML:, MC: and DM:.** ITS reaches another site's files through MLDEV, with MLSLV
  as the server, over Chaosnet or TCP. A remote machine's name works as a device, so `ML:` works
  from AI.
  - From Unix there are Lars's FUSE `mldev` (text files only) and `mlftp` from chaosnet-tools.
  - Two of our KA10s on one Chaosnet, each with its own machine name and an entry in the host
    table, would give `AI:` and `ML:` in the browser.
- **Chaosnet today.** Björn Victor's cbridge carries Chaos over Ethernet, CHUDP, Unix sockets,
  TLS and IP protocol 16.
  - SIMH's CH10 and klh10 use CHUDP: a 4-byte header and the Chaos packet, over UDP.
  - The Global Chaosnet ([chaosnet.net/global](https://chaosnet.net/global)) joins ITS systems,
    PiDP-10s, TOPS-20, CADRs and LMIs under usim and LambdaDelta, Explorers, Symbolics machines,
    BSD and Linux. Joining takes a certificate from Björn's CA (for TLS) and DNS registration.
- **Lisp Machines.**
  - usim (CADR, LM-3 project, System 100 to 304) and LambdaDelta (LMI Lambda) talk Chaosnet
    through cbridge, so they reach ITS for files.
  - Symbolics Genera and the VLM became free for non-commercial use in December 2026, as an
    invitation-only beta, not open source (The Register, 6 December 2026).
  - webcadr is the one in a browser.
  - The ITS project has the Lisp Machine side of ITS (FCDEV, CCONS, `lmio`, `lmcons`, `ucode`),
    and its host table names CADR hosts.
- **Chaos and ARPANET.** MIT-AI, ML and MC were on both networks, and ITS's `ARPA` program (in
  `doc/programs.md`) is a Chaos-to-ARPANET gateway. No emulated network joins the two today.
  arpanet-zoo has no Chaosnet, and the Global Chaosnet has no NCP.

## IMPs: instruction level, high level, and both

- **Instruction level.** Every IMP in SIMH and arpanet-zoo is a Honeywell 316 emulated
  instruction by instruction, running BBN's IMP program 3050. There is no higher-level IMP
  anywhere, and no TIP: the 3050 program has no terminal handler, and SIMH's MLC is "not yet
  implemented".
- **High level, like Titan.** A high-level IMP would be our own code, doing what the IMP did:
  - take messages from hosts on the 1822 interface;
  - route them;
  - send back RFNMs.
- **The two can run side by side.** Each meets the other at one of two boundaries:
  - **The host boundary, 1822.** This is easy and well documented. A high-level IMP serves its
    hosts exactly as a real one does, and a host can't tell the difference. That makes the
    browser's own hosts cheap: Titan, tiny-tip and a browser ITS sit on a high-level IMP in the
    page or on the gateway.
  - **The line boundary, IMP to IMP.** This is harder. To be a neighbour on a modem line, a
    high-level IMP has to speak the IMP-to-IMP line protocol: the packet format, line
    acknowledgements, the routing updates the IMPs exchange, and the "I heard you" test of
    whether a line is up. The 3050 program's source is the specification.
- **Swapping one level for the other.** Swapping is an IMP going down and coming up as far as its
  neighbours know, and IMPs route around that by themselves. So a stretch of the network can run
  at high level, and the IMPs a visitor looks at can be started as real H316s, which brings their
  lights and registers onto the panel.
- **Swapping without a break.** Swapping without the network noticing would need the IMP's queues
  carried across, and nothing does that.
- **Dial-up TIPs.** TIPs have to be high level for now: tiny-tip ([TINY-ARPA.md](TINY-ARPA.md))
  on tiny-mabell, as a host on an IMP.

## Other systems on our KA10

| System | What it needs | Size |
|---|---|---|
| **TOPS-10** 6.03 | Done. Two-player MUD needs the DC10 at 240. | Small |
| **WAITS** 6.17 (SU-AI) | The `waits` paging option from `kx10_cpu.c`, the PMP disk, and a Stanford pack. arpanet-zoo has SU-AI's image. WAITS can't idle, so it runs throttled. | Medium |
| **TENEX** (BBN System C, SRI-AI) | The BBN pager from `kx10_cpu.c`. aap's tenex-zoo rebuilds it from source, and arpanet-zoo has the images. SUMEX ran on a KI10. | Medium |
| **ITS variants** | DM's programs (`build/dm.tcl`), separate AI/ML/DM machine names, the 340 for Spacewar and MUNCH | Small to medium |
| **TOPS-20** (Twenex), **ITS on MC** | A KL10: its own pager, extended addressing, and the DTE front end (`kl10_fe.c`). A KS10 is the smaller way to TOPS-20 and to KS ITS. | Large |

Because ours is a line-for-line port of `kx10_cpu.c`, the BBN and WAITS paths are already
written in the source we ported from. The options exist on the CPU, but nothing sets them yet.

## What a cage is in arpanet-zoo

A cage is a directory of code for one family of systems: `its`, `tenex`, `tops-20`, `waits`,
`multics`, `imp` and so on. Its `cage.py` (a `Cage(CageBase)` class) or `cage.sh` knows how to
build, install, start, stop and judge that family.

- It is not a room or a person.
- One cage serves many nodes: the `its` cage runs MIT-AI, ML and DMS.
- Each operator runs their own whole network with one `arpa` program, in its own tmux server.
- Several operators' networks join by lines between segments. An operator owns their own IMPs
  and hosts and can't act on anyone else's.

In our terms, a cage is closest to a machine's catalog recipe plus its boot script. A node is a
machine, and a segment is one operator's room of machines.

## What to do, from lowest hanging

1. **Idle detection**, ported from `kx10_cpu.c:4904`. The worker sleeps on ITS's null job instead
   of guessing from the console. Batteries last longer, and snapshots of an idle machine come out
   the same each time.
2. **Our own ITS packs**: the `--commit` mode of `ka10-its.mjs` that PDP10.md plans, writing
   accounts and INQUIR entries for A2DEH, RMS, MINSKY and CSTACY. Then remake the snapshots.
3. **A TOPS-10 MUD snapshot** in the catalog, as ITS has.
4. **The 340 on device 130.** We already have the Type 340 on the PDP-7, so this is the
   interface for the KA10. MUNCH, Spacewar and the other 340 programs on our packs would then
   run.
5. **The TK10's output-done stall** (PDP10.md), then MTY: more than one terminal on ITS.
6. **The DC10** for TOPS-10: two players in MUD.
7. **CH10 and a `chaos` network** in the switch, with CHUDP frames, and a gateway on the server to
   cbridge. Then:
   - SUPDUP and Chaos FILE between tabs;
   - MLDEV between two browser ITSes as AI: and ML:;
   - with Björn's certificate, the Global Chaosnet, its Lisp Machines and real ITS hosts.
8. **The BBN and WAITS paths** through our KA10: TENEX and WAITS on images arpanet-zoo already
   builds.
9. **A PDP-11 in TypeScript** in the KA10's worker, sharing core through the 10-11 map, running
   tv.147: the Knight TV. Then the XGP onto paper, and the PDP-6 the same way for music.
10. **The IMP interface's NCP mode** from aap's `fable/imp`, and the ARPA gateway's steps
    ([ARPA-GATEWAY.md](ARPA-GATEWAY.md)).
11. **webcadr on our Chaosnet**, if its author wants to: its in-page file server swapped for our
    switch, so a CADR in one tab reads files from ITS in another. Ask first; its licence is
    unstated.
12. **A KL10 or KS10**, for TOPS-20 and MC.
13. **The H316 in TypeScript**, and a high-level IMP that speaks the line protocol.

To configure rather than write:

- cbridge on the VM, joined to the Global Chaosnet.
- arpanet-zoo as our ARPANET segment on the VM.
- The ITS project's `./start chaosnet tv11 tvcon xgp11` on a Mac, to see the Knight TV and XGP
  natively before building ours.
