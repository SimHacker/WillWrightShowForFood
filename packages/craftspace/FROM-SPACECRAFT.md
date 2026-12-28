# What SpaceCraft planned, and what CraftSpace can now do with it

SpaceCraft was an explorer for the Internet Archive's book collections that Don Hopkins built
with Ben Cerveny, Aki Rodić, and Max Carlson in Unity in 2025 ([README](README.md)). 
Its design notes planned much more than books.
They planned software as items in the space: games and applications you would find among
the books, preview from a distance, and run in place, through emulators in the browser. In 2025
that was a to-do list item at priority 4. The Machine Room now runs a PDP-7, PDP-10s, an Apple ][,
a SPARCstation, Squeak and Snap! in the browser, so most of it is within reach.

This file collects the most useful ideas from SpaceCraft's notes (its `README-VISUALIZATION.md`
and `README-TODO.md`, in its own repository) and says how each fits CraftSpace and the Machine
Room.

## Software as things in the space

SpaceCraft's notes planned four ways to show software:
- **box art**;
- **icons** made from the program itself;
- **screenshots** as the item's picture;
- **live previews**: small windows of the program running, seen from a distance.

In CraftSpace a catalog entry's picture is already a screenshot from the running machine. Live
previews come next: when a thing is near enough and in focus, its picture can be its machine
running, from a snapshot. The SPARCstation, Apple ][ and PDP-7 pages already resume snapshots.

**From browsing to running and back, without losing your place.** The notes put it in four
steps: find the software in the space, preview it running at a distance, move straight into
using it, and come back to the same place in the space. In the Machine Room, opening a thing
opens its machine. The step to add is coming back: the space remembers where you were and what
was in focus, and opens there again.

## A rich cloud for the Apple ][

The Machine Room's Apple ][ (microM8) runs disk images, and its catalog lists a dozen apps so
far, among them Little Computer People, Mind Mirror, Wizardry, the Zork trilogy and Scott
Adams's adventures. The Apple ][ software that has been preserved runs to thousands of disks,
much of it collected and cracked by 4am, whose Apple II Library and Woz-A-Day collections are
on the Internet Archive.

The plan: take the most interesting few hundred, and make each a catalog entry with:
- a screenshot from the running disk, taken the way the existing entries' pictures are, by
  booting it and capturing the screen;
- keywords for magnets: genre, publisher, year, author, the Apple model it needs, and topics
  (adventure, simulation, education, programming, graphics, music);
- what boots it.

The important, interesting and popular ones get more, as Little Computer People has now:
- a guide;
- a Screen Angel that reads the screen and knows the program's moves;
- where possible, a bridge that reads the game's people and state off its disks and writes them
  back.

This is driven by Soul City, the MOOLLM world whose characters travel into games through such
bridges. The aim is bridges to all games, past and present, and the Apple ][ cloud is where
many of them start.

**The first batch** (queued, Don, 28 December 2026): ten or more important, beautiful games, such
as Bill Budge's Pinball Construction Set and Raster Blaster, the best Pac-Man and the best Space
Invaders, Hard Hat Mack, Lode Runner, Choplifter, Karateka. Then a pipeline: a tool that boots a
disk, finds its title and play screens, takes the pictures, and writes the entry, so the
thousands of preserved disks can follow.

**Cracker screens as art.** Many preserved disks boot first into the screen of the group that
cracked them, with its name, its greetings and its art. Those screens are kept and shown as part
of the history, the way Amsterdam's STRAAT museum shows graffiti: the patina of piracy.

Then a magnet for "apple2" gathers a large, colorful cloud of them. Inside that cloud, magnets
for genres, years and publishers sort them further.

Which source to start from is Don's choice. 4am's collections are already credited in the
Machine Room.

## SimCity, across versions

The notes planned a SimCity showcase:
- the versions of SimCity side by side;
- a gallery of players' cities as small dioramas;
- a timeline of city simulation.

The Machine Room has several versions running: Micropolis in the browser, SimCity HyperLook
Edition and SimCity for X11 on the SPARCstation, SimCityNet. Each is a thing, and so is each
saved city, whose picture is its map. A magnet for "simcity" pulls the versions and the cities
together, and a timeline arrangement puts them in order.

## Ways to arrange a collection

SpaceCraft's notes listed six views. Each becomes an arrangement in CraftSpace, a starting
layout that the physics then takes over from:
- **Library**: things on shelves by category, with shelf labels.
- **Timeline**: by date, with eras marked, so prolific periods show as dense stretches.
- **Network**: links drawn between related things, the layout pulled by them.
- **Map**: by place of origin.
- **Grid**: dense rows and columns, sorted by a field. CraftSpace has this.
- **Scatter**: two fields mapped to the two axes, as in a scatter plot.

These are ways to start, not modes to be stuck in. Things can be dragged out of a shelf or a
timeline, and magnets work in all of them.

## Pictures at every distance

The notes worked out how a cover stays recognizable at any size. CraftSpace keeps the idea and
will compute the small forms when a collection is built, not in the browser:
- **One color** for the farthest view: the cover's most distinctive color, favoring the
  center and downweighting near-white and near-black, so a red cover stays red.
- **Six colors** (two across, three down): each from its region of the cover, chosen as a
  peak color rather than an average, so the layout of the cover still shows.
- Both are small enough to store with the thing's metadata (4 and 16 characters of base64), so
  something shows the moment the collection loads, before any picture arrives.
- Then larger pictures as you come closer, loaded for what is in view first.

Today CraftSpace computes one average color in the browser from the loaded picture.

## Many screens and many hands

The notes' plans for several screens and several people, as CraftSpace will do them:
- **Tabs kept in step on one computer**, by the browser's BroadcastChannel, with no server:
  one tab on the big screen, others as control panels.
- **Views with roles**: one screen for moving around, one for the thing in focus, one for its
  metadata.
- **Phones and tablets joining by QR code**, through the Machine Room's rooms server. A phone can
  show a thing for its owner to read on their own: a book's pages, a program's guide.
- **Tilting** the phone to steer, which is built ([world.ts](src/world.ts)).

And for playing software together:
- **Shared controls**: different people drive different parts of a program, and spectators
  watch.
- **Saved points and forks**: keep an interesting moment and branch from it. In the Machine Room
  that is a snapshot, and a snapshot's branches are its history
  ([KEEP-AND-SHARE.md](../cabinet/KEEP-AND-SHARE.md)).
- **Time travel**: going back through a program's run to see how it got there.

## For teaching

The notes planned assignments set inside a collection, and students gathering their sources
into it. In CraftSpace an assignment is an arrangement with magnets already placed, and a
student's collection is their own saved arrangement, kept in their account or their GitHub repo.

↑ [README](README.md)
