# Zork's map, and what else to draw from it

The map is on [Zork's page](https://hyperties.org/machine/games/zork/): bring out **Zork Map** from
Places. It draws the rooms you have been in as you play, says where you are, and shows each door and
flag as it is in Zork's memory now. A room is drawn bright while it is lit and darker
while it is not, by the game's own rule (`LIT?` in `LCF; UTIL`): its own light, or something switched on
in it or in your hands. Turn the lamp off and the room you are in goes dark on the map. In your own room, its ways are buttons that type the direction to
Zork. What else reads Zork is in [PDP10.md](PDP10.md), "Lisp, MDL and Zork, read out of core".

## Three layers, joined by the game's own IDs

1. **The game's definition**, `src/zork/dungeon.ts`, extracted from the MDL source (`LCF; DUNG`) by
   `scripts/zork-rooms.mjs`: 196 rooms, 254 things and 588 exits, of which 116 ask a flag, 27 are
   doors and 49 are only an answer. Generated, never edited. The script reads the MDL and carries out
   the source's own constructors, so it has what the game has: the points come to 616, the number
   Zork gives as its maximum, counting 10 for `LIGHT-SHAFT` in `ACT2`'s code.
2. **What people add**, `zork/map.yml`, keyed by the game's own names: a room's place where the
   worked-out one reads badly, each region's name and colour, each flag's meaning in plain words, and
   notes. It never repeats anything layer 1 knows.
3. **The game being played**, `zorkState`, read out of core: where you are, what is open, who is
   where.

Core alone can't give the whole map: a page Zork has not used is not in core. It does check the
extraction: `zork-rooms.mjs --core dump.f64` compares every room wholly in core with layer 1. After a
long walk that was 112 rooms, and none differed.

## Discovery

`RSEENBIT` says which rooms you have been in, so the map draws itself as you play: rooms seen in
full, exits you have not tried as stubs, nothing else. A switch shows everything. Annotations follow
the same rule, so a note never gives away a room you have not found.

## Positions

`scripts/zork-layout.mjs` works out a first place for every room from the exits, and writes
`src/zork/layout.ts`. Zork's passages bend: west out of one room is often north back again, and the
mazes contradict themselves, so about half the compass exits can go the way they say. Each passage is
drawn leaving by one way and arriving by the other, so the bend shows.

To move a room, tick **Move rooms** and drag it. The move stays in your browser. **Copy the moves**
gives the lines for `map.yml`. The White House was placed by hand. If the layout is worked out again,
look at the hand-placed rooms again too: their neighbours will have moved.

Steven Roy's hand-drawn Dungeon Map (1979, redrawn January 1981; `its/doc/zork-map.jpg`) is a guide
to the regions. Ask before showing it.

## What else is in there

- **The parser.** `LEXV`, `PRSVEC` and `ORPHANS`: the words it heard, the verb and objects it chose,
  and what it is still waiting to be told. The syntaxes say what each verb will accept.
- **Timers.** The `CEVENT`s: lantern, matches, thief, cure, with turns left.
- **Fights.** The outcome tables (`DEF1-RES` and the rest) and each weapon's messages: real odds.
- **Score.** `FIND` and `TAKE` values on things, `RVAL` on rooms: where 616 points are.
- **Flags.** Each puzzle's flag, which exits ask it, and which routine sets it. A flag that copies a
  fact is a chance for a troll-flag bug.
- **Code.** Each room's and thing's routine beside its source, lit when it runs.
- **The endgame's quiz**, `QVEC`.
- **The program itself.** MDL's types, pages coming into core, and the garbage collector moving
  things.

## Next

1. The parser, turn by turn.
2. Timers and fight odds.
3. Flags on the map: what each one opens, and which routine sets it.

`src/zork/zork-map.test.ts` checks the data, and `apps/ties/scripts/zork-map-check.mjs` walks to the
Troll Room in a browser and compares the rooms drawn with the rooms walked through.
