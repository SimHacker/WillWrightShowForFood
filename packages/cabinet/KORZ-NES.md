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

## Snapshots and demos

[demo.ts](src/korz/nes/demo.ts). A snapshot is the whole machine between instructions: the CPU,
RAM, the PPU, the console's nametable RAM, the mapper and its RAM, the APU's registers and the
controllers, as JSON with its byte arrays in base64. A demo is a snapshot, every change of the two
controllers after it by frame, and the bytes a screen angel wrote into RAM, by frame. The Korz NES
is deterministic, and the page changes the buttons only between frames, so a demo plays back
exactly; a test records SimCity into Practice and replays it on a second NES to the same RAM and
picture.

## SimCity's screen angel

[apps/ties/src/lib/nes-simcity-angel.js](../../apps/ties/src/lib/nes-simcity-angel.js), with the
addresses from the cartridge's disassembly, checked on the running prototype:

- **Names typed for you.** On the name screens ($059C is 2; $06DE says which name), a text field
  takes what you type, dictate or paste. For each character the angel puts the hand on the grid's
  key by writing its column and row ($06D2, $06D3) and taps A, about six letters a second.
  Clicking a key on the screen presses it the same way.
- **Click to press.** The hand is sprite 0 on every screen, so a click anywhere else steers it there
  with the pad and presses A: menus, setup screens, the tools and the map.
- **Pies for each state.** The right button's pie is the one for what the game is doing ($0583: 0
  the title, 1 setting up, 2 the city): SimCity's tools in the city; names for the city, and eight
  kinds of favorite words, on the name screens. A name or word chosen is typed and entered. The
  pies can say what is chosen.

### The tile cursor, next

A cursor of the angel's own over the city: drawn at the page's full resolution, translucent and
shadowed so it reads as an overlay and not the NES's pixels, the size of the building the tool
makes, following the mouse tile by tile, green where it can build and red where it can't. A click
puts the hand there and presses A.

Its test is the game's own, translated
([apps/ties/src/lib/nes-simcity-build.js](../../apps/ties/src/lib/nes-simcity-build.js)):
`_is_build_available_here` and `_test_build_available_tile`, branch for branch, with the tile
classes and the buildings' sizes from the source. Checked on the prototype so far: the map is the
76 × 76 bytes at $6000 in the cartridge's RAM bank 4, and the tool chosen is at $00B7, 1 for roads
and 7 for industrial, as the panel orders them. The tile under the hand is $00BC (its column, the hand's x
less 56, over 8) and $00BD (its row, its y + 1 less 56, over 8): the map area's corner is at
(56, 56) on the screen and its tiles are 8 pixels. The game works that tile out only when the pad
moves the hand, so a jump onto the map lands one tile short and taps right. Still to read: the map's
scroll (`_cur_map_wnd_pos`), which corner of a building the hand marks, and the game flags
(auto-bulldoze, debug).

### Dragging, as the newer SimCities do

- **Roads, rails and power lines:** a press and drag becomes a path of tiles, the gaps between the
  mouse's samples filled tile by tile the way Micropolis's road tool connects them, and the angel
  builds each tile: a jump and A, about ten frames.
- **Zones and buildings:** a drag lays out a row or a block of them at their own size, each tested
  first with the game's own test, the cost added up before you let go.
- **Scrolling:** pushing the hand against the map's edge doesn't scroll it; the game moves the view
  with B and the pad, as its Practice says. A drag that reaches the edge scrolls the same way, a tile
  at a time, then goes on building.

### The game's windows, in windows of their own

SimCity's map overview, its graphs and its evaluation are windows you open on the NES, one at a
time, over the city. The angel can show them beside the screen instead, kept up to date, in two
ways:

- **From RAM, drawn anew.** The 10- and 100-year graphs (`_graphs`), the overview maps (land
  value, crime, pollution, population density and growth, police and fire coverage) and the
  76 × 76 city map are arrays in the game's RAM. The angel reads them and draws them itself, at
  full resolution, live, without opening anything.
- **From a capture machine.** For a window easier to capture than to compute, the page keeps a
  second Korz NES out of sight for as long as it is open. To take a window it copies the live
  machine's state into it, in place, as restoring a snapshot does (about 70K of RAM and
  registers), opens the window there with the controller, takes the frame, and loads the live
  state again for the next one, so several windows show the same moment. The capture machine's
  6502 keeps its compiled code from one capture to the next, and the game being played is never
  touched and never shows the window. The NES is deterministic, so what the capture machine shows
  is what the window would have shown.

That is Morgan Dixon and James Fogarty's Prefab
([characters/morgan-dixon](../../characters/morgan-dixon/), [characters/james-fogarty](../../characters/james-fogarty/)),
pixel-based reverse engineering of an interface to change it from outside, with the advantage that
the screen angel can read the program's memory as well as its pixels.

### Speculative simulation: grading an edit before it is made

The preview of an edit can go further than its cost. Two tangent machines run on from the same
moment, one with the edit made and one without, for months or years of game time, and the
city's own averages, which are in RAM (`_city._traf_lvl_avr`, `_poll_lvl_avr`,
`_crime_lvl_avr`, `_land_val_avr`, the score, the population, the funds), are compared. The
preview grades the edit on each, from ++++ to ----: will this reduce pollution, what will it do
to traffic. Both branches start with the same state, random seed included, so what differs
between them is the edit, and the simulation's own sensitivity to it.

**The tax rate, previewed.** A slider beside the screen, and for each rate a tangent run with
`_city._tax_rate` set to it, months, years and decades ahead. The graph window, drawn from the
game's own graphs in RAM, plots the past up to now and from now a fan of predicted futures, every
measure at once: population, the residential, commercial and industrial levels, crime, pollution,
traffic, funds. With the game paused, the player moves the slider and sees the short- and long-term
effects before choosing; the same works for the budget's funding levels, or a zone about to be laid
out.

Each of these views is a canvas, so each can be streamed: as part of a layout the player arranges,
or as a small camera of its own a remote viewer chooses ([apps/ties/GO-LIVE.md](../../apps/ties/GO-LIVE.md#panels-as-cameras)).

A game year is a few thousand frames. At the Korz NES's 16 times real speed in Node, a pair of
branches a year ahead takes seconds, in a Web Worker beside the page so the game being played
does not slow; a faster 6502 makes the look further ahead. While the player is idle, the same
machinery cycles gently through all of the game's views, the overview maps, the graphs and the
evaluation, and keeps them current beside the screen.

### Keeping the tangent's code warm

The NES bus keeps the compiler's promise: it marks each address an opcode was compiled from and
moves its count on a write there, or when a mapper write really changes the banks. A restore copies
only the bytes that changed and moves the count only if one was compiled from, or the banks
differ, so a tangent machine brought up to date keeps its compiled code.

Restoring a snapshot never touches code, since the code is in the cartridge's ROM. Bringing a
machine up to date from another live one could, so the side machine pulls instead
(`NesMachine.pull`): it reads the other machine's RAM, PPU and mapper straight across, with nothing
copied out first, writes only what differs, and moves the count only if compiled code came from a
byte that changed, or the banks did. `Tangent` pulls when a machine can and loads a snapshot when
it can't.

The compiler keeps a block for each bank an address holds (`Bus.bankAt`, which the MMC5 answers
with the 8K bank at an address). SimCity's far calls between banks used to drop and rebuild the
code they left; now they bring it back. A tangent that wants only numbers can also turn the picture
off (`ppu.draw = false`), about 10 % faster for SimCity, the city the same. The numbers are in
[BENCHMARKS.md](BENCHMARKS.md#nes).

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
