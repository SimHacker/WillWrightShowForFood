# CraftSpace: explore any collection of things as a space [designed]

CraftSpace shows a collection as a space you move through. Every object is a picture, and
thousands of them are on the screen at once. Searches act like magnets: each one pulls the
objects that match it, and makes them bigger the better they match. People steer from their
phones, several at once, on one big screen or several. CraftSpace works on any collection: its
first is the Machine Room's own catalog and snapshots on hyperties.org.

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

Later, **pipelines**, as in Factorio: magnets and filters chained so that things flow from
one to the next, sorted on the way, with each stage a station you can see and rewire.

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
