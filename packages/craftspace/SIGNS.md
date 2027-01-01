# Street signs: links off the edge of the screen as a pie menu

When you zoom into one thing in CraftSpace, its neighbors are off the screen, but the links to them
still run out past the edges. Where each line meets the edge of the screen there's plenty of room for
a label, like a street sign saying where that road goes. This is how
[MediaGraph](https://www.youtube.com/watch?v=2KfeHNIXYUc) showed its songs and the roads between
them. None of this is built yet; links themselves are in [SPIKES.md](SPIKES.md).

## A pie menu that follows your direction

The signs around the edge are a pie menu: each link is a slice in the direction it goes. CraftSpace
tracks the pointer from the center of the thing you're in. The road in the direction you're moving
lights up, and its sign at the edge grows, and unfurls its description below it, getting bigger as
you come closer. Keep going and you follow the road to the next thing.

It's a more dynamic, directional form of pie menu: the direction is the choice, as in any pie menu,
but the slices are where the roads really go, and what you see of each grows as you lean toward it
([@hyperties/pie](https://github.com/SimHacker/MicropolisCore/tree/main/packages/pie)).

## Keeping the signs apart

When many links go in the same direction, their signs would pile up. So they are spread out along
the edge, far enough apart to read, in their order around the circle, clockwise. A sign may sit a
little away from where its line really meets the edge, with a short bend in the line to it.

## The keyboard

The same order is the keyboard's. Keys step through the exits clockwise or counterclockwise, list
them, choose one and go, and step between things and their exits the way a text adventure lists a
room's exits. It's also how a screen reader can name them.

## Steps

1. Links drawn to the screen's edge, with a sign where each meets it.
2. The pointer's direction from the center lighting a road, its sign growing and its description
   unfurling with distance.
3. Signs spread apart in clockwise order when they crowd.
4. Keys to list, step through and follow exits, and the names for a screen reader.

The other designs for CraftSpace are listed in [README.md](README.md#designs-for-what-comes-next).
