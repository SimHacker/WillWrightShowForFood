# Squeak in the Machine Room

SqueakJS is Vanessa Freudenberg's Squeak virtual machine, written in plain JavaScript. It runs the
Smalltalk images people made from 1996 to now, unchanged, in this page: Squeak itself, Etoys,
Scratch 1.4, Cuis and Pharo. Each is a whole world of objects, saved as it was and running again.

## Opening a world

The **Worlds** panel lists every world here, with its year and a line on what it is. Press one and
it starts in this page, in a fresh VM, from the image as it was released. The catalog has an entry
for each too.

| World | What to try first |
|---|---|
| Squeak 1.13 (1996) | the world menu (click the background); open a Browser and read any class, all of it Smalltalk |
| Squeak 2.8 (2000) | the world menu's "open..." and "appearance..."; the Morphic demos and the 3D Wonderland if it is there |
| Squeak 3.8, 3.9 | Morphic halos (the halo button on an object); the tools flap at the side |
| Squeak 4.5 to 6.1 | the docking bar at the top: Tools, Apps, Help; a Workspace to type and run Smalltalk |
| Etoys | paint a car, drag out its viewer, and drop "forward by" and "turn by" tiles into a script |
| Scratch 1.4 | drag motion and pen blocks onto the cat, press the green flag |
| Cuis, Pharo | the world menu, a Browser, a Workspace |

## The mouse

Smalltalk names its three buttons by color: **red** selects and moves, **yellow** opens the menu of
what is under it, **blue** opens an object's halo or window menu. SqueakJS gives red to the left
button, yellow to the middle button or to Alt-click (Command-click on a Mac), and blue to the
right button. In the older worlds, Squeak 1.13 to 3.9, it swaps yellow and blue, as those images
expect, so there the right button opens the menu.

## Talking to Smalltalk

In a Workspace, type an expression, select it and use **do it** (Command-D on a Mac, Alt-D
elsewhere) to run it or **print it** (Command-P, Alt-P) to see the answer: `3 + 4`, `100 factorial`,
`Smalltalk allClasses size`, `Object browse`.

## Snapshots

A snapshot saves the whole world, every object in it, as it is that moment, while it runs; loaded
again, it carries on from there. Squeak has always worked this way: its image is a snapshot. The
**Snapshots** panel keeps them in this browser. Saving from Squeak's own menu ("save") also works,
into the image's files.

## Inside the VM

The **Internals** panel shows the VM working, once a second: the objects in old space and their
bytes, the new objects made since the last collection, how many full and partial garbage
collections there have been and how long they took, the bytecodes executed and messages sent, and
whether the JIT is on. It can run a full or a partial collection, count the methods the JIT has
turned into JavaScript, and print the active process's stack.

SqueakJS's design shows here. Squeak's objects are JavaScript objects: a new object lives in the
browser's own heap, and the browser's collector frees it if nothing keeps it; only a collection
makes the survivors "old", in Squeak's own object memory, where the mark and sweep runs. Her JIT
turns Smalltalk methods into JavaScript, which the browser's JIT then compiles to machine code.

## Files

The **Files** panel shows the files the image sees, kept in this browser: list them, download one,
or put files in from your computer for the image's FileList to open.

## More

- [SqueakJS](https://github.com/codefrau/SqueakJS) and [squeak.js.org](https://squeak.js.org/)
- [The SqueakJS paper](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/vanessa-freudenberg/sources/Freudenberg-2014-SqueakJS-memorial-edition.pdf) (2014)
- [The Smalltalk Zoo](https://smalltalkzoo.computerhistory.org/), curated by Dan Ingalls: Smalltalk-72, -78 and -80 in the browser
- [squeak.org](https://squeak.org/)
- [Vanessa Freudenberg](https://github.com/SimHacker/WillWrightShowForFood/tree/main/characters/vanessa-freudenberg) in the Machine Room's people
