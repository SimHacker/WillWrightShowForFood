# HyperLook Funtime, for the NeWS workstation

HyperLook development happens here: an editable HyperLook 1.5 for the emulated SPARCstation, and
the base of every HyperLook application after it. Not installed on the workstation yet.

HyperLook, the HyperCard-like system for NeWS, was made at the Turing Institute in Glasgow by
Arthur van Hoff, with Douglas Scoular and Don Hopkins (1989 to 1992). The Turing Institute is
gone, and the people who made HyperLook want its code shared and the work known.

## The plan

The NeWS workstation's disk has the HyperLook 1.5 **runtime**, the version that shipped with
SimCity's HyperLook edition: its stacks can be used but not edited, because the runtime left the
stack editor out (its `StackEditor.class` is a dummy that answers the editor's messages with
nothing) and SimCity's stacks shipped without their editor objects.

The **Funtime** is HyperLook with the editing put back: the stack editor, the property sheets
for every widget, and user-facing property sheets in the demos (the clock editor, which edits the
face and hands). It is the base of every HyperLook application from now on, SimCity first. It
loads as plain PostScript, which NeWS reads as well as tokens; nothing is encoded again, and no
build strips the editor. The editor is a component, each stack's `#StackEditor` object, so a
stack can have a different editor, or none, by changing that object
([EDITOR.md](EDITOR.md#putting-it-in-the-stacks)).

The order:

1. Reconstruct editable HyperLook sources from what is here, and build them with
   `tools/funtime.py`. Done: all 133 sources, read as plain PostScript, give the tokens that
   shipped (`python3 tools/funtime.py check`).
2. Rebuild the stack editor and the property sheets (EDITOR.md: the eleven messages, the
   property sheet protocol, the list of what is missing).
3. Install it on the workstation's disk; check it against the shipped runtime with the demos.
4. SimCity from `funtime/SimCity/`, with its editor objects back, in place of its shipped stacks.
5. Then Micropolis behind it, in place of the `sim` binary ([GOALS.md](GOALS.md)).

## To do

- **Fix the bugs and carry on**: the bugs found while commenting, by priority, how a fix is made, and the
  work after them: [FIXES-AND-PLANS.md](FIXES-AND-PLANS.md).

- **A new manual, in Markdown: HyperLook Funtime, and hacking SimCity HyperLook Edition.** How to
  run Funtime on the workstation, edit stacks with the editor and the property sheets, write
  scripts and classes, and change SimCity's interface, with screenshots from the emulator. It
  starts from the HyperLook 1.5 manual already being put into Markdown
  ([manuals/hyperlook-manual/](manuals/hyperlook-manual/README.md)), the HyperNeWS manual in its
  original SGML ([manuals/hypernews-sgml/](manuals/hypernews-sgml/README.md)), the commented
  Funtime sources, and [EDITOR.md](EDITOR.md) and [MACHINE-ROOM.md](MACHINE-ROOM.md).
- **Copy from Type 340 Display.** A HyperLook button that takes the Type 340's vector picture,
  from a PDP-7 anywhere in the room, as a HyperDraw drawing, green, or in color with new color
  instructions for the 340; and later the other way, drawings onto the 340
  ([MACHINE-ROOM.md](MACHINE-ROOM.md#copy-from-type-340-display-planned)).
- **HyperLook and SimCity on Noticias, with the Micropolis engine.** Port HyperLook Funtime to
  [Noticias](https://github.com/noticias-ps/noticias) (Duncan Mak's NeWS in TypeScript) and run
  SimCity HyperLook Edition there with the Micropolis engine (WebAssembly) in place of the `sim`
  binary, so it runs in any browser without the emulator. The steps are in
  [NOTICIAS.md](NOTICIAS.md) and [GOALS.md](GOALS.md); the emulated workstation stays the oracle
  to compare against.

## What is here

| Path | What |
|---|---|
| [funtime/](funtime/README.md) | HyperLook 1.5, SimCity's stacks and the demos, decoded from NeWS tokens into PostScript text and laid out as source. `FILES.md` lists every file, `INDEX.md` every class, method and variable |
| [funtime/HyperLook/](funtime/HyperLook/) | The system (`src/HyperLook/`, 23 PostScript files and 16 classes), the system and misc stacks, the printing libraries |
| [funtime/SimCity/Stacks/](funtime/SimCity/Stacks/) | SimCity's nine stacks, its classes and scripts, `pie.ps`, and the restored `PieMenu` |
| [funtime/demos/](funtime/demos/) | The clocks (with the clock editor), the happy faces, the cellular automata machine, the lava lamp |
| [tools/](tools/) | `funtime.py` (decode, lay out, build), `hlps.py` (the NeWS compressed token codec), `funtime-index.py` (makes `INDEX.md`), `systoklst-news1.1.ps` (the system token list) |
| [hypernews-1.4/](hypernews-1.4/) | HyperNeWS 1.4 (1990), complete, plain commented PostScript and C, **with its editor and property stacks**: the main source for rebuilding the 1.5 editor |
| [hyperlook-1.5-src/](hyperlook-1.5-src/) | HyperLook 1.5 classes in PdB (`Text`, `List`, `Field`, scroll bars), the class headers, the TNT headers, and the C client interface `hlps.cps` that `sim` uses. Its symbolic links to `/usr/...` are kept as found and point nowhere |
| [manuals/](manuals/README.md) | The HyperLook manual (and its OCR as text), the HyperNeWS 1.4 reference manual and user's guide |
| [runtime/](runtime/), [distribution/openlook-cdrom/](distribution/openlook-cdrom/) | What shipped: the HyperLook 1.5 runtime, and the SimCity, clocks, happy faces and CAM tar files from the OPEN LOOK CD-ROM. `funtime.py` takes the binaries, fonts, drawings, cities and sounds from them, and `check` compares the sources with them |
| [pdb-2.1/](pdb-2.1/) | PdB 2.1, Arthur van Hoff's compiler from a C-like language to PostScript, complete with source, and the 2.1.1 SPARC and RS6000 binaries: the oracle for PdB in TypeScript |
| [hypernews-1990/](hypernews-1990/) | HyperNeWS source of 1990 from Arthur's home directory on the Turing tapes |
| [machine-room/](machine-room/) | `drive.ps` and `simcity-demo.ps`, PostScript that drives HyperLook SimCity from a `psh` |
| [EDITOR.md](EDITOR.md) | The stack editor: what 1.5 had, what the runtime left out, and the rebuild |
| [GOALS.md](GOALS.md) | The goals: the editor, SimCity with Micropolis behind it, sound, PdB in TypeScript, a tokenizer in Noticias |
| [NOTICIAS.md](NOTICIAS.md) | HyperLook on Noticias, Duncan Mak's NeWS in TypeScript, step by step |
| [MACHINE-ROOM.md](MACHINE-ROOM.md) | HyperLook in the Machine Room: NeWS clients served by Noticias, a port into SimCity's client, SimCity's shared canvases across machines |
| [VISION.md](VISION.md) | What comes after |

Some links in these files point at folders that are not here. GoodNeWS 1.2 is in Davide
Ricco's [GoodNeWS repository](https://github.com/DVRC/GoodNeWS), and the manual is in
`manuals/`; the others are not published.

## Related

- MicropolisCore's [HYPERLOOK.md](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/micropolis-machine-room/HYPERLOOK.md):
  the HyperLook line of the Micropolis interface, from this editor to HyperLook on Noticias.
- [SPARCSTATION.md](../../../SPARCSTATION.md), [NEWS-WORKBENCH.md](../../NEWS-WORKBENCH.md):
  the workstation itself.
