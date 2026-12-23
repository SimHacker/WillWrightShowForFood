# Goals

Started 2026-12-01.

**The goal: a playable SimCity, HyperLook edition, in the browser, with a HyperLook that is fully
authentic if not original, editor included, so people can edit SimCity's interface and make their
own stacks and applications.** It runs on Noticias (NeWS in TypeScript), with Micropolis as the
simulator, and is checked against the originals on the Cabinet's emulated SPARCstation. The steps
below are how to get there. [NOTICIAS.md](NOTICIAS.md) and [MACHINE-ROOM.md](MACHINE-ROOM.md) say
what each side has to do. What comes after, building on HyperLook as if NeWS had continued, is in
[VISION.md](VISION.md).

## 1. Find the rest of the source

What is missing: the HyperLook 1.5 stack editor and property sheets, the PdB or PostScript
source of the other 1.5 classes, and the C source of `drawps` (1.5) and `ras2ps`. Keep asking
the people who made it, the Turing Institute's people, and anyone who bought HyperLook. The full product shipped the
editor as tokenized PostScript like the runtime, which [the codec](tools/hlps.py)
already reads, so any customer's copy would do. Unlikely, but SimCity's source release was
unlikely too.

## 2. Rebuild the stack editor if the source stays lost

The runtime is the full system with the editor taken out. Tim's 1992 notes on the runtime
([turing/hyperlook-business/Conversations/runtime](turing/hyperlook-business/Conversations/runtime)):
"Technically, The HyperLook runtime system is HyperLook WITHOUT editing capabilities. Normally,
every stack can be put in edit mode. This works by having an editor object in every stack." In
the runtime `globals.ps` sets `/RunTime? true`, and `StackEditor.class` is "a dummy stack
editor". Everything the editor drove is still there. What a rebuild works from:

- **HyperNeWS 1.4's editor, in commented source** ([hypernews-1.4/](hypernews-1.4/)):
  `stack.ps` "defines all the editing operations", the `Stacks/Info/` property stacks
  (`ButtonInfo`, `StackInfo`, `ScriptInfo`, `SliderInfo` and the rest), `NewObjects.stack`,
  `ClassBrowser.stack`. HyperLook 1.5 is its successor, renamed.
- **The HyperLook manual**, six parts on donhopkins.com ([manuals/](manuals/README.md)), over 300
  illustrations, covering stack editing, property sheets, the object warehouse and scripting.
- **The 1.5 runtime decoded** ([funtime/HyperLook/](funtime/HyperLook/)): the classes the editor calls, with
  documentation strings on every slot, and the dummy editor showing which methods a real one
  must provide (`EditModeOn`, `EditModeOff`, `DrawSelect`, `SelectObject`, `DeSelectObject`,
  `ShowHilite`, `HideHilite`, `StackReshaped`).
- **The 1.5 PdB sources and headers** ([hyperlook-1.5-src/pdb/](hyperlook-1.5-src/pdb/)): `Text`,
  `List`, `Field`, the scrollbars, and headers for `Button`, `CardObject`, `PullDown`, `Slider`,
  `ColorSelect`, `DrawTool`.

Test it against the manual's screenshots and against stacks saved by the real editor (the
runtime's stacks, SimCity's): a stack loaded, edited and saved must load again unchanged.

**One editor among many.** Don's note, 2026-12-01: "the stack editor sits alongside the other
editors, pluggable and customizable (let there be many different editors)". HyperLook was built
for it. The editor is an object installed in the stack, not part of the system:

- `StackFrame` looks it up as `#StackEditor` in the stack's `ObjectDict`, says "No stack editor
  installed!" when there is none, and otherwise talks to it through ten messages: `EditModeOn`,
  `EditModeOff`, `SelectObject`, `DeSelectObject`, `DrawSelect`, `ShowHilite`, `HideHilite`,
  `StackReshaped`, `WaitCursor`, `NormalCursor`.
- Any object that answers those messages is a stack editor. The runtime's dummy answers them
  with nothing, and that is the whole difference between the runtime and the product.

**What an editor needs from a container.** Don's note, 2026-12-01: "the editor needs the stack
(or background/card/arbitrary nestable container) to support an input capture hook and pre and
post draw hook so they can draw the selected object move and resize handles, etc, and track
mouse clicks on them. that's about all! Not as complex as OLE." Three hooks on every container,
nested to any depth:

| Hook | What the editor does with it | In the 1.5 runtime |
|---|---|---|
| input capture | sees each event before the container hands it to the object under it, and keeps the ones it wants (clicks on handles, drags, clicks that select), so in edit mode the objects never see them | not there: `StackOnLeft` finds the target with `FindTargetObject` (card objects, then the background's, then the stack's, topmost visible first) and sends it `OnMouse` directly |
| pre-draw | draws under the objects: a grid, guides, the ghost of a drag | not there: `Draw` goes from `DrawStackBackground` straight to `DrawAll` |
| post-draw | draws over them: selection outlines, move and resize handles, highlights | there: `Draw` calls `DrawSelect` after `DrawAll`, and `DrawSelect` goes to the editor |

The editor reuses the container's own hit test (`FindClickObjects`, `InObject?`) to find what
was clicked. That is the whole contract. There is no negotiation over menus, storage or
activation as in OLE: a container draws, asks its editors before and after, and lets them look
at input first. Several editors can hook one container in order, and every container in a
nest has its own hooks, so an editor can work on a group inside a card inside a background.

**Property sheets for TNT widgets.** HyperLook 1.5 wrapped TNT widgets in proxy objects with
their own property sheets ([README.md](README.md#from-hypernews-14-to-15-tnt-inside)). The
rebuild needs those too: an OPEN LOOK menu and its items written as a nested outline in
multi-line text, and every TNT property of a button, scroll list, text field, scroll bar or pie
menu. SimCity's proxies show which properties they kept.

So the rebuilt editor is the first of several, not the only one:

- the authentic one, as close to 1.5 as the manual, the screenshots and HyperNeWS 1.4 allow;
- simpler ones for children and first-time users;
- one per task, such as editing only SimCity's palettes, or only the text;
- editors that are themselves stacks, so people can edit their editor with an editor;
- PSIBER's object views as an editor, for whatever the property sheets do not show.

A stack can say which editors it allows, as the Cabinet's cartridges say which display lists may
be rewritten. The other editors around it are listed in [VISION.md](VISION.md#many-editors).

**Who bought it.** The dummy editor also blanks two entries in the `HyperLook` dictionary whose
names it hides by shifting each character up by two: `UgtkcnPt` is `SerialNr` and `EwuvqogtPcog`
is `CustomerName`. So each copy of the full product carried its buyer's name and serial number,
and any full copy that turns up says whose it was.

## 3. SimCity, HyperLook edition, with Micropolis behind it

The front end is in the stacks, decoded ([funtime/SimCity/Stacks/](funtime/SimCity/Stacks/)): 48
stacks, scripts and classes, with the editor, map, budget, graph, evaluation and surveyor
windows, the pie menus and the shared views. The back end was the `sim` binary, a HyperLook C
client. Replace it with Micropolis:

- **The protocol is known.** `sim` talks through HyperLook's C client interface, whose source is
  here ([hyperlook-1.5-src/intf/hlps.cps](hyperlook-1.5-src/intf/hlps.cps)): the tokens `Send`,
  `ConnectShowStack`, `HideStack`, `FindStack`, `FindObject`. Its own messages are in its strings:
  `addeditor`, `addmap`, `update`, `getimage`, `putimage`, `reset`, `grab`, `ungrab`, `kick`,
  `SetWandState`, `SetPowerType`, `StartBulldozer`, `ToolMoveTo`, `ToolDragTo`, `ToolStop`,
  `ShowZoneStatus` and more. The stacks' scripts show the other direction.
- **The engine is Micropolis**, the GPL release of the same Unix SimCity code, compiled to
  WebAssembly in MicropolisCore (`packages/micropolis-engine`, artifacts committed). A
  TypeScript client speaks the HyperLook messages to Noticias and calls the engine.
- **Shared canvases.** The map and editor views are `/SharedFile` canvases that the client draws
  into and the server reads. With both in the browser, the canvas is a typed array both see. On
  the emulated SPARCstation, it is a Cabinet core link (DonHopkins
  `projects/noticias/sparcstation-clients.md`).
- **Two oracles.** The original `sim` on the emulated SPARCstation with `xnews`, and the same
  `sim` against Noticias.
- **Don's plan (12 December 2026, later):** the WebAssembly Micropolis engine with HyperLook,
  running in the SPARC emulator on OpenWindows, as its interface. Glue around the engine makes
  it look to `xnews` like the old NeWS client: the C code's API, the wire service connection with
  its HyperLook messages, and the shared memory map and editor pixels, mapped from the engine's
  memory into the emulated machine's. The shipped stacks then run unchanged against it.
- **No unreleased source.** The 1991 C source of the NeWS port did not go through EA's release,
  so it stays out of this repository. The released
  `sim` binary is what to run and to compare against, with the decoded stacks and Micropolis.

## 4. A sound server

SimCity "plays its sound effects using the HyperLook sound server, which makes real time sound
effects by mixing them together and playing them immediately when needed" (its README). `sim`
calls `InitializeSound`, `MakeSound`, `StartSound`, `StopSound`, `SoundOff`, and ships
`Resources/audiomixer` and `.au` files. In the browser it is Web Audio: decode the `.au` files
(8 kHz mu-law), mix and play on request, keep each sound in step with the animation. Work out
`audiomixer`'s protocol from the binary under the emulator and from the stacks' `Audio.stack`.

## 5. PdB in TypeScript

PdB 2.1, Arthur's compiler from a C-like language to NeWS PostScript, is here in full
([pdb-2.1/](pdb-2.1/)): `pdb-cpp`, `pdb-comp` (yacc grammar, types, expressions, statements),
`pdb-opt` (a peephole optimizer over PostScript), the language reference in TeX, examples and
tests, with sun4 and rs6000 binaries. Two routes, and both are useful:

- Run the sun4 binaries on the emulated SPARCstation: the oracle.
- Port it to TypeScript, so HyperLook's PdB classes and new ones compile in the browser, and
  check every output against the sun4 binary's.

## 6. A tokenizer in Noticias

Noticias has to read NeWS compressed tokens to load the runtime and the stacks.
[tools/hlps.py](tools/hlps.py) is the reference; the 133 Funtime sources and what
shipped are test fixtures. Compare the token list against OpenWindows 3's `systoklst.ps`.

↑ [README](README.md)
