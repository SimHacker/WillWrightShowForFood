# Don's ProDOS Forth and H19 terminal, Apple ][

A Forth Don wrote for the Apple ][ under ProDOS, starting from fig-FORTH for the 6502 and extending
it to Forth-83, with an H19 terminal
emulator built on it in its own RPN 6502 assembler. The terminal is how he reached the ARPANET
and the ITS machines, MIT-MC above all, where he hung out all day and all night
([lineage](../../career/lineage.yml)). MC itself survives, at the
[Interim Computer Museum](https://icm.museum/blog/?p=38). What survives is the bootable disk from May
1990, its 48 blocks of source, the terminal's last screen, and the Forth that uploaded the
Apple's ROMs and disk blocks to Unix. This directory is the restoration: what each file is, what
the system does, and what is left to bring it back running in the cabinet's browser Apple.

| File | What it is |
|------|-----------|
| [`forth.dsk`](forth.dsk) | 140K ProDOS volume `/H19` in ProDOS block order (a `.po` image). Boots. |
| [`source/`](source/README.md) | `H19.SYSTEM` as assembler source, which builds the same bytes. |
| [`f.dsk`](f.dsk) | The same volume in DOS 3.3 sector order; identical to `forth.dsk` once reordered. |
| [`forth.disk.hex.Z`](forth.disk.hex.Z) | A compressed hex dump, in Apple Monitor format, of the same 140K volume: decoded, it is byte-identical to `forth.dsk`. |
| [`junk.dsk`](junk.dsk) | DOS 3.3 disk with one two-sector `HELLO`. |
| [`a2.f`](a2.f) | Two words, `run` and `cli`, that call Rich Skrenta's `a2` emulator from a Unix Forth through its C entry points (`_run` between `_set_term` and `_restore_term`, and `_cli`). The `a2` source has a matching `main-f.c` whose `main_f` drops the emulator's own run loop. |
| [`Untitled.vii`](Untitled.vii) | A Virtual ][ (Mac emulator) session document, 2018. |
| [`upload/`](upload/README.md) | May 1990: Forth that dumped ProDOS blocks over the serial line to Unix. |

## How the source traveled

First the code was in Forth blocks, edited with a block editor of Don's own, better than Forth's.
Then he moved it to Unix. He uploaded it to the VAX, dialed in with the Apple, and edited it there
in Emacs. To build, he assembled a Forth core on the Apple with just enough on top for a 40-column
terminal emulator, called the VAX, logged in, and `cat`ted the source files down the line at 1200
baud, in a mode that connected the serial card to Forth's input. The Forth compiled the rest of
itself as it arrived. (Don, December 2026.)

So the source of the terminal was once text files on that VAX. The core came from an Apple ][
assembler, he no longer remembers which, with a macro to define a word that kept its code field
from straddling a page.

## The disk

The banner reads "ProDOS Forth Development System. Copyright (C) 1985 by Don Hopkins", version
07.000 of 11-JAN-88. `H19.SYSTEM` (29,707 bytes, "(C) 1986 Don Hopkins") is a saved Forth image
with an H19 terminal emulator on top: Videx 80-column output, a serial driver with an interrupt
handler and a ring buffer, baud rates to 38400, and H19 escape sequences. `BLOCKS.4TH` holds 48
blocks of source, 64-column text.

Startup: block 3, which builds the system, sets `4 ABORT-LOAD-BLK !`, so block 4 is loaded at
every start and abort. Block 4 runs `init-term von`, prints the banner, then `term`.

`TERM` loops: `POLL-KBD`, then a byte from the serial ring buffer to the H19 emulator, or
`RELAX`. The keyboard has two game-port buttons on it. Button 0 (`$C061`) is Meta: a key typed
with it held goes out with bit 7 set. Button 1 (`$C062`) is the command shift: the key indexes
`KEYCMDS`, 128 words, `ERROR-SOUND` where nothing is defined:

| Key with button 1 | Word |
|---|---|
| F | `ENTER-FORTH`, prints `[Forth]` and leaves the terminal |
| T | `ENTER-TERM` |
| R | `INIT-TERM` |
| I | `INIT-MODEM` |
| M | `SET-MINPUT` |
| P | `PRINT-SCREEN` |
| U | `UPDATE-VIDEX` |
| V | `SETVID` |
| W | `SETWRAP` |
| Z | `ZAP-MBUFF` |
| Ctrl-Q | `EMPTY-MBUFF` |
| , | `BUMP-MBUFF` |
| Space | `UNDER-CUR` |
| arrows (Ctrl-H, J, K, U) | `LEFT`, `DOWN`, `UP`, `RIGHT` |

**Key sounds.** The terminal plays a different sound on the Apple's speaker for each kind of
character you type, so you can hear what you are typing. `PCL` picks the sound by the
character's range: `PCL-ESC` for Escape, `PCL-BL` for space, `PCL-DEL` for Delete, `PCL-CTRL` for
other control characters, `PCL-DIGIT` for `0`-`9`, `PCL-CAPA` for `A`-`Z`, `PCL-LC` for `a`-`z`,
and `PCL-OTHER` for the rest. `ON-SOUND` and `OFF-SOUND` turn it on and off, `BOOL-SOUND` holds the
setting, and `ERROR-SOUND` is the sound for an undefined command key. These words are only in the
saved `H19.SYSTEM` image: their source is not in `BLOCKS.4TH`, and the rest of the terminal's
source is lost too. The plan is to disassemble and decompile `H19.SYSTEM` back into Forth source.
It runs in the cabinet: the [Don's ProDOS Forth](https://hyperties.org/machine/languages/don-hopkins-prodos-forth/)
cartridge's **Terminal** start boots into the terminal, and typing plays the sounds.

Block 23's simpler terminal `t` quits on Ctrl-\ (character 28); `term` sends Ctrl-\ down the
line. The Videx Soft Video Switch follows annunciator 0
unless a graphics mode is on: a reference to `$C059` shows the Videx's 80 columns, `$C058` the
Apple's 40. `VIDON` touches `$C059` and `VIDOFF` touches `$C058`. The Videx firmware does the same,
`STA $C059` on every character it prints; the Soft Video Switch manual has the two addresses
swapped. `von` and `voff` are separate, longer words, not yet decoded.

To run it in microM8: pick `forth/forth.po` on the browser Apple's disk menu; the page restarts
on the `apple2-plus-videx` profile, a II+ with the Videx in slot 3 and the serial card in slot 4
(patch `0006-serial-2651-card`). The driver programs a Signetics 2651: data, status, two mode
registers and command at `$CE00`-`$CE03` in slot 4's `$C800` space, selected by `LDA $C400`, with
the card's interrupt latch at `$CE41` (on) and `$CE40` (off). The page's `microM8.serialSend`
and `serialTake` are the other end of the line. Left Option is button 0 (Meta) and right Option
is button 1, held while the other key types as itself: right Option-F enters Forth.
`forth/forth-ok.po` is the same disk with `term` in block 4 replaced by `zap-mbuff`; it stops at
the Forth prompt. Both are in [DISKS.yml](../../../../packages/cabinet/disks/apple2/DISKS.yml).

`H19.SYSTEM` was saved with one unread byte in the modem ring: `MBUFF-IN` is `$2E8F`,
`MBUFF-OUT` is `$2E8E`, the byte at `$2E8E` is 0, and `MINPUT` is on. `EXPECT` reads keys through
`ESCKEY` and `MIKEY>`, which takes modem input when no key is down, so the first `EXPECT` stores
that 0 at the start of the TIB and the typed line goes in one byte later. The 0 is the null word,
which ends `INTERPRET` at once: the first line echoes and says `Ok.` without running. `ZAP-MBUFF`
(`MBUFF-IN @ MBUFF-OUT !`) empties the ring, so in block 4 it makes the first line count.

`forth-ok.po` also runs on the Korz Apple, on every rung (switch, resolver, compiler), with the
cabinet's own TypeScript Videx in slot 3 (`src/korz/apple2/videx.ts`; the test is `videx.test.ts`).
It boots to the banner and the prompt, and `: SQ DUP * ; 12 SQ .` prints 144. The KORZ panel shows
the inner interpreter as the compiler sees it: fig-FORTH's `NEXT` at `$089B`-`$08B1` and the
`JMP (W)` at `$000D`, whose operand bytes `$0E`-`$0F` are W itself, written by `NEXT`
([KORZ-INSPECT.md](../../../../packages/cabinet/KORZ-INSPECT.md)). The Korz Apple has no serial
card yet, so `forth.po`'s terminal stays in microM8.

## The serial driver and the modem

`INIT-MODEM` sends nothing to the modem. It installs the interrupt vector at `$3FE` and runs
`INIT-ACIA`, which writes the 2651's mode register twice (mode `$4E`, then the baud code) and
its command register (`$36`, `$37` while transmitting), then enables the card's interrupt. Baud
words run from `300-BAUD` (`$36`) to `38400-BAUD` (`$3F`); the system loads at 2400. Dialing is
Hayes `AT` commands, typed at the terminal or sent by Forth words that build `ATZ` and `ATDT`
strings a character at a time, with a delay between characters. `BRILLIG.UMD.EDU`, the UMD
CS department's machine, is the host on the saved screen.

## The ring buffer, and the recording that isn't there

Serial input goes into a ring at `$2800`-`$3FFF` (`MBUFF` to `MBUFF-BOTTOM`), in the hi-res page.
The interrupt handler writes at `MBUFF-IN` and the terminal reads at `MBUFF-OUT`; when they are
equal, everything has been read. The ring is never cleared, so it always holds the last 6,144
characters that came down the line. `BUMP-MBUFF` (button 1 and comma) moves one pointer past the
other, the whole ring counts as unread, and the terminal plays the session again. In order, the
session starts at `MBUFF-IN`, runs to `$3FFF`, and goes on from `$2800`.

Don kept his last session on the VAX that way, and meant to save it. It is not on these disks:

- `H19.SYSTEM` leaves the ring out. The file is `$0800`-`$27FF`, then `$4000` up; the header links
  after the gap are `$1800` higher than their place in the file.
- Blocks 32 to 37 were to hold it. Block 30 saves the ring with six `plop`s, block 31 loads it back
  with six `gulp`s and sets the pointers to `$2CF2` and `$2CF3`. But `plop` (block 29) is
  `dup 2dup block 400 cmove`, with one `dup` too many, so it copies from the address equal to the
  block number. The six blocks are six copies of low memory, from `$0020`, `$0021` and so on to
  `$0025`. Without the first `dup` it works.
- `forth.dsk`, `f.dsk` and `forth.po` have the same six blocks. `forth.disk.hex.Z` is a dump of the
  same disk with some bytes damaged. `junk.dsk` and `Untitled.vii` have no terminal traffic that
  we could find.

What is left in low memory is the moment of the attempt. The input buffer at `$0200` has `1e edit`
(block 30 in hex, the block with the `plop`s) and a `flush`, and the first line of the Apple's
40-column screen at `$0400` reads `plop plop plop plop plop plop 2drop`. Between them are about 200
characters of H19 output: a shell window in Emacs on `brillig.umd.edu` at 2:08 in the morning,
showing logins from the evening of 6 February, so probably the 7th. The year isn't there.

`H19.SYSTEM` does hold the terminal's last screen, 24 lines of 80 at `$2000`-`$277F`: RMAIL on
brillig at 5:19 pm, a message of 4 January 1989, with `[Forth]` and `save-system` typed over it. That
is the moment the image was saved, that day or later. The mail is blanked out here:

```text
░░░░░ ░░░░ ░ ░░░ ░░ ░░░░░░░░ ░░░
[Forth]░░░░░░░░░░░░░░░░░░░ ░░░░░░░ ░░ ░░░░░░░
save-system ░░░░░░░░░░░
░░░░░░░░ ░░░  ░░░░░░░ ░░░░░░░ ░░░░ ░░░░░ ░░░░░░░░░░░░░░░░░
░░░ ░░░░░░░░░░░░░░░░░░ ░░░░░░░░░░░░░░░░░░░░░░ ░░░░░░░░░░░░░░░░░░░░

        ░░░░░ ░░░░ ░ ░░░ ░░ ░░░░░░░░ ░░░
        ░░░░░ ░░░ ░░░░░░░ ░░░░░░░░░░░░░░░░░░░░░
        ░░░ ░░░░░░░░░░░░░░░░░░░░
        ░░░ ░░░░░░░░░░░░░░░░░░ ░░░░░░░░░░░░░░░░░░░░░░ ░░░░░░░░░░░░░░░░░░

        ░ ░░░░░░░░░░ ░░ ░░░░░░░░░░ ░░ ░░░░░░░░ ░░░░░░░ ░░░░░░░ ░

        ░░░░ ░░ ░░ ░░░░░ ░░░░░ ░░ ░ ░░░ ░░░ ░░░░░░░░░ ░░░ ░░░░░░░░ ░░ ░░ ░░░
        ░░░ ░░░░░░░░░ ░░ ░░░ ░░░░░░░░░

   ░░░░░ ░░░ ░░░░░░░ ░░░ ░░░ ░░░░░░░░░ ░░ ░░░░ ░░ ░░░ ░░░░░░░░░  ░░ ░░░ ░░░░
░░ ░░░░░░░ ░░░░░░░ ░░░ ░░░░░ ░░░░░ ░░ ░░░░░░ ░░░ ░░░░░ ░░░ ░░░  ░ ░░░░░ ░░
░░░░ ░░░ ░░░░ ░░░░░░ ░░░░░░░

        ░░ ░░░ ░░░ ░░░░░░░ ░░░░░░░░░░░░ ░░░ ░░░░░░░░░░░░░

brillig.umd.edu:RMAIL  Top  208/208 [235 Lines],unseen  5:19pm 0.76[3]
Wrote /u/don/rmail/RMAIL
```

## TODO

- Something on the far end of the serial line in the page: a loopback, a telnet bridge, or a
  Unix to log in to. Planned as a modem and phone network, dialing the PDP-7 UNIX and then ITS
  ([TINY-ARPA.md](../../../../packages/cabinet/TINY-ARPA.md)).
- Name the serial card, if anyone recognizes a 2651 card with an interrupt latch at `$CE40`.
- Watch the soft switch: the browser Apple now tracks the annunciators, so its AN0 lamp follows
  `VIDOFF` ($C058) and `VIDON` ($C059) as the Forth switches screens.
- Decode `von` and `voff`.
- Look for another disk or a backup with the ring saved whole.
- Get the source back: [the plan below](#plan-getting-the-source-back).

## Plan: getting the source back

The source of most of the system, the kernel and the H19 terminal among it, is lost. What
survives is the saved image `H19.SYSTEM` and the 48 blocks of `BLOCKS.4TH`. The goal is source
that rebuilds `H19.SYSTEM` byte for byte, then can be changed, rebuilt and documented word by
word, the way [Mitch Bradley's PDP-7 Forth](../../../../packages/cabinet/tapes/pdp7forth/README.md)
is built from source in the cabinet.

1. **Extract the files.** Read `H19.SYSTEM` and `BLOCKS.4TH` off `forth.dsk` with the cabinet's
   ProDOS reader ([`src/apple2/prodos.ts`](../../../../packages/cabinet/src/apple2/prodos.ts)), and
   find the image's load address.
2. **Walk the dictionary.** fig-FORTH headers are a count byte, the name with its last character's
   high bit set, a link field, a code field and the body. Follow the links from the last word to
   the first and list every word with its address. The names are already visible in the image
   (`PCL-DIGIT`, `ERROR-SOUND`, `KEYCMDS`).
3. **Classify each word by its code field**: colon definition, constant, variable, user
   variable, `DOES>` word, or code word, whose code field points at its own body.
4. **Decompile the colon definitions** to Forth: each cell is a word's code field address, so
   print its name, and handle the words that carry inline data (`LIT`, `BRANCH`, `0BRANCH`,
   `(LOOP)`, `(.")` and the rest).
5. **Disassemble the code words** to 6502 source with the recovered names as symbols. This needs
   a 6502 disassembler on the cabinet's shared assembler core.
6. **Write it as macro source** for a 6502 macro assembler in TypeScript on the same core, with
   each header as a macro
   ([ASSEMBLERS.md](../../../../packages/cabinet/ASSEMBLERS.md#plan-macros-from-midas-and-one-core-for-every-tool)).
   The header macro bumps the dictionary pointer by one when a code field would land at `$xxFF`,
   because the 6502's `JMP (addr)` takes the high byte from `$xx00` there, and the inner
   interpreter jumps through the code field with `JMP (W)`.
7. **Rebuild and compare** with `H19.SYSTEM` byte for byte, and with `BLOCKS.4TH` where it has the
   source of a word. Every difference is a decompiler bug or a fact about how the image was built.
8. **Use it live.** The dictionary and disassembler views the cabinet's PDP-7 Forth has, reading
   this Forth's dictionary out of the emulated Apple's memory as it runs.

Then, with the headers as macros:

- Try other header formats, threading models, and headers and metadata kept out of band.
- Generate documentation from the same source, and write a full manual for this Forth-83 dialect.
- Build an Apple ][ Forth coprocessor card in the emulator, like the PDP-7's
  ([FORTH-DEVICE.md](../../../../packages/cabinet/FORTH-DEVICE.md)).
