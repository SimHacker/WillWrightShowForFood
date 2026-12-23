# Assemblers

Several assemblers share one back end, as GNU's BFD shares one object library between many
front ends. What is shared is everything after parsing: the assembled words, the symbol table,
the source map, the loaders and the listings. Each language keeps its own parser. The reasons are
in [DESIGN.md](DESIGN.md#assemblers-several-front-ends-one-back-end). This page describes what
exists, then the plan for the tools still to build: [macros from MIDAS, a linker, source maps and
one core for every tool](#plan-macros-from-midas-and-one-core-for-every-tool), and the order of
work in [Next](#next).

```
            front ends                    back end                    writers
  ┌──────────────────────────┐     ┌─────────────────────┐     ┌──────────────────────┐
  │ asm/dec.ts               │     │ asm/core.ts         │     │ asm/listing.ts       │
  │   DEC_1964 (1964)        │ ──▶ │   AsmResult         │ ──▶ │   1972 house style   │
  │   CAMBRIDGE_1972 (1972)  │     │   Machine           │     │ source.ts            │
  │ asm/as7.ts               │     │   loadAsm           │     │   memory panel views │
  │ 6502 (later)             │     │ asm/pdp7.ts         │     │ formatListing        │
  └──────────────────────────┘     │   PDP7 + opcodes    │     │   plain              │
                                   └─────────────────────┘     └──────────────────────┘
```

`src/asm.ts` re-exports all of it, so `import { assemble } from "./asm.js"` works as before.

## The back end: `src/asm/core.ts`

- **`Machine`**: all the back end knows about the hardware, `{ name, wordBits, addrBits, radix }`.
  How many digits to print follows from those. `PDP7` is `{ 18, 13, 8 }`; a 6502 would be
  `{ 8, 16, 16 }`.
- **`AsmResult`**: what every front end produces. The machine, the words at their addresses, the
  symbols, the literals and variables, one `AsmLine` per source line, the errors, and the start
  address.
- **`AsmLine`**: a source line, where its first word went, and **all** the words it emitted
  (`words`). A DEC `text "AB"` emits two; a 6502 `.byte` will emit many. `endsSegment` marks
  Cambridge's `PAUSE`, which restarts the listing's line numbers.
- **`loadAsm(cpu, result)`** deposits it; **`sourceFromAsm(result)`** (`src/source.ts`) makes the
  source map the memory panel's `source` and `code` views use.

## The DEC-family front end: `src/asm/dec.ts`

DEC's 1964 assembler and the Cambridge CAD Group's 1972 one are one language: `name,` labels,
`expr/` origins, `(literals`, `/ comments`, ones' complement arithmetic, and variables for names
used but never defined. They differ in a handful of ways, and each difference is a field of a
`Dialect` object rather than an `if` in the engine:

| Field | `DEC_1964` | `CAMBRIDGE_1972` |
|---|---|---|
| `symbols` (extra) | none | the Titan link: LSF, LCF, LKD… |
| `labelsWithValues` (`name=JMS,`) | no | yes |
| `commaIsDot` (`JMP , 3`) | no | yes |
| `text` (`text "ABC"`) | yes, a cabinet extension | no |
| `start` ends a tape | yes | no |
| `display` (DISP, NODISP, PAUSE, VEC) | no | yes |
| `variableOrder` | alphabetical | first use |
| `variablesFirst` (before literals) | no | yes |

`assemble(tapes, { dialect: "dec" | "cambridge" | aDialect })`. A new dialect is a new object,
for example a 1966 DEC variant: copy one, change the fields.

**Proof it's the same assembler.** Before the split, every assembly the cabinet does was hashed:
SYMELEC, RSPPIX, the light pen test, HILO and LANDER. That covers words, symbols, literals,
variables, listing lines, errors and start, plus the plain listing text. After the split, all five
hashes are identical. The 68 tests pass.

## Listings in the 1972 house style: `src/asm/listing.ts`

Every assembler prints its listings the way Heinz Lemke's SYMELEC listing was printed on Titan in
1972:

```
/SYMELEC   ASSEMBLED 12 2 72 AT 12,44,57 BY HL1470   PAGE  1
    1                                                      /SYMELEC
    2
    3
    4                           DISP
    5
    6      21/ 740040  21/      HLT
   10      24/ 212257  BEGRTP,  LAC (JMP INT               /INTERRUPT ENTRY
```

`printListing(result, { title, user, date, pageLines, formFeed, upperCase })`:

- **The header**: title, `ASSEMBLED day month yy AT hh,mm,ss`, `BY user`, and `PAGE  n`. Several
  users are comma separated. The cartridge gives the user (`listing: { user }` in
  `apps/ties/src/lib/cabinet-programs.js`): `HL1470`, `CSTEIN`, `PETERSON,VINER`,
  `A2DEH,CLAUDE`, `wmb,claude`, `ken`. The rule, tribute over technicality, is in
  [DESIGN.md](DESIGN.md#assemblers-several-front-ends-one-back-end).
- **The rows**: a sequence number, which starts again at 1 for each tape and after each `PAUSE`,
  then the address, a slash, the word without leading zeros, and the source line exactly as
  written. A line that emits several words prints the rest below it, address and word only.
- **Then** the variables (`12053/      0  RAYTNO`) and literals (`12066/ 777774`), in address
  order.
- **Then the symbol table**, on a page of its own, four to a row at 22-column pitch:
  `UNSTAK =*102400`. It sorts as Titan did, letters before digits and a name before its
  extensions (`T`, `TZ`, `T2`; `U`, `UNSTAK`, `U1`). A `*` marks a value too big to be an address.
  SYMELEC has 29 stars; 28 are on six-digit values, and the two whose definitions can be found,
  `WAIT` and `WINDOW`, are `name=JMS,` labels, JMS plus a location. The 29th is below.
- **Pages**: `pageLines` rows a page, 58 as in 1972. Each page starts with a blank line and the
  header, or a form feed with `formFeed: true`. `pageLines: 0` prints one continuous listing,
  headed once.
- **Case**: names and title print in whichever case the source mostly uses, or as `upperCase` says.

HILO, assembled here, in the same style:

```
/HILO   ASSEMBLED 28 9 26 AT 14,30,00 BY A2DEH,CLAUDE   PAGE  1
    1                  / HILO, a number guessing game for the PDP-7 teletype. Written in 2026
   ...
   15                  100/
   16     100/ 201024  begin,   lac (hello
   17     101/ 100214   jms puts
   18     102/ 100147   jms getc                / any key starts
```

**Tested against the original** (`src/listing.test.ts`): page 1 of the SYMELEC listing is read
back into an `AsmResult` and printed again. All 60 lines come out identical to Heinz's, header
included. The symbol table the corrected source prints is the transcribed table, row for row.

## What the symbol table told us about the transcription

Titan printed the symbol table in strict order, letters before digits, so a name out of order was
misread. Read against the scans (listing pages 108-110), the table had 20 wrong names (`BD0` for
`BDO`, `CLB1` for `CLBI`, `CHODE` for `CMODE`, `COP FIR`, `TDDIS` for `TODIS`, `WAITLX` for
`WAITLK`, ...), a stretch from `DEMP` to `GRID` transcribed in the wrong order, five wrong values
(`COMP10`, `BPNTX`, `MESIN2`, `UNSTAK`, `WRLB`), a lost digit (`UNSTKY =*111023`), and stars
dropped on 21 values. The star marks a value bigger than an address. `SUMB` really is printed
twice, 5013 and 5040: it is assigned twice. The table also settled names in the code: `ENOEX` and
`WAIT2` are how Heinz spelled them. `scripts/audit-cambridge.mjs` checks every listing line
(address, word, source) and every table row against the assembly; it reports nothing.

## RSPPIX and SYMELEC reassemble

`rsppix.asm`, unchanged, assembles at origin 22 to `rsppix.oct` word for word
(`src/rsppix.test.ts`). That required `CAMBRIDGE_1972` to accept these 1972 spellings:

- `JMP I SETUP=JMS` in an operand means SETUP−JMS, and the label `FINDP-JMS,` means `FINDP=JMS,`.
- `DZM #GDM` is DZM GDM.
- A comma glued to an operand (`JMP GNIL,`) adds nothing.
- Literals share a pool word by value, so `(JMS` and `(100000` are one word. Titan wrote the pool in
  reverse order of first use.
- The bare names after the last PAUSE (BEG … BCC) are Titan's printout of the variable block. They
  are checked against the allocation, not assembled.

`symelec.asm` assembles to `symelec.oct` and its literal pool word for word
(`src/cambridge-as7.test.ts`). SYMELEC required four more dialect rules:

- A forward reference to a name assigned twice (`SUMB = STSTAK 44`, then `STSTAK 71`) gets the
  first value.
- A literal naming a symbol not yet defined gets its own pool word at each use; once defined,
  literals share by value. Three `(TEMPDF 10` before `TEMPDF` is defined are three words.
- `VEC ON n` with one coordinate: under 100 octal it is dy, otherwise dx.
- `LAW -30` keeps the operand to the 13-bit address field: `777747`.

The rest was the transcription, corrected in place against the scans in `symelec.asm`, the
listing text and `symelec.oct` together: names (`WRLTO`, not `WRLTD`; `ERAST`; `MESIN8`),
`OP-5` for `OP+5`, `LAM` read as `LAW`, `SAD (257` read as `SAD 13`, `772016` read as `772015`
at 7633 (the scan's 6 has a speckled top), the variable block after the
last PAUSE, and Heinz's pencilled `201130` for PIX, which Titan had rejected as `201128`.
`scripts/compare-symelec.mjs` lists any word where source and image differ.

## Cambridge to as7

`src/asm/cambridge-as7.ts` translates Cambridge source to `as7` source using the Cambridge
assembler's own parser, tokenizer, assignments and literal pool, so the two cannot disagree about
what a line means. Each name gets a prefix (`s` for SYMELEC, `r` for RSPPIX) to stay apart from
the Forth kernel and `sop.s`. Ones' complement arithmetic and as7's OR-by-space are reconciled
term by term against the Cambridge value; `FINDP=JMS,` becomes a label and `FINDP` in an operand
`jms rfindp`. Literals become labeled words after the variables, in the same places.
`scripts/translate-cambridge.mjs` writes `tapes/symelec/symelec.s` and `tapes/pdp7forth/rsppix.s`
only if as7 assembles them to the Cambridge words exactly; tests check that again, and that the
checked-in files are what the translator makes today.

## Macrology driven by measurement

Because the cabinet owns the assembler, the metacompiler doesn't have to live in Forth. Open
Firmware's metacompiler decides, word by word, whether a header is laid down, where, and in what
form; the cabinet's assembler can make the same decisions with macros (`fword` in
[FORTH-HIGH-MEMORY.md](FORTH-HIGH-MEMORY.md#what-step-2-needs-from-the-assembler-one-definition-two-destinations)),
and with transformations over the source rather than over its text, in the spirit of James
Gosling's Ace, a C macro processor that rewrote code by its structure.

Here the decisions come from measurement. The emulator measures the running program exactly,
from outside: how often each instruction runs, each Forth word is called, each call site is taken,
each memory word is read or written, with no instrumentation inside the program and no change to
its timing. Those profiles go back into the next build:

- **Inline the hot words.** A primitive called from one hot loop is expanded in place; `NEXT`
  disappears from the loop.
- **Specialize.** A word always called with the same constant gets a version with the constant
  folded in.
- **Headers where they pay.** Words nobody looks up at run time go headerless; words `FIND` hits
  often keep their names in bank 0, the rest move to bank 1.
- **Lay out for the link limit.** Order the dictionary so the 512-word header links fit, from
  measured call graphs rather than by hand.
- **Check every transformation** by running the test suite on both builds and comparing traces.

Self did this from inside: its compiler, polymorphic inline caches, recompilation and
deoptimization ran in the same runtime as the program, at the same level as the language, seeing
only what that runtime could see of the machine. The cabinet does it from outside, where it sees
every register and every word of core, and the program and its timing are untouched. The cost is
that the loop is slower: measure, rebuild, reload, rather than recompile on the fly. For a 1960s
machine, rebuilding takes a fraction of a second.

## Plan: macros from MIDAS, and one core for every tool

### One Forth source, several builds

The goal is a single PDP-7 assembly source for Forth in
which every word is defined by a macro, and the macro's implementation is a separate file you
choose at build time. One implementation file lays down Mitch's headers (three characters and a
count), another full names, another names in bank 1, another no headers at all. Other files can
turn the same definitions into other things a metacompiler does: Forth words that call PDP-7
library routines natively, such as RSPPIX's ring routines, or wrappers that make an existing PDP-7
library callable from Forth.

### Macros from MIDAS

The PDP-7's own assemblers had little or no macro facility.
MIDAS, the PDP-10 assembler ITS was written in, has a full one: `DEFINE` … `TERMIN`, repeats,
`IRP` over argument lists, and conditionals. The plan is to bring those macros back to the PDP-7,
in the shared layer, so all three front ends (DEC 1964, Cambridge 1972 and `as7`) get them at once,
since the three are already one assembler inside. A MIDAS front end for the PDP-7 follows, and the
KA10 plugin ([PDP10.md](PDP10.md)) needs MIDAS for the PDP-10 anyway, to assemble ITS programs
from source in the page. MIDAS's source and manual are public in the ITS repository:
[`src/midas/`](https://github.com/PDP-10/its/tree/master/src/midas) (`midas.458` and older
versions), [`doc/info/midas.26`](https://github.com/PDP-10/its/blob/master/doc/info/midas.26), and
[`doc/hello-midas.md`](https://github.com/PDP-10/its/blob/master/doc/hello-midas.md). DEC's MACRO-10
and Stanford's FAIL are the other PDP-10 assemblers to study.

### One core, independent of the instruction set

Everything above the parser should be shared
by every assembler and every tool, for every machine:

- the machine description: word size, address size, radix, opcodes and operand fields;
- expressions, the symbol table, literal pools, macros and conditionals;
- listings, and the source maps from each memory address to the lines that made it, the
  listing, and the scanned printout ([Source maps of several types, in
  tiers](#source-maps-of-several-types-in-tiers)).

### Several dialects and instruction sets in one build

Today, mixing dialects means translating
first: SYMELEC (5,341 source lines) and RSPPIX, PIXIE's separate ring structure processor (727
lines), are in the Cambridge dialect, so [Cambridge to as7](#cambridge-to-as7) translates them to
`as7` and RSPPIX is assembled together with Mitch's `kernel.s` in one `as7` run. The plan is an
assembler that takes files of different kinds in one run, picks each file's front end from its
type, and assembles them into one image with one symbol table and one source map: the PDP-7
dialects, the Type 340's display instructions, the 6502, and Forth source for the PDP-7 and the
Apple ][. A device's instruction set is then a front end like any other, so the 340's display
code can be assembled alongside the code of whichever CPU drives it, the PDP-7 or the KA10,
without the 340 being built into either architecture. With no CPU at all, a cabinet of memory, a
340 and a tiny-titan port is a display server
([340-WINDOWS.md: views of a machine's memory, drawn by your own 340](340-WINDOWS.md)).

### Mitch's metacompiler, in TypeScript, on Korz

Mitch's Forths, from Sun Forth and Forthmacs
to Open Firmware and CForth, descend from Laxen and Perry's F83, and they build themselves with a
metacompiler: Forth code that compiles a new Forth image for a target machine. The plan is to
reimplement that metacompiler in TypeScript on Korz, the same model that defines the cabinet's
CPU, backplane and JIT-compiled instructions, so it knows each target from the same machine
description the emulator runs. Korz is not only an instruction set emulator: it is a JIT
compiler that outputs JavaScript shaped for the browser's and Node's own JIT to compile to native
code, so the metacompiler can also decide which words become [device
instructions](FORTH-DEVICE.md#primitives-as-instructions) the JIT-compiled code calls directly.

### A linker, and one object format, after BFD

The multi-source build's main loop is: place a
segment at `HERE`, relocate it, advance `DP` past it, repeat. For that the assembler core
(`AsmResult` in [core.ts](src/asm/core.ts): words, symbols, literals, variables, listing, start)
has to output more than it does:

- **A relocation list.** Every word that holds an address, and which kind of field it is, so a
  segment can be moved: a PDP-7 memory-reference address field, a 340 `DJP`/`DJS`/`DDS` target
  (bits 5–17), a whole word (a Forth thread cell, a `.word`), a 6502 16-bit little-endian address
  or its low or high byte alone, a PDP-10 left or right half word.
- **Exports and imports.** Which symbols a segment defines for others, and which it needs; the
  linker resolves imports across segments of any dialect, and reports what is left undefined.
- **Segment attributes.** Code, data, display list or library; read-only or writable; where it
  may go (a bank, under the 340's 13-bit reach, inside Mitch's 512-word header link limit).
- **Libraries on demand.** Pull in a library segment only if something imports from it.
- **Entry points.** The start address, the 340's display start, the handlers a view names.
- **A memory map.** What went where, its symbols and its source map, readable by the debugger,
  the views and the linker for the next segment.
- **Load formats.** One in-memory object, written out as each machine loads: `.oct` (read
  today, `loader.ts`), RIM paper tape, ProDOS files for the Apple ][, ITS `SBLK` for the PDP-10.

GNU's BFD (Binary File Descriptor library) is the model: one in-memory form for object files and
one back end per file format, so the linker, `objdump` and the debugger don't care which format
a file came from. Here the in-memory form is the assembler core's object, and the back ends are
the load formats and the machines' memories.

### Source maps of several types, in tiers

A map takes an address to a place, and places chain:
address → file, line and column → the line's scan image and bounding box → the page in the
archive. Built in [source.ts](src/source.ts): several maps over one image (`listing`, `source`,
`translation`, `intermediate`, `doc`), joined through the addresses they share, and each line's
file, line number, scan page and rectangles on the scan (`ScanPlace`). To add:

- **Columns,** so a map points at the operand or the symbol, not only the line.
- **Tiers of generation.** A word assembled from a macro expansion maps to the expansion, the
  macro's definition and the line that called it; a translated line maps to its `as7` and to
  its Cambridge original; a Forth word maps to its source and to the threaded code it compiled to.
- **Other targets.** A 340 stroke maps to the display word that drew it (built: every
  `Segment` has its `addr`), then on through the tiers; a transcription line maps to its OCR
  passes; a word in a snapshot maps to the cycle that wrote it.
- **JavaScript source maps for the JIT, as an option, off by default.** Korz compiles PDP-7
  code to JavaScript; with standard source maps the browser's own debugger can step through a
  compiled block and show the PDP-7 source line each part came from. Most of it is there:
  each block is already a named function (`//# sourceURL=korz7/blk-<octal>.js` in
  [compile7.ts](src/korz/compile7.ts)) that keeps its text in `block.source`; the compiler
  emits each instruction's code as its own lines and knows the instruction's address while it
  does; and `source.ts` maps an address to its line. To add: record address per generated line,
  encode the map (VLQ, about 30 lines, no dependency) and append it inline with the source text
  in `sourcesContent`. Two cautions: `new Function` puts a header before the body, which
  shifts line numbers and must be tested in each browser; and the debugger shows text, so the
  scan rectangles stay in the cabinet's own views. Off by default because each map costs
  encoding time and memory on every block compiled. `compile65.ts` already names its blocks
  (`korz65/blk-<hex>.js`) and needs the same map.

### The compiler can be a device in the build

A cartridge's build can mount a Forth device and
use it to compile Forth source into a segment, or mount a PDP-7 CPU and run a PDP-7 program
that writes one, as `tape-compile` already compiles Forth on the emulated machine
([CARTRIDGES.md](CARTRIDGES.md#2-build-steps-and-the-cache)). Either way the output is the same
object: words, symbols, relocations, source map.

### A 6502 macro assembler

A 6502 macro assembler on the same core is how Don's Apple ][ Forth gets its source back
([Apple2Forth](../../characters/don-hopkins/artifacts/Apple2Forth/README.md)): disassemble and
decompile `H19.SYSTEM`, then write it as macro source that reassembles to the same bytes. The
header macros have to handle the 6502's indirect jump bug: `JMP (addr)` with `addr` at `$xxFF`
takes the high byte from `$xx00`, so when a code field would land at the end of a page the macro
bumps the dictionary pointer by one first. With the headers as macros, the header format, the
threading model, headers and metadata kept out of band, and documentation from the same source
can each be changed and tried.

#### Proposal: which syntax

Not decided. One 6502 parser with two dialects, over a core shared by every machine:

- **`ca65` syntax for new code.** Dot directives (`.byte`, `.word`, `.macro`, `.proc`, `.scope`,
  `.struct`, `.if`), named segments, `@local` labels, and ordinary operator precedence. The dots are
  MACRO-11's convention, so the PDP-7, the 6502 and the 340 can share one set of directives.
- **Merlin as a dialect**, for the period's own sources and for what people paste in from microM8 and
  Paleotronic's editor: `:local` and `]variable` labels, `MAC`/`<<<`, `DO`/`ELSE`/`FIN`, `LUP`,
  `DFB`, `HEX`, `ASC`, and its strict left-to-right arithmetic. It parses to the same tree, so a
  Merlin file can be printed back as `ca65`.
- **ORCA/M later**, if there's a source that needs it.

What the core has to gain first: macros, conditionals and relocations. It has none today.

What the old assemblers lack:

- **Facts about a label, as data**: `.meta` with YAML after it, kept in the symbol table and read by the
  debugger, the memory map, the guides and an LLM.
- **Contracts, checked**: which registers a routine takes, returns and spoils; a cycle budget; a loop
  that must not cross a page. The assembler checks what it can and the emulator checks the rest as
  it runs.
- **Macros in TypeScript** beside textual ones, given parsed arguments and symbols, not text.
- **Tests in the source**: `.test` sets registers and memory, runs the routine on Korz, and says what
  should come back.
- **Conditions on the target**, `.if target.cpu = 65c02`, in place of a preprocessor's `#ifdef`. One
  that's false is still parsed, so a typo in it is still found.
- **Live patching**: assemble the routine that changed and put it into the running Apple. If it
  grew, it goes to free memory with a `JMP` left at the old place. The machine keeps its state.

The disassembler, a decompiler for threaded Forth images (the Apple ][ Forth's `H19.SYSTEM`
first), the metacompiler, the debugger's views and the 6502 front end then get the source map,
symbols and listings without each building its own.

## Next

1. **Forth with RSPPIX, built in the page**: `kernel.s` and `rsppix.s` in one as7 run, one symbol
   table and one source map, with Forth words over RSPPIX's routines. The prebuilt Forth stays.
2. **Forth built in the page** from `kernel.s`, `prelude.fs` and `turtle.fs`, with the source map
   and symbol table from the build. It sits on the menu beside the prebuilt Forth until the two
   agree word for word.
3. **The full-names kernel, developed in the page**: `kernel-names-full.s` edited in the LIVE
   CODING panel, assembled, booted and debugged with Mitch's own source lines in the memory panel
   and the trace.
4. **Then back to Mitch as tested PRs**: first a `KERNEL` parameter for his Makefile, tests and
   name check (today `src/kernel.s` is hardcoded in the Makefile and in `test/run_tests.py`, and
   `check_names` assumes 3-character names); then `src/kernel-names-full.s`, passing his test suite
   under SIMH as well as ours.
5. **Listings in the page**: the LIVE CODING panel shows the build's listing and can save or
   print it.
6. **A 6502** machine description and front end, for symbols and source maps in a JavaScript 6502
   emulator.
7. **Macros, and two destinations at once**: a word-definition macro that lays a Forth word's
   header and code in bank 0 and its name in bank 1 from one line, with the link computed. It needs
   macros (after MACRO-9's `.DEFIN`), a name-packing operator for the kernel's SIXBIT, and 15-bit
   addresses in the back end and listing ([FORTH-HIGH-MEMORY.md](FORTH-HIGH-MEMORY.md#what-step-2-needs-from-the-assembler-one-definition-two-destinations)).
8. **Profiles into the build**: per-instruction and per-word counts from the emulator, written
   next to the source, and the first transformations that read them (inlining, headerless words)
   ([Macrology driven by measurement](#macrology-driven-by-measurement)).
9. **MIDAS's macros in the shared layer**, for all three PDP-7 front ends
   ([Macros from MIDAS](#macros-from-midas)), then a MIDAS front end.
10. **Relocations, imports and exports in `AsmResult`**, and the place-relocate-advance loop
    across files of different dialects ([A linker, and one object format, after
    BFD](#a-linker-and-one-object-format-after-bfd);
    [Several dialects and instruction sets in one build](#several-dialects-and-instruction-sets-in-one-build)).
11. **The 340's display instructions as a front end**, so display code assembles beside the CPU's
    and [340-Windows](340-WINDOWS.md) can relocate it.
12. **Columns and generation tiers in the source maps**, then JIT source maps as an option
    ([Source maps of several types, in tiers](#source-maps-of-several-types-in-tiers)).
13. **The 6502 macro assembler and the decompiler**, to get Don's Apple ][ Forth source back
    ([the plan for getting the source back](../../characters/don-hopkins/artifacts/Apple2Forth/README.md#plan-getting-the-source-back)).
14. **The metacompiler on Korz**, after the linker exists
    ([Mitch's metacompiler, in TypeScript, on Korz](#mitchs-metacompiler-in-typescript-on-korz)).
