# HyperTIES CraftSpace

HyperTIES CraftSpace shows a collection of things as pictures spread over a plane that you can pan and
zoom. Searches act like magnets: each one pulls the things that match it, and the better a
thing matches, the bigger it grows. Here the collection is the Machine Room's own catalog, starting with a magnet for each machine, each thing on exactly one:
every machine, operating system, program and world in it, each with its picture.

On every folder's page the map is the CraftSpace Map, closed until you open it. A link with
`?map` opens it at once: [hyperties.org/machine/games/?map](https://hyperties.org/machine/games/?map)
shows the games, [hyperties.org/machine/?map](https://hyperties.org/machine/?map) the whole catalog.

CraftSpace is Don Hopkins's own new implementation of SpaceCraft, and part of HyperTIES (hyperties.org): one way of mapping what HyperTIES holds. SpaceCraft is an explorer for the Internet Archive's book
collections that Don Hopkins built with Ben Cerveny in Unity. The design and the code are in
[packages/craftspace](../../craftspace/README.md).

## Moving around

- **Pan** by dragging the background. **Zoom** with the wheel, or pinch on a touch screen.
- **Double click** the background to fit everything in view, or press **Fit**.
- Far away a thing is a square of its picture's average color. Closer, it is its picture,
  and closer still its title shows.

## You are somewhere

You have an avatar, the green arrow, standing on one thing at a time: its platform, outlined
around it. There is no selection; the thing you stand on is the one you drive, and it shows
itself fully: its label, and its card and guides when you come close. Click the space first so
it takes the keys.
- **Arrows** hop to the next thing that way: of the things in that quarter of the circle around
  you, the nearest, as SpaceCraft's arrow keys moved the selection. You fly straight to it and
  land on it.
- **Shift and an arrow** pushes the thing you stand on, and you ride along (with **Caps Lock**
  on, the arrows push and Shift and an arrow hops). Hold it longer and the push grows smoothly
  stronger, up to six times a tap. While you push it, no magnet pulls it and it shoves the
  others aside. **B** brakes. **T** switches between pushing it like a puck and steering it like
  a turtle (left and right turn, up goes forward).
- **W A S D** pan the view, and **Q** and **E** (or **,** and **.**) zoom out and in.
- **+** and **−** make the thing you stand on bigger and smaller; **0** gives it its own size
  again.
- **Space** jumps along the way you face; hold it longer to go further. In flight Shift and the
  arrows steer you, and **H** stops you in mid-air to look around, and sends you on again.
- Standing still, your avatar has no effect on anything: the thing under it rests as any other
  does.
- **F** has the camera follow you again after you have panned away. **Enter** gives the link
  pie for the thing you stand on.

## Pie menus

Press the right button on anything, at any distance, for its pie menu; flick toward an item and
let go, or let go in place and click one.
- **On a thing**: land here (your avatar hops over), open in a new tab, **Size** (north bigger,
  south smaller, both pulled out for more; west its own size again; east pin or unpin), its places, kick,
  **Magnet for…** (a magnet beside it for any of its tags, or for words), its guides, and the
  collection's own slice.
- **On a magnet**, a tree of pies. North is **Strength**, east **Reach**, south **Swirl**,
  southeast **Spin**, west **Shape** (hole, softness, pickiness), northeast on or off, northwest
  orbitals, southwest **Delete** (it asks again, its Yes the other way). Every setting's own pie
  has the same shape, so you learn it once: north stronger and south weaker, east positive and
  west negative (both pulled out: further is more), northeast double, southwest half, northwest
  zero, southeast its default. Spin's pie has clockwise east and counterclockwise west, faster
  north, slower south, stop, reverse and default. Pulled-out values show as you go, and the
  things move while you pull.
- **Orbitals**, in a magnet's pie (northwest): what it pulls rolls like marbles in circular
  troughs around it, the inner trough filling first, the best matches innermost. Pull out
  **Radius** (north) to spread the troughs: they stay an equal step apart, so all of them spread
  as you pull. The magnet's **Strength** sets how hard the troughs hold. The troughs start
  smooth: the things roll freely, bounce off each other, and can be grabbed and pushed into the
  others. **Snap** (east) puts dips in them, 8 in the first, 16 in the second, 8 more in each one
  out, and each thing settles in a dip of its own; **Smooth** takes the dips away again. Spin
  turns the dips, or with smooth troughs drives the things around; at zero they hold still.
- **A collection's own**, in a slice of the thing's pie: in the catalog, Run here, Its folder,
  Guide here, and everything by the same people; for the books, Read it, and magnets for the same
  author, year or subject.
- **On the empty space**: gravity, a whirlpool here (pull out for stronger), explode here (pull
  out for bigger), shake (pull out for harder), a grid, **Magnet here** (a pie: Words, for
  words in the title, the description or both; and a slice for each tag, such as system, topic or
  year, with its values), **Effects** (crystal growth and fizz), and **Magnets**: every magnet in
  the space, each with Center (fly to it), On or Off (one stroke; its strength and settings are
  kept), and its whole pie, so any magnet is reachable without finding it. North of the list is
  **All**, every magnet at once: On north, Off south, Spin clockwise east and counterclockwise
  west, Orbit northeast, Hole southeast, Strength northwest, and **Steer** southwest, a cockpit of
  nothing but live pull-outs (strength, orbit, spin and swirl both ways, hole, pickiness). The
  pull-outs are live: every magnet follows as you pull, so you steer the flocks while you wave the
  pie, and backing out puts them back where they were. Each is zero from the centre to the end of
  its label, a big easy target, so a short flick either way stops a spin; it ramps up only past
  the label. Each magnet has a letter, A to Z in
  the order the magnets were made: type ' or / and then its letter (either case) and your avatar
  flies to it, onto the nearest thing it pulls, with the magnet ringed; letters typed while it is
  still flying wait their turn, so you can type ahead. Magnets are bright yellow
  discs drawn over the things; one that is off is a darker yellowish brown, with "(off)" after its
  name.

## Things and magnets

- **Point** at things to bring them into focus: the nearest grow a bright outline and a label,
  which shows the whole title when you are right on it and fades when you move on.
- **Click** a picture for its link pie: open it here, in a new tab or a new window, or just land
  on it. A click never opens anything by itself. **Shift-click** keeps it in focus until you
  shift-click it again.
- **Show** takes a tag expression and shows only what matches: `topic:education`,
  `by:don-hopkins`, `(system:its or system:tops-10) zork`, `topic:education -system:squeakjs`.
  The rest shrink to dots. Empty, it shows the page's own view again.
- **Guides** are in a thing's pie: its own guide first, then the ones it shares with its system
  and with everything, each with a link pie for how to open it.
- **Stacks**: a thing listed in several places in the catalog has others stacked behind it. Its
  pie's **Places** is a pie of them; choose one to go there. Dashed pink lines show which
  magnets are pulling it.
- **Drag** a picture to move it. Let go while moving and it flies off with the speed you gave
  it, over the others, until it slows down and lands. Pictures never cover each other.
- **Magnets** are the pink rings with names. Drag one, and what it pulls follows it.
- **Magnets for** picks a facet and puts a magnet on each of its most common values: by
  system (SunOS, ITS, SqueakJS, the browser...), by topic (Morphic, education, live
  programming...), by year, by who made them, or by folder.
- **Search magnet** adds a magnet for any words. It pulls everything whose title,
  description or tags contain them.

## Links to a view

A link can open CraftSpace already sorted. Its address carries the view as search parameters:

- `show=` a tag expression, the same as the Show field: what shows, the rest shrinking to dots.
- `magnet=` a magnet, once for each: words (`magnet=pie menus`) or one value of a facet
  (`magnet=topic:education`). They go in order around a big circle, the first at the top. A
  single magnet goes in the middle.
- `center=` one more magnet, in the middle of the circle.
- `facet=` with no magnets: a magnet on each of the facet's commonest values, like
  **Magnets for**.

For example, `?show=topic:education&center=topic:education&magnet=system:squeakjs&magnet=system:its`
shows the education programs, gathered in the middle, with SqueakJS and ITS on the circle.

A link's view takes the place of the arrangement your browser kept. **Link** in the bar puts the
view you have in the address bar and copies it: what shows and its magnets, which go around the
circle again when the link opens (a magnet near the middle stays in the middle).

## The world

The buttons act on everything at once:
- **Shake** kicks every thing in a random direction. **Explode** blows everything away from
  the middle of the view. **Scatter** throws things to random places. **Grid** lines them up.
- **Gravity** pulls everything down inside walls, with big things heavier than small ones,
  so the small ones roll between them.
- **Swirl** puts a whirlpool in the middle of the view.
- **Fizz** makes everything jiggle, so a crowded space keeps finding better arrangements.
- **Crystal** runs diffusion-limited aggregation: things wander, and stick when they touch
  something that has stuck. Crystals grow from the magnets.
- **Reset** forgets your arrangement and starts again.

**Why some things are bigger**: every thing starts at one base size, and a thing a magnet pulls
grows by how well it matches the magnet's search, up to twice the size for a perfect match. The
big ones are the best matches. The **Sizes** panel sets how much a match grows a thing (0 keeps
everything one size) and the base size. Any one thing can be made bigger or smaller by hand,
with **Size** in its pie or **+** and **−** while you stand on it, and it keeps that size.

**Friction**, in the **World** panel: a thing moving slower than it stops, so nothing quivers at
rest. Raise it to make things settle sooner.

Below the space are panels for every effect (gravity, walls, swirl, fizz, wind, home, crystal and
the world), each setting a slider. The World panel's **center pull** draws things no magnet holds
toward the middle so they don't drift away; set it to zero to turn it off. A button that turns an effect on opens its panel.

Your arrangement is kept in this browser, so the space opens as you left it.
