# The outline and the toolbar — how a machine page is laid out

A machine page (the Apple ][+ now; the PDP-7, the PDP-10 and Micropolis later, each just
another CPU behind the same interface) is organized by one simple idea:

1. **A deep, rich, well-organized outline of everything.** Every control and every view of the
   machine has a home in it, under a heading that says what it is, with a summary that reads
   the same open or closed. Nothing is hidden for good; the outline is where things are found.
2. **People harvest what they want from it.** Any control (a button, a slider, a menu) or
   panel (a group of controls, a view) with a 📌 by it can be put in the toolbar under the
   screen. The same 📌, lit while the copy is there, takes it out again. The toolbar shows a copy; the original stays home.
3. **They organize the harvest for a task.** Controls line up on the toolbar's row, panels in
   a column under it, in the order they were put in, and dragged into another order after.
4. **Then they share views, and move between them.** (To come; see below.)

Where this goes next, the outline starting nearly empty with the rest on a shelf, the base menu,
pies on rows, docks, frames and spaces, is in [WEBTOP.md](WEBTOP.md).

The grain is the person's choice: the whole dance, or just its play button; all of the CPU,
or just the 15 bytes at $C041 that twist the music.

The lineage is HyperLook's warehouses: you leave the original where it is, take a copy, and
use it at home, as your own instance, customized. HyperLook's warehouses were stacks of
ready-made widget sets (window management controls among them). Here the warehouse is the
machine's whole outline, as deep as the machine is, so much more can be taken from it. The
window manager comes out of it too rather than being built beside it: containers to wrap
around panels and compose them, with edges, corners, title bars, tabs and controls, each
itself something to take from the warehouse.

The Korz CPU model and memory are the aisle where debugging things are made: go there to set
a breakpoint on an address or a slot, a watch on a byte, a word or a named variable, or a
view of a stretch of memory, and to monitor them. Each one made becomes something to take: a
breakpoint a toggle for the toolbar's row, a watch or a view a live panel under it. So a
person working on one routine keeps its breakpoints, the bytes it changes and its code next
to the screen, and leaves the rest of the machine in the outline. (Breakpoints and watches
are to come on the page; KORZ-CPU.md has the CPU device declining when one covers its bytes.)

## Page order

Above the fold, for a new player: the › button, the title, the short description, the
screen, the toolbar, then the outline, starting with the screen angel and the game's Play
node, open. What is under the lid (CPU, Memory, I/O, Korz) starts closed. Tags are not shown
on a page that runs a machine; they are in the catalog's lists.

The screen's width is capped so its height leaves the toolbar in the window
(`--screen` in `MicroM8.svelte`), and the toolbar is as wide as the screen, so what is at its
right end (the speed readout) sits under the screen's corner.

## The outline (`Outline.svelte`)

- A node is a heading row and its content. The row: a grip ⠿ (drag onto another row to move
  this one there; Alt+Up and Alt+Down on the title do the same), the twisty button with the
  title, the 📌 if the node's content is offered as a panel (`pin`), `actions` (buttons that
  work closed, like the dance's play), and the `summary`.
- The whole row opens and closes the node for a pointer, a target as wide as the page; the
  keyboard has the twisty button.
- Open and the content's height are kept per node id in this browser (`outline:<id>`). A
  resize bar (12px to grab, 4px to see) changes the height; a double click fits it again.
- The top level's order is the person's, kept per page (`OutlineOrder` in
  `outline-order.svelte.js`: `apple-outline-order`, `pdp10-outline-order`,
  `pdp7-outline-order`). Alt+Up and Alt+Down step over nodes that show nothing now, such as
  the viewer with nothing open. `opened` is how a node starts the first time.

## The toolbar (`toolbar.svelte.js`, `MachineToolbar.svelte`, `Pinnable.svelte`)

- The component that owns a control or panel **offers** it: `bar.offer(id, label, snippet,
  kind)`, in an `$effect`, so it is withdrawn when the owner goes. The snippet takes one
  argument, `true` for the toolbar's compact look (an icon whose tooltip says what it does)
  and `false` for its home. `kind` is `'control'` (the row) or `'panel'` (the column).
- Its home places it: `<Pinnable {bar} id=… />` for a control, `pin={{ bar, id }}` on an
  `Outline` for a panel. The home has the 📌, a switch, in the tab order. On a row it is at the right end, before
  ⧉ (a tab of its own) and ✕ (off the outline), in that order everywhere. ✕ always means "away from here".
- State per machine in this browser (`toolbar-<machine>`): for each id, a bit (in the toolbar
  or not) and an index (its place). Putting one in gives it the place after the last, at the
  left end, always, wherever it was before: the 📌 has one target, and the right end holds
  only what the person drags there (and the defaults that start there, the speed readout).
  Dragging deals the places of its kind out again in the new order, so the other kind's
  order is untouched. Until the person changes anything, the machine's defaults (the Apple:
  reboot, Ctrl-Reset, pause, step, speed, mute, Caps Lock, joystick at the left; the speed
  readout at the right). A default the person's toolbar has never had (one added since they
  arranged it) joins it; one they took out stays out.
- **Layouts, and dragging between them.** The row has a left end and a right end, each a list
  in its own order, and the panels' column is a third: each is a layout, and a drop is a
  layout and a place in it, so moving from one end to the other is the same move as along
  one. A control lands on the end on the pointer's side of the row's middle (a little above
  or below the row counts), a panel in the column.
- **While dragging**, the lifted item dims where it was and a picture of it goes with the
  pointer (of a panel, a small chip with its title, as the whole panel would hide where it is
  going). Where it would land, room its size opens, dashed, and closes again as the pointer
  moves on; where it already is, nothing opens. Places are found against where everything
  stood when the drag began, with the open room counted in, so the room is part of its own
  target (wider, easier to hit) and opening it never moves what the pointer is over: no
  flicker between two places. The room opens and closes in 0.16 s, at once with reduced
  motion. The ends show their outlines while a control is dragged, an empty end too.
- **Handles, anchored.** Each item's handles float just above it, touching its top edge, over
  everything (the screen too, so nothing clips them), with a ring of ink and then paper so they
  show on any background. The ⠿ hangs from the top-left (drag to move; click to go home), the
  ✕ from the top-right (take it out), far apart so a drag does not take it out; on a narrow
  item they meet at its middle. Shown while the pointer is on the item, always where there is
  no hover (with room left above the row for them). Each has its own tooltip. On the row they
  skip the tab order; panels' handles are in it, and the arrow keys on a ⠿ move it.
- `HANDLES` in `MachineToolbar.svelte` lists them by anchor (`top-left`, `top-right`). More
  anchors come later (the other corners, the middles of the edges) and more handles on them:
  connection points with directions, for laying panels out against each other. A ring of
  handles around a point is a pie menu; this is the base pie menus will layer onto.
- **Back to the warehouse.** A click on an item's ⠿, or a ⌘-click (Ctrl-click off a Mac) on
  the item itself, goes to its original in the outline: the nodes it is under open (each
  offer names them, `home`), the original scrolls to the middle of the window, flashes, and
  takes the focus. The modifier press is caught before the control sees it, so a slider
  does not slide and Step does not step. As an editor's ⌘-click goes to a definition. A
  control the viewer's row borrows works the same way when its opener gives it a `seek`: the
  box on an easter egg's video goes to that egg's box in Machine Room Preferences, unflipped.
  Homes in a node that has not drawn yet are looked for every 16 ms for a second, on timers,
  so a tab that is not painting finds them too.
- The speed readout is an item like the others (`readout`, at home in the CPU node beside the
  speed slider). It is a button, so a tap opens its numbers as a card where there is no hover,
  each copy with its own card; and not a live region, as it changes every second.

## The viewer (`WebPanel.svelte`, `web-panel.svelte.js`)

- One per page, a node of the outline like any other: first until it is dragged elsewhere
  (`apple-viewer`, `pdp10-viewer` in the page order), closing to its title. Its row's right
  end (`end` on `Outline`) has the opener's buttons, the link out and the ✕.
- A plain click on a link the viewer can show opens it there, opens the node and scrolls to
  it, even when it is open already; ⌘-click, Ctrl-click and the middle button are the
  browser's and open a tab. Links in About (`CreditOffer.svelte`) carry `data-view`, and
  their name and line as `data-name` and `data-about`.
- What it shows: a YouTube video in its embed player; a GitHub file read from
  raw.githubusercontent.com, which allows it where github.com forbids frames: markdown made a
  page (a folder's, a repository's or a profile's README, a wiki page), text as it is, a PDF
  handed to the browser's reader as a typed Blob; another page in a sandboxed frame. A site
  known to refuse frames (`REFUSES`, found by asking every link in About, 27 November 2026)
  gets a card with its name, its line and a new-tab button rather than a blank frame; so
  does a GitHub file that cannot be read.
- A markdown file's headings get GitHub's names (`data-anchor`), so a link to
  `PDP10.md#the-ka10-as-a-sea` opens at that heading, and the file's own `#` links scroll it,
  inside the viewer only: the page stays where it is.
- A link to `/machine/...` runs that machine inside this one, with its own outline and its
  own viewer, so a tree of machines can be built: About's Yo Dawg section.
- Its height is a grip under it, kept per kind (`web-panel-height-<kind>`): videos as big as
  fits under 70% of the window, pages and files shorter, so the machine stays in sight.

## Windows on the page (`page-windows.svelte.js`, `PageWindows.svelte`)

Besides a browser tab of its own, a node can come out into a window on the page itself, over
everything else, in the manner of gwern.net's popups (Don, 30 December 2026). Every such window
is a frame with a tab at its top left: the title, then its buttons. It is either overlapping, a
normal window moved by its tab and sized by its corner, or full frame, the zoomed window filling
the page; ⤢ and ❐ on the tab, or a double click on it, switch between the two.

- **What goes in one.** A link, in an iframe: a CraftSpace card's click pie opens a post or a
  room In a window (north) or Full frame (east), so the space stays where it was, and its
  Elsewhere slice (west) pulls out to Other tab, Other window and This tab. A Reading Room page
  in a window sends tag links to the room itself and the rest of the web to a tab of its own.
  Or a node pulled out of an outline: its own live elements move into the window and back, so a
  machine's panel keeps running.
- **Pulling a node out.** The ❐ on its row, the row pie's Window (Overlapping or Full frame), or
  the grip or the ❐ dragged off the outline, which puts the window where it is let go. Top nodes
  can by default; a node inside another only when it says `frame`, until a deep node's place can
  always be found again.
- **Where it came from.** The row stays in the outline, saying "In a window on this page", with
  Show it, Full frame and Bring it back here. The window's tab has ⌖, to scroll to the row and
  light it, and ↩, to put the content back under it; its ✕ puts it back too. Escape closes the
  window in front.
- **Kept and shared.** Each window's place, size and mode are kept per id in this browser, the
  links open on the page come back after a reload, and a node that was out goes out again. The
  windows are one piece of the page (`pagePart('windows')`), so recordings, shared pages and ECG
  blends hold them like everything else.

## Stable under the pointer

Nothing moves out from under the person's pointer. Two rules, no exceptions:

- **A control keeps its size whatever it shows.** A count, a speed, a label that changes: give
  it a fixed width and tabular figures, or put the number in its tooltip. A control that only
  sometimes applies stays where it is, disabled, instead of appearing and vanishing.
- **Pressing a button never scrolls the page.** Focusing the screen so typing reaches the machine
  is `focus({ preventScroll: true })`; opening a panel opens it where it is. The page scrolls
  when the person scrolls, when they ask to go somewhere (to a pinned control's home in the outline),
  when they click a link that opens in the viewer, or when something opens unasked that they must see (the grue's video); `reveal` in web-panel.svelte.js.

A pinned panel opens and closes in the toolbar (▾/▸, kept with its place). Closed, it shows its
title and its `brief`, if its owner offered one: a line of what matters and the buttons used
most, such as a program's Start and Quit.

## Nothing the emulator does is a secret

Whatever the page or the emulator does on the person's behalf, beyond the machine itself, is a
setting with a home in the outline (Don, 6 December 2026): named for what it does, with a
tooltip that says why, on or off at first as suits most people, pinnable, kept in this browser,
reset by Preferences, and lit or summarized while it is acting. A behavior nobody can see is
taken for a bug, and one nobody can find is a feature lost: surfacing them shows what the
emulator can do, documents it where it is used, and lets anyone turn it off. This matters most
for what people rely on: speech, music and sound, captions, and the other accessibility aids,
which have to be easy to find, learn, turn on, set up and turn off. The SPARCstation's first two
are Keys at real speed and Escape goes to the Sun too (SPARCSTATION.md, "In the page"); the
Apple's speed, mute and joystick, and the PDP-10's halves, are of the same kind.

## Preferences (`PagePrefs.svelte`)

The last node of a machine page's outline, the way back to how the page first came. Reset the
toolbar puts its defaults back at once. Reset everything on this page forgets what the page keeps
in this browser (the outline's order and folds, panel sizes, views, volumes, the dance's style,
the toolbar; each page lists its keys) and reloads, since each part reads what it keeps as it
starts. What the person made rather than chose is kept: saved music seeds. These stay at home,
out of the toolbar: administration, rarely wanted.

## Prototypes in the warehouse, instances at home

The originals in the outline are prototypes, and what is taken from them are instances that
inherit from them, as Self's objects delegate to their parents. A prototype keeps its own
settings, the defaults of every instance: a slider's range and width, which of the panel's
15 bytes a bit view shows, a watch's format, a map view's overlay. An instance overrides only
what it says it does, and everything else follows the prototype. So a default is changed once,
in the warehouse, for every instance that has not overridden it, and the toolbar keeps only
what is used, with none of the administration that is rarely needed.

Working down the outline is how the settings are found: drill into a prototype to tweak it,
and on the way discover more there to push up into the toolbar. The outline is the place for
depth, the toolbar for reach.

Today an instance is the prototype itself, shown compact: the same snippet over the same
machine state, with no settings of its own yet. The next step is the instance ids under "To
come": each instance a record of its overrides, read through to its prototype's settings.

## Why not a scrolling outline under a fixed screen

Asked: put the outline in its own scrolling box under the screen and toolbar, so Korz can be
scrolled up under the toolbar without changing the order. Not done, because:

- On a phone, or any short window, the screen takes most of the height, and the box left for
  the outline is a slot a few lines high.
- Nested scrolling traps the wheel and the finger: the page, the outline's box, and inside it
  Memory and Korz with their own scrolling panes, three deep. Scrolling stops where the
  pointer happens to be.
- Fitting the page to the window means two scrollbars when the page also scrolls (the title
  and the description above the screen).

What does the job instead: the toolbar, whose panels bring the part wanted next to the screen
(a pinned panel is live there), and reordering the top level. A later choice, for tall
windows only: the screen and toolbar `position: sticky` at the top while the one page scrolls
under them, with the screen's height draggable, so there is one scrollbar and the outline
gets the room the person gives it. Not on a phone.

## Light and dark

The terminal panes (memory, Korz, the speed card) take their colors from `--term-*` in
`routes/+layout.svelte`, each a `light-dark()` pair: black as a monitor's on a dark page (the
catalog), paper on a light one (`/apple2/`). New panes use the same variables.

## To come

- **The current target, and dragging the 📌.** Today there is one place that receives things,
  the machine's toolbar, so it is the current target, and the 📌 by a control or panel
  in the outline know what they act on. A click on the 📌 is shorthand for dragging it to the
  end of the current target's layout that takes its kind. Next, the 📌 itself drags: it
  carries a new instance of the control from the warehouse to any place that can receive it,
  with the same lifting, room opening and drop as moving an item within a layout. Dragging the
  📌 waits for a second place to receive things; with one, the click says all a drag would.
  When there are many places (more toolbars, containers, windows, pie menus), the current
  target is the last one the person dragged something into or selected, so the click keeps
  following where they are working.
- **A list of instances.** Today a control has at most one instance, in the one target, and
  its home shows one lit 📌 for it. Later a control can have many, in many places, each with its
  own view state, and its home lists them: one entry per instance, its tooltip saying where it
  is. Taking one out is then one action among others on an instance (go there, show it, copy
  it, take it out), offered by its pie menu, not the button itself; the entry's icon is the
  instance's own emoji, the top of its MOOLLM semantic token pyramid (emoji, name, summary,
  the whole), chosen by the person or by default. Built now: one instance, one target, one 📌.
- **More anchors on the item**: today `top-left` (⠿) and `top-right` (✕). The other corners
  and the edges' middles take more handles; layouts anchored at points of a container (its
  ends, its middle, its edges) take items, and a drag between any two is one move.
- **Pie menus** layer onto this: the outline and the toolbar are the base they bring closer to
  the hand. A pie menu on a control or panel offers where to put it.
- **Embeddings with their own view state.** Today an id is one control or panel, and the
  toolbar shows the one instance. Next, an id names an instance of an offer (`panel-bits`,
  `map#overlay-traffic`), and the snippet's argument grows from a boolean into a place:
  where it is shown, and that instance's view state (where a map is looking, which overlay,
  its zoom), kept with its bit and index. Then several views of one thing sit side by side:
  Micropolis's whole-city map with different overlays, tile views at different places, each
  marked as a rectangle on a mini map and scrolled by dragging it.
- **Sharing views.** A view is its list of ids, bits, indexes and view states: small enough
  for a link (as `?seed=` and `?poke=` are) or a cartridge's definition, so a game can ship
  with the toolbar its author plays it with.
- **Interpolating between views**, as between music seeds: settings that are numbers move
  smoothly from one view's to another's. Creating or deleting zooms or fades in or out.
- **The PDP-7 page** moves to this outline and toolbar. It has the toolbar, About, and a kept
  order of draggable nodes with the viewer and the dance among them, so About's names and
  sections and the dance's controls (`DancePanel` with `id="pdp7"`) pin there. Still to come:
  its own controls offered with 📌, and Settings folded into Preferences.
- **One set of nodes on every machine**, in one order: viewer; what to do (play, the guide,
  the programs); the terminal or console; the CPU; memory; devices; the dance; the engine;
  snapshots; preferences; About. A node a machine has nothing for says so in a line. The
  engine is the Korz node, titled "Korz: …" on every machine, just before Snapshots or
  Preferences: the Apple's (the emulator; Slots, the slots of each selector that answer the
  instruction at the PC, the ones ruled out and why, and every slot by its guard; the Korz
  browser; the PC and a block's "memory" button opening the Memory node there), the PDP-7's
  (its Slots and its Korz browser, once "Debugging"), and the PDP-10's (the halves switch that
  runs it, the SIMH port it is checked against and would hand floating point to with no unit
  plugged in, what it hands over counted live, and the sea, not built). Snapshots come next:
  the PDP-7's, the PDP-10's and the Apple's (`SnapshotsPanel.svelte`, which any machine can use: it
  takes the machine as two functions, one that hands over a snapshot directory and one that loads
  one, so the PDP-10's goes through its worker). All keep their snapshots on one shelf
  (`snapshot-shelf.js` for the PDP-10 and the Apple), each machine listing its own by cartridge:
  `pdp10-its`, `pdp10-tops10`, `pdp10-tape`, and `apple2plus` for every Apple page, since an
  Apple snapshot carries its own disks. On microM8 the Apple's node says it has none. Missing
  today: a browser in the PDP-10's Korz node once its sea exists.
- **Pinning a sub-tree as a clone in the outline.** Rather than a copy in the toolbar's
  column, a pinned panel could become an outline node of its own at the top, a clone of its
  home with a close box, reordered by its grip like any node; the toolbar keeps the row of
  controls. The viewer is the first node made this way.
- **A node in a window of its own** (Don, 5 December 2026). The base for moving the
  SPARCstation's screens out of the page and back, and later the 340's.
  - Built: `node-window.js` (open, copy the styles, mount, close),
    `NodeWindowHost.svelte`, and `Outline`'s `detach` with the proxy row, which after a reload
    says the node was in a window and offers to open it again. On the SPARCstation page the
    guides, Snapshots and Serial port A have the ⧉, and the screen goes to its own tab from
    "Screen in its own tab" (SPARCSTATION.md, "The keyboard and mouse").
  - A tab, not a popup (Don): a window opened with `window.open`'s features (`popup`, a width) has
    no tab strip, so it cannot take other tabs or join a group, and its read-only address bar
    said `about:blank`. The tab loads `static/node-window.html#<name>`, a blank page of the site,
    which tells the page that opened it (`node-window-here` on its `opener`) and is mounted into.
    The browser's own ways of opening a link do not work for this: in Chrome a tab opened by a
    ⌘-click, ⌘⇧-click or ⇧-click has no `opener` (checked headless), so it cannot be reached
    from the page and would show nothing. So it is a button, and a script can open only a tab in
    front: not one behind, and not a new window (dragging the tab out makes one). A tab behind
    or in a new window would need the tab to run the app itself and get the screen's pixels and
    send its input over a channel (a `SharedWorker` or `BroadcastChannel`) instead of being
    drawn by the page. Not built. Checked headless
    with Playwright: the screen out, drawn, keys and clicks from it, full screen in it, back by
    its button and by its close box; the serial port and a guide out and back. Not built: the
    hidden row, the Window Management API, the drag off the page.
  A ⧉ on the row opens a tab or a window from the page (`window.open` without `noopener`:
  the same origin and the same program), and the node's content moves there. It is unmounted
  here and mounted there with Svelte's `mount` into the window's body, given the node's
  contexts (`getAllContexts`), so nested nodes, their levels and the toolbar carry over. It is
  the same snippet in the same program, so nothing is serialized: what it shows comes from the
  page's state and stays live. State inside its own components starts afresh, as when a node
  is closed and opened. The content is in one place at a time, never two.
  - Behind it, the row stays as a proxy, its summary still live, with "in its window: show it,
    bring it back"; or the row hides, and the window's own bar brings the node back. Its place
    is kept by `OutlineOrder` either way, so it comes back where it was. The window closing or
    reloading brings the content back; the page going closes its windows.
  - The window gets the page's styles: the `<link>` and `<style>` elements copied into its head,
    and watched, since Vite adds them as modules load. One build, so the scoped class names match.
  - Code in the content has to use its own document: `el.ownerDocument` and its `defaultView`
    for listeners, `requestAnimationFrame`, `activeElement`, `pointerLockElement`,
    `fullscreenElement` and `hidden`. The page's frames stop when its tab is hidden while the
    window is in sight, and the speaker's hush (`hidden-hush.js`) asks the page's document.
    `instanceof Element` is false for the window's elements, another realm's, and
    `<svelte:window>` is the page's window. Today there are 10 such `instanceof` checks in 7
    files, 10 `<svelte:window>` and `<svelte:document>`, 25 `requestAnimationFrame` in 11 files
    and 29 `document.*` in 8. So a node offers the ⧉ (a `detach` prop) once it has been checked,
    not every node at once.
  - Pointer lock, full screen and the focus belong to each window, and each needs a click in
    that window, so the window has its own buttons for them. Two windows on two monitors can be
    full screen at once.
  - A window opens only on a click. After a reload, a node that was in one says so in its row,
    with a button to open it again. A tab has no place of its own to keep; the browser puts it
    in the page's window.
  - Dragging the grip off the page could open the window where it is dropped (`dragend`'s
    screen point), if the browser still counts the drag as the click that allows it.
  - The screens: a canvas cannot move, since its drawing was handed to the worker, so each place
    makes a new one and tells the worker (`view` and `unview`, by slot). The 340 draws on the
    page's thread, so in a window it would run on the window's frames.
  - Micropolis (Don, 5 December 2026), once it is a cabinet CPU whose core is the city map
    ([ARCHITECTURE-AND-LINEAGE.md](../../packages/cabinet/ARCHITECTURE-AND-LINEAGE.md)): its
    views are nodes like any other, so the whole-city map, a tile editor and the overlays
    (the embeddings with their own view state, above) can each go to a window and a monitor of
    their own, all views of the one city.
- Reordering the toolbar's row from the keyboard (its handles skip the tab order now; a
  roving tab stop over the row would give them one).
