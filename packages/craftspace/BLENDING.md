# Blending magnet setups with ECG, to music

A plan (Don, 1 January 2027). CraftSpace arranges things with magnets, and a space can have
several interesting setups: the stages of a story, the people, the features, a swirl, a crystal.
ECG, Tom Ngo's Embedded Constraint Graphics ([packages/ecg](../ecg/README.md)), blends example
configurations and lets you drag the result. Put the two together, and a space moves between its
setups smoothly, under your hand or in time to music.

## A setup is a configuration

A setup is a vector of numbers, the same kind of thing an ECG example is:

- for every magnet that appears in any setup: its position, strength, reach, spin, swirl, orbitals,
  hole, pickiness, and an opacity, 0 where the setup doesn't have it;
- the world's settings: gravity, swirl, fizz, wind, friction, center pull, the sizes;
- the camera: where it looks and how close.

Setups with different magnets are made comparable the way
[VIEW-BLENDING.md](../ecg/VIEW-BLENDING.md) makes views with different windows comparable: every
magnet gets a slot, and blending fades a magnet in or out as its weight changes. A magnet at
opacity 0 pulls nothing; as it fades in it pulls harder, so one set of magnets lets go of the
things while the next takes them, and the flocks stream from one arrangement to the other.

## A complex you navigate, of any shape

Not a tour of setups one after another: a simplicial complex, glued in whatever shape suits the
space, that you move around in. Setups are its corners; a triangle of three is a zone where any
blend of them is a setup too; zones glue along shared edges and faces, as ECG's lessons do
(*Gluing Triangles Together*, *A Fork in the Complex*). So the shape can be anything:

- a **chain**, for a story in order (AtkinsonSpace's stages);
- a **loop**, coming round to where it began (the seasons, a song's verse and chorus);
- a **fork**, where one setup leads to several (the people, the features, the programs);
- a **star**, one hub setup glued to many (everything, then each magnet alone);
- a **lattice** or a **tetrahedron**, where two or three things vary at once (strength by spin by
  swirl).

Moving around it is the same as moving around the space: drag a magnet and the state walks toward
the setups that put it there, across zones without a bump; a setup's pie lists its neighbors in the
complex, each in its direction, as a room's pie lists its exits on a map; and the complex itself can
be drawn as a small map beside the space, the current state a dot you drag.

## A pie menu is a complex

A pie menu is already a simplicial complex. Each slice is a triangle: its point at the center of
the pie, and its two outer corners on the edges it shares with the slices beside it. The slices are
glued along those edges all the way around. So a pull-out slides down a triangle, away from the
center, and spinning around the pie walks from one slice's room into the next.

So a pie can be the control for a whole set of blend targets:

- **The center is neutral:** the setup you start from.
- **Each corner between two slices is a target:** a page of the family album, a saved setup with as
  many dimensions as it has numbers. Pointing into a slice blends between the two pages at its
  corners, and further out is further from neutral.
- **Any number of slices:** a pie with eight corners blends eight pages. Add a page to the album and
  the pie can grow a slice for it.
- **More pages than fit:** a spiral, like a DNA helix, you spin through eight at a time. Don's NeWS
  1.1 pie menus scrolled a long list of items this way, eight at once, around and around.

The same pie that chooses a command also steers a blend, with the menu's directions as the map of the
complex ([the pie menu library](https://github.com/SimHacker/MicropolisCore/tree/main/packages/pie)).

## Four ways to move between them

- **Fade**: from one setup to another along an edge, a slider or a pull-out in the pie, the old
  magnets fading out as the new ones fade in.
- **Blend**: anywhere in the complex, a point you drag. Grab a magnet and pull it, and the solver works
  out which setups you're moving toward, as ECG does with a lip.
- **Push a setting**: drag any one control, a magnet's strength or spin, the ambient light, the
  music's tempo, and the solver finds the smallest change in the weights that gets that one value
  where you're pulling it. Everything else comes along, moving the way the examples say it goes
  together with that value. This is ECG's inverse direction, the same solver that moves a whole
  face when you drag one corner of the mouth
  ([More Examples Than You Need](https://hyperties.org/read/ecg/more-examples-than-you-need/)).
  Pin other controls to hold them while you push
  ([More Handles Than You Can Satisfy](https://hyperties.org/read/ecg/more-handles-than-you-can-satisfy/)).
  Where no blend of the examples can reach the value, the slider stops at the wall, as the point
  does at a triangle's edge, and says why; a setting that is the same in every example can't move
  at all, and shows that it can't.
- **Perform**: a journal of the blend's weights over time, recorded as you play it, played back,
  taken over, and shared, like every other journal in the Machine Room.

## To music

The weights can follow music. A track's beats and bars, from its analysis (the Infinite Jukebox
already has that data), step the blend from setup to setup: on each bar a new corner, on each beat a
pulse of spin or strength, the sections of the song as regions of the complex. VitaMoo's dancers do
the same with Electropaint's bouncing sliders, and the demos in [DemoSpace](../../catalogs/demospace/README.md)
are performances of exactly this kind.

## A performance in stages

A performance space can be built as a series of scenes, each on its own stage. A stage is a small
complex: a neutral setup where the performer enters, a handful of blend targets to dance between,
and a spectacular climax to end on. From the climax a linear hall leads out, a single edge like the
bridge between two songs, to the entry point of the next stage.

The hall carries the music too. Walking it blends the music machine's settings and the Infinite
Jukebox's from one stage's song to the next
([MicropolisCore/packages/jukebox](https://github.com/SimHacker/MicropolisCore/tree/main/packages/jukebox)),
so the bridge between songs is a place you move through. The magnets change along it as well:
one stage's set of magnets fades out as you walk, letting go of the things, and the next stage's set
fades in and takes them ([above](#a-setup-is-a-configuration)), so the things stream from one
arrangement into the next.

So the shape of the whole complex is the shape of the show: rooms to play in, joined by corridors
you pass through. A performer improvises inside each stage, to the music
([above](#to-music)), and the halls keep the show moving in order. Recorded, the performance is a
journal that can be scrubbed and taken over at any point ([below](#scrubbing-a-simulation)), and
the stages can be laid out as a map of the show ([MAPS.md](MAPS.md)).

The performer's controls exist already, in the ECG demos. Each stage's complex is drawn flat as a
map of polygons that the performer drags in directly: inside a triangle the pointer's position is
the blend, a drag across a shared edge goes into the next zone, and a fork becomes pages to choose
between ([packages/ecg/src/map.ts](../ecg/src/map.ts)). Push on the picture itself, or push on the
map: both are control surfaces ([Toward a blend you can push](https://hyperties.org/read/ecg/toward-a-blend-you-can-push/)).

## The family album

While you browse a space, CraftSpace can keep a family album of your visit, the way players of
The Sims did of their families: a page for each snapshot, with a picture of the screen and a
caption you write under it.

A snapshot is more than a picture. It holds the whole setup at that moment: every magnet and its
settings, where the things are, the camera, and the rest of the interface, such as which panels
are open and what is chosen. Click a page and the space jumps back into that moment, and you can
carry on from there.

The album's pages are setups, so they are ECG examples too. Drag between the pages of an album and
the space blends between the moments they hold. An album can be read as a tour from page to page,
or its pages glued into a complex to push through. Albums are files: they can be shared, read by
another person's CraftSpace, and made into new ones, as The Sims Exchange shared them
([Family Album as Storymaker](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/family-album-as-storymaker.md)).

Albums that branch and merge, shown as adventure maps and made in the space itself, are in
[STORIES.md](STORIES.md).

## Scrubbing a simulation

What gets recorded is not a video but an event script: the weights of the blend over time, and
every change to a magnet's settings. Played back, it drives the space's simulation, and the
simulation is not deterministic: the things are pulled by the same magnets in the same order, but
they flock their own way each time. So a playback is a performance, not a copy, the way the Machine
Room's journals replay a session's inputs into a running machine
([tangent runs](../cabinet/KORZ-NES.md), [keep and share](../cabinet/KEEP-AND-SHARE.md)).

That makes it easy, and fun, to scrub. Drag back and forth along the journal and the magnets follow,
and the things stream after them. In a complex of many dimensions, scrubbing is flying: the journal is
a path through the complex, and you can leave it at any point and push off in another direction
([A Triangle of Pictures](https://hyperties.org/read/ecg/a-triangle-of-pictures/),
[Gluing Triangles Together](https://hyperties.org/read/ecg/gluing-triangles-together/)).

So you can scrub simulations the way a DJ scrubs records. Two journals on two decks: scratch one
back and forth, play it backwards, speed it up or slow it down, and crossfade from one to the other,
the crossfader being one more blend weight. Backwards means the journal's weights and magnet changes
run in reverse; the things are pulled back along the way they came, and flock their own way as they
go, so even a rewind is a new performance. The beats of the music can keep the two decks in step
([to music](#to-music)).

## Escape rooms in state space

A complex can be a maze. Glue its regions together through single vertices, like beads on a string,
and each region is a room of possible setups, with one way out: the one point it shares with the
next. To get through, you have to find it.

That is the String of Beads, one of the caves of [Hunt the Wumpus](https://en.wikipedia.org/wiki/Hunt_the_Wumpus):
Gregory Yob's game of 1973 began on a dodecahedron, and his Wumpus II offered other shapes of cave to
get lost in. In state space, a cave can have any topology: a ring, a Möbius strip, a tree, rooms
joined only at a corner ([A Fork in the Complex](https://hyperties.org/read/ecg/a-fork-in-the-complex/)).

So a space of magnet setups can be an escape room game, like the ones planned for
[HackSpace](../../catalogs/hackspace/README.md), where the puzzle is finding your way through a maze of
states. The wumpus has friends waiting in [Mixing Up Adventures](../../repo-shows/mixing-up-adventures/README.md),
where Hunt the Wumpus, the grue and the troll share one graph.

All of this links together: blending ([ECG](https://hyperties.org/read/ecg/embedded-constraint-graphics/)
and [BlendSpace](https://hyperties.org/machine/applications/blendspace/)), stories that branch
([STORIES.md](STORIES.md)), light ([LIGHT.md](LIGHT.md)), street signs at the edge of the screen
([SIGNS.md](SIGNS.md)), and magnets with spikes and links ([SPIKES.md](SPIKES.md)).

## Steps

1. Save the current setup as a named example, in the space's pie, and list the saved ones: an
   album page, with its picture and caption; click a page to jump back into it. [built, 2 January
   2027: the Album panel, `apps/ties/src/lib/craftspace/album.js`; pages kept in the browser, and
   saved and opened as files]
2. Fade between two setups, with a pull-out that previews live.
3. A triangle of three setups and a point to drag, with the weights as bars, from ECG's own code.
4. Setups glued into a complex of any shape, its map beside the space, and each setup's pie of its
   neighbors.
5. Record the weights as a journal, and play it back.
6. Drive the weights from a track's beats and sections.
7. Scrub a journal back and forth, and leave it to push off in another direction.
8. Complexes glued at single vertices, as mazes to escape.
