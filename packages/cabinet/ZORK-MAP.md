# Zork's map, and what else to draw from it

Designed, not built. What reads Zork now is in [PDP10.md](PDP10.md), "Zork and MDL, read out of core".

## Three layers, joined by the game's own IDs

1. **The game's definition**, extracted from the MDL source (`LCF; DUNG`): every room, exit, thing,
   verb and timer as typed objects. Generated, never edited. The source names about 196 rooms,
   64 conditional exits, 12 doors and 39 exits that are only an answer.
2. **What people add**, `zork/map.yml`, keyed by room ID (`WHOUS`, `MTROL`): position, floor,
   region, how a passage bends, an icon, a note, a link to the source line. It never repeats
   anything layer 1 knows.
3. **The game being played**, `zorkState`, read out of core: where you are, what is open, who is
   where.

Core alone can't give the whole map: a page Zork has not used is not in core (113 rooms on reaching
the Troll Room). It can check the extraction: any room in core must match layer 1.

## Discovery

`RSEENBIT` says which rooms you have been in, so the map draws itself as you play: rooms seen in
full, exits you have not tried as stubs, nothing else. A switch shows everything. Annotations follow
the same rule, so a note never gives away a room you have not found.

## Positions

Exits give a first layout: north is up, UP and DOWN change floor. Zork's passages bend, so it will be
wrong in places, and those places are worth marking. A person drags rooms from there. Steven Roy's
hand-drawn Dungeon Map (1979, redrawn January 1981; `its/doc/zork-map.jpg`) is a guide to the
regions. Ask before showing it.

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

## Order of work

1. Extract layer 1 from the source, checked against core.
2. The map with automatic positions, discovery, and dragging saved to `map.yml`.
3. The parser, turn by turn.
4. Timers and fight odds.
5. Flags on the map: what each one opens, and who sets it.
