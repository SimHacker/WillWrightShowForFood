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
   a probe recipe (`probe-funtime.yml`, `probe-funtime-cam.yml`, `probe-funtime-soak.yml`, or a
   new one that goes to the window with the bug) runs it and takes pictures. `python3
   tools/funtime.py lint` finds unbalanced begin/end, dictbegin/dictend and gsave/grestore. The shipped runtime beside it is the
   reference for anything that should look the same.
5. **Commit** the source, its `changes/` file and the probe together.

## Improvements are options

Funtime recreates what was lost (the stack editor, the property sheets, editable stacks) as
closely as the manual, its screen snapshots and the surviving sources allow. It is still a
recreation, not the original. On top of it go the things HyperLook never shipped:
- double buffering, which Don had written for an editor and lost;
- pie menus as components anyone can use, in the editor and the property sheets, beyond the
  ones Don made for SimCity;
- fixes for the bugs the commenting found.

Each improvement is an option, on by default, that can be switched off to see the system as it
was. A bug fix that changes what people see gets an option too, when the old behavior is worth
seeing. The options are properties: the editor's on its own sheet
([EDITOR.md](EDITOR.md#7a-the-make-over-pie-menus-pulled-out-previewed-live-proposed-don-26-december-2026)),
and a stack's on its own (`DoubleBuffered?`). `changes/` records each one, so `check` still
proves the rest of every source is as shipped.

## Fixed

Each fix has a `% Fixed (Claude Opus 5.5, medium effort, 26 December 2026):` comment at its site
and an entry in [changes/](changes/); all were installed together on the work disks and run with
probe-funtime (HyperLook and SimCity start, the Edit menu has Edit Mode), probe-funtime-cam and
probe-funtime-soak (every system and misc stack opens, no PostScript error), 26 December 2026.
Those that need a particular action to show are listed with it in the fixer's notes below; they
are yet to be tried one by one.

- **SimCity:** the riot and megalopolis notices show their pictures; CAPITAL, not CAPTIAL;
  Detroit's help says 1972 (it said 1927, as the original manual's reference does); the audio
  window's bottom-left corner resizes it; the budget sliders' repeat delay goes to the slider;
  Bulge's dictionaries are ended; No leaves nothing behind; a numb text field leaves nothing
  behind.
- **HyperLook:** capture's `initgraphics` and `grestoreall`; a check box's best size; a
  transparent field passes a click on once; a long list keeps its place on layout, and a
  selection past the end is dropped; a middle click on an icon leaves nothing behind;
  `GenDraw` ends its dictionary; the font test compares the name; the documentation strings of
  ScreenWidth and ScreenHeight, EditBox?, formatinvalidate and MenuKeyFlag; drawps's `known`.
- **HyperDraw:** clicking an object sets that drawing's defaults, not every drawing's; it picks
  up a text's alignment; Flip mirrors rotated objects instead of shearing them; a middle click
  keeps the current tool; New forgets the old file name; `AnY`.
- **The system stacks:** OpenDir's stray null; the clipboard's `/Any` answers with the page's
  type, and GoCard drops a number out of range; Save As clears its own status line and leaves
  nothing behind; ResourceMgr leaves no path behind and closes its `ls` pipes; Input passes
  procedure responses on; PrinterQueue leaves nothing behind and closes its pipes; TuringInfo
  closes its movie file; Input's Apply and Cancel leave nothing on the stack.
- **HyperDraw's clipped group** keeps its members in drawing order, so the bottom one is the
  clip, however the objects touch.
- **The Lava Lamp** bubbles: one `OnOpen`, a speed of 1, and no beep.
- **SimCity's marble** is gone: it was a personal hack, never drawn in 1.5, and its script and
  the eight includes of it are removed (`changes/REMOVED.json`).
- **SimCity's surveyor** has its window's left edge on the three-view card too: FullCard's edge
  again, in a `%%funtime` block, sharing its drawing by number (`probe-funtime-surveyor.yml`
  pictures both cards). `funtime.py` now counts every word that takes a load slot, the drawing
  elements among them, so a block's numbers move by what it really takes.
- **Both property sheets**, the clock editor and the pie menu's: Reset uses `/Properties`.

- **TNT and pie menus for every HyperLook application** (27 December 2026, Don: "i want anyone
  to use tnt or pie menus for other hl apps"): Don's bridge from HyperLook objects to TNT
  (`SimCityPanel.class` and its menu button, push button, text field, settings and fund slider),
  the numb TNT classes (`SimTNTPanel`, `SimTNTScrollList`, `SimTNTTextField`, `SimTNTVScrollbar`,
  `SimTNTPieCanvas`), `SimTNTFixes.script`, the pie menus (`pie.ps`, `PieMenu.class`) and their
  sheets (`PieMenuProps.stack`, `SimCityPanelProps.stack`) moved from `SimCity/Stacks/` into
  HyperLook's own (`src/HyperLook/`, `stacks/system/`), listed in
  [changes/MOVED.json](changes/MOVED.json): `check` still compares each with what shipped at its
  old place, and `build` leaves the old place out. SimCity on Funtime finds them by name, as it
  did (`probe-funtime-city.yml`: Dullsville played, its menus, buttons and sliders, and the
  editor's tool pie menu with its pictures); SimCity keeps only its own game (its views, model,
  sim and SimCityPieMenu, its tool menu). The shipped runtime's SimCity is its own copy and is
  untouched. Their class names still say SimCity; neutral names (TNTPanel and the rest) are to
  come, as aliases, so stacks saved with the old names still load.

## Still open

- `HyperLook/stacks/system/SystemProps.stack`: a second editor object, left on purpose (removing
  it would renumber the stack).
- `tools/funtime.py lint` finds nothing new. The 21 procedures it flagged were each read
  (27 December 2026) and are by design: a pie's graphics state saved when it opens and restored
  where it closes, EPS figures begun and ended by a pair of procedures, an `end` or `grestore` in
  each arm of an `ifelse`, and `begin`s in a forked process. They are listed with their reasons
  in `tools/funtime_lint.py`, so the lint speaks only of new ones.

## Dead code

Code that can never run is not fixed but marked, `% Dead code (Claude ...):` at its site saying why
it cannot run, and left as shipped, to be cleaned up in a separate pass. Useful functions that have
no button yet are not dead code: they are kept and their bugs fixed, for the interface to reach
later.

- `HyperLook/stacks/system/ResourceMgr.stack`, the Used field: a copy of the ResFile field's
  script without its `CheckConflicts`, in a field that is not editable, so it never runs. The
  search it was copied from works (Locate Resource: type a name, press Search).

## The bugs as found

The bugs as they were found, one a line, its file and line after it; most are now fixed (above).

### First: what people see

Bugs a person playing SimCity or using HyperLook runs into.

- Detroit's help text says 1927; the scenario and its label say 1972. The text is split across two strings ("…MI 1" and "927…"), so first find out why before changing it (`SimCityMap.stack:1148`)
- The audio window's bottom-left corner does not resize it: its `OnMouse` is `NIL /OnSizeObj MyStack` with no `Send` (the other corner has it), and leaves three things on the stack (`Audio.stack:516`)
- The surveyor's three-view card has no left edge on its window (`SimCitySurveyor.stack:712`)
- The budget sliders' repeat delay is given to the number field, not the slider (`SimCityFundSlider.class:64`)
- The marble may never be drawn: nothing in 1.5 calls `DrawStackShape`, and its picture is read from `/tmp`, which nothing provides (`SimCityMarble.script:20`)
- The Lava Lamp's script defines `OnOpen` twice, so its bubble timer never starts; with the first restored, `SetSpeed` would divide by zero (Speed is 0) and `Draw` beeps. Needs care, and a picture of the real thing to match (`LavaLamp.stack:86`)
- `/initgrahics` is misspelled, so capturing a drawing fails at `initgraphics` (`capture.ps:293`)
- `grestoreall` calls itself while capturing; `/grestoreall $OPNL` was meant (`capture.ps:229`)
- A check box's best size uses `ButtonSize`, which nothing defines (the slot is `ButtonWidth`) (`Button.class:351`)
- A transparent field passes each click to its parent twice (`Field.class:865`)
- A long list can scroll back to the top on layout: `Top` is held to the selection's length, not the list's (`List.class:571`)
- Typing a stack's name clears a field called Message that this stack does not have (copied from OpenStack) (`SaveStack.stack:162`)
- Getting the clipboard as `/Any` leaves no type for `Type2Msg` (`Clipboard.stack:46`)
- The Used field sends `CheckConflicts` to a parent that does not define it (`ResourceMgr.stack:1016`)
- Cancel and Apply run a procedure response instead of passing it on (`Input.stack:28`)
- Flip shears a rotated object instead of mirroring it (only one matrix entry changes sign) (`DrawTool.class:2483`)
- A clipped group can reorder its members, changing which one is the clip (`DrawTool.class:2710`)
- A new drawing keeps the last file name: `RevObjects` is promoted twice where `RevFileName` was meant (`DrawTool.class:4228`)

### Second: what builds up over a long session

Things left on the operand or dictionary stack, and files and pipes never closed. Each is small;
in a session that runs for hours, as a museum's does, they add up.

- A null on the caller's stack (five pushed, four taken) (`OpenDir.stack:44`)
- A value from the directory menu's `OnOpen` (`SaveStack.stack:249`)
- The card number, when out of range (`Clipboard.stack:319`)
- The path of each drawing opened; the `ls` pipes are never closed (`ResourceMgr.stack:46`)
- The rest of the selected line; its pipes are never closed (`PrinterQueue.stack:353`)
- The movie's file, never closed (`TuringInfo.stack:1088`)
- The event, after a middle click on an icon (`Stack.class:403`)
- A dictionary on the dictionary stack, from `GenDraw` (`StackFrame.class:889`)
- A name, from `OnAdjust`, and the tool left at Select (`DrawTool.class:4116`)
- Not a leak but a shared change: `SetProps` uses `store` where the rest use `promote`, which can change every DrawTool's settings at once (`DrawTool.class:1247`)
- `TARGET`, from No (`SimCityNotice.script:155`)
- A dictionary per bulge (harmless: the process ends) (`SimCityNotice.script:94`, `SimCity.script:107`)
- An event under the answer, when the field is numb (`SimTNTTextField.class:41`)

### Third: tidying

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

1. **The stack editor** ([EDITOR.md](EDITOR.md)): in, and working for layout (27 December
   2026). [funtime/HyperLook/src/HyperLook/editor.ps](funtime/HyperLook/src/HyperLook/editor.ps)
   is a subclass of the runtime's dummy that a `%%funtime` block at the end of
   `StackEditor.class` loads in its place, so the one class edits every stack: HyperLook's, the
   demos' (CAM, the Clocks, Happy) and SimCity's. SimCity's TNT widgets (`SimTNTPanel`,
   `SimTNTScrollList`, `SimTNTTextField`) go numb in edit mode, so a click on a map or a list
   reaches the editor.
   - tried on the workstation (`probe-funtime-editor.yml`): edit mode on HyperLook's own window,
     the Tools button selected by a click and dragged down, snapped to the grid; SimCity's
     Welcome window and its scenario chooser in edit mode, a scenario button selected and
     moved;
   - written, not yet tried one by one: Meta-E in and out (the Edit menu's Edit Mode has its
     key), the middle button and the rubber band, sizing by a corner, Control for one axis, the
     keypad's arrows, Delete, Cut, Copy, Paste, Duplicate, To Front, To Back, the aligns, Save,
     Save as, Revert, the edit-mode menus (Look, Edit, Stack, Card, Object); the TNT widgets
     going numb (a running city's map);
   - the property sheets (27 December 2026), as HyperLook's worked (manual chapter 6): `ObjectProps`
     is the top half and the controller, with the properties every object has; under it the
     class's own sheet, found by its name up the class chain. Laid out from the manual's figures:
     `ButtonProps` (with a graphics editor for a drawing button's drawing), `FieldProps`,
     `TextProps`, `ListProps`, `PullDownProps`, `SliderProps`, `ColorSelectProps`, `DrawToolProps`;
     `CardObjectProps` shows the rest as PostScript for a class with no sheet of its own. SimCity's:
     `PieMenuProps` (the pie menu editor: the items as an outline, the angle, images, the 3D look,
     the color, and a preview to try) is the bottom half under ObjectProps, and
     `SimCityPanelProps` serves the other TNT wrappers. `ScriptProps`, `HelpProps` and
     `StackFrameProps` (made from Arthur's `ForeignScriptProps.stack`, by
     [tools/make-sheets.py](tools/make-sheets.py)) edit scripts, help and a stack's properties.
     The sheets are ordinary stacks, written by [tools/make-propsheets.py](tools/make-propsheets.py):
     edit them in edit mode, or put your own of the same name ahead of them in a resource
     directory, which is how sets of sheets for different kinds of users go. Tried
     (`probe-funtime-editor.yml`, `probe-funtime-sheets.yml`): the Tools pulldown's label changed
     through PullDownProps; the Exit button's and a SimCity scenario button's ButtonProps, the
     scenario's drawing in the graphics editor; a new PieMenu's PieMenuProps;
   - the selection drawn as the manual's Figure 106 has it, in bright colors: a yellow band edged
     in magenta round the object and big magenta ears at its corners, easy to grab to resize;
   - to do: on the name line, the menu of objects of the class the sheet has already edited; sheets for
     SimCity's other classes; double buffering, on by default once it works. A probe's shell
     line must stay under 256 characters (SunOS's terminal input limit), or it never runs.
2. **Funtime on the published disks**: done (27 December 2026). `build.sh finish` put it on the
   published disks and every snapshot was remade on them. The Machine Room lists HyperLook
   Funtime and SimCity on Funtime beside the shipped runtime's; HyperLook Funtime, the shipped
   HyperLook and CAM are saved with HyperLook's own window up, past the Introduction.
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
2. **Editable**: the point of SimCity on Funtime. Every SimCity window opens in edit mode
   (item 1 above), its objects moved, sized, copied and deleted, their properties and scripts
   changed in the sheets, and the stack saved.
3. **Micropolis behind it**: the Micropolis engine (WebAssembly) in place of the `sim` binary,
   speaking the same messages ([GOALS.md](GOALS.md), [MACHINE-ROOM.md](MACHINE-ROOM.md)).
4. **Sound**: the audio server's protocol worked out and served, so the pie menus speak their
   labels and the city makes its noises.
5. **Printing**: Print City (the small map on one page, the large map on twelve) and Print Card
   in any stack go to `lpr -Plw2`; the guest's `lw2` queue sends each job to Titan's print
   service, which hands the PDF to the browser or writes it to the run's `printed/` directory
   ([../../VIRTUAL-NETWORK.md](../../VIRTUAL-NETWORK.md)). SimCity's map pages are rasters
   written with `writecanvas` and turned into PostScript by `ras2ps`, which must be on the disk.
6. **The room**: Copy from Type 340 Display, PIXIE drawings from Titan, and the room clipboard
   ([MACHINE-ROOM.md](MACHINE-ROOM.md#copy-from-type-340-display-planned)).
