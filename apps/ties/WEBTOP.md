# The webtop, from the ground up

The machine pages have grown more panels than an outline can comfortably hold. The outline was
scaffolding: a place for everything, found by reading down. This file is where it goes next. The
outline's rows are tabs for the panels they open; tabs are icons; any of them can open in place,
in a tab of its own, in a pie menu, on an edge, in a room. Things are taken out of menus and put
into other containers, as items in nested bags, and every container is one of the same kinds of
thing. What owm and vwm did for windows inside the emulated SPARCstation, the page does for its
own parts, outside it.

It is moollm's webtop ([designs/webtop/](https://github.com/SimHacker/moollm/tree/main/designs/webtop))
growing out of a working page, and it keeps that design's words: frames and concerns, the view
record, the warehouse, the dispenser, the reference and the object, the card and its rungs.
Lineage: HyperLook's warehouses, NeWS and owm's tab windows and pie menus, PSIBER's spikes,
Gwern Branwen's gwern.net (its popups and transclusions, and the whole idea of publishing your
life's work -- and other people's -- as a site like that), Ted Nelson's transclusion and side-by-side documents,
Kando's menu editor, the bags of Ultima Online and Glitch.

## Principles, as the webtop designs state them

- **Every operation three ways**: keyboard, pie menu and direct manipulation, all calling the
  same named command (TREE-NAVIGATION.md, "the three-surface invariant"). The outline, the
  toolbar and the pies are views of one command set, not three systems.
- **A popup is a window**, and should be a real one from the start (gwern/README.md): pinning is
  a flag on the same object, not a different kind of thing.
- **Window management is one concern among others, not the landlord** (FRAMES.md): a frame wraps
  a view and adds commands from its concern; containers nest and merge them.
- **Degrading to plain readable HTML** is inherited absolutely (gwern/README.md): the outline
  stays, as the readable form and the table of contents of everything else.
- **Take a reference or take an object** (PLAYABLE-CORPUS.md, DISPENSERS-AND-SOUVENIRS.md):
  dragging out of a menu leaves the menu as it was and gives a live reference (TAKE REF, weight
  nothing), or moves the thing itself, editing the menu (TAKE OBJECT). Both are always
  possible, and the person sees which they did.

## What is there (17 December 2026)

- **The outline** (`Outline.svelte`): every control and view of a machine has a home, in nodes
  that open, close, reorder, resize, and move into tabs of their own (`node-window.js`).
- **The toolbar** (`toolbar.svelte.js`): a component offers a control or panel as a snippet that
  draws compact or at home; 📌 puts a live instance in the toolbar, the prototype staying home
  in the outline (OUTLINE-AND-TOOLBAR.md, "Prototypes in the warehouse, instances at home").
- **Places** (`places.svelte.js`): the page's index of its places as they are drawn, with `goTo`,
  which opens the nodes on the way and brings the place into view.
- **The shelf** (`shelf.svelte.js`) [new, on every machine's page]: below.
- **A guide to all of this for the people using it**:
  [packages/cabinet/guides/machine-room.md](../../packages/cabinet/guides/machine-room.md), in
  every shelved page's Guides.
- **The base menu** (`PlacesPie.svelte`) [new]: below.
- **The row's pie** (`Outline.svelte`) [new, on every machine's outline]: below.

## The shelf: an outline that starts nearly empty

Don, 17 December 2026: "There are way too many top-level items in the emulator user interfaces.
It's overwhelming when I would rather it come up with very few, just the essential ones for each
app. [...] the outline will start pretty empty at first. And you'll just have the main stuff you
need to work with that application. Or that window system or that computer. And you
incrementally open stuff up. But you can find out what is possible to open."

- **The page says what exists**: each place with its id, title, hint and group (guides, this
  program, keyboard and mouse, screens, the machine, network and serial lines, looking inside,
  this page).
- **The layers say what starts out.** The input stack's `places` option
  (`packages/cabinet/input/layers/sun.yml`) names the places or groups that begin out, the ones
  listed first in the menu, and the groups in the menu's order. A machine's layer sets the base;
  a window system's or a program's layer adds its own, so Multi Player SimCity's entries start
  with SimCity's console out, and every entry starts with its own guide. A catalog entry already
  names its layers (`runs.input`), so nothing new is needed per entry.
- **The person brings out and puts away.** Choosing a put-away place in the base menu brings it
  into the outline, opens it and goes to it; the ✕ on a row, or "Put away" on its pie, puts it
  back. Kept per entry in this browser; Preferences forgets it with the rest.
- A node with a screen showing in it can't be put away.
- On the Apple ][ (`input/layers/apple2.yml`), a program's own places start out: Little Computer
  People's page starts with the screen angel, which holds the game's guide, and Play; a bare
  Apple starts with its disk drives.
- Going to a place brings it out first if it is put away, from anywhere: the toolbar's find in
  the outline, a link from the Korz browser into Memory, a link into the viewer.
- A new visitor to a SPARC page sees one node, its guide, where there were nineteen, and under
  it a line saying how many places are put away, in which groups, with 🥧 Places in it.
- For whoever wants it all: "Everything out" and "Back to the start", in the menu under This
  page.

## The base menu

One menu from which everything on the page can be found and opened: 🥧 Places in the toolbar, a
right press on the page's background (Shift-right-click is still the browser's own menu), the
mouse's side buttons anywhere, and Enter on 🥧 Places from the keyboard.

- This page's own guide and this program's places come first, then the groups, each a submenu,
  the deep ones (looking inside, this page) last. At most eight to a pie.
- A place that is put away is marked ＋; one that is out and has nodes in it is a submenu, whose
  first item goes to the place itself.
- Each item's description shows beside the pie while it is current (and is spoken), so the menu
  explains itself to someone reading it for the first time, and is out of the way of someone who
  flicks.
- Today every place is one of a kind: choosing it opens the one there is, or goes to it.

## The row's pie: each frame's view menu

Every outline row is a frame, and has the frame's view menu, as PSIBER's tabbed frames had: a
pie of what can be done with any frame, the same directions on every one. It opens from the
row's handle, an emoji at its left end big enough to point at (each node can choose its own,
🎬 for Play; 🥧 otherwise, the pie being the sign of a menu): press it and flick, or click it and the menu stays up to be clicked
in. A right press on the row, or the Menu key (or Shift-F10) on its title, opens the same pie.

- the centre opens or closes it;
- up and down move it; left puts it away; right gives it a tab of its own; up and right pins it
  into the toolbar;
- down and left is Places, the page's whole base menu, from any frame;
- down and right is kept for the content: what the thing in the frame publishes on its frame
  (`menu` on `Outline`), as a submenu named for it. The PDP-7's Play node publishes Demo,
  Record, Replay and Download, the same as its row of buttons.

A row leaves empty what it can't do, so the directions never move. The content decides for
itself whether, where and how it pops up any other pie in response to a click on it.

Next for the frames: drag any item from any of these menus onto the frame to make it a button
there; the same handle and view menu on the toolbar's slots, on tabs and on panes.

## Peeking: a frame's menu shows what it holds

A frame's content publishes more than commands on its view menu (Outline's `menu`): readouts of
its state, which are not choices, and submenus of more of them. Pressing a frame's handle and
flicking to its content's submenu is then a way to look at a panel without opening it, and to
let go and be back where you were. On the SPARC page: the screen (lock, full screen, its own tab,
the screens, whether the pointer is locked), Run (how long and how fast it has run, the speeds
as a dial, L1-A, keys at real speed), the disk (what has been read and written, and a note on how
the disk is fetched) and the network (its name, the other machines). A submenu whose items are a
scale (`ordered`) goes clockwise like a dial; a readout that is text to read (`wrap`) is drawn
below the pie as its note, as a card is, as Don's Punkemon pie menus showed whole cards.

Next for readouts:

- **Hypertext in readouts.** A note can be hypertext: text with links, pictures with shaped
  links in them. A link calls back into the menus: it opens a submenu, a tab, a panel, or a
  browser where the "put the next browser here" cursor says, the way a reading list opens its
  next item.
- **A pie on every link: where it goes, and where to put it.** As HyperTIES did, a link says
  where it leads before it is followed. Its pie has the destination's description as a readout
  in the bottom slice (choosing it does the default: follow the link), and the other slices
  choose the disposition: replace what is here, open in a tab or a window of its own, append to
  the reading list, open as a panel in the current list being browsed, insert at the outline's
  cursor, or push onto the stack of the programming-by-demonstration environment, which brings
  the link's metadata, and its contents if wanted, into the LLM's attention. The same
  directions on every link, so a flick is a habit.
- **Graphs and widgets** as readouts (`widget`), for a value over time.
- **Dragging an item out** onto a frame or the toolbar to make it a button there.

**The page's handle.** Every machine page has a handle in its bottom left corner, 🥧, that is
always there: nothing closes it, nothing puts it away, so the page's menu (Places, with its
commands) can always be reached, whatever has been put away or taken out of the toolbar.

## Moving attention: what OpenLaszlo taught

OpenLaszlo drew corner chevrons around the text field that had the keyboard's focus, and when Tab
moved the focus, the chevrons' box animated from the old field to the new one (Don's account).
It worked and was practical: it served the person by taking their eyes where the focus went,
and was not decoration. The rules it followed are the webtop's for anything that moves: the
keyboard's focus, a cursor, the machine's pointer, an agent, a sprite, a tool, a guide taking
someone through the page.

- **Move first, then show the move.** The state changes at once (the focus is in the new field,
  the key goes there); the animation follows and never holds anything up.
- **Short.** A few hundred milliseconds, enough for the eye to follow and no more.
- **Reoriented in flight.** If the target moves again before the animation ends, it turns from
  where it is toward the new place; it never finishes the old trip first or jumps.
- **From where the eyes were to where they should go.** It starts at the old place, so it can be
  followed, and ends exactly on the new one.
- **Only for moves the person didn't make with their own hand.** Their own pointer motion needs
  no animation; a focus that Tab moved, a cursor that came back by itself, a guide that went to
  the next place, do.

**The pointer's homecoming.** When a pointer lock ends, the system pointer reappears where the
press was, which the browser can't change, while the machine's pointer or the pie's virtual
cursor may have moved on (a window dragged in OpenWindows, a pie released far out). The page
remembers where the press was and, as the lock ends, draws the way home: a line from where the
virtual cursor was to the press point with a repeating gradient running along it toward home,
or the cursor itself animated back, by the rules above. The press point is usually the object
the menu was opened on, so the eyes come back to it.

**Echoing the stroke (to try).** While the homecoming animation runs, the motion the person
makes is buffered, not lost or applied out of sight. When the animation ends, the buffer is
played back quickly from home (with any motion arriving meanwhile added to its end) until it is
empty, and then the cursor is in real time again. The person sees the stroke they just made,
echoed back, and nothing they did was thrown away. For a machine's screen the machine's
pointer is moved home first (to follow the system pointer again), and the line shows the jump
it made.

## Pies and the machine's screen

For now, no page pie opens over a machine's screen or while the pointer is locked
(`pieAllowed`, places-menu.js): a right press there and the mouse's side buttons are the
machine's. Pies there should work better than anywhere, since under pointer lock the page draws
the pointer itself and can put it where it likes: open a pie at the machine's pointer, warp the
virtual cursor to its centre, draw the cursor and the pie in the same layer, and give the
pointer back where the choice left it. That goes on the pointer-lock and virtual-cursor module
the SPARC page already has, which also works without the lock.

A pie opened by a mouse press takes the pointer while it is up (pointer lock, on by default;
"Pies hold the pointer" in Places turns it off, for this browser): it tracks pure motion from its
drawn centre with a cursor of its own, can be drawn wherever it fits, and lets go when it
closes, when the system pointer comes back where the press was. Touch, pens and keys never lock.
The way back to the press point is drawn later, with the virtual cursor.

Without the lock, off the screen, a pie too near the window's edge is drawn moved inward to fit. The real pointer
can't be moved, so while the press that opened it is held, a flick is tracked by motion as if the
pointer had been warped to the centre, a ring marks that place, and a label the real pointer is
on still wins; once clicked up, the pie follows the real pointer. While a pie is up, a press or a
click on it is its own and never reaches the page under it, nor does the click after a choice.
A pie is made when it opens and kept while it is up, so the page changing under it (a demo
starting) doesn't take it back to its top.

A toolbar control has the same kind of pie (a right press on it, or the Menu key on its grip),
with moving along the way the toolbar is laid out: left and right along the row, down to take
it out (back to the outline below), up to find its home there, and the other end of the row up
and right. The rule for all the management pies: moving follows the layout's own axis, and away
is across it.

## Where it goes

Each step is small and leaves the page working; the order may change as the pieces show what
they want to be.

1. **The shelf per program.** Every machine's page has the shelf now, each with its machine's
   layer file (`input/layers/sun.yml`, `apple2.yml`, `pdp7.yml`, `pdp10.yml`). Per program,
   through layers a catalog entry names (the Apple's programs don't name layers yet, so today
   every Apple program gets the Apple's plan): a guide to the Apple ][ itself, which doesn't
   exist yet, next to each program's own; Zork's page starting with Zork's guide. Deep groups everywhere, kept out of the way until asked for: the debugger and
   live coding (Korz, slots, breakpoints), memory, music and the dance, voices and speech,
   customizing the interface.
2. **About as a tree in the menu.** About is one big node with a tree inside it. Its sections
   come from `CREDITS.yml`, so the menu can list them without drawing them, as a submenu of
   submenus: reach in for one section (a person, a machine's history, a paper) and bring just
   that out, into the outline, a side, or a tab of its own. Guides and documentation the same:
   a guide's headings as its submenu.
3. **Where to bring it out.** Choosing a place brings it to the outline today. The menu item's
   own pie (press and hold on it, or a second ring) offers where: into the outline, the toolbar,
   a side of the window, a tab of its own, a window of its own, another room. "Open in another
   tab" is the one people want most, and works already from the row (⧉).
4. **One of a kind, and many of a kind.** Two kinds of thing live in menus:
   - **One of a kind** (a machine's disk, its preferences, Snapshots): it stays in the menu;
     choosing it opens the one there is, or goes to it.
   - **Many of a kind** (a view of a screen, SimCity's map and editor windows, a memory view at an
     address, a watch): the menu holds the thing to make them from. Choosing it makes an instance
     (the first of each comes for free); taking one out leaves the maker behind. The menu also
     lists the instances there are, to go to. Don, 17 December 2026: the item for such a thing
     is a submenu listing each one there is (choose it to go there; its own submenu to bring it
     here, delete it, or pop up its menu), plus one for "create new". This is OUTLINE-AND-TOOLBAR.md's prototypes and
     instances, and the webtop's dispensers (`TAKE REF` and `TAKE OBJECT`), with the shelf as
     the warehouse. A menu can be configured either way for a thing: live in the menu, or brought
     out with a pointer left behind.
   - First users: a second view of one screen (two views of a cgthree, each zoomed or cropped its
     own way, SCREEN-VIEWS.md), and several screens each with several views.
5. **The top of the page joins in.** The screens and the toolbar's rows of controls sit above the
   outline and outside it, laid out by wrapping. They become places like the rest: a screen is
   a view in a frame; the toolbar is one command bar among several.
6. **Command bars made of anything.** Any widgets composed into a bar, as the toolbar composes
   offered controls now; bars placed along an edge, hidden, opened, and slid out; more than one
   bar; a bar a program's layer provides (SimCity's tools) beside the person's own.
7. **Docks on the inside and the outside of a frame.** A bar or a widget docks on an inside edge
   of a window, as a sidebar or a strip, or on an outside edge, hanging off the frame like a
   tab. PSIBER's tabs sat on any edge of a window, and the edge carried meaning; so can these.
8. **The frame as a membrane.** Don: "like a cell has a membrane, and these protein machines
   that float in the lipids to bring protons or chemicals in and out. So the idea is a window
   frame can be put into an outline, or it can be brought out into a window, or it can be used
   as a sidebar. And those communicate with the outside world with these sockets or tabs." A
   frame (moollm's FRAMES.md: a wrapper that adds one concern's commands to a view) is the
   membrane; what sits in it, facing in and out, are its sockets: a tab, a pin, a connector to
   another frame, a handle. The same frame lives in an outline node, a window, or a side, and
   what passes through its sockets doesn't change when it moves.
9. **The tab is the handle.** A tab is what a collapsed thing shows and what a person grabs:
   attached to its frame, or detached and living somewhere else (a tab bar, a pie's slice, an
   edge) while still being the way to its frame. Tabs are icons; an icon keeps drawing
   (ROUND-WINDOWS.md).
10. **Arranging the screens.** What people most want to arrange is the machine's screens: side
   by side, one large and one small, in tabs, across monitors, full screen. WORKSTATIONS.md has
   the pointer crossing them; this is their layout, saved and switched as below.
11. **Spaces to compose in.** The outline is one; then tiled rows and columns, sidebars, a
   freeform space of overlapping windows over everything, and designated spaces: rooms and a
   scrolling virtual desktop, as vwm gave OpenWindows, each a view record that can be saved,
   switched to, panned across and shared as a link, and joined to the cabinet's rooms of people
   and machines.
12. **Pies for all of it.** The row's pie is the first of the management pies. Next: a pie on
    every tab and frame (the same directions as the row's, plus where to dock); on a bar (hide,
    slide, which edge); on a pie itself (pin it up, edit it); on the background of a space (new
    window, arrange, which room). The same directions mean the same things on all of them.
13. **Pinned pies as containers, and dragging.** A pie pinned up stays as a panel; its empty slots
    are drop targets already. Drag a control, a panel or a place into a slot for a reference, out
    of one to take it; drop on the centre to make a submenu. Menus become bags inside bags, as in
    Ultima Online and Glitch, and what is dragged out of one drops into an outline, a row or
    column, an edge, a tab bar, a tiled or freeform space.
14. **Transclusion and popups**: any place, panel or document shown inside another, live, as
    gwern.net's popups show a link's target and Ted Nelson's transclusion shows the source with
    its connection drawn.

## Tab windows: a pie menu window manager

The page's windows (`PageWindows.svelte`, `page-windows.svelte.js`) are tab windows, after the
tab window frames of NeWS and TNT, the NeWS Toolkit, which had pie menus to move, size and fold
them. TNT did some of what follows; a good pie menu window manager should do all of it, and that is
what this is, built a layer at a time, in the order each needs the last.

**1. The tab is the window's icon [built, 2 January 2027].** A window is a body with a tab standing
on its top edge at the left, like a folder's tab: its title, then its buttons. The window's shape
is the tab and the body; the strip beside the tab is not the window, and clicks go through it. A
tab wider than its window sticks out past the edge. ▾ folds the window down to its tab, and ▸, or a
double click on the tab, opens it again; folded, the tab alone is the window, its icon, to drag
about. The fold is kept with the window's place and size, and in recordings.

**2. Panels put their own things in their tabs.** A panel can put icons, buttons and a pie menu in
its tab, so a folded panel still works: a speed control, a play button, a small live view of the
program's state, all without opening it.

**3. Tabs into containers.** A folded tab dragged into a list, an outline row, a pile, a bag or
another window's tab strip goes there, as the thing it stands for. This is the webtop's take a
reference or take an object, above: the tab is the handle for either.

**4. Dragging into pie menus.** The drag and drop gesture works with pie menus: drag anything into a
pie, move around inside it, and drop it on one of its items. Dropping a thing on "Reading list"
saves it there; on "Open in" a window, opens it there; on a magnet, makes it one of the magnet's
things. While a thing is dragged over a pie, the pie shows what dropping on each item would do,
and an item that can't take it says why, as a disabled item does
([pie-menu-design](https://github.com/SimHacker/MicropolisCore/tree/main/packages/pie)).

Dropping in a pie can also edit it. Drop a thing on any receptive item and the item takes it; drop
it between items, in an empty slice, and it becomes a new item of the pie, one that opens or does
that thing; drop a group of things there and they become a new submenu. So a pie is built by
dropping things into it, the way Kando's editor builds pies, and what you drop stays a live
reference or moves as the object itself, as everywhere in the webtop (take a reference or take an
object, above).

**5. A pie menu on the tab [built, 2 January 2027: a right press on the tab].** The tab's own commands in a pie, the same named commands as its buttons
and keys: fold, full frame, move, size, back where it came from, close. Each button stays, for
the people who want it.

**6. Commands that ask for a gesture.** Choose Move from the tab's pie and the window follows the
pointer without a button held, until you press down, which engages it, and drag the whole window.
Choose Size and the nearest corner or edge follows, the same way. TNT's pie menus worked this way.

**Interactions are objects.** An ongoing task, like dragging out a rectangle or sizing a window,
is not a loop hidden inside an event handler, as in early MacApp code. It's a real object: an
ephemeral cursor, with a lifetime. While it lives it grabs the mouse or other input devices, and
when the task is done it goes. Because it's real:

- **You can pause it and come back.** Put a resize down halfway, do something else, and pick it up
  again. It can even survive saving and restoring the world.
- **Its settings are parameters you can edit,** paused or not: which window, move or size, which
  corner or edge, the grid size, the constraints it respects.
- **It can be saved,** into a menu, to make again later with your favorite settings, or bound to a
  particular target. With its target already filled in, you don't have to select something first:
  it's a remote control for one specific thing. You can always retarget it.
- **It steps between targets:** next and previous through all the things of that kind, like the
  HyperTIES property sheet that edited every object of a type in turn.

**7. Constraints while moving and sizing.** A window's minimum and maximum size, the screen's
edges, and a grid where the content wants one, such as a terminal's character cells, so a
terminal window sizes a column or a row at a time.

A window can also be held to an edge: pinned on a spike, snapped into a groove, against the side of
the screen, or alongside another window. Then it moves only along that edge. If the edge moves, as
when the other window is dragged, it follows, a connected sub-window riding along beside it, not
clipped inside it but saddled up alongside ([SPIKES.md](../../packages/craftspace/SPIKES.md#spikes-lining-things-up)).

**8. Tabs anywhere, and many of them.** Configure the tab on any edge of the window, justified at
either end or the middle, or at any proportion along the edge, and drag it along the edge to move
it. Then more than one tab along an edge, with rules for placing them, sizing them, and shrinking
or hiding them when they don't fit.

For now there is one tab, on the top edge, left justified, as wide as it needs to be, and it is
the window's icon.

## From gwern.net's popups: what our windows still lack

gwern.net's popups, grown by Said Achmiz and Gwern Branwen from Lukas Mathis's 2010 popup footnotes
(public domain), are the best windows-from-links on the web. Ours have overlapping and full-frame modes, moving by the tab,
sizing by the corner, and front-to-back order. These are theirs and not yet ours, for the pass on
window management, the outliner, other windows and tabs, full screen and pointer lock:

- **Previews on hover.** A link previews after a short delay (theirs is 750 ms) and fades out when
  the pointer leaves, unless it is pinned; a click still opens it for good.
- **Nested previews.** A link inside a preview previews in turn, as a stack, and the stack folds
  away as the pointer leaves it, ancestors last.
- **Pin.** A preview becomes a window that stays.
- **Collapse.** A double click on the title bar rolls a window up to its title bar, and back.
- **Minimize.** To a row along the bottom of the page; with Alt, every window at once.
- **Zoom to a place.** A window fills the left or right half, the top or bottom half, a corner, or
  the whole page, from its title bar's zoom menu or a key, and goes back.
- **Resize from any edge or corner,** with the cursor showing which.
- **Keys on every title-bar button,** shown in its tooltip.
- **Loading and failed states,** drawn in the window, and a wait cursor on the link while it loads.
- **Scroll to the anchor** a link names, inside the window.
- **Popins on phones:** the preview opens in place, under the link, where there is no hover.
- **Section and footnote previews:** a link to a part of a page shows that part, transcluded, not
  the whole page.
- **Annotations:** a link to another site previews a summary kept for it, with the source's
  title, authors and date, and a local archived copy when the original is gone.
- **Link icons** that say what a link leads to (a PDF, Wikipedia, a video) before it is followed.
- **Image focus:** a click on a picture shows it large over the page, with the next and previous.
- **Sidenotes** in the margin on wide screens, footnotes on narrow ones.
- **Reader mode:** the page without its furniture, for reading.

https://gwern.net/design

https://github.com/gwern/gwern.net/blob/master/js/popups.js

## To watch

- The places are known only once drawn. A node could declare its children's titles without
  drawing them, so the pie knows a closed node's insides.
- "More…" keeps each pie to eight, but it groups by position in the outline, not by meaning.
  Grouping the outline's nodes into a few named top places (the machine, its screens, its
  devices, looking inside, the guides) would give submenus people can predict; the outline's
  order is only a stand-in for importance.
- The three-surface rule (keyboard, pie, direct manipulation, one command) holds for going to a
  place, for a row's own operations (its buttons and keys, its pie, dragging its grip), and for
  the toolbar's slots (arrow keys, a right-press pie, dragging).
- Where the PDP-7's cabinet is embedded in an article, it keeps its whole outline: the shelf is
  for the machine's own page.
- A right press on the page now opens a pie, not the browser's menu, except with Shift. Worth
  watching whether people miss the browser's menu on text they want to copy from a guide.
