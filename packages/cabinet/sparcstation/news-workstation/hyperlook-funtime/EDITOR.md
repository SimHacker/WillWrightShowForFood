# The stack editor: what HyperLook 1.5 had, what the runtime left out, and the rebuild

Written 2026-12-12, from the [Funtime](funtime/README.md) sources (the 1.5 runtime, SimCity and
the demos, decoded and laid out), HyperNeWS 1.4's source, and the manual's text. Each claim
names the file it comes from.

## In short

- **The editor is a component.** Every stack saved by HyperLook 1.5 lists an invisible object
  of class `StackEditor`, named `#StackEditor`, first in its `Objects`. The stack talks to it
  through eleven messages. The runtime ships a dummy `StackEditor.class` that answers them with
  nothing. Put a real class in its place and every stack that lists the object can be edited.
- **HyperNeWS 1.4 had the editor wired into the stack class** (`stack.ps`: `EditMode?`,
  `EditGrid`, `StartEditMode`, `StopEditMode`, `SwitchEditMode`). 1.5 took it out into the
  component. Don, 2026-12-11: "editor-as-components was new to hyperlook".
- **Property sheets are stacks.** An object's Info finds `<Class>Props` for its class or the
  nearest superclass that has one, and hands it to `ObjectProps`, which shows the generic
  properties above the class's own sheet. Each component of a sheet answers `ResetValue`,
  `CurrentValue`, `Check` and `Apply`. The demos ship two sheets that use this protocol,
  `HappyProps.stack` and `ClockEditor.stack`, and the runtime has `SystemProps.stack`.
- **What is missing** is a short list: the real `StackEditor` class, `ObjectProps`, the per-class
  sheets, `ScriptProps`, `HelpProps`, `StackProps`, `CardProps`, `BackGroundProps`,
  `StackFrameProps`, `NoteDialog`, `DrawTextInfo`, and the editing side of the Warehouse.
- **SimCity's stacks lost their editor objects** when it was made into a runtime. Of its nine
  stacks only `SimCitySurveyor.stack` still lists `#StackEditor`, last in its `Objects` and
  with none of the editor's settings. Every HyperLook system and misc stack and every demo
  stack still has one.

## 1. From hard-wired to a component

HyperNeWS 1.4's `src/etc/HyperNeWS/stack.ps` (1,504 lines, commented) "defines all the editing
operations" on the stack itself: instance variables `EditMode?` and `EditGrid 5`, the cursor
switching to cross-hairs in edit mode, `StartEditMode`, `StopEditMode`, `SwitchEditMode`, and
the input handlers testing `EditMode?` before passing events on. The property stacks are
`Stacks/Info/*.stack` (`ButtonInfo`, `StackInfo`, `ScriptInfo`, `SliderInfo` and the rest).

In 1.5 the stack frame keeps no editing state. `StackFrame.class`:

```postscript
/StackEditor { ObjectDict /#StackEditor null ?get } def
/StartEditMode {
    StackEditor dup null eq {
        ... (No stack editor installed!) ...
    } { NIL exch /EditModeOn exch Send } ifelse
} def
/StopEditMode { NIL /EditModeOff StackEditor Send } def
/SelectObject { [ exch ] /SelectObject StackEditor Send } def
```

Tim Niblett's 1992 note on the runtime (`turing/hyperlook-business/Conversations/runtime`):
"Normally, every stack can be put in edit mode. This works by having an editor object in every
stack." The saved stacks show the object, here from `Confirm.stack`:

```postscript
/Objects [ /StackEditor (#StackEditor) () BO
    [ 1 0 0 1 0 0 ] 10 10 0 #g null DG
    /Times-Roman 18 0 0 0 rgbcolor 1 1 1 rgbcolor false false null () DC
    /EditInvisible? true def
    /EditorGrid 5 def
    /EditBorder 10 def
    /PasteTo /Card def
DO ] def
```

It is a `CardObject` (the dummy says `/CardObject FindBaseClass [ ] classbegin`), ten by ten,
invisible, at the stack layer, so it is saved, copied and loaded like any object. Its own
persistent settings, kept per stack: `EditInvisible?` (show invisible objects while editing),
`EditorGrid` (snap to 5 points), `EditBorder` (a 10-point margin), and `PasteTo` (paste onto the
card, the background or the stack).

## 2. The eleven messages

What the stack sends its editor, and when:

| Message | Sent by | When |
|---|---|---|
| `EditModeOn` | `StackFrame` `StartEditMode` | Edit Mode in the Edit menu, or Meta-E (`menu.ps`: `RunTime? not { MenuLine (Edit Mode) (E) MenuKey { NIL /StartEditMode OnSelectMenu } } if`) |
| `EditModeOff` | `StopEditMode` | Browse Mode; and before the stack is hidden or closed |
| `SelectObject` `[obj]` | `StackFrame`, `Card`, `BackGround` | a card or background selects an object (`[ exch ] /SelectObject MyStack Send`); `null` deselects |
| `DeSelectObject` `[obj]` | `CardObject` `destroyobj` | an object is deleted |
| `DrawSelect` | `StackFrame` `Draw`, after `DrawAll`; `Stack` only when not iconized | every redraw: the editor draws its selection and handles over the objects |
| `ShowHilite`, `HideHilite` | the property sheets, through `StackFrame` | around changes to an object: a sheet's `Apply` hides the highlight, changes the object, shows it again |
| `StackReshaped` | `Stack` `ReshapeStackCanvas`, after every object has had `OnStackSize` | the stack was resized |
| `WaitCursor` | `StackFrame` `WaitCursor` | before a long job (saving, printing, Copy Stack as Drawing) |
| `SelectCursor` | `StackFrame` `NormalCursor` | after it: the editor sets its own cursor, then the stack its hand |

`NormalCursor` sends `SelectCursor`, not `NormalCursor`, which the dummy also defines; a real
editor needs both. The menus have one more hook: `menu.ps` defines `AddToEditorNewMenu`, for
adding classes to the editor's New menu.

## 3. Input and drawing: the hooks an editor needs

**Input.** `Stack.class` `InitStack` gives the stack's canvas a map from events to the
stack's methods:

```postscript
NewCanvas promote MyCanvas begin
    /OnLeft /StackOnLeft def
    /OnMiddle /StackOnMiddle def
    /OnRight /StackOnRight def
    /OnUpdate /StackOnUpdate def
    ...
    /OnProps /StackOnProps def
```

`StackFrame`'s `StackOnLeft`, `StackOnMiddle`, `StackOnRight` and the rest each find their object
with `FindTargetObject` (`FindClickObjects` collects, topmost first, the card's objects, the
background's and the stack's under the event, `InObject?` testing each in its own matrix; the
first visible one wins) and send it `OnMouse`, `OnAdjust`, `OnMenu`. In 1.4 the stack tested
`EditMode?` itself. In 1.5 nothing tests it, so the editor has to take the input, and the map
is where: in edit mode it can point `OnLeft` and the others at its own methods, and put them
back when edit mode ends. The manual: "In edit mode, the objects of a stack do not respond to
user input."

**TNT's tracking service.** 1.5 tracks the mouse through TNT, not through NeWS Lite's
`getanimated` and its kin (Don, 2026-12-11). `track.ps` defines `ClassTrackingCanvas`, a TNT
`ClassCanvas` subclass with `Trackable? true`, `TrackStart`, multi-click timing and timed
tracking, and the `track_event`, `trackx`, `trackdx` procedures objects use while dragging.
`tntcanvas.ps` builds HyperLook's canvases on TNT with `ClassTrackInterest`,
`TrackRightService` and `settrackable`. An editor's drags, handle tracking and rubber bands go
the same way.

**SimCity's TNT objects go numb.** Don's wrappers of TNT widgets as HyperLook objects
(`SimTNTPanel`, `SimTNTScrollList`, `SimTNTTextField`, `SimTNTVScrollbar`, `SimTNTPieCanvas`)
override `TrackStart` and `MenuStart`: when Control is held, or the stack is iconized, they
refuse the event (`Numb?`) and pass it up. That is an input capture hook, at the level of TNT,
so an editor can take clicks on live TNT widgets.

**Drawing.** `StackFrame` `Draw` draws the background, then `DrawAll`, then `DrawSelect`, which
goes to the editor: a post-draw hook. There is no pre-draw hook.

The rebuild adds the two missing hooks to every container, as [GOALS.md §2](GOALS.md#2-rebuild-the-stack-editor-if-the-source-stays-lost)
describes: input capture (the editor sees each event before the container's hit test) and
pre-draw (grids, guides, the ghost of a drag), next to the existing post-draw.

## 4. Property sheets

### Finding the sheet

`CardObject.class`:

```postscript
/Info {
    null /superclasses self send
    arrayreverse {
        /classname exch send
        (%Props) sprintf cvn FindStack dup null ne { exch pop exit } { pop } ifelse
    } forall
    [ exch ] /Init /ObjectProps Send
} doc def
```

So a `Button` shows `ButtonProps` if there is one, else the sheet of its nearest superclass that
has one. `Card` and `BackGround` go to `CardProps` and `BackGroundProps`, `Stack` to
`StackProps`, `StackFrame` to `StackFrameProps`; every graphical object's `ScriptInfo` and
`HelpInfo` to `ScriptProps` and `HelpProps`. When an object is deleted it tells the sheets
looking at it: `//StackDict /ObjectProps known { NIL /CheckDelete /ObjectProps Send } if`.

### The two halves

The manual (chapter 6, "Object Properties"): the properties window's top half is the
`ObjectProps` stack, with the generic properties (name, layer, glue, position and size, font,
colors, Apply, Reset, Done, Script and Help), and the bottom half is the class's own sheet.
`HappyProps.stack` shows how they stick together: its `OnOpen` sends `/Place` to
`ObjectProps`, and its `Move` moves `ObjectProps` to sit just above it
(`Height 2 add add [3 1 roll] /Move /ObjectProps Send`); its Apply, Done, Reset, ToFront and
ToBack go to `ObjectProps`.

### The controller

`ClockEditor.stack` (Creator: hopkins) is a sheet that is its own controller, and reads like
`ObjectProps` would. In its script:

| Method | What |
|---|---|
| `Init` (stack --) | `TARGET` is the sender, the object being edited; reset every component from it; show this stack modally as `/Properties` |
| `Props` | the components: every named object of the stack whose name does not start with `#` |
| `Changed?` | any component `Changed?` |
| `AskUser` (proc --) | if anything changed, ask `Confirm` "Throw away changes to the Properties of %", and run proc only on yes |
| `ReallyReset` | each component: `[TARGET {ResetValue SetValue}] /DoIt` |
| `Check` | every component's `Check` with `TARGET` |
| `Apply` | if `Check`: `HideHilite` on the target's stack, `RejectAscii` and `OnClose` the target, `Damage` it, each component `Apply` with `TARGET`, `OnSize` with `Visible?` off, `OnOpen` if visible, `Damage`, `ShowHilite`, mark the stack `Updated?`, `ReallyReset` |
| `Done`, `Reset` | through `AskUser` |
| `ReplaceModal` (stack type --) | another sheet takes the modal slot |
| `CheckDelete` | the target or its stack was deleted: hide |

The runtime's `Confirm.stack` was saved with the last question the editor asked still in it:
"Throw away changes to the help text of Button(IconifyButton)", from `HelpProps`.

### The components

Each component of a sheet answers four messages (`HappyProps.stack`, `ClockEditor.stack`,
`SystemProps.stack`):

| Message | Stack | What |
|---|---|---|
| `ResetValue` | object -- value | from the object to what the component shows (the controller then sends `SetValue`) |
| `CurrentValue` | -- value | what the component shows, as the object's value |
| `Check` | object -- bool | is it valid? |
| `Apply` | object -- | put it into the object |

From `HappyProps.stack`, the slider for a face's mood, whose range is -10 to 10 for a value of
-1 to 1:

```postscript
/ResetValue { % object -- component-value
  /Value get 10 mul
} def
/CurrentValue { % -- object-value
  Value 10 div
} def
/Check { % object -- valid?
  pop true
} def
/Apply { % object --
  /Value CurrentValue put
} def
```

A component's `Action` can change a preview while you edit: HappyProps' slider sets the
preview face's smile, and its color selector the preview's eyes. The preview itself is a
`Happy` object whose `Apply` does nothing ("this happy face is just for looks").

### A sheet of the editor itself: ForeignScriptProps

One of the editor's own sheets survives, in plain text with Arthur's layout:
`ForeignScriptProps.stack` (created Thu 16 Jan 1992, saved 26 April; Arthur's `etc/stack.old/`
on the bar tape, now [arthur/etc-stack.old/](arthur/etc-stack.old/)). It is the "Object Script"
window for an object's script in another language, which every object can carry: `RootObject`
has `/ForeignScript null doc pers def`, "The foreign language version of the object's script.
If not null it should be compiled to produce the PostScript script." It bears out the
controller above and adds what the editor's own sheets looked like.

- **Its parts**: a `Field` named `Object`, not editable, showing the target as `Object2Str` gives
  it, with "% on %" and the stack when the target is not the stack ("Button(Test) on
  Stack(Untitled-#1)"); a `Text` named `Script`; a `List` named `Errors`; buttons Props, Reset,
  Apply and Done along the bottom, 75 by 20, the pink of the property sheets; the title "Object
  Script" in Times-Italic over a rule. 553 by 566, not resizable.
- **The controller is the one from ClockEditor**: `TARGET` and `SENDER`; `Init` sets `SENDER` to
  the `Sender`, then through `AskUser` runs `ReallyReset` and shows itself modally; `AskUser`
  asks `Confirm` "Throw away changes to the Script of %" when the `Script` text is `Changed?`
  (with `InitResponse`); `ReallyReset` sets `TARGET` from `SENDER` and fills the three parts;
  `Reset` and `Done` go through `AskUser`; `OnClose` clears `TARGET` and `SENDER`;
  `ReplaceModal` and `CheckDelete` as in ClockEditor.
- **Props** sends `Info` to the target: the script sheet and the properties sheet lead to each
  other.
- **Applying a script** (`AApply`, no button calls it here, so it is the ordinary script
  sheet's Apply kept under another name): `/SetScript TARGET send`, which strips leading
  newlines, installs the script, runs `ReInit` and answers whether `ScriptError` stayed empty;
  the result goes into the text's `Changed?`; on failure it opens `PostScriptError` with a dict
  of `$Trace` (the `ScriptError`), `$Receiver`, `$SendMeth /SetScript` and `$SendArgs`; then
  it marks the target's stack `Updated?`.
- **Compiling** (`Apply`, the hourglass cursor while it runs): the script goes to PdB through a
  pipe, `/usr/ui/PdB/bin/pdb % - -o - 2> %`, with the flags from a first line starting `#!`, or
  `CompilerFlags`; the compiler's errors come back from `/tmp/hyperlook.err.$USER` into the
  `Errors` list, or "compilation successful". The compiled PostScript is read and not yet used
  (a `DEBUG` stands where it would be installed). Double clicking an error (`Action2`) parses
  `file:line:` and selects that line in the script.
- **Its `#StackEditor` has five settings**, `EditInvisible? true`, `EditorGrid 5`,
  `EditBorder 10`, `PasteTo /Card`, and `SlowFactor 0.2`. Arthur's `t.stack` of 6 May 1992 has
  the same five. No stack saved after that has `SlowFactor`, so the editor had it in the spring
  of 1992 and lost it before the release. It is the speed of tiptoe mode: the manual
  (5-17, "Constrained Editing") has Meta held while moving or sizing slow the mouse "to give you
  more control", and Control constrain it horizontally or vertically.
- **The modal slot.** `ShowModalStack` (stack type --, `stackio.ps`) keeps one stack per type in
  `ModalDict`; showing another stack of a type that is taken sends the old one `ReplaceModal`
  with the new stack and the type, and the old one shows the new one when the user agrees.
  `Init` shows this sheet as `/pProperties`, a type of its own, so the script sheet stays open
  beside the object's properties (ClockEditor uses `/Properties`). Its `ReplaceModal`, copied
  from ClockEditor's, shows the newcomer as `/Properties`, which would put a script sheet in the
  properties slot: the rebuilt sheet passes the type on instead.

## 5. What the authoring environment had that the runtime does not

From the names the runtime and the demos look for (`FindStack`, `ShowStack`, `/Init /X Send`)
and do not ship:

| Missing | Who asks for it | What it was |
|---|---|---|
| `StackEditor.class`, the real one | every stack's `#StackEditor` | the editor |
| `ObjectProps.stack` | `CardObject` `Info`, every class sheet | the generic top half and the controller |
| `<Class>Props.stack` for `Button`, `Field`, `Text`, `List`, `Slider`, `PullDown`, `ColorSelect`, `DrawTool`, `CardObject` and SimCity's classes | `CardObject` `Info` (`(%Props) sprintf`) | each class's bottom half |
| `StackProps`, `StackFrameProps`, `CardProps`, `BackGroundProps` | `Stack`, `StackFrame`, `Card`, `BackGround`; the `OpenStack` and `StackMgr` stacks' Props buttons | properties of the stack, card and background |
| `ScriptProps`, `HelpProps` | `GraphObject` `ScriptInfo`, `HelpInfo` | the script editor and the help text editor |
| `NoteDialog.stack` | `CardObject` | "Cannot write to file" and other notes |
| `DrawTextInfo.stack` | `DrawTool.class` | text properties in a drawing |
| the Warehouse's editing side | `Warehouse.stack` is shipped | dragging objects out of it into a stack in edit mode |
| the edit mode menus | the manual, "Edit Mode Menus" | New, Arrange, Layer, Grid and the rest |

Not missing, though the names look like stacks: `Quick` and `VeryQuick` are modes of
`ShowModalStack`; `ClientMgr` and `Temp` are names in `stackio.ps`.

`globals.ps` sets `/RunTime? true`. Turning it off brings back the Edit Mode menu item and
whatever else tests it.

## 6. Things to know when reading the code

- **Inlined objects.** Code can carry objects that have no text: `{ //NameOfDict ... }` puts
  the dictionary itself in the procedure when the code is read, a global or a local inlined as
  an optimization (Don, 2026-12-11). In source it is the `//` name. In a saved stack, code
  saved from live objects, a dictionary inside a procedure where no text could have put it was
  probably made that way.
- **The buyer's name.** The dummy editor blanks `HyperLook`'s `SerialNr` and `CustomerName`,
  spelled with each character shifted by two (`UgtkcnPt`, `EwuvqogtPcog`). The Introduction
  stack prints them ("Customer: %", "Serial Nr: %").
- **Three writers.** Turing's encoder (the runtime: negative numbers and big ones left in
  ASCII, reals in fixed point), the writer of SimCity's stacks (every number a token, reals as
  IEEE floats, as OpenWindows' NeWS writes them, so probably a HyperLook saving on OpenWindows),
  and the one that encoded SimCity's classes and scripts one word to a line. See
  [tools/hlps.py](tools/hlps.py).

## 7. The rebuilt editor

**One editor, with options, not a family of subclasses.** Don, 2026-12-12: "I made an
experimental version of the stack editor, a subclass of the normal one, but that performed
double buffering, so it was wyziwygier when you drag and resize objects. maybe regular drawing
was double buffered too, I can't remember. But that would be nice. Or an option to the default
editor, let's just make one smart everything editor not a bunch of subclasses. and it can have
options to turn on and off features. novice mode. expert mode. scripter mode."

So there is one `StackEditor` class. Its features are persistent switches on the `#StackEditor`
object, saved with each stack beside the four 1.5 already saves (`EditInvisible?`, `EditorGrid`,
`EditBorder`, `PasteTo`; stacks of early 1992 have a fifth, `SlowFactor`, which the editor
reads and keeps so those stacks save as they were), and the modes are named sets of switches:

| Switch | What it turns on |
|---|---|
| `DoubleBuffer?` | drags and resizes draw the real objects into an offscreen canvas and copy it to the screen, instead of outlines: what you see while dragging is what you get |
| `BufferedDraw?` | the stack's ordinary redraws go through the same offscreen canvas, so they don't flicker |
| `Snap?` | snap to `EditorGrid` and to the edges and centres of other objects |
| `Guides?` | draw the grid, alignment guides and distances (the pre-draw hook) |
| `Handles?` | eight sizing handles on the selection, against moving only |
| `Keys?` | arrow keys nudge, Meta keys for cut, copy, paste, duplicate, layers |
| `ScriptButtons?` | each selected object shows its script and help as buttons, and the script opens on double click instead of the properties |
| `ShowNames?` | names and classes on every object, `#` names greyed |
| `Confirm?` | ask before deleting, and before throwing away unapplied properties |

| Mode | For | Switches |
|---|---|---|
| Novice | someone new | `DoubleBuffer?`, `Snap?`, `Handles?`, `Confirm?`; the New menu shows the Warehouse's objects only; no scripts |
| Expert | someone laying out stacks fast | adds `Guides?`, `Keys?`, `BufferedDraw?`; `Confirm?` off; the whole New menu, every class `AddToEditorNewMenu` registered |
| Scripter | someone writing behaviour | adds `ScriptButtons?`, `ShowNames?`; double click opens the script; errors go to `PostScriptError` with the object selected |

The mode is a menu in edit mode and a property of the editor (its own sheet, `StackEditorProps`,
in the same protocol as any other). Each switch can still be set by itself; picking a mode sets
all of them at once.

**Fancy on by default.** Don, 2026-12-26: "I'd written a fancy stack editor that used double
buffering (the stacks don't use double buffering when running, so i.e. the simcity editor draws
right on the screen though). so moving components around animates seamlessly without user seeing
it redraw. once we get normal stack editor working we can reimplement double buffered fancy stack
editor and upgrade to that. better yet just one stack editor with options to enable/disable
features like that. fancy on by default. all our eggs in one basket in a good way!" So there is
one editor, and once double buffering works its features are the default: `DoubleBuffer?`, and
the other niceties as they arrive, are on for every stack unless a stack or the person turns them
off. The stacks themselves still draw straight to the screen when they run (SimCity's editor view
included); only the editor's own gestures are buffered.

**Double buffering** is to do, after the editor works drawing directly (Don, 2026-12-12: "put
that on todo, let's just get it working first normally directly drawing."). The first editor
draws straight to the stack's canvas, as 1.5's did. Double buffering needs no new hook. While dragging, the editor sets up an offscreen canvas the
size of the stack, has the stack draw into it (`Draw`, which is the background, `DrawAll` and
`DrawSelect`) with the dragged objects at their new places, and copies it to the stack's canvas
with `imagecanvas`, once per tracking step. `SimCityPanel` already draws TNT panels offscreen
when iconized (`OffScreen`, `Retained`, `imagecanvas`), which is the model for live TNT widgets
under a drag.

Only while editing: Don, 2026-12-12, "I recall that the advanced double buffered editor did not
double buffer normal drawing. it just went into temp double buffer mode while it's doing direct
manipulation editing." So ordinary drawing, in browse mode and in edit mode between gestures,
goes straight to the stack's canvas as always. The offscreen canvas exists only from the press
that starts a move, a resize or a drag of a handle to the release that ends it, and is freed
after; the release draws the stack once, directly, at its final state.

Built downstairs, in the stack, not in the editor: Don, 2026-12-12, "but it might make sense to
make stacks have a "double buffered" option, push it downstairs where it's useful for everyone,
enablable/disablable, editor just gets it like everything else." So `Stack` gets a persistent
`DoubleBuffered?` (false by default, on the stack's property sheet), and a counted mode any code
can take: `BeginBuffered` and `EndBuffered` (nested; the last `EndBuffered` copies and frees).
While the stack is buffered, its drawing (`Draw`, `DrawAll`, `DrawSelect`, an object's
`Redraw`) goes to the offscreen canvas and the stack copies it to the window once per change,
whatever asked for it: an animation, a slider dragged in browse mode, a client's update. With
`DoubleBuffered?` on, the stack is always buffered. The editor just brackets each gesture with
`BeginBuffered` and `EndBuffered`, which is Don's temporary mode, and any other stack or client
can do the same for its own direct manipulation.

The first version is the authentic one: as close to 1.5 as the manual, the screenshots, the
protocol above and HyperNeWS 1.4's `stack.ps` allow, drawing directly. Then double buffering
and the other fancy features go into the same editor and become its defaults. Its parts, each a
Funtime source in `funtime/editor/`:

1. **`StackEditor.class`**, a `CardObject` with the dummy's persistent settings
   (`EditInvisible?`, `EditorGrid`, `EditBorder`, `PasteTo`), the switches and the mode above,
   answering the eleven messages:
   - `EditModeOn`: take the stack's input (point the canvas's `OnLeft`, `OnMiddle`, `OnRight`
     and the rest at its own methods, or use the input capture hook once containers have it),
     switch the cursor, put the edit mode menus
     in the stack menu, draw invisible objects if `EditInvisible?`;
   - `EditModeOff`: give it all back;
   - selection: click to select the topmost object (`FindClickObjects`), shift-click to add,
     drag on empty space for a rubber band; `DrawSelect` draws the selection and its eight
     handles; drags move and size through `Move` and `Reshape`, snapping to `EditorGrid`,
     tracking with `track.ps`;
   - double click, or Props, opens the object's Info;
   - `ShowHilite`, `HideHilite`, `StackReshaped`, `WaitCursor`, `SelectCursor`, `NormalCursor`.
2. **The edit mode menus**, from the manual's "Edit Mode Menus" (written out with their keys in
   [manuals/hyperlook-manual/05-editing-stacks.md](manuals/hyperlook-manual/05-editing-stacks.md)): New (with the classes
   `AddToEditorNewMenu` registers), Cut, Copy, Paste to `PasteTo`, Duplicate, Arrange, layers,
   grid, cards and backgrounds, the stack's properties.
3. **`ObjectProps.stack`**: the generic half and the controller, written from `ClockEditor`'s
   controller and the manual's chapter 6. Its top line, the class and the object's name
   (`Button: #NextButton` in Figure 125), is a pulldown of the objects of that class edited
   recently. Don, 2026-12-12: "one of the nicest thing every property sheet had was a menu of
   the recent objects of that class that you have edited. probably on the generic object sheet
   not repeated in specific ones." "it was near where the object id was shown, maybe an object id
   dropdown that showed the object id." "or path (stack background card) or something like
   that." "this may have been an advanced feature we added after writing the manual. like the
   double buffered editor." And 2026-12-26: "if these versions do not yet have the per-class
   feature of a dropdown to select any instances that this panel has already edited, please add
   that, it was extremely useful! don't need to search for all instances of that class, just ones
   the panel has seen before. that's all it did and it was enormously useful time saver." The
   manual's screenshots show each sheet's layout and its text explains what each does, so the
   rebuilt sheets follow them, with this menu added. The manual's figures and the surviving stacks don't show
   it, so it is rebuilt from the file dialogs' "?" pulldown of `RecentDirs` (`SaveFile.stack`,
   `OpenFile.stack`), which works the same way:
   - **Remembering**: each `Init` of the sheet puts the target first in its class's list,
     without repeats, ten at most (`Remember` in `SaveFile.stack` does the same for directories).
     Lists are kept per class in a dict in the editor, for the session.
   - **The menu**: the pulldown's label is the target as now (class and name); its items are the
     others, as `Object2Str` gives them with "on Stack(...)" when they are on another stack.
     Choosing one goes through `AskUser`, then re-targets the sheet, its specific half and the
     selection (`Info` of the chosen object), so the same sheet walks from one button to the next.
   - **The path**: the line can show where the target lives, `Stack(Untitled-#1)`,
     `BackGround(#0)` or `Card(#5)` by its layer, then `Button(#NextButton)`, each part a
     pulldown of its own: the stack's, background's or card's properties, and the recent objects
     of that class, so the sheet climbs to the container as easily as it steps to a sibling.
   - **Forgetting**: `CheckDelete`, which every sheet already gets when an object is deleted, also
     drops the object from the lists; zapping a stack drops its objects.
   - Only on the generic half: the specific sheets and the script and help sheets show the
     target's line without a menu.
   - **Built as a user would build it**: Don, 2026-12-12: "the beauty is that users can override
     that object prop sheet and add and script that dropdown so easily! So let's recreate it."
     The sheet is an ordinary stack, so the pulldown is an ordinary `PullDown` on
     `ObjectProps.stack` with a short script (`Remember` on the sheet's `Init`, `Action` to
     re-target, `CheckDelete` to forget), not code in the editor's classes. Anyone can open the
     sheet in edit mode, read it, change it, or copy the trick onto their own sheets, and the new
     manual can use it as its worked example of changing a property sheet.
4. **Class sheets**, in the HappyProps protocol, one per class the manual describes
   ([chapter 6](manuals/hyperlook-manual/06-object-properties.md), Figures 125 to 155). The
   generic half above every one: the object line, `Layer` (Stack, Background, Card), `Glue` N E
   S W, `Pos` and `Size`, `Visible`, `Font` with size and style (P, B, I, BI), `Stroke` and
   `Fill`. The specific halves:
   - **Button**: `Label`, `Type` (Rounded Button, Square Button, Transparent Button, Checkbox,
     Small Checkbox, Drawing, Alternating Drawing), and a graphics editor for the drawing types,
     an alternating button's states being its drawing objects piled bottom (first) to top.
   - **Field**: `Adjust` (Left, Center, Right), `Focus Number`, `Value`, `Max length`, the
     `Selection`, `Scroll` and `Scroll Fill` colors, `Editable`, `Transparent`, `Boxed`, `Number`.
   - **Text**: `Adjust` (None, Wrap, Left, Center, Right), `Focus Number`, `Value`, the
     `Selection`, `Scroll Act` and `Scroll Fill` colors, `Editable`, `Scrollbar`, `Transparent`,
     `Boxed`, `AutoIndent`.
   - **List**: `Value` (one item a line), `Focus Number`, the `Selection`, `Scroll Act` and
     `Scroll Fill` colors, `Editable`, `Required`, `Exclusive`, `Boxed`.
   - **PullDown**: `Label`, `Value` (one item a line, "-" a line across, indenting makes pull
     right menus), `Menu Font`, the `Shadow` and `Menu Fill` colors, `Shadow`, `Set label`.
   - **Slider**: `Min`, `Value`, `Max`, the `Value` color, `Type` (Bar, ScrollBar), `Editable`,
     `Vertical`, `Show value`, `Boxed`.
   - **ColorSelect**: `Label` only.
   - **DrawTool**: a graphics editor for its drawing, the `Scroll`, `Paper`, `Border`, `Grid` and
     `Markers` colors, `Editable`, `Grid lines`.

   For a class with no sheet, a generic one made from the class itself: every slot defined with
   `doc inst pers def` has a name, a documentation string and a value, which is enough for a
   row each (a field, a check box for `?` names, a color selector for colors). PSIBER's views
   are the fallback for whatever that does not show.
5. **`ScriptProps.stack`**, from `ForeignScriptProps` (section 4): the same window with the
   script in a `Text`, Apply doing what its `AApply` does (`SetScript`, errors to
   `PostScriptError`), Props back to the properties, the `/pProperties` slot. For a target with a
   `ForeignScript`, scripter mode adds the compile path: PdB, its errors in the `Errors` list with
   double click to the line, and this time the compiled PostScript installed with `SetScript`.
   **`HelpProps.stack`** in the same shape, with the confirm question the runtime's
   `Confirm.stack` remembers.

### Putting it in the stacks

- **HyperLook's stacks and the demos** already list `#StackEditor`. With the real class loaded
  instead of the dummy, they can be edited as they are.
- **SimCity's stacks** need one, except the Surveyor's. `funtime.py paste-editor STACK` (next)
  puts the standard object, as above, first in the stack's `Objects` in its Funtime source.
- **Funtime is the base; no build strips the editor.** Don, 2026-12-26: "there is no need to
  ever reencode, i want the funtime to be the base of all future apps. no need to go back to the
  non editable runtime", and "make it so we can still remove the editor or plug in different
  ones, just no need to ship stripped apps any more." There is one build, plain PostScript with
  the editor, its sheets and the editor objects in, and `RunTime?` false, so `menu.ps` puts Edit
  Mode and its Meta-E key in every stack menu.
- **Each stack chooses its editor.** The editor is the `#StackEditor` object in the stack's
  `Objects`, so removing or replacing it is an edit to that stack, not a different build:
  - **another editor**: give the object another class (a novice editor, one that only edits
    SimCity's palettes, PSIBER's views), any class that answers the eleven messages;
  - **no editor**: take the object out, or give it the dummy class, which answers the messages
    with nothing; `StackFrame` then says "No stack editor installed!" and the stack is used as
    it is.
  A stack can be finished and locked down that way while every other stack around it stays
  editable.

### Testing it

- `funtime.py check`: every source has the tokens that shipped.
- A stack loaded, put in edit mode, left, and saved must load again with the same objects; one
  edited and saved must match the same edit made by hand in its source.
- Against the manual's screenshots (`manuals/HyperLookScreenShots.pdf`), and against HyperNeWS
  1.4's editor running on the emulated SPARCstation.

## 7a. The make-over: pie menus, pulled out, previewed live [proposed] (Don, 26 December 2026)

"Who needs keyboard shortcuts when you have pie menus everywhere." The rebuilt editor (section 7)
gets pies as an option, on by default once they work, beside the double buffering:

- **Every edit mode menu as a pie**: the stack menu's Look, Edit, Stack, Card, New and Object
  and its submenus, built from the same item lists as the linear menus (`menu.ps`), so either can
  be chosen in the editor's own sheet (`PieMenus?`). The Meta accelerators stay for people who use
  them.
- **Directions mean what they say.** Nudge up, down, left and right on the four sides, where the
  right keypad's R8 to R14 did it; previous and next card left and right, home up and last down,
  where R7, R9, R13 and R15 did; to front and to back up and down; align left, right, top and
  bottom on their sides. Nothing to remember and no keypad needed.
- **Pull-out slices.** How far the pointer goes out along a slice is a value. Font size, line
  width, grid spacing, the nudge distance, the gap when spacing objects evenly; a color slice
  takes hue by angle and lightness by distance, as `ColorPieMenu` did. Don's NeWS pies did all of
  these: `PieSliderMenu` in
  [fontmenu.ps](https://github.com/SimHacker/PieMenus/blob/master/NeWS/fontmenu.ps) picks a value
  from the distance in steps (`ArgDivisions`), `PulloutPieMenu` in
  [countmenu.ps](https://github.com/SimHacker/PieMenus/blob/master/NeWS/countmenu.ps) puts more
  items further out along a slice, and
  [colorpie.ps](https://github.com/SimHacker/PieMenus/blob/master/NeWS/colorpie.ps) chooses a
  color by direction and distance.
- **The result live, on the stack, while tracking.** Pulling out the font size resizes the
  selected text as the pointer moves, drawn through the double buffered path (`BeginBuffered`
  and `EndBuffered`, section 7), so what is seen is the real object, not a sample in the menu.
  Letting go keeps it as one change that Undo takes back; going back to the center, or Stop,
  puts the objects back as they were. The preview goes through the same `Set...` messages and
  `ResetValue` that the property sheets use (section 4, the two halves), so any property a sheet
  can edit can be a pull-out, and a sheet's field can open its pull-out pie in place.
- **Mouse ahead.** A quick flick in a direction chooses without waiting for the pie to draw, as
  Don's pies and PSIBER's did, so a person who knows the way never sees the menu.
- **The page's pies** ([INPUT.md](INPUT.md)) offer the same commands from beside the Sun's
  screen, sent to where its pointer rests; the editor's own pies are drawn by NeWS, on the stack.

Order: after the plain editor works and double buffering is in (section 7), the linear menus as
pies first, then directional commands, then pull-outs with live preview, one property at a time,
font size first.

## 8. The manual

The manual's six scans are read to text in [manuals/hyperlook-manual-ocr/](manuals/hyperlook-manual-ocr/)
(11,105 lines, tesseract): chapter 5, "Editing Stacks" (edit mode, the menus, the Warehouse,
grids, cards and backgrounds, help), is in `part3.txt`; chapter 6, "Object Properties", in
`part4.txt`; chapter 7, "Scripting", after it. Figures are lost and some words are misread. The
next step for it is a clean Markdown edition of chapters 5 to 7, checked against the scans,
with the figures from `HyperLookScreenShots.pdf`.

↑ [README](README.md)
