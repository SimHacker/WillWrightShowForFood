# HyperTIES CraftSpace

HyperTIES CraftSpace shows a collection of things as pictures spread over a plane that you pan
and zoom. Magnets arrange them: each magnet is a search, or one value of a tag, and it pulls the
things that match, and the better a thing matches, the bigger it grows. Several magnets fight
over what they share, so a thing settles between the magnets it belongs to.

This is the guide to every CraftSpace. Each space has a short guide of its own, for what it holds
and what it adds:

- [MachineSpace](machinespace.md): the Machine Room's whole catalog.
- [AtkinsonSpace](atkinsonspace.md): Bill Atkinson's polaroids of the Lisa in development.
- [BlendSpace](blendspace.md): Tom Ngo's Embedded Constraint Graphics, every chapter and demo.
- [DemoSpace](demospace.md): Don's recorded demos, grouped by subject.
- [CatSpace](catspace.md): Don's cats.
- [SeminarSpace](seminarspace.md): Stanford's HCI seminar, 1990 to now.
- [SciFiSpace](scifispace.md): science fiction from the Internet Archive.
- [The Reading Room](reading-room.md): the stories behind the Machine Room.
- [Zork's map](zork-map.md): Zork's dungeon, as a map.

CraftSpace is Don Hopkins's own new implementation of SpaceCraft, the explorer for the Internet
Archive's collections he built with Ben Cerveny in Unity, and part of HyperTIES. The design and the
code are in [packages/craftspace](../../craftspace/README.md).

## Moving around

- **Pan** by dragging the background. **Zoom** with the wheel, or pinch on a touch screen.
- **Double click** the background to fit everything in view, or press **Fit**.
- Far away a thing is a square of its picture's average color. Closer, it is its picture, and
  closer still its title shows.

## You are somewhere

You have an avatar, the green arrow, standing on one thing at a time, outlined around it. There
is no selection: the thing you stand on is the one you drive, and it shows itself fully, its
label, and its card when you come close. Click the space first, so it takes the keys.

- **Arrows** hop to the nearest thing that way, in that quarter of the circle around you.
- **Shift and an arrow** pushes the thing you stand on, and you ride along; held longer, the push
  grows. **B** brakes. **T** switches between pushing it like a puck and steering it like a
  turtle. With **Caps Lock** on, the arrows push and Shift hops.
- **W A S D** pan, **Q** and **E** (or **,** and **.**) zoom out and in.
- **+** and **−** make the thing you stand on bigger and smaller, **0** its own size again.
- **Space** jumps the way you face; hold it longer to go further. **H** stops you in mid-air,
  and sends you on again.
- **'** or **/** and then a magnet's letter flies you to that magnet; twice, then two letters,
  for the magnets after Z (AA to ZZ). Keys you type on the way are kept, so you can type ahead.
- **F** has the camera follow you again. **Enter** gives the link pie for the thing you stand on.

## Magnets

Magnets are bright yellow discs with their names above them, drawn over the things, which gather
around them. One that is off is a darker yellowish brown, with "(off)" after its name. Each has a
letter, A to Z in the order they were made, then AA, AB and on.

- **Drag** a magnet, and what it pulls follows.
- **Magnets for** picks a tag and puts a magnet on each of its values, up to twelve, clockwise
  from the top in the collection's own order when it has one, else by how common they are.
- **Search magnet** adds a magnet for any words, in the titles, descriptions and tags.
- **Show** takes a tag expression and shows only what matches (`topic:education`,
  `by:don-hopkins`, `(system:its or system:tops-10) zork`, `topic:education -system:squeakjs`);
  the rest shrink to dots. Empty, it shows everything again.
- **Why some things are bigger**: a thing a magnet pulls grows by how well it matches, up to twice
  its size. The **Sizes** panel sets how much.

## Pie menus

Press the right button on anything for its pie menu: flick toward an item and let go, or let go
in place and click one. A pull-out item does more the further you pull past its label, and shows
its value as you go, on the label and in the menu's title; the space moves while you pull, and
backing out puts it back.

**Center** is on every pie, the same ninth slice, always north: a peek. The moment you enter it
the view eases to the thing, magnet or place, close up; pulling out draws back to show what is
around it. Choose it to stay (on a thing or a magnet, your avatar flies there), or leave it, or
press Escape, and the view eases back to where it was. The other slices follow clockwise.

**On a thing**: Center, land here, open it in a new tab, **Size** (north bigger, south smaller,
west its own size, east pin or unpin), its places, kick it, **Magnet for…** (a magnet beside it
for any of its tags, or for words), its guides, and a slice of the collection's own choices where
it has them.

**On a magnet**, a pie of eight: Center, **Strength**, **Reach**, **Spin**, **Swirl**, **Delete**
(it asks again), **Shape** (hole, softness, pickiness), **Orbitals**. Every setting's own pie has
the same shape: north stronger, south weaker, east positive, west negative (each with a dead zone
of zero before it starts), northeast double, southwest half, northwest zero, southeast its default.
Strength's pie switches the magnet instead of doubling, halving and zeroing: northwest on,
southwest off, northeast toggle.

**Orbitals**: what a magnet pulls rolls in circular troughs around it, the best matches innermost.
Pull out **Radius** to spread them. **Snap** puts dips in them, so each thing settles in one;
**Smooth** takes them away. Spin turns the troughs.

### Your marks

Every thing's pie has **Mark**: **To read** (a blue frame), **Read** (dimmed, with a green
corner), **Rate** (pull out for one to five stars, gold pips along its top), **Hide** (you're not
interested), and **Clear**. Nothing is marked for you: a thing is read when you say so. A thing's page,
open in a window over the space, has the same controls at its top.

The marks are yours, kept in this browser, one set per space. **Hidden (N)** on the toolbar shows the
things you hid, faintly, so you can unhide them. The background's **More**, **Marks** has the rest
for every thing at once: **Unhide all**, **Clear ratings**, **Clear read**, **Clear to read**, **Clear
all marks** (it asks), and **Hide by rating**, a pull-out: at the center it hides none; each step
out hides more, the unrated first, then those rated one star or fewer, up to five or fewer, which is
everything. It's the space's setting, on top of each thing's own Hide: rate a thing at or under it
and it goes at once, lower it and things come back. **Factory settings** clears the marks too.

### On the empty space

Center, gravity, a whirlpool here, explode here, a grid, shake (pull out for more of each),
**Magnet here** (for words, or any value of any tag), **More** (crystal growth, fizz, your marks on every thing at once, and showing what you hid), and
**Magnets**.

**Magnets** lists every magnet by its letter: **All** pinned at the top, then each magnet
clockwise, A, B, C, and **Make magnet** last, as many slices as there are magnets. Pointing at a
letter shows that magnet's settings in the description and draws a line from the pointer to it.
Each letter's pie has Center north, the same peek; east switches the magnet on or off,
south is its whole pie, and west, **Go**, flies your avatar there. With no magnets, All is there
but off, and says to make one. North of the list is **All**, every magnet at once: On north,
Off south, Spin clockwise east and counterclockwise west, Orbit northeast, Hole southeast, Strength
northwest, and **Steer** southwest, a cockpit of nothing but live pull-outs.

The pull-outs of All and Steer are zero from the centre to the end of their label, a big easy
target, so a short flick either way stops a spin; they ramp up only past the label.

## Clicking and focus

- **Point** at things to bring them into focus: the nearest grow a bright outline and a label.
- **Click** a picture for its link pie: open it here, in a new tab or window, or land on it. A
  click never opens anything by itself. **Shift-click** keeps it in focus.
- **Drag** a picture to move it; let go while moving and it flies off, until it slows and lands.
  Pictures never cover each other.

## Links to a view

A link can open a space already sorted, with search parameters: `show=` a tag expression,
`magnet=` a magnet, once for each (`magnet=pie menus`, `magnet=topic:education`), placed around a
circle from the top, `center=` one more in the middle, and `facet=` a magnet for each of a tag's
values. **Link** in the bar puts the view you have in the address and copies it.

## The world

- **Shake**, **Explode**, **Scatter** and **Grid** act on everything at once.
- **Gravity** pulls everything down inside walls, big things heavier. **Swirl** is a whirlpool.
  **Fizz** jiggles everything, so a crowded space finds better arrangements. **Crystal** grows
  crystals from the magnets: things wander, and stick where they touch.
- **Reset layout** forgets where you put the things and magnets and starts again from the collection's own layout; every other setting is kept. To start a whole machine over, the page's base menu has **Reset this machine**, and beside it **Factory settings**, for every page of the site.

Below the space are panels for every effect and for the world, each setting a slider. The
world's **friction** lets things come to rest; its **center pull** keeps things no magnet holds
from drifting away. Your arrangement is kept in this browser, so a space opens as you left it.

## Optional features

Some spaces have more, and their own guides say how they use it:

- **A starting arrangement**: magnets placed by the collection, in an order that tells its story.
- **Pages**: a click on a thing opens its page, its picture large, its words, and its tags as magnet
  links that bring that magnet into the space.
- **Videos** that play in the space itself when you zoom in on them.
- **A collection's own choices** in a thing's pie: Run here, Read it, the same author or year.
- **Favorites**: a few good magnets to start with, in **Magnet here**.
- **Maps**: things as rooms joined by exits, with a room's own pie of its exits and your avatar
  travelling along them ([MAPS.md](../../craftspace/MAPS.md)).
- **Reviews** (to come): what people think of a thing, in their own words.
