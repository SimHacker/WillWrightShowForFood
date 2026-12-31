# c64

The Korz Commodore 64 ([KORZ-C64.md](../../../KORZ-C64.md)). Sibling of [apple2](../apple2/README.md),
on the same 6502: [src/m6502](../../m6502/m6502.ts) is the switch, [m6502.ts](../m6502.ts) the sea
over it and [compile65.ts](../compile65.ts) the compiler, none of them changed for the C64.

- [board.ts](board.ts): the board as the CPU's `Bus`. 64K of RAM, the BASIC, KERNAL and
  character ROMs, the 6510's port at `$00` and `$01`, the PLA, color RAM, the SID's registers.
  Every access is a cycle and brings the CIAs and the VIC-II along.
- [cia.ts](cia.ts): the 6526, twice: timers, the keyboard and joystick ports, the TOD clock.
- [vic.ts](vic.ts): the VIC-II, PAL: the raster counter and its interrupt, and the picture drawn a
  raster line at a time, every mode and the eight sprites, in Pepto's palette.
- [keyboard.ts](keyboard.ts): the 8 × 8 matrix, and typing as a person would.
- [drive.ts](drive.ts): device 8 without a 1541, on the KERNAL's serial routines and LOAD.

The ROMs are Commodore's, as the VICE team ships them, in [roms/c64](../../../roms/c64/).

## Checks

`node --test dist/korz/c64/c64.test.js` boots to READY on the resolver and the compiler, answers
`PRINT 2+2`, lists SimCity's disk and loads it. The disk comes from
[c64-disks.sh](../../../scripts/c64-disks.sh).
