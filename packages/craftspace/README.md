# HyperTIES CraftSpace: explore any collection of things as a space [designed]

CraftSpace shows a collection as a space you move through. Every object is a picture, and
thousands of them are on the screen at once. Searches act like magnets: each one pulls the
objects that match it, and makes them bigger the better they match. People steer from their
phones, several at once, on one big screen or several. CraftSpace works on any collection: its
first is the Machine Room's own catalog and snapshots on hyperties.org.

It is part of HyperTIES ([hyperties.org](https://hyperties.org)), one of the ways HyperTIES maps
what it holds. The Machine Room's catalog is the first collection; the next are Don Hopkins's own
articles, design documents and software in these repositories, so the whole body of work can be
browsed as one space, a webtop, the way gwern.net makes one site of a writer's essays and notes.

CraftSpace is a fresh start on the interface of SpaceCraft. Don Hopkins built SpaceCraft with
Ben Cerveny, in Unity, for exploring the Internet Archive's book collections. CraftSpace keeps
that interface and drops the rest: its back end, its Unity build, and its one kind of
collection.

## What SpaceCraft did

SpaceCraft was a Unity WebGL application on a web page. Don's UnityJS bridge joined its C# to
JavaScript, and Supabase carried messages between the big screen and the phones. These are
the parts of its interface CraftSpace keeps.

**The collection on the screen.** Book covers laid out in a grid, in a space the camera pans
over and zooms into. Each cover had several sizes:
- one pixel of its average color from far away;
- six pixels (2×3), a fingerprint you can still recognize, a little closer;
- tiles from a texture atlas;
- the whole cover close up.

That is how thousands of covers stayed recognizable at once.

**Highlight and selection.** Each person had their own highlight. They moved it by swiping
north, south, east or west on their phone, and tapped to select. A selected item rose above
the rest. A tap also gave the item a push, so it bounced.

**Magnets.** A magnet is a search expression, scored against each item's title, creator,
subjects and description, by exact match or fuzzy match (Levenshtein distance). The score
sets two things: how big the item is (the best matches become mountains, the poor ones
pebbles) and how hard the magnet pulls it. A physics simulation does the rest: small items
roll into the valleys between the big ones, and related items gather.

Each magnet has parameters:
- strength, radius and softness;
- a hole at its center, which pushes items out;
- an orbit, which sends items around the magnet;
- ejection and deflection, which throw items off the orbit;
- the range of scores it acts on.

Several magnets act at once, and people move them around from their phones.

**Tilting.** Each phone could tilt the world. Their tilts together set the direction of
gravity, so a group of people tilting their phones rolled the books together.

**Four modes**: magnets, selection, manual and attract (a demo that runs by itself when no
one is driving).

**The phone controller.** You join by scanning a QR code on the big screen. The controller
has five tabs:
- **Select**: a joystick and swipes, with the highlighted item's cover and title;
- **Arrange**: the magnets, and an editor for each one;
- **View**: the camera;
- **Inspect**: the selected item's metadata;
- **About**.

When several big screens are running, the phone lists them and you pick one.

**Sheets generated from the parameters.** Each magnet parameter in the C# was marked with
its category, description, unit, range and default. The phone generated its editors from
those markings. That is the same idea as HyperLook's property sheets, and CraftSpace keeps
it: a generated sheet for everything, and a hand-made sheet wherever someone writes one
([FIXES-AND-PLANS.md](../cabinet/sparcstation/news-workstation/hyperlook-funtime/FIXES-AND-PLANS.md)).

**Several screens.** SpaceCraft was designed for installations: a wall of screens, screens
around the room, a table with screens above it. Each screen has a role, and items move
between screens.

## What CraftSpace changes

- **The browser instead of Unity.** CraftSpace is a web component with no build of its own to
  load. It is a Svelte component for Machine Room pages and other apps, and a page of its own.
  It draws with WebGL, as instanced quads with texture atlases. The physics is a small force
  simulation of its own, not a game engine's rigid bodies, so it gives the same result on
  every screen given the same inputs.
- **hyperties.org instead of Supabase.**
  - **Accounts** are hyperties.org's ([KEEP-AND-SHARE.md](../cabinet/KEEP-AND-SHARE.md)).
  - **Messages** go between the screens and the phones over WebRTC, set up by the rooms server
    the Machine Room already uses ([VIRTUAL-NETWORK.md](../cabinet/VIRTUAL-NETWORK.md)). A
    room's members are its presence. The screen holds the state, and the phones send what
    people want done.
  - **The QR code is the room's join link**, the same one-click invitation the Machine Room
    uses.
- **Videos play where they are.** A thing with a `video` shows its still from far away; zoom
  in until it fills enough of the screen and the video plays in its place, over the canvas, so
  CatSpace's cat videos are watched inside the space [designed].
- **Any collection, through adapters.** A collection is a list of objects. Each object has an
  id, a title, one or more pictures, facets (tags), text to search, dates, links, and what it
  opens. A source adapter turns some store into that list. Importing from the Internet Archive
  is one adapter among many, not the core of the system. SpaceCraft's pipeline from the
  Internet Archive to its books catalog isn't carried over.
- **`titan://craftspace/`.** Like Micropolis, a running CraftSpace answers on the Machine
  Room's network: the collection, the magnets, the selection and its commands. So Snap!, a
  HyperLook stack on the SPARCstation, or an agent can drive it
  ([TINY-TITAN.md](../cabinet/TINY-TITAN.md)).

## The first collection: the Machine Room

The first source adapter reads what hyperties.org already has:
- **The catalog** ([@wwsff/catalog](../catalog/README.md)): every entry, with its picture
  (often a snapshot's screen), its tags (machine, system, language, year, who made it), its
  folders, and what it runs. Facets give the magnets something to score against beyond the
  text. Opening an entry opens the machine.
- **The snapshots**: the SPARCstation snapshots and disks, each with a picture and a SHA-1.
  After those come the snapshots people save
  ([KEEP-AND-SHARE.md](../cabinet/KEEP-AND-SHARE.md#3-snapshots-in-three-tiers)).
- **The people** (`characters/`), the guides, and the Repo Shows.

With all of the Machine Room in the space, a magnet for "pie menus" pulls in the programs,
the people and the papers together. A magnet for "1972" pulls PIXIE, the PDP-7 and Smalltalk-72.

**In the catalog itself.** CraftSpace is one of the Machine Room's own programs, an app on its
"browser" operating system, the one for programs that run natively in the web page. It also
serves the Machine Room's catalog. When you select a folder in the catalog, the panel on the
right shows the folder's description and its picked examples, as it does now, and below them
every entry in the folder as a CraftSpace, arranged by magnets. The arrangement starts from a
saved snapshot of a CraftSpace, so each folder opens the way it was last curated, and anyone
can rearrange it and save their own. So the Machine Room uses one of its own machines as its
catalog.

**Any arrangement, many ways to arrange.** A CraftSpace starts from any arrangement: a
snapshot, a grid, a timeline, positions from a map. Magnets are one way to arrange things;
others come after them:
- dragging things by hand;
- pinning things in place;
- grouping by a facet, such as by machine or by decade;
- laying out along a road between related things;
- rooms joined by doors.

Every arrangement is a snapshot, saved in the three tiers like any other.

**Where it comes from.** CraftSpace is where several of Don Hopkins's earlier projects meet:
- **DreamScape** (1995): a ScriptX demo shown at Apple's WWDC. Rooms in a map, connected by
  "kissing" them together, filled with objects that have behaviors.
- **iLoci** (2008–09): the method of loci on the iPhone. You remember things by placing them
  in rooms of an imagined building, with rooms joined by kissing them together and pie menus
  to get around.
- **MediaGraph** (2010–13): songs placed on maps and connected by roads, built in Unity at
  the Stupid Fun Club. It has per-song pie menus and flick gestures to fly from song to song.
- **Memory palaces**: places built to hold and recall knowledge, which MOOLLM's adventures
  build out of directories
  ([Pie Menu Memory Palaces](https://github.com/SimHacker/moollm/blob/main/designs/pie-stack-views/PIE-MENU-MEMORY-PALACES.md)).
- **Adventure map editors**: rooms placed on a map and joined by exits, as in a text
  adventure, edited by direct manipulation.

The videos and write-ups are in the
[eBike Safari lineage](../../repo-shows/ebike-safari/ebike-safari.md#lineage--one-server-idea-many-clients).

What SpaceCraft's own notes planned beyond books (software as things, an Apple ][ cloud,
SimCity across versions, six ways to arrange a collection, many screens and many hands) is in
[FROM-SPACECRAFT.md](FROM-SPACECRAFT.md).

## One catalog, one continuous space [designed]

Don Hopkins, 28 December 2026: the Machine Room's catalog becomes one CraftSpace, and every page
of the catalog is a view of it.

- **One space for everything.** The catalog's entries, folders, people, snapshots, guides and
  design documents are all things in one space. The top of the catalog shows all of it.
- **Views by tag expression, not separate pages.** A folder's page, a person's page or a
  search is the same space with a tag expression saying what to show: `machine:sparc`,
  `by:vanessa-freudenberg`, `topic:education and not system:squeakjs`. Things that don't match
  don't vanish. They shrink to dots and drift aside, and come back when the expression changes.
  Moving from folder to folder changes the expression and the camera, never starts over.
- **Zooming in shows more.** A thing is a dot from far away, then its picture, then its
  catalog card (title, description, tags, guide, the links the catalog pages show now), then
  its contents.
  - From the card it opens: in a new tab, in a window over the space, full screen, or as a
    live running machine right there.
  - A machine's contents are things too: its cartridges, its disks, its snapshots, the files on
  its hard disk.
- **The design documents are things.** Every guide and design document, with keywords, is in
  the space. Its card fetches its markdown from GitHub and formats it in place, so reading it is
  transclusion. Its links lead to the things they name.
- **Don't repeat yourself.** What the catalog's static pages show now (description, tags,
  guide, featured entries, credits) comes from the same entry data and is shown on the things
  themselves. The pages become configurations of the one space: a tag expression, a camera, an
  arrangement.

Built so far:
- One space shared by every catalog page, at the top of the page. Each folder is a view of it:
  what is outside the folder stays where it was as a dot, and the camera eases over to the
  folder's things.
- Magnets for the facet that sorts the folder best.
- The catalog card when zoomed in.

Next: tag expressions for views, documents as things, opening a running machine in place.

**To do, planned with Don first: the catalog's structure as a generic interface.** The outline,
the keywords, the pictures and the organizing all move into CraftSpace, so it knows little about
what it browses, and any app can use them for any kind of thing. Think of it as a base class, or
a mixin, for a standard set of files (YAML, JSON) in a directory. An app like the Machine Room
adds its own on top, the way MOOLLM looks for a file named in capitals after a skill, or COM's
QueryInterface asks an object for an interface by name. Keywords, thumbnails and categories are
generic; what boots a machine is the Machine Room's own. This may need changes, or it may be
another way of seeing what is there now, and the catalog files can be split and remapped
mechanically to upgrade the whole catalog at once. With no users but ourselves yet, now is the
time for changes that cut across everything.

## What the lineage teaches CraftSpace

Each earlier project solved part of what CraftSpace needs. These are the lessons, with where
each is written up.

**DreamScape: one world, same hands.** In DreamScape the user was a head on the screen, and an
autonomous butterfly shared the world with it. Both could grab the same objects and use the
same tools. The butterfly could even pick up the head and fly off with the presentation. Tools
were objects in the room: a flower that painted petals as you dragged it, a duplicator,
wind blown across the background by dragging. Parts snapped together into trees you could
inspect and edit
([DreamScape, 1995](https://github.com/SimHacker/moollm/blob/main/designs/interface-to-agency/dreamscape.md)).
- So in CraftSpace, magnets, tractor beams and wind are things in the space too, not settings
  hidden in a dialog. You pick them up, move them, and combine them.
- An agent or a Snap! script moves things with the same commands a person uses, in plain
  sight.

**iLoci: kiss to connect.** In iLoci you made a memory palace of places on the iPhone, and
joined two places by pushing them together until they touched. Pushing them together again
broke the link. Each place held a picture, a title, a description and a link, and the whole
palace uploaded as a website. The app also served its own `iloki://` URLs to the web pages it
showed, which is the same arrangement as `titan://` here
([iLoci](https://github.com/SimHacker/moollm/blob/main/designs/iloci.md),
[Kissing rooms](https://github.com/SimHacker/moollm/blob/main/designs/webtop/KISSING-ROOMS.md)).
- So CraftSpace joins two things by kissing them: push one against the other. The kiss is its
  own undo.
- An ordered row of things, a **skein**, can be linked pair by pair in one command.
- A collection or a saved arrangement publishes as a page anyone can browse.

**MediaGraph: steering is the fun.** MediaGraph put songs on a map joined by roads, with a pie
menu on each song and a cellular automaton underneath. You flicked to launch yourself along a
road, and could grab the view in flight, brake, pan, or throw it somewhere else. Don calls that
flick navigation the best gestural interface he has made
([MediaGraph video](https://www.youtube.com/watch?v=2KfeHNIXYUc)). SpaceCraft carried the same
feel: what people enjoyed most there was steering the platform they were on, both as a Logo
turtle (turn, then go forward) and as a puck pushed around a table.
- So in CraftSpace you are always somewhere. You stand on a thing, a platform of any shape, and
  can walk around on it at any zoom.
- From there you steer it, as a turtle or as a puck. You can reach for other things with
  grappling hooks, tractor beams and magnets, and push with propulsion.
- To go somewhere else, you jump. Higher and faster takes you further, so a long trip takes
  only a moment.
- A pie menu is the launcher: the direction picks where to go, and how far you pull out sets
  how hard.

**Interruptible flight: never take the controls away.** A flight across the space is not a
cutscene. You can pause anywhere in the air, look around, then carry on or change course. You
can grab the view in mid-flight and take over, with no mode to switch. For that to work, every
point between things has to be a real place with an address, where you can stop, link and come
back to
([the aimable, interruptible cannon](https://github.com/SimHacker/moollm/blob/main/designs/pie-stack-views/PIE-MENU-MEMORY-PALACES.md#kinetic-navigation-the-aimable-interruptible-cannon)).
- So CraftSpace's animations, the physics included, always yield to a hand. A drag takes a thing
  out of the simulation at once; letting go gives it back, with the speed of the throw. That
  part is built.
- The same goes for the camera when it flies you somewhere.

**Memory palaces and adventure maps: places you build.** The method of loci remembers by
putting things in places, and an adventure map joins places with exits. Editing either should
feel like arranging furniture, not writing configuration. MOOLLM builds its palaces out of
directories: rooms are folders, things are files, and exits are links
([Pie Menu Memory Palaces](https://github.com/SimHacker/moollm/blob/main/designs/pie-stack-views/PIE-MENU-MEMORY-PALACES.md)).
- So any CraftSpace arrangement can be a palace: regions you name, things placed in them, and
  kissed links as the paths between them.
- A catalog folder is already a room of this kind.

**Graph editors that arrange themselves.** The things on your platform keep moving. They bounce
around, find other things they relate to, and pull together. Things in a sorted order (by year,
by title, by score) line up into strands, like DNA, that you can see and follow. Magnets,
fizz and crystal growth are the first of these behaviors; strands and kissed links are next.

**An interface to agency, not interfaces instead of agents.** Anything an agent can do in
CraftSpace, a person can do through the interface, and no command is reachable only by asking
an agent
([An interface to agency](https://github.com/SimHacker/moollm/blob/main/designs/INTERFACE-TO-AGENCY.md)).
- Every command, from a pie menu, the keyboard, a phone, Snap! or an agent, is one message on
  CraftSpace's event bus.
- Whatever an agent does happens in the open: things move where you can see them, and you can
  grab them back.

The collections SpaceCraft made (science fiction from the Internet Archive, and a Bret
Victor collection) are a folder per item, each with an `item.json` and a `cover.jpg`. They
import with a small adapter.

## What is built

Step 1, under Node, with tests ([src/craftspace.test.ts](src/craftspace.test.ts), `pnpm test`):
- **Things and collections** ([src/things.ts](src/things.ts)): a thing's id, title, pictures,
  facets, text, date, what it opens, links and popularity.
- **SpaceCraft's scoring** ([src/score.ts](src/score.ts)), ported from its C#: 1 for a word
  found in one of the thing's words, 0.85 for a one-letter difference in words of five letters
  or more, averaged over the search's words. Facet values count as words, so "pdp10" finds
  what runs on the PDP-10.
- **SpaceCraft's magnet field** ([src/magnet.ts](src/magnet.ts)), in two dimensions, with its
  defaults: the ring, the hole, the orbit, ejection and deflection, softness and the score
  range. Scores are kept until the search changes. `MAGNET_SHEET` gives each parameter's
  category, description and range for the generated sheet.
- **The Machine Room's catalog** as a collection ([src/sources/catalog.ts](src/sources/catalog.ts)):
  81 things from the catalog files, with their pictures, tags, folders and the URLs that open
  them. The page adds the Apple apps on top.
- **SpaceCraft's collections** ([src/sources/spacecraft.ts](src/sources/spacecraft.ts),
  [src/node.ts](src/node.ts)): its science fiction collection reads as 1,269 things, and a
  magnet for "asimov" pulls 57 of them.

Step 2, in the Machine Room ([apps/ties/src/lib/craftspace/CraftSpaceView.svelte](../../apps/ties/src/lib/craftspace/CraftSpaceView.svelte)):
- **The space** ([src/space.ts](src/space.ts), [src/world.ts](src/world.ts)): things settle around
  magnets, deterministically. A magnet for a facet's value matches that value exactly, and a
  search magnet matches words. The world's forces and actions are in
  [Physics to play with](#physics-to-play-with).
- **The view**: pictures drawn at their several sizes, panning, zooming, pinching, dragging and
  flicking things, dragging magnets, and clicking to open. The arrangement is kept in the
  browser.
- **CraftSpace in the catalog**: an app under the browser system
  ([/machine/applications/craftspace/](https://hyperties.org/machine/applications/craftspace/)),
  with the whole catalog as its collection, and a space at the foot of every catalog folder,
  arranged by the facet that sorts its entries best.

Pie menus on things, magnets and the space, by a right press from any distance, with live
pull-outs; a collection's own items in a slice of their own (the catalog's Run here, Its folder,
Guide here, By; the books' Read it, Same author, Same year, Same subject). Knobs around a magnet
when the pointer is near: strength, reach, swirl, spin, softness and pickiness, dragged to turn,
each with a pie of its own (bounce, stop, highest, reset, lowest, middle). Orbitals: a magnet's
things roll like marbles in troughs an equal radius step apart, the inner filled first, held as
hard as the magnet's strength; with snap, dips (8, 16, 24 and on) each thing settles in, turning
at its spin; smooth, they roll freely, bounce off each other and are pushed by a thing dragged
into them.

Presences ([src/presence.ts](src/presence.ts)): no global selection; each person has an avatar
standing on one thing, steering it as a puck or a turtle with a push that grows while it is held
and a brake, hopping to the nearest neighbor in a direction and jumping between things,
hovering in mid-air, landing; several avatars on one thing add their pushes; one soul can have
several avatars. In the view: your avatar, the keys, the camera following you until you pan.

## Any kind of thing, in any space

A space is a polymorphic container: it can hold any kind of thing, side by side. A polaroid, a talk,
a HyperCard stack, a machine, a sound bite, a kit, a reading list, a magnet, a control pad. Each
thing takes part in the protocols it knows, such as physics, magnets, search, navigation, light and
sound, and ignores the ones it doesn't. A space asks each thing only what it can answer, and a thing
never breaks a space by not knowing something.

Robust first: a thing of a kind a space has never seen still shows, with its title and picture, and
still moves, floats and can be carried, so the space keeps working and nothing is lost. What a thing
carries that a space doesn't understand, it keeps, untouched, for the next space that does
([STORIES.md](STORIES.md#not-only-craftspace)).

A thing can be pinned in two ways: to a place in the world, where it stays as the camera moves; or to
a place on your screen, where it stays in view wherever you go, the way the reading list follows you
([READING-LIST.md](READING-LIST.md)).

Pinning to the screen is also a relaxed kind of drag and drop, for many things at once. There is
no tension of holding a button down: pin things to the screen as you come across them, over as wide
a distance and as long a time as you like, then go somewhere else and drop all of them, or some,
into another place together. Arrange them on the screen first in the pattern you want them to land
in, if that matters; where it doesn't, the place you drop them into is an input hopper that takes
them as they come ([SPIKES.md](SPIKES.md#spikes-as-logistics)).

Seen this way, ordinary drag and drop is a shortcut for the same three steps in one gesture, with
one difference: the screen doesn't move. Pressing pins the thing to the screen, moving the pointer
moves its pin across the screen while the world stays put, and letting go unpins it there. With
pinning, it's the other way round: the thing stays where it is on the screen, and the world moves
under it as you pan, zoom and travel. Both are one operation, a thing held by the screen while
something moves, and a drag can be turned into a pin halfway, to let go of the button and keep
collecting.

Drop things while you're moving, and they take on your velocity. Fly over a place and let go of
what you've pinned, the way a bomber drops its load: you veer away, and they keep going on the way
you sent them, slowing with the space's friction, until they land or a magnet takes them
([NAVIGATION.md](../cabinet/NAVIGATION.md#flying)).

## Designs for what comes next

Each of these is a design, not built yet, and each links to the others:

- [BLENDING.md](BLENDING.md): setups of magnets blended with Tom Ngo's ECG, over a complex of any
  shape, to music; the family album; scrubbing journals; escape rooms in state space.
- [STORIES.md](STORIES.md): albums that branch and merge, shown as adventure maps and made in the space.
- [SPIKES.md](SPIKES.md): videos as things, a thing's own magnet as a tab, links as rubber bands,
  spikes that line things up and carry them like logistics.
- [TRIPS.md](TRIPS.md): a dozen trips through blended spaces, from a line to every dimension at once, and flying through them.
- [SOLAR.md](SOLAR.md): a sun magnet with keyword planets around it, picky crystals growing in and out, and a solar swirl.
- [READING-LIST.md](READING-LIST.md): a reading list that follows you and feeds your own reading room, with a hallway and a bouncer.
- [SOUNDBOARD.md](SOUNDBOARD.md): sound bites cut from talks, things that play like sound board buttons in any space, overlapping at random or steered speeds, and sending commands.
- [KITS.md](KITS.md): "add these things to the space", kits of launch pads, guides, cockpits and generators, like Snap!'s libraries; collectors as things.
- [LAYERS.md](LAYERS.md): background layers holding whole programs, VitaMoo first, with their sidebars folding out or placed in the space's, like OLE's menu merging.
- [LIGHT.md](LIGHT.md): magnets as street lamps, and presentation mode's trail of light.
- [SIGNS.md](SIGNS.md): street signs where links leave the screen, a directional pie menu.
- [MAPS.md](MAPS.md): a space as a map, with places joined by exits, like Zork's.

## Order of work

1. **The object model and the catalog adapter**, under Node, with tests.
2. **The space in the catalog's folder panel**: the folder's entries in a grid, pictures at
   their several sizes, panning and zooming with the mouse and touch, starting from a saved
   arrangement. Also a page of its own, as an app in the catalog under the browser.
3. **Highlight, selection and inspection**, with pie menus on an item.
4. **Magnets and the force simulation**, and the generated sheets for their parameters.
5. **Phones as controllers**, over the rooms server, joined by QR code; then tilting.
6. **Several screens**, in one room.
7. **More adapters**: SpaceCraft's collections, then an importer for Internet Archive
   collections, kept as a separate layer.

## Physics to play with

Besides the magnets, the space has a world of forces on everything at once
([src/world.ts](src/world.ts)). All are off until someone turns them on:
- **Gravity**, in any direction, set from the sliders or by tilting phones together, as in
  SpaceCraft.
- **Mass** that grows with a thing's size, so good matches push small things aside and the
  small ones roll into the valleys between them.
- **Wind** with gusts, and a **swirl**: a whirlpool around a point.
- **Fizz**: a random jiggle, so a packed space keeps finding better arrangements.
- **Home**: a spring back to the last arrangement, so after a shake everything finds its
  way back.
- **Walls** to bounce off, or to wrap around.
- **Diffusion-limited aggregation**: things wander, and stick when they touch a stuck thing,
  so crystals grow from seeds: pinned things, or things a magnet has gathered.

There are also actions that hit everything at once: explode, implode, shake, scatter, freeze,
and a poke for one thing. Randomness is seeded, so every screen shows the same motion.

**Cards that inflate (built, to tune).** When you come close enough for a thing to open its card below its
picture, its collision shape grows smoothly, continuously, down to fit the card's text, and
pushes the things around it out of the way. The one you were at before deflates, maybe faster,
leaving small bubbles of room that take up the pushing as the new one grows. The inflate and
deflate rates, and some jiggle, are settings to tune until it feels good (`inflate`, `deflate`,
`jiggle` in the space's options). Built: a thing's solid shape is a box that reaches down over
its card, springing toward the card's height and back. Still to do: the bubbles of room a
deflating card leaves for the next one to grow into.

**To do: magnets as fields, orbitals and pie menus.** Don Hopkins, 28 December 2026. A magnet's
pull is a transfer function from distance (and angle) to force, as SpaceCraft's was. The
ring, hole and orbit built now are the first terms of it. The field it grows into:
- **A pocket at the center.** The hole can close to a point, or open into a flat disk of normal
  space inside a ring of gravity pulling inward: a pocket universe that things can be put in,
  and kept in, apart from the space outside.
- **Orbital rings.** Swirl makes orbits that things lock into. Each ring holds as many as fit
  around it. When it is full, the next thing pops out into the next ring up, which is larger and
  holds more, as electrons fill shells.
- **Slices.** A ring can be cut into slices, equal or not. Each slice pulls inward, so the things
  in it stack up toward the center. Stop the rotation, and the things hold where they are, at
  any point around the ring, as a satellite sits at a Lagrange point.
- **Pie menus made of fields.** A magnet with slices is a pie menu laid out by physics: its
  slices are places to put things, and dragging a thing into a slice snaps it there softly,
  falling into place rather than jumping.
- **Stacks you can drag.** In a slice, a thing is dragged up and down its stack, as PSIBER's
  stacks were edited by dragging, but continuously, with the physics keeping it in order.
- **Snap dragging, softly.** A thing dropped near a ring or a slice is caught by it and pulled
  into place. A thing thrown in free fall can be snapped into orbit as it passes.

**To do: magnets as a simplicial complex, and things as cursors between them, two ways.** Don
Hopkins, 28 December 2026. The magnets are the vertices of a simplicial complex projected onto
the plane, and each thing is a cursor that interpolates between them: where it sits is a blend of
the magnets it is between, in generalized barycentric coordinates, as the liminal addresses of
[Pie Menu Memory Palaces](https://github.com/SimHacker/moollm/blob/main/designs/pie-stack-views/PIE-MENU-MEMORY-PALACES.md#n-handles-generalized-barycentric-coordinates)
are. It works both ways:
- **Meaning to place**: a thing's tag weights, how much it is "tops-10" or "education", set where
  the magnets pull it, as now.
- **Place to meaning**: moving a thing moves its weights. As a thing approaches the "tops-10"
  magnet, its "tops-10" weight approaches 1. Dragging a thing between two magnets says it is
  partly each, and that can be saved as data about the thing, not only as a position.
- **Driven dynamically**: an agent, a Snap! script or a phone can move the cursor, and the weights
  follow; or set the weights, and the thing moves.

**To do: city layouts that grow.** A layout for many things, like a city: blocks of a set number
of things, streets between them, and other topologies (hex grids, irregular grids). It is
shaped by Perlin noise or by layers from a game like SimCity (land value, terrain, zones).
Streets are two-sided, things lining both sides like the two strands of DNA, as in the city rule
of Dave Ackley's Movable Feast Machine. Ackley's machine runs on cells, each seeing only a
small neighborhood; here the same idea runs on connected things instead. Each thing looks only
a few links deep to recognize the pattern around it, and decides from that how many neighbors
to connect to. It is diffusion-limited aggregation made context-sensitive: what sticks where
depends on what is already there.

Prior work to read first:
- Michael Batty and Paul Longley, *Fractal Cities* (1994): DLA, and the dielectric breakdown
  model that generalizes it, as models of how cities grow.
- Yoav Parish and Pascal Müller, "Procedural Modeling of Cities" (SIGGRAPH 2001): street
  networks grown by L-systems that check global goals and local constraints as they grow.
- Chen, Esch, Wonka, Müller and Zhang, "Interactive Procedural Street Modeling" (SIGGRAPH
  2008): streets that follow a tensor field.
- Runions, Lane and Prusinkiewicz's space colonization algorithm (2007): branching structures
  that grow toward what is left to reach.
- Maxim Gumin's Wave Function Collapse (2016): layouts made from local neighborhood
  constraints.
- Jeff Jones's Physarum transport networks (2010): networks formed by agents following trails.

There is no single established name for this. "Constrained" or "rule-based aggregation" comes
closest.

Later, **pipelines**, as in Factorio: magnets and filters chained so that things flow from
one to the next, sorted on the way, with each stage a station you can see and rewire.

**To do: ways to open.** A click opens a thing in a new tab for now. A link's pie menu (Don,
28 December 2026), the same on every link in the Machine Room:
- **north, the top item: full page view.** The page opens over everything, pushed onto a stack
  of full page views you can flip between and dismiss, and you go there. The stack is a simple
  layer window manager: rooms you step into and back out of.
- **east: a new tab.**
- **west: a new window.**
- **south: append to the outline**, the page's panels, as a pull-down: in linear mode the south
  slice opens a short list.

Later, the outline takes a **containment protocol**, after OpenLaszlo's: instead of being told
"append this", it is asked to "contain this", and it looks at the thing and at its own folders
and sorts it in, into folders and folders inside those. A video goes into a tree of times by the
timestamp in its name, as Leela's recordings do. Or think of a World of Warcraft character
whose typed bags take potions, spells, weapons and food as each is picked up, each into the
bag for its kind.

**Pie menus control all of it.** You pull out from the center and twist around an item for
the thing or setting you want, with real-time feedback as you go: a magnet's strength grows as
you pull out, and a whirlpool turns as you twist. CraftSpace is meant to show what pie menus
can do: useful, fun, and fast to learn.

## A demo for the Internet Archive

The first full demo is SpaceCraft's own: the science fiction books its Unity demo shows,
taken from its content folders, in a CraftSpace of their own in the catalog. It's saved as a
snapshot in a good starting arrangement. The demo is for Brewster Kahle, Ben Cerveny, Jason
Scott and the other people at the Internet Archive.

SpaceCraft's Unity version had a polished feel: how things moved, eased and bounced. The demo
has to match that, and go further:
- **Pie menus**, applied with care for how they feel in the hand, on items, magnets and the
  space itself.
- **Commands for everything**, organized in categories that are useful and also fun. Each is
  a message on CraftSpace's event bus, so a phone, a pie menu, the keyboard, a Snap! script (by
  broadcast or `titan://craftspace/`) or an agent can call any of them the same way.

↑ [packages](../) · [CARTRIDGES](../cabinet/CARTRIDGES.md) · [KEEP-AND-SHARE](../cabinet/KEEP-AND-SHARE.md) · [VIRTUAL-NETWORK](../cabinet/VIRTUAL-NETWORK.md)
