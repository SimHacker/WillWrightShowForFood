# CraftSpace as a map

CraftSpace lays out a collection as things on a plane you pan and zoom, with avatars that land on
things and hop between them. A map is the same space with three more ideas: places joined by
exits, a way of going that follows the exits, and two places that matter at once, where the game
says you are and where you are looking. This document is for whoever builds or configures one.

The first map is Zork's, from the rooms and exits already extracted from its source
(`packages/cabinet/ZORK-MAP.md`), as a second way of drawing Zork Map beside the hand-drawn one.
The same space is meant for maps made as you go: Adventure, Scott Adams's games, Haunt, a MUD, or
the pages of HyperTIES followed in the IBM PC.

## The pieces

- **Rooms are things.** Each place is a thing, with its name as its title, its region and the like
  as facets, and its picture if it has one.
- **Exits are links.** A thing's links with `rel: "exit"` go to other things in the same space:
  `url` is the room's id, `title` the way (north, up, in). A door or a flag is a facet of the link.
- **Places to come home to.** A map's things start where its layout puts them, with no magnets,
  and the world's spring home pulls each back to its place, so the map reads like a map and the
  physics still plays: Shake, Explode and Fizz throw the rooms about, and they come back. Pin a
  room to hold it still. Magnets can still be added, to pull out every room with a lamp in it.
- **Exits drawn.** Lines from room to room, under the rooms: plain, dashed through a door, dotted
  where a flag decides; an arrow on a way that does not come back.

## Two kinds of link

- **Room to room.** The simple graph: a link joins two rooms, with no direction, and its line runs
  center to center. It can carry a word, like xyzzy, that is what takes you along it. This is
  the first kind, and what Zork's map draws now.
- **Exits with sides.** An exit leaves one room by a side (north, up, in) and enters the other by
  a side of its own. The two needn't be opposite: in Adventure's twisty little passages, north
  can lead somewhere whose way back is east, or no way back at all. A side can have more than one
  exit. The line leaves and enters by those sides, as Zork Map's drawing does now.

## Making links by hand

- **Kissing rooms.** Drag a room until it touches another, and they are joined; do it again, and
  they are parted. It is the gesture of Dreamscape, MediaGraph and iLoci, for the simple graph.
- **Moving a room with sides.** When a room is dragged across the map, its exits switch sides to
  stay opposite the room they lead to where they can. Where the side it would take is used, the
  exit shares it, since a side can hold several. Exits whose sides were chosen by the game, or by
  hand, keep them.

## Going around

- **The room pie.** A click on a room gives its exits as a pie menu, each exit in its own direction:
  north at the top, east on the right, up and down and in and out in the slots left over. Choosing
  one sends your avatar along it, as a hop. The room's ordinary pie (size, open, kick) is one item
  of it.
- **Flying ahead.** Your avatar goes where you send it, whatever the game is doing: through exits by
  the room pie, to any room by a click, or anywhere by panning and zooming. Nothing here moves the
  game.
- **Where you are in the game.** A second avatar, in its own color, stands where the game says you
  are and moves when you move in the game. "Where you are" in the bar, or in any room's pie, sends
  your avatar and the camera back to it. While your avatar stands with it, it follows it.

## Help in the rooms

A room can carry help for what happens there, and a room's pie can offer it: a hint, the move
itself as a button ("Kill the troll with the sword", which types it), or the walkthrough's next
step. Help comes in kinds, each switched on or off by the player, so it can be taken a little at a
time:

- **Hints:** a nudge, in words that don't give the answer away.
- **Answers:** what to do, said plainly.
- **Moves:** buttons that do it, typed into the game.
- **The map ahead:** the fog lifted, a room or a region at a time.
- **Where things are:** treasures, the thief, the light.

A level sets them all at once, from none to everything, and each kind has its own switch beside
it. A room's help can also ask first: "Do you want a hint?" Help for Zork is kept with the map,
keyed by the game's room and thing IDs (zork/map.yml), so it never repeats what the source knows.

## Fog

What shows can follow what has been seen: rooms you have been in, and exits you have not tried as
stubs, as Zork Map draws them now. A switch shows everything.

## Configuration

All of it is one `map` option on the space, so the same view serves every map:

```js
map: {
  exits: (thing) => [{ way: 'north', to: 'KITCH', kind: 'door' }],  // the exits, from the links by default
  here: 'WHOUS',            // where the game says you are, or null
  hereName: 'you, in Zork', // what its avatar is called
  compass: true,            // the room pie puts each exit in its direction
  seen: (id) => true,       // fog: which rooms show
  follow: true              // your avatar follows the game's while they stand together
}
```

A collection that is a map sets its things' positions in its arrangement, and the spring home in
its world.

## Maps made as you go

A map can start empty and grow. Each time the game shows a room the map does not have, a room is
added where the move that led there points from the last one. Each move adds the exit it took, and
the way back when the game shows one. The screen angel or the game's memory says what the room is:

- **Zork, on the PDP-10:** its memory, as now, so its map needs no growing; it is whole from the
  source.
- **Adventure, Scott Adams, Haunt:** the room's description as the game prints it, read off the
  screen by the angel, and the direction typed.
- **A MUD:** the room's title line, and the exits line many MUDs print.
- **HyperTIES on the PC:** each article is a room, its title read from the screen, and each link
  followed is an exit, named by the link's words.

A grown map is kept like an arrangement, and can be saved, shared and merged.

## Steps

1. The `map` option: exits drawn, the room pie, the game's avatar, Where you are.
2. Zork's map as a collection, from the extracted rooms and exits and Zork Map's layout, with fog
   from the rooms seen; Zork Map offers it beside the drawing.
3. Kissing rooms, for the simple graph: join and part by touching.
4. Exits with sides: drawn by side, and kept opposite as rooms are moved.
5. Help in the rooms, by kind and by level, starting with Zork.
6. Maps made as you go, for one game first (Adventure), then HyperTIES on the PC.
