# HyperLook Funtime, for the NeWS workstation

Set aside on 23 December 2026, not installed yet. Everything needed to rebuild an editable
HyperLook 1.5 for the emulated SPARCstation, gathered from Don's HyperLook repository.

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
face and hands). It is installed on the disk beside the runtime. You run it first, then SimCity,
and SimCity uses it instead of the runtime. Its stacks are built from the readable PostScript
here, not from the shipped binary token files.

The order:

1. Reconstruct editable HyperLook sources from what is here, and build them with
   `tools/funtime.py`.
2. Rebuild the stack editor and the property sheets (EDITOR.md: the eleven messages, the
   property sheet protocol, the list of what is missing).
3. Install it on the disk next to the runtime; check it against the runtime with the demos.
4. Once that works, swap SimCity's non-editable binary stacks for ones built from
   `funtime/SimCity/`, with their editor objects back.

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
| [machine-room/](machine-room/) | `drive.ps` and `simcity-demo.ps`, PostScript that drives HyperLook SimCity from a `psh` |
| [EDITOR.md](EDITOR.md) | The stack editor: what 1.5 had, what the runtime left out, and the rebuild |
| [GOALS.md](GOALS.md) | The goals: the editor, SimCity with Micropolis behind it, sound, PdB in TypeScript, a tokenizer in Noticias |
| [NOTICIAS.md](NOTICIAS.md) | HyperLook on Noticias, Duncan Mak's NeWS in TypeScript, step by step |
| [MACHINE-ROOM.md](MACHINE-ROOM.md) | HyperLook in the Machine Room: NeWS clients served by Noticias, a port into SimCity's client, SimCity's shared canvases across machines |
| [VISION.md](VISION.md) | What comes after |

Links in these files to `runtime/`, `distribution/` and `MANUAL.md` point at things not copied
here: the shipped runtime is already on the workstation's disk, the distribution tar files stay
in the HyperLook repository, and the manual is in `manuals/`.

## Related

- MicropolisCore's [HYPERLOOK.md](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/micropolis-machine-room/HYPERLOOK.md):
  the HyperLook line of the Micropolis interface, from this editor to HyperLook on Noticias.
- [SPARCSTATION.md](../../../SPARCSTATION.md), [NEWS-WORKBENCH.md](../../NEWS-WORKBENCH.md):
  the workstation itself.
