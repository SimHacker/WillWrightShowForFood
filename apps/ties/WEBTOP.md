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
gwern.net's popups and transclusions, Ted Nelson's transclusion and side-by-side documents,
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
- **Places** (`places.svelte.js`) [new]: the page's index of its places, every outline node with
  its title and the node it is in, registered as it is drawn and kept once seen, with `goTo`,
  which opens the nodes on the way and brings the place into view. The first thing every later
  way in is built on.
- **The places pie** (`PlacesPie.svelte`) [new]: the places as nested pie menus, from
  MicropolisCore's `@micropolis/pie`: the top places in Blender's order, at most eight to a pie
  with the rest behind "More…" (the outline's order taken as the order of importance), each
  place with places in it a submenu whose first item goes to it and whose way back is pinned
  opposite the direction it was opened in. It opens on the mouse's side buttons anywhere on the
  page (kept from the browser's back and forward) or from the toolbar's ◔ Places, pressed and
  flicked; from the keyboard, Enter on Places, then the arrows to aim, Tab to step, Enter to
  choose, with what is current spoken to a screen reader. Checked headless
  (`scripts/places-pie-check.mjs`): by pointer and by keyboard, a choice bringing its node into
  view, the side button.

## Where it goes

Each step is small and leaves the page working; the order may change as the pieces show what
they want to be.

1. **Pies over everything offered.** The places pie lists places; next, the controls and panels
   each place offers (`bar.controls`, by their homes), so a control can be used from the pie
   itself: a checkbox toggles, a button presses, a slider takes the pie's pull-out distance as
   its value. Using a control through a pie is the same command as using it at home.
2. **A place's pie on its row.** The outline row's own pie (press and hold on its title): open,
   close, to its own tab, into the toolbar, pin a copy, go to its parent and children. The 📌,
   ⏏️ and ⧉ become slices of it, as OUTLINE-AND-TOOLBAR.md's "To come" foresaw ("A pie menu on
   a control or panel offers where to put it").
3. **Pinned pies as containers.** A pie pinned up stays as a panel; its empty slots are drop
   targets (`data-slot`, in `PieMenu.svelte` already). Drag a control, a panel or a place into a
   slot to put a reference there; drag one out to take it. Drop on the centre to make a
   submenu. Menus become bags inside bags, and a pinned pie is a toolbox the person made.
4. **Dragging the 📌, and the current target** (OUTLINE-AND-TOOLBAR.md, "To come"): the pin
   carries a new instance from the warehouse to anything that receives it: a toolbar row, a
   pie's slot, an outline node, a window's edge.
5. **Containers of every kind, one protocol.** Rows and columns, a window's edges (Blender's
   and PSIBER's edge strips), sidebars inside and outside the page, a tiling layout, a freeform
   space of overlapping windows, a pinned pie, an outline node. Each takes items by the same
   drop and gives them by the same drag, with references and objects told apart. A frame
   (FRAMES.md) wraps whatever is put in: title, tab, close, pin, its concern's commands.
6. **Tabs that are icons that are windows.** A collapsed thing is its tab; a tab can be an icon
   (its emoji, the top of its semantic pyramid); an opened one is its panel, attached or in a
   window of its own; a closed window's icon keeps drawing (ROUND-WINDOWS.md, "iconify keeps
   drawing"). PSIBER's tabs could sit on any edge of a window; so can these.
7. **Rooms and a scrolling desktop**, as vwm gave OpenWindows: arrangements of all this saved as
   view records (the toolbar's ids and places, as OUTLINE-AND-TOOLBAR.md's "Sharing views"
   describes), switched between, panned across, shared as links, and joined to the cabinet's
   rooms of people and machines (packages/cabinet/WORKSTATIONS.md, VIRTUAL-NETWORK.md).
8. **Transclusion and popups**: any place, panel or document shown inside another, live, as
   gwern.net's popups show a link's target and Ted Nelson's transclusion shows the source with
   its connection drawn.

## To watch

- The pie needs the screen edge handled: opened near the bottom, the south slice's list runs
  off the window. MicropolisCore's virtual-pointer-and-pie-cursors.md weighs clamping the menu
  against bringing labels to the pointer.
- The places are known only once drawn. A node could declare its children's titles without
  drawing them, so the pie knows a closed node's insides.
- "More…" keeps each pie to eight, but it groups by position in the outline, not by meaning.
  Grouping the outline's nodes into a few named top places (the machine, its screens, its
  devices, looking inside, the guides) would give submenus people can predict; the outline's
  order is only a stand-in for importance.
- The three-surface rule (keyboard, pie, direct manipulation, one command) holds for going to a
  place; it does not yet hold for the outline's own operations (open, close, move, pin, detach),
  which are still only buttons on the rows.
