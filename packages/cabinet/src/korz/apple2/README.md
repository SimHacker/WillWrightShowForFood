# apple2

The Korz Apple ][ and //e. Sibling of [pdp-7](../pdp-7/). apple1 comes later, for the historical machine.

The switch chip is [src/m6502](../../m6502/m6502.ts). It is the NMOS 6502, with a NES flavor that ignores decimal and a 65C02 flavor for the read-modify-write bus, and it passes SingleStepTests `6502/v1` including every bus cycle. The motherboard it resets into is [plus.ts](plus.ts): 48K of RAM, the `$C0` page, and a 12K ROM. The scanner in [scan.ts](scan.ts) is a function of the cycle, an undriven read returns its byte, and `picture` samples the same addresses. [lang.ts](lang.ts) is the 16K language card. [disk2.ts](disk2.ts) is the Disk II: a `.dsk`, `.do`, `.po` or 2MG goes in the drive, and the P6 ROM from microM8's `apple2-plus` profile boots it. With that ROM and no disk it reaches the Applesoft `]` prompt. A cartridge plugs into an expansion slot and claims `$Cn00`. The sea over this chip is [m6502.ts](../m6502.ts), and the compiler is [compile65.ts](../compile65.ts). The motherboard as its own sea is designed but not built: [KORZ-DISPATCH.md](../../../KORZ-DISPATCH.md) steps 5 and 6. A whole-machine check writes a save, runs a stretch of ticks, and writes the save again ([SAVE-FILES.md](../../../SAVE-FILES.md)). microM8 is read at the ends of those stretches through the calls it already has.

Catalogs, WOZ, Wizardry, and Mind Mirror stay in [src/apple2](../../apple2/).

## The game port

Both Apples have one: paddles 0–3 at `$C064`–`$C067`, started by `$C070`, and pushbuttons 0–2 at
`$C061`–`$C063`. A paddle's one-shot runs 11 cycles a count, the length of the Monitor's `PREAD` loop,
so `PDL(n)` gives exactly where it is turned. On the page a gamepad's sticks are the four paddles,
and the Joystick button puts paddles 0 and 1 under the pointer. Left and right Option are buttons 0
and 1, which on the //e are the Open and Closed Apple keys. The //e also says at `$C010` whether a
key is still held down. All of it is recorded and replayed, and saved in snapshots.

## The //e

`Apple2e` ([iie.ts](iie.ts)) is the Enhanced //e with the extended 80-column card: 128K, a 65C02, its
own 16K ROM, 40 and 80 columns with lower case and MouseText, double lo-res and double hi-res, and
the Open and Closed Apple keys (left and right Option on the page). It extends the ][+ board, so the
same cards plug in, except the Videx: slot 3's page is the //e's own 80-column firmware.

On the page, choose it from the Apple menu beside the emulator, or add `?machine=e` to the address.
The Apple II page boots it from ProDOS 2.0.3 when its drives are empty. Reset with Closed
Apple held runs the ROM's self test.

- **The CPU**: [cmos65.ts](../../m6502/cmos65.ts) holds what the 65C02 does differently. In the
  Korz sea the chip is a coordinate, `chip`, and the 65C02's slots stand over the NMOS part's
  ([m6502.ts](../m6502.ts), `CMOS`). `JMP ($10FF)` shows why: the NMOS part reads the high byte from
  `$1000`, the 65C02 from `$1100` a cycle later, and there is a slot for each. It matches
  SingleStepTests' `wdc65c02` set, bus cycles included, for the 254 opcodes that set covers.
- **The picture**: [iie-video.ts](iie-video.ts). Inverse letters are glyphs in Apple's character ROM
  (342-0265-A), with the lit line under the letter; the ][+ has it above.
- **Snapshots** hold both banks and say `machine: apple2e`; loading one brings back the right Apple.
- **Check a disk**: `node scripts/a2boot.mjs DISK --machine e`.

## The RAM card

A ][+ on the page has a one-megabyte Legend RAM card in slot 0 ([lang.ts](lang.ts)): 64 of Apple's
16K language cards, one showing at a time. Its first bank is Apple's card, switch for switch.
Picking a bank is where makers differed. Legend's is a number written to `$C084`; Saturn's is
which of `$C084`–`$C087` and `$C08C`–`$C08F` is touched, 8 banks at most. `?ram=16`, `128`, `1024`
or `4096` picks Apple's, a Saturn, the biggest Legend sold, or as many banks as Legend's switch can
count. A snapshot keeps the banks with something in them.

## The hard disk

[hard.ts](hard.ts) is a card of our own for slot 7, with a ProDOS block driver in its ROM: any size
to 8 gigabytes, no motor and no head. ProDOS allows 32 megabytes a volume and two drives a slot, so
a bigger disk is cut into volumes, and `$C0F4` and `$C0F5` (or the page) say which two it sees.

- **Paged by HTTP.** An image on the server is read 64K at a time as the Apple asks. While a piece is
  on its way the 6502 is held, so no Apple time passes and a recording replays the same on any
  network.
- **Writes are an overlay.** The image never changes. Written blocks are kept in this browser
  (`apps/ties/src/lib/apple-hard-disk.js`) and in snapshots.
- **The library**, `hard/library-1.hdv`, is made by `scripts/apple-hard-disk.mjs` from every
  cabinet floppy whose files DOS 3.3 or ProDOS can name. It boots ProDOS 1.1.1.

The card says it has two drives even when the second is empty. ProDOS 1.1.1 crashes booting from a
one-drive disk with a Disk II beside it: it moves the boot disk's two drives to the front of its
device list, and when there's only one, a byte is left on the stack under a return address.

## The panel at $C041

The Apple has no front panel, so the cabinet adds one that needs no slot: `$C041`–`$C04F`, fifteen bytes, 120 bits. Every bit is both a switch and a light. The program sets bits with `STA` or `POKE -16319,n` and reads them with `LDA` or `PEEK(-16319)`; the person flips one with a click in the CPU panel; either sees what the other did. On a ][ or ][+ nothing answers there but `$C040`, the game port's strobe, which stays the strobe, and an undriven read only returned the scanner's byte, so no program can have counted on these addresses. A //c has its mouse at `$C048` and a IIgs its interrupts and mouse at `$C041`–`$C047`, so this is the cabinet's ][+, not a standard.

| Address | BASIC | Bits |
|---|---|---|
| `$C041` | `-16319` | 0–7 |
| `$C042` | `-16318` | 8–15 |
| … | … | … |
| `$C04F` | `-16305` | 112–119 |

A read drives the byte and changes nothing, so a 6502's dummy reads of an indexed `STA` are harmless. A write latches the data bus. `INC` counts on the lights and `ROL` chases them; the NMOS double write of a read-modify-write shows the old byte for one cycle. A program that reads a byte, changes one bit and writes it back can undo a click that lands between its read and its write; a few cycles, at the speed of a person's hand. The bits stay through a reboot, as switches would. The bus dance folds all 120 into the word the PDP-7's switches give it (`switchWord` in dance.ts), so any bit set twists the music. Later the bits are the pins for wires and breadboards.

## The Mockingboard

[mockingboard.ts](mockingboard.ts) sits in slot 4 of every board: two 6522 VIAs, at `$C400` and `$C480`,
each driving an AY-3-8910, the first on the left and the second on the right. Many games have to be
told about it. In *Ultima IV*: a key at the title, then Activate Mockingboard, One, kind 3
(Mockingboard A or C), slot 4, and the title music plays. The speech chip is absent.

A card may keep registers in its `$Cn00` page (`readPage`, `writePage`), hold the IRQ line down
(`irq`), and name the bus cycle it next wants to run at (`due`, `event`). The board compares the
cycle with the earliest of those once a bus cycle, so a timer costs nothing until it passes zero.
The page calls `wire` to join the slots' IRQ line to the 6502, and `reset` for the slots' RESET.

The timers are arithmetic on the cycle count. Sound is made afterwards, from a log of register
writes and the cycles they came on. An interrupt is taken at the next instruction boundary; the
6502's rule that the line must be down by the cycle before the last is not modeled for the line,
only for the I flag (CLI, SEI and PLP take effect one instruction late).

## Looking at memory

The page's MEM panel is the PDP-7 memory panel's three views for the 6502: hex, eight bytes a line with their ASCII; code, an instruction a line from [disasm65.ts](../../m6502/disasm65.ts); and trace, the last instructions run with the A, X, Y, P and S each found ([trace65.ts](../../m6502/trace65.ts)). Addresses are named from [symbols.ts](symbols.ts): the Monitor's zero page, page 3's vectors, the soft switches, the panel, and the ROM's entry points, each checked to start a documented instruction in the ][+ ROM. The disassembler's 256 opcode lengths and its documented set are checked against the Korz sea's. The panel reads with `peek`, so looking never touches a soft switch. The trace records only while it shows; the compiler then runs one instruction at a time, as the PDP-7's does. Code arrives without source; source maps come with the 6502 assembler (ASSEMBLERS.md).

## A fast wait

`picture` paints the RAM as it is. The beam address is computed when an undriven read needs it.
[`runWatch`](pace.ts) runs the CPU for a stretch of Apple time and asks for a picture every so
many cycles. Little Computer People's move-in is such a stretch, and it should finish as soon
as the machine can. The rung to use is whichever finishes it soonest; on a DOS boot and an
Applesoft loop, that is the switch. Pictures come at one per game second, the rate set by the
screen angel's `frames` ([UPCYCLING-LCP.md](../../../UPCYCLING-LCP.md#the-screen-angel)). The
canvas keeps the last picture. The speaker stays `speaker` and `speakerClicks`. Samples are made for time
played at the Apple's own speed. A fast stretch adds none.

The machine being built here is the ][+. Eighty columns come from the Videx card. The screen angel's
looks are cut from the frame this page paints, so they match the Korz picture. microM8 stays
in the menu as the oracle and comes last. The menu is the compiler, the resolver, the
interpreter, the switch, and microM8, and it opens on the compiler. Text is the motherboard character generator, `roms/apple2/chargen.rom`. The motherboard
ROM and the Disk II ROM are the other two files there. A cartridge names another character
ROM with `chargen`, 64 glyphs of 8 bytes, the low 7 bits, bit 0 at the left.
Hi-res color follows the ][+ rule.

## Music seeds, and the page's address

The panel's 15 bytes are the Apple's music seed: the dance folds them into its twist (skew,
phase, effects), and the style comes from the person's menu or the prompt. In the Dance node,
Music seed copies them as a `panel:` line for an app in
[APPS.yml](../../../disks/apple2/APPS.yml) (30 hex digits, quoted so YAML keeps them a
string) or as a link, pastes one back, and keeps named favorites in this browser. Each app
has its own seed, random for now, for its author to choose later.

The page reads two parameters at power on (`PAGE_PARAMS` in the catalog's launch.ts):

- `?seed=` the 30 hex digits, put in the panel before the first instruction. It wins over the
  app's own seed.
- `?poke=addr:bytes,addr:bytes` stores bytes before the first instruction: `?poke=c041:ff`,
  `?poke=0300:a9008d30c0`. Hex, addresses up to four digits, two digits a byte. RAM below
  `$C000` and the panel take them (`poke` in [plus.ts](plus.ts)); anything else is skipped.

With "Following the prompts" on, Applesoft, a running BASIC program, Integer BASIC and the
Monitor each set the style and their own seed as the prompt changes (`PROMPT_PANELS` in
korz-apple.svelte.js). A game with its own seed starts with it off, so its music stays.

## The cassette

The board has both wires. `$C020` flips the cassette output, kept as a cycle log of flips
(`takeTape`) as the speaker is. `$C060` bit 7 reads the cassette input from `tapeIn(cycle)`,
a function the page plugs in. "Hear the tape" in the Sound node mixes the output with the
speaker, as a recorder's monitor plays it.

To come: the input from the microphone and from audio files (WAV, MP3, whatever the browser
decodes), recording the output to a file, both in step with Apple time rather than the wall's,
so a LOAD or SAVE can run as fast as the machine does instead of at the tape's speed; and a
pure tape mode, the cassette alone, unmixed, in and out.
