# Fixing and improving HyperLook Funtime and SimCity's interface

The bugs found while every Funtime source was being commented (26 December 2026), sorted by how much
they matter, how a fix is made, and the work planned after them. Each bug is marked in its file
with `% Possible bug (Claude):`, so `grep -rn "Possible bug" funtime/` lists them all; a fixed one
is marked `% Fixed` with who fixed it and when.

## How a fix is made

1. **Change the source**, in `funtime/`, with a comment at the site saying what was wrong and what
   changed, and who did it and when.
2. **List the change** in `changes/<the source's path>.json` ([changes/](changes/)): what was wrong
   (`why`), the shipped text and the new text (`shipped`, `now`), matched with any whitespace
   between their words. `check` undoes it before
   comparing, so every other token is still proved to be as shipped.
3. **Run `python3 tools/funtime.py check`**: every part still shows all its sources with the
   shipped tokens.
4. **Try it on the workstation**: `bash ../build.sh funtime` puts Funtime on the work disks, and
   a probe recipe (`probe-funtime.yml`, `probe-funtime-cam.yml`, or a new one that goes to the
   window with the bug) runs it and takes pictures. The shipped runtime beside it is the
   reference for anything that should look the same.
5. **Commit** the source, its `changes/` file and the probe together.

## Fixed

- SimCity: the riot and megalopolis notices now show their pictures (`ShowPicture` named cards
  `Riot` and `MetalopolisNotice`; they are `Riots` and `MegalopolisNotice`).
- SimCity: the capital city's notice reads CAPITAL, not CAPTIAL.

## First: what people see

Bugs a person playing SimCity or using HyperLook runs into.

| Where | The bug |
|---|---|
| `SimCity/Stacks/SimCityMap.stack:1148` | Detroit's help text says 1927; the scenario and its label say 1972. The text is split across two strings ("…MI 1" and "927…"), so first find out why before changing it |
| `SimCity/Stacks/Audio.stack:516` | The audio window's bottom-left corner does not resize it: its `OnMouse` is `NIL /OnSizeObj MyStack` with no `Send` (the other corner has it), and leaves three things on the stack |
| `SimCity/Stacks/SimCitySurveyor.stack:712` | The surveyor's three-view card has no left edge on its window |
| `SimCity/Stacks/SimCityFundSlider.class:64` | The budget sliders' repeat delay is given to the number field, not the slider |
| `SimCity/Stacks/SimCityMarble.script:20` | The marble may never be drawn: nothing in 1.5 calls `DrawStackShape`, and its picture is read from `/tmp`, which nothing provides |
| `demos/CAM/LavaLamp.stack:86` | The Lava Lamp's script defines `OnOpen` twice, so its bubble timer never starts; with the first restored, `SetSpeed` would divide by zero (Speed is 0) and `Draw` beeps. Needs care, and a picture of the real thing to match |
| `HyperLook/src/HyperLook/capture.ps:293` | `/initgrahics` is misspelled, so capturing a drawing fails at `initgraphics` |
| `HyperLook/src/HyperLook/capture.ps:229` | `grestoreall` calls itself while capturing; `/grestoreall $OPNL` was meant |
| `HyperLook/src/HyperLook/Button.class:351` | A check box's best size uses `ButtonSize`, which nothing defines (the slot is `ButtonWidth`) |
| `HyperLook/src/HyperLook/Field.class:865` | A transparent field passes each click to its parent twice |
| `HyperLook/src/HyperLook/List.class:571` | A long list can scroll back to the top on layout: `Top` is held to the selection's length, not the list's |
| `HyperLook/stacks/system/SaveStack.stack:162` | Typing a stack's name clears a field called Message that this stack does not have (copied from OpenStack) |
| `HyperLook/stacks/system/Clipboard.stack:46` | Getting the clipboard as `/Any` leaves no type for `Type2Msg` |
| `HyperLook/stacks/system/ResourceMgr.stack:1016` | The Used field sends `CheckConflicts` to a parent that does not define it |
| `HyperLook/stacks/system/Input.stack:28` | Cancel and Apply run a procedure response instead of passing it on |
| `HyperLook/src/HyperLook/DrawTool.class:2483` | Flip shears a rotated object instead of mirroring it (only one matrix entry changes sign) |
| `HyperLook/src/HyperLook/DrawTool.class:2710` | A clipped group can reorder its members, changing which one is the clip |
| `HyperLook/src/HyperLook/DrawTool.class:4228` | A new drawing keeps the last file name: `RevObjects` is promoted twice where `RevFileName` was meant |

## Second: what builds up over a long session

Things left on the operand or dictionary stack, and files and pipes never closed. Each is small;
in a session that runs for hours, as a museum's does, they add up.

| Where | What is left behind |
|---|---|
| `HyperLook/stacks/system/OpenDir.stack:44` | a null on the caller's stack (five pushed, four taken) |
| `HyperLook/stacks/system/SaveStack.stack:249` | a value from the directory menu's `OnOpen` |
| `HyperLook/stacks/system/Clipboard.stack:319` | the card number, when out of range |
| `HyperLook/stacks/system/ResourceMgr.stack:46` | the path of each drawing opened; the `ls` pipes are never closed |
| `HyperLook/stacks/misc/PrinterQueue.stack:353` | the rest of the selected line; its pipes are never closed |
| `HyperLook/stacks/misc/TuringInfo.stack:1088` | the movie's file, never closed |
| `HyperLook/src/HyperLook/Stack.class:403` | the event, after a middle click on an icon |
| `HyperLook/src/HyperLook/StackFrame.class:889` | a dictionary on the dictionary stack, from `GenDraw` |
| `HyperLook/src/HyperLook/DrawTool.class:4116` | a name, from `OnAdjust`, and the tool left at Select |
| `HyperLook/src/HyperLook/DrawTool.class:1247` | not a leak but a shared change: `SetProps` uses `store` where the rest use `promote`, which can change every DrawTool's settings at once |
| `SimCity/Stacks/SimCityNotice.script:155` | `TARGET`, from No |
| `SimCity/Stacks/SimCityNotice.script:94`, `SimCity/Stacks/SimCity.script:107` | a dictionary per bulge (harmless: the process ends) |
| `SimCity/Stacks/SimTNTTextField.class:41` | an event under the answer, when the field is numb |

## Third: tidying

Wrong documentation strings, dead code, and slips that do no harm.

- Documentation given to the wrong name: `globals.ps:190` (ScreenWidth and ScreenHeight
  swapped), `Field.class:120` (EditTrans? and EditBox?), `Text.class:702`
  (`formatinvalidated`), `tntmenu.ps:130` (MenuKeyFlag has none, so `doc` takes whatever is
  under it).
- `CardObject.class:600`: the font test compares the size with the name, so it is always true.
- `DrawTool.class:1270`: tests `/Adjust` where text keeps `/Align`, so it never runs.
- `DrawTool.class:1456`: `Any` for `AnY`, the same slip as HyperNeWS 1.4; harmless.
- `SystemProps.stack:115`: a second, leftover stack editor object (`#2`).
- `ClockEditor.stack:63` and its copy `PieMenuProps.stack:63`: Reset uses modal type
  `/Property` where the rest use `/Properties`.
- `lib/ps/lib.ps:78`: `known` uses `if` where `ifelse` is needed (drawps's own small PostScript,
  not NeWS's).

## After the bugs

**HyperLook Funtime:**

1. **The stack editor** ([EDITOR.md](EDITOR.md)): edit mode, select, move, resize, save, and the
   stack loads again unchanged; then the property sheets, from the manual's screenshots and text,
   with the per-class menu of objects the sheet has already edited; then the script sheet, so
   scripts are edited live. One editor with switches, its fancy features (double-buffered
   dragging) on by default once they work.
2. **Funtime on the published disks**: `build.sh finish`, then every snapshot that runs on them
   remade (`sparc-snap.mjs rebuild`), and catalog entries for HyperLook Funtime and for SimCity
   on Funtime, beside the shipped runtime's.
3. **`funtime/INDEX.md` made again** (`tools/funtime-index.py`): its line numbers changed with
   the comments.
4. **The history readable on the workstation**: the LaTeX papers typeset to PostScript for the
   NeWS previewer, their HyperDraw figures through `drawps`, whose C source turned up on the
   tapes ([history/README.md](history/README.md)).
5. **A Markdown manual** of Funtime and of hacking SimCity, from the HyperLook manual, the
   HyperNeWS manual in SGML, the commented sources and pictures from the emulator.
6. **Noticias**: HyperLook and SimCity running on Duncan Mak's NeWS in TypeScript, in any
   browser ([NOTICIAS.md](NOTICIAS.md)).
7. **Lisp clients, on CMU Common Lisp.** HyperNeWS 1.4 shipped a Common Lisp interface
   ([hypernews-1.4/HyperNeWS1.4/src/lib/sunlisp/](hypernews-1.4/HyperNeWS1.4/src/lib/sunlisp/):
   `hnintf.lisp`, `interface.lisp`, `interface2.lisp`, by Sunil Sharma at the Turing Institute,
   March 1990, for Sun Common Lisp, with its chapter in the manual,
   [manuals/hypernews-sgml/HNMAN-1990/lisp.sgml](manuals/hypernews-sgml/HNMAN-1990/lisp.sgml)):
   declare a stack's objects, register functions for its messages, connect, send and receive.
   The workstation has CMU Common Lisp 18a, with Garnet. Two ways to bring the interface to it:
   CMU CL's alien interface to the C client library, as the original did with Sun Lisp's
   foreign functions (its callbacks only return values, so they can become plain return
   values); or a client in Lisp alone that speaks HyperLook's protocol on the connection, as
   `hlps.cps` defines it ([hyperlook-1.5-src/intf/](hyperlook-1.5-src/intf/)). Then a Lisp
   program, Garnet beside it, drives HyperLook stacks, SimCity's among them. A Prolog interface
   sits beside the Lisp one (`src/lib/prolog/`), for later.

**SimCity's interface:**

1. **The bugs above**, the visible ones first.
2. **Editable**: once the editor works, every SimCity window can be opened in edit mode and its
   property sheets, so its layout, labels, pie menus and scripts can be changed and saved.
3. **Micropolis behind it**: the Micropolis engine (WebAssembly) in place of the `sim` binary,
   speaking the same messages ([GOALS.md](GOALS.md), [MACHINE-ROOM.md](MACHINE-ROOM.md)).
4. **Sound**: the audio server's protocol worked out and served, so the pie menus speak their
   labels and the city makes its noises.
5. **The room**: Copy from Type 340 Display, PIXIE drawings from Titan, and the room clipboard
   ([MACHINE-ROOM.md](MACHINE-ROOM.md#copy-from-type-340-display-planned)).
