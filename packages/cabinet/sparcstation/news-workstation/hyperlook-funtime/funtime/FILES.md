# What is in the Funtime

Every source file, with what it is. Written by `tools/funtime.py init`; keep it up to date by hand.

## HyperLook

| File | What |
|---|---|
| [`lib/ps/drawlib.ps`](HyperLook/lib/ps/drawlib.ps) | the drawing library for printed drawings (drawps) |
| [`lib/ps/lib.ps`](HyperLook/lib/ps/lib.ps) | a PostScript library for drawings printed outside HyperLook |
| [`src/HyperLook/BackGround.class`](HyperLook/src/HyperLook/BackGround.class) | backgrounds; Info opens BackGroundProps |
| [`src/HyperLook/Button.class`](HyperLook/src/HyperLook/Button.class) | buttons: push, with one or more drawings, check boxes |
| [`src/HyperLook/Card.class`](HyperLook/src/HyperLook/Card.class) | cards; Info opens CardProps |
| [`src/HyperLook/CardObject.class`](HyperLook/src/HyperLook/CardObject.class) | objects on cards and backgrounds: show, hide, move, size, glue, focus, layers, cut and paste; Info and PropStack find the class's <Class>Props stack and hand the object to ObjectProps |
| [`src/HyperLook/ColorSelect.class`](HyperLook/src/HyperLook/ColorSelect.class) | the colour selector, from the ColorPallet stack |
| [`src/HyperLook/DrawTool.class`](HyperLook/src/HyperLook/DrawTool.class) | the drawing editor object (HyperDraw), with its own selection, handles and menus |
| [`src/HyperLook/Field.class`](HyperLook/src/HyperLook/Field.class) | one-line text fields |
| [`src/HyperLook/GraphObject.class`](HyperLook/src/HyperLook/GraphObject.class) | graphical objects: a matrix, a canvas, a script, help; ScriptInfo and HelpInfo open ScriptProps and HelpProps |
| [`src/HyperLook/List.class`](HyperLook/src/HyperLook/List.class) | scrolling lists |
| [`src/HyperLook/PullDown.class`](HyperLook/src/HyperLook/PullDown.class) | pull-down menus |
| [`src/HyperLook/RootObject.class`](HyperLook/src/HyperLook/RootObject.class) | the root of HyperLook objects: persistent and instance variables (pers, inst), init, clone, destroy, Self, DoIt |
| [`src/HyperLook/Slider.class`](HyperLook/src/HyperLook/Slider.class) | sliders, as bars and as scroll bars |
| [`src/HyperLook/Stack.class`](HyperLook/src/HyperLook/Stack.class) | stacks: the canvas, its shape, colours, iconizing, cut, copy, paste, undo; tells the editor StackReshaped; Info opens StackProps |
| [`src/HyperLook/StackEditor.class`](HyperLook/src/HyperLook/StackEditor.class) | the runtime's dummy stack editor: answers the editor's messages with nothing, says you can't go into edit mode, and blanks the buyer's name and serial number |
| [`src/HyperLook/StackFrame.class`](HyperLook/src/HyperLook/StackFrame.class) | the stack frame: input from the stack's canvas to its objects (StackOnLeft, FindTargetObject), drawing (Draw, then DrawSelect for the editor), and the editor's eleven messages to #StackEditor |
| [`src/HyperLook/Text.class`](HyperLook/src/HyperLook/Text.class) | the text editor object, scrolling and wrapping |
| [`src/HyperLook/capture.ps`](HyperLook/src/HyperLook/capture.ps) | capturing what a canvas draws as PostScript, for Copy Stack as Drawing and printing |
| [`src/HyperLook/class.ps`](HyperLook/src/HyperLook/class.ps) | the class system on NeWS classes: FindBaseClass, New, Destroy, and Send, which delivers a message to an object by name with Sender, Target and the arguments |
| [`src/HyperLook/client.ps`](HyperLook/src/HyperLook/client.ps) | C clients: connecting, TellClient, disconnecting, errors; the PostScript side of the C interface hlps.cps |
| [`src/HyperLook/color.ps`](HyperLook/src/HyperLook/color.ps) | colours: the system, graphics and user colour arrays, colour maps, matching visuals |
| [`src/HyperLook/colormenu.ps`](HyperLook/src/HyperLook/colormenu.ps) | the colour pop-up menu |
| [`src/HyperLook/drawdef.ps`](HyperLook/src/HyperLook/drawdef.ps) | the drawing objects' paths and how they draw |
| [`src/HyperLook/eps.ps`](HyperLook/src/HyperLook/eps.ps) | Encapsulated PostScript in drawings: reading the DSC comments, buffering the code |
| [`src/HyperLook/fixes.ps`](HyperLook/src/HyperLook/fixes.ps) | fixes and compatibility for OpenWindows 2 and 3: paths, clipping, matrices, the system date, method compilation |
| [`src/HyperLook/globals.ps`](HyperLook/src/HyperLook/globals.ps) | global settings: HLHome, scroll and multi-click timing, the frame buffer, colour display, RunTime? (true: the editor is left out) |
| [`src/HyperLook/hscroll.ps`](HyperLook/src/HyperLook/hscroll.ps) | horizontal scroll bar procedures (from hscroll.pdb) |
| [`src/HyperLook/hyperlook.ps`](HyperLook/src/HyperLook/hyperlook.ps) | loads the system: the HyperLook class every object inherits from, documentation strings (doc), finding and loading source files |
| [`src/HyperLook/init.ps`](HyperLook/src/HyperLook/init.ps) | process states and the shared dictionary, before anything else loads |
| [`src/HyperLook/load15.ps`](HyperLook/src/HyperLook/load15.ps) | reading a 1.5 stack file: HLBEGIN, BO (begin object), DO (define object), DG, DC, HLEND |
| [`src/HyperLook/loaddraw.ps`](HyperLook/src/HyperLook/loaddraw.ps) | reading drawings: lines, arcs, polygons, splines, rectangles, ovals, pies, text, images; RC reads a raster from the file |
| [`src/HyperLook/menu.ps`](HyperLook/src/HyperLook/menu.ps) | the stack menus: Look, Edit (Cut, Copy, Paste, Select, and Edit Mode unless RunTime?), the icon menu, and AddToEditorNewMenu, the editor's New menu |
| [`src/HyperLook/save15.ps`](HyperLook/src/HyperLook/save15.ps) | writing a 1.5 stack file: HLSave and the object writers, the other half of load15.ps |
| [`src/HyperLook/savedraw.ps`](HyperLook/src/HyperLook/savedraw.ps) | writing drawings, the other half of loaddraw.ps |
| [`src/HyperLook/stackio.ps`](HyperLook/src/HyperLook/stackio.ps) | stacks in and out: finding stack files on the path, loading, saving, the stack dictionary, the trash and the garbage man who zaps old stacks |
| [`src/HyperLook/tntcanvas.ps`](HyperLook/src/HyperLook/tntcanvas.ps) | HyperLook canvases on TNT: ClassHLCanvas, its event manager, focus and track interests (the TNT tracking service) |
| [`src/HyperLook/tntmenu.ps`](HyperLook/src/HyperLook/tntmenu.ps) | HLMenu: HyperLook's menus on TNT's OPEN LOOK menus |
| [`src/HyperLook/track.ps`](HyperLook/src/HyperLook/track.ps) | mouse tracking on TNT's tracking service: ClassTrackingCanvas, track_event, trackx, trackdx, multi-click, timed tracking |
| [`src/HyperLook/util.ps`](HyperLook/src/HyperLook/util.ps) | utilities: strings, files and directories through the shell, timers, debugging, image conversion |
| [`src/HyperLook/vscroll.ps`](HyperLook/src/HyperLook/vscroll.ps) | vertical scroll bar procedures, shared by List, Text and DrawTool (from vscroll.pdb) |
| [`stacks/misc/ButtonIdeas.stack`](HyperLook/stacks/misc/ButtonIdeas.stack) | a gallery of buttons |
| [`stacks/misc/Clocks.stack`](HyperLook/stacks/misc/Clocks.stack) | clocks |
| [`stacks/misc/HyperLookInfo.stack`](HyperLook/stacks/misc/HyperLookInfo.stack) | HyperLook product information |
| [`stacks/misc/Notepad.stack`](HyperLook/stacks/misc/Notepad.stack) | a notepad |
| [`stacks/misc/PrinterQueue.stack`](HyperLook/stacks/misc/PrinterQueue.stack) | the printer queue through lpq and lprm |
| [`stacks/misc/TuringInfo.stack`](HyperLook/stacks/misc/TuringInfo.stack) | the Turing Institute |
| [`stacks/misc/UserRequest.stack`](HyperLook/stacks/misc/UserRequest.stack) | a form to send Turing a request |
| [`stacks/system/Clipboard.stack`](HyperLook/stacks/system/Clipboard.stack) | the clipboard, showing what was cut or copied |
| [`stacks/system/ColorPallet.stack`](HyperLook/stacks/system/ColorPallet.stack) | the colour pallet |
| [`stacks/system/Confirm.stack`](HyperLook/stacks/system/Confirm.stack) | a yes or no dialog |
| [`stacks/system/DocBrowser.script`](HyperLook/stacks/system/DocBrowser.script) | the DocBrowser's script |
| [`stacks/system/DocBrowser.stack`](HyperLook/stacks/system/DocBrowser.stack) | the class documentation browser: classes, methods and variables with their documentation strings |
| [`stacks/system/ExitHyperLook.stack`](HyperLook/stacks/system/ExitHyperLook.stack) | quitting: save the changed stacks or not |
| [`stacks/system/Help.stack`](HyperLook/stacks/system/Help.stack) | help text for an object, from its HelpText |
| [`stacks/system/HyperDraw.stack`](HyperLook/stacks/system/HyperDraw.stack) | HyperDraw, the drawing editor stack |
| [`stacks/system/Input.stack`](HyperLook/stacks/system/Input.stack) | a dialog that asks for a line of text |
| [`stacks/system/Introduction.stack`](HyperLook/stacks/system/Introduction.stack) | the introduction: version, customer and serial number, the COPYING file |
| [`stacks/system/Message.stack`](HyperLook/stacks/system/Message.stack) | a message dialog |
| [`stacks/system/OpenDir.stack`](HyperLook/stacks/system/OpenDir.stack) | the directory chooser |
| [`stacks/system/OpenFile.stack`](HyperLook/stacks/system/OpenFile.stack) | the file chooser for opening |
| [`stacks/system/OpenStack.stack`](HyperLook/stacks/system/OpenStack.stack) | open a stack by name |
| [`stacks/system/PostScriptError.stack`](HyperLook/stacks/system/PostScriptError.stack) | PostScript errors: the message, sender, target and receiver, a trace |
| [`stacks/system/ResourceMgr.stack`](HyperLook/stacks/system/ResourceMgr.stack) | the resource manager: resource directories and conflicts |
| [`stacks/system/SaveFile.stack`](HyperLook/stacks/system/SaveFile.stack) | the file chooser for saving |
| [`stacks/system/SaveStack.stack`](HyperLook/stacks/system/SaveStack.stack) | save a stack under a name |
| [`stacks/system/StackMgr.stack`](HyperLook/stacks/system/StackMgr.stack) | the stack manager: open stacks, the trash, zapping |
| [`stacks/system/SystemProps.stack`](HyperLook/stacks/system/SystemProps.stack) | the system properties: fonts, colours, timing, the clipboard; a property stack for HyperLook itself |
| [`stacks/system/SystemStatus.stack`](HyperLook/stacks/system/SystemStatus.stack) | system status: memory and what HyperLook is doing |
| [`stacks/system/Untitled.stack`](HyperLook/stacks/system/Untitled.stack) | the stack a new stack is made from |
| [`stacks/system/Warehouse.stack`](HyperLook/stacks/system/Warehouse.stack) | the object warehouse: cards of objects to copy into stacks (its editing side is in the editor) |
| [`stacks/system/system.stack`](HyperLook/stacks/system/system.stack) | the system stack HyperLook opens first |

## SimCity

| File | What |
|---|---|
| [`Stacks/Audio.stack`](SimCity/Stacks/Audio.stack) | the sound stack: plays SimCity's sounds through the audiomixer sound server |
| [`Stacks/PieMenu.class`](SimCity/Stacks/PieMenu.class) | restored: TNT pie menus as a HyperLook object, the menu in saved properties (ItemList, InitialAngle, ImageFormat), Action and Preview for scripts, and the menu as an outline for the editor |
| [`Stacks/PieMenuProps.stack`](SimCity/Stacks/PieMenuProps.stack) | restored, authoring: the pie menu editor, PieMenu's property sheet: the items as an indented outline, a preview to try them, the angle, images, 3D look and colour |
| [`Stacks/SharedModel.class`](SimCity/Stacks/SharedModel.class) | a model shared between the client and the server through a shared file canvas |
| [`Stacks/SharedView.class`](SimCity/Stacks/SharedView.class) | a view of a shared model |
| [`Stacks/SimCity.script`](SimCity/Stacks/SimCity.script) | SimCity's main script: starting sim and audiomixer, shared canvases, the messages from sim |
| [`Stacks/SimCity.stack`](SimCity/Stacks/SimCity.stack) | the SimCity introduction window, and the stack that starts the sim and its sound server |
| [`Stacks/SimCityBeveledEdge.script`](SimCity/Stacks/SimCityBeveledEdge.script) | a bevelled window edge |
| [`Stacks/SimCityBudget.script`](SimCity/Stacks/SimCityBudget.script) | the budget window's script |
| [`Stacks/SimCityBudget.stack`](SimCity/Stacks/SimCityBudget.stack) | the budget window: taxes, the funds for roads, police and fire |
| [`Stacks/SimCityCorner.script`](SimCity/Stacks/SimCityCorner.script) | a window corner: drag it to resize the window |
| [`Stacks/SimCityDemandGauge.script`](SimCity/Stacks/SimCityDemandGauge.script) | the residential, commercial and industrial demand gauge |
| [`Stacks/SimCityEdge.script`](SimCity/Stacks/SimCityEdge.script) | a window edge: drag it to move the window |
| [`Stacks/SimCityEditor.script`](SimCity/Stacks/SimCityEditor.script) | the editor window's script |
| [`Stacks/SimCityEditor.stack`](SimCity/Stacks/SimCityEditor.stack) | the city editor window: the editor view, the tool pallet, the options and priority menus |
| [`Stacks/SimCityEditorPallet.script`](SimCity/Stacks/SimCityEditorPallet.script) | the editor's tool pallet |
| [`Stacks/SimCityEditorView.class`](SimCity/Stacks/SimCityEditorView.class) | the city editor view: a shared canvas sim draws the city into, and the tools |
| [`Stacks/SimCityEvaluation.script`](SimCity/Stacks/SimCityEvaluation.script) | the evaluation window's script |
| [`Stacks/SimCityEvaluation.stack`](SimCity/Stacks/SimCityEvaluation.stack) | the evaluation window: opinion polls, worst problems, statistics |
| [`Stacks/SimCityFundSlider.class`](SimCity/Stacks/SimCityFundSlider.class) | the budget's fund slider |
| [`Stacks/SimCityGraph.script`](SimCity/Stacks/SimCityGraph.script) | the graph window's script |
| [`Stacks/SimCityGraph.stack`](SimCity/Stacks/SimCityGraph.stack) | the graph window: history over 10 and 120 years |
| [`Stacks/SimCityGraphPlot.script`](SimCity/Stacks/SimCityGraphPlot.script) | the script that plots the graphs |
| [`Stacks/SimCityMap.script`](SimCity/Stacks/SimCityMap.script) | the map window's script |
| [`Stacks/SimCityMap.stack`](SimCity/Stacks/SimCityMap.stack) | the map window: the overall map, its legend and pallet |
| [`Stacks/SimCityMapPallet.script`](SimCity/Stacks/SimCityMapPallet.script) | the map's pallet of overlays |
| [`Stacks/SimCityMapView.class`](SimCity/Stacks/SimCityMapView.class) | the map view, a shared canvas |
| [`Stacks/SimCityMarble.script`](SimCity/Stacks/SimCityMarble.script) | the marble |
| [`Stacks/SimCityMenuButton.class`](SimCity/Stacks/SimCityMenuButton.class) | a button that pops up a pie or pull-down menu |
| [`Stacks/SimCityNotice.script`](SimCity/Stacks/SimCityNotice.script) | the notice window's script |
| [`Stacks/SimCityNotice.stack`](SimCity/Stacks/SimCityNotice.stack) | notices: disasters, messages, the zone status, the licence key |
| [`Stacks/SimCityPallet.script`](SimCity/Stacks/SimCityPallet.script) | a tool pallet |
| [`Stacks/SimCityPanel.class`](SimCity/Stacks/SimCityPanel.class) | a panel holding SimCity's controls |
| [`Stacks/SimCityPieMenu.class`](SimCity/Stacks/SimCityPieMenu.class) | SimCity's tool pie menu, its items written into InitPanel; PieMenu.class is the same with the items as data |
| [`Stacks/SimCityPushButton.class`](SimCity/Stacks/SimCityPushButton.class) | SimCity's push button |
| [`Stacks/SimCityScenario.script`](SimCity/Stacks/SimCityScenario.script) | the scenario chooser |
| [`Stacks/SimCitySettings.class`](SimCity/Stacks/SimCitySettings.class) | a group of settings |
| [`Stacks/SimCitySim.class`](SimCity/Stacks/SimCitySim.class) | the object that stands for sim, the simulator client |
| [`Stacks/SimCitySurveyor.script`](SimCity/Stacks/SimCitySurveyor.script) | the surveyor's script |
| [`Stacks/SimCitySurveyor.stack`](SimCity/Stacks/SimCitySurveyor.stack) | the surveyor: a view of part of the city |
| [`Stacks/SimCityTextField.class`](SimCity/Stacks/SimCityTextField.class) | SimCity's text field |
| [`Stacks/SimCityTitle.script`](SimCity/Stacks/SimCityTitle.script) | a window title |
| [`Stacks/SimCityWMMenu.script`](SimCity/Stacks/SimCityWMMenu.script) | the window menu |
| [`Stacks/SimTNTFixes.script`](SimCity/Stacks/SimTNTFixes.script) | fixes to TNT that SimCity needs |
| [`Stacks/SimTNTPanel.class`](SimCity/Stacks/SimTNTPanel.class) | a TNT panel wrapped as a HyperLook object |
| [`Stacks/SimTNTPieCanvas.class`](SimCity/Stacks/SimTNTPieCanvas.class) | a TNT canvas with pie menus wrapped as a HyperLook object |
| [`Stacks/SimTNTScrollList.class`](SimCity/Stacks/SimTNTScrollList.class) | a TNT scrolling list wrapped as a HyperLook object |
| [`Stacks/SimTNTTextField.class`](SimCity/Stacks/SimTNTTextField.class) | a TNT text field wrapped as a HyperLook object |
| [`Stacks/SimTNTVScrollbar.class`](SimCity/Stacks/SimTNTVScrollbar.class) | a TNT vertical scroll bar wrapped as a HyperLook object |
| [`Stacks/pie.ps`](SimCity/Stacks/pie.ps) | Don Hopkins's pie menus for NeWS |

## demos/HyperLook-Clocks

| File | What |
|---|---|
| [`Clock.class`](demos/HyperLook-Clocks/Clock.class) | the Clock class |
| [`ClockEditor.stack`](demos/HyperLook-Clocks/ClockEditor.stack) | a 1.5 property stack: edits a clock, a generic card object, with its own drawing tool |
| [`NeatClocks.stack`](demos/HyperLook-Clocks/NeatClocks.stack) | a stack of clocks |
| [`RoundClock.stack`](demos/HyperLook-Clocks/RoundClock.stack) | a round clock |

## demos/Happy

| File | What |
|---|---|
| [`Happy.class`](demos/Happy/Happy.class) | the Happy face class (Don Hopkins) |
| [`Happy.stack`](demos/Happy/Happy.stack) | a stack of happy faces |
| [`HappyProps.stack`](demos/Happy/HappyProps.stack) | a 1.5 property stack, Don's: each component answers ResetValue, CurrentValue, Check and Apply, and the stack sends Apply, Done and Reset to ObjectProps |

## demos/CAM

| File | What |
|---|---|
| [`CAM.class`](demos/CAM/CAM.class) | the CAM class |
| [`CAM.stack`](demos/CAM/CAM.stack) | the Cellular Automata Machine (Don Hopkins) |
| [`CAMView.class`](demos/CAM/CAMView.class) | a view of the cells |
| [`LavaLamp.stack`](demos/CAM/LavaLamp.stack) | the Lava Lamp |
| [`SharedModel.class`](demos/CAM/SharedModel.class) | a model shared with the cam client through a shared file canvas |
| [`SharedView.class`](demos/CAM/SharedView.class) | a view of a shared model |
