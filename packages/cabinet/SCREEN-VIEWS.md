# Views of a screen: crops anywhere on a page, and the map advisor

This is a design (Don, 12 December 2026). A machine's screen is one canvas in its page today.
A **view** is any rectangle of a screen, drawn live wherever a page wants it, as many as it
likes, from the one machine. The first use is SimCity's **map advisor**: a document with a
live picture of each map overlay between paragraphs that say what it shows, written by an LLM
from the picture and the city's numbers, refreshed as the city changes.

## Views

The SPARCstation's worker keeps each screen as an `ImageData` and draws the rows that changed
into the screen's canvas, an `OffscreenCanvas` it was handed
([sparc-worker.js](../../apps/ties/src/lib/sparc-worker.js), `view()` and `draw()`). A screen
can have a list of views instead of one, each with a canvas and a rectangle: for each, the
changed rows that fall inside it are drawn with `putImageData(image, -x, -y, x, lo, w, n)`.
The rest of the screen costs that view nothing, and a screen nobody shows (a second screen
used only for maps) costs nothing but its emulation.

- **Crop by pixels**: `screen`, `x`, `y`, `w`, `h`, and a scale (`2` for whole pixels twice
  the size, `fit` for the box it is in), with `image-rendering: pixelated`. The base case.
- **Crop by window**: for SimCity, a view can name the window instead, "the map whose overlay
  is Pollution Density", and ask the control port
  ([VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md#inviting-players-one-click-to-invite-one-link-to-join-don-12-december-2026))
  where it is (`winfo rootx`, `winfo rooty`, `winfo width` and `winfo height` of the map's
  view, and its `MapState`). It asks again when the window moves, so a player can rearrange
  the screen without breaking the document.
- **In a page**, a Svelte component, `<ScreenView machine screen crop>`, any number of them,
  in any layout; and in the markdown the cabinet's documents are written in, a link form
  that becomes one.
- **In another tab**, a view gets its pictures from the machine's page as `ImageBitmap`s of
  its rectangle, over a `BroadcastChannel`, at a rate it asks for.
- **On another computer**, through the room: the projector's pictures, cropped, or a WebRTC
  video track of the view.

## Clipped to a window's shape (Don, 12 December 2026)

A crop is a rectangle; NeWS windows need not be. A NeWS canvas takes the shape of a path with
`reshapecanvas` (`eoreshapecanvas` for even-odd): Don's round pie menus (`PieMenus/Misc/pie.ps`,
`c reshapecanvas`), the eyes, HyperLook's lava lamp and pizza tool. (`clipcanvas` is the other
one, the clip for drawing inside a canvas, as in `damagepath clipcanvas` while repainting; it
says nothing about the window's outline.) A view of such a window can be clipped to that
outline, so on the web page the lava lamp is a lava lamp, with the page behind it, and text can
wrap around it with CSS `shape-outside`.

What the page needs is each shaped window's outline, where it is on the screen, and whether it
is showing, and the guest knows all three. Two ways to ask it:

- **The X server.** In OpenWindows 3, NeWS canvases are also X windows. If `xnews` has the
  SHAPE extension (`xdpyinfo` will say), a small X client on the guest asks for each top-level
  window's geometry and shape rectangles and sends them out when they change. That sees every
  shaped window, NeWS or X (`oclock`, `xeyes`), however its code was written.
- **NeWS itself.** Define `reshapecanvas` and `eoreshapecanvas` again, early (in `.user.ps`),
  as procedures that note the canvas and its path (flattened, `pathforall`) and then do the
  original. Code loaded after that and `bind`s itself (HyperLook, its stacks) binds to the new
  procedures, since `bind` replaces only names that are operators; code bound before them
  (NeWS's own start-up) is missed. A NeWS process then reports the noted canvases' places
  (`getcanvaslocation`, up the parents) and whether they are mapped, a few times a second.
- **Inside `xnews`, from outside the guest (later).** Find the C function behind the
  `reshapecanvas` operator in the `xnews` binary and override it from the emulator: when the
  CPU is about to run that address, a slot reads the canvas and its path out of guest memory,
  notes them, and lets the original run. Nothing is missed, NeWS's own start-up included, and
  the guest is not changed at all. The function is found by reading the binary: its symbol table
  if it kept one ([symbols.ts](src/sparc/symbols.ts) reads a.out tables), otherwise NeWS's
  table of operators, which pairs the name "reshapecanvas" with the function's address. The
  same reading can also produce a patched `xnews` that reports the shapes itself and runs on
  the plain emulator, or on a real Sun. Not yet: it wants the overrides described in
  [SPARCSTATION.md](SPARCSTATION.md#overrides-at-an-address), and it is the demonstration that
  a historical program nobody will change again can still be hooked, by analyzing it.

Either way the outlines leave the guest over the cabinet's network
([VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md)), a connection to the adapter at `192.168.60.1`, so
this waits for the adapter to take TCP connections (the LANCE carries frames to it, so far
only ARP and ping). The page draws the view through the outline (a canvas
clip, or CSS `clip-path` with the polygon) and keeps it in step as the window moves. A view
shows what is on the screen within the outline, including anything covering the window, so a
window meant to be shown off sits on top, or alone on a screen nobody looks at, as the map
advisor's maps do.

## The map advisor

A player's second screen (`player1:0.1`, or the host's `:0.1`) holds six Overall Map windows
in a grid, three across and two down, each 360 by 300 (the 120 by 100 map at three pixels a
tile), with a different overlay. **Open Maps on My Other Screen** lays them out with `wm
geometry` and `SetMapState`, so their places are known. The screen is never shown whole; the
document shows its six maps. A first set, from the Maps menu's overlays:

| Map | `MapState` | What the advisor reads in it |
|-----|-----------:|------------------------------|
| Population Density | 6 | where people live, and how crowded |
| Traffic Density | 8 | the jammed roads, and what they connect |
| Pollution Density | 9 | where it comes from, and who lives in it |
| Crime Rate | 10 | where it is, against police coverage |
| Land Value | 11 | what people pay for, and why |
| Power Grid | 4 | the plants, the lines, and the unpowered zones |

The others (All, Residential, Commercial, Industrial, Transportation, Rate of Growth, Fire
Coverage, Police Coverage, Dynamic) are a menu away and can replace any of the six.

### The city as YAML

The picture shows where; the numbers say how much and which way it is going. A SimCity
`.cty` file is 27120 bytes, big-endian shorts: six histories of 240 (residential, commercial
and industrial growth, crime, pollution, money), 120 miscellaneous values (the date, the
funds, the tax rate and budget, the options), and the 120 by 100 map, each tile a number in
its low ten bits and flags above (powered, conductive, burnable, bulldozable, animated, a
zone's center). That is the layout the open source Micropolis published; it is checked
against the 23 cities on the disk before anything relies on it.

The host's page gets the file through the control port (`sim SaveCityAs`, read back over the
socket) and writes YAML:

- **The city**: its name, the year and month, funds, tax rate, the funding of roads, police
  and fire, and the score and population when SimCity's evaluation has them (the control port
  can read what the Evaluation window shows).
- **The trends**: the last ten years and the last 120 of each history, as SimCity's graphs
  show them, and their direction.
- **The map, counted**: zones of each kind and their sizes, roads, rails, power lines, power
  plants, police and fire stations, parks, water, and how many zones are unpowered.
- **What each map shows**: the overlay's name and its legend, so the picture's colors mean
  something.

### Writing the advice

For each map the page sends the hyperties server the map's picture (a 360 by 300 PNG), the
YAML, the map's name and legend, and the last thing that advisor said. The server, which holds
the key and the limits, asks an LLM to say what the map shows, what changed since last time,
and what one thing a player might do, as that map's advisor (the Pollution Advisor, the Traffic
Advisor), in a paragraph. The answer comes back with the date in the city it is about.

It refreshes when the city has changed: a month or more has passed in the city and the map's
picture differs from the one last described, no more than once every few minutes, and not at
all while the document's tab is hidden or the city is paused. The pictures stay live between
paragraphs; the paragraph under each says when in the city it was written.

### The document

- **The city**, a line: its name, the year, the population, the funds.
- **For each map**: its name, its live view, the advisor's paragraph and the date it was
  written, and the legend.
- **Keep this issue**: the paragraphs, a picture of each map and the YAML, saved as a dated
  page, so a city's advice can be read back over its years, like a newspaper.

The same document works for a projector seat or a watcher's page, with the pictures from the
room instead of a machine of its own.

### Characters as advisors, and a mayor

Each map's advisor is a socket, and Soul City plugs characters into it: an advisor with a
personality, its own notes on the city and the prompts it has developed in the role, watching
one map or several. A mayor character reads all of them, weighs them, and either acts, with the
same tools and votes as a human player, or advises the human players at a mayor's level, a plan
rather than clicks, with "show me" drawing it on the map. The design is in MicropolisCore's
[micropolis-role-sheets.md](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/micropolis-role-sheets.md#advisors-and-a-mayor-who-weighs-them-don-12-december-2026).

## Copy screen and Copy clip [built] (Don, 16 December 2026)

Every emulator screen has two buttons, 📷 and ✂️, in the toolbar by default:

- **Copy screen** puts the whole screen on the clipboard as a PNG, ready to paste into a chat, a
  bug report or a document.
- **Copy clip** dashes a frame around each screen on the page; drag out a rectangle on one, and
  that part goes on the clipboard as a PNG. A click without a drag copies that whole screen;
  Escape cancels.

The picture is always the machine's own pixels, never the page's scaled view: the drag is taken
back to the frame buffer's pixels (through `object-fit: contain` bars, in full screen) and cut
from the full-size picture.

| Machine | Picture | From |
|---|---|---|
| SPARCstation | 1152 × 900, each screen | the worker's image of the frame buffer (`screenPng`); the page's canvases belong to the worker. Copy screen takes the screen last clicked. |
| Apple ][ | 560 × 384; the Videoterm 720 × 432 | the canvas's 560 × 192 with each row twice, as the page shows it: every pixel kept, none blended |
| PDP-7 | 1024 × 1024 | the 340's canvas |
| PDP-10 | twice the console's size on the page | glass, display and paper are text in the page, with no frame buffer: what shows is drawn into a picture in their own fonts and colors |

`apps/ties/src/lib/screen-copy.js` does the copying and the drag; `ScreenCopy.svelte` is the two
buttons. Both build on `save-image.js`, whose `copyPicture` starts the clipboard write inside the
click (or the drag's release), which Safari requires. The 340's SVG export stays the whole display.

## The order of work

1. Several views of a screen in the worker, cropped by pixels; `<ScreenView>`.
2. Open Maps on My Other Screen, with the six maps in their places (needs the control port).
3. The `.cty` to YAML reader, checked against the 23 cities.
4. The advisor endpoint on the server, its limits, and the refresh rule.
5. The document, then crops by window, then views in other tabs.
