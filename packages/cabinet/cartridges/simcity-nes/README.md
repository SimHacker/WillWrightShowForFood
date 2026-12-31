# SimCity for the NES (Nintendo, prototype, 1990)

The SimCity Nintendo made for the NES and never released, as the Video Game History Foundation
recovered it, running on the Machine Room's Korz NES.

## The game

Nintendo licensed SimCity from Maxis in 1990 and made two versions at once: one for the Super
Famicom in Japan and one for the NES in the US. Will Wright flew to Kyoto for about a week to
redesign the game with Shigeru Miyamoto. The Nikkei announced both on 7 June 1990, due in the
summer of 1991.

The NES version was shown once, at the Winter Consumer Electronics Show in January 1991, and then
quietly cancelled. The Super NES version came out in 1991.

## What is different about it

It shares much with the Super NES version: the screen flow, the bank loan, Dr. Wright and many
of his messages, the seasonal palettes, the presents, and music that changes as the city grows.
Soyo Oka wrote the music; only the "Metropolis Theme" is common to both.

What only the NES has: a favorite word you are asked for, which later names your sister city;
speech samples, for the traffic helicopter and the monster; Dr. Wright in a necktie, the
American design; and a generic monster where the Super NES has Bowser. Zones are 2 × 2 tiles.
The build is unfinished, with bugs and missing pieces, and completely playable.

## The cartridge and the recovery

Two prototype cartridges surfaced in 2017, brought by their owner to a used game shop near
Seattle and then to the Portland Retro Gaming Expo. Christian Deitering bought one. The two are
byte-for-byte identical; one's label is dated 20 December 1990, the last build Nintendo's
developers in Japan sent to the US. Steve Lin of the VGHF helped pay to have it digitized, and
the VGHF published it, with the disassembly, the soundtrack and scans, on 25 December 2018.

The cartridge is Nintendo's MMC5 board: 128K of program ROM, 128K of graphics ROM, and
battery-backed RAM for saved cities. The MMC5's extended attributes give each map tile its own
colors.

## The disassembly

`disassembly/` is CaH4e3's complete, commented disassembly ("BFS edition", 2017–2018), as the
VGHF archive has it, unchanged except that his two Windows tools are left out. `ram.inc` names
the RAM, the `bank*.inc` files are the sixteen 8K banks of program code, and `nas/*.nas` are the
files his `build.bat` gives Matthew Dillon's DASM assembler, which put the banks together into the
ROM again. `doc/notes.txt` is his notes: how the game runs two threads from its NMI handler, the
power model, the cheat codes, and what was left unused.

The cabinet's own 6502 assembler and live coding tools are to read this source: change it,
reassemble it into the running machine, and play the change at once (ROADMAP.md, "Live coding
the 6502 SimCities").

## How to play

The page maps the controller to the keyboard: the arrow keys are the control pad, X is A, Z is
B, Return is Start and Right Shift is Select. A gamepad works as well. Start on the title screen
opens the menu; Practice walks through the game with Dr. Wright's messages, and A goes on to the
next. On the map the pad moves the hand, and, as Practice says, B with the pad shows the whole map.

## The screen angel

The page helps where the NES's controller is slow. On the name screens a text field takes your
typing or dictation, and the angel types it on the game's grid, putting the hand straight on each
key; you can also click the keys. A click on any button or place on the screen moves the hand
there and presses A. The right button gives a pie menu for the screen you are on: SimCity's tools
in the city, and names and favorite words to type on the name screens. Snapshots and demos record
and replay play exactly.

## Credits

- **The game:** Nintendo's developers in Japan, after Will Wright's SimCity (Maxis, 1989), with
  Will Wright and Shigeru Miyamoto; music by Soyo Oka.
- **The recovery:** the Video Game History Foundation (https://gamehistory.org/simcity/), Frank
  Cifaldi's article of 25 December 2018; Steve Lin; Christian Deitering and the cartridges'
  owner.
- **The disassembly:** CaH4e3.
- **The archive:** the Internet Archive, item simcity-nes
  (https://archive.org/details/simcity-nes).
- **The emulator:** the Korz NES, written for the Machine Room from the NESdev Wiki's
  documentation of the NES, its PPU and the MMC5.
