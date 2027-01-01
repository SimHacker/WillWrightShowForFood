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

## Three ways to move between them

- **Fade**: from one setup to another along an edge, a slider or a pull-out in the pie, the old
  magnets fading out as the new ones fade in.
- **Blend**: anywhere in the complex, a point you drag. Grab a magnet and pull it, and the solver works
  out which setups you're moving toward, as ECG does with a lip.
- **Perform**: a journal of the blend's weights over time, recorded as you play it, played back,
  taken over, and shared, like every other journal in the Machine Room.

## To music

The weights can follow music. A track's beats and bars, from its analysis (the Infinite Jukebox
already has that data), step the blend from setup to setup: on each bar a new corner, on each beat a
pulse of spin or strength, the sections of the song as regions of the complex. VitaMoo's dancers do
the same with Electropaint's bouncing sliders, and the demos in [DemoSpace](../../catalogs/demospace/README.md)
are performances of exactly this kind.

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

## Steps

1. Save the current setup as a named example, in the space's pie, and list the saved ones: an
   album page, with its picture and caption; click a page to jump back into it.
2. Fade between two setups, with a pull-out that previews live.
3. A triangle of three setups and a point to drag, with the weights as bars, from ECG's own code.
4. Setups glued into a complex of any shape, its map beside the space, and each setup's pie of its
   neighbors.
5. Record the weights as a journal, and play it back.
6. Drive the weights from a track's beats and sections.
