# The Korz NES

The Nintendo Entertainment System in TypeScript, on the Korz 6502 that runs the Apple ][ and the
Commodore 64, written for the Machine Room. This note says what is built, what is not yet, and how
to check it. Its first cartridge is Nintendo's unreleased SimCity
([cartridges/simcity-nes/](cartridges/simcity-nes/README.md)).

## The CPU

The NES's CPU is Ricoh's 2A03: a 6502 core with decimal mode wired off, and the sound on the same
chip. The Korz 6502 has it as its `nes` flavor, and the switch passes SingleStepTests' `nes6502`
set. Nothing in the CPU or its compiler changed for the NES, as nothing did for the C64
([KORZ-C64.md](KORZ-C64.md#what-the-6502-already-has)).

## The board

[src/korz/nes/](src/korz/nes/), written from the NESdev Wiki (https://www.nesdev.org/wiki/):

- [board.ts](src/korz/nes/board.ts): 2K of RAM, the PPU's registers, OAM DMA, which stops the CPU
  for 513 cycles, the two controllers, the APU's registers and its frame interrupt. Every CPU
  cycle is three PPU dots.
- [ppu.ts](src/korz/nes/ppu.ts): the 2C02, NTSC, 262 lines of 341 dots. The scroll is Loopy's v,
  t, x and w, and the picture is drawn a scanline at a time: background, eight sprites a line, 8 ×
  16 sprites, sprite 0 hit, the overflow flag, the vblank NMI.
- [cart.ts](src/korz/nes/cart.ts): iNES files, the mapper interface, the console's nametable RAM
  and its mirroring, and mapper 0, NROM.
- [mmc5.ts](src/korz/nes/mmc5.ts): Nintendo's MMC5, mapper 5. Program and graphics banking in all
  four modes each, ExRAM's four modes, the nametable mapping with fill mode, extended attributes
  (a 4K graphics bank and a palette for each tile), the scanline interrupt, PRG RAM with its write
  protect, and the multiplier.

## Not yet

- **Sound.** The APU's two pulse channels, triangle, noise and DMC, and the MMC5's own channels.
  SimCity's speech samples play through the DMC.
- **Drawing by the dot,** for games that write the PPU in the middle of a line.
- **The MMC5's vertical split.**
- **More mappers.** Each is a file beside mmc5.ts.
- **The oracles.** Mesen, Nestopia and FCEUX to compare frames with, and the test ROMs, blargg's
  among them, for the PPU, the APU and the mappers.

## Checks

`node --test dist/korz/nes/nes.test.js`:

- an NROM cartridge, assembled by the cabinet's own ca65.ts, sets the palette, draws its tile and
  counts frames in its NMI;
- SimCity boots on the MMC5 to its title screen.

`bash scripts/nes-carts.sh` fetches the cartridges, checked by SHA-1, taking SimCity's ROM out of
the Video Game History Foundation's archive with HTTP range requests (scripts/zip-range.mjs).

SimCity runs on the compiler at about 16 times real speed in Node on an M4 Max, drawing every
frame: the title, the menu, Practice with Dr. Wright, and the city's map.
