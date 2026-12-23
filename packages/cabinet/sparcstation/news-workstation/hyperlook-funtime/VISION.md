# NeWS, continued

Don's notes, 2026-12-01:

> Overall goal is a NeWS based live programming system with PdB and PostScript debugger PSIBER
> successor. write code in PdB live. finish all my long held plans for PSIBER development.
> Integrated perfectly with HyperLook? What would HyperLook have been like with PSIBER built in?
> or the other way around? Get HyperLook ship shape then start building on top of it with
> SimCity/Micropolis as if NeWS had not been canceled.

> Micropolis will be another Machine Room CPU. As will Noticias.

> The new existing machine room outliner ui with pinning controls on toolbars and adding new
> nodes to the outline and dragging them around will grow into psiber, with the addition of
> window management (outline / tiled / overlapping / tabbed / zooming / pie menus), persistent
> sharable interpolatable views, these are all building blocks of neoPSIBER.

Nothing on this page is built yet, except where it says so. The order:

1. **HyperLook ship shape** ([GOALS.md](GOALS.md)): a playable SimCity, HyperLook edition, with

   the editor, on Noticias, checked against the originals.
2. **Then build on it as if NeWS had not been cancelled**: PSIBER's successor, PdB written live,

   and SimCity on Micropolis as the first big thing built with them.

## Three CPUs in the machine room

The machine room (the Cabinet, in Don's WillWrightShowForFood repository; see
[MACHINE-ROOM.md](MACHINE-ROOM.md)) already treats engines that never were hardware as CPUs: a
wrapper supplies `step()`, shows the engine's state as memory or device properties, and turns its
events into device events. In return the engine gets the Cabinet's run, stop, single step, trace,
recording, panels and outline. Three CPUs matter here:

| CPU | Its memory | One step | Oracle |
|---|---|---|---|
| **SPARCstation** (planned, SPARCSTATION.md) | the emulated machine's RAM, frame buffer, disk | one SPARC instruction | the real originals: `xnews`, NeWS 1.1, `sim`, `pdb` |
| **Noticias** | the PostScript virtual memory: objects, dictionaries, canvases, events, and each lightweight process's operand, dictionary and execution stacks | one object off a process's execution stack | the same client bytes into `xnews` on the SPARCstation |
| **Micropolis** (ROADMAP §17 in the Cabinet) | the city: tile map, overlay maps, census, budget, random state | one phase of the 16-step simulation cycle | MicropolisCore's C++ engine in WebAssembly |

The Noticias CPU is new. Its "step one object" is what PSIBER's metacircular interpreter `ps.ps`
did in PostScript, calling a trace function before each instruction. Done natively in the
interpreter, the trace hook is the Cabinet's single step, so the Cabinet's stepping, breakpoints
and recording work on PostScript processes. `ps.ps` itself, run on Noticias, is a slower rung
that interprets itself and can be changed while it runs, as the 1989 paper says: "It is possible
to experiment with modifications and extensions to PostScript, by revectoring functions and
operators, and modifying the metacircular interpreter."

**SimCity across the three.** In 1992 SimCity was a C process (`sim`) that ran the simulation,
drew tiles into shared memory, and talked to HyperLook through `hlps` messages. Here the
Micropolis CPU runs the simulation, its tile renderer writes into a buffer, and a core link maps
that buffer into a Noticias canvas, triggered by the same `/update` rectangles. The `hlps`
messages (`Send`, `FindObject`, `ConnectShowStack`) become commands on the Cabinet's bus between
the two CPUs. The original `sim` on the SPARCstation, talking to the same Noticias, is the oracle
for the messages.

## neoPSIBER

The PSIBER Space Deck (1989, [The Shape of PSIBER Space](https://donhopkins.com/home/catalog/psiber/psiber.html))
showed PostScript objects in tab windows, the operand stack as a spike, compound objects opening
to the right or below, with point size and shrink factor per subtree, peripheral editors attached
beside objects (step, shift, digit, boolean, definition, scroller, class and canvas editors), the
NeWS debugger on the graphical stack, `ps.ps` tracing and single stepping, pull-out pie menus
with mouse-ahead, and the Pseudo Scientific Visualizer, a fish-eye view of arbitrarily deep
structures in a fixed space.

The Cabinet's outliner is where neoPSIBER starts. What it does today
(`apps/ties/src/lib/Outline.svelte`, `Pinnable.svelte`, `toolbar.svelte.js`): every machine page
is an outline of nodes; a node opens and closes, keeps that and its height per browser, resizes,
and moves by dragging its grip onto another node or with Alt+Up and Alt+Down. A control at its
home in the outline can be pinned to the toolbar (📌) and taken out again (⏏️), and a pinned copy
leads back to its original. Don's note adds new nodes to the outline.

What it needs, from Don's note, and the PSIBER part each one grows into:

| Building block | In PSIBER |
|---|---|
| **Outline** (exists) | compound objects opened below their label |
| **Tiled** | the deck's text window, spike and selection field kept in place while objects move |
| **Overlapping** | tab windows on the deck, dragged by their tabs |
| **Tabbed** | the tab windows' tabs, which show each object's type |
| **Zooming** | the Pseudo Scientific Visualizer's fish-eye, and the shrink factor with depth |
| **Pie menus** | the pull-out pies over objects and tabs, with Push, Exec and Paste in easy directions |
| **Pinning** (exists) | peripheral controls: an editor attached beside an object, not inside it |
| **Adding and dragging nodes** | drag and drop: drop an object on a slot to store it, on empty space to open a new view, on the spike to push it |
| **Persistent views** | view characteristics set for a window or any subtree, kept |
| **Sharable views** | the deck printed as distilled PostScript, so others see the same view; here a view is a value that can be sent |
| **Interpolatable views** | new: two views of the same objects, with every numeric parameter (positions, sizes, zoom, shrink factor, scroll) interpolated between them, for animated transitions, tours and comparisons |

A view, then, is data: which nodes are open, in which mode, with which sizes, zoom and order. It
is stored (in the browser now, later in files and links), sent, and blended. Since PostScript is
homoiconic, the same views show code and data, and since the Cabinet's CPUs all show their state
as nodes, the same views work on a PDP-10, the Micropolis city and NeWS's memory.

## HyperLook with PSIBER built in, or the other way round

They were always close: every HyperLook object is a PostScript instance dictionary with
properties and a script, and PSIBER opens any PostScript object.

**HyperLook with PSIBER built in.**

- Edit mode's property sheets would be peripheral editors on the live object, and "more" would
open the whole instance in PSIBER: class, instance variables, methods, script.
- A step editor attached to a slider's value is a property sheet nobody had to design.
- A script error would open the broken process with its stacks on the spike, so the script can
be fixed and the process continued. HyperLook's `ErrorHandler` (`class.ps`) already keeps what
that view needs: the failing send's `$Sender`, `$Target`, `$Receiver`, `$SendMeth` and
`$SendArgs`.
- The deck's views would be saved in stacks.

**PSIBER built from HyperLook.**

- The deck's spike, tab windows, palettes and menus would be HyperLook objects on a stack, so
the debugger is edited with the same editor as everything else.
- "Dictionaries as command pallets" become stacks of buttons people make for themselves.
- A peripheral editor becomes an object in the Object Warehouse, to be dropped onto any stack,
SimCity's included.

**Both ways at once** is the aim: everything visible can be opened (PSIBER), and anything opened
can be put on a card and given an interface (HyperLook). In SimCity, for example:

- open the tax rate slider and read its script;
- attach a step editor;
- open the Micropolis CPU's traffic phase as a node, watch its inputs, and drop its output onto
a HyperLook graph;
- save the result as a new stack: a lesson, a tool, a different game.

## PdB, live

PdB compiles an object-oriented C to PostScript; HyperNeWS 3.0 and HyperLook 1.5 classes were
written in it. Here are the sources with the PostScript they compiled to: `.pdb` and `.PS` in
`archive-donhopkins.com/HyperLook/Turing/hn3.0/` (1991), `.pdb` and `.class` in
`hyperlook-1.5-src/pdb/src/` (1992). Live, it would work as PSIBER's text editor workflow did ("select
chunks of source from the text editor, and execute them in the PSIBER Space Deck (in the
appropriate context)"), but per function:

- edit a method's PdB source in a node;
- the TypeScript PdB ([GOALS.md](GOALS.md)) compiles that one function;
- the PostScript redefines the method in the running class, without restarting the application;
- a source map from the emitted PostScript back to PdB lines lets the Noticias CPU's trace show
which PdB line is running.

The oracle is the sun4 `pdb` binaries on the SPARCstation, and the source and output pairs from
1991 and 1992 are the first tests: the TypeScript PdB has to emit the same PostScript as the PdB
of its year.

## Many editors

Don's note, 2026-12-01: "the stack editor sits alongside the other editors, pluggable and
customizable (let there be many different editors)".

HyperLook's stack editor is a plug-in by design: an object in the stack, answering ten messages
([GOALS.md](GOALS.md#2-rebuild-the-stack-editor-if-the-source-stays-lost)). It sits beside the
other editors this plan and the Cabinet have or plan:

| Editor | Edits | Where |
|---|---|---|
| HyperLook stack editor | stacks, cards, objects, properties, scripts | here, [GOALS.md](GOALS.md) |
| PSIBER's peripheral editors (step, shift, digit, boolean, definition, scroller, class, canvas) | any PostScript object | neoPSIBER, above |
| PostScript instruction editor | the numbers in a procedure that made a painted point | Cabinet `POSTSCRIPT-VIEWS.md` |
| 340 instruction editor (built) and drawing editor | display words in core; a whole display list | Cabinet `DESIGN.md`, `src/edit340.ts` |
| PdB source editor | a method's source, compiled and reloaded live | PdB live, above |
| Korz slot editors | slots, guards, dispatch | Cabinet `KORZ-INSPECT.md` |
| Micropolis editors | the city with its tools; a simulation phase as a slot | SimCity; Cabinet ROADMAP §17 |

What an editor needs from what it edits is small: an input capture hook and pre-draw and
post-draw hooks on every container, nested to any depth ([GOALS.md](GOALS.md#2-rebuild-the-stack-editor-if-the-source-stays-lost)).
With those it draws its handles and tracks clicks on them; that is all ("Not as complex as
OLE"). The same three hooks fit the other things on this list: a Noticias canvas, a Cabinet
outline node, a 340 view.

Each claims the kinds of things it can edit. Several can be open on one thing at once (a button
in the stack editor's property sheet and in PSIBER's class editor), and an edit in one shows in
the others. Editors are made of the same stuff as what they edit (stacks, nodes, PostScript), so
they can be edited too. In the outline and in pies, "edit" offers every editor that claims the
thing, and people pin their favorites.

## SimCityNet on HyperLook, in lockstep

Don's note, 2026-12-01: "The next step with HyperLook SimCity/Micropolis would be to reimplement
the X11/TCL/Tk multi player interface on top of it. Without the gross X11 stuff though. lockstep
simulators."

**What the X11 version did.** After the HyperLook edition, Don wrote SimCityNet for DUX Software
in Tcl/Tk on X11 (the 1993 INTERCHI proposal, in MicropolisCore's
`documentation/historical/1993-interchi-simcitynet-proposal.md`; the code is the GPL
`micropolis-activity` release, `res/*.tcl` and `src/sim/w_tool.c`). The model was the X11 one:

- one `sim` process drew on several X displays, and "Add Player on X11 Display" opened a new set
of windows on another display (`wplayer.tcl`);
- a build costing at least `Expensive` ($1000) with more than one player became a plan:
`w_tool.c` returns -3, `DoPendTool` asks everyone "Do you support the plan to build … for …?"
with Veto, Goto and Support, and drawing the same tool in the same place also votes yes;
- `NeededVotes` is the number of players less `FreeVotes`, and a vote button's border shrinks as
votes come in;
- the budget, the choice of city (`UseThisMap`) and quitting were voted on the same way;
- the tax slider was disabled with more than one player;
- chat went through a chat server socket.

**Lockstep instead.** Don's `MultiPlayerIdeas.txt` (MicropolisCore `documentation/notes/`)
already says how: "Log enough information to replay all edits against a save file to recreate
same city. This is the key to high level multi player protocol between multiple parallel
lock-step simulations, like The Sims Online, better than using low level x11 to implement the
multi player interface." So every player runs their own Micropolis CPU, and only commands
travel:

- **Same start.** Every copy loads the same city with the same random seed at the same tick.
- **Commands, stamped.** Anything that changes the city is a command `{player, tick, kind, args}`:
  - tools;
  - budget and tax;
  - speed and pause;
  - disasters;
  - proposals and votes.

  Each takes effect a few ticks after it is made. Every copy applies the same commands at the
  same point in the cycle, in a fixed order (tick, then player, then sequence).
- **No copy runs ahead.** A copy does not step past tick T until it has every player's commands
for T. "Nothing at T" counts as a message.
- **Votes are commands.** All copies count the same votes and build an approved plan at the same
tick. Several proposals can be open at once, keyed by id, as Don's later design wants: the
ghosted building bobbing over its site with its vote buttons beside it.
- **Local, not in lockstep:**
  - every view's scroll, zoom and overlays, the open windows and the selected tool;
  - sounds and animations;
  - shared cursors, chalk overlays and chat, which are broadcast with no tick, since they do
  not change the city.
- **Checked like the Cabinet's rungs.** Every so many ticks each copy sends a hash of the map,
census, budget and random state. A mismatch is replayed from the last agreed snapshot with
the command log, and the Cabinet's lockstep compare finds the first phase and cell that
differ, as `src/ka10/lockstep.ts` does for two PDP-10s. Players on different rungs (the
WebAssembly engine on one machine, the TypeScript engine on another) can play one game, so
every game is also an oracle check.
- **Joining** takes a snapshot (city, random state, tick) and the commands since.
- **The log is the history.** Every command is a "what-if" branch point (Don's notes): replay to
it, decide differently, and publish the branch.

What it needs from the engine is determinism: the random number generator ported exactly, no
wall clock in the simulation, the same arithmetic in every rung, and commands applied only at
the defined points. Cabinet ROADMAP §17 already needs the same things for its oracle check.

**On HyperLook.** The HyperLook edition already has stacks for the main window, editor, map,
budget, graph, evaluation, notices, surveyor and audio (`funtime/SimCity/Stacks/`). The
multiplayer parts are only in Tcl/Tk: the players window, the ask and plan votes, the budget,
map and quit votes, and chat. They become new stacks and objects:

- the players window, where you invite or join;
- a vote button whose border shows the votes still needed;
- the plan proposal drawn over the map;
- chat.

People can edit them like the rest. One rule follows from lockstep: an edit to a player's own
interface stays local, but a change to anything that decides the game (the vote rule, a tool's
cost, a swapped simulation phase) is itself a command, voted on and applied at a tick
everywhere.

## The distillery, built into Noticias

Don's note, 2026-12-01: "Noticias could implement partial evaluation against the postscript
stencil paint graphics model and fonts -- i.e. the distillery! postscript capture, which is
build into tnt implemented in ps, but it could be at a lower level and capture anything without
any of the quirks and limitations that the tnt ps capture method had."

**The idea, and its line.** A PostScript program draws by putting paint through stencils:
paths, glyphs and image masks, clipped. Run it with its inputs known, and everything else
(procedures, loops, dictionaries, name lookups, arithmetic) evaluates away. What is left is the
paint: a flat list of "this stencil, in device space, through this clip, with this paint". That
list is a residual program in the partial evaluation sense, and it draws the same picture.

- Glenn Reid's Distillery did this in PostScript, by redefining the path-consuming operators
(`fill`, `stroke`, `show`) to write out the path in device space and the changes to the
graphics state. PSIBER cites it (§2.4).
- Don's NeWS distillery `distill.ps` (1989, in Noticias's `psiber/`) follows it, for printing
PSIBER's displays.
- PDF is the same idea made a format: page content with the language taken out. Warnock's
Camelot proposal led to it, and Acrobat Distiller produces it from PostScript by running it.

**Capture in PostScript, and its limits.** TNT has a capture built in PostScript, and HyperLook
has its own, `capture.ps`. `CardObject.class` uses it to turn any object into an EPS drawing
titled "HyperLook capture". It redefines the path and paint operators in a `CaptureDict` and
writes the result to a socket. That approach has inherent gaps:

- It sees only calls that look the operators up by name. Procedures already bound with `bind`,
or reaching `systemdict` directly, go past it.
- It sees only the process that loaded it.
- Its output is only as exact as its writer: `capture.ps` rounds every color component to
hundredths.
- It names fonts rather than capturing their glyphs.

**In the interpreter instead.** Noticias implements the paint operators itself, in TypeScript
(`lib/postscript/canvas.ts`), so a recorder can sit below them, where a stencil meets a paint on
a canvas. Recording there catches everything, however it was called:

- bound procedures;
- other processes;
- canvases drawn by `imagecanvas`;
- glyphs, as the font's outlines or as references with the font embedded once;
- exact numbers.

Uses:

- **Printing and EPS/PDF/SVG** of any canvas, stack or PSIBER view, which HyperLook's capture
and PSIBER §2.4 wanted.
- **A remote display encoding.** Noticias's `docs/nextsteps.md` already proposes distilled
PostScript for it, framed, and not executed blindly.
- **Oracle tests at the level of paint, not pixels.** Capture what `xnews` paints on the emulated
SPARCstation (with a distillery loaded there) and what Noticias paints for the same client
bytes, and compare the two lists: the same stencils, paints and clips, in the same order.
Rasterizer differences then do not hide real ones.
- **Caching.** A HyperLook object drawn by a slow procedure can be replaced by its distilled form
until something it read changes.
- **neoPSIBER's "why is this pixel this color".** Each recorded paint keeps the process,
procedure and (through PdB's source map) source line that made it. Point at any part of the
screen, and the debugger opens on that paint, the procedure, and the line. Dragging a painted
point rewrites the numbers that made it, as the Cabinet's 340 instruction editor does with
vector words. The full list, 340 feature by feature, is the Cabinet's `POSTSCRIPT-VIEWS.md`:
https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/cabinet/POSTSCRIPT-VIEWS.md
- **Real partial evaluation.** Mark some inputs as unknown: a slider's value, a city's
population, a button's label. The distillery keeps the code that depends on them and
evaluates the rest. The residue is a small program with holes, a drawing that can still
change. This is binding-time analysis on PostScript, and it is the interesting part from a
computer science point of view.

## Order of work, after HyperLook is ship shape

1. The Noticias CPU wrapper in the Cabinet: `step()`, the trace hook, processes and their stacks

   as nodes.
2. The outliner's window modes and views as values (persistent, sharable, interpolatable).
3. neoPSIBER's object views on the Noticias CPU: the spike, nested views with view

   characteristics, the peripheral editors, the class and canvas editors, the debugger.
4. `ps.ps` on Noticias, and the trace as algorithm animation (the paper's plot of operand stack

   depth against execution stack depth over time is a first view).
5. PdB in TypeScript, then per-function live recompiling with source maps.
6. The Micropolis CPU (Cabinet ROADMAP §17) joined to SimCity's HyperLook front end.
7. The zooming view, after the Pseudo Scientific Visualizer.
8. SimCityNet on HyperLook: commands with ticks, votes as commands, hashes and replay, the

   players, vote, plan and chat stacks; then players on different rungs in one game.
9. The distillery in Noticias's paint path: recording, printing and export, the paint-level

   oracle against `xnews`, then residual programs with unknown inputs.

↑ [README](README.md) · [GOALS](GOALS.md) · [MACHINE-ROOM](MACHINE-ROOM.md)
