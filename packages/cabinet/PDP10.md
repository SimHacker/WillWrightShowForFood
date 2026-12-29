# PDP-10: a Korz KA10 that runs ITS, beside the PDP-7

A design, partly built (Status, below). The cabinet's second big CPU after the PDP-7 is the 36-bit PDP-10, as
MIT's AI Lab had it: a KA10 with the lab's own paging box, extra interrupt levels, a Type 340
display, and a cable to eight PDP-11s through which any user program could map another machine's
memory into its own address space. That last part has its own document,
[MAPPING.md](MAPPING.md). This one is the CPU, its bus, and the devices it shares with the PDP-7.
How it compares with SIMH, klh10, the ITS project, arpanet-zoo and the Lisp Machine emulators, with
timings, is in [PDP10-NEIGHBOURS.md](PDP10-NEIGHBOURS.md).

The KA10 shares devices with the PDP-7. The PDP-7 has a Korz CPU, a Korz Type 340, a light pen,
a teletype, a paper tape reader, a Turing machine coprocessor, an Ultimate Machine, a DataHand, a
link to tiny-titan, and a file service. The KA10 gets its own CPU and bus and uses the same
device code, each device through an adaptor for the KA10's I/O instructions
([DEVICES.md](DEVICES.md#three-parts-and-a-toolkit)). So ITS's 340 programs draw on the same 340 code that
PIXIE draws on, the DataHand drives LLOGO's dials as it drives Forth's turtle, and a PDP-10 job
can map the PDP-7's core into its address space and read PIXIE's rings with half-word
instructions.

**Korz** is [David Ungar](../../characters/david-ungar/README.md), Harold Ossher and Doug
Kimelman's language of slots, dispatched on coordinates
([Onward! 2014](../../characters/david-ungar/sources/korz-2014-onward.pdf)). It is named for
[Alfred Korzybski](https://en.wikipedia.org/wiki/Alfred_Korzybski), whose
*[Science and Sanity](https://en.wikipedia.org/wiki/Science_and_Sanity)* (1933) says
"[a map is not the territory](https://en.wikipedia.org/wiki/Map%E2%80%93territory_relation) it
represents, but, if correct, it has a similar structure to the territory, which accounts for its
usefulness." How the cabinet uses it for machines, and what is built, is
[KORZ-MACHINES.md](KORZ-MACHINES.md). The PDP-7 and the Apple ][ run on it today.

Status: planned in [README.md](README.md) ("A PDP-10 that runs ITS") and in
[ARCHITECTURE-AND-LINEAGE.md](ARCHITECTURE-AND-LINEAGE.md#different-processors-one-cabinet). Each
CPU keeps its own I/O instructions: PDP-10 I/O is not modeled as PDP-7 IOTs. Built so far: the
KA10 in `src/ka10` (SIMH's code ported, and the hand-written halves engine checked against it),
which boots ITS from the PDP-10/its packs ([The switch boots ITS](#the-switch-boots-its)), and the
Machine Room's PDP-10 page, which runs it in the browser ([In the browser](#in-the-browser)). The
Korz sea for the KA10 is not built: no slots, resolver or compiler yet. It is parked while the
page's usability comes first; the pieces it would stand on (the SIMH port, the halves switch,
lockstep, snapshots and the shared Korz host) are in place.

**TypeScript, on the same kits as the PDP-7.** The KA10 is written in TypeScript on the cabinet's
Korz CPU kit and device kit ([KORZ-CPU.md](KORZ-CPU.md)), so it shares the sea, the rungs, the
devices, the memory map and the panels with the PDP-7, and with a PDP-11 written the same way for
the GT40's and the Knight TV's 11/05. SIMH is not compiled to WebAssembly for this: it is a large
program, and a WebAssembly build couldn't share device code with the cabinet's other machines. The one public attempt, OhmGeek's
[SIMH-WebAssembly](https://github.com/OhmGeek/SIMH-WebAssembly) (2022), got the VAX-11/780 started
under Node and left the browser side unfinished. SIMH stays native and serves as the oracle
([Phases](#phases)).

## Which machine

ITS ran on four kinds of PDP-6/10 at MIT ([doc/machines.md](https://github.com/PDP-10/its/blob/master/doc/machines.md)):
the PDP-6 it started on in 1966, the KA10s (AI, ML, DM), the KL10 MIT-MC, and later KS10s. We
build the **KA10**, for three reasons:

- **It is MIT-AI**, the machine with the 340, the Knight TV system and the 10/11 interface.
  Everything in [MAPPING.md](MAPPING.md) happened on it.
- **Its pager is a separate box.** DEC sold the KA10 with only a relocation/protection pair. MIT
  built a paging box in 1970 as a separate bay of TTL wire-wrap boards beside the processor
  ([David Moon](https://github.com/PDP-10/its/wiki/Hardware-info-from-David-Moon)). The processor
  put a virtual address on the memory bus, the box mapped it, and "the processor doesn't know that
  it isn't talking directly to the memories". So the pager can be modeled as a device on the
  memory bus.
- **SIMH has it.** `PDP10/kx10_cpu.c` with the `ka10_*` devices models the MIT machines, Rubin
  interface and all, and the [PDP-10/its](https://github.com/PDP-10/its) project builds a bootable
  ITS for it with `make EMULATOR=pdp10-ka`. We compare the cabinet against it, and booting that
  ITS image is the test. Its start script turns the 340 on with `type340` and the Spacewar consoles with `wcnsls`.

The KL10 did it differently. MIT-MC had no separate paging box: Richard
Greenblatt's memo
[Running ITS on the KL-10](https://gunkies.org/wiki/Running_ITS_(the_Incompatible_Timesharing_System)_on_the_KL-10)
proposed doing ITS paging in modified KL10 microcode over DEC's own paging hardware. ITS pages
are 1024 words and the KL's are 512, so each ITS page loads as two hardware entries. ITS sees
the same paging either way, so the cabinet's pager is swappable too.

MC itself survives: KL10 serial 1038, in service at MIT from 1975 to 1988, is at the
[Interim Computer Museum](https://icm.museum/blog/?p=38). Their page has the KL-UDGE, the
DeCoriolis clock (set by `PDSET`, his initials), Moon's February 1976 note putting MC on the
ARPANET as host 354 octal, and the configuration it ended with: 2 MW of core, three RP04s and
three T-300s behind a slave PDP-11, the DL10 with CHAOS through a PDP-11 running NSWIT, and the
Dover printer reached through an Alto called SPRUCE. The KL-UDGE also gave MC 36 lights a program
could set, "since the KL10 didn't sport any", which is what a null job needs. The KA10 and KI10
consoles have a lights register a program can write; the PDP-7's console only shows its
registers, so a PDP-7 null job keeps its pattern in AC ([TODO](TODO.md), the PDP-7 operator
console).

## Words: 36 bits in a 53-bit number

JavaScript has one kind of number, a 64-bit float, and it holds every integer up to 2^53 exactly.
V8 keeps small integers (31 bits in 64-bit Chrome) as integers, and in optimized code keeps
larger ones as raw doubles in registers, so the floating point mostly compiles away. A 36-bit
word in a variable is an ordinary `number`: `+` and `-` are exact, and `% 2 ** 36` wraps. Three
things are not:

- **The bitwise operators** work on 32 bits: `&`, `|`, `^`, `<<` and `>>` silently drop the top
  four. Logic goes through halves (below).
- **Products.** Two 36-bit words multiply to as many as 72 bits, past 2^53, so `MUL`, `IMUL`,
  `DIV`, `IDIV` and the double-word shifts work in 18-bit pieces.
- **Arrays.** There is no fast 36-bit or 64-bit integer array, and a 36-bit value stored outside
  a compiled block becomes a heap number. So memory is not kept as numbers at all ([Memory](#memory)).

Then:

- **Memory** is two parallel `Uint32Array`s of 18-bit halves, `left` and `right`. Half-word
  instructions (`HLL`, `HRR`, `HRLZ`, … a quarter of the instruction set) touch one of them, and
  byte pointers address within a half or across both.
- **Half-words need no shifts or masks.** Because the split falls where the PDP-10 splits its own words,
  `HRRZ` is one load of `right[a]`, `HLRZ` one load of `left[a]`, and `HRRM` or `HLLM` one
  store, with no shift and no mask. Packing 36 bits any other way would charge every one of them a
  shift and a mask, and they are the instructions Lisp runs on: CAR and CDR are the two halves of
  a word, and so are a stack pointer's count and address. The cost moves to the instructions that
  cross the middle: a full-word `ADD` carries out of `right` into `left`; `AOBJN` and `PUSH` add
  `1,,1`, which is two increments plus that same carry when the right half is 777777; `LSH`,
  `ROT`, a full-word compare, and a byte that straddles bit 18 read both halves. Tags kept in the
  14 spare bits of each half would put a mask back on every read, so tags that are read often go
  in a parallel plane instead ([Room beside every word](#room-beside-every-word)).
- **Registers and bus values** are `number`s below 2^36. `Cpu.read`, `Cpu.write` and `ac` in
  [bus.ts](src/bus.ts) already take `number`, so the CPU contract does not change.
- **Logic** goes through a small `w36` module that splits into halves: `and`, `or`, `xor`, `not`,
  `lsh`, `rot`, `ash`, `lh`, `rh`, `xwd`. All bitwise code in the plugin goes through it, and a
  lint rule against bare `&` in `src/plugins/ka10/` should keep it that way.
- **Not BigInt, above the SIMH port.** It is exact but allocates, and every instruction would
  make garbage. The SIMH port is the exception: it is the reference, and it keeps SIMH's `uint64`
  registers as bigints so that its arithmetic, wraparound included, is SIMH's line for line. It
  still runs ITS at several million instructions a second, against the KA10's 0.35 million
  ([The switch boots ITS](#the-switch-boots-its)). The Korz rungs above it use numbers and halves.
- **What V8 keeps.** A 36-bit value does not fit V8's small integers, so it lives where V8 holds a
  raw number: a typed array, or a local in a compiled block. The sixteen accumulators can be a
  `Float64Array`, or two halves like memory. Both get measured, the way the PDP-7's rungs were
  ([BENCHMARKS.md](BENCHMARKS.md)). This follows Vanessa Freudenberg's approach in SqueakJS:
  generate code the host JIT optimizes well ([SEA-OF-SLOTS.md](SEA-OF-SLOTS.md#vanessas-bet)).

The cabinet already has this bug in one place: [turing.ts](src/plugins/turing.ts) masks words with
`& this.wmask`, so the `{36, 6, 4, 18}` PDP-10 shape that [TURING-ENGINE.md](TURING-ENGINE.md)
lists would lose the top four bits of every word. Its cell arithmetic already uses division; the
masks need the same. That fix is phase 0 below.

## Memory

[core.ts](src/core.ts) is an 18-bit, 8K PDP-7 core. Generalize it by `wordBits`, with storage
chosen by width: `Uint32Array` up to 32 bits, two halves for 36. Its `.core` save format gets a
`wordBits` field; PDP-7 files without one stay 18-bit.

The KA10 sees 256K words (18-bit addresses). The MIT machines had more behind the pager. Moon:
the box added one, later two, address bits, and "there is no simple answer". The plugin offers
256K, 512K and 1M words. SIMH's ITS build runs with 512K.

Fast memory, the sixteen accumulators, sits at addresses 0–17, as on the real machine: a
reference to 0–17 is a register reference.

### Room beside every word

An 18-bit half in a 32-bit element leaves 14 bits over, and a million words is 4 MB an array.
That leaves room to record what the running code does:

- **The high bits** carry tags on a half: a word the compiler has code for (so a store knows to
  invalidate it), a breakpoint, a word written since the last snapshot. A read masks them off,
  one `&` with `0o777777`.
- **Parallel arrays**, planes by address as [microM8's stack design](microm8/STACK.md) calls
  them: an execution count per word for a heat map, and the last reader, writer and executor of
  each word, its PC and which machine. [DRAWING-CONSTRAINTS.md](DRAWING-CONSTRAINTS.md) asks for
  those three for the PDP-7 already. With the 10/11 map in, the last writer of a word can be the
  PDP-7.

When this is off it costs nothing. Each plane is a set of slots on the `read`, `write` and `exec`
selectors, in a `watch` dimension. With `watch` off, the resolver never picks them and the
compiler emits a plain load or store. With it on, the compiler puts the count or the stamp inline
in the compiled block, only for the addresses being watched. There's no run-time `if` checking
whether watching is on.

## The KA10 as a sea

The PDP-7's instruction set is 99 slots on a handful of selectors
([KORZ-MACHINES.md](KORZ-MACHINES.md#what-is-built)). The KA10's is made the same way, and it
fits Korz even better, because the PDP-10's instruction set was designed as fields. An
instruction is a 9-bit opcode, a 4-bit accumulator, an indirect bit, a 4-bit index register and
an 18-bit address. Most opcodes are families, and each family is a product of small choices:

| Family | Opcodes | Dimensions |
|---|---|---|
| Half-word | `500`–`577` | which half from, which half to, what fills the other half (nothing, zeros, ones, sign), and the mode |
| Boolean | `400`–`477` | the function, a 4-bit truth table, and the mode |
| Test | `600`–`677` | the mask's half (right, left, direct, swapped), what to do to the tested bits (nothing, zero, complement, set), when to skip (never, all zero, always, not all zero) |
| Arithmetic compare, skip, jump | `300`–`377` | compare, jump, skip, or add or subtract one first; and the condition: never, less, equal, less or equal, always, greater or equal, not equal, greater |
| Move | `200`–`217` | plain, swapped, negative, magnitude, and the mode |
| Arithmetic | `140`–`177` floating, `220`–`237` multiply and divide, `270`–`277` add and subtract | the operation and the mode |

The mode is basic, immediate, memory, or both (or self, for the families that have it). So the
sea has slots per field, not per opcode. "Half-word, right to left, zero fill" is one slot,
"memory mode" is another, and the resolver writes the 512-entry opcode table out of them, the way
it writes the PDP-7's 32-entry `exec` table and the Turing engine's transition words
([KORZ-DISPATCH.md](KORZ-DISPATCH.md#showcase-the-turing-machine)). `why(exec, op)` names the
slots that make an opcode do what it does.

**Selectors**, after the PDP-7's:

| Selector | Guarded on | What it is |
|---|---|---|
| `read`, `write` | address, `access` (read, write, fetch), processor mode, `who` | memory, the ACs at 0–17, the pager, the 10/11 map |
| `ea` | indirect bit, index register | effective address, with the KA10's indirect chain |
| `exec` | the family dimensions above | the instruction |
| `skip`, `jump` | the condition | the compare and test families |
| `io` | device (7 bits), function (3 bits) | the I/O bus ([below](#the-ka10s-io-bus)) |
| `uuo` | opcode `000`–`077` | unimplemented user operations, which ITS uses for its system calls |

**More dimensions.** The processor mode, user or exec, is a dimension, as KORZ-MACHINES.md says
for the PDP-10. So is the **model**. The PDP-6 and the KA10 differ in a known list of
instructions, as the PDP-7 and the PDP-9 do, and in Korz a model is a dimension: slots both
machines share do not mention it, and a slot only one has is guarded on it
([The 18-bit line](KORZ-MACHINES.md#where-it-goes)). The PDP-6 that ITS started on, and that
MIT-AI kept as a slave beside the KA10, is then the same sea with another guard value. aap's
[pdp6](https://github.com/aap/pdp6) is its oracle.

**The rungs.** The same ladder as the PDP-7, every rung kept and run in lockstep with the one
below it ([KORZ-CPU.md](KORZ-CPU.md#the-rungs)):

0. **SIMH**, `pdp10-ka` itself: native for now, through recorded instruction traces, and maybe
   later compiled to WebAssembly and run in the page, as microM8 is for the Apple.
1. **The SIMH port**, `Ka10`: a line-for-line TypeScript port of the KA10 and ITS paths of
   `kx10_cpu.c`, as `Pdp7` is a port of `pdp18b_cpu.c`. Its registers are bigints, as SIMH's are
   `uint64`, so it stays SIMH's code in another language. It is the reference, and it runs
   in-process beside the rungs above it, so lockstep can compare every instruction and every
   store, not only trace files.
2. **The halves switch**: written by hand, with 36-bit words as two 18-bit halves in two
   `Uint32Array`s, the layout the Korz rungs use ([Words](#words-36-bits-in-a-53-bit-number)). It
   is the fast hand-written rung. It also works out the arithmetic in halves in plain code: the
   carry from right to left, byte pointers across bit 18, multiply and divide in pieces. The
   Korz slot templates then start from code that already agrees with the SIMH port.
3. **The interpreter**, which searches the sea on every dispatch.
4. **The resolver**, which writes the tables and one generated function per selector.
5. **The compiler**, `compile10.ts`, which composes slot templates into one function per basic
   block, invalidated per word when a store lands in a word a block was compiled from
   ([KORZ-COMPILER.md](KORZ-COMPILER.md)).

Each rung is checked against the one below it. No rung replaces another: more oracles are better.

**One save format for all of them.** A rung's saved state is its registers, as
[SAVE-FILES.md](SAVE-FILES.md) says for every CPU. Words are octal strings in the YAML, and core
is a raw file in SIMH's own format: one little-endian `uint64` per word, as in SIMH's disk packs.
The SIMH port saves and loads it unchanged, and the halves rungs split it on load. Swapping rungs
converts once, a loop over the words, never per instruction. `Ka10.state()`, `saveMemory()`
and `loadMemory()` are the SIMH port's side of it.

**The second machine.** A KA10 and a PDP-7 in one tab are two seas, and their generated
functions are their own. Their devices are not. The PDP-7's Type 340 and the KA10's Type 340 are
two instances of one class, and their slots reach their machine as `c.cpu`, so the code V8
optimized for one is the code the other runs. The PDP-7's second machine got faster than its
first this way ([KORZ-MACHINES.md](KORZ-MACHINES.md#what-is-built), "The second machine"); here
it applies across two architectures.

## The KA10's I/O bus

A PDP-7 `IOT` names a device and fires timed pulses, IOP1, IOP2 and IOP4, each answered by a gate
slot ([iop.ts](src/korz/iop.ts)). A PDP-10 I/O instruction names a device (seven bits, written in
octal as a multiple of four: the 340 is `130`) and one of eight functions:

| Function | Meaning |
|---|---|
| `CONO` | conditions out: set the device's control bits and PI channel |
| `CONI` | conditions in: read status |
| `CONSZ`, `CONSO` | skip if the masked status is zero / nonzero |
| `DATAO`, `DATAI` | one data word out / in |
| `BLKO`, `BLKI` | increment a pointer word, then `DATAO`/`DATAI` through it; skip unless the count runs out |

On the Korz KA10 this is the `io` selector, with `device` and `fn` as its dimensions. A device
answers four functions, each one slot: `cono`, `coni`, `datao`, `datai`. The other four belong to
the processor, as slots guarded on `fn` alone: `BLKO` increments the pointer word and sends
`DATAO` on to the same device, and `CONSZ` and `CONSO` send `CONI` and test the result. A device
never sees a `BLKO`.

`io10.ts` is to the KA10 what `iop.ts` is to the PDP-7: four helpers, one per function. The device
kit under both does not know a bus protocol ([device.ts](src/korz/device.ts)), so power switches
come from it unchanged: a powered-off device is a patch-layer slot on its device code, and `why`
on a dead `CONO` names the switch. An unclaimed device code is a bus slot too.

### Priority interrupts, and MIT's seventeen levels

Seven PI channels; channel *n* executes the instruction at `40 + 2n`, and if that is a `BLKO` or
`BLKI` whose count has run out, the one at `41 + 2n`, which can jump to a real handler. So a
single `BLKO` there feeds a device without a full interrupt routine. MIT's KA10s did most of
their DMA this way. Moon: magtape, DECtape, the ARPANET, the 340 and maybe analog I/O "all worked
by using the KA10's single-instruction interrupt handler feature", and MIT-AI had no DF10 data
channel at all.

They also added seven more levels: "an extra I/O bus cable which added seven additional interrupt
levels, each with its own pair of interrupt instructions in locations 62-77", all at channel 1's
priority. Moon called it the **channel 1 multiplex feature** and recommends it to anyone with
many devices. The plugin implements it as an option (`pi.multiplex`) because ITS for AI expects
it.

Each PI channel is the wired OR of every device assigned to it. The backplane computes it over the devices' requests, as the PDP-7's interrupt
line is computed, and `why` on a channel lists who is pulling it
([KORZ-DISPATCH.md](KORZ-DISPATCH.md#the-whole-machine)). Devices are event-driven, as on the
PDP-7: each says how many cycles remain before it raises a request, and the compiler hands the
CPU a batch up to the next one.

## The pager is a device

ITS knows several pagers; Moon: "even the format of page-table entries is parameterized, since it
has been different on every machine ITS has run on". The plugin has several too. A pager is a
set of slots on `read` and `write`, guarded on the processor mode and on which pager is fitted,
between the processor and core:

- **`none`**: DEC's relocation/protection pair, for DEC diagnostics and non-ITS programs.
- **`its-ka`**: MIT's box. 1024-word pages; user and exec maps from page tables in core; an
  associative memory of recent translations; page faults that can restart the instruction. Opcode
  `102` loads and stores the box's eight registers as a block (`LPM`/`SPM`), which is how ITS
  switches jobs. The ITS-specific processor changes Moon lists (write access checked before the
  accumulator changes, the PC and flags saved at every instruction start so a fault can back up,
  `BLT` faults fixed) belong to the processor, guarded on this pager.
- **`its-kl`** (later, for a KL10 plugin): Greenblatt's microcode version, two hardware half-pages
  per ITS page, the DBR registers.

Loading the pager's registers is an install. A compiled block depends on the translations it was
compiled under, so `LPM` invalidates the blocks of the job it switches away from. `kx10_cpu.c` is
the reference for the exact bit layouts; Moon's account and Greenblatt's memo explain the design.

## The devices the PDP-7 already has

A cabinet device is split in layers ([DEVICES.md](DEVICES.md)): the abstract device, which knows
no machine, and a binding, which maps it onto one architecture's I/O. On the PDP-7 the binding is
IOTs on a device code. On the KA10 it is the four functions on a device number. The abstract
device does not change, and neither do its tests.

Some of these are DEC's or MIT's, and some are the cabinet's own. Every slot says which in its
`by`, so `view` on `by` lists everything DEC did not build, on either machine.

| Device | Real or the cabinet's | On the PDP-7 (built) | On the KA10 (planned) |
|---|---|---|---|
| Type 340, with the 342 characters and the 347 subroutines | DEC's; MIT-AI had one | IOTs 05–10; it fetches the display file from core | device `130` through the Type 344: the processor feeds it ([below](#the-korz-type-340-on-the-ka10)) |
| Light pen | DEC's | a flag on the 340, read with the 340's IOTs | `CONI` bit 2.2 on device `130`, on the 340's special PI channel; `DATAI` reads the beam position |
| Which pen fired, of eight | the cabinet's | IDPN, IOT 11 | a free device number, marked as the cabinet's |
| Teletype | DEC's | IOTs 03 and 04 | the console teletype, device `120` |
| Paper tape reader | DEC's | IOT 01 | device `104` |
| Clock | DEC's | IOT 00 | the processor's line-frequency clock flag |
| Disk | DEC's | the RB09, IOT 71 | not shared: ITS's build uses RP03 packs on the RP10, a KA10 device of its own |
| Turing machine coprocessor | the cabinet's | IOT 54; the table and tape in core through a `MemoryPort` | a device number; the same engine over PDP-10 core, SIXBIT cells, shape `{36, 6, 4, 18}` ([TURING-ENGINE.md](TURING-ENGINE.md)) |
| Ultimate Machine | the cabinet's | IOTs 55 and 56 | a device number, or a word mapped into a job ([MAPPING.md](MAPPING.md#device-registers-are-memory-too)) |
| DataHand | the cabinet's | IOT 57, in the Forth turtle's units | a device number, in units a 36-bit program wants; and as axes for LLOGO's `DIALS` ([LOGO-TURTLE.md](LOGO-TURTLE.md#every-device-logo-drove-to-emulate)) |
| tiny-titan link | Cambridge's protocol, the cabinet's link | IOTs 22 and 23 | through the same Titan |
| Files and host calls | the cabinet's | IOT 24, CALL ([TINY-TITAN.md](TINY-TITAN.md#one-call-for-the-host-call-on-device-24)) | `DATAO` the block's address, `CONO` to start, `CONSO` on the done flag ([TINY-TITAN.md](TINY-TITAN.md#one-titan-for-every-machine)) |
| Forth device | the cabinet's | stacked on the PDP-7's NEXT ([FORTH-DEVICE.md](FORTH-DEVICE.md)) | not shared: it is a PDP-7 instruction-level device |

The host side of each device isn't in the binding, so it works on the KA10 unchanged. The teletype
wraps, scrolls, zooms, reads aloud and takes dictation ([MANIFESTO.md](MANIFESTO.md#push-the-driver-out-into-the-host))
for ITS as for UNIX. The 340's segments go to the same phosphor, the same recorder and the same
print-screen. The pens are the same `PenInput` list, with the same mouse, the same simulated
Heinz, and the same multi-pen colors ([lightpen.ts](src/plugins/lightpen.ts)).

## The Korz Type 340 on the KA10

The cabinet's 340 is two seas' worth of behavior ([KORZ-DISPATCH.md](KORZ-DISPATCH.md#showcase-the-type-340)).
One is its IOTs on the PDP-7's bus. The other is its own instruction set: `KorzType340` puts one
slot on `word` for each thing a display word can do, on two dimensions, the mode register and
the top two bits, and the resolver writes that as an 8 × 4 table
([type340.ts](src/korz/type340.ts)). `Type340`'s switch is its oracle, and the two run in lockstep
on random display files and in every cabinet rig.

**The display sea moves to the KA10 unchanged.** A 340 word is a 340 word whichever computer
sent it. The parameter, point, vector, increment, character and subroutine slots are the same,
the beam code is the same, and `why(word, mode)` answers the same on ITS's display files as on
PIXIE's. The cabinet's DTG slot, which tags what follows so a pen hit can say what it hit, is
there too, and says it is not DEC's.

**The binding changes.** On the PDP-7 the 340 fetches its own words from core by DMA. On
the PDP-6 and KA10 at MIT it sat behind the **Type 344 interface**, which the processor fed: each
`DATAO` to device `130` sends one 36-bit word, two 18-bit display instructions, left half then
right ([kx10_dpy.c](https://github.com/simh/simh/blob/master/PDP10/kx10_dpy.c), Philip Budne,
citing ITS's `340 INFO`). ITS fed it by `BLKO` from an interrupt location. `340 INFO` gives the
`CONI` bits (the mode, vertical edge, light pen hit, horizontal edge, stop, done, and the special
and data PI channels) and the `CONO` bits (no-ink mode, half-word mode, resume, initialize, and
the two PI channels). So the 344 is a dozen slots on `io`, guarded on device `130`:

- `datao`: put the word's two halves in the 340's queue and clear done.
- `coni`: the status above.
- `cono`: the modes, resume, initialize, and the two channel assignments.
- `datai`: the beam position.

The 340's `fetch` callback, which on the PDP-7 reads core, reads that queue on the KA10. Running
out of words raises done on the data channel, and the `BLKO` at its interrupt location sends the
next word. Edges, stops and pen hits raise the special channel. Half-word mode and no-ink mode
get settled against SIMH's model and against ITS's own display code.

**It is simpler to run fast than on the PDP-7.** The PDP-7's 340 reads core every cycle while it
draws, so it runs ahead from a snapshot and rolls back when the CPU writes a word it already read
([KORZ-MACHINES.md](KORZ-MACHINES.md#what-is-built), Time Warp's idea). Behind a 344 the 340 cannot
see PDP-10 memory at all. It holds at most one word, and its next event is a number it can
compute: the cycle it runs out, or the cycle it raises a flag. The CPU's compiled batch runs to
that cycle with nothing to roll back.

**The display file as one function.** The compiler's planned rule for the 340, a display file that
does not change compiled into one function that emits its segments, applies on both machines
([KORZ-CPU.md](KORZ-CPU.md#stacking-instruction-sets)). On the KA10 the `BLKO` pointer says where
the file is and how long it is, and the same per-word invalidation drops the function when a
store lands in it.

**What to run on it.** The ITS build has the programs that drew on MIT-AI's 340
([doc/programs.md](https://github.com/PDP-10/its/blob/master/doc/programs.md)): MUNCH, munching
squares; SPCWAR, Spacewar, with the Spacewar consoles; PORNIS, Steiner chains; NTSDDT, DDT with 340
support; MacHack VI's board display; and LLOGO's display turtle. They are the acceptance tests
for the 344, run in SIMH and in the cabinet, frame for frame.

**One 340 or two.** MIT-AI had one 340, on the KA10. The cabinet can give each machine its own, or
put one 340 between them with a switch that says which machine drives it. That switch is a patch
slot, so `why` on the display says who has it. The cartridge picks which setup to use.

## Machines that see each other

MIT's 10/11 interface let a PDP-10 job map a PDP-11's memory into
its own address space with one system call, `T11MP` ([MAPPING.md](MAPPING.md#the-rubin-1011-interface)).
In Korz a mapping is a slot: a `read` and a `write` slot on a span of PDP-10 physical addresses
that answer from another machine's memory, through a packing rule
([MAPPING.md](MAPPING.md#packing-rules)). The interface's map is 256 words of PDP-10 memory at
`3,,776000`, so an observe slot on writes there installs and removes those slots as ITS changes
the map. `why` on a mapped word names the map entry and the machine behind it.

The PDP-7 is one of the machines on the far end. Its 18-bit words pack two to a PDP-10 word,
`left,,right`, so `HLRZ` and `HRRZ` reach each PDP-7 word directly and nothing is lost. Then:

- **An ITS job reads PIXIE.** PIXIE's rings live in PDP-7 core. A job maps that core and walks the
  rings with half-word instructions, while the PDP-7 runs SYMELEC.
- **DDT on the PDP-10 examines the PDP-7.** ITS's debugger, pointed at a mapped page, reads and
  changes a running PDP-7.
- **The Turing engine crosses over.** The same engine runs on the KA10 over a tape in the PDP-7's
  core, and PDP-7 Forth watches the tape the PDP-10 is writing ([MAPPING.md](MAPPING.md#memoryport-is-already-the-adapter)).
- **Device registers are words.** The Ultimate Machine's switch and lid appear as a word in a
  PDP-10 job, which turns the machine on with a store and watches the arm come out with a load,
  as MIT-AI's `DOOR` server buzzed the ninth-floor door
  ([MAPPING.md](MAPPING.md#the-door-and-the-elevator)).
- **Locks.** ITS's `AOSE` on −1 and the PDP-7's `ISZ` on `777777` are the same idea in two widths.
  The backplane steps both machines in one thread, so a shared lock's increment and test stay
  indivisible ([MAPPING.md](MAPPING.md#locks)).

## The ninth floor: the TV-11, the door, the elevator and the tourists

MIT-AI reached the building through the same interface. The TV-11, the PDP-11 that ran the
Knight TVs, had spare bits in its keyboard multiplexer status register, Unibus `764050`, wired
to the elevator call buttons for floors 8 and 9 (bits 8 and 9, held about ⅓ s) and the
ninth-floor door buzzer (bit 11, held 3 s). Three roads set them: Escape D and Escape E on a
Knight TV, which the TV-11 handled itself; Terminal-D and Terminal-E on a Lisp Machine; and
`:ESCE` at an ITS terminal. The last two went over Chaosnet to the `DOOR` server on AI, which
mapped the register into its own address space with `T11MP`, set the bit, waited and cleared it
([Call me an elevator](../../characters/kent-pitman/elevator-and-door.md),
[MAPPING.md](MAPPING.md#the-door-and-the-elevator)).

Running that needs machines the cabinet does not have yet, and simulators of things that were
never computers. None of it is built:

| Piece | Real or imagined | In the cabinet |
|---|---|---|
| TV-11 | a real PDP-11 | a PDP-11 on the Korz CPU kit, running the TV-11's own program, [tv.147](https://github.com/PDP-10/its/blob/master/src/system/tv.147). Its Unibus memory is what `T11MP` maps |
| Knight TV | real | a frame buffer in TV-11 memory, shown the way the 340 viewer shows the 340, with its keyboard on the multiplexer |
| The status register | real | a device-kit register at `764050`, with observe slots on bits 8, 9 and 11 that tell the building |
| Elevator | simulated | cars and floors on machine time; bit 8 or 9 held is a hall call on that floor |
| Ninth-floor door | simulated | locked, and released while bit 11 is held; it registers knocking |
| Tourists | imagined | people who arrive in the lobby at random times, call the elevator, ride to nine and knock |
| Hackers | imagined | people at the terminals who, after a while of knocking, buzz the door, or don't |
| Lisp Machine | a real CADR | a CADR emulator beside the cabinet, on the same Chaosnet |
| Terminal | real | an ITS login on the cabinet's teletype |

A run goes the way Don's did as an urchin: a tourist comes up in the elevator and pounds on the
door until someone at a Knight TV types Escape D. A player at a simulated Knight TV can be the
one who buzzes. Once in, the tourist sits at a free Knight TV, Lisp Machine or terminal, logs in
under the [tourist policy](../../characters/don-hopkins/mit-ai-lab-tourist-policy.md), and plays.

The building keeps machine time from the backplane like every other device, so a buzz held for
3 s of KA10 time holds the door for 3 s, and the whole floor runs fast or slow with the
machines. Its random numbers are seeded, so a run replays. Drawn as a cutaway, floors stacked
with the elevator in its shaft, it is the same kind of picture as Little Computer People's
house, and the people in it can be the cabinet's characters.

[tiny-titan](TINY-TITAN.md#one-titan-for-every-machine) is where both machines meet: the file
mounts, the drawing store, the services, the clocks, and the map. Each machine reaches it through
its own kind of I/O instruction, with the request block in its own word size.

## Chris Stacy's guides in the emulator [planned]

(Don, 16 December 2026.) [Christopher Stacy](../../characters/christopher-stacy/README.md)'s
*Getting Started Computing at the AI Lab* (AI WP 235, 1982) and *A Guide to ITS Operations:
Useful Spells And Incantations* (AI WP 227, 1982) become a guided tour of the page's ITS, a
richer one than paper could be:

- **"Using ITS", chapter 6, as buttons.** Each section (logging in, `--More--`, `:INFO`, jobs,
  files, wholines, login inits, `:INQUIR`, SENDs, comlinks, TALK, mail) is a group of lines in
  the shape `its-programs.js` already gives DDT, MACSYMA and Zork: a button types the command,
  his text sits beside it, and `wait` steps go on when ITS answers. Where ITS's answer differs
  from 1982's (no MIT-AI, no network), the step says so.
- **The spells on a machine that may break.** WP 227 is crash recovery. The page can crash ITS
  on purpose, let the reader cast the spell, and put the machine back from a snapshot if the
  spell goes wrong.
- **The Knight TV chapter** beside an emulated Knight TV, once the TV-11 runs
  ([The ninth floor](#the-ninth-floor-the-tv-11-the-door-the-elevator-and-the-tourists)).
- **His code is on the packs.** The ITS build makes `GUNNER`, `NETRTN` and `TBMOFF` from
  `src/cstacy/`; GUNNER logs in on every boot. The tour can show them running.

**ANIMAL needs an INQUIR entry [built, 29 December 2026].** `:games;animal` runs Kent Pitman's ANIMAL II with the lab's
learned tree (`GAMES; ANIMAL SAVE`), but it looks the player up in INQUIR and quits without one:
"Hey! You should run :INQUIR. I don't play with strangers." The packs' INQUIR database
(`src/inquir/_upd1_.*`) has only the daemons. The entries go into the packs
([Accounts, INQUIR and PWORD](#accounts-inquir-and-pword-planned)); the ANIMAL snapshot is made
after that, once ANIMAL has said "Howdy".

## Accounts, INQUIR and PWORD [INQUIR built; PWORD planned]

(Don, 16 December 2026.) Logins for the home directories the packs already have, an INQUIR
entry for Don, and PWORD as an option, so a visitor can apply for an account the way tourists
did.

**Who.** The packs have home directories `A2DEH`, `CSTACY`, `GLS`, `KMP`, `LARS`, `MINSKY` and
`RMS` (from `src/`). Lars Brinkhoff's is `LARS`. The first accounts: `A2DEH`, `RMS`, `MINSKY`,
`CSTACY`, each with its user name as the password. More accounts and directories later.

**INQUIR.** One entry, `A2DEH`: name "Hopkins, Don" (INQUIR's "Last, First", which ANIMAL
splits to say "Howdy, Don"), group `T` (tourist), nothing else. GUEST needs one too for ANIMAL to
play with visitors: "Guest, Tourist", group `T`. The way in is the build's: write the request
file `INQUIR; .UPD1. >` (`BEGIN:`, one `ITEM:<tab>value` line per field, `SUNAME` required,
`END:`), then run `INQUIR; INQUPD BIN` as a job named `INQUPD`, which merges it into
`INQUIR; LSR1` and stops at `:KILL` (PDP-10/its `build/basics.tcl`).

**PWORD and PANDA.** Both assemble from `SYSEN1; PWORD` (`$$PAND`). The build installs PANDA as
`SYS; TS PANDA` with its password set to **panda** (`spword/107150326162`), and PWORD as
`SYS; ATSIGN PWORD`, which nothing loads: ITS loads `SYS; ATSIGN HACTRN` for a new console
(`its.1652`), and that is DDT. PWORD logs you in and then loads `SYS; ATSIGN DDT`, so turning it
on means putting DDT at `ATSIGN DDT` and pointing `ATSIGN HACTRN` at PWORD. Its database
starts from `CSTACY; BIG DAT` (PWINIT, which also sets "we allow applications"; PWORD's `:ACOUNT`
takes them). In PANDA, `SET <name> -ON` adds a user; "if the user is not in the database, it
defaults his password to his UNAME". That is the rule Don asked for.

**Optional.** Without PWORD, ITS asks for no password and any name logs in, as on MIT-AI for
tourists. That stays the default. PWORD is a separate snapshot (or entry) whose ^Z gets PWORD's
login, so applying for an account is something to try, not a gate.

**Into every image.** `ka10-its.mjs` keeps ITS's writes in memory. Two flags make them pack
files: `--keys TEXT` types without a Return (LOCK's answers), and `--commit DIR` writes each pack
with its written blocks applied. One run, logged in as GUEST:
1. `:create` the INQUIR request, then run INQUPD.
2. Run `:panda` with `SET A2DEH -ON`, `SET RMS -ON`, `SET MINSKY -ON` and `SET CSTACY -ON`.
3. Shut down the way the build does: `:lock`, `5kill`, `y`, ^C, `q`, `:logout`, then
   "SHUTDOWN COMPLETE".

Then: boot the new packs and check `:whois a2deh` and ANIMAL's "Howdy". Upload the packs, remake
`warm.json`, and remake and upload every snapshot (its, macsyma, maclisp, logo, adventure,
zork). Then ANIMAL's own entry and snapshot. Story users' mail and files
([the mystery room](sparcstation/NEWS-WORKBENCH.md)) go in by the same run.

**Built (29 December 2026).** The packs now have INQUIR entries for GUEST ("Guest, Tourist", group
T) and A2DEH ("Hopkins, Don", group T), and GUEST's directory with `_MSGS_`. One run of
`ka10-its.mjs --type-ms 30 ... --commit DIR`, logged in as GUEST: `:print guest;..new. (udir)` and
`:create guest;_msgs_ guest`; then for each entry TECO writes `INQUIR; .UPD1. >` (`i` the lines,
`ewinquir;.upd1. >$hpef$$`), and `:job inqupd`, `:load inquir;inqupd bin` and `$g` merge it.
INQUPD takes the first request in a file, so each entry is its own file and its own run. Then the
build's shutdown (`:lock`, `5kill`, `y` after "GO DOWN?" and its line end, ^C, `q`, `:logout`) to
SHUTDOWN COMPLETE, and `--commit` writes each pack with the blocks ITS wrote applied. `:whois
a2deh` says "Don Hopkins", and ANIMAL says "Howdy, Tourist". The packs before it are kept in
`its/dl/pdp10-ka-before-accounts/`. PWORD and PANDA wait: without them any name logs in, as
before.

**DOCTOR.** `:lisp games;doc` runs KMP's DOCTOR (`GAMES; DOC`). It keeps the lab's rule, no games
from 9am to 8pm on weekdays unless you are one of its WINNER list (TNP, KMP, CSTACY, GLS and
others), so its snapshot is made with `--now` set to an evening; once loaded it keeps listening.

## MacLisp, fast and in view

MacLisp runs on the page, and its objects can be browsed
([below](#lisp-mdl-and-zork-read-out-of-core)); the 3D view here is a goal, not built. It tests this
design in two ways:

- **It runs on half-words.** A cons is one word, CAR in the left half and CDR in the right, so
  `CAR` is `HLRZ` and `CDR` is `HRRZ`, and NIL tests are jumps on a half. Lists are walked with
  `PUSHJ`, `POPJ`, `PUSH` and `POP` on a stack pointer that is itself a count and an address in
  halves. Those are the instructions the two-array memory does in one load or store, and the ones
  the compiler should make fastest. MacLisp's own compiler already open-codes fixnum and flonum
  arithmetic, so compiled MacLisp runs mostly straight-line code with few traps.
- **Its types are in its memory map.** MacLisp keeps each type in its own segments (BIBOP, a big
  bag of pages) and looks a word's type up in a segment table by address. The table is in core,
  so the cabinet can read it too, and can tell whether a word is a cons, a fixnum,
  a flonum, a symbol or an array.

A viewer can use both. [RingView](../../apps/ties/src/lib/RingView.svelte) already does
the same for PIXIE: it reads core live, lays the structure out in 3D, lights the cells that
changed, and opens a cell in the memory panel when clicked. A MacLisp view reads the segment table
for types and walks conses from roots: the obarray of interned symbols, their property lists and
values, and the stack. The planes add what core alone can't show. The writer plane shows which
function last did a `RPLACA` or `RPLACD` on a cell, the heat plane shows which lists are being
walked, and the age of each write shows the free list being used up and refilled by the garbage
collector. `src/ka10/maclisp.ts` already reads the segment table and the roots.

## The switch boots ITS

The switch rung exists, in [src/ka10/](src/ka10/), and it boots ITS 1652 and logs in. It was
written on the PDP-10's sixtieth birthday. It skips ahead of the phases below: it went straight
to the `its-ka` pager, the PI multiplex and the RP10, because ITS was the goal.

- [ka10.ts](src/ka10/ka10.ts), `Ka10`, ports the KA10 and ITS paths of `kx10_cpu.c`: the
  instruction set, the APR and PI devices, MIT's channel 1 multiplex, the ITS pager (`LPM`,
  `XCTR`, the age bits, one-proceed, the quantum timer) and `CIRC`. SIMH's `goto`s become
  methods (`fnorm`, `skipOp`, `jumpOp`, `ldbPtr`) or the entry states of one pass of the loop
  (fetch, no-fetch, the indirect chain, `last`). It keeps SIMH's instruction history, and
  `showHistory` prints it in the columns of SIMH's `show history`.
- [events.ts](src/ka10/events.ts) is SIMH's event queue in SIMH's units: a tick wherever SIMH
  decrements `sim_interval`. Scheduling a waiting unit does nothing, as in SIMH.
  Microseconds convert at a fixed rate of one tick each, where SIMH calibrates against the
  wall clock, so every run is the same.
- [devices.ts](src/ka10/devices.ts) ports the console teletype (`120`), the paper tape reader
  and punch (`104`, `100`) with SIMH's RIM boot, the RP10 (`250`) with RP03 packs behind its
  DF10 channel and ITS's address extension, and Paul DeCoriolis's clock (`500`). `ItsMachine`
  wires them up the way the PDP-10/its project's `run` file does, minus the network, the
  terminals and the displays.

**The recipe.** [scripts/ka10-its.mjs](scripts/ka10-its.mjs) does what `build/build.tcl`
does to SIMH: it mounts `rp03.2`, `rp03.3`, `rp03.0` and `rp03.1` from the prebuilt `pdp10-ka`
image as units 0 to 3, boots `dskdmp.rim` from paper tape, and types `its`, Return and
Altmode G at the `DSKDMP` prompt. ITS answers `KA ITS 1652 IN OPERATION` after 60 simulated
seconds, which is under 3 seconds of wall time, and `--login NAME` goes on to Control-Z and
`:LOGIN`. The script only reads the packs, and blocks ITS writes stay in memory. That matters:
packs that a SIMH run wrote to and did not shut down cleanly make the salvager stop on
`DIRECTORIES OUT OF PHASE`. A test does the same boot when the packs are present.

**Against SIMH.** [scripts/ka10-trace.mjs](scripts/ka10-trace.mjs) prints the port's
instruction history in the columns of SIMH's `show cpu history`, stopped at a breakpoint, and
[scripts/ka10-tracediff.mjs](scripts/ka10-tracediff.mjs) finds the first difference from SIMH's.
Booting DSKDMP, both stop at DSKDMP's first instruction (`break 776400`), 5,147,944 instructions
in, and the last 300,000 instructions are the same in every column. That stretch is the RIM
loader reading the tape, then DSKDMP's own loader, so the reader's timing agrees as well as the
arithmetic. The flags column's clock bit is ignored, because SIMH's clock follows the wall
clock. SIMH's input comes from expect, so its keystrokes land at different times, and the two
traces part after the `DSKDMP` prompt. Comparing ITS itself waits for a deterministic SIMH clock
or for lockstep against the halves switch.

**Devices plug into any rung.** [bus.ts](src/ka10/bus.ts) is what a device sees of the
processor, `Ka10Bus`: the event queue, `attachDevice` for a device code's CONO, CONI, DATAO
and DATAI, `setInterrupt` and `clrInterrupt`, and core for the data channels. The devices in
`devices.ts` import that interface and never a CPU, so the same console, tape, disk and clock
serve the SIMH port, the halves switch and the Korz rungs. `Ka10Rung` adds what the cabinet
drives (run, step, history, the save format), and [its.ts](src/ka10/its.ts) builds the ITS
machine on whichever rung `rung: "simh" | "halves"` names.

## The halves switch runs in lockstep

[halves.ts](src/ka10/halves.ts), `Ka10Halves`, is the second switch: written by hand, words
as numbers below 2^36, core as two `Uint32Array`s of 18-bit halves. It follows the SIMH port
memory reference for memory reference. What it didn't do yet it handed to the SIMH port as a
coprocessor, counting those instructions by opcode; now it does every instruction itself
(`ASHC` was the last, below).

[lockstep.ts](src/ka10/lockstep.ts) steps two rungs one instruction at a time and stops at the
first difference in the registers, the accumulators or the tick count, and in all of core
every so often. [scripts/ka10-lockstep.mjs](scripts/ka10-lockstep.mjs) boots ITS on both, typing
the same keys at the same instruction. Lockstep found three bugs in the halves switch's first
run, each in a few seconds: the coprocessor's operand fetch from an accumulator didn't update
`MB`, it started from a stale `MB`, and the UUO word packed the opcode one bit too high. Now
the two agree for 40 million instructions, through `IN OPERATION` and the system job's
logins, with core compared every 100,000.

The halves switch boots ITS in 0.9 s of wall time, at about 21 MIPS against the SIMH port's 7.
`--rung halves` runs it in `ka10-its.mjs`, and `--cmd TEXT --wait TEXT`, repeated, types
at the logged-in console.

**MACSYMA is on the packs.** The prebuilt `pdp10-ka` image includes MACSYMA 1001 (the
PDP-10/its build makes it with `MACSYMA=yes`, from `build/macsyma.tcl`), and it runs on the
halves switch:

```
node scripts/ka10-its.mjs ~/GroundUp/git/its/dl/pdp10-ka --rung halves --login DON \
  --cmd :macsym --wait "(C1)" --cmd "integrate(1/(x^3+1),x);" --wait "(C2)"
```

It integrates `1/(x^3+1)`, factors `x^12-1`, expands `sin(x)/x` as a Taylor series, and sums
`1/k^2` to 200 as 1.63994655, all in under three seconds of wall time from boot.

**What the coprocessor still does.** Over the boot, the login and those MACSYMA commands,
the instructions handed over were, most first: `LSHC` 844,456, `IDIV` 56,420, `ROTC` 23,527,
`IMULI` 15,975, `CIRC` 11,406, `DIV` 9,295, `MUL` 8,292, `IMUL` 4,205. The floating
instructions together came to about 300.

Those are now written in the halves switch too: `IMUL`, `MUL`, `IDIV`, `DIV`, `ROTC`, `LSHC`
and `CIRC`, in plain numbers. `MUL`'s 70-bit product is built from 18-bit pieces. `IDIV` is a
plain `Math.floor`, which is exact here: with both operands below 2^36, a double's quotient
can't round up to the next integer. `DIV` is SIMH's bit-serial loop, and nothing in it passes
2^38. [halves.test.ts](src/ka10/halves.test.ts) runs them in every mode against the SIMH port
on random and edge-case words and shift counts: 30,000 cases each in the suite, 1.5 million
each on a long run. Breaking one line of `IDIV`'s remainder makes it fail at once. An earlier
mutation, on a correction for the quotient rounding up, survived, which is how that
correction turned out to be dead code. MACSYMA's session now runs end to end,
`factor(2^64-1)` included, in 3.8 s of wall time from boot.

**`ASHC`, the last one.** It was left on the coprocessor longest, because its overflow test
leans on C: SIMH shifts the sign fill and the high word left by the count in a `uint64`, keeps
bits 35 to 63, and compares them, and a count of 64 to 70 wraps mod 64 there. The halves switch
gets the same bits from numbers below 2^36 without a 64-bit value: `past34(x, s)` is
`floor(x / 2^(35-s)) mod 2^29` for counts up to 35, and `(x mod 2^(64-s)) · 2^(s-35)` above,
both exact in a double. The shifted words are sums of pieces that don't overlap, as in
`LSHC`. Its test runs 30,000 cases in the suite and agreed on 1.5 million on another seed;
taking the count mod 64 out, or the sign fill of a long right shift, makes it fail. ITS boots on
both in lockstep for 40 million instructions with core compared every 100,000, and MACSYMA
factors `2^64-1` as `3 5 17 257 641 65537 6700417` with nothing handed over (`[coprocessed:
none]` in `ka10-its.mjs`; that session needs `--seconds` past the default 120). The coprocessor
now runs only floating point, and only with no floating unit plugged in (`float: undefined`).

## Snapshots

`ItsMachine` and `Tops10Machine` save themselves between runs into the same directory of
files a PDP-7 snapshot is (`src/ka10/snapshot.ts`), so the snapshot library, its shelves and
its zips carry them unchanged:

| File | What it holds |
| --- | --- |
| `SNAPSHOT.yml` | `requires: { cpu: ka10, machine: its or tops10, memWords }`, and `cycles`, the instructions run |
| `cpus/ka10/state.yml`, `core.bin` | the processor's state as `state()` gives it, and core, one little-endian uint64 a word |
| `events.yml` | the event queue in order, each unit by name with its ticks left |
| `devices/<name>/state.yml` | each device's registers and buffers: `cty`, `tk10`, `ptr`, `dp` (with its DF10), `pd` |
| `devices/ptr/tape.bin` | the tape in the reader |
| `packs/dpa<n>/written.yml`, `.bin` | the blocks written to each pack, by number |

A device's `setState` never touches the queue; loading puts the queue back whole, unit by
unit, in the order it was saved, so two units due at the same tick still fire in the same order.
The packs themselves aren't saved: loading wants the same packs attached, each one a
`WrittenPack`, which keeps the machine's writes apart from what it was given (`OverlayPack` over
a read-only pack; the page's range-fetched packs already did). The saved state picked up
`MI_flag`, which neither rung saved before, and the halves rung's dance counters.

The tests (`snapshot.test.ts`) save a running machine, load it into a fresh one and run both in
lockstep, core compared, then run on and compare what they typed: a small program on each rung,
through a zip; a halves snapshot loaded into the SIMH port; ITS saved in the middle of its boot,
just after its first disk write, which comes up to `IN OPERATION` the same, with the same
blocks written; and TOPS-10 saved with the date typed but not yet read. Leaving the queue out
of a load fails all of them; leaving out the RP10's sector buffer fails the ITS one.

On the page, the Snapshots node asks the worker between slices (`its-worker.js`): it adds
`page/worker.json` (the system, the packs' names, whether ITS is up) and the page adds
`page/console.json` (the paper). A load goes only onto the same system on the same packs, drops
the boot script, and puts the paper back. An ITS snapshot after logging in is core's 8 MB and
about 3 MB of written blocks; its zip, with the big files deflated, is under 1 MB. ITS prints
`ITS revived!` after a load, as it does whenever its clock jumps: the date it reads from the
PD clock is the real one.

**Record and replay** keeps a recording as one of these snapshots with a `RECORDING.json` in it
([EVENT-STREAMS.md](EVENT-STREAMS.md#recording-on-the-apple-the-pdp-10-and-the-sparcstation)).
During a replay the PD clock reads the time the recording was made, so ITS ends with the same core.

## Floating point is a dimension

The KA10's floating point is integer work in the hardware: a sign, an 8-bit excess-128
exponent and a 27-bit fraction, negatives as the two's complement of the whole word, no
hidden bit. Add, subtract, multiply, divide and scale, truncating or rounding at one fixed bit,
with the long forms keeping a second word. Sine, square root and arctangent were library
subroutines built on those, so the instructions are all there is to get right.

SIMH does it bit by bit in `uint64`: the fraction shifted left 34 into a 64-bit field, aligned,
added, normalized one bit at a time and rounded at `FPRBIT2`, with a special case for a
negative exact half. IEEE doubles can hold every KA10 float exactly, but their arithmetic
rounds differently, has no unnormalized operands, and gives Infinity where the KA10 sets
overflow and wraps the exponent. So doubles serve for looking at floats (the display, the
music), not for computing them.

[float.ts](src/ka10/float.ts) makes the floating unit a plug: a `FloatUnit` does `fad`, `fsb`,
`fmp`, `fdv`, `fdvl` and `fsc` on the processor's registers, and the processor fetches by mode
before and stores by mode after. It is the dimension a Korz rung will dispatch the floating
instructions on. The first unit is `exact`, SIMH's algorithm in plain numbers:

- the 64-bit field as two unsigned 32-bit halves;
- the 54-bit product from two partial products below 2^53;
- `FDV`'s `(BR << 28) / AR` as two 14-bit steps of long division, each exact;
- `FDVL`'s 55-bit dividend as `hi·2^27 + lo`, where comparing and subtracting the shifted
  divisor only ever touch `hi`.

A randomized test runs every floating instruction in every mode, on normalized, unnormalized,
random and edge-case operands, on the SIMH port and the halves switch, and compares the
accumulators, memory, flags and PC: 60,000 cases in the suite, and 3 million on another seed
agreed. A loop of `FADR`, `FSBR`, `FMPR` and `FDVR` runs at 16 MIPS with `exact`, 4 on the
SIMH port's BigInts, and 2 through the coprocessor (`float: undefined`).

More units plug in beside it. Native doubles would be an opt-in for speed, with a shadow unit
that runs `exact` alongside and logs every disagreement, so you learn which programs notice.
And `listening(unit, ear)` wraps any unit so every floating instruction reports its opcode,
operands, result and flags. That's where VM Radio's floats come from: a MACSYMA `float()`
or a MacLisp numeric loop sounding its own arithmetic, at no cost when nothing is listening.

## Fuzzy floats

[fuzzy.ts](src/ka10/fuzzy.ts) is a unit with numerical error on a dial. `fuzzy(unit, dial)`
lets `unit` compute, then perturbs the result word by a shape, at a rate, on chosen operations,
reproducibly from a seed:

- `ulp=N`: plus or minus up to N in the last place;
- `bias=N`: always N, a rounding that leans;
- `bits=LO-HI`: one fraction bit flipped;
- `chop=N`: the low N bits cleared, a machine with a shorter fraction;
- `exponent=N`: the exponent off by up to N.

It keeps a log of every result it changed, with the exact value beside the fuzzed one.

**Testing the tests.** The randomized float test is run against fuzzy units of every shape at
rates down to one result in a thousand, and it must catch each one at the first perturbation:
it does, every time. The same test passes a fuzzy unit dialed to rate 0. A float test that
can't tell one unit in the last place from exact wasn't testing floating point, and now
that's checked.

**Asking programs how much they care.** `--fuzz DIAL` on `ka10-its.mjs` runs the halves switch
with a fuzzy unit, and MACSYMA answers:

| dial | `float(sum(1/k^2,k,1,200))` | `sqrt(2.0)*atan(1.0)*4` | results changed |
|---|---|---|---|
| exact | 1.63994655 | 4.44288296 | — |
| `ulp=1,rate=0.01` | 1.63994655 | 4.44288296 | 1 of 116 |
| `ulp=100,rate=0.1` | 1.63994655 | 4.4428763 | 11 of 116 |
| `chop=8` | 1.63994598 | 4.44285583 | 46 of 116 |
| `chop=16` | 1.63867188 | 4.4375 | 51 of 116 |
| `bias=1000` | 1.63996929 | 4.4434286 | 119 of 119 |

The sum is computed in exact rationals and converted once, so scattered noise doesn't reach
it, and only error in the final conversion does. The square root and arctangent are MACSYMA's
own float subroutines, so the noise in them shows. With `bias=1000`, MACSYMA's
`float(%e^%pi-%pi)` prints `%E^%PI - 0.9999851 %PI`: even the coefficient 1.0 it made
along the way leans.

**Why it's a Korz thing.** In the halves switch the unit is one field you assign. In a Korz
rung the floating dimension is a slot table, and fuzz is a layer pushed on it. A layer can be
scoped like any other: to one ITS job, by its page tables, to a range of PCs, to the next
thousand instructions, or to `fmp` alone. `why` on a printed digit can then name the layer and
the logged perturbations that produced it. And a layer pops off again, so you can run a
program exact, fuzz one routine, and compare, without touching the program or the emulator.
The same plug carries the listening unit for VM Radio, so the error itself can be heard: noise
as noise.

**Next.** MIT-AI in the browser: the halves switch in a worker, a teletype, the packs a block at a time over HTTP; then VM Radio, then the Korz rungs.

## Terminals: SUPDUP first

ITS was used from display terminals, and its terminal protocol is SUPDUP: the host sends
cursor moves, clears and inserts as codes, and the terminal keeps the screen. A SUPDUP
terminal is small to write in the page, and it is the right first terminal: ITS knows it,
and no CRTSTY (ITS's translator for terminals that are not SUPDUP) is needed. It can save
lines that scroll off, which a real one could not. The console TTY is a glass teletype, a
paper teletype's protocol on a screen; it stays for the console. The Knight TV, the ninth
floor's bitmap terminals (above), comes later.

**A display on the console itself, without a network.** Built: the Console node's Display view
(below). ITS has a terminal type for a terminal whose own software reads ITS's display codes:
`%TNSFW`, the "software" TTY (`SYSTEM; BITS`, `TS3TTY`: "SOFTWARE TTY GETS THE CODES AS THEY
APPEAR IN THE BUFFER"), chosen with `:TCTYP SOFTWARE`, `IMLAC` or `TIMLAC` (`SYSENG; TCTYP`).
Those codes, `%TDMOV` 0200 to `%TDMAX` 0254, are the ones SUPDUP's output carries, so the page
that reads them is the screen half of a SUPDUP terminal, on any line. On a 7-bit line ITS escapes
them itself, so the CTY's seven bits were never in the way; what was missing was a terminal that
reads them.

SUPDUP's other half, the connection's terminal options and size sent at login, is for the network and
comes with Chaosnet below.

## One ITS for everyone: the server and its backplane

The KA10 runs in Node as it runs in the page (the ITS boot test is Node), so one ITS can run on
the server, up for days, and people connect to it from a browser with nothing but a terminal and
a network connection: a time-sharing system again, shared. The server's side is a backplane, the
machine's lines carried over WebSockets; the browser's is a terminal, or a Knight TV.

How terminals reach ITS on this configuration, from the PDP-10/its project's SIMH run script for
the KA (`dl/pdp10-ka/run`):

- **Hardwired lines**: the TK10 (port 10000 there) and the Morton box, MTY (10003, and lines on
  10015-10018), which SIMH offers as telnet. Teletype lines; the simplest way in.
- **Chaosnet**: `set ch enabled`, peered over UDP to a Chaosnet bridge. ITS's SUPDUP server
  answers on Chaosnet, and it is how the project's own users SUPDUP in.
- **TEN11** (10011): the bus link to the PDP-11 that runs the Knight TV system, the TV-11.
- **The IMP** (`tap0`): TCP/IP. The largest, and not needed for any of the above.

The order, each a step that works on its own:

1. **MTY lines over WebSockets**: the Morton box in the emulator, each line a socket, a dumb
   terminal in the browser. Several people on one ITS, typing.
2. **CH10 Chaosnet**: the interface in the emulator, and the server speaking Chaosnet to it, so a
   browser's SUPDUP terminal (with its saved lines) talks to ITS's real SUPDUP server.
3. **TEN11 and the TV-11**: the PDP-11 emulated beside the KA10, its frame buffers sent to
   browsers as Knight TV screens.

Who may connect, how many, and what a guest can do to the shared machine (log in, or only watch)
is decided before step 1 ships; none of this is built yet.

## In the browser

The Machine Room's PDP-10 entries are rooms of the catalog ([machine-room/](machine-room/), inheriting machines/pdp-10): ITS at DDT's star
prompt, MACSYMA, MacLisp and Logo, each logged in and started after the boot, TOPS-10's monitor
and MUD. HHTEST, which only halts at 201, is a test (its/README.md), not an entry. The page (`apps/ties/src/lib/machines/Pdp10Machine.svelte`) runs the halves engine
in a Web Worker (`its-worker.js`) and shows the console teletype as paper. Its outline has the
programs with lines to type into them, the run, the packs, the tests, preferences and About, and
anything with a 📌 goes in the toolbar.

The packs are 330 MB, so they are not in the page or in git: they are served from the data disk
and read in 32 KB chunks with HTTP Range requests, the chunks a boot needs first
([its/README.md](its/README.md)). A boot, a login and MACSYMA's first prompt fetch about 6.4 MB.
What ITS writes stays in the tab. The worker runs flat out while the console is busy and at a
KA10's pace once it has been quiet, unless told otherwise.

The console prints at a baud rate the person picks, from Instant to 110 (a Model 33's 10
characters a second), on the page's clock and not the KA10's. The CTY device itself takes 10,000
simulated ticks a character, so on the machine's side printing speeds up and slows down with the
emulator; the page holds what ITS sent ahead and prints it at the chosen rate, with a button that
prints everything waiting.

**The bus dance.** The halves rung keeps counters for it, never reset: `userInstructions`, the
instructions run in user mode; `uuos`, the UUOs run in user mode by opcode, which on ITS are its
system calls, 040 `.IOT` to 047 `.ACCESS` (`UUOMIN` in `SYSTEM; ITS`); and `interrupts`, by
priority level. While the dance is on, the worker samples the PC after each run, ITS's or a
program's, counts the cylinders the packs are read and written at, and every 100 ms posts what
changed. The voices (`PDP10_VOICES` in [dance.ts](src/dance.ts)) are the KA10, the RP03 packs and
the interrupts, over the regions ITS and programs; each system call has a sound
(`ITS_CALLS`); the paper plays each character as it prints, and each key typed bends the music.
The load is how fast simulated time runs against the wall's, the fill the programs' share of the
instructions. Booting and logging in, programs run 1.4% of the instructions; a `:listf sys;` is
19%, with 1,536 `.IOT`s, 1,181 `.CALL`s and 598 `.OPER`s.

**The data switches** are the music seed, 36 of them as twelve octal digits (`switches:` in an
entry's `runs`, or `?seed=` in the address), as the PDP-7's 18 are six. ITS reads them only for a
program that asks, with `.RDSW` (`.OPER 20`), so they twist the music without changing the system.

### The worker, and what it costs

The KA10 has run in a worker since it first ran on the page (130be76f, 27 Nov 2026), for two
reasons. The RP10 reads a block inside an instruction, and a chunk not yet fetched is fetched then
with a synchronous request, which a worker may make and the page's thread should not. And ITS
flat out would hold the page's thread; the worker runs it in 25 ms slices and posts what it says.

What the page knows of the machine is what the worker posts: output, the phase, stats every
500 ms, the dance's summary every 100 ms while it is on, and the words the memory node asks for
with `peek`. Each crossing is a message, about a frame late. So:

- **Per-instruction hooks reach the page only as summaries.** A Korz hook on the KA10's sea (not
  built) runs in the worker beside the machine and posts what it finds, as the dance's counters
  do. A hook that stops the machine for a person is a message and a pause.
- **Sound is a frame behind.** Web Audio is not in workers, so the bell, the interrupts voice and
  the dance's notes are events the page plays when they arrive. Sound made from the instruction
  stream itself, sample by sample (an AM radio beside the CPU), needs the worker to post sample
  buffers the page plays a little late ([AM-RADIO.md](AM-RADIO.md)).
- **A live view of core, where the browser allows it.** In desktop Chrome 137 and later the
  machine pages are served with `Document-Isolation-Policy`, which isolates the page by itself
  and still lets it embed anything, so shared memory is on there with nothing to do. Elsewhere
  the memory node asks with `peek` and gets a snapshot back, unless the page opts in: with
  `?shared=1` on the page's address (or the memory node's **shared** button,
  which reloads the page), the server sends the cross-origin isolation headers, the worker puts
  core in a `SharedArrayBuffer` (`Ka10Halves`' `shared` option), publishes the accumulators and
  pager registers after every slice (`publishLook`), and the page reads words itself through the
  same page-table walk (`lookWord`). It's an optimization: where the browser doesn't isolate the
  page, everything works by asking, as before. Only the opted-in page loses embeds of sites that
  don't allow it. A word read while the worker is writing it can show one half old and one half
  new, which a monitor can live with. An audio worklet could read the same core next.

**Planned: a switch, and measurements.** The worker stays the default. A toolbar switch runs the
same machine on the page's thread instead, as the PDP-7 runs: the packs' chunks fetched with
`await` before the boot needs them (warm.json's list, then on a miss the run pauses, fetches and
goes on, in place of the synchronous request), runs in slices short enough that the page keeps
its frame rate, and the hooks, the voice and the memory node reading the machine directly. Then
measure both ways on the same boot and the same program, and write the numbers here:

- instructions a second, flat out and at a KA10's pace;
- the page's frame time and dropped frames while ITS is busy, and while scrolling or typing;
- time from a key to its echo;
- the delay from an event to its sound;
- the boot's time to DDT's star, and the bytes fetched.

### The console: paper, glass or a display

The console prints on paper, on a glass screen or on a display (Console, in the outline). ITS's TCTYP knows
its console as `Printing`; on glass the boot types `:tctyp glass` before it hands over.
Switching later types nothing, since the console may be in a program or not on ITS at all (MUD's
prompt is a star too); on ITS the Console node then offers a button that types the `:tctyp`. As glass, `%TNPRT` at 79 by 24 with no overprint (`SYSENG; TCTYP`), ITS
erases a rubout with backspace, space, backspace, and stops long output at
`--More-- (Space=yes, Rubout=no)`. The screen (`glass-screen.js`) is 80 by 24 and scrolls at the
bottom: return, line feed, backspace and tab, nothing addressed. Both views share the bell
(Control-G rings, or flashes when muted) and the speaking (`tty-voice.svelte.js`): what ITS
prints, less the echo of what was typed, goes to an `aria-live` region when it pauses, and with
Speak on it is read aloud in the chosen voice.

As a display the page types `:tctyp imlac height 24 width 79 scroll scrlcount 1` (an Imlac:
cursor addressing, lowercase, insert and delete of lines and characters; `width 79` because ITS
keeps the last of the 80 columns for the `!` at a continued line), and then Control-L, so DDT
clears the screen and ITS's cursor and the page's both start at the top. ITS then sends its display codes, and
`ItsDisplay` (`src/ka10/its-display.ts`) draws them on an 80 by 24 screen: on a 7-bit line each
code above 0176 arrives as 0177 and then the code less 0176, and the arguments of `%TDMOV`,
`%TDMV0` and `%TDMV1` have 1 added (`SYSDOC; ITSTTY` K/1). It handles cursor moves, the clears
(`%TDCLR`, `%TDEOF`, `%TDEOL`, `%TDDLF`), `%TDCRL`, insert and delete of lines and characters,
region scrolls, inverse video, the bell, and answers `%TDORS` with `^\ ^P v h`, which only a type
with `%TPORS` asks for (Timlac does, Imlac does not). The voice, the dance and the grue hear the
characters drawn, with a space for each move. Lines that leave the top, by a scroll or a clear,
are kept, and Copy gives them with the screen.

ITS runs a display in wrap mode unless told `scroll`: at the bottom it moves back to the top line
and clears it, so a game's newest lines land above its oldest and the bottom of the screen looks
stuck. In scroll mode a `%TDCRL` on the bottom line rolls the screen up `TTYROL` lines. An Imlac's
`TTYROL` is 10 (`SYSENG; TCTYP`), `ItsDisplay` rolls one, and with the two apart ITS puts the
cursor nine lines above the page's, so Zork's rubout erased a letter on the wrong line;
`scrlcount 1` makes them agree. Without the Control-L, ITS counts the rows the printing boot left
while the page's screen has scrolled past them, and `:create`'s prompt, which moves the cursor
itself, wrote over an earlier line. Checked on the page: Zork scrolling a line at a time with
rubouts erasing after the screen has filled, `:listf sys;` a screenful at a time with Space for
more and Rubout to stop, and EMACS (version 163) with its mode line on row 20, typing,
Control-P, Control-A and Control-K, and Control-X Control-C back to DDT. Not done: `^\` typed by the
person is not doubled, Meta is not sent as `^\ B x`, and the screen does not change size. The CTY
passes 0177 through (`devices.ts` keeps seven bits and drops only NUL).

On paper and glass, Zork's MDL echoes a rubout as a backslash and the character taken back
(`lookx\x`), as it does on any terminal it can't move the cursor on, `:tctyp glass` or not; the
command it reads is the corrected one.

### The jobs, read out of core

Every half second the worker reads the system's job table out of memory and posts it when
anything but a PC has changed; the page's Jobs node lists it. Nothing is asked of the system:
the table is read as its own status programs read it, and every address is checked before it is
followed, because the system rewrites these words while it runs.

On ITS, `itsJobs` (`src/ka10/its-jobs.ts`) reads it as PEEK does (`SYSEN2; PEEK`). The symbols come
from exec DDT's table. A job is a block of `LUBLK` words, `USRHI` bounds them, and each job's
`UNAME`, `JNAME`, `SUPPRO`, `TTYTBL`, `USTP`, `FLSINS`, `UPC` and `APRC` say who owns it, what it is
called, its superior, its terminal, whether it is stopped or blocked, its PC, and whether its tree is
disowned. Superiors make trees, one for each user. Following `TTYTBL` down a tree, from a job that
gave its terminal to an inferior, finds the job the terminal is typed to. Checked with two users,
one on the console and one on a second terminal, and through Zork's quit and Control-Z back to DDT.

On TOPS-10, `tops10Jobs` (`src/ka10/tops10-jobs.ts`) reads it as SYSTAT does, through the tables
the GETTAB call serves. Location 410 holds NUMTAB, which is checked by its entry for itself
(`.GTSLF`). From it come `JBTSTS` (run, command wait, logged in, and the wait code), the
project-programmer number, the program's name, the terminal's DDB (its first word names the
device), the number of jobs (`.GTCNF`, `%CNSJN`), and the two-letter names of the wait codes
(`.GTWSN`). The page explains the codes from 6.03's `S.MAC`. MUD at its prompt is `NA`: it naps a
second at a time (`HIBER`) to move the monsters. After two Control-Cs it is `^C`, still named MUD.

The ITS easter egg watches the console's tree. Once it has been typed to Zork, the next time it is
typed to HACTRN (DDT), after a quit or a Control-Z, Lars Brinkhoff's overview of ITS pops up. It
does not pop again while it is playing, and it does not pop again until Zork has been entered again.
The same tables start Code Monkey after ten minutes in MIDAS, TECO, MACRO or another coding program
([EASTER-EGGS.md](EASTER-EGGS.md)).

### Lisp, MDL and Zork, read out of core

The page can look inside any MacLisp or MDL running on ITS, whoever's job it is and whatever
program is written in it: Macsyma, Haunt, Zork, or a bare prompt. The **Lisps** node has a menu of
them. For the one chosen it lists every global with its value, and everything the garbage collector
starts from, and opens any object as deep as it goes. Each keeps its own search, type and open rows
while another is looked at. It is read only, twice a second, while the node is open and the job
waits for a key.

- `itsJobCore` (`src/ka10/its-core.ts`) follows the job's page map, which ITS keeps at `UPGMP` in
  its user variables, and copies the job's memory as the job sees it. A page the program has not
  used yet is not in core, and what is on it is reported as not in core. `itsJobAcs` gives the
  job's registers, which say where its stacks end.
- `browseObjects` (`src/objects.ts`) is the browser, and knows no language. What is open is a path
  from a global or a root, followed again in each new copy, because a collector can move everything.
- `MacLisp` (`src/ka10/maclisp.ts`) finds the table of internal addresses that MacLisp keeps for
  loading compiled code, by its names in SQUOZE, and from it the segment table, which gives every
  address a type. Its roots, in the collector's order (`L; GCBIB`): registers, the stack, the
  bindings in force, protected cells, interrupt functions, obarrays, arrays and read macros.
- `Mdl` (`src/ka10/mdl.ts`) reads MDL's own type table, so Zork's `ROOM`, `ADV` and `OBJECT` are
  found by name. Its roots: the process's registers, the stack as frames, bindings and values, the
  transfer vector and the associations.

**Another language** is one class that implements `ObjectWorld`: `facts`, `globals`, `roots`,
`typeOf`, `print` and `inside`. Add its `find` to the worker's list (`its-worker.js`) and it is in the
menu; the panel (`ObjectBrowser.svelte`) needs nothing.

**The Lisp duel**, on MacLisp's page, runs a second Lisp on TTY 1, MERLIN's, beside GUEST's on the
console. MacLisp reads numbers in the base `IBASE` and prints them in the base `BASE`, two globals any
program can set. Each side shows both, read from its memory, and casts spells: a `setq` typed at the
other Lisp. A 10 is always the base it is read in, so `(setq ibase 10)` never breaks a spell. `10.`
with a point is always decimal, and does. `(setq base 'roman)` prints twenty as `XX`.

`zorkState` (`src/ka10/zork.ts`) knows the order of the slots in `LCF; DEFS`. The Zork Dashboard node
shows the room and its exits, who is where with what, and every thing in the game that is in core.
The thief on his rounds is in no room; his demon's record, `ROBBER-DEMON`, says where he is.
**Zork's map** is a node beside it: the rooms from the source, drawn as you find them, with doors and
flags as they are in memory ([ZORK-MAP.md](ZORK-MAP.md)).

The troll and `TROLL-FLAG` are shown side by side. Three exits from the Troll Room ask the flag, not
the troll. Only his death or being knocked out sets it (`LCF; ACT1`, `TROLL`), so if he goes any
other way the exits still say he fends you off. The panel turns red when the two disagree. In this
version (`ROOMS 395`) `GIVE TROLL TO TROLL` answers "You are not carrying that", because `DROPPER`
wants the gift in your hands, so the bug cannot be reached that way here.

Checked by `maclisp.test.ts` and `mdl.test.ts`, on made memories, and in a browser by
`apps/ties/scripts/lisps-check.mjs`, which duels, and `zork-dashboard-check.mjs`, which plays to the
troll. To come: writing as well as reading. Stepping into the robot should take only `WINNER` and
`HERE`, as `COMMAND` (`LCF; ROOMS`) sets them when you tell him to do something.

### Terminals, next

**SUPDUP.** The display is built for the console (above). ITS's `Software` type, `%TNSFW`, is
the one a SUPDUP connection gets, so the same `ItsDisplay` can be the screen of a SUPDUP
terminal on a TK10 line or over a network.

SUPDUP itself, the protocol with its TTYOPT words, comes in over Chaosnet (CH10) or the IMP to a
STY, so it waits for a network device.

**More lines.** AI's KA10 (`BUILD; CONFIG`, `MCOND AIKA`) had the console, 16 lines on the
Knight Kludge (TK10, kept "so TTY#s don't change"), 9 on the Datapoint Kludge (DPK), 16 STYs for
network and program terminals, and 16 TV terminals through the 10-11 interface, turned off
("the 10-11 interface doesn't work"). The generic KA build on our packs has the CTY, TK10 16, MTY
10, DPK 16, 8 STYs, 10 TVs and Chaosnet. Only the CTY has a device in the cabinet.

### Terminals: the plan

Each screen its own outline node, closable, on its own line, as the cartridge says what is
plugged in where. To start: the paper console on the CTY, a glass teletype and two SUPDUP
displays on TK10 lines, two so UNTALK can run between them.

1. **The TK10**, ported from SIMH's `ka10_tk10.c` (323 lines; device 600, 16 lines, a round
   robin scan for output done and input ready). ITS starts DDT on a free line at Control-Z.
2. **Lines in core.** A JS module per line sets ITS's own variables for it, all at once and
   whenever the terminal changes: `TCTYP`, `TTYOPT`, `TCMXV` (height), `TCMXH` (width + 1),
   `TTYROL`, `TTYSMT`, and the speed codes in `TTYTYP` (`$TTOSP`, `$TTISP`: 2 = 110 baud, 4 =
   300, 5 = 1200, 7 = 2400, 11 = 9600; `SYSDOC; ITSTTY` H/1/d). It finds them the way `.EVAL`
   does: `DDT-2` holds an AOBJN pointer to exec DDT's symbol table, pairs of SQUOZE name (padded
   to six) and value. Checked in Node: after `:tctyp timlac height 24 width 79` on the console,
   TTY 0's `TCMXV` is 24, `TCMXH` 80, `TCTYP` 7 (`%TNSFW`) and `TTYOPT` Timlac's bits. The
   writes follow `NCNSSET` in `SYSTEM; TS3TTY` (it clamps both pc pprs' cursors, `TTYIVP`,
   `TTYIHP`, and recomputes `TTYEPP`), and happen between instructions while the KA10 is in user
   mode with no interrupt in progress, where no system code is halfway through.
3. **One baud rate**, the line's: the device paces its done flag by the wall clock, the module
   tells ITS the speed, and the terminal draws what arrives, with no queue of its own. Typing is
   paced too: ITS drops and rings at what it cannot buffer (a 230-character Lisp line, a long MDL
   one), so input goes at the line's rate.
4. **SUPDUP display.** On the console: the Display view, as Imlac (above). `:tctyp timlac` is a software type with insert and delete of lines and
   characters, lowercase, meta keys and the intelligent terminal protocol (`%TPCBS`). ITS sends
   its display codes on a 7-bit line as 177 then the code less 176, cursor arguments plus 1
   (`ITSTTY` K/1). The terminal answers `%TDORS` with `^\ ^P v h`, sends `^\ ^C` after a resize
   so the program redraws, doubles a typed `^\`, and sends Meta as `^\ B x`.
5. **The system log.** The system job writes `LOGIN`, `GUNNER` and the like to the TTY in `SYSCN`
   (`SYSCON==0`, the console). Other lines never get them. `SUPPLG` -1 drops the login and logout
   ones; `SYSCN` set to a spare line gives the log its own printer. Done on the page: once ITS
   prints IN OPERATION the worker sets `SYSCN` to -1 (`setSystemLog` in `ka10/its-symbols.ts`),
   and the log goes to the null device unless the Console node's checkbox keeps it.

**The TK10 works.** ITS logs a user in on TTY 1 and runs programs there; the Lisp duel is the first
thing on the page to use it. The scanner must stop while an interrupt is pending. The device has one
register for the line and its done flags, so a scan that goes on, as SIMH's does, can replace one
line's done flag with another's before ITS has read it, and ITS then waits for the first for good.
Checked by `src/ka10/tk10.test.ts`.

Not on the cabinet yet: MDL long lines and Zork's long sessions are untested past a few
commands. Zork (`:zork`), MDL (`:mdl`, Muddle 56; Altmode evaluates), Haunt (`:haunt`) and the
three programs on the page run. Haunt is on the page too, with a snapshot at its bus stop: walking
there only brings you back to the corner, by its rules (`src/haunt/haunto.mps`), and WAIT, then
ENTER BUS, takes you to the mansion.

## MUD on a KA10, under TOPS-10

Essex MUD (Trubshaw and Bartle, 1978–) ran on Essex University's DECsystem-10. Richard Bartle,
asked which operating system: "It did run on a PDP-10, under TOPS-10. People have indeed got it
working on emulators." Quentin Garnett built the 1986 sources on TOPS-10 7.04 on a simulated KS10
([Building MUD 86 from source](https://www.quentin.org.uk/2018/12/08/building-mud-86-from-source/),
[PDP-10/MUD1](https://github.com/PDP-10/MUD1)). Our machine is a KA10, so the question was
whether MUD needs a KI10 or later. It runs on a KA10 with five changes, found by building it
under SIMH's `pdp10-ka` with TOPS-10 6.03 (the KA10 packs `ka_dskb0`–`3` from `tops603ka.zip`,
booted as [timereshared's quickstart](https://github.com/timereshared/dec-tops-10-simh-quickstart)
does) and the Essex BCPL
compiler 3H(103) from 1980 ([PDP-10/essex-bcpl](https://github.com/PDP-10/essex-bcpl)). A
player can name a persona, choose a sex and password, and walk: the narrow road, the foothills,
the rabbit. Not yet tried: two players at once (the message queues, `WAKE`/`HIBER`, `ENQ.`/`DEQ.`
on the persona file) and fights. Valley, the second land behind the mist pass, is a program of its
own that MUD runs when a player goes east from the start; it is built from `VALLEY.TXT` as
[tops10/README.md](tops10/README.md) says, and a player walks into it and back.

The KA10 dependencies, in the order the build met them:

| What | Where | On a KA10 | Change |
|---|---|---|---|
| `FIX`, `FLTR` | `MUDLIB.BCL`, `fixd`/`floatd`, used by `random(n)` | opcodes 122 and 127 are KI10 instructions; the KA10 takes them as illegal UUOs, which `MBOOTS` reports as "Something amazingly magical has happened!" | `MULI`/`TSC`/`ASH` (truncating, as `FIX` does) and `FSC AC,233` |
| `PAGE.` | the library's `NEWVEC` (`BCLSTO.BCP`, 1978) and MUD's own copy in `MUDLIB.BCL` | the UUO is for VM monitors; the default region grows down from page 377 | grow up from `.JBREL` with `CORE`, 8 pages above the stack, `SL` raised to the region |
| high segment at 430000 | `DBASE.BCL` and `MUD.MIC`'s `/set:.high.:430000` | the KA10's high segment starts at 400000 (`%LNKRME`) | `JRST #400010`, `FL := #400000` |
| `.PCJBI` | `MBOOTS.MAC`'s `PISYS.` | not in 6.03's `UUOSYM`; the call's failure is already ignored | `IFNDEF .PCJBI,<.PCJBI==-777>` |
| `SSAVE` of a grown high segment | `MUDLIB.BCL`'s `load.data` | 6.03 saves as many high-segment words as the left half of `.JBHRL` says, and `CORE` does not change it, so the world (25,247 words above `DBADAT`) was saved as zero pages | set `.JBHRL`'s left half after the `CORE` |

Bartle, told of these: "If it's a KA10 emulator then MUD would have had trouble, yes." On the high
segment: "The placement of the high segment was set so it appeared after the game's code, which
would have begun at 400000." On a machine with paging a high segment can start on any page; a
KA10's starts at 400000, so DBASE's goes there. He adds that `MUD.MIC` may have been typed in by
hand from a printout, so a line in it that looks wrong may be a typo rather than a choice.

Two more are about the 1976 library and the opening hours, not the processor. `RFSLIB.REL` refers
to `WSC.PA`, which is `WSC.PATH` (46) cut to six characters; `WSCPA.MAC` defines it. Essex's
hours (`TXTHRS.GET`) were Sunday all day, Saturday from 02:00, Monday until 07:00, and Tuesday
to Friday 02:00–07:00, when the machine was free. The maintainer, the PPN MUD runs from, is let
in at any hour and loads the database; players come after. Bartle: "You can change the hours in
txthrs.get." Its live lines are a day (0 is Sunday, 6 Saturday), an opening hour and a closing
hour; the lines starting `;` are other years' hours, commented out. Ours, `tops10/mud/TXTHRS.GET`,
comments out Essex's too and has `0 0 24` to `6 0 24`, open all week whatever the boot date.

How it is built, in [tops10/](tops10/): `run.ini` boots 6.03 with the four RP03 packs, the DC10
on telnet 10603 and SIMH's remote console on 10690. `t10.py` logs in on a DC10 line and types
commands; `ptrbin.py` turns a text file into an image-binary paper tape (`PIP x=PTR:/H`), since the
6.03 paper tape reader in ASCII mode stops at lines of about 150 characters; `taptext.py` reads a
SIMH tape as text; `kasto.py` makes `KASTO.BCL` from `BCPL.tap`'s `BCLSTO.BCP`. `mud/` has the
three MUD files with the changes above, under Bartle's licence. The steps: restore
`mud86.tap` and `BCPL.tap`'s libraries with BACKUP, compile every module with `/o/s:40/x:1`
(`/X:1` is the compiler's KA10 code), link `dbase,kasto,wscpa,dsk:bcplib/search` and MUD as
`MUD.MIC`'s R2 step does, `run dbase`, then `run dsk:mud[100,100]` as the maintainer, which loads
`MUD.DMP` and types `ssa`; Valley the same way, from `run dbase-valley`. Then `run mud`.

On our KA10: it boots the same four packs and runs MUD with nothing more than `Rp10.boot`, SIMH's
`dp_boot` (sectors 4 to 7 into the top 512 words of core, and start there), and `Tops10Machine`
(`src/ka10/tops10.ts`): 256K words, the DEC relocation pair, the CTY and the RP10.
`scripts/ka10-tops10.mjs` answers the monitor's questions, with startup option `NO INITIA` so
OPSER does not take the CTY, logs in as [100,100] and types `run mud`. On the halves rung that is
400 simulated seconds in 4.4 seconds of wall time. The page's MUD entry (`/machine/games/mud/`)
boots it the same way in the worker, with a compass, buttons for MUD's commands, and the bus
dance playing each room's name as it is entered (`apps/ties/src/lib/mud-song.js`); how the
packs are built, hosted and fetched is in [tops10/README.md](tops10/README.md). 256K words is enough: with the world loaded,
MUD's shared high segment is 59,487 words, and a player's low segment was 8K (`.JBREL` 17777).

### MUD's clock

MUD's world moves on the monitor's clock. Bartle: "MUD considers moving the mobs basically once
every second. Also, mobs have a speed so each one moves only once every so-many seconds. … Fights
are on a different timer, but shouldn't be that fast." In the source, `hibernate()` (`MUDLIB.BCL`)
is `HIBER` with `hibflg` = `(1<<22)\/1000`, sleep for 1000 milliseconds or until a line is typed,
and the times it compares come from `MSTIME`. Both run on simulated time, so a KA10 run faster
than its own pace is a faster world: mobiles walk and fights go by at the speedup. The page's
Zoom flew flat out for 3 seconds after every key and every line printed, and the mobiles' own
lines kept it flying. Now MUD's program entry says `clock: true`, and while it is played the
worker hurries only keys not yet read (`clocked` in `its-worker.js`); booting, logging in and the
monitor afterwards still zoom.

### Two players in one browser

MUD is multi-user, and the way to show it in a browser is two terminals on one machine, switched
between. That needs a DC10 on device 240, which our KA10 does not have yet: TOPS-10 then has the
CTY and the DC10's lines, a second window logs in on line 0, and both players' personas meet in
the same rooms, with MUD's queues, `WAKE`/`HIBER` and `ENQ.`/`DEQ.` on the persona file doing the
work they did at Essex. After that, a line can be driven by a language model playing a persona,
reading what MUD prints to it and typing its moves. Other people connecting from outside, by
telnet or the web, would need the machine on a server rather than in each person's browser.

## The other systems a PDP-10 ran

ITS and TOPS-10 are two of the systems that ran on PDP-10s. Open SIMH's documents (`doc/ka10_doc.doc`,
`doc/kl10_doc.doc`, `doc/ks10_doc.doc`) give the settings for each system on each simulator:

| Processor | Systems with settings in SIMH's document |
|---|---|
| KA10 | TOPS-10, ITS, WAITS, TENEX |
| KL10 | TOPS-10, TOPS-20, ITS |
| KS10 | ITS (the KS10 was also DEC's small machine for TOPS-10 and TOPS-20) |

**WAITS**, Stanford AI Lab's system, runs on a KA10; it does not need a KL. SIMH sets it up with
`set cpu waits maoff`, and versions after 1975, when Stanford added a BBN pager to its KA, with
`set cpu waits maoff bbn 512k`. It wants devices our KA10 does not have yet: the PMP disk (the
only disk WAITS supports), the PDP-6's DECtape (DTC), magtape (MTC) and terminal scanner (DCS),
the Stanford keyboard (DKB) and the III display. SIMH also has Stanford's Data Disc display
(`ka10_dd.c`). WAITS is where **SAIL**, the Stanford AI Language, is at home, so the way to run
SAIL is to bring up WAITS. The III and the Data Disc are displays, which makes them a natural
next job for the Korz screen once the Type 340 is in.

**TENEX**, BBN's system, runs on a KA10 with BBN's paging box, which SIMH has as the `bbn`
option on the KA10. TOPS-20 grew out of TENEX.

**TOPS-20** needs a KL10 or a KS10. A KL10 is a new processor for the cabinet: its own pager, its
own front end (a PDP-11 that boots and talks to it) and its own I/O. That is a large step, and the
right order is WAITS and TENEX on the KA10 we have first, then a KL10 as its own Korz sea.

None of this is built. The first step is WAITS: the `waits` and `bbn` CPU options in our KA10,
then the PMP disk and one Stanford pack booting to its prompt, checked the way TOPS-10 was.

## The PDP-6 beside it, and its music

MIT-AI's KA10 shared memory and the I/O bus with the PDP-6 ITS was first written for
([doc/pdp6.md](https://github.com/PDP-10/its/blob/master/doc/pdp6.md)). The ITS this page boots
is built for it: `build/pdp10-ka/config.202` sets `PDP6P==1`, with the PDP-6's 16 pages seen from
the KA10 at `PDP6BM==3000000`. A job named `PDP6` or `PDP10` maps that memory, so the KA10 can
load a program into the PDP-6, but only the PDP-6's console or its own DDT can start it.

That is how MIT played music. `SYSENG; MUSRUN`, on the KA10 under ITS, opens the PDP-6 (`USR`
device, job `PDP10`), loads `SYSENG; H10D` and a song into it, and starts, stops, retunes and
sets the tempo by writing H10D's command words. The songs are compiled by MUSCOM; the ITS build
compiles nine from the DECUS library into `PDP10; MUSIC` files (`build/misc.tcl`), and our packs
have the `PDP10;` directory. H10D plays six voices in a tight loop: each adds its pitch step to
its own accumulator, 1 to 6, and copies that accumulator's top bit into one of the six low bits
of AC 0. It times itself against the 60 Hz clock and builds its notes by multiplying by
\(2^{-1/12}\).

The sound left by the console lights. From the DECUS music package (`doc/decus/mblurb.txt`):
"These bits reach an external audio amplifier by means of the MI (memory indicator) register,
when the address switches are set to zero. A tapped connection is made from the MI's light
bulbs, through an 'MK10 Music Kludge' to an audio amplifier." Each of the six lamp drivers fed
two volume controls, one for each stereo channel, filtered slightly "to dull the raspy quality of
the square waves". James Craig Burley, who wrote MUSQOM in 1977, remembered the box on top of a cabinet "with 6 large knobs in
front. Each knob panned the sound of a distinct tone generator"
([PDP-10/its#1856](https://github.com/PDP-10/its/issues/1856)). And the package adds: "For
simple, quick-and dirty listening, placing a transistor radio near the MI, or near Bay 2 of the
KA10 will produce the music, but hardly in Hi Fi." That is [AM-RADIO.md](AM-RADIO.md)'s radio.

aap's PDP-6 simulator ([aap/pdp6](https://github.com/aap/pdp6), `newemu/audio.c`) plays it the
same way: MI is loaded with each word read or written at the address switches' address, and 48,000
times a simulated second the six low bits of MI, 40 each, make an 8-bit sample. Lars posted it
playing from ITS in April 2020 ([video](https://www.youtube.com/watch?v=7KIbDXaso8w)). Some songs
played slowly, and dropping a 0 from H10D's `TEMPK` fixed the tempo
([#1859](https://github.com/PDP-10/its/issues/1859)).

**What it would take here** (none of it built):

- A PDP-6: the KA10 sea with the model as a guard ([More dimensions](#the-ka10-as-a-sea)), with
  the PDP-6's APR and clock, which H10D uses, and its console's address switches and MI.
- Shared memory: the PDP-6's 16K as the KA10's memory from `3000000`, one array both read, in one
  worker, stepped in turn.
- The MK10: six voices from MI's low bits, each panned by a knob, slightly filtered, into the
  sound out. The dance (VM Radio) hears the six voices as one more device and plays along; the
  AM radio hears the MI and Bay 2.
- MUSRUN as an entry in the ITS Programs: `:musrun`, load a song, play.

## Phases

0. **36-bit hygiene.** Fix the `& wmask` masks in [turing.ts](src/plugins/turing.ts) and test the
   engine at `{36, 6, 4, 18}` against a plain array: same results as the 18-bit shape, only more
   cells per word.
1. **`w36` and core.** Halves, exact arithmetic, byte pointers (`LDB`, `DPB`, `ILDB`, `IDPB`,
   `IBP`), `wordBits` in `core.ts`. Unit tests per instruction against `kx10_cpu.c` by hand.
2. **The switch rung**, `Ka10`, with the `none` pager, a teletype on device `120`, and the paper
   tape reader on `104`. Acceptance: DEC diagnostics, then DDT on a bare machine.
3. **Oracle runs.** Boot the same image in SIMH's `pdp10-ka` and in the cabinet, record
   instruction traces, and diff them, as the PDP-7 does against `pdp7.c` ([SIMH-MAP.md](SIMH-MAP.md)).
4. **The sea.** The KA10 on the Korz CPU kit, with the instruction families as dimensions, and
   the `io` bus through the device kit. The interpreter and the resolver in lockstep with `Ka10`
   on random programs and on the boot.
5. **`its-ka` pager, PI multiplex, the RP10 disk.** Acceptance: the ITS image from `PDP-10/its`
   comes up to `DSKDMP`, then logs in.
6. **The 340 through the 344.** Split the 340's PDP-7 IOTs out of `Type340` into a PDP-7 binding,
   and write the 344 binding beside it. `KorzType340` in lockstep with `Type340` on the KA10 as on
   the PDP-7. Acceptance: MUNCH and SPCWAR draw in the cabinet's 340 viewer as they do in SIMH.
7. **The other devices**, bound to the KA10: the Turing engine with SIXBIT cells, the tiny-titan
   door, the DataHand, the Ultimate Machine. Each runs its PDP-7 tests unchanged, plus a KA10 rig.
8. **The compiler**, `compile10.ts`, with per-word invalidation and the pager's invalidation on
   `LPM`. Benchmarks beside the PDP-7's and the Apple's in [BENCHMARKS.md](BENCHMARKS.md).
9. **The 10/11 map** ([MAPPING.md](MAPPING.md)): the PDP-7, the Turing tape, or a PDP-11 when we
   have one, appearing in a PDP-10 job's address space through `T11MP`.
10. **The ninth floor.** A PDP-11 on the Korz kit running tv.147, the status register, then the
    elevator, the door, the tourists and the hackers. Acceptance: `:ESCE 9` at an ITS terminal and
    Escape D on a Knight TV both bring a tourist in.
11. **MacLisp, fast and in view.** Benchmarks of interpreted and compiled MacLisp on the Korz
    KA10, then the cons viewer over the segment table and the planes
    ([MacLisp, fast and in view](#maclisp-fast-and-in-view)).

## Sources

- SIMH `PDP10/`: [kx10_cpu.c](https://github.com/simh/simh/blob/master/PDP10/kx10_cpu.c),
  [kx10_dpy.c](https://github.com/simh/simh/blob/master/PDP10/kx10_dpy.c) (the 344, and ITS's
  `340 INFO` bits), [ka10_ten11.c](https://github.com/simh/simh/blob/master/PDP10/ka10_ten11.c),
  and the other `ka10_*` devices.
- [PDP-10/its](https://github.com/PDP-10/its): ITS sources, the build and its
  [`pdp10-ka` configuration](https://github.com/PDP-10/its/tree/master/build/pdp10-ka),
  [doc/machines.md](https://github.com/PDP-10/its/blob/master/doc/machines.md),
  [doc/programs.md](https://github.com/PDP-10/its/blob/master/doc/programs.md).
- [aap/pdp6](https://github.com/aap/pdp6), the PDP-6.
- David Moon, [Hardware info](https://github.com/PDP-10/its/wiki/Hardware-info-from-David-Moon)
  (the paging box, the channel 1 multiplex, the 10/11 interface, the DF10 kludge).
- Richard Greenblatt, [Running ITS on the KL-10](https://gunkies.org/wiki/Running_ITS_(the_Incompatible_Timesharing_System)_on_the_KL-10).
- [KL-UDGE](https://github.com/PDP-10/its/issues/622), MIT-MC's homebrew box for the IMP
  interface, clocks and console lights; not a pager.
- Interim Computer Museum, [MIT-MC.ARPA](https://icm.museum/blog/?p=38): the machine itself, its
  configuration, and photographs.
- David Ungar, Harold Ossher and Doug Kimelman, *Korz: Simple, Symmetric, Subjective,
  Context-Oriented Programming*, Onward! 2014 ([PDF](../../characters/david-ungar/sources/korz-2014-onward.pdf)).
