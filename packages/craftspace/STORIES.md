# Stories in CraftSpace: branching albums as adventure maps

CraftSpace can show stories that branch and merge, and be the tool for making them. This page says
what that means, and where it comes from. The album it starts from is in
[BLENDING.md](BLENDING.md#the-family-album).

## Where it comes from

At [Stupid Fun Club](https://en.wikipedia.org/wiki/Stupid_Fun_Club), Will Wright's studio, Don
Hopkins built StoryMaker, a tool for telling stories together that branch. A story was a graph of
scenes, each a captioned picture placed on a map, and a storyline was one path through it. Urban
Safari was its sandbox, stories told around real places. A storyline could go out to Facebook as
a photo album, be edited there, and come back
([the StoryMaker demo](https://www.youtube.com/watch?v=_2yEHs_WLzQ),
[notes](../../characters/will-wright/sources/don-youtube-storymaker-demo/article.md)).

Don also made a Unity3D app that showed Urban Safari's branching stories as a whole, in the
lineage of [MediaGraph](https://www.youtube.com/watch?v=2KfeHNIXYUc), his Unity app of songs on
maps connected by roads, with a pie menu on each song.

## What CraftSpace can do with it

A story in CraftSpace is a set of album pages, each a scene: a picture, a caption, and the setup of
the space at that moment. The pages are things in the space, and the story's edges are lines
between them: this led to that, this instead of that, this dreamed of that.

- **Adventure maps.** Laid out by its edges, a story is a map you can fly over, like an adventure
  game's map: the branches, the places they rejoin, the dead ends. Magnets pull the scenes by
  character, place or storyline, so you can see one person's path through everything.
- **Walking a storyline.** Click a scene to jump into its setup, and follow an edge to the next.
  Between two scenes, ECG blends one setup into the other, so moving along the story is a smooth
  flight, not a cut ([BLENDING.md](BLENDING.md)).
- **Many authors.** Storylines are paths chosen through a shared pool of scenes, so one person's
  story can branch from another's and rejoin it
  ([Family Album as Storymaker](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/family-album-as-storymaker.md)).

## The tool for making them

The same space is where stories are made and kept up: create a scene from where you are, write its
caption, draw an edge from one scene to another, curate which scenes make a storyline, edit and
reorder them, and retire the ones that no longer fit.

Other people review and comment on them, scene by scene, as the CraftSpace reviews and comments
are designed in [server/CRAFTSPACES.md](../../server/CRAFTSPACES.md). Because stories are files in
git, a change to one is a change anyone can see, discuss and take back, and a new branch of the
story can be offered like a pull request.

## Not only CraftSpace

CraftSpace is the full tool, not the only one. There will be simpler viewers and commenters too: a
page that reads an album as a slideshow, a list of scenes to comment on, a map, a printout, a
post. What CraftSpace makes is universal DNA, files that stream between all kinds of organisms and
the organelles inside them.

So the files follow the rules of [MOOLLM's soul model](https://github.com/SimHacker/moollm/blob/main/skills/soul-city/CHARACTER-ENDOSYMBIOSIS.md),
as the Machine Room's cartridges do ([organelles](../cabinet/UPCYCLING-FORMATS.md#organelles-nesting-without-flattening)):

- **Ignore what you don't understand, and never delete it.** A viewer that knows only pictures and
  captions shows those, and passes the rest along untouched, so a simple tool can't damage what a
  richer one wrote.
- **Organelles keep their own formats.** A soul in Soul City can carry organelles from many
  different games' save files: a Sim from The Sims, a city from Micropolis, a character from
  another game. Each stays in its own format inside, never flattened into one schema.
- **Importers, exporters, converters and renderers.** Tools bring things in from other formats,
  send them out, convert between them, and render them, each enriching what it passes on: a Sims
  family album becomes story pages, a story becomes a Facebook album and comes back, a scene's
  save file renders as a picture ([FILE-FORMATS.md](../cabinet/FILE-FORMATS.md)).

## Steps

1. Album pages as things in a space, with their pictures and captions.
2. Edges between pages, drawn as lines, and a layout that follows them.
3. Storylines as named paths, and magnets by character, place and storyline.
4. Following an edge as an ECG blend between the two setups.
5. Making, editing and curating scenes and edges in the space, saved as files.
6. Reviews and comments on scenes, through the CraftSpace database.
7. A simple album viewer and commenter outside CraftSpace, and importers and exporters for the
   Sims family album and other formats, keeping what they don't understand.

The other designs for CraftSpace are listed in [README.md](README.md#designs-for-what-comes-next).
