# The Funtime index

Every class in the Funtime, its slots, and every message: who answers it and who sends it.
Written by `tools/funtime-index.py` from the sources; run it again after editing them.
The documentation is the sources' own: the strings given to `doc` and `documentq`.
[MANUAL.md](../MANUAL.md) explains how the pieces fit together.

**Slots:** *saved* slots are persistent, written with the object when its stack is saved;
*own* slots are per instance (`inst`). **Messages:** HyperLook messages go through `Send`
(`[args] /Message target Send`), with `Sender` and `Target` set; NeWS methods through
`send` (`args /method object send`), the NeWS and TNT class system underneath.

## Classes

| Class | Superclass | Defined in | What |
|---|---|---|---|
| [BackGround](#class-background) | GraphObject | [HyperLook/src/HyperLook/BackGround.class:23](HyperLook/src/HyperLook/BackGround.class#L23) | This is the background class. |
| [Button](#class-button) | CardObject | [HyperLook/src/HyperLook/Button.class:23](HyperLook/src/HyperLook/Button.class#L23) | This is the button class, implementing push buttons, buttons with single and multiple dra… |
| [Card](#class-card) | BackGround | [HyperLook/src/HyperLook/Card.class:23](HyperLook/src/HyperLook/Card.class#L23) | This is the card class. |
| [CardObject](#class-cardobject) | GraphObject | [HyperLook/src/HyperLook/CardObject.class:23](HyperLook/src/HyperLook/CardObject.class#L23) | This is the card object class. |
| [ClassHLCanvas](#class-classhlcanvas) | ClassTrackingCanvas | [HyperLook/src/HyperLook/tntcanvas.ps:24](HyperLook/src/HyperLook/tntcanvas.ps#L24) | This is a canvas that handles HyperLook callbacks. |
| [ClassHLMenuCanvas](#class-classhlmenucanvas) | HyperLook, ClassCanvas | [HyperLook/src/HyperLook/tntmenu.ps:23](HyperLook/src/HyperLook/tntmenu.ps#L23) | This is a canvas that handles HyperLook menus. |
| [ClassTrackingCanvas](#class-classtrackingcanvas) | ClassCanvas, HyperLook | [HyperLook/src/HyperLook/track.ps:61](HyperLook/src/HyperLook/track.ps#L61) | This is a canvas that handles HyperLook tracking. |
| [ColorSelect](#class-colorselect) | CardObject | [HyperLook/src/HyperLook/ColorSelect.class:23](HyperLook/src/HyperLook/ColorSelect.class#L23) | This is the color selector class. |
| [DrawTool](#class-drawtool) | CardObject | [HyperLook/src/HyperLook/DrawTool.class:23](HyperLook/src/HyperLook/DrawTool.class#L23) | This is the drawing editor class. |
| [Field](#class-field) | CardObject | [HyperLook/src/HyperLook/Field.class:23](HyperLook/src/HyperLook/Field.class#L23) | This is a text field. |
| [GraphObject](#class-graphobject) | RootObject | [HyperLook/src/HyperLook/GraphObject.class:23](HyperLook/src/HyperLook/GraphObject.class#L23) | This is the graphical object class. |
| [HLMenu](#class-hlmenu) | HyperLook, ClassObject | [HyperLook/src/HyperLook/tntmenu.ps:113](HyperLook/src/HyperLook/tntmenu.ps#L113) | This is a class that handles HyperLook menus. |
| [HyperLook](#class-hyperlook) | ClassObject | [HyperLook/src/HyperLook/hyperlook.ps:28](HyperLook/src/HyperLook/hyperlook.ps#L28) | This is the HyperLook class, which contains all the functionality inherited by the other… |
| [List](#class-list) | CardObject | [HyperLook/src/HyperLook/List.class:23](HyperLook/src/HyperLook/List.class#L23) | This is the scrolling list class. |
| [PullDown](#class-pulldown) | CardObject | [HyperLook/src/HyperLook/PullDown.class:23](HyperLook/src/HyperLook/PullDown.class#L23) | This is the pulldown menu class. |
| [RootObject](#class-rootobject) | HyperLook | [HyperLook/src/HyperLook/RootObject.class:23](HyperLook/src/HyperLook/RootObject.class#L23) | This is the RootObject class, that supports HyperLook objects. |
| [Slider](#class-slider) | CardObject | [HyperLook/src/HyperLook/Slider.class:23](HyperLook/src/HyperLook/Slider.class#L23) | This is the slider class. It supports two types: /Bar and /ScrollBar. |
| [Stack](#class-stack) | StackFrame | [HyperLook/src/HyperLook/Stack.class:23](HyperLook/src/HyperLook/Stack.class#L23) | This is the stack class. |
| [StackEditor](#class-stackeditor) | CardObject | [HyperLook/src/HyperLook/StackEditor.class:23](HyperLook/src/HyperLook/StackEditor.class#L23) | This is the dummy stack editor class. |
| [StackFrame](#class-stackframe) | BackGround | [HyperLook/src/HyperLook/StackFrame.class:23](HyperLook/src/HyperLook/StackFrame.class#L23) | This is the stack frame class. |
| [Text](#class-text) | CardObject | [HyperLook/src/HyperLook/Text.class:23](HyperLook/src/HyperLook/Text.class#L23) | This is the text editor class. |
| [ClassPieMenu](#class-classpiemenu) | ClassCanvas, ClassControl | [SimCity/Stacks/pie.ps:42](SimCity/Stacks/pie.ps#L42) |  |
| [ClassPieMenuBag](#class-classpiemenubag) | ClassBag, ClassPieMenuCanvas | [SimCity/Stacks/pie.ps:1427](SimCity/Stacks/pie.ps#L1427) |  |
| [ClassPieMenuCanvas](#class-classpiemenucanvas) | ClassCanvas | [SimCity/Stacks/pie.ps:1364](SimCity/Stacks/pie.ps#L1364) |  |
| [ClassPieMenuService](#class-classpiemenuservice) | ClassNotifyInterest, ClassFullScreenInterest | [SimCity/Stacks/pie.ps:1031](SimCity/Stacks/pie.ps#L1031) |  |
| [ClassPreviewPieMenu](#class-classpreviewpiemenu) | ClassPieMenu | [SimCity/Stacks/pie.ps:957](SimCity/Stacks/pie.ps#L957) |  |
| [PieMenu](#class-piemenu) | SimCityPanel | [SimCity/Stacks/PieMenu.class:32](SimCity/Stacks/PieMenu.class#L32) | A TNT pie menu, popped up with the right button. Its items are in ItemList. |
| [SharedModel](#class-simcity-stacks-sharedmodel) | ClassCanvas | [SimCity/Stacks/SharedModel.class:7](SimCity/Stacks/SharedModel.class#L7) |  |
| [SharedView](#class-simcity-stacks-sharedview) | CardObject | [SimCity/Stacks/SharedView.class:7](SimCity/Stacks/SharedView.class#L7) |  |
| [SimCityEditorView](#class-simcityeditorview) | SharedView | [SimCity/Stacks/SimCityEditorView.class:11](SimCity/Stacks/SimCityEditorView.class#L11) |  |
| [SimCityFundSlider](#class-simcityfundslider) | SimCityPanel | [SimCity/Stacks/SimCityFundSlider.class:7](SimCity/Stacks/SimCityFundSlider.class#L7) |  |
| [SimCityMapView](#class-simcitymapview) | SharedView | [SimCity/Stacks/SimCityMapView.class:7](SimCity/Stacks/SimCityMapView.class#L7) |  |
| [SimCityMenuButton](#class-simcitymenubutton) | SimCityPanel | [SimCity/Stacks/SimCityMenuButton.class:7](SimCity/Stacks/SimCityMenuButton.class#L7) |  |
| [SimCityPanel](#class-simcitypanel) | CardObject | [SimCity/Stacks/SimCityPanel.class:7](SimCity/Stacks/SimCityPanel.class#L7) |  |
| [SimCityPieMenu](#class-simcitypiemenu) | SimCityPanel | [SimCity/Stacks/SimCityPieMenu.class:7](SimCity/Stacks/SimCityPieMenu.class#L7) |  |
| [SimCityPushButton](#class-simcitypushbutton) | SimCityPanel | [SimCity/Stacks/SimCityPushButton.class:7](SimCity/Stacks/SimCityPushButton.class#L7) |  |
| [SimCitySettings](#class-simcitysettings) | SimCityPanel | [SimCity/Stacks/SimCitySettings.class:7](SimCity/Stacks/SimCitySettings.class#L7) |  |
| [SimCitySim](#class-simcitysim) | ClassObject | [SimCity/Stacks/SimCitySim.class:7](SimCity/Stacks/SimCitySim.class#L7) |  |
| [SimCityTextField](#class-simcitytextfield) | SimCityPanel | [SimCity/Stacks/SimCityTextField.class:7](SimCity/Stacks/SimCityTextField.class#L7) |  |
| [SimTNTPanel](#class-simtntpanel) | ClassPanel | [SimCity/Stacks/SimTNTPanel.class:7](SimCity/Stacks/SimTNTPanel.class#L7) |  |
| [SimTNTPieCanvas](#class-simtntpiecanvas) | ClassPieMenuCanvas | [SimCity/Stacks/SimTNTPieCanvas.class:4](SimCity/Stacks/SimTNTPieCanvas.class#L4) |  |
| [SimTNTScrollList](#class-simtntscrolllist) | ClassScrollList | [SimCity/Stacks/SimTNTScrollList.class:7](SimCity/Stacks/SimTNTScrollList.class#L7) |  |
| [SimTNTTextField](#class-simtnttextfield) | ClassTextField | [SimCity/Stacks/SimTNTTextField.class:7](SimCity/Stacks/SimTNTTextField.class#L7) |  |
| [SimTNTVScrollbar](#class-simtntvscrollbar) | ClassVScrollbar | [SimCity/Stacks/SimTNTVScrollbar.class:7](SimCity/Stacks/SimTNTVScrollbar.class#L7) |  |
| [CAM](#class-cam) | ClassObject | [demos/CAM/CAM.class:2](demos/CAM/CAM.class#L2) |  |
| [CAMView](#class-camview) | SharedView | [demos/CAM/CAMView.class:1](demos/CAM/CAMView.class#L1) |  |
| [Clock](#class-clock) | CardObject | [demos/HyperLook-Clocks/Clock.class:1](demos/HyperLook-Clocks/Clock.class#L1) |  |
| [Happy](#class-happy) | CardObject | [demos/Happy/Happy.class:21](demos/Happy/Happy.class#L21) | This is the happy face class, implementing an anthropomorphic circle with an adjustable s… |
| [SharedModel](#class-demos-cam-sharedmodel) | ClassCanvas | [demos/CAM/SharedModel.class:6](demos/CAM/SharedModel.class#L6) |  |
| [SharedView](#class-demos-cam-sharedview) | CardObject | [demos/CAM/SharedView.class:2](demos/CAM/SharedView.class#L2) |  |

<a id="class-background"></a>
### BackGround

In [HyperLook/src/HyperLook/BackGround.class:23](HyperLook/src/HyperLook/BackGround.class#L23). Superclasses: [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the background class.

| Slot | Kind | Documentation |
|---|---|---|
| [`Objects`](HyperLook/src/HyperLook/BackGround.class#L26) | variable, saved, own | A list of objects. The front-most object appears last in the list. |
| [`Showing?`](HyperLook/src/HyperLook/BackGround.class#L29) | variable, own | A flag indicating whether the background is currently visible on the stack. |
| [`ClassHelpText`](HyperLook/src/HyperLook/BackGround.class#L31) | variable |  |
| [`Show`](HyperLook/src/HyperLook/BackGround.class#L32) | method |  |
| [`Hide`](HyperLook/src/HyperLook/BackGround.class#L35) | method | -- Hide the background. Ignored. |
| [`OnOpen`](HyperLook/src/HyperLook/BackGround.class#L38) | method | -- Called when the background is opened. |
| [`OnClose`](HyperLook/src/HyperLook/BackGround.class#L41) | method | -- Called when the backgroun is closed. |
| [`SetScript`](HyperLook/src/HyperLook/BackGround.class#L47) | method | string -- boolean Change the script of the background, sending an /OnClose message to all contained objects beforehand, and an /OnOpen message afterwards. Retu… |
| [`Draw`](HyperLook/src/HyperLook/BackGround.class#L55) | method | -- Draw all the objects contained in the background. |
| [`DrawAll`](HyperLook/src/HyperLook/BackGround.class#L56) | method |  |
| [`WidePath`](HyperLook/src/HyperLook/BackGround.class#L65) | method | -- Put a path around all the objects contained in the background, slightly larger than their bounding boxes. |
| [`WidePathAll`](HyperLook/src/HyperLook/BackGround.class#L66) | method |  |
| [`ClearObj`](HyperLook/src/HyperLook/BackGround.class#L70) | method | -- Clear an object from the background. The object that sent the message is removed. |
| [`PutObj`](HyperLook/src/HyperLook/BackGround.class#L78) | method | -- Put an object on the background. The object that sent the message is added. |
| [`destroyobj`](HyperLook/src/HyperLook/BackGround.class#L86) | method | -- Destroy the background, only when there are no more cards using it. |
| [`ObjectToFront`](HyperLook/src/HyperLook/BackGround.class#L93) | method |  |
| [`ObjectToBack`](HyperLook/src/HyperLook/BackGround.class#L98) | method |  |
| [`PasteObject`](HyperLook/src/HyperLook/BackGround.class#L106) | method | object -- Paste a given object into the background. |
| [`InsertNewObject`](HyperLook/src/HyperLook/BackGround.class#L125) | method | obj -- Insert a new object onto the background. |
| [`Info`](HyperLook/src/HyperLook/BackGround.class#L140) | method | -- Show information about this background. |
| [`BackInfo`](HyperLook/src/HyperLook/BackGround.class#L143) | method | -- Show information about this background. See /Info. |
| [`PropStack`](HyperLook/src/HyperLook/BackGround.class#L146) | method | -- stack\|null The property stack of the background. |
| [`OnHelp`](HyperLook/src/HyperLook/BackGround.class#L149) | method | -- Handle the Help key. |

<a id="class-button"></a>
### Button

In [HyperLook/src/HyperLook/Button.class:23](HyperLook/src/HyperLook/Button.class#L23). Superclasses: [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the button class, implementing push buttons, buttons with single and multiple drawings, check boxes, and transparent buttons.

| Slot | Kind | Documentation |
|---|---|---|
| [`Matrix`](HyperLook/src/HyperLook/Button.class#L24) | variable |  |
| [`Width`](HyperLook/src/HyperLook/Button.class#L25) | variable |  |
| [`Height`](HyperLook/src/HyperLook/Button.class#L26) | variable |  |
| [`Visible?`](HyperLook/src/HyperLook/Button.class#L27) | variable |  |
| [`Round`](HyperLook/src/HyperLook/Button.class#L28) | variable, saved, own | Rounding of push buttons. |
| [`ButtonWidth`](HyperLook/src/HyperLook/Button.class#L29) | variable, saved, own | Size of the checkbox button. |
| [`Value`](HyperLook/src/HyperLook/Button.class#L30) | variable | State of the button. |
| [`Label`](HyperLook/src/HyperLook/Button.class#L31) | variable |  |
| [`ButtonType`](HyperLook/src/HyperLook/Button.class#L34) | variable, saved, own | The type of button: /Push, /Drawing, /Check, or /Transparent. |
| [`DrawingData`](HyperLook/src/HyperLook/Button.class#L37) | variable, saved, own | The drawing shown by the button when it is a drawing button. |
| [`Alternating?`](HyperLook/src/HyperLook/Button.class#L38) | variable, saved |  |
| [`Changed?`](HyperLook/src/HyperLook/Button.class#L39) | variable | True if the button's value has been changed. |
| [`ClassHelpText`](HyperLook/src/HyperLook/Button.class#L44) | method |  |
| [`Path`](HyperLook/src/HyperLook/Button.class#L61) | method | -- Set the path to the shape of the button. |
| [`DrawHilite`](HyperLook/src/HyperLook/Button.class#L70) | method | value -- Draw the hilite of the button. This applies only to check boxes. |
| [`DrawPushButton`](HyperLook/src/HyperLook/Button.class#L90) | method | boolean -- Draws a push button. It the boolean argument is false the button is drawn inverted. |
| [`Draw`](HyperLook/src/HyperLook/Button.class#L105) | method | -- Draw the button. |
| [`TrackMouse`](HyperLook/src/HyperLook/Button.class#L138) | method | proc -- bool Track the mouse after pressing over a button. Executes proc when the mouse enters or leaves the current path (the shape of the button), with a boo… |
| [`OnMouse`](HyperLook/src/HyperLook/Button.class#L156) | method | -- Called when the user clicks the left mouse button in this button. An 'Action' message is send to the button if the mouse button is released inside the butto… |
| [`Press`](HyperLook/src/HyperLook/Button.class#L204) | method | -- Press the button and execute the action. |
| [`SetValue`](HyperLook/src/HyperLook/Button.class#L218) | method | nr/boolean -- Change the value of the button. This does not apply to push-buttons. A boolean value is translated into 0 or 1. |
| [`GetBestSize`](HyperLook/src/HyperLook/Button.class#L233) | method | -- width height Returns the buttons preferred size. See also: BestSize. |
| [`BestSize`](HyperLook/src/HyperLook/Button.class#L254) | method | -- Change the size of the button to fit the drawing. This only applies to drawing-type buttons. See also: GetBestSize. |
| [`SetDrawing`](HyperLook/src/HyperLook/Button.class#L258) | method | drawing -- Set the drawing of the Button. It also changes the ButtonType to Drawing. |

<a id="class-card"></a>
### Card

In [HyperLook/src/HyperLook/Card.class:23](HyperLook/src/HyperLook/Card.class#L23). Superclasses: [BackGround](#class-background) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the card class.

| Slot | Kind | Documentation |
|---|---|---|
| [`ClassHelpText`](HyperLook/src/HyperLook/Card.class#L25) | method |  |
| [`clone`](HyperLook/src/HyperLook/Card.class#L31) | method |  |
| [`CopyCard`](HyperLook/src/HyperLook/Card.class#L40) | method | -- Copy this card to the clipboard. |
| [`NewBack`](HyperLook/src/HyperLook/Card.class#L43) | method | -- Create a new background for this card. |
| [`destroyobj`](HyperLook/src/HyperLook/Card.class#L58) | method | -- Destroy this card, its background and the objects on it. |
| [`Info`](HyperLook/src/HyperLook/Card.class#L68) | method | -- Show information about this card. |
| [`CardInfo`](HyperLook/src/HyperLook/Card.class#L71) | method | -- Show information about this card. See /Info. |
| [`PropStack`](HyperLook/src/HyperLook/Card.class#L74) | method | -- stack\|null The property stack of the card. |
| [`BackInfo`](HyperLook/src/HyperLook/Card.class#L77) | method | -- Show information on this card's background. |

<a id="class-cardobject"></a>
### CardObject

In [HyperLook/src/HyperLook/CardObject.class:23](HyperLook/src/HyperLook/CardObject.class#L23). Superclasses: [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the card object class.

| Slot | Kind | Documentation |
|---|---|---|
| [`FontName`](HyperLook/src/HyperLook/CardObject.class#L26) | variable, saved, own | The name of the font which is used to display text inside the object. |
| [`FontSize`](HyperLook/src/HyperLook/CardObject.class#L29) | variable, saved, own | The size of the font (in points) which is used to display text inside the object. |
| [`Color`](HyperLook/src/HyperLook/CardObject.class#L30) | variable, saved, own | The line/stroke/text color of the object. |
| [`FillColor`](HyperLook/src/HyperLook/CardObject.class#L31) | variable, saved, own | The color used to fill the object. |
| [`Visible?`](HyperLook/src/HyperLook/CardObject.class#L34) | variable, saved, own | A flag which indicates whether the object is visible or not. |
| [`Focus?`](HyperLook/src/HyperLook/CardObject.class#L38) | variable, own | A flag which is true if the object currently holds the focus for characters typed in the stack. |
| [`FocusNr`](HyperLook/src/HyperLook/CardObject.class#L43) | variable, saved | Focus rank number. To allow tabbing through multiple fields and text items. -1 means that the object is not interested in the focus. 100 is the default for obj… |
| [`Value`](HyperLook/src/HyperLook/CardObject.class#L46) | variable, saved, own | The value of the object. The value depends on the type of the object. |
| [`Label`](HyperLook/src/HyperLook/CardObject.class#L47) | variable, saved, own | The label of the object (if any). |
| [`GlueN`](HyperLook/src/HyperLook/CardObject.class#L50) | variable, saved | A flag which, if true, makes the top edge of the object stick to the top edge of the stack. |
| [`GlueE`](HyperLook/src/HyperLook/CardObject.class#L53) | variable, saved | A flag which, if true, makes the right edge of the object stick to the right edge of the stack. |
| [`GlueS`](HyperLook/src/HyperLook/CardObject.class#L56) | variable, saved | A flag which, if true, makes the bottom edge of the object stick to the bottom edge of the stack. |
| [`GlueW`](HyperLook/src/HyperLook/CardObject.class#L59) | variable, saved | A flag which, if true, makes the left edge of the object stick to the left edge of the stack. |
| [`ClassHelpText`](HyperLook/src/HyperLook/CardObject.class#L61) | variable |  |
| [`Showing?`](HyperLook/src/HyperLook/CardObject.class#L65) | method | -- flag Returns true if the object is visible and its parent is showing. |
| [`OnOpen`](HyperLook/src/HyperLook/CardObject.class#L68) | method | -- Called when the object is opened. |
| [`OnClose`](HyperLook/src/HyperLook/CardObject.class#L71) | method | -- Called when the object is closed. |
| [`NeedsDraw?`](HyperLook/src/HyperLook/CardObject.class#L76) | method | -- flag Returns true if the object needs to draw, and if so, sets the canvas and initializes the coordinate system. |
| [`Update`](HyperLook/src/HyperLook/CardObject.class#L87) | method | -- Update the object. Make sure that all objects below and above are updated as well. |
| [`Damage`](HyperLook/src/HyperLook/CardObject.class#L99) | method | -- Repaint an object making sure that all of it is repainted properly. |
| [`Show`](HyperLook/src/HyperLook/CardObject.class#L102) | method | -- Show the object. |
| [`Hide`](HyperLook/src/HyperLook/CardObject.class#L105) | method | -- Hide the object. |
| [`ToFront`](HyperLook/src/HyperLook/CardObject.class#L114) | method | -- Send the object to the front of the pile. |
| [`ToBack`](HyperLook/src/HyperLook/CardObject.class#L117) | method | -- Send the object to the back of the pile. |
| [`ToStack`](HyperLook/src/HyperLook/CardObject.class#L120) | method | -- Send the object to the stack. |
| [`ToBackGround`](HyperLook/src/HyperLook/CardObject.class#L128) | method | -- Send the object to the background. |
| [`ToCard`](HyperLook/src/HyperLook/CardObject.class#L136) | method | -- Send the object to the card. |
| [`Reshape`](HyperLook/src/HyperLook/CardObject.class#L144) | method | x y width height -- Change the size and location of the object. |
| [`Move`](HyperLook/src/HyperLook/CardObject.class#L158) | method | x y -- Change the position of the object. |
| [`Size`](HyperLook/src/HyperLook/CardObject.class#L161) | method | width height -- Change the size of the object. |
| [`Position`](HyperLook/src/HyperLook/CardObject.class#L162) | method |  |
| [`OnStackSize`](HyperLook/src/HyperLook/CardObject.class#L195) | method | -- Called on stack size change. Positions the object as specified by the glue. See also: GlueN, GlueS, GlueE, GlueW, and Position. |
| [`Path`](HyperLook/src/HyperLook/CardObject.class#L205) | method | -- Sets the current path to the shape of the object. |
| [`WidePath`](HyperLook/src/HyperLook/CardObject.class#L209) | method | -- Sets the path to a rectangle a little bigger than the object. Useful for causing repainting. |
| [`Draw`](HyperLook/src/HyperLook/CardObject.class#L223) | method | -- Draw the object. |
| [`destroyobj`](HyperLook/src/HyperLook/CardObject.class#L227) | method | -- Destroy this object, taking down any info stacks editing it, and generally cleaning up. |
| [`ClearObj`](HyperLook/src/HyperLook/CardObject.class#L236) | method | -- Delete the object. |
| [`SetScript`](HyperLook/src/HyperLook/CardObject.class#L247) | method | string -- boolean Change the script of the object, calling /OnClose beforehand, and /OnOpen afterwards, and taking care of the focus. Returns true if successfu… |
| [`CopyObj`](HyperLook/src/HyperLook/CardObject.class#L256) | method | -- Copy the object to the clipboard. |
| [`DupObj`](HyperLook/src/HyperLook/CardObject.class#L264) | method | dx dy -- Duplicate the object, offsetting the new one by (dx,dy). |
| [`NudgeLeft`](HyperLook/src/HyperLook/CardObject.class#L272) | method | dx -- Nudge the object left a bit. |
| [`NudgeRight`](HyperLook/src/HyperLook/CardObject.class#L275) | method | dx -- Nudge the object right a bit. |
| [`NudgeUp`](HyperLook/src/HyperLook/CardObject.class#L278) | method | dy -- Nudge the object up a bit. |
| [`NudgeDown`](HyperLook/src/HyperLook/CardObject.class#L281) | method | dy -- Nudge the object down a bit. |
| [`MakeDraw`](HyperLook/src/HyperLook/CardObject.class#L286) | method | width height proc\|name -- EPSDrawing Generate an Encapsulated PostScript drawing of the results of executing the given procedure or name. |
| [`GenDraw`](HyperLook/src/HyperLook/CardObject.class#L325) | method | -- Generate a drawing of the object and put it in the global variable 'TheDrawing'. |
| [`CopyAsDrawing`](HyperLook/src/HyperLook/CardObject.class#L333) | method | -- Copy an object as a drawing to the clipboard, giving some feedback. |
| [`CopyDraw`](HyperLook/src/HyperLook/CardObject.class#L337) | method |  |
| [`SaveAsDrawing`](HyperLook/src/HyperLook/CardObject.class#L348) | method | filename -- Generate a drawing of the object, and save it to the file. |
| [`CutObj`](HyperLook/src/HyperLook/CardObject.class#L365) | method | -- Cut an object. Equivalent to CopyObj followed by ClearObj. |
| [`OnMouse`](HyperLook/src/HyperLook/CardObject.class#L368) | method | -- Called on a mouse click. |
| [`OnSize`](HyperLook/src/HyperLook/CardObject.class#L371) | method | -- Called when the object is resized. |
| [`SetValue`](HyperLook/src/HyperLook/CardObject.class#L374) | method | val -- Set the value of the object. |
| [`FontChange`](HyperLook/src/HyperLook/CardObject.class#L378) | method | -- Called when the font is changed. Adjust and repaint the object. |
| [`SetFontName`](HyperLook/src/HyperLook/CardObject.class#L382) | method | fontname -- Set the name of the font used by the object. |
| [`SetFontSize`](HyperLook/src/HyperLook/CardObject.class#L386) | method | size -- Set the size of the font used by the object. |
| [`SetFontParam`](HyperLook/src/HyperLook/CardObject.class#L392) | method | name size -- Set the name and the size of the font used by the object. |
| [`FocusRank`](HyperLook/src/HyperLook/CardObject.class#L400) | method | -- nr Return the focus rank number, which determines focus ordering. |
| [`FocusForward`](HyperLook/src/HyperLook/CardObject.class#L405) | method | -- Forward the focus to the next object in the focus order, the one with the next higher rank. |
| [`AcceptFocus`](HyperLook/src/HyperLook/CardObject.class#L408) | method | -- Take the input focus. |
| [`RejectAscii`](HyperLook/src/HyperLook/CardObject.class#L413) | method | -- Lose the input focus. |
| [`Info`](HyperLook/src/HyperLook/CardObject.class#L416) | method | -- Show the information on this object. |
| [`PropStack`](HyperLook/src/HyperLook/CardObject.class#L426) | method | -- stack\|null The property stack of the object. |
| [`OnHelp`](HyperLook/src/HyperLook/CardObject.class#L435) | method | -- Handle the Help key. |

<a id="class-classhlcanvas"></a>
### ClassHLCanvas

In [HyperLook/src/HyperLook/tntcanvas.ps:24](HyperLook/src/HyperLook/tntcanvas.ps#L24). Superclasses: [ClassTrackingCanvas](#class-classtrackingcanvas) → ClassCanvas. This is a canvas that handles HyperLook callbacks.

| Slot | Kind | Documentation |
|---|---|---|
| [`Transparent`](HyperLook/src/HyperLook/tntcanvas.ps#L25) | variable |  |
| [`Retained`](HyperLook/src/HyperLook/tntcanvas.ps#L26) | variable |  |
| [`Frontable?`](HyperLook/src/HyperLook/tntcanvas.ps#L27) | variable |  |
| [`Openable?`](HyperLook/src/HyperLook/tntcanvas.ps#L28) | variable |  |
| [`Helpable?`](HyperLook/src/HyperLook/tntcanvas.ps#L29) | variable |  |
| [`Keyable?`](HyperLook/src/HyperLook/tntcanvas.ps#L30) | variable |  |
| [`Target`](HyperLook/src/HyperLook/tntcanvas.ps#L32) | variable |  |
| [`CanvasMenu`](HyperLook/src/HyperLook/tntcanvas.ps#L33) | variable |  |
| [`OnUpdate`](HyperLook/src/HyperLook/tntcanvas.ps#L34) | variable |  |
| [`OnAscii`](HyperLook/src/HyperLook/tntcanvas.ps#L35) | variable |  |
| [`OnAsciiUp`](HyperLook/src/HyperLook/tntcanvas.ps#L36) | variable |  |
| [`OnLeft`](HyperLook/src/HyperLook/tntcanvas.ps#L37) | variable |  |
| [`OnMiddle`](HyperLook/src/HyperLook/tntcanvas.ps#L38) | variable |  |
| [`OnRight`](HyperLook/src/HyperLook/tntcanvas.ps#L39) | variable |  |
| [`OnEnter`](HyperLook/src/HyperLook/tntcanvas.ps#L40) | variable |  |
| [`OnExit`](HyperLook/src/HyperLook/tntcanvas.ps#L41) | variable |  |
| [`OnMeta`](HyperLook/src/HyperLook/tntcanvas.ps#L42) | variable |  |
| [`OnHelp`](HyperLook/src/HyperLook/tntcanvas.ps#L43) | variable |  |
| [`OnAgain`](HyperLook/src/HyperLook/tntcanvas.ps#L44) | variable |  |
| [`OnProps`](HyperLook/src/HyperLook/tntcanvas.ps#L45) | variable |  |
| [`OnUndo`](HyperLook/src/HyperLook/tntcanvas.ps#L46) | variable |  |
| [`OnFront`](HyperLook/src/HyperLook/tntcanvas.ps#L47) | variable |  |
| [`OnCopy`](HyperLook/src/HyperLook/tntcanvas.ps#L48) | variable |  |
| [`OnOpen`](HyperLook/src/HyperLook/tntcanvas.ps#L49) | variable |  |
| [`OnPaste`](HyperLook/src/HyperLook/tntcanvas.ps#L50) | variable |  |
| [`OnFind`](HyperLook/src/HyperLook/tntcanvas.ps#L51) | variable |  |
| [`OnCut`](HyperLook/src/HyperLook/tntcanvas.ps#L52) | variable |  |
| [`HandleHelp`](HyperLook/src/HyperLook/tntcanvas.ps#L78) | method |  |
| [`HandleAgain`](HyperLook/src/HyperLook/tntcanvas.ps#L79) | method |  |
| [`HandleProps`](HyperLook/src/HyperLook/tntcanvas.ps#L80) | method |  |
| [`HandleUndo`](HyperLook/src/HyperLook/tntcanvas.ps#L81) | method |  |
| [`HandleFront`](HyperLook/src/HyperLook/tntcanvas.ps#L82) | method |  |
| [`HandleCopy`](HyperLook/src/HyperLook/tntcanvas.ps#L83) | method |  |
| [`HandleOpen`](HyperLook/src/HyperLook/tntcanvas.ps#L84) | method |  |
| [`HandlePaste`](HyperLook/src/HyperLook/tntcanvas.ps#L85) | method |  |
| [`HandleFind`](HyperLook/src/HyperLook/tntcanvas.ps#L86) | method |  |
| [`HandleCut`](HyperLook/src/HyperLook/tntcanvas.ps#L87) | method |  |
| [`KeyStart`](HyperLook/src/HyperLook/tntcanvas.ps#L88) | method |  |
| [`KeyStop`](HyperLook/src/HyperLook/tntcanvas.ps#L93) | method |  |
| [`StandardKey`](HyperLook/src/HyperLook/tntcanvas.ps#L94) | method |  |
| [`StandardKeyUp`](HyperLook/src/HyperLook/tntcanvas.ps#L95) | method |  |
| [`FunctionKey`](HyperLook/src/HyperLook/tntcanvas.ps#L96) | method |  |
| [`MetaKey`](HyperLook/src/HyperLook/tntcanvas.ps#L102) | variable |  |
| [`HyperLookTrackRight?`](HyperLook/src/HyperLook/tntcanvas.ps#L109) | variable |  |
| [`activate`](HyperLook/src/HyperLook/tntcanvas.ps#L110) | method |  |
| [`deactivate`](HyperLook/src/HyperLook/tntcanvas.ps#L116) | method |  |
| [`settrackable`](HyperLook/src/HyperLook/tntcanvas.ps#L122) | method |  |
| [`HandleFocusNotice`](HyperLook/src/HyperLook/tntcanvas.ps#L129) | method |  |
| [`mouseevent`](HyperLook/src/HyperLook/tntcanvas.ps#L130) | method |  |
| [`onadjust`](HyperLook/src/HyperLook/tntcanvas.ps#L133) | method |  |
| [`onpoint`](HyperLook/src/HyperLook/tntcanvas.ps#L134) | method |  |
| [`onmenu`](HyperLook/src/HyperLook/tntcanvas.ps#L135) | method |  |
| [`Paint`](HyperLook/src/HyperLook/tntcanvas.ps#L142) | method |  |
| [`CanvasPaint`](HyperLook/src/HyperLook/tntcanvas.ps#L143) | method |  |
| [`sendtarget`](HyperLook/src/HyperLook/tntcanvas.ps#L144) | method |  |
| [`sendit`](HyperLook/src/HyperLook/tntcanvas.ps#L145) | method |  |
| [`path`](HyperLook/src/HyperLook/tntcanvas.ps#L156) | method |  |
| [`Obscured?`](HyperLook/src/HyperLook/tntcanvas.ps#L157) | method |  |

<a id="class-classhlmenucanvas"></a>
### ClassHLMenuCanvas

In [HyperLook/src/HyperLook/tntmenu.ps:23](HyperLook/src/HyperLook/tntmenu.ps#L23). Superclasses: [HyperLook](#class-hyperlook) → ClassObject. This is a canvas that handles HyperLook menus.

| Slot | Kind | Documentation |
|---|---|---|
| [`target`](HyperLook/src/HyperLook/tntmenu.ps#L24) | variable |  |
| [`Transparent`](HyperLook/src/HyperLook/tntmenu.ps#L25) | variable |  |
| [`SaveBehind`](HyperLook/src/HyperLook/tntmenu.ps#L26) | variable |  |
| [`Paint`](HyperLook/src/HyperLook/tntmenu.ps#L28) | method |  |
| [`NewInit`](HyperLook/src/HyperLook/tntmenu.ps#L29) | method |  |
| [`destroy`](HyperLook/src/HyperLook/tntmenu.ps#L34) | method |  |
| [`map`](HyperLook/src/HyperLook/tntmenu.ps#L35) | method |  |

<a id="class-classtrackingcanvas"></a>
### ClassTrackingCanvas

In [HyperLook/src/HyperLook/track.ps:61](HyperLook/src/HyperLook/track.ps#L61). Superclasses: ClassCanvas. This is a canvas that handles HyperLook tracking.

| Slot | Kind | Documentation |
|---|---|---|
| [`Trackable?`](HyperLook/src/HyperLook/track.ps#L62) | variable |  |
| [`track_lev`](HyperLook/src/HyperLook/track.ps#L65) | variable |  |
| [`TrackMon`](HyperLook/src/HyperLook/track.ps#L67) | variable |  |
| [`NewInit`](HyperLook/src/HyperLook/track.ps#L68) | method |  |
| [`onpoint`](HyperLook/src/HyperLook/track.ps#L69) | method |  |
| [`onadjust`](HyperLook/src/HyperLook/track.ps#L70) | method |  |
| [`onmenu`](HyperLook/src/HyperLook/track.ps#L71) | method |  |
| [`track_send`](HyperLook/src/HyperLook/track.ps#L72) | method |  |
| [`HyperLookTrack?`](HyperLook/src/HyperLook/track.ps#L80) | variable |  |
| [`TrackStop`](HyperLook/src/HyperLook/track.ps#L134) | method |  |
| [`Canceled?`](HyperLook/src/HyperLook/track.ps#L139) | variable |  |
| [`TrackCancel`](HyperLook/src/HyperLook/track.ps#L140) | method |  |

<a id="class-colorselect"></a>
### ColorSelect

In [HyperLook/src/HyperLook/ColorSelect.class:23](HyperLook/src/HyperLook/ColorSelect.class#L23). Superclasses: [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the color selector class.

| Slot | Kind | Documentation |
|---|---|---|
| [`Matrix`](HyperLook/src/HyperLook/ColorSelect.class#L24) | variable |  |
| [`Width`](HyperLook/src/HyperLook/ColorSelect.class#L25) | variable |  |
| [`Height`](HyperLook/src/HyperLook/ColorSelect.class#L26) | variable |  |
| [`Visible?`](HyperLook/src/HyperLook/ColorSelect.class#L27) | variable |  |
| [`Value`](HyperLook/src/HyperLook/ColorSelect.class#L28) | variable | The currently selected color. |
| [`Label`](HyperLook/src/HyperLook/ColorSelect.class#L29) | variable |  |
| [`Changed?`](HyperLook/src/HyperLook/ColorSelect.class#L32) | variable | True if the color selector's value has been changed. |
| [`ClassHelpText`](HyperLook/src/HyperLook/ColorSelect.class#L34) | variable |  |
| [`DrawValue`](HyperLook/src/HyperLook/ColorSelect.class#L39) | method | -- Draw the value (the selected color). |
| [`Draw`](HyperLook/src/HyperLook/ColorSelect.class#L51) | method | -- Draw the color selector. |
| [`OnMouse`](HyperLook/src/HyperLook/ColorSelect.class#L65) | method | -- Called when the user clicks the left mouse button in the color selector. Pops up a nice color menu. |
| [`SetValue`](HyperLook/src/HyperLook/ColorSelect.class#L74) | method | color -- Change the value to a color. |

<a id="class-drawtool"></a>
### DrawTool

In [HyperLook/src/HyperLook/DrawTool.class:23](HyperLook/src/HyperLook/DrawTool.class#L23). Superclasses: [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the drawing editor class.

| Slot | Kind | Documentation |
|---|---|---|
| [`PanW`](HyperLook/src/HyperLook/DrawTool.class#L24) | variable |  |
| [`PanH`](HyperLook/src/HyperLook/DrawTool.class#L25) | variable |  |
| [`PanelW`](HyperLook/src/HyperLook/DrawTool.class#L26) | variable |  |
| [`ZoomW`](HyperLook/src/HyperLook/DrawTool.class#L27) | variable |  |
| [`ScrollW`](HyperLook/src/HyperLook/DrawTool.class#L28) | variable |  |
| [`PaperY`](HyperLook/src/HyperLook/DrawTool.class#L29) | variable |  |
| [`PaperMar`](HyperLook/src/HyperLook/DrawTool.class#L30) | variable |  |
| [`PaperMar2`](HyperLook/src/HyperLook/DrawTool.class#L31) | variable |  |
| [`MinGridLine`](HyperLook/src/HyperLook/DrawTool.class#L32) | variable |  |
| [`LineWidths`](HyperLook/src/HyperLook/DrawTool.class#L33) | variable |  |
| [`MX`](HyperLook/src/HyperLook/DrawTool.class#L34) | variable |  |
| [`Modes`](HyperLook/src/HyperLook/DrawTool.class#L35) | variable |  |
| [`ClassHelpText`](HyperLook/src/HyperLook/DrawTool.class#L38) | method |  |
| [`HScrollX`](HyperLook/src/HyperLook/DrawTool.class#L45) | method |  |
| [`HScrollW`](HyperLook/src/HyperLook/DrawTool.class#L46) | method |  |
| [`HScrollValue`](HyperLook/src/HyperLook/DrawTool.class#L47) | method |  |
| [`HScrollMax`](HyperLook/src/HyperLook/DrawTool.class#L48) | method |  |
| [`HScrollPageSize`](HyperLook/src/HyperLook/DrawTool.class#L49) | method |  |
| [`HScrollLineSize`](HyperLook/src/HyperLook/DrawTool.class#L50) | method |  |
| [`VScrollX`](HyperLook/src/HyperLook/DrawTool.class#L51) | method |  |
| [`VScrollY`](HyperLook/src/HyperLook/DrawTool.class#L52) | variable |  |
| [`VScrollH`](HyperLook/src/HyperLook/DrawTool.class#L53) | method |  |
| [`VScrollValue`](HyperLook/src/HyperLook/DrawTool.class#L54) | method |  |
| [`VScrollMax`](HyperLook/src/HyperLook/DrawTool.class#L55) | method |  |
| [`VScrollPageSize`](HyperLook/src/HyperLook/DrawTool.class#L56) | method |  |
| [`VScrollLineSize`](HyperLook/src/HyperLook/DrawTool.class#L57) | method |  |
| [`ScrollPreview`](HyperLook/src/HyperLook/DrawTool.class#L58) | variable |  |
| [`ScrollStroke`](HyperLook/src/HyperLook/DrawTool.class#L59) | method |  |
| [`ScrollFill`](HyperLook/src/HyperLook/DrawTool.class#L60) | method |  |
| [`ScrollColor`](HyperLook/src/HyperLook/DrawTool.class#L61) | method |  |
| [`Matrix`](HyperLook/src/HyperLook/DrawTool.class#L62) | variable |  |
| [`Width`](HyperLook/src/HyperLook/DrawTool.class#L63) | variable |  |
| [`Height`](HyperLook/src/HyperLook/DrawTool.class#L64) | variable |  |
| [`Visible?`](HyperLook/src/HyperLook/DrawTool.class#L65) | variable |  |
| [`PaperX`](HyperLook/src/HyperLook/DrawTool.class#L66) | method |  |
| [`PaperWidth`](HyperLook/src/HyperLook/DrawTool.class#L67) | variable, saved |  |
| [`PaperHeight`](HyperLook/src/HyperLook/DrawTool.class#L68) | variable, saved |  |
| [`PaperMx`](HyperLook/src/HyperLook/DrawTool.class#L69) | method, saved |  |
| [`Color`](HyperLook/src/HyperLook/DrawTool.class#L70) | variable |  |
| [`FillColor`](HyperLook/src/HyperLook/DrawTool.class#L71) | variable |  |
| [`PaperColor`](HyperLook/src/HyperLook/DrawTool.class#L72) | variable, saved | Color used to draw the paper. |
| [`PaperOutsideColor`](HyperLook/src/HyperLook/DrawTool.class#L73) | variable, saved | Color used to draw the area outside of the paper. |
| [`MarkerColor`](HyperLook/src/HyperLook/DrawTool.class#L75) | variable, saved | Color used to draw the markers. |
| [`GridColor`](HyperLook/src/HyperLook/DrawTool.class#L76) | variable, saved | Color used to draw the grid. |
| [`ActiveColor`](HyperLook/src/HyperLook/DrawTool.class#L77) | variable, saved | Color used to draw the active controls. |
| [`PaperW`](HyperLook/src/HyperLook/DrawTool.class#L78) | method |  |
| [`PaperH`](HyperLook/src/HyperLook/DrawTool.class#L79) | method |  |
| [`Connect`](HyperLook/src/HyperLook/DrawTool.class#L80) | variable |  |
| [`PanelSel`](HyperLook/src/HyperLook/DrawTool.class#L81) | variable |  |
| [`Zoom`](HyperLook/src/HyperLook/DrawTool.class#L82) | method |  |
| [`Grid`](HyperLook/src/HyperLook/DrawTool.class#L83) | variable, saved |  |
| [`GridLine`](HyperLook/src/HyperLook/DrawTool.class#L84) | variable, saved |  |
| [`RotGrid`](HyperLook/src/HyperLook/DrawTool.class#L85) | variable, saved |  |
| [`GridLines?`](HyperLook/src/HyperLook/DrawTool.class#L86) | variable, saved | True to display grid lines. |
| [`EditText?`](HyperLook/src/HyperLook/DrawTool.class#L87) | variable |  |
| [`Editable?`](HyperLook/src/HyperLook/DrawTool.class#L88) | variable, saved | True if the drawing is editable. |
| [`Changed?`](HyperLook/src/HyperLook/DrawTool.class#L89) | variable |  |
| [`DrawFileName`](HyperLook/src/HyperLook/DrawTool.class#L90) | variable |  |
| [`DupX`](HyperLook/src/HyperLook/DrawTool.class#L91) | variable |  |
| [`DupY`](HyperLook/src/HyperLook/DrawTool.class#L92) | variable |  |
| [`LineWidth`](HyperLook/src/HyperLook/DrawTool.class#L93) | variable |  |
| [`Focus?`](HyperLook/src/HyperLook/DrawTool.class#L94) | variable |  |
| [`Objects`](HyperLook/src/HyperLook/DrawTool.class#L95) | variable, saved |  |
| [`Marked`](HyperLook/src/HyperLook/DrawTool.class#L96) | variable |  |
| [`UndoFileName`](HyperLook/src/HyperLook/DrawTool.class#L97) | variable |  |
| [`UndoObjects`](HyperLook/src/HyperLook/DrawTool.class#L98) | variable |  |
| [`UndoMarked`](HyperLook/src/HyperLook/DrawTool.class#L99) | variable |  |
| [`CurrentFontName`](HyperLook/src/HyperLook/DrawTool.class#L100) | variable |  |
| [`CurrentFontStyle`](HyperLook/src/HyperLook/DrawTool.class#L101) | variable |  |
| [`CurrentFontSize`](HyperLook/src/HyperLook/DrawTool.class#L102) | variable |  |
| [`CurrentFont`](HyperLook/src/HyperLook/DrawTool.class#L103) | method |  |
| [`CurrentAdjust`](HyperLook/src/HyperLook/DrawTool.class#L104) | variable |  |
| [`CurrentStroke`](HyperLook/src/HyperLook/DrawTool.class#L105) | variable |  |
| [`CurrentFill`](HyperLook/src/HyperLook/DrawTool.class#L106) | variable |  |
| [`CurrentStrokeColor`](HyperLook/src/HyperLook/DrawTool.class#L107) | variable |  |
| [`CurrentFillColor`](HyperLook/src/HyperLook/DrawTool.class#L108) | variable |  |
| [`CurrentArrow`](HyperLook/src/HyperLook/DrawTool.class#L109) | variable |  |
| [`CurrentLineWidth`](HyperLook/src/HyperLook/DrawTool.class#L110) | method |  |
| [`CurrentMode`](HyperLook/src/HyperLook/DrawTool.class#L111) | method |  |
| [`Cursor`](HyperLook/src/HyperLook/DrawTool.class#L112) | method |  |
| [`ChangeCursor`](HyperLook/src/HyperLook/DrawTool.class#L113) | method |  |
| [`ModeSticks?`](HyperLook/src/HyperLook/DrawTool.class#L114) | variable |  |
| [`Adjust?`](HyperLook/src/HyperLook/DrawTool.class#L115) | variable |  |
| [`Shift?`](HyperLook/src/HyperLook/DrawTool.class#L116) | method |  |
| [`Ctrl?`](HyperLook/src/HyperLook/DrawTool.class#L117) | method |  |
| [`Meta?`](HyperLook/src/HyperLook/DrawTool.class#L118) | method |  |
| [`Itransform`](HyperLook/src/HyperLook/DrawTool.class#L119) | method |  |
| [`Transform`](HyperLook/src/HyperLook/DrawTool.class#L120) | method |  |
| [`Div`](HyperLook/src/HyperLook/DrawTool.class#L121) | method |  |
| [`SetFontMenu`](HyperLook/src/HyperLook/DrawTool.class#L199) | method |  |
| [`EditClasses`](HyperLook/src/HyperLook/DrawTool.class#L205) | variable |  |
| [`SetText`](HyperLook/src/HyperLook/DrawTool.class#L207) | method |  |
| [`SetFontSize`](HyperLook/src/HyperLook/DrawTool.class#L208) | method |  |
| [`sign`](HyperLook/src/HyperLook/DrawTool.class#L209) | method |  |
| [`PaperPt`](HyperLook/src/HyperLook/DrawTool.class#L210) | method |  |
| [`Translate`](HyperLook/src/HyperLook/DrawTool.class#L211) | method |  |
| [`Size`](HyperLook/src/HyperLook/DrawTool.class#L212) | method |  |
| [`Move`](HyperLook/src/HyperLook/DrawTool.class#L215) | method |  |
| [`RectPath`](HyperLook/src/HyperLook/DrawTool.class#L222) | method |  |
| [`Flip`](HyperLook/src/HyperLook/DrawTool.class#L223) | method |  |
| [`StartPoint`](HyperLook/src/HyperLook/DrawTool.class#L224) | method |  |
| [`EndPoint`](HyperLook/src/HyperLook/DrawTool.class#L225) | method |  |
| [`MarkerEditNr`](HyperLook/src/HyperLook/DrawTool.class#L226) | variable |  |
| [`RatioConstrain`](HyperLook/src/HyperLook/DrawTool.class#L227) | method |  |
| [`Constrain`](HyperLook/src/HyperLook/DrawTool.class#L239) | method |  |
| [`MarkerEditPath`](HyperLook/src/HyperLook/DrawTool.class#L243) | method |  |
| [`MarkerEdit`](HyperLook/src/HyperLook/DrawTool.class#L244) | method |  |
| [`MarkerPoints`](HyperLook/src/HyperLook/DrawTool.class#L257) | method |  |
| [`WidePath`](HyperLook/src/HyperLook/DrawTool.class#L262) | method |  |
| [`BoundPath`](HyperLook/src/HyperLook/DrawTool.class#L263) | method |  |
| [`ScaleSize`](HyperLook/src/HyperLook/DrawTool.class#L268) | method |  |
| [`DrawRect`](HyperLook/src/HyperLook/DrawTool.class#L269) | variable |  |
| [`DrawRRect`](HyperLook/src/HyperLook/DrawTool.class#L272) | variable |  |
| [`CornerPt`](HyperLook/src/HyperLook/DrawTool.class#L279) | method |  |
| [`DrawOval`](HyperLook/src/HyperLook/DrawTool.class#L313) | variable |  |
| [`DrawLine`](HyperLook/src/HyperLook/DrawTool.class#L317) | variable |  |
| [`DrawArc`](HyperLook/src/HyperLook/DrawTool.class#L355) | variable |  |
| [`DrawPie`](HyperLook/src/HyperLook/DrawTool.class#L402) | variable |  |
| [`MarkerAng`](HyperLook/src/HyperLook/DrawTool.class#L423) | variable |  |
| [`DrawPoly`](HyperLook/src/HyperLook/DrawTool.class#L448) | variable |  |
| [`GetPoint`](HyperLook/src/HyperLook/DrawTool.class#L459) | method |  |
| [`PutPoint`](HyperLook/src/HyperLook/DrawTool.class#L460) | method |  |
| [`LeftPoint`](HyperLook/src/HyperLook/DrawTool.class#L474) | method |  |
| [`MiddlePoint`](HyperLook/src/HyperLook/DrawTool.class#L482) | method |  |
| [`RightPoint`](HyperLook/src/HyperLook/DrawTool.class#L483) | method |  |
| [`DrawSpline`](HyperLook/src/HyperLook/DrawTool.class#L521) | variable |  |
| [`DrawText`](HyperLook/src/HyperLook/DrawTool.class#L526) | variable |  |
| [`FntHeight`](HyperLook/src/HyperLook/DrawTool.class#L528) | method |  |
| [`FontHeight`](HyperLook/src/HyperLook/DrawTool.class#L529) | method |  |
| [`Info`](HyperLook/src/HyperLook/DrawTool.class#L530) | method |  |
| [`DrawEdit`](HyperLook/src/HyperLook/DrawTool.class#L567) | method |  |
| [`DrawPict`](HyperLook/src/HyperLook/DrawTool.class#L612) | variable |  |
| [`DrawEPS`](HyperLook/src/HyperLook/DrawTool.class#L616) | variable |  |
| [`Drawing`](HyperLook/src/HyperLook/DrawTool.class#L620) | variable |  |
| [`DrawSend`](HyperLook/src/HyperLook/DrawTool.class#L647) | method |  |
| [`EditSend`](HyperLook/src/HyperLook/DrawTool.class#L655) | method |  |
| [`MarkPointPath`](HyperLook/src/HyperLook/DrawTool.class#L673) | method |  |
| [`DrawMarkPoints`](HyperLook/src/HyperLook/DrawTool.class#L681) | method |  |
| [`DrawAllMarkers`](HyperLook/src/HyperLook/DrawTool.class#L692) | method |  |
| [`MarkedRect0`](HyperLook/src/HyperLook/DrawTool.class#L705) | method |  |
| [`MarkedRect`](HyperLook/src/HyperLook/DrawTool.class#L711) | method |  |
| [`SetProps`](HyperLook/src/HyperLook/DrawTool.class#L716) | method |  |
| [`MarkedProps`](HyperLook/src/HyperLook/DrawTool.class#L757) | method |  |
| [`DoSelect`](HyperLook/src/HyperLook/DrawTool.class#L762) | method |  |
| [`SelectFromRect`](HyperLook/src/HyperLook/DrawTool.class#L795) | method |  |
| [`SelectFromPoint`](HyperLook/src/HyperLook/DrawTool.class#L807) | method |  |
| [`SelectAll`](HyperLook/src/HyperLook/DrawTool.class#L822) | method |  |
| [`SaveUndo`](HyperLook/src/HyperLook/DrawTool.class#L828) | method |  |
| [`NoUndo`](HyperLook/src/HyperLook/DrawTool.class#L839) | method |  |
| [`ShowAtCursor`](HyperLook/src/HyperLook/DrawTool.class#L840) | method |  |
| [`AnimateProc`](HyperLook/src/HyperLook/DrawTool.class#L849) | method |  |
| [`AnimateSnap`](HyperLook/src/HyperLook/DrawTool.class#L850) | method |  |
| [`AnimateX`](HyperLook/src/HyperLook/DrawTool.class#L851) | variable |  |
| [`AnimateY`](HyperLook/src/HyperLook/DrawTool.class#L852) | variable |  |
| [`AnX`](HyperLook/src/HyperLook/DrawTool.class#L853) | variable |  |
| [`AnY`](HyperLook/src/HyperLook/DrawTool.class#L854) | variable |  |
| [`Animate`](HyperLook/src/HyperLook/DrawTool.class#L855) | method |  |
| [`RubberRect`](HyperLook/src/HyperLook/DrawTool.class#L881) | method |  |
| [`SelectionToFront`](HyperLook/src/HyperLook/DrawTool.class#L887) | method |  |
| [`SelectionToBack`](HyperLook/src/HyperLook/DrawTool.class#L904) | method |  |
| [`SmallDist?`](HyperLook/src/HyperLook/DrawTool.class#L917) | method |  |
| [`FindPointObjects`](HyperLook/src/HyperLook/DrawTool.class#L921) | method |  |
| [`InMarkerPoint0?`](HyperLook/src/HyperLook/DrawTool.class#L931) | method |  |
| [`InMarkerPoint?`](HyperLook/src/HyperLook/DrawTool.class#L941) | method |  |
| [`InMarked?`](HyperLook/src/HyperLook/DrawTool.class#L951) | method |  |
| [`EditMarker`](HyperLook/src/HyperLook/DrawTool.class#L958) | method |  |
| [`DragMarked`](HyperLook/src/HyperLook/DrawTool.class#L967) | method |  |
| [`Ang`](HyperLook/src/HyperLook/DrawTool.class#L997) | variable |  |
| [`Atan`](HyperLook/src/HyperLook/DrawTool.class#L998) | method |  |
| [`PtToAng`](HyperLook/src/HyperLook/DrawTool.class#L1003) | method |  |
| [`RotateMarked`](HyperLook/src/HyperLook/DrawTool.class#L1017) | method |  |
| [`Group`](HyperLook/src/HyperLook/DrawTool.class#L1058) | method |  |
| [`Groupies`](HyperLook/src/HyperLook/DrawTool.class#L1106) | variable |  |
| [`UnGroup`](HyperLook/src/HyperLook/DrawTool.class#L1107) | method |  |
| [`BasicObject`](HyperLook/src/HyperLook/DrawTool.class#L1140) | method |  |
| [`CreateObject`](HyperLook/src/HyperLook/DrawTool.class#L1153) | method |  |
| [`Drag`](HyperLook/src/HyperLook/DrawTool.class#L1168) | method |  |
| [`ModesDict`](HyperLook/src/HyperLook/DrawTool.class#L1176) | variable |  |
| [`AddRect`](HyperLook/src/HyperLook/DrawTool.class#L1205) | method |  |
| [`AddRRect`](HyperLook/src/HyperLook/DrawTool.class#L1208) | method |  |
| [`AddLine`](HyperLook/src/HyperLook/DrawTool.class#L1213) | method |  |
| [`AddArc`](HyperLook/src/HyperLook/DrawTool.class#L1219) | method |  |
| [`AddOval`](HyperLook/src/HyperLook/DrawTool.class#L1225) | method |  |
| [`AddPie`](HyperLook/src/HyperLook/DrawTool.class#L1228) | method |  |
| [`AddPoly`](HyperLook/src/HyperLook/DrawTool.class#L1233) | method |  |
| [`AddSpline`](HyperLook/src/HyperLook/DrawTool.class#L1247) | method |  |
| [`AddText`](HyperLook/src/HyperLook/DrawTool.class#L1252) | method |  |
| [`AddNone`](HyperLook/src/HyperLook/DrawTool.class#L1275) | method |  |
| [`FreeList`](HyperLook/src/HyperLook/DrawTool.class#L1279) | variable |  |
| [`FreeX`](HyperLook/src/HyperLook/DrawTool.class#L1280) | variable |  |
| [`FreeY`](HyperLook/src/HyperLook/DrawTool.class#L1281) | variable |  |
| [`AddFreeForm`](HyperLook/src/HyperLook/DrawTool.class#L1282) | method |  |
| [`Duplicate`](HyperLook/src/HyperLook/DrawTool.class#L1353) | method |  |
| [`Undo`](HyperLook/src/HyperLook/DrawTool.class#L1390) | method |  |
| [`Clear`](HyperLook/src/HyperLook/DrawTool.class#L1403) | method |  |
| [`MakeDrawing`](HyperLook/src/HyperLook/DrawTool.class#L1423) | method |  |
| [`GetValue`](HyperLook/src/HyperLook/DrawTool.class#L1456) | method | -- drawing Returns the editor's current value, the drawing. |
| [`GetGroupValue`](HyperLook/src/HyperLook/DrawTool.class#L1464) | method | -- drawing Returns a group containing editor's value, a drawing. |
| [`Copy`](HyperLook/src/HyperLook/DrawTool.class#L1467) | method |  |
| [`Cut`](HyperLook/src/HyperLook/DrawTool.class#L1476) | method |  |
| [`Paste`](HyperLook/src/HyperLook/DrawTool.class#L1477) | method |  |
| [`ClipboardDrawingData`](HyperLook/src/HyperLook/DrawTool.class#L1481) | method |  |
| [`ClipboardHLObjectData`](HyperLook/src/HyperLook/DrawTool.class#L1484) | method |  |
| [`PlaceObjects`](HyperLook/src/HyperLook/DrawTool.class#L1491) | method |  |
| [`PasteObject`](HyperLook/src/HyperLook/DrawTool.class#L1516) | method |  |
| [`AlignObjects`](HyperLook/src/HyperLook/DrawTool.class#L1525) | method |  |
| [`AlignCenter`](HyperLook/src/HyperLook/DrawTool.class#L1543) | method |  |
| [`AlignLeft`](HyperLook/src/HyperLook/DrawTool.class#L1552) | method |  |
| [`AlignRight`](HyperLook/src/HyperLook/DrawTool.class#L1557) | method |  |
| [`AlignBottom`](HyperLook/src/HyperLook/DrawTool.class#L1563) | method |  |
| [`AlignTop`](HyperLook/src/HyperLook/DrawTool.class#L1569) | method |  |
| [`AlignVertical`](HyperLook/src/HyperLook/DrawTool.class#L1575) | method |  |
| [`AlignHorizontal`](HyperLook/src/HyperLook/DrawTool.class#L1584) | method |  |
| [`AlignToGrid`](HyperLook/src/HyperLook/DrawTool.class#L1594) | method |  |
| [`ScaleMarked`](HyperLook/src/HyperLook/DrawTool.class#L1609) | method |  |
| [`FlipTopBottom`](HyperLook/src/HyperLook/DrawTool.class#L1619) | method |  |
| [`FlipLeftRight`](HyperLook/src/HyperLook/DrawTool.class#L1632) | method |  |
| [`FlipNormal`](HyperLook/src/HyperLook/DrawTool.class#L1646) | method |  |
| [`FlipPolySpline`](HyperLook/src/HyperLook/DrawTool.class#L1660) | method |  |
| [`DoublePoints`](HyperLook/src/HyperLook/DrawTool.class#L1676) | method |  |
| [`DoublePolyPoints`](HyperLook/src/HyperLook/DrawTool.class#L1690) | method |  |
| [`ReducePoints`](HyperLook/src/HyperLook/DrawTool.class#L1701) | method |  |
| [`ReducePolyPoints`](HyperLook/src/HyperLook/DrawTool.class#L1713) | method |  |
| [`Solid1`](HyperLook/src/HyperLook/DrawTool.class#L1724) | variable |  |
| [`FindSolidConnection`](HyperLook/src/HyperLook/DrawTool.class#L1725) | method |  |
| [`ArrangeForSolid`](HyperLook/src/HyperLook/DrawTool.class#L1745) | method |  |
| [`SolidGroup`](HyperLook/src/HyperLook/DrawTool.class#L1754) | method |  |
| [`ClippedGroup`](HyperLook/src/HyperLook/DrawTool.class#L1796) | method |  |
| [`LastXY`](HyperLook/src/HyperLook/DrawTool.class#L1857) | method |  |
| [`CenterOfPaper`](HyperLook/src/HyperLook/DrawTool.class#L1858) | method |  |
| [`ScreenDims`](HyperLook/src/HyperLook/DrawTool.class#L1861) | method |  |
| [`BottomLeftScreen`](HyperLook/src/HyperLook/DrawTool.class#L1864) | method |  |
| [`CenterOfScreen`](HyperLook/src/HyperLook/DrawTool.class#L1868) | method |  |
| [`ScreenRect`](HyperLook/src/HyperLook/DrawTool.class#L1872) | method |  |
| [`VisualCenter`](HyperLook/src/HyperLook/DrawTool.class#L1875) | method |  |
| [`NormalizeBottomLeft`](HyperLook/src/HyperLook/DrawTool.class#L1903) | method |  |
| [`SetBottomLeft`](HyperLook/src/HyperLook/DrawTool.class#L1913) | method |  |
| [`SetCenter`](HyperLook/src/HyperLook/DrawTool.class#L1919) | method |  |
| [`SnapToGrid`](HyperLook/src/HyperLook/DrawTool.class#L1923) | method |  |
| [`Normalize`](HyperLook/src/HyperLook/DrawTool.class#L1931) | method |  |
| [`ResetGridLines`](HyperLook/src/HyperLook/DrawTool.class#L1944) | method |  |
| [`SetGrid`](HyperLook/src/HyperLook/DrawTool.class#L1952) | method |  |
| [`ChangeGrid`](HyperLook/src/HyperLook/DrawTool.class#L1964) | method |  |
| [`ScrollPaper`](HyperLook/src/HyperLook/DrawTool.class#L1971) | method |  |
| [`HScrollJump`](HyperLook/src/HyperLook/DrawTool.class#L2007) | method |  |
| [`VScrollJump`](HyperLook/src/HyperLook/DrawTool.class#L2008) | method |  |
| [`CenterOnDrawing`](HyperLook/src/HyperLook/DrawTool.class#L2009) | method |  |
| [`FocusOnDrawing`](HyperLook/src/HyperLook/DrawTool.class#L2021) | method |  |
| [`MoveMarked`](HyperLook/src/HyperLook/DrawTool.class#L2030) | method |  |
| [`SelectLeft`](HyperLook/src/HyperLook/DrawTool.class#L2042) | method |  |
| [`SelectRight`](HyperLook/src/HyperLook/DrawTool.class#L2043) | method |  |
| [`SelectUp`](HyperLook/src/HyperLook/DrawTool.class#L2044) | method |  |
| [`SelectDown`](HyperLook/src/HyperLook/DrawTool.class#L2045) | method |  |
| [`SetScale`](HyperLook/src/HyperLook/DrawTool.class#L2046) | method |  |
| [`ZoomIn`](HyperLook/src/HyperLook/DrawTool.class#L2065) | method |  |
| [`ZoomOut`](HyperLook/src/HyperLook/DrawTool.class#L2068) | method |  |
| [`ZoomNormal`](HyperLook/src/HyperLook/DrawTool.class#L2071) | method |  |
| [`ResetPaper`](HyperLook/src/HyperLook/DrawTool.class#L2072) | method |  |
| [`InitPaperMx`](HyperLook/src/HyperLook/DrawTool.class#L2078) | method |  |
| [`InitPaper`](HyperLook/src/HyperLook/DrawTool.class#L2081) | method |  |
| [`DrawGrid`](HyperLook/src/HyperLook/DrawTool.class#L2087) | method |  |
| [`DrawPaper`](HyperLook/src/HyperLook/DrawTool.class#L2113) | method |  |
| [`ClipPanel`](HyperLook/src/HyperLook/DrawTool.class#L2128) | method |  |
| [`Panel`](HyperLook/src/HyperLook/DrawTool.class#L2136) | variable |  |
| [`DrawPan`](HyperLook/src/HyperLook/DrawTool.class#L2184) | method |  |
| [`SelectPanel`](HyperLook/src/HyperLook/DrawTool.class#L2208) | method |  |
| [`SetMode`](HyperLook/src/HyperLook/DrawTool.class#L2215) | method |  |
| [`DrawColors`](HyperLook/src/HyperLook/DrawTool.class#L2222) | method |  |
| [`ColorOnMouse`](HyperLook/src/HyperLook/DrawTool.class#L2273) | method |  |
| [`LWS`](HyperLook/src/HyperLook/DrawTool.class#L2339) | variable |  |
| [`NR`](HyperLook/src/HyperLook/DrawTool.class#L2340) | variable |  |
| [`MAR`](HyperLook/src/HyperLook/DrawTool.class#L2341) | variable |  |
| [`H`](HyperLook/src/HyperLook/DrawTool.class#L2342) | variable |  |
| [`WIDTH`](HyperLook/src/HyperLook/DrawTool.class#L2343) | variable |  |
| [`W`](HyperLook/src/HyperLook/DrawTool.class#L2344) | variable |  |
| [`HEIGHT`](HyperLook/src/HyperLook/DrawTool.class#L2345) | variable |  |
| [`DRAWSEL`](HyperLook/src/HyperLook/DrawTool.class#L2346) | method |  |
| [`LineWidthMenu`](HyperLook/src/HyperLook/DrawTool.class#L2351) | method |  |
| [`ARS`](HyperLook/src/HyperLook/DrawTool.class#L2438) | variable |  |
| [`ArrowMenu`](HyperLook/src/HyperLook/DrawTool.class#L2450) | method |  |
| [`DrawLineParam`](HyperLook/src/HyperLook/DrawTool.class#L2553) | method |  |
| [`LineParamOnMouse`](HyperLook/src/HyperLook/DrawTool.class#L2599) | method |  |
| [`DrawZoom`](HyperLook/src/HyperLook/DrawTool.class#L2633) | method |  |
| [`ScrollOnMouse`](HyperLook/src/HyperLook/DrawTool.class#L2648) | method |  |
| [`DrawObjects`](HyperLook/src/HyperLook/DrawTool.class#L2659) | method |  |
| [`UpdateDraw`](HyperLook/src/HyperLook/DrawTool.class#L2676) | method |  |
| [`UpdateAll`](HyperLook/src/HyperLook/DrawTool.class#L2682) | method |  |
| [`UpdateAllMarked`](HyperLook/src/HyperLook/DrawTool.class#L2687) | method |  |
| [`UpdateAllMarkedRect`](HyperLook/src/HyperLook/DrawTool.class#L2693) | method |  |
| [`Draw`](HyperLook/src/HyperLook/DrawTool.class#L2699) | method |  |
| [`BeginEditText`](HyperLook/src/HyperLook/DrawTool.class#L2716) | method |  |
| [`EndEditText`](HyperLook/src/HyperLook/DrawTool.class#L2727) | method |  |
| [`SetTextStyle`](HyperLook/src/HyperLook/DrawTool.class#L2735) | method |  |
| [`SetTextFont`](HyperLook/src/HyperLook/DrawTool.class#L2747) | method |  |
| [`SetTextFontSize`](HyperLook/src/HyperLook/DrawTool.class#L2759) | method |  |
| [`SetTextAdjust`](HyperLook/src/HyperLook/DrawTool.class#L2770) | method |  |
| [`AcceptFocus`](HyperLook/src/HyperLook/DrawTool.class#L2777) | method |  |
| [`RejectAscii`](HyperLook/src/HyperLook/DrawTool.class#L2785) | method |  |
| [`OnAscii`](HyperLook/src/HyperLook/DrawTool.class#L2791) | method |  |
| [`PanelOnMouse`](HyperLook/src/HyperLook/DrawTool.class#L2868) | method |  |
| [`OnMouse`](HyperLook/src/HyperLook/DrawTool.class#L2908) | method |  |
| [`OnAdjust`](HyperLook/src/HyperLook/DrawTool.class#L2948) | method |  |
| [`PrepareMenus`](HyperLook/src/HyperLook/DrawTool.class#L2964) | method |  |
| [`OnMenu`](HyperLook/src/HyperLook/DrawTool.class#L2985) | method |  |
| [`OnMeta`](HyperLook/src/HyperLook/DrawTool.class#L3000) | method |  |
| [`RevObjects`](HyperLook/src/HyperLook/DrawTool.class#L3014) | variable |  |
| [`RevFileName`](HyperLook/src/HyperLook/DrawTool.class#L3015) | variable |  |
| [`Changed`](HyperLook/src/HyperLook/DrawTool.class#L3016) | method |  |
| [`CloseDraw`](HyperLook/src/HyperLook/DrawTool.class#L3025) | method |  |
| [`NewDraw`](HyperLook/src/HyperLook/DrawTool.class#L3033) | method | -- Erase the drawing. |
| [`CloseDrawing`](HyperLook/src/HyperLook/DrawTool.class#L3044) | method | -- Close the drawing. |
| [`NewDrawing`](HyperLook/src/HyperLook/DrawTool.class#L3053) | method | -- Erase the current drawing, ask the user. |
| [`RevertDrawing`](HyperLook/src/HyperLook/DrawTool.class#L3062) | method | -- Revert the drawing and ask the user. |
| [`OpenDrawing`](HyperLook/src/HyperLook/DrawTool.class#L3071) | method | -- Ask the user to open a drawing. |
| [`SaveDrawing`](HyperLook/src/HyperLook/DrawTool.class#L3088) | method | -- Save the drawing |
| [`SaveAsDrawing`](HyperLook/src/HyperLook/DrawTool.class#L3096) | method | -- Ask the user for a file name and save the drawing |
| [`SaveEPSDrawing`](HyperLook/src/HyperLook/DrawTool.class#L3104) | method | -- Ask the user for an eps file name and save the drawing as epsf |
| [`OpenDraw`](HyperLook/src/HyperLook/DrawTool.class#L3115) | method | filename -- Load a drawing into the drawing tool |
| [`ImportDataFile`](HyperLook/src/HyperLook/DrawTool.class#L3155) | method |  |
| [`ImportDraw`](HyperLook/src/HyperLook/DrawTool.class#L3161) | method |  |
| [`EXTDICT`](HyperLook/src/HyperLook/DrawTool.class#L3178) | variable |  |
| [`ImportFile`](HyperLook/src/HyperLook/DrawTool.class#L3269) | method | filename -- Import an image/drawing/eps into the drawing tool |
| [`SaveEPSDraw`](HyperLook/src/HyperLook/DrawTool.class#L3285) | method | filename -- Save the drawing as EPSF to a file. |
| [`SaveDraw`](HyperLook/src/HyperLook/DrawTool.class#L3322) | method | filename -- Save the drawing to a file. |
| [`RevertDraw`](HyperLook/src/HyperLook/DrawTool.class#L3361) | method | -- Revert the drawing. |
| [`PrintDrawing`](HyperLook/src/HyperLook/DrawTool.class#L3388) | method | -- Print the current drawing. |
| [`OnSize`](HyperLook/src/HyperLook/DrawTool.class#L3408) | method |  |
| [`SetValueData`](HyperLook/src/HyperLook/DrawTool.class#L3413) | method |  |
| [`SetValue`](HyperLook/src/HyperLook/DrawTool.class#L3426) | method | null\|drawing\|filename -- Assign a value to the drawing tool. |
| [`SetEditable`](HyperLook/src/HyperLook/DrawTool.class#L3451) | method | bool -- Make the drawing tool editable or not. |
| [`SetGridLines`](HyperLook/src/HyperLook/DrawTool.class#L3460) | method | bool -- Switch the grid lines on or off. |

<a id="class-field"></a>
### Field

In [HyperLook/src/HyperLook/Field.class:23](HyperLook/src/HyperLook/Field.class#L23). Superclasses: [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is a text field.

| Slot | Kind | Documentation |
|---|---|---|
| [`Editable?`](HyperLook/src/HyperLook/Field.class#L25) | variable, saved | True if the text is editable. |
| [`EditTrans?`](HyperLook/src/HyperLook/Field.class#L26) | variable, saved | True if a box is drawn around the text. |
| [`EditBox?`](HyperLook/src/HyperLook/Field.class#L28) | variable, saved |  |
| [`Changed?`](HyperLook/src/HyperLook/Field.class#L30) | variable | True if the text has been changed since the last SetValue. |
| [`Number?`](HyperLook/src/HyperLook/Field.class#L32) | variable, saved | True if the text may only contain numbers. |
| [`Valid?`](HyperLook/src/HyperLook/Field.class#L33) | variable |  |
| [`Visible?`](HyperLook/src/HyperLook/Field.class#L34) | variable |  |
| [`Value`](HyperLook/src/HyperLook/Field.class#L35) | variable | The string that is being edited. |
| [`MaxLength`](HyperLook/src/HyperLook/Field.class#L36) | variable, saved | The maximum length of the Value. |
| [`showStart`](HyperLook/src/HyperLook/Field.class#L37) | variable |  |
| [`showEnd`](HyperLook/src/HyperLook/Field.class#L38) | variable |  |
| [`selStart`](HyperLook/src/HyperLook/Field.class#L39) | variable |  |
| [`selEnd`](HyperLook/src/HyperLook/Field.class#L40) | variable |  |
| [`FocusNr`](HyperLook/src/HyperLook/Field.class#L41) | variable |  |
| [`Adjust`](HyperLook/src/HyperLook/Field.class#L42) | variable, saved | How the text is adjusted (/Left, /Center, /Right). |
| [`Width`](HyperLook/src/HyperLook/Field.class#L44) | variable |  |
| [`Height`](HyperLook/src/HyperLook/Field.class#L45) | variable |  |
| [`Matrix`](HyperLook/src/HyperLook/Field.class#L46) | variable |  |
| [`ScrollColor`](HyperLook/src/HyperLook/Field.class#L47) | variable, saved | The stroke color of the scroll buttons. |
| [`ScrollFill`](HyperLook/src/HyperLook/Field.class#L49) | variable, saved | The fill color of the scroll buttons. |
| [`SelectionColor`](HyperLook/src/HyperLook/Field.class#L51) | variable, saved | The color of the text selection. |
| [`WordSp`](HyperLook/src/HyperLook/Field.class#L53) | variable | A string containing the characters that seperate words. |
| [`ClassHelpText`](HyperLook/src/HyperLook/Field.class#L58) | method |  |
| [`FitValue`](HyperLook/src/HyperLook/Field.class#L68) | method |  |
| [`validate`](HyperLook/src/HyperLook/Field.class#L107) | method | -- Format and validate the text. |
| [`invalidate`](HyperLook/src/HyperLook/Field.class#L123) | method | -- Invalidate the text. |
| [`OnSize`](HyperLook/src/HyperLook/Field.class#L125) | method |  |
| [`initdraw`](HyperLook/src/HyperLook/Field.class#L126) | method |  |
| [`LeftArrowPath`](HyperLook/src/HyperLook/Field.class#L127) | method |  |
| [`RightArrowPath`](HyperLook/src/HyperLook/Field.class#L137) | method |  |
| [`DrawInterior`](HyperLook/src/HyperLook/Field.class#L147) | method |  |
| [`DrawSelection$s1`](HyperLook/src/HyperLook/Field.class#L172) | variable |  |
| [`Center`](HyperLook/src/HyperLook/Field.class#L174) | method |  |
| [`Right`](HyperLook/src/HyperLook/Field.class#L175) | method |  |
| [`DrawSelection`](HyperLook/src/HyperLook/Field.class#L181) | method |  |
| [`DoSelect`](HyperLook/src/HyperLook/Field.class#L213) | method |  |
| [`DrawCursor`](HyperLook/src/HyperLook/Field.class#L228) | method |  |
| [`DrawValue$s2`](HyperLook/src/HyperLook/Field.class#L238) | variable |  |
| [`DrawValue`](HyperLook/src/HyperLook/Field.class#L248) | method |  |
| [`Draw`](HyperLook/src/HyperLook/Field.class#L254) | method |  |
| [`reDraw`](HyperLook/src/HyperLook/Field.class#L269) | method |  |
| [`scrollDraw`](HyperLook/src/HyperLook/Field.class#L301) | method |  |
| [`Selection`](HyperLook/src/HyperLook/Field.class#L319) | method | -- str The currently selected text. |
| [`spaceBegin`](HyperLook/src/HyperLook/Field.class#L323) | method |  |
| [`spaceEnd`](HyperLook/src/HyperLook/Field.class#L330) | method |  |
| [`wordBegin`](HyperLook/src/HyperLook/Field.class#L338) | method |  |
| [`wordEnd`](HyperLook/src/HyperLook/Field.class#L344) | method |  |
| [`SelectText`](HyperLook/src/HyperLook/Field.class#L347) | method |  |
| [`SelectAll`](HyperLook/src/HyperLook/Field.class#L358) | method | -- Select all text. |
| [`SelectUp`](HyperLook/src/HyperLook/Field.class#L360) | method | -- Go to the beginning of the text. |
| [`SelectDown`](HyperLook/src/HyperLook/Field.class#L362) | method | -- Go to the end of the text. |
| [`SelectLeft`](HyperLook/src/HyperLook/Field.class#L366) | method | -- Move the cursor left. |
| [`SelectRight`](HyperLook/src/HyperLook/Field.class#L370) | method | -- Move the cursor right. |
| [`SelectLine`](HyperLook/src/HyperLook/Field.class#L374) | method | n -- Select a line of text. |
| [`Copy`](HyperLook/src/HyperLook/Field.class#L376) | method | -- Copy the current selection to the clipboard. |
| [`Clear`](HyperLook/src/HyperLook/Field.class#L381) | method | -- Clear the current selection. |
| [`Cut`](HyperLook/src/HyperLook/Field.class#L390) | method | -- Cut the current selection to the clipboard. |
| [`Paste`](HyperLook/src/HyperLook/Field.class#L395) | method | -- Paste text from the clipboard. |
| [`isNumber`](HyperLook/src/HyperLook/Field.class#L402) | method |  |
| [`EditInsertString`](HyperLook/src/HyperLook/Field.class#L421) | method | str -- Insert a string. |
| [`ClipboardTextData`](HyperLook/src/HyperLook/Field.class#L432) | method |  |
| [`OnAsciiUp`](HyperLook/src/HyperLook/Field.class#L438) | method |  |
| [`OnAscii$s3`](HyperLook/src/HyperLook/Field.class#L439) | variable |  |
| [`Action`](HyperLook/src/HyperLook/Field.class#L451) | variable |  |
| [`OnAscii`](HyperLook/src/HyperLook/Field.class#L498) | method |  |
| [`FocusRank`](HyperLook/src/HyperLook/Field.class#L502) | method |  |
| [`AcceptFocus`](HyperLook/src/HyperLook/Field.class#L503) | method |  |
| [`RejectAscii`](HyperLook/src/HyperLook/Field.class#L509) | method |  |
| [`ExecWordAction`](HyperLook/src/HyperLook/Field.class#L515) | method |  |
| [`selBegin`](HyperLook/src/HyperLook/Field.class#L526) | variable |  |
| [`xy2off$s4`](HyperLook/src/HyperLook/Field.class#L527) | variable |  |
| [`xy2off`](HyperLook/src/HyperLook/Field.class#L536) | method |  |
| [`TrackMouse`](HyperLook/src/HyperLook/Field.class#L558) | method |  |
| [`OnMouse`](HyperLook/src/HyperLook/Field.class#L571) | method |  |
| [`SetValue`](HyperLook/src/HyperLook/Field.class#L635) | method | text -- Set the value of the field. |
| [`SetValue$s5`](HyperLook/src/HyperLook/Field.class#L636) | variable |  |
| [`integertype`](HyperLook/src/HyperLook/Field.class#L638) | method |  |
| [`realtype`](HyperLook/src/HyperLook/Field.class#L639) | method |  |
| [`stringtype`](HyperLook/src/HyperLook/Field.class#L640) | method |  |
| [`arraytype`](HyperLook/src/HyperLook/Field.class#L641) | method |  |
| [`nametype`](HyperLook/src/HyperLook/Field.class#L642) | method |  |
| [`SetAdjust`](HyperLook/src/HyperLook/Field.class#L660) | method | name -- Set the field adjust (/Left, /Center, /Right). |
| [`SetBoxed`](HyperLook/src/HyperLook/Field.class#L667) | method | bool -- Make the field boxed or not. |
| [`SetEditable`](HyperLook/src/HyperLook/Field.class#L671) | method | bool -- Make the field editable or not. |
| [`SetTransparent`](HyperLook/src/HyperLook/Field.class#L680) | method | bool -- Make the field transparent or not. |
| [`FontChange`](HyperLook/src/HyperLook/Field.class#L688) | method |  |

<a id="class-graphobject"></a>
### GraphObject

In [HyperLook/src/HyperLook/GraphObject.class:23](HyperLook/src/HyperLook/GraphObject.class#L23). Superclasses: [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the graphical object class.

| Slot | Kind | Documentation |
|---|---|---|
| [`Matrix`](HyperLook/src/HyperLook/GraphObject.class#L26) | variable, saved, own | The matrix which defines the coordinate system in which the object is displayed. |
| [`Width`](HyperLook/src/HyperLook/GraphObject.class#L29) | variable, saved, own | The width of the object in its own coordinate system. |
| [`Height`](HyperLook/src/HyperLook/GraphObject.class#L32) | variable, saved, own | The height of the object in its own coordinate system. |
| [`MyStack`](HyperLook/src/HyperLook/GraphObject.class#L36) | variable, own | A reference to the stack to which this object belongs. For stacks, this is identical to 'Self'. |
| [`ClassHelpText`](HyperLook/src/HyperLook/GraphObject.class#L38) | variable | The default help text for this object. |
| [`HelpText`](HyperLook/src/HyperLook/GraphObject.class#L39) | variable, saved | Help text describing the object. |
| [`GetHelpText`](HyperLook/src/HyperLook/GraphObject.class#L44) | method | -- str\|null Return some help text fordescribing the object. Redefine this in your script if you want to provide help for an object. |
| [`HelpInfo`](HyperLook/src/HyperLook/GraphObject.class#L53) | method | -- Show the help text properties for this object. |
| [`x`](HyperLook/src/HyperLook/GraphObject.class#L56) | method | -- x The x coordinate of the object, on the stack. |
| [`y`](HyperLook/src/HyperLook/GraphObject.class#L59) | method | -- x The y coordinate of the object, on the stack. |
| [`InitMatrix`](HyperLook/src/HyperLook/GraphObject.class#L63) | method | -- Set the current transformation matrix to the object's coordinate system. |
| [`MyCanvas`](HyperLook/src/HyperLook/GraphObject.class#L66) | method | -- canvas Return the canvas on which the object draws. |
| [`SetCanvas`](HyperLook/src/HyperLook/GraphObject.class#L70) | method | -- Set the current canvas to the object's canvas, and initialize the coordinate system. |
| [`SetScript`](HyperLook/src/HyperLook/GraphObject.class#L74) | method | string -- boolean Change the script of the object. Returns true if successful. |
| [`ScriptInfo`](HyperLook/src/HyperLook/GraphObject.class#L104) | method | -- Show the script for this object. |
| [`NewGroup`](HyperLook/src/HyperLook/GraphObject.class#L105) | method |  |
| [`OnMouse2`](HyperLook/src/HyperLook/GraphObject.class#L120) | method | -- Called on a mouse double click. |
| [`OnStackSize`](HyperLook/src/HyperLook/GraphObject.class#L123) | method | -- Called on stack size change. |
| [`OnStackIconify`](HyperLook/src/HyperLook/GraphObject.class#L126) | method | -- Called on stack iconification. |
| [`OnStackDeIconify`](HyperLook/src/HyperLook/GraphObject.class#L129) | method | -- Called on stack deiconification. |

<a id="class-hlmenu"></a>
### HLMenu

In [HyperLook/src/HyperLook/tntmenu.ps:113](HyperLook/src/HyperLook/tntmenu.ps#L113). Superclasses: [HyperLook](#class-hyperlook) → ClassObject. This is a class that handles HyperLook menus.

| Slot | Kind | Documentation |
|---|---|---|
| [`MenuFontSize`](HyperLook/src/HyperLook/tntmenu.ps#L114) | variable |  |
| [`MenuFontName`](HyperLook/src/HyperLook/tntmenu.ps#L115) | variable |  |
| [`MenuFont`](HyperLook/src/HyperLook/tntmenu.ps#L116) | variable |  |
| [`MenuInActiveFont`](HyperLook/src/HyperLook/tntmenu.ps#L117) | variable |  |
| [`MenuMinWidth`](HyperLook/src/HyperLook/tntmenu.ps#L118) | variable |  |
| [`MenuLeftMargin`](HyperLook/src/HyperLook/tntmenu.ps#L119) | variable |  |
| [`MenuRightMargin`](HyperLook/src/HyperLook/tntmenu.ps#L120) | variable |  |
| [`MenuTopMargin`](HyperLook/src/HyperLook/tntmenu.ps#L121) | variable |  |
| [`MenuBottomMargin`](HyperLook/src/HyperLook/tntmenu.ps#L122) | variable |  |
| [`MenuColor`](HyperLook/src/HyperLook/tntmenu.ps#L123) | variable |  |
| [`MenuFillColor`](HyperLook/src/HyperLook/tntmenu.ps#L124) | variable |  |
| [`MenuShadowColor`](HyperLook/src/HyperLook/tntmenu.ps#L125) | variable |  |
| [`MenuShadowWidth`](HyperLook/src/HyperLook/tntmenu.ps#L126) | variable |  |
| [`MenuDictSize`](HyperLook/src/HyperLook/tntmenu.ps#L127) | variable |  |
| [`MenuMarkMargin`](HyperLook/src/HyperLook/tntmenu.ps#L128) | variable |  |
| [`MenuPullMargin`](HyperLook/src/HyperLook/tntmenu.ps#L129) | variable |  |
| [`MenuPullMin`](HyperLook/src/HyperLook/tntmenu.ps#L130) | variable |  |
| [`MenuPullMax`](HyperLook/src/HyperLook/tntmenu.ps#L131) | variable |  |
| [`MenuMaxY`](HyperLook/src/HyperLook/tntmenu.ps#L132) | variable |  |
| [`MenuMaxX`](HyperLook/src/HyperLook/tntmenu.ps#L133) | variable |  |
| [`MenuIndex`](HyperLook/src/HyperLook/tntmenu.ps#L134) | variable |  |
| [`MenuStack`](HyperLook/src/HyperLook/tntmenu.ps#L135) | variable |  |
| [`MenuTarget`](HyperLook/src/HyperLook/tntmenu.ps#L136) | variable |  |
| [`MenuItemHeight`](HyperLook/src/HyperLook/tntmenu.ps#L137) | variable |  |
| [`MenuDingWidth`](HyperLook/src/HyperLook/tntmenu.ps#L138) | variable |  |
| [`MenuItemString`](HyperLook/src/HyperLook/tntmenu.ps#L140) | method |  |
| [`MenuItemFlags`](HyperLook/src/HyperLook/tntmenu.ps#L141) | method |  |
| [`MenuItemAction`](HyperLook/src/HyperLook/tntmenu.ps#L142) | method |  |
| [`MenuItemKey`](HyperLook/src/HyperLook/tntmenu.ps#L143) | method |  |
| [`MenuItemPull?`](HyperLook/src/HyperLook/tntmenu.ps#L144) | method |  |
| [`MenuItemActive?`](HyperLook/src/HyperLook/tntmenu.ps#L145) | method |  |
| [`MenuItemMarked?`](HyperLook/src/HyperLook/tntmenu.ps#L146) | method |  |
| [`MenuKey?`](HyperLook/src/HyperLook/tntmenu.ps#L147) | method |  |
| [`MenuKeyString`](HyperLook/src/HyperLook/tntmenu.ps#L148) | method |  |
| [`layout`](HyperLook/src/HyperLook/tntmenu.ps#L154) | method |  |
| [`MenuNrItems`](HyperLook/src/HyperLook/tntmenu.ps#L171) | method |  |
| [`MenuWidth`](HyperLook/src/HyperLook/tntmenu.ps#L172) | method |  |
| [`MenuHeight`](HyperLook/src/HyperLook/tntmenu.ps#L173) | method |  |
| [`invalidate`](HyperLook/src/HyperLook/tntmenu.ps#L174) | method |  |
| [`setmenu`](HyperLook/src/HyperLook/tntmenu.ps#L178) | method |  |
| [`new`](HyperLook/src/HyperLook/tntmenu.ps#L179) | method |  |
| [`TopMenu`](HyperLook/src/HyperLook/tntmenu.ps#L180) | method |  |
| [`TopCanvas`](HyperLook/src/HyperLook/tntmenu.ps#L181) | method |  |
| [`PushMenu`](HyperLook/src/HyperLook/tntmenu.ps#L182) | method |  |
| [`PopMenu`](HyperLook/src/HyperLook/tntmenu.ps#L183) | method |  |
| [`WhichMenu`](HyperLook/src/HyperLook/tntmenu.ps#L187) | method |  |
| [`HandleDown`](HyperLook/src/HyperLook/tntmenu.ps#L188) | method |  |
| [`HandleDrag`](HyperLook/src/HyperLook/tntmenu.ps#L195) | method |  |
| [`HandleUp`](HyperLook/src/HyperLook/tntmenu.ps#L216) | method |  |
| [`showxy`](HyperLook/src/HyperLook/tntmenu.ps#L221) | method |  |
| [`Show`](HyperLook/src/HyperLook/tntmenu.ps#L231) | method |  |
| [`shownow`](HyperLook/src/HyperLook/tntmenu.ps#L232) | method |  |
| [`popup`](HyperLook/src/HyperLook/tntmenu.ps#L247) | method |  |
| [`popdown`](HyperLook/src/HyperLook/tntmenu.ps#L248) | method |  |
| [`DrawMenuItem`](HyperLook/src/HyperLook/tntmenu.ps#L249) | method |  |
| [`InvertItem`](HyperLook/src/HyperLook/tntmenu.ps#L291) | method |  |
| [`repaint`](HyperLook/src/HyperLook/tntmenu.ps#L302) | method |  |
| [`currentkey`](HyperLook/src/HyperLook/tntmenu.ps#L318) | method |  |
| [`MenuKeySelect`](HyperLook/src/HyperLook/tntmenu.ps#L319) | method |  |
| [`MetaKey`](HyperLook/src/HyperLook/tntmenu.ps#L335) | method |  |
| [`MenuSelect`](HyperLook/src/HyperLook/tntmenu.ps#L341) | method |  |
| [`SelectItem`](HyperLook/src/HyperLook/tntmenu.ps#L348) | method |  |
| [`MenuSelectItem`](HyperLook/src/HyperLook/tntmenu.ps#L351) | method |  |
| [`indexitemstring`](HyperLook/src/HyperLook/tntmenu.ps#L370) | method |  |
| [`destroy`](HyperLook/src/HyperLook/tntmenu.ps#L376) | method |  |
| [`deleteitem`](HyperLook/src/HyperLook/tntmenu.ps#L377) | method |  |
| [`markitem`](HyperLook/src/HyperLook/tntmenu.ps#L387) | method |  |
| [`unmarkitem`](HyperLook/src/HyperLook/tntmenu.ps#L394) | method |  |
| [`unmarkall`](HyperLook/src/HyperLook/tntmenu.ps#L401) | method |  |
| [`activeitem`](HyperLook/src/HyperLook/tntmenu.ps#L402) | method |  |
| [`inactiveitem`](HyperLook/src/HyperLook/tntmenu.ps#L409) | method |  |
| [`inactiveall`](HyperLook/src/HyperLook/tntmenu.ps#L416) | method |  |
| [`activeall`](HyperLook/src/HyperLook/tntmenu.ps#L419) | method |  |
| [`insertitem`](HyperLook/src/HyperLook/tntmenu.ps#L422) | method |  |
| [`appenditem`](HyperLook/src/HyperLook/tntmenu.ps#L428) | method |  |
| [`changeitem`](HyperLook/src/HyperLook/tntmenu.ps#L429) | method |  |

<a id="class-hyperlook"></a>
### HyperLook

In [HyperLook/src/HyperLook/hyperlook.ps:28](HyperLook/src/HyperLook/hyperlook.ps#L28). Superclasses: ClassObject. This is the HyperLook class, which contains all the functionality inherited by the other HyperLook objects.

| Slot | Kind | Documentation |
|---|---|---|
| [`LoadDocumentation?`](HyperLook/src/HyperLook/hyperlook.ps#L29) | variable |  |
| [`Documentation`](HyperLook/src/HyperLook/hyperlook.ps#L30) | variable |  |
| [`document`](HyperLook/src/HyperLook/hyperlook.ps#L31) | method |  |
| [`documentq`](HyperLook/src/HyperLook/hyperlook.ps#L37) | method |  |
| [`doc`](HyperLook/src/HyperLook/hyperlook.ps#L38) | method |  |
| [`MyStack`](HyperLook/src/HyperLook/hyperlook.ps#L66) | variable | The stack containing the current object. |
| [`ObjectParent`](HyperLook/src/HyperLook/hyperlook.ps#L67) | variable | The parent of the object. |
| [`Self`](HyperLook/src/HyperLook/hyperlook.ps#L68) | variable | The current object |
| [`ObjectString`](HyperLook/src/HyperLook/hyperlook.ps#L72) | variable | -- Returns a string, describing the type and name of the object. |

<a id="class-list"></a>
### List

In [HyperLook/src/HyperLook/List.class:23](HyperLook/src/HyperLook/List.class#L23). Superclasses: [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the scrolling list class.

| Slot | Kind | Documentation |
|---|---|---|
| [`Lines`](HyperLook/src/HyperLook/List.class#L25) | variable | The number of visible lines. |
| [`LineHeight`](HyperLook/src/HyperLook/List.class#L25) | variable | The Height of the lines. |
| [`Top`](HyperLook/src/HyperLook/List.class#L26) | variable | The number of the top item. |
| [`Value`](HyperLook/src/HyperLook/List.class#L27) | variable | A list of strings, the items of the list. |
| [`Selection`](HyperLook/src/HyperLook/List.class#L29) | variable, saved | True if the selection has changed since the last SetValue. |
| [`Changed?`](HyperLook/src/HyperLook/List.class#L32) | variable |  |
| [`Exclusive?`](HyperLook/src/HyperLook/List.class#L33) | variable, saved | True if at most one item can be selected at any time. |
| [`Required?`](HyperLook/src/HyperLook/List.class#L35) | variable, saved | True if at least one item must be selected at any time. |
| [`Boxed?`](HyperLook/src/HyperLook/List.class#L37) | variable, saved | True if a box should be drawn around the list. |
| [`Editable?`](HyperLook/src/HyperLook/List.class#L39) | variable, saved | True if the selection can be changed. |
| [`Focus?`](HyperLook/src/HyperLook/List.class#L41) | variable |  |
| [`Visible?`](HyperLook/src/HyperLook/List.class#L42) | variable |  |
| [`Color`](HyperLook/src/HyperLook/List.class#L43) | variable |  |
| [`FillColor`](HyperLook/src/HyperLook/List.class#L44) | variable |  |
| [`ScrollColor`](HyperLook/src/HyperLook/List.class#L45) | variable, saved | The stroke color of the scrollbar. |
| [`ScrollFill`](HyperLook/src/HyperLook/List.class#L47) | variable, saved | The fill color of the scrollbar. |
| [`SelectionColor`](HyperLook/src/HyperLook/List.class#L49) | variable, saved | The color of the selected items. |
| [`Width`](HyperLook/src/HyperLook/List.class#L51) | variable |  |
| [`Height`](HyperLook/src/HyperLook/List.class#L52) | variable |  |
| [`Matrix`](HyperLook/src/HyperLook/List.class#L53) | variable |  |

<a id="class-pulldown"></a>
### PullDown

In [HyperLook/src/HyperLook/PullDown.class:23](HyperLook/src/HyperLook/PullDown.class#L23). Superclasses: [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the pulldown menu class.

| Slot | Kind | Documentation |
|---|---|---|
| [`Matrix`](HyperLook/src/HyperLook/PullDown.class#L24) | variable |  |
| [`Width`](HyperLook/src/HyperLook/PullDown.class#L25) | variable |  |
| [`Height`](HyperLook/src/HyperLook/PullDown.class#L26) | variable |  |
| [`Visible?`](HyperLook/src/HyperLook/PullDown.class#L27) | variable |  |
| [`ShadowSize`](HyperLook/src/HyperLook/PullDown.class#L28) | variable, saved, own | The size of the shadow. |
| [`ShadowColor`](HyperLook/src/HyperLook/PullDown.class#L29) | variable, saved, own | The color of the shadow. |
| [`MenuFillColor`](HyperLook/src/HyperLook/PullDown.class#L30) | variable, saved | The color of the menu. |
| [`SetLabel?`](HyperLook/src/HyperLook/PullDown.class#L33) | variable, saved, own | True if the label is to be changed when the user makes a selection. |
| [`Value`](HyperLook/src/HyperLook/PullDown.class#L36) | variable | A list of menu items. A single '-' will appear as a horizontal line. |
| [`Label`](HyperLook/src/HyperLook/PullDown.class#L37) | variable |  |
| [`Changed?`](HyperLook/src/HyperLook/PullDown.class#L38) | variable | True if the pulldown's value has been changed. |
| [`MenuFontName`](HyperLook/src/HyperLook/PullDown.class#L41) | variable, saved | The name of the font which is used to display text in the menu. |
| [`MenuFontSize`](HyperLook/src/HyperLook/PullDown.class#L44) | variable, saved | The size of the font (in points) which is used to display text in the menu. |
| [`ClassHelpText`](HyperLook/src/HyperLook/PullDown.class#L46) | variable |  |
| [`DrawValue`](HyperLook/src/HyperLook/PullDown.class#L50) | method | -- Draw the label of the object. Usually called after a 'SetValue'. |
| [`Draw`](HyperLook/src/HyperLook/PullDown.class#L63) | method | -- Draw the object. |
| [`MenuItemString`](HyperLook/src/HyperLook/PullDown.class#L74) | method |  |
| [`MenuItemIndent`](HyperLook/src/HyperLook/PullDown.class#L83) | method |  |
| [`CreateMenu`](HyperLook/src/HyperLook/PullDown.class#L97) | method | menulist -- menu Creates a real live menu from the list of strings. Indented items are magically put into submenus at the appropriate depths. |
| [`MakeMenu`](HyperLook/src/HyperLook/PullDown.class#L109) | method | -- menu Makes a nested set of menus from the pulldown's list of strings. |
| [`TheMenu`](HyperLook/src/HyperLook/PullDown.class#L132) | method | -- menu Returns the pulldown menu. |
| [`DoSelect`](HyperLook/src/HyperLook/PullDown.class#L145) | method | string -- Called when a menu item is selected. |
| [`OnMouse`](HyperLook/src/HyperLook/PullDown.class#L156) | method | -- Called when the user clicks the left mouse button in this pulldown. Pop up a menu. |
| [`OnSize`](HyperLook/src/HyperLook/PullDown.class#L165) | method | -- Called when the pulldown is resized. Throw away the menu. |
| [`SetMenu`](HyperLook/src/HyperLook/PullDown.class#L168) | method | text -- Set the menu of the object. |
| [`SetValue`](HyperLook/src/HyperLook/PullDown.class#L184) | method | name/string/list -- If the argument is a name or a string the label of the object is changed. If the argument is a list of strings, then the menu is changed. |

<a id="class-rootobject"></a>
### RootObject

In [HyperLook/src/HyperLook/RootObject.class:23](HyperLook/src/HyperLook/RootObject.class#L23). Superclasses: [HyperLook](#class-hyperlook) → ClassObject. This is the RootObject class, that supports HyperLook objects.

| Slot | Kind | Documentation |
|---|---|---|
| [`persistent`](HyperLook/src/HyperLook/RootObject.class#L26) | variable | An array of persistent variable names. |
| [`persistentdict`](HyperLook/src/HyperLook/RootObject.class#L27) | variable | A dictionary of persistent variable names. |
| [`persist`](HyperLook/src/HyperLook/RootObject.class#L39) | method | name\|list -- Cause the named variable or list of variable names to be persistent, so the value is saved with the object. See also: pers. |
| [`pers`](HyperLook/src/HyperLook/RootObject.class#L53) | method | name val -- name val Declare the name as a persistent variable. See also: persist. |
| [`Instance`](HyperLook/src/HyperLook/RootObject.class#L54) | variable |  |
| [`instance`](HyperLook/src/HyperLook/RootObject.class#L60) | method, own | name\|list -- Cause the named variable or list of variable names to be stored in the instance instead of the class, so each object gets its own private copy. S… |
| [`inst`](HyperLook/src/HyperLook/RootObject.class#L70) | method, own | name val -- name val Declare the name as an instance variable. See also: instance. |
| [`cleanoutclass`](HyperLook/src/HyperLook/RootObject.class#L71) | method |  |
| [`ObjectName`](HyperLook/src/HyperLook/RootObject.class#L78) | variable, own | The name of the object. |
| [`ObjectParent`](HyperLook/src/HyperLook/RootObject.class#L79) | variable, saved, own | The parent of the object. |
| [`Script`](HyperLook/src/HyperLook/RootObject.class#L82) | variable, own | The script of the object. A textual version of user-defined methods. |
| [`ForeignScript`](HyperLook/src/HyperLook/RootObject.class#L86) | variable, saved | The foreign language version of the object's script. If not null it should be compiled to produce the PostScript script. |
| [`LocalDict`](HyperLook/src/HyperLook/RootObject.class#L87) | variable, saved |  |
| [`LocalInstances`](HyperLook/src/HyperLook/RootObject.class#L88) | variable |  |
| [`ReInit`](HyperLook/src/HyperLook/RootObject.class#L93) | method | -- Reinitialize an instance by cleaning it out, executing the script, and installing persistent, instance, and local variables. |
| [`NewInit`](HyperLook/src/HyperLook/RootObject.class#L116) | method |  |
| [`clone`](HyperLook/src/HyperLook/RootObject.class#L119) | method | -- clone Make a copy of the object. |
| [`destroy`](HyperLook/src/HyperLook/RootObject.class#L132) | method | -- Murder the object. |
| [`obsolete`](HyperLook/src/HyperLook/RootObject.class#L133) | method |  |
| [`Self`](HyperLook/src/HyperLook/RootObject.class#L134) | method |  |
| [`DoIt`](HyperLook/src/HyperLook/RootObject.class#L138) | method | ... args proc -- Execute the procedure in the context of the object. |
| [`ObjectString`](HyperLook/src/HyperLook/RootObject.class#L139) | method |  |

<a id="class-slider"></a>
### Slider

In [HyperLook/src/HyperLook/Slider.class:23](HyperLook/src/HyperLook/Slider.class#L23). Superclasses: [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the slider class. It supports two types: /Bar and /ScrollBar.

| Slot | Kind | Documentation |
|---|---|---|
| [`Matrix`](HyperLook/src/HyperLook/Slider.class#L24) | variable |  |
| [`Width`](HyperLook/src/HyperLook/Slider.class#L25) | variable |  |
| [`Height`](HyperLook/src/HyperLook/Slider.class#L26) | variable |  |
| [`Visible?`](HyperLook/src/HyperLook/Slider.class#L27) | variable |  |
| [`SliderType`](HyperLook/src/HyperLook/Slider.class#L28) | variable, saved, own | The type of the slider: /Bar, or /ScrollBar. |
| [`Box?`](HyperLook/src/HyperLook/Slider.class#L29) | variable, saved, own | True if there is a box around the slider. |
| [`ShowValue?`](HyperLook/src/HyperLook/Slider.class#L30) | variable, saved, own | True if the value of the slider is shown. |
| [`Vertical?`](HyperLook/src/HyperLook/Slider.class#L33) | variable, saved, own | True if the slider's height is greater than its width. |
| [`Editable?`](HyperLook/src/HyperLook/Slider.class#L34) | variable, saved, own | True if the slider can be changed by the user. |
| [`MinValue`](HyperLook/src/HyperLook/Slider.class#L35) | variable, saved, own | The minimum value of the slider. |
| [`MaxValue`](HyperLook/src/HyperLook/Slider.class#L36) | variable, saved, own | The maximum value of the slider. |
| [`Value`](HyperLook/src/HyperLook/Slider.class#L37) | variable | The value of the slider. |
| [`ValueColor`](HyperLook/src/HyperLook/Slider.class#L38) | variable, saved, own | The color of the slider's value part. |
| [`Changed?`](HyperLook/src/HyperLook/Slider.class#L39) | variable | True if the slider's value has been changed. |
| [`ClassHelpText`](HyperLook/src/HyperLook/Slider.class#L42) | method |  |
| [`HScrollX`](HyperLook/src/HyperLook/Slider.class#L53) | variable |  |
| [`HScrollY`](HyperLook/src/HyperLook/Slider.class#L54) | variable |  |
| [`HScrollW`](HyperLook/src/HyperLook/Slider.class#L55) | method |  |
| [`HScrollValue`](HyperLook/src/HyperLook/Slider.class#L56) | method |  |
| [`HScrollMax`](HyperLook/src/HyperLook/Slider.class#L57) | method |  |
| [`HScrollPageSize`](HyperLook/src/HyperLook/Slider.class#L58) | method |  |
| [`HScrollJump`](HyperLook/src/HyperLook/Slider.class#L59) | method |  |
| [`VScrollX`](HyperLook/src/HyperLook/Slider.class#L60) | variable |  |
| [`VScrollY`](HyperLook/src/HyperLook/Slider.class#L61) | variable |  |
| [`VScrollH`](HyperLook/src/HyperLook/Slider.class#L62) | method |  |
| [`VScrollValue`](HyperLook/src/HyperLook/Slider.class#L63) | variable |  |
| [`VScrollMax`](HyperLook/src/HyperLook/Slider.class#L64) | variable |  |
| [`VScrollPageSize`](HyperLook/src/HyperLook/Slider.class#L65) | variable |  |
| [`VScrollJump`](HyperLook/src/HyperLook/Slider.class#L66) | variable |  |
| [`ScrollColor`](HyperLook/src/HyperLook/Slider.class#L67) | method |  |
| [`ScrollStroke`](HyperLook/src/HyperLook/Slider.class#L68) | method |  |
| [`ScrollFill`](HyperLook/src/HyperLook/Slider.class#L69) | method |  |
| [`ScrollPreview`](HyperLook/src/HyperLook/Slider.class#L70) | variable |  |
| [`Active?`](HyperLook/src/HyperLook/Slider.class#L73) | method | -- boolean Returns true when the slider is active. |
| [`RelValue`](HyperLook/src/HyperLook/Slider.class#L77) | method | -- relative-value Returns the relative value position (relative number between 0 and 1). |
| [`ValuePos`](HyperLook/src/HyperLook/Slider.class#L80) | method | -- pos Returns the absolute value position. |
| [`DrawActiveBar`](HyperLook/src/HyperLook/Slider.class#L85) | method |  |
| [`DrawInActiveBar`](HyperLook/src/HyperLook/Slider.class#L115) | method |  |
| [`STR`](HyperLook/src/HyperLook/Slider.class#L121) | variable |  |
| [`ConvertValue`](HyperLook/src/HyperLook/Slider.class#L125) | method | value -- string Convert the integer value to a string for display. |
| [`Draw`](HyperLook/src/HyperLook/Slider.class#L129) | method | -- Draw the slider. |
| [`OnMouseBar`](HyperLook/src/HyperLook/Slider.class#L139) | method |  |
| [`OnMouse`](HyperLook/src/HyperLook/Slider.class#L148) | method | -- Called when the user clicks the left mouse button in this slider. Track the slider. |
| [`SetValue`](HyperLook/src/HyperLook/Slider.class#L166) | method | value -- Change the value of the slider. The value must lie between the minvalue and maxvalue of the slider. See 'SetRange'. |
| [`SetRange`](HyperLook/src/HyperLook/Slider.class#L181) | method | minvalue value maxvalue -- Change the range of the slider. The minvalue must be less or equal to the maxvalue. The value must lie between the min and max value… |

<a id="class-stack"></a>
### Stack

In [HyperLook/src/HyperLook/Stack.class:23](HyperLook/src/HyperLook/Stack.class#L23). Superclasses: [StackFrame](#class-stackframe) → [BackGround](#class-background) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the stack class.

| Slot | Kind | Documentation |
|---|---|---|
| [`StackShape`](HyperLook/src/HyperLook/Stack.class#L26) | variable, saved, own | A drawing which describes the shape and background of the stack. |
| [`StackPath`](HyperLook/src/HyperLook/Stack.class#L30) | variable, saved, own | An executable array which, when executed, sets the current path to the shape of the stack. It is derived from the stack shape. |
| [`SaveBehind`](HyperLook/src/HyperLook/Stack.class#L33) | variable, saved, own | True if the stack's canvas is in SaveBehind mode. |
| [`Retained`](HyperLook/src/HyperLook/Stack.class#L36) | variable, saved, own | True if the stack's canvas is in Retained mode. |
| [`Drag`](HyperLook/src/HyperLook/Stack.class#L37) | variable, saved, own | True if the user is allowed to drag the stack. |
| [`Resizable?`](HyperLook/src/HyperLook/Stack.class#L38) | variable, saved, own | True if the stack can be resized. |
| [`ScreenX`](HyperLook/src/HyperLook/Stack.class#L41) | variable, saved, own | The current X position of the stack on the screen. |
| [`ScreenY`](HyperLook/src/HyperLook/Stack.class#L44) | variable, saved, own | The current Y position of the stack on the screen. |
| [`MinWidth`](HyperLook/src/HyperLook/Stack.class#L47) | variable, saved, own | If 'Resizable?' is true, then the minimum allowed width for the stack. |
| [`MinHeight`](HyperLook/src/HyperLook/Stack.class#L50) | variable, saved, own | If 'Resizable?' is true, then the minimum allowed height for the stack. |
| [`Iconized?`](HyperLook/src/HyperLook/Stack.class#L51) | variable, own | True if the stack is iconized. |
| [`IconX`](HyperLook/src/HyperLook/Stack.class#L55) | variable, own | The X position of the stack's icon on the screen. It is -1 when it is not yet initialized. |
| [`IconY`](HyperLook/src/HyperLook/Stack.class#L59) | variable, own | The Y position of the stack's icon on the screen. It is -1 when it is not yet initialized. |
| [`IconScale`](HyperLook/src/HyperLook/Stack.class#L60) | variable, own |  |
| [`ClassHelpText`](HyperLook/src/HyperLook/Stack.class#L62) | method |  |
| [`destroy`](HyperLook/src/HyperLook/Stack.class#L77) | method |  |
| [`InitStack`](HyperLook/src/HyperLook/Stack.class#L80) | method | -- Create and initialize the stack canvas. |
| [`StackColorMap`](HyperLook/src/HyperLook/Stack.class#L113) | method | -- colormap Returns the colormap to use in creating the stack canvas. |
| [`IsIconized?`](HyperLook/src/HyperLook/Stack.class#L117) | method | -- bool Returns true if the stack is in the iconic state. |
| [`InitStackCanvas`](HyperLook/src/HyperLook/Stack.class#L120) | method | -- A hook called after the stack canvas is created. |
| [`StackCanvasPath`](HyperLook/src/HyperLook/Stack.class#L124) | method |  |
| [`ReshapeStackCanvas`](HyperLook/src/HyperLook/Stack.class#L138) | method | -- Reshape the canvas of this stack. |
| [`SetShape`](HyperLook/src/HyperLook/Stack.class#L168) | method | drawing -- Change the shape of the stack |
| [`StackColor`](HyperLook/src/HyperLook/Stack.class#L176) | method |  |
| [`DrawStackBackground`](HyperLook/src/HyperLook/Stack.class#L181) | method | -- Draw the stack shape. |
| [`DrawSelect`](HyperLook/src/HyperLook/Stack.class#L190) | method |  |
| [`ToBack`](HyperLook/src/HyperLook/Stack.class#L193) | method | -- Send the stack to the bottom of the pile. |
| [`ToFront`](HyperLook/src/HyperLook/Stack.class#L196) | method | -- Send the stack to the top of the pile. |
| [`ToFrontBack`](HyperLook/src/HyperLook/Stack.class#L200) | method | -- Send the stack to the top or bottom of the pile. |
| [`Move`](HyperLook/src/HyperLook/Stack.class#L205) | method | x y -- Move the stack to a new location. |
| [`Reshape`](HyperLook/src/HyperLook/Stack.class#L214) | method | x y width height -- Change the size and location of the stack. |
| [`Size`](HyperLook/src/HyperLook/Stack.class#L231) | method | width height -- Change the size of the stack. |
| [`OnMouse`](HyperLook/src/HyperLook/Stack.class#L235) | method | -- Send the stack to the top of the pile, or move the stack. See also: ToFront, OnMoveObj. |
| [`Redisplay`](HyperLook/src/HyperLook/Stack.class#L238) | method | -- Redisplay the entire stack. |
| [`StackOnEnter`](HyperLook/src/HyperLook/Stack.class#L241) | method | -- Called when the cursor enters the stack. |
| [`StackOnExit`](HyperLook/src/HyperLook/Stack.class#L249) | method | -- Called when the cursor exits the stack. |
| [`ShowNow`](HyperLook/src/HyperLook/Stack.class#L250) | method |  |
| [`Show`](HyperLook/src/HyperLook/Stack.class#L251) | method |  |
| [`HideNow`](HyperLook/src/HyperLook/Stack.class#L252) | method |  |
| [`StackOnLeft`](HyperLook/src/HyperLook/Stack.class#L253) | method |  |
| [`StackOnMiddle`](HyperLook/src/HyperLook/Stack.class#L260) | method |  |
| [`StackOnRight`](HyperLook/src/HyperLook/Stack.class#L265) | method |  |
| [`StackOnMeta`](HyperLook/src/HyperLook/Stack.class#L266) | method |  |
| [`StackOnAscii`](HyperLook/src/HyperLook/Stack.class#L271) | method |  |
| [`StackOnAsciiUp`](HyperLook/src/HyperLook/Stack.class#L272) | method |  |
| [`FindTargetObject`](HyperLook/src/HyperLook/Stack.class#L273) | method |  |
| [`OnMoveObj`](HyperLook/src/HyperLook/Stack.class#L277) | method | -- Interactively move the stack window, if possible. Otherwise, bring it to the front. |
| [`MoveStackCanvas`](HyperLook/src/HyperLook/Stack.class#L310) | method |  |
| [`OnSizeObj`](HyperLook/src/HyperLook/Stack.class#L315) | method | -- Interactively resize the stack window if 'Resizable?' is true. The user will resize the stack by its nearest corner. |
| [`FlipIconifyStack`](HyperLook/src/HyperLook/Stack.class#L342) | method | -- Iconify the stack if it's an icon, or DeIconify it if not. |
| [`IconifyStack`](HyperLook/src/HyperLook/Stack.class#L345) | method | -- Iconify the stack. |
| [`DeIconifyStack`](HyperLook/src/HyperLook/Stack.class#L365) | method | -- DeIconify the stack. |
| [`SelectCursor`](HyperLook/src/HyperLook/Stack.class#L374) | method |  |
| [`GenDrawBackground`](HyperLook/src/HyperLook/Stack.class#L375) | method |  |
| [`PropStack`](HyperLook/src/HyperLook/Stack.class#L383) | method | -- stack\|null The property stack of the stack. |

<a id="class-stackeditor"></a>
### StackEditor

In [HyperLook/src/HyperLook/StackEditor.class:23](HyperLook/src/HyperLook/StackEditor.class#L23). Superclasses: [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the dummy stack editor class.

| Slot | Kind | Documentation |
|---|---|---|
| [`Matrix`](HyperLook/src/HyperLook/StackEditor.class#L24) | variable |  |
| [`Width`](HyperLook/src/HyperLook/StackEditor.class#L25) | variable |  |
| [`Height`](HyperLook/src/HyperLook/StackEditor.class#L26) | variable |  |
| [`Visible?`](HyperLook/src/HyperLook/StackEditor.class#L27) | variable |  |
| [`HelpText`](HyperLook/src/HyperLook/StackEditor.class#L29) | variable |  |
| [`EditModeOn`](HyperLook/src/HyperLook/StackEditor.class#L30) | method |  |
| [`EditModeOff`](HyperLook/src/HyperLook/StackEditor.class#L33) | method |  |
| [`DrawSelect`](HyperLook/src/HyperLook/StackEditor.class#L34) | method |  |
| [`WaitCursor`](HyperLook/src/HyperLook/StackEditor.class#L35) | method |  |
| [`NormalCursor`](HyperLook/src/HyperLook/StackEditor.class#L36) | method |  |
| [`StackReshaped`](HyperLook/src/HyperLook/StackEditor.class#L37) | method |  |
| [`d`](HyperLook/src/HyperLook/StackEditor.class#L38) | method |  |
| [`e`](HyperLook/src/HyperLook/StackEditor.class#L39) | variable |  |
| [`f`](HyperLook/src/HyperLook/StackEditor.class#L40) | variable |  |
| [`SelectObject`](HyperLook/src/HyperLook/StackEditor.class#L46) | method |  |
| [`DeSelectObject`](HyperLook/src/HyperLook/StackEditor.class#L47) | method |  |
| [`ShowHilite`](HyperLook/src/HyperLook/StackEditor.class#L48) | method |  |
| [`HideHilite`](HyperLook/src/HyperLook/StackEditor.class#L49) | method |  |

<a id="class-stackframe"></a>
### StackFrame

In [HyperLook/src/HyperLook/StackFrame.class:23](HyperLook/src/HyperLook/StackFrame.class#L23). Superclasses: [BackGround](#class-background) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the stack frame class.

| Slot | Kind | Documentation |
|---|---|---|
| [`MyCanvas`](HyperLook/src/HyperLook/StackFrame.class#L26) | variable, own | The canvas of the stack window. This canvas is created as soon as the stack is loaded. |
| [`CardList`](HyperLook/src/HyperLook/StackFrame.class#L30) | variable, saved, own | The ordered list of cards in the stack. The first element of the list is the home card of the stack. |
| [`ObjectDict`](HyperLook/src/HyperLook/StackFrame.class#L35) | variable, own | The dictionary which relates object names to actual objects. Every object of the stack must be defined in this dictionary under its current name. |
| [`Creator`](HyperLook/src/HyperLook/StackFrame.class#L36) | variable, saved, own | The login name of the stack's creator. |
| [`Cdate`](HyperLook/src/HyperLook/StackFrame.class#L37) | variable, saved, own | The creation date of the stack. |
| [`Mdate`](HyperLook/src/HyperLook/StackFrame.class#L38) | variable, own | The modification date of the stack. |
| [`CurrentAscii`](HyperLook/src/HyperLook/StackFrame.class#L41) | variable, own | The object which currently holds the focus for characters typed in the stack. |
| [`Showing?`](HyperLook/src/HyperLook/StackFrame.class#L42) | variable | True if the stack is visible. |
| [`Updated?`](HyperLook/src/HyperLook/StackFrame.class#L43) | variable, own | True if the stack has been updated. |
| [`Untitled?`](HyperLook/src/HyperLook/StackFrame.class#L44) | variable, own | True if the stack is untitled. |
| [`CurrentBack`](HyperLook/src/HyperLook/StackFrame.class#L45) | variable, own | The current background of the stack. |
| [`CurrentCard`](HyperLook/src/HyperLook/StackFrame.class#L46) | variable, own | The current card of the stack. |
| [`ObjectNr`](HyperLook/src/HyperLook/StackFrame.class#L47) | variable, own |  |
| [`LoadFileName`](HyperLook/src/HyperLook/StackFrame.class#L48) | variable, own | The file from which the stack was loaded. |
| [`TrashDelay`](HyperLook/src/HyperLook/StackFrame.class#L52) | variable, saved, own | The number of minutes before the stack is automatically zapped from the thrash. The stack is never zapped if this is less than 0. |
| [`ClassHelpText`](HyperLook/src/HyperLook/StackFrame.class#L53) | variable |  |
| [`destroyobj`](HyperLook/src/HyperLook/StackFrame.class#L60) | method | -- Hide the stack and destroy the canvas. |
| [`destroy`](HyperLook/src/HyperLook/StackFrame.class#L61) | method |  |
| [`CopyCard`](HyperLook/src/HyperLook/StackFrame.class#L67) | method | -- Copy the current card to the clipboard. |
| [`StackOnHelp`](HyperLook/src/HyperLook/StackFrame.class#L70) | method | -- Called when the Help key is pressed. |
| [`OnHelp`](HyperLook/src/HyperLook/StackFrame.class#L73) | method | -- Handle the Help key pressed over this stack. |
| [`StackOnProps`](HyperLook/src/HyperLook/StackFrame.class#L80) | method | -- Called when the Props key is pressed. |
| [`OnProps`](HyperLook/src/HyperLook/StackFrame.class#L83) | method | -- Handle the Props key pressed over this stack. |
| [`StackOnAgain`](HyperLook/src/HyperLook/StackFrame.class#L86) | method | -- Called when the Again key is pressed. |
| [`OnMouseEnter`](HyperLook/src/HyperLook/StackFrame.class#L89) | method | -- Handle the mouse entering the stack. |
| [`OnMouseExit`](HyperLook/src/HyperLook/StackFrame.class#L92) | method | -- Handle the mouse exiting the stack. |
| [`StackOnLeft`](HyperLook/src/HyperLook/StackFrame.class#L95) | method | -- Called when the left mouse button is clicked. |
| [`StackOnMiddle`](HyperLook/src/HyperLook/StackFrame.class#L101) | method | -- Called when the middle mouse button is clicked. |
| [`OnAdjust`](HyperLook/src/HyperLook/StackFrame.class#L105) | method | -- Handle the middle mouse button clicking on the stack. |
| [`StackOnRight`](HyperLook/src/HyperLook/StackFrame.class#L108) | method | -- Called when the right mouse button is clicked. |
| [`OnMenu`](HyperLook/src/HyperLook/StackFrame.class#L112) | method | -- Handle the right mouse button clicking on the stack. |
| [`StackOnMeta`](HyperLook/src/HyperLook/StackFrame.class#L115) | method | -- Called when a meta key is typed. |
| [`OnMeta`](HyperLook/src/HyperLook/StackFrame.class#L118) | method | -- Handle a meta key menu shortcut. |
| [`StackOnUpdate`](HyperLook/src/HyperLook/StackFrame.class#L132) | method | -- Called when the stack canvas is damaged. |
| [`StackOnAscii`](HyperLook/src/HyperLook/StackFrame.class#L135) | method | -- Called when a key is pressed. |
| [`StackOnAsciiUp`](HyperLook/src/HyperLook/StackFrame.class#L144) | method | -- Called when a key is released. |
| [`InObject?`](HyperLook/src/HyperLook/StackFrame.class#L151) | method |  |
| [`FindClickObjects`](HyperLook/src/HyperLook/StackFrame.class#L156) | method |  |
| [`FindTargetObject`](HyperLook/src/HyperLook/StackFrame.class#L171) | method | -- obj Returns the topmost visible object under the last event, or the stack, if iconic. |
| [`SaveStackToFile`](HyperLook/src/HyperLook/StackFrame.class#L178) | method | filename -- boolean Save the stack and give it a new name. Nothing happens if the name is invalid. |
| [`SaveStack`](HyperLook/src/HyperLook/StackFrame.class#L210) | method | stack\|name\|filename -- Save the stack, giving it an appropriate new name. Nothing happens when the name is invalid. |
| [`Save`](HyperLook/src/HyperLook/StackFrame.class#L215) | method | -- Save the stack using its current name. |
| [`SaveAs`](HyperLook/src/HyperLook/StackFrame.class#L234) | method | -- Ask the user for a new name for the stack and save it. |
| [`Revert`](HyperLook/src/HyperLook/StackFrame.class#L237) | method | -- Revert the stack to the last version saved. |
| [`ReallyRevert`](HyperLook/src/HyperLook/StackFrame.class#L249) | method | -- Revert the stack without asking for confirmation. |
| [`DrawStackBackground`](HyperLook/src/HyperLook/StackFrame.class#L262) | method | -- Draw the background of the stack. |
| [`Draw`](HyperLook/src/HyperLook/StackFrame.class#L265) | method | -- Draw the stack and its contents. |
| [`DrawSelect`](HyperLook/src/HyperLook/StackFrame.class#L274) | method |  |
| [`OnOpenAll`](HyperLook/src/HyperLook/StackFrame.class#L275) | method |  |
| [`OnCloseAll`](HyperLook/src/HyperLook/StackFrame.class#L282) | method |  |
| [`ShowNow`](HyperLook/src/HyperLook/StackFrame.class#L289) | method |  |
| [`Show`](HyperLook/src/HyperLook/StackFrame.class#L292) | method | -- Show the stack, deiconifying it if iconified. |
| [`ReplaceModal`](HyperLook/src/HyperLook/StackFrame.class#L304) | method |  |
| [`HideNow`](HyperLook/src/HyperLook/StackFrame.class#L305) | method |  |
| [`Hide`](HyperLook/src/HyperLook/StackFrame.class#L309) | method | -- Hide the stack. Send /OnClose to all objects that were showing. |
| [`CloseStack`](HyperLook/src/HyperLook/StackFrame.class#L325) | method | -- Hide the stack. If the stack has been updated the user will be asked for confirmation. |
| [`Connect`](HyperLook/src/HyperLook/StackFrame.class#L333) | method | -- Connect a client to the stack. This should only be sent from a client to a stack. |
| [`GotoCard`](HyperLook/src/HyperLook/StackFrame.class#L341) | method | card/cardname/cardnumber -- Go to the indicated card. |
| [`GoHomeCard`](HyperLook/src/HyperLook/StackFrame.class#L395) | method | -- Go to the home (first) card of the stack. |
| [`GoLastCard`](HyperLook/src/HyperLook/StackFrame.class#L398) | method | -- Go to the last card of the stack. |
| [`GoNextCard`](HyperLook/src/HyperLook/StackFrame.class#L401) | method | -- Go to the next card of the stack. |
| [`GoPreviousCard`](HyperLook/src/HyperLook/StackFrame.class#L404) | method | -- Go to the previous card of this stack. |
| [`NewCard`](HyperLook/src/HyperLook/StackFrame.class#L411) | method | -- Insert a new card just after the current card, and make it the current card. |
| [`DeleteCard`](HyperLook/src/HyperLook/StackFrame.class#L423) | method | -- Delete the current card. You can't delete all cards in a stack. |
| [`PasteObj`](HyperLook/src/HyperLook/StackFrame.class#L436) | method | -- Paste the clipboard contents into the stack if it is a card. |
| [`ClipboardHLObjectData`](HyperLook/src/HyperLook/StackFrame.class#L440) | method | HLObject -- Called by the clipboard to paste an HLObject. If it's a Card, paste it into the stack. |
| [`StackEditor`](HyperLook/src/HyperLook/StackFrame.class#L460) | method |  |
| [`StartEditMode`](HyperLook/src/HyperLook/StackFrame.class#L461) | method |  |
| [`StopEditMode`](HyperLook/src/HyperLook/StackFrame.class#L466) | method |  |
| [`SelectObject`](HyperLook/src/HyperLook/StackFrame.class#L467) | method |  |
| [`DeSelectObject`](HyperLook/src/HyperLook/StackFrame.class#L468) | method |  |
| [`HideHilite`](HyperLook/src/HyperLook/StackFrame.class#L469) | method |  |
| [`ShowHilite`](HyperLook/src/HyperLook/StackFrame.class#L470) | method |  |
| [`RejectAscii`](HyperLook/src/HyperLook/StackFrame.class#L473) | method | -- Disable the current focus (if any). |
| [`AcceptAscii`](HyperLook/src/HyperLook/StackFrame.class#L476) | method | -- Give the focus to the sender of this message. |
| [`FindNextFocus`](HyperLook/src/HyperLook/StackFrame.class#L480) | method |  |
| [`FocusInit`](HyperLook/src/HyperLook/StackFrame.class#L497) | method | -- Initialize the focus to the first appropriate object. |
| [`FocusForward`](HyperLook/src/HyperLook/StackFrame.class#L505) | method | -- Change the focus to the next object in order after the Sender of this message. |
| [`OnStackMenu`](HyperLook/src/HyperLook/StackFrame.class#L512) | method | args menuchoice -- Menu handler that sends a message to the stack. |
| [`OnFocusMenu`](HyperLook/src/HyperLook/StackFrame.class#L513) | method |  |
| [`OnSelectMenu`](HyperLook/src/HyperLook/StackFrame.class#L519) | method |  |
| [`SelectCursor`](HyperLook/src/HyperLook/StackFrame.class#L522) | method | -- Select the appropriate cursor. |
| [`WaitCursor`](HyperLook/src/HyperLook/StackFrame.class#L525) | method | -- Set the cursor to an hour glass. |
| [`NormalCursor`](HyperLook/src/HyperLook/StackFrame.class#L531) | method | -- Set the cursor back to normal. |
| [`NewObjName`](HyperLook/src/HyperLook/StackFrame.class#L537) | method | obj -- Find a new name for an object. |
| [`NameObject`](HyperLook/src/HyperLook/StackFrame.class#L546) | method | obj -- Define an object under its name. If the name is in use, then choose another name. |
| [`CopyAsDrawing`](HyperLook/src/HyperLook/StackFrame.class#L560) | method | -- Create a drawing of the stack and put it on the clipboard, giving feedback. |
| [`CopyDraw`](HyperLook/src/HyperLook/StackFrame.class#L567) | method | -- Create a drawing of the stack and put it on the clipboard. |
| [`SaveAsDrawing`](HyperLook/src/HyperLook/StackFrame.class#L571) | method | filename -- Create a drawing of the stack and save it to a file. |
| [`PrintCard`](HyperLook/src/HyperLook/StackFrame.class#L580) | method | -- Print the current card of the stack on the default printer |
| [`GenDrawBackground`](HyperLook/src/HyperLook/StackFrame.class#L587) | method |  |
| [`GenDraw`](HyperLook/src/HyperLook/StackFrame.class#L588) | method |  |
| [`PropStack`](HyperLook/src/HyperLook/StackFrame.class#L619) | variable | -- stack\|null The property stack of the stack. |
| [`Info`](HyperLook/src/HyperLook/StackFrame.class#L622) | method | -- Show the information on this stack. |
| [`StackInfo`](HyperLook/src/HyperLook/StackFrame.class#L625) | method | -- Show the information on this stack. See /Info. |
| [`StackScriptInfo`](HyperLook/src/HyperLook/StackFrame.class#L628) | method | -- Show the script for this stack. |
| [`BackInfo`](HyperLook/src/HyperLook/StackFrame.class#L632) | method | -- Show the information on this stack's current background. |
| [`Error`](HyperLook/src/HyperLook/StackFrame.class#L633) | method |  |

<a id="class-text"></a>
### Text

In [HyperLook/src/HyperLook/Text.class:23](HyperLook/src/HyperLook/Text.class#L23). Superclasses: [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the text editor class.

| Slot | Kind | Documentation |
|---|---|---|
| [`Value`](HyperLook/src/HyperLook/Text.class#L25) | variable | The text, a string seperated by newlines. |
| [`lnmap`](HyperLook/src/HyperLook/Text.class#L26) | method, saved | An array of offsets into the text defining the lines of the screen. |
| [`EditTopLn`](HyperLook/src/HyperLook/Text.class#L28) | variable | The top line on the screen. |
| [`EditLines`](HyperLook/src/HyperLook/Text.class#L29) | variable, saved | The number of lines in the text. |
| [`selStart`](HyperLook/src/HyperLook/Text.class#L30) | variable |  |
| [`selEnd`](HyperLook/src/HyperLook/Text.class#L31) | variable |  |
| [`FocusNr`](HyperLook/src/HyperLook/Text.class#L32) | variable |  |
| [`Changed?`](HyperLook/src/HyperLook/Text.class#L33) | variable | True if the text has been changed since the last SetValue. |
| [`Scroll?`](HyperLook/src/HyperLook/Text.class#L35) | variable, saved | True if the text is scrollable. |
| [`Cursor?`](HyperLook/src/HyperLook/Text.class#L36) | variable, saved |  |
| [`Editable?`](HyperLook/src/HyperLook/Text.class#L37) | variable, saved | True if the text is editable. |
| [`EditTrans?`](HyperLook/src/HyperLook/Text.class#L38) | variable, saved | True if the text is transparent. |
| [`EditBox?`](HyperLook/src/HyperLook/Text.class#L40) | variable, saved | True if the text has a bounding box. |
| [`EditAutoIndent?`](HyperLook/src/HyperLook/Text.class#L42) | variable, saved | True if auto indentation is active. |
| [`Visible?`](HyperLook/src/HyperLook/Text.class#L44) | variable |  |
| [`Adjust`](HyperLook/src/HyperLook/Text.class#L45) | variable, saved | The way the text is formatted (/None, /Wrap, /Left, /Center, /Right). |
| [`tabWidth`](HyperLook/src/HyperLook/Text.class#L47) | variable, saved | The width of a tab. |
| [`ScrollColor`](HyperLook/src/HyperLook/Text.class#L48) | variable, saved | The stroke color of the scroll buttons. |
| [`ScrollFill`](HyperLook/src/HyperLook/Text.class#L50) | variable, saved | The fill color of the scroll buttons. |
| [`SelectionColor`](HyperLook/src/HyperLook/Text.class#L52) | variable, saved | The color of the selected text. |
| [`txtWidth`](HyperLook/src/HyperLook/Text.class#L54) | method |  |
| [`txtHeight`](HyperLook/src/HyperLook/Text.class#L55) | method |  |
| [`Width`](HyperLook/src/HyperLook/Text.class#L56) | variable |  |
| [`Height`](HyperLook/src/HyperLook/Text.class#L57) | variable |  |
| [`Matrix`](HyperLook/src/HyperLook/Text.class#L58) | variable |  |
| [`WordSp`](HyperLook/src/HyperLook/Text.class#L59) | variable | A string containing the characters that seperate words. |
| [`ClassHelpText$s1`](HyperLook/src/HyperLook/Text.class#L64) | variable |  |
| [`Center`](HyperLook/src/HyperLook/Text.class#L67) | method |  |
| [`Right`](HyperLook/src/HyperLook/Text.class#L69) | method |  |
| [`Left`](HyperLook/src/HyperLook/Text.class#L71) | method |  |
| [`ClassHelpText`](HyperLook/src/HyperLook/Text.class#L75) | method |  |
| [`VScrollX`](HyperLook/src/HyperLook/Text.class#L91) | method |  |
| [`VScrollH`](HyperLook/src/HyperLook/Text.class#L92) | method |  |
| [`VScrollValue`](HyperLook/src/HyperLook/Text.class#L93) | method |  |
| [`VScrollMax`](HyperLook/src/HyperLook/Text.class#L94) | method |  |
| [`VScrollPageSize`](HyperLook/src/HyperLook/Text.class#L95) | method |  |
| [`VScrollJump`](HyperLook/src/HyperLook/Text.class#L96) | method |  |
| [`ScrollStroke`](HyperLook/src/HyperLook/Text.class#L97) | method |  |
| [`tabwidth`](HyperLook/src/HyperLook/Text.class#L98) | method |  |
| [`txtlength`](HyperLook/src/HyperLook/Text.class#L99) | method |  |
| [`txtoffset`](HyperLook/src/HyperLook/Text.class#L103) | method |  |
| [`txtshow`](HyperLook/src/HyperLook/Text.class#L111) | method |  |
| [`txtwidth`](HyperLook/src/HyperLook/Text.class#L120) | method |  |
| [`txttrim`](HyperLook/src/HyperLook/Text.class#L126) | method |  |
| [`strxoff`](HyperLook/src/HyperLook/Text.class#L133) | method |  |
| [`txtxoff`](HyperLook/src/HyperLook/Text.class#L141) | method |  |
| [`x2off$s2`](HyperLook/src/HyperLook/Text.class#L152) | variable |  |
| [`x2off`](HyperLook/src/HyperLook/Text.class#L157) | method |  |
| [`xy2off`](HyperLook/src/HyperLook/Text.class#L180) | method |  |
| [`off2x$s3`](HyperLook/src/HyperLook/Text.class#L185) | variable |  |
| [`off2x`](HyperLook/src/HyperLook/Text.class#L196) | method |  |
| [`initdraw`](HyperLook/src/HyperLook/Text.class#L206) | method |  |
| [`drawlnsel`](HyperLook/src/HyperLook/Text.class#L214) | method |  |
| [`drawsel`](HyperLook/src/HyperLook/Text.class#L232) | method |  |
| [`DrawCursor`](HyperLook/src/HyperLook/Text.class#L233) | method |  |
| [`drawln$s4`](HyperLook/src/HyperLook/Text.class#L234) | variable |  |
| [`drawln`](HyperLook/src/HyperLook/Text.class#L240) | method |  |
| [`redrawln`](HyperLook/src/HyperLook/Text.class#L255) | method |  |
| [`redrawlnpart`](HyperLook/src/HyperLook/Text.class#L264) | method |  |
| [`Draw`](HyperLook/src/HyperLook/Text.class#L275) | method |  |
| [`reDraw`](HyperLook/src/HyperLook/Text.class#L290) | method |  |
| [`ShowCursor`](HyperLook/src/HyperLook/Text.class#L304) | method |  |
| [`HideCursor`](HyperLook/src/HyperLook/Text.class#L305) | method |  |
| [`TXTBRK`](HyperLook/src/HyperLook/Text.class#L306) | variable |  |
| [`txtbrk`](HyperLook/src/HyperLook/Text.class#L314) | method |  |
| [`txtbrksp`](HyperLook/src/HyperLook/Text.class#L333) | method |  |
| [`breakstr`](HyperLook/src/HyperLook/Text.class#L345) | method |  |
| [`breakln0`](HyperLook/src/HyperLook/Text.class#L352) | method |  |
| [`breakln1$s5`](HyperLook/src/HyperLook/Text.class#L358) | variable |  |
| [`breakln1`](HyperLook/src/HyperLook/Text.class#L376) | method |  |
| [`breakln2$s6`](HyperLook/src/HyperLook/Text.class#L383) | variable |  |
| [`breakln2`](HyperLook/src/HyperLook/Text.class#L397) | method |  |
| [`breakln3$s7`](HyperLook/src/HyperLook/Text.class#L405) | variable |  |
| [`breakln3`](HyperLook/src/HyperLook/Text.class#L419) | method |  |
| [`breakln$s8`](HyperLook/src/HyperLook/Text.class#L427) | variable |  |
| [`Wrap`](HyperLook/src/HyperLook/Text.class#L432) | method |  |
| [`breakln`](HyperLook/src/HyperLook/Text.class#L435) | method |  |
| [`EditBotLn`](HyperLook/src/HyperLook/Text.class#L441) | method |  |
| [`formatinvalidated`](HyperLook/src/HyperLook/Text.class#L445) | variable | -- Invalidate the text formatting. |
| [`formatinvalidate`](HyperLook/src/HyperLook/Text.class#L446) | method |  |
| [`formatok`](HyperLook/src/HyperLook/Text.class#L449) | method | -- flag Check if the text is formatted. |
| [`formatinvalid`](HyperLook/src/HyperLook/Text.class#L453) | method |  |
| [`txtformat`](HyperLook/src/HyperLook/Text.class#L460) | method | -- Format the text. |
| [`txtreformat`](HyperLook/src/HyperLook/Text.class#L470) | method |  |
| [`SetTopLine`](HyperLook/src/HyperLook/Text.class#L512) | method | n -- Scroll the text to the new top line. |
| [`FocusOffset`](HyperLook/src/HyperLook/Text.class#L542) | method | off -- Focus the text on a character. |
| [`FocusCursor`](HyperLook/src/HyperLook/Text.class#L558) | method | -- Focus the text on the cursor. |
| [`selectedText`](HyperLook/src/HyperLook/Text.class#L562) | method |  |
| [`Selection`](HyperLook/src/HyperLook/Text.class#L566) | method | -- string The currently selected text. |
| [`SelectedLine`](HyperLook/src/HyperLook/Text.class#L570) | method | -- string The currently selected line of text. |
| [`spaceBegin`](HyperLook/src/HyperLook/Text.class#L576) | method |  |
| [`spaceEnd`](HyperLook/src/HyperLook/Text.class#L583) | method |  |
| [`wordBegin`](HyperLook/src/HyperLook/Text.class#L591) | method |  |
| [`wordEnd`](HyperLook/src/HyperLook/Text.class#L597) | method |  |
| [`lineBegin`](HyperLook/src/HyperLook/Text.class#L600) | method |  |
| [`lineEnd`](HyperLook/src/HyperLook/Text.class#L603) | method |  |
| [`lineNext`](HyperLook/src/HyperLook/Text.class#L606) | method |  |
| [`selText$s9`](HyperLook/src/HyperLook/Text.class#L607) | variable |  |
| [`selText`](HyperLook/src/HyperLook/Text.class#L613) | method |  |
| [`SelectText`](HyperLook/src/HyperLook/Text.class#L630) | method | from to -- Select a portion of the text. |
| [`SelectLine`](HyperLook/src/HyperLook/Text.class#L644) | method | n -- Select a line of the text. |
| [`SelectAll`](HyperLook/src/HyperLook/Text.class#L648) | method | -- Select all of the text. |
| [`selectUp`](HyperLook/src/HyperLook/Text.class#L650) | method |  |
| [`SelectUp`](HyperLook/src/HyperLook/Text.class#L660) | method | -- Move the cursor up a line. |
| [`selectDown`](HyperLook/src/HyperLook/Text.class#L662) | method |  |
| [`SelectDown`](HyperLook/src/HyperLook/Text.class#L672) | method | -- Move the cursor down a line. |
| [`SelectRight`](HyperLook/src/HyperLook/Text.class#L674) | method | -- Move the cursor right. |
| [`SelectLeft`](HyperLook/src/HyperLook/Text.class#L678) | method | -- Move the cursor left. |
| [`ExecWordAction`](HyperLook/src/HyperLook/Text.class#L682) | method |  |
| [`selBegin`](HyperLook/src/HyperLook/Text.class#L693) | variable |  |
| [`SelectTrack`](HyperLook/src/HyperLook/Text.class#L694) | method |  |
| [`OnMouse`](HyperLook/src/HyperLook/Text.class#L709) | method |  |
| [`Clear`](HyperLook/src/HyperLook/Text.class#L749) | method | -- Clear the current selection. |
| [`InsertOptimized`](HyperLook/src/HyperLook/Text.class#L800) | method |  |
| [`Insert`](HyperLook/src/HyperLook/Text.class#L836) | method | str -- Insert a string in the text. |
| [`Copy`](HyperLook/src/HyperLook/Text.class#L864) | method |  |
| [`Cut`](HyperLook/src/HyperLook/Text.class#L865) | method |  |
| [`Paste`](HyperLook/src/HyperLook/Text.class#L866) | method | -- Paste text from the clipboard into the text. |
| [`ClipboardTextData`](HyperLook/src/HyperLook/Text.class#L873) | method |  |
| [`EditAutoIndentStr`](HyperLook/src/HyperLook/Text.class#L874) | method |  |
| [`EditAutoIndent`](HyperLook/src/HyperLook/Text.class#L893) | method | -- Indent the cursor according to the previous line. |
| [`OnAsciiUp`](HyperLook/src/HyperLook/Text.class#L898) | method |  |
| [`OnAscii$s10`](HyperLook/src/HyperLook/Text.class#L899) | variable |  |
| [`Action`](HyperLook/src/HyperLook/Text.class#L929) | variable |  |
| [`OnAscii`](HyperLook/src/HyperLook/Text.class#L968) | method |  |
| [`OnSize`](HyperLook/src/HyperLook/Text.class#L972) | method |  |
| [`FocusRank`](HyperLook/src/HyperLook/Text.class#L973) | method |  |
| [`AcceptFocus`](HyperLook/src/HyperLook/Text.class#L974) | method |  |
| [`RejectAscii`](HyperLook/src/HyperLook/Text.class#L983) | method |  |
| [`DefaultTabWidth`](HyperLook/src/HyperLook/Text.class#L991) | method | -- width Compute the width of a tab. |
| [`SetValue`](HyperLook/src/HyperLook/Text.class#L996) | method | string -- Set the value of the text. |
| [`SetValue$s11`](HyperLook/src/HyperLook/Text.class#L997) | variable |  |
| [`stringtype`](HyperLook/src/HyperLook/Text.class#L999) | method |  |
| [`arraytype`](HyperLook/src/HyperLook/Text.class#L1000) | method |  |
| [`nametype`](HyperLook/src/HyperLook/Text.class#L1001) | method |  |
| [`SetScroll`](HyperLook/src/HyperLook/Text.class#L1015) | method | bool -- Make the text scrollable or not. |
| [`SetAdjust`](HyperLook/src/HyperLook/Text.class#L1022) | method | name -- Change the adjustment of the text, /None, /Wrap, /Left, /Center, /Right. |
| [`FontChange`](HyperLook/src/HyperLook/Text.class#L1031) | method |  |
| [`SetTabWidth`](HyperLook/src/HyperLook/Text.class#L1038) | method | float -- Set the width of a tab. |
| [`SetEditable`](HyperLook/src/HyperLook/Text.class#L1046) | method | bool -- Make the text editable or not. |
| [`SetTransparent`](HyperLook/src/HyperLook/Text.class#L1060) | method | bool -- Make the text transparent or not. |
| [`SetBoxed`](HyperLook/src/HyperLook/Text.class#L1068) | method | bool -- Make the text boxed or not. |
| [`SetAutoIndent`](HyperLook/src/HyperLook/Text.class#L1076) | method | bool -- Make the text autoindented or not. |

<a id="class-classpiemenu"></a>
### ClassPieMenu

In [SimCity/Stacks/pie.ps:42](SimCity/Stacks/pie.ps#L42). Superclasses: ClassCanvas.

| Slot | Kind | Documentation |
|---|---|---|
| [`SaveBehind`](SimCity/Stacks/pie.ps#L46) | variable |  |
| [`Transparent`](SimCity/Stacks/pie.ps#L47) | variable |  |
| [`Mapped`](SimCity/Stacks/pie.ps#L48) | variable |  |
| [`Retained`](SimCity/Stacks/pie.ps#L49) | variable |  |
| [`BaseMenu?`](SimCity/Stacks/pie.ps#L53) | variable |  |
| [`SkipNextDamage?`](SimCity/Stacks/pie.ps#L54) | variable |  |
| [`Label`](SimCity/Stacks/pie.ps#L55) | variable |  |
| [`ItemList`](SimCity/Stacks/pie.ps#L56) | variable |  |
| [`ItemListValid?`](SimCity/Stacks/pie.ps#L57) | variable |  |
| [`Invoker`](SimCity/Stacks/pie.ps#L58) | variable |  |
| [`Border`](SimCity/Stacks/pie.ps#L59) | variable |  |
| [`Gap`](SimCity/Stacks/pie.ps#L60) | variable |  |
| [`Pad`](SimCity/Stacks/pie.ps#L61) | variable |  |
| [`InactiveRadius`](SimCity/Stacks/pie.ps#L62) | variable |  |
| [`RadiusMin`](SimCity/Stacks/pie.ps#L63) | variable |  |
| [`RadiusExtra`](SimCity/Stacks/pie.ps#L64) | variable |  |
| [`RadiusStep`](SimCity/Stacks/pie.ps#L65) | variable |  |
| [`Clockwise?`](SimCity/Stacks/pie.ps#L66) | variable |  |
| [`InitialAngle`](SimCity/Stacks/pie.ps#L67) | variable |  |
| [`Sliced?`](SimCity/Stacks/pie.ps#L68) | variable |  |
| [`Spiffy?`](SimCity/Stacks/pie.ps#L69) | variable |  |
| [`ThrowSec`](SimCity/Stacks/pie.ps#L70) | variable |  |
| [`TextFont`](SimCity/Stacks/pie.ps#L72) | variable |  |
| [`NewInit`](SimCity/Stacks/pie.ps#L78) | method |  |
| [`destroy`](SimCity/Stacks/pie.ps#L84) | method |  |
| [`label`](SimCity/Stacks/pie.ps#L91) | method |  |
| [`setlabel`](SimCity/Stacks/pie.ps#L95) | method |  |
| [`List`](SimCity/Stacks/pie.ps#L101) | method |  |
| [`Move`](SimCity/Stacks/pie.ps#L105) | method |  |
| [`Size`](SimCity/Stacks/pie.ps#L112) | method |  |
| [`Location`](SimCity/Stacks/pie.ps#L120) | method |  |
| [`ResolveReference`](SimCity/Stacks/pie.ps#L128) | method |  |
| [`setitemlist`](SimCity/Stacks/pie.ps#L134) | method |  |
| [`insertitem`](SimCity/Stacks/pie.ps#L147) | method |  |
| [`deleteitem`](SimCity/Stacks/pie.ps#L155) | method |  |
| [`replaceitem`](SimCity/Stacks/pie.ps#L162) | method |  |
| [`appenditem`](SimCity/Stacks/pie.ps#L170) | method |  |
| [`NewItem`](SimCity/Stacks/pie.ps#L184) | method |  |
| [`itemsize`](SimCity/Stacks/pie.ps#L201) | method |  |
| [`itembbox`](SimCity/Stacks/pie.ps#L208) | method |  |
| [`itemlocation`](SimCity/Stacks/pie.ps#L215) | method |  |
| [`itemlist`](SimCity/Stacks/pie.ps#L222) | method |  |
| [`itemcount`](SimCity/Stacks/pie.ps#L231) | method |  |
| [`item`](SimCity/Stacks/pie.ps#L235) | method |  |
| [`Item`](SimCity/Stacks/pie.ps#L255) | method |  |
| [`pointtoitem`](SimCity/Stacks/pie.ps#L259) | method |  |
| [`pointinitem?`](SimCity/Stacks/pie.ps#L266) | method |  |
| [`PointInItem?`](SimCity/Stacks/pie.ps#L271) | method |  |
| [`clockwise?`](SimCity/Stacks/pie.ps#L277) | method |  |
| [`setclockwise`](SimCity/Stacks/pie.ps#L281) | method |  |
| [`initialangle`](SimCity/Stacks/pie.ps#L286) | method |  |
| [`setinitialangle`](SimCity/Stacks/pie.ps#L290) | method |  |
| [`radiusmin`](SimCity/Stacks/pie.ps#L295) | method |  |
| [`setradiusmin`](SimCity/Stacks/pie.ps#L299) | method |  |
| [`inactiveradius`](SimCity/Stacks/pie.ps#L304) | method |  |
| [`setinactiveradius`](SimCity/Stacks/pie.ps#L308) | method |  |
| [`sliced?`](SimCity/Stacks/pie.ps#L313) | method |  |
| [`setsliced`](SimCity/Stacks/pie.ps#L317) | method |  |
| [`minsize`](SimCity/Stacks/pie.ps#L321) | method |  |
| [`validate`](SimCity/Stacks/pie.ps#L326) | method |  |
| [`Layout`](SimCity/Stacks/pie.ps#L340) | method |  |
| [`LayoutInit`](SimCity/Stacks/pie.ps#L349) | method |  |
| [`LayoutValidateItems`](SimCity/Stacks/pie.ps#L358) | method |  |
| [`LayoutItemRadius`](SimCity/Stacks/pie.ps#L410) | method |  |
| [`LayoutOuterRadius`](SimCity/Stacks/pie.ps#L442) | method |  |
| [`CalcRect`](SimCity/Stacks/pie.ps#L487) | method |  |
| [`NormalAngle`](SimCity/Stacks/pie.ps#L495) | method |  |
| [`PieGSave`](SimCity/Stacks/pie.ps#L506) | method |  |
| [`FixAll`](SimCity/Stacks/pie.ps#L513) | method |  |
| [`Paint`](SimCity/Stacks/pie.ps#L522) | method |  |
| [`PaintFrame`](SimCity/Stacks/pie.ps#L532) | method |  |
| [`PaintItems`](SimCity/Stacks/pie.ps#L543) | method |  |
| [`PaintCurrentValue`](SimCity/Stacks/pie.ps#L564) | method |  |
| [`PaintSlice`](SimCity/Stacks/pie.ps#L572) | method |  |
| [`path`](SimCity/Stacks/pie.ps#L597) | method |  |
| [`showat`](SimCity/Stacks/pie.ps#L603) | method |  |
| [`popup`](SimCity/Stacks/pie.ps#L613) | method |  |
| [`?Reveal`](SimCity/Stacks/pie.ps#L624) | method |  |
| [`Reveal`](SimCity/Stacks/pie.ps#L628) | method |  |
| [`ThrowPie`](SimCity/Stacks/pie.ps#L678) | method |  |
| [`popdown`](SimCity/Stacks/pie.ps#L743) | method |  |
| [`UnPaintValue`](SimCity/Stacks/pie.ps#L756) | method |  |
| [`PieStart`](SimCity/Stacks/pie.ps#L763) | method |  |
| [`PieMotion`](SimCity/Stacks/pie.ps#L767) | method |  |
| [`OverlayPreview`](SimCity/Stacks/pie.ps#L782) | method |  |
| [`PieStop`](SimCity/Stacks/pie.ps#L808) | method |  |
| [`PieCancel`](SimCity/Stacks/pie.ps#L816) | method |  |
| [`Overlay`](SimCity/Stacks/pie.ps#L820) | method |  |
| [`ClearOverlay`](SimCity/Stacks/pie.ps#L825) | method |  |
| [`Notifier`](SimCity/Stacks/pie.ps#L832) | method |  |
| [`Previewer`](SimCity/Stacks/pie.ps#L834) | method |  |
| [`NotifyItem`](SimCity/Stacks/pie.ps#L836) | method |  |
| [`PreviewItem`](SimCity/Stacks/pie.ps#L842) | method |  |
| [`SetCurrentValue`](SimCity/Stacks/pie.ps#L850) | method |  |
| [`submenu`](SimCity/Stacks/pie.ps#L865) | method |  |
| [`invoker`](SimCity/Stacks/pie.ps#L883) | method |  |
| [`setinvoker`](SimCity/Stacks/pie.ps#L887) | method |  |
| [`HandleObsoleteTarget`](SimCity/Stacks/pie.ps#L901) | method |  |
| [`eventmgr`](SimCity/Stacks/pie.ps#L908) | method |  |
| [`target`](SimCity/Stacks/pie.ps#L912) | method |  |
| [`DefaultTarget`](SimCity/Stacks/pie.ps#L918) | method |  |
| [`demo`](SimCity/Stacks/pie.ps#L930) | method |  |

<a id="class-classpiemenubag"></a>
### ClassPieMenuBag

In [SimCity/Stacks/pie.ps:1427](SimCity/Stacks/pie.ps#L1427). Superclasses: ClassBag.

| Slot | Kind | Documentation |
|---|---|---|
| [`PieMenuStart`](SimCity/Stacks/pie.ps#L1428) | method |  |
| [`PieMenuStop`](SimCity/Stacks/pie.ps#L1452) | method |  |

<a id="class-classpiemenucanvas"></a>
### ClassPieMenuCanvas

In [SimCity/Stacks/pie.ps:1364](SimCity/Stacks/pie.ps#L1364). Superclasses: ClassCanvas.

| Slot | Kind | Documentation |
|---|---|---|
| [`PieMenuable?`](SimCity/Stacks/pie.ps#L1365) | variable |  |
| [`PieMenu`](SimCity/Stacks/pie.ps#L1367) | variable |  |
| [`activate`](SimCity/Stacks/pie.ps#L1369) | method |  |
| [`deactivate`](SimCity/Stacks/pie.ps#L1376) | method |  |
| [`piemenuable?`](SimCity/Stacks/pie.ps#L1383) | method |  |
| [`setpiemenuable`](SimCity/Stacks/pie.ps#L1387) | method |  |
| [`PieMenuStart`](SimCity/Stacks/pie.ps#L1395) | method |  |
| [`PieMenuStop`](SimCity/Stacks/pie.ps#L1403) | method |  |
| [`InitPieMenu`](SimCity/Stacks/pie.ps#L1407) | method |  |
| [`piemenu`](SimCity/Stacks/pie.ps#L1411) | method |  |
| [`setpiemenu`](SimCity/Stacks/pie.ps#L1415) | method |  |

<a id="class-classpiemenuservice"></a>
### ClassPieMenuService

In [SimCity/Stacks/pie.ps:1031](SimCity/Stacks/pie.ps#L1031). Superclasses: ClassNotifyInterest.

| Slot | Kind | Documentation |
|---|---|---|
| [`PointName`](SimCity/Stacks/pie.ps#L1035) | variable |  |
| [`AdjustName`](SimCity/Stacks/pie.ps#L1036) | variable |  |
| [`MenuName`](SimCity/Stacks/pie.ps#L1037) | variable |  |
| [`NewInit`](SimCity/Stacks/pie.ps#L1043) | method |  |
| [`destroy`](SimCity/Stacks/pie.ps#L1060) | method |  |
| [`TriggerName`](SimCity/Stacks/pie.ps#L1066) | variable |  |
| [`CancelNotify`](SimCity/Stacks/pie.ps#L1074) | method |  |
| [`NullActionUnblock`](SimCity/Stacks/pie.ps#L1086) | method |  |
| [`MenuAction`](SimCity/Stacks/pie.ps#L1094) | variable |  |
| [`UpTransition`](SimCity/Stacks/pie.ps#L1099) | method |  |
| [`MotionName`](SimCity/Stacks/pie.ps#L1105) | variable |  |
| [`RevealName`](SimCity/Stacks/pie.ps#L1112) | variable |  |
| [`CreateDependents`](SimCity/Stacks/pie.ps#L1121) | method |  |
| [`ButtonDictDef`](SimCity/Stacks/pie.ps#L1144) | method |  |
| [`ActivateDependents`](SimCity/Stacks/pie.ps#L1151) | method |  |
| [`DeactivateDependents`](SimCity/Stacks/pie.ps#L1180) | method |  |
| [`Reveal`](SimCity/Stacks/pie.ps#L1187) | method |  |
| [`RevealNow`](SimCity/Stacks/pie.ps#L1192) | method |  |
| [`StartMenuTracking`](SimCity/Stacks/pie.ps#L1222) | method |  |
| [`PieTrack`](SimCity/Stacks/pie.ps#L1243) | method |  |
| [`ClickDown`](SimCity/Stacks/pie.ps#L1252) | method |  |
| [`CheckClick`](SimCity/Stacks/pie.ps#L1274) | method |  |
| [`ExecDone`](SimCity/Stacks/pie.ps#L1335) | method |  |

<a id="class-classpreviewpiemenu"></a>
### ClassPreviewPieMenu

In [SimCity/Stacks/pie.ps:957](SimCity/Stacks/pie.ps#L957). Superclasses: [ClassPieMenu](#class-classpiemenu) → ClassCanvas.

| Slot | Kind | Documentation |
|---|---|---|
| [`PreviewCanvas`](SimCity/Stacks/pie.ps#L958) | method |  |
| [`PreviewValue`](SimCity/Stacks/pie.ps#L967) | variable |  |
| [`ClearOverlay`](SimCity/Stacks/pie.ps#L969) | method |  |
| [`OverlayPreview`](SimCity/Stacks/pie.ps#L975) | method |  |

<a id="class-piemenu"></a>
### PieMenu

In [SimCity/Stacks/PieMenu.class:32](SimCity/Stacks/PieMenu.class#L32). Superclasses: [SimCityPanel](#class-simcitypanel) → [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. A TNT pie menu, popped up with the right button. Its items are in ItemList.

| Slot | Kind | Documentation |
|---|---|---|
| [`ItemList`](SimCity/Stacks/PieMenu.class#L37) | variable, saved, own | The menu: an array of (label), [(label) value], [(label) [items]] or [(label) [items] angle]. |
| [`InitialAngle`](SimCity/Stacks/PieMenu.class#L40) | variable, saved, own | The direction of the first item, in degrees: 90 is up. |
| [`ImageFormat`](SimCity/Stacks/PieMenu.class#L43) | variable, saved, own | A sprintf format turning a label into an image file name, or null for text labels only. SimCity's is (PICT.%.img). |
| [`Spiffy?`](SimCity/Stacks/PieMenu.class#L44) | variable, saved, own | True for the menu's 3D look. |
| [`PieFillColor`](SimCity/Stacks/PieMenu.class#L46) | variable, saved, own | The colour the pie is filled with. |
| [`PanelClass`](SimCity/Stacks/PieMenu.class#L48) | variable |  |
| [`NewArgs`](SimCity/Stacks/PieMenu.class#L49) | method |  |
| [`InitPanel`](SimCity/Stacks/PieMenu.class#L50) | method |  |
| [`Reshape`](SimCity/Stacks/PieMenu.class#L54) | method |  |
| [`Show`](SimCity/Stacks/PieMenu.class#L60) | method |  |
| [`Hide`](SimCity/Stacks/PieMenu.class#L61) | method |  |
| [`OnOpen`](SimCity/Stacks/PieMenu.class#L68) | method |  |
| [`OnClose`](SimCity/Stacks/PieMenu.class#L69) | method |  |
| [`Draw`](SimCity/Stacks/PieMenu.class#L70) | method |  |
| [`OnStackIconify`](SimCity/Stacks/PieMenu.class#L73) | method |  |
| [`OnStackDeIconify`](SimCity/Stacks/PieMenu.class#L74) | method |  |
| [`OffScreen?`](SimCity/Stacks/PieMenu.class#L75) | variable |  |
| [`OffScreen`](SimCity/Stacks/PieMenu.class#L76) | method |  |
| [`OnScreen`](SimCity/Stacks/PieMenu.class#L77) | method |  |
| [`Validate`](SimCity/Stacks/PieMenu.class#L82) | method |  |
| [`DisplayItem`](SimCity/Stacks/PieMenu.class#L92) | method | label -- displayitem The label, or the image ImageFormat names, if it loads. |
| [`MakePie`](SimCity/Stacks/PieMenu.class#L100) | method | items path angle -- pie A TNT pie menu, and its submenus, from items. |
| [`PieAction`](SimCity/Stacks/PieMenu.class#L138) | method |  |
| [`PiePreview`](SimCity/Stacks/PieMenu.class#L144) | method |  |
| [`Action`](SimCity/Stacks/PieMenu.class#L147) | method | value -- Sent when an item is chosen. |
| [`Preview`](SimCity/Stacks/PieMenu.class#L149) | method | path index\|null -- Sent when the mouse moves to another item. |
| [`Value2Str`](SimCity/Stacks/PieMenu.class#L155) | method | value -- string A value as PostScript text: 1, /name, (string), true. |
| [`ItemOutline`](SimCity/Stacks/PieMenu.class#L164) | method | -- string ItemList as an indented outline. |
| [`OutlineLines`](SimCity/Stacks/PieMenu.class#L168) | method | items indent -- line ... |
| [`SetItemOutline`](SimCity/Stacks/PieMenu.class#L190) | method | string -- Set ItemList from an outline, and build the menu again. |
| [`OutlineOK?`](SimCity/Stacks/PieMenu.class#L197) | method | string -- bool True if the outline can be read. |
| [`OutlineItems`](SimCity/Stacks/PieMenu.class#L199) | method | string -- items |
| [`Indent`](SimCity/Stacks/PieMenu.class#L208) | method | line -- n The line's indent: a space counts 1, a tab 4. |
| [`Trim`](SimCity/Stacks/PieMenu.class#L214) | method | string -- string |
| [`ReadLevel`](SimCity/Stacks/PieMenu.class#L223) | method | indent -- items The items at this indent, from LineNr on, with their submenus. |

<a id="class-simcity-stacks-sharedmodel"></a>
### SharedModel (SimCity)

In [SimCity/Stacks/SharedModel.class:7](SimCity/Stacks/SharedModel.class#L7). Superclasses: ClassCanvas.

| Slot | Kind | Documentation |
|---|---|---|
| [`NewObject`](SimCity/Stacks/SharedModel.class#L8) | method |  |
| [`NewInit`](SimCity/Stacks/SharedModel.class#L33) | method |  |
| [`Grabbed?`](SimCity/Stacks/SharedModel.class#L59) | variable |  |
| [`grab`](SimCity/Stacks/SharedModel.class#L60) | method |  |
| [`ungrab`](SimCity/Stacks/SharedModel.class#L72) | method |  |
| [`kick`](SimCity/Stacks/SharedModel.class#L75) | method |  |
| [`getimage`](SimCity/Stacks/SharedModel.class#L82) | method |  |
| [`putimage`](SimCity/Stacks/SharedModel.class#L83) | method |  |
| [`reset`](SimCity/Stacks/SharedModel.class#L92) | method |  |
| [`destroy`](SimCity/Stacks/SharedModel.class#L102) | method |  |
| [`mymodel`](SimCity/Stacks/SharedModel.class#L103) | method |  |
| [`update`](SimCity/Stacks/SharedModel.class#L104) | method |  |

<a id="class-simcity-stacks-sharedview"></a>
### SharedView (SimCity)

In [SimCity/Stacks/SharedView.class:7](SimCity/Stacks/SharedView.class#L7). Superclasses: [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`MyView`](SimCity/Stacks/SharedView.class#L8) | variable |  |
| [`Visible?`](SimCity/Stacks/SharedView.class#L9) | variable |  |
| [`Opened`](SimCity/Stacks/SharedView.class#L10) | variable |  |
| [`Width`](SimCity/Stacks/SharedView.class#L11) | variable |  |
| [`Height`](SimCity/Stacks/SharedView.class#L12) | variable |  |
| [`PanX`](SimCity/Stacks/SharedView.class#L13) | variable |  |
| [`PanY`](SimCity/Stacks/SharedView.class#L14) | variable |  |
| [`Mag`](SimCity/Stacks/SharedView.class#L15) | variable |  |
| [`ViewTransform`](SimCity/Stacks/SharedView.class#L16) | method |  |
| [`PaintView`](SimCity/Stacks/SharedView.class#L17) | method |  |
| [`UpdateModel`](SimCity/Stacks/SharedView.class#L31) | method |  |
| [`Draw`](SimCity/Stacks/SharedView.class#L32) | method |  |
| [`GenDraw`](SimCity/Stacks/SharedView.class#L33) | method |  |
| [`OnMouse`](SimCity/Stacks/SharedView.class#L66) | method |  |
| [`AddView`](SimCity/Stacks/SharedView.class#L67) | method |  |
| [`RemoveView`](SimCity/Stacks/SharedView.class#L87) | method |  |
| [`OnOpen`](SimCity/Stacks/SharedView.class#L94) | method |  |
| [`OnClose`](SimCity/Stacks/SharedView.class#L95) | method |  |

<a id="class-simcityeditorview"></a>
### SimCityEditorView

In [SimCity/Stacks/SimCityEditorView.class:11](SimCity/Stacks/SimCityEditorView.class#L11). Superclasses: [SharedView](#class-sharedview) → [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`MyView`](SimCity/Stacks/SimCityEditorView.class#L12) | variable |  |
| [`Model`](SimCity/Stacks/SimCityEditorView.class#L13) | variable |  |
| [`Pad`](SimCity/Stacks/SimCityEditorView.class#L14) | variable |  |
| [`Mag`](SimCity/Stacks/SimCityEditorView.class#L15) | variable |  |
| [`Rot`](SimCity/Stacks/SimCityEditorView.class#L16) | variable |  |
| [`CX0`](SimCity/Stacks/SimCityEditorView.class#L17) | variable |  |
| [`CY0`](SimCity/Stacks/SimCityEditorView.class#L18) | variable |  |
| [`CX1`](SimCity/Stacks/SimCityEditorView.class#L19) | variable |  |
| [`CY1`](SimCity/Stacks/SimCityEditorView.class#L20) | variable |  |
| [`PanDX`](SimCity/Stacks/SimCityEditorView.class#L21) | variable |  |
| [`PanDY`](SimCity/Stacks/SimCityEditorView.class#L22) | variable |  |
| [`PanAhead`](SimCity/Stacks/SimCityEditorView.class#L23) | variable |  |
| [`LastPanX`](SimCity/Stacks/SimCityEditorView.class#L24) | variable |  |
| [`LastPanY`](SimCity/Stacks/SimCityEditorView.class#L25) | variable |  |
| [`DynaPanning?`](SimCity/Stacks/SimCityEditorView.class#L26) | variable |  |
| [`PanSpeedThreshold`](SimCity/Stacks/SimCityEditorView.class#L27) | variable |  |
| [`SkidSpeed`](SimCity/Stacks/SimCityEditorView.class#L28) | variable |  |
| [`MaxPanSpeed`](SimCity/Stacks/SimCityEditorView.class#L29) | variable |  |
| [`Quaking?`](SimCity/Stacks/SimCityEditorView.class#L30) | variable |  |
| [`QuakeScale`](SimCity/Stacks/SimCityEditorView.class#L31) | variable |  |
| [`ToolX`](SimCity/Stacks/SimCityEditorView.class#L32) | variable |  |
| [`ToolY`](SimCity/Stacks/SimCityEditorView.class#L33) | variable |  |
| [`ToolW`](SimCity/Stacks/SimCityEditorView.class#L34) | variable |  |
| [`ToolH`](SimCity/Stacks/SimCityEditorView.class#L35) | variable |  |
| [`ToolXOffset`](SimCity/Stacks/SimCityEditorView.class#L36) | variable |  |
| [`ToolYOffset`](SimCity/Stacks/SimCityEditorView.class#L37) | variable |  |
| [`ToolMsg`](SimCity/Stacks/SimCityEditorView.class#L38) | variable |  |
| [`WandState`](SimCity/Stacks/SimCityEditorView.class#L39) | variable |  |
| [`Constrained?`](SimCity/Stacks/SimCityEditorView.class#L40) | variable |  |
| [`KeyConstrained?`](SimCity/Stacks/SimCityEditorView.class#L41) | variable |  |
| [`AutoDX`](SimCity/Stacks/SimCityEditorView.class#L42) | variable |  |
| [`AutoDY`](SimCity/Stacks/SimCityEditorView.class#L43) | variable |  |
| [`AutoPad`](SimCity/Stacks/SimCityEditorView.class#L44) | variable |  |
| [`AutoScrollSpeed`](SimCity/Stacks/SimCityEditorView.class#L45) | variable |  |
| [`ConnectModel`](SimCity/Stacks/SimCityEditorView.class#L46) | method |  |
| [`destroy`](SimCity/Stacks/SimCityEditorView.class#L59) | method |  |
| [`MapModel`](SimCity/Stacks/SimCityEditorView.class#L60) | method |  |
| [`ChangeMagnification`](SimCity/Stacks/SimCityEditorView.class#L65) | method |  |
| [`SetMagnification`](SimCity/Stacks/SimCityEditorView.class#L66) | method |  |
| [`SetRotation`](SimCity/Stacks/SimCityEditorView.class#L67) | method |  |
| [`OnOpen`](SimCity/Stacks/SimCityEditorView.class#L68) | method |  |
| [`OnClose`](SimCity/Stacks/SimCityEditorView.class#L69) | method |  |
| [`OnSize`](SimCity/Stacks/SimCityEditorView.class#L70) | method |  |
| [`ViewTransform`](SimCity/Stacks/SimCityEditorView.class#L71) | method |  |
| [`TileTransform`](SimCity/Stacks/SimCityEditorView.class#L77) | method |  |
| [`Draw`](SimCity/Stacks/SimCityEditorView.class#L78) | method |  |
| [`UpdateModel`](SimCity/Stacks/SimCityEditorView.class#L84) | method |  |
| [`PaintView`](SimCity/Stacks/SimCityEditorView.class#L85) | method |  |
| [`ClipChanged`](SimCity/Stacks/SimCityEditorView.class#L114) | method |  |
| [`LastPanTime`](SimCity/Stacks/SimCityEditorView.class#L148) | method |  |
| [`DynaPan`](SimCity/Stacks/SimCityEditorView.class#L149) | method |  |
| [`BigPad`](SimCity/Stacks/SimCityEditorView.class#L155) | method |  |
| [`SmallPad`](SimCity/Stacks/SimCityEditorView.class#L156) | method |  |
| [`Boing`](SimCity/Stacks/SimCityEditorView.class#L157) | method |  |
| [`Skid`](SimCity/Stacks/SimCityEditorView.class#L158) | method |  |
| [`PanTo`](SimCity/Stacks/SimCityEditorView.class#L159) | method |  |
| [`RPanTo`](SimCity/Stacks/SimCityEditorView.class#L171) | method |  |
| [`SetPanSpeed`](SimCity/Stacks/SimCityEditorView.class#L172) | method |  |
| [`PanPush`](SimCity/Stacks/SimCityEditorView.class#L180) | method |  |
| [`PanStop`](SimCity/Stacks/SimCityEditorView.class#L181) | method |  |
| [`SetQuaking`](SimCity/Stacks/SimCityEditorView.class#L182) | method |  |
| [`SetQuakeScale`](SimCity/Stacks/SimCityEditorView.class#L183) | method |  |
| [`OnMouse`](SimCity/Stacks/SimCityEditorView.class#L184) | method |  |
| [`MouseDrag`](SimCity/Stacks/SimCityEditorView.class#L185) | method |  |
| [`DoInertia?`](SimCity/Stacks/SimCityEditorView.class#L186) | variable |  |
| [`DoDragInertia`](SimCity/Stacks/SimCityEditorView.class#L187) | method |  |
| [`DoDrag`](SimCity/Stacks/SimCityEditorView.class#L188) | method |  |
| [`MyDoDrag`](SimCity/Stacks/SimCityEditorView.class#L189) | method |  |
| [`SizeTool`](SimCity/Stacks/SimCityEditorView.class#L209) | method |  |
| [`ToolSize`](SimCity/Stacks/SimCityEditorView.class#L210) | method |  |
| [`MoveTool`](SimCity/Stacks/SimCityEditorView.class#L211) | method |  |
| [`ToolLocation`](SimCity/Stacks/SimCityEditorView.class#L212) | method |  |
| [`SetConstrained`](SimCity/Stacks/SimCityEditorView.class#L213) | method |  |
| [`JustSetWandStateToo`](SimCity/Stacks/SimCityEditorView.class#L214) | method |  |
| [`MouseTool`](SimCity/Stacks/SimCityEditorView.class#L222) | method |  |

<a id="class-simcityfundslider"></a>
### SimCityFundSlider

In [SimCity/Stacks/SimCityFundSlider.class:7](SimCity/Stacks/SimCityFundSlider.class#L7). Superclasses: [SimCityPanel](#class-simcitypanel) → [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`Max`](SimCity/Stacks/SimCityFundSlider.class#L8) | variable, saved, own |  |
| [`Value`](SimCity/Stacks/SimCityFundSlider.class#L9) | variable |  |
| [`InitPanel`](SimCity/Stacks/SimCityFundSlider.class#L10) | method |  |
| [`NumFieldNotify`](SimCity/Stacks/SimCityFundSlider.class#L35) | method |  |
| [`SliderNotify`](SimCity/Stacks/SimCityFundSlider.class#L36) | method |  |
| [`SliderPreview`](SimCity/Stacks/SimCityFundSlider.class#L40) | method |  |
| [`DoAction`](SimCity/Stacks/SimCityFundSlider.class#L44) | method |  |
| [`DoPreview`](SimCity/Stacks/SimCityFundSlider.class#L51) | method |  |
| [`GetValue`](SimCity/Stacks/SimCityFundSlider.class#L58) | method |  |
| [`SetValue`](SimCity/Stacks/SimCityFundSlider.class#L59) | method |  |
| [`SetMax`](SimCity/Stacks/SimCityFundSlider.class#L65) | method |  |
| [`SetSlider`](SimCity/Stacks/SimCityFundSlider.class#L71) | method |  |
| [`EnforceSize`](SimCity/Stacks/SimCityFundSlider.class#L75) | method |  |
| [`Validate`](SimCity/Stacks/SimCityFundSlider.class#L76) | method |  |
| [`Action`](SimCity/Stacks/SimCityFundSlider.class#L95) | method |  |
| [`Preview`](SimCity/Stacks/SimCityFundSlider.class#L96) | method |  |

<a id="class-simcitymapview"></a>
### SimCityMapView

In [SimCity/Stacks/SimCityMapView.class:7](SimCity/Stacks/SimCityMapView.class#L7). Superclasses: [SharedView](#class-sharedview) → [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`MyView`](SimCity/Stacks/SimCityMapView.class#L8) | variable |  |
| [`Model`](SimCity/Stacks/SimCityMapView.class#L9) | variable |  |
| [`ConnectModel`](SimCity/Stacks/SimCityMapView.class#L10) | method |  |
| [`destroy`](SimCity/Stacks/SimCityMapView.class#L11) | method |  |
| [`EditorModel`](SimCity/Stacks/SimCityMapView.class#L12) | method |  |
| [`OnOpen`](SimCity/Stacks/SimCityMapView.class#L17) | method |  |
| [`Draw`](SimCity/Stacks/SimCityMapView.class#L18) | method |  |
| [`UpdateModel`](SimCity/Stacks/SimCityMapView.class#L23) | method |  |
| [`PaintView`](SimCity/Stacks/SimCityMapView.class#L24) | method |  |
| [`ViewTransform`](SimCity/Stacks/SimCityMapView.class#L44) | method |  |
| [`TileTransform`](SimCity/Stacks/SimCityMapView.class#L45) | method |  |
| [`DoInertia?`](SimCity/Stacks/SimCityMapView.class#L46) | variable |  |
| [`OnMouse`](SimCity/Stacks/SimCityMapView.class#L47) | method |  |
| [`FreezeAll`](SimCity/Stacks/SimCityMapView.class#L48) | method |  |
| [`MouseDrag`](SimCity/Stacks/SimCityMapView.class#L51) | method |  |

<a id="class-simcitymenubutton"></a>
### SimCityMenuButton

In [SimCity/Stacks/SimCityMenuButton.class:7](SimCity/Stacks/SimCityMenuButton.class#L7). Superclasses: [SimCityPanel](#class-simcitypanel) → [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`Label`](SimCity/Stacks/SimCityMenuButton.class#L8) | variable |  |
| [`FillColor`](SimCity/Stacks/SimCityMenuButton.class#L9) | variable |  |
| [`Abbreviated?`](SimCity/Stacks/SimCityMenuButton.class#L10) | variable |  |
| [`ItemList`](SimCity/Stacks/SimCityMenuButton.class#L11) | variable |  |
| [`ChoiceMode`](SimCity/Stacks/SimCityMenuButton.class#L12) | variable |  |
| [`Pinnable?`](SimCity/Stacks/SimCityMenuButton.class#L13) | variable |  |
| [`MenuDefault`](SimCity/Stacks/SimCityMenuButton.class#L14) | variable, saved, own |  |
| [`InitPanel`](SimCity/Stacks/SimCityMenuButton.class#L15) | method |  |
| [`EnforceSize`](SimCity/Stacks/SimCityMenuButton.class#L48) | method |  |
| [`Validate`](SimCity/Stacks/SimCityMenuButton.class#L49) | method |  |
| [`O?`](SimCity/Stacks/SimCityMenuButton.class#L82) | variable |  |
| [`OnClose`](SimCity/Stacks/SimCityMenuButton.class#L83) | method |  |
| [`OnOpen`](SimCity/Stacks/SimCityMenuButton.class#L87) | method |  |
| [`SelectedValue`](SimCity/Stacks/SimCityMenuButton.class#L93) | method |  |
| [`GetVal`](SimCity/Stacks/SimCityMenuButton.class#L102) | method |  |
| [`SetVal`](SimCity/Stacks/SimCityMenuButton.class#L114) | method |  |
| [`ButtonNotify`](SimCity/Stacks/SimCityMenuButton.class#L130) | method |  |
| [`Action`](SimCity/Stacks/SimCityMenuButton.class#L139) | method |  |

<a id="class-simcitypanel"></a>
### SimCityPanel

In [SimCity/Stacks/SimCityPanel.class:7](SimCity/Stacks/SimCityPanel.class#L7). Superclasses: [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`Matrix`](SimCity/Stacks/SimCityPanel.class#L8) | variable |  |
| [`Width`](SimCity/Stacks/SimCityPanel.class#L9) | variable |  |
| [`Height`](SimCity/Stacks/SimCityPanel.class#L10) | variable |  |
| [`Visible?`](SimCity/Stacks/SimCityPanel.class#L11) | variable |  |
| [`Valid?`](SimCity/Stacks/SimCityPanel.class#L12) | variable |  |
| [`Cursor`](SimCity/Stacks/SimCityPanel.class#L13) | variable, saved, own |  |
| [`NeedsUpdate?`](SimCity/Stacks/SimCityPanel.class#L14) | variable |  |
| [`Reshape`](SimCity/Stacks/SimCityPanel.class#L15) | method |  |
| [`OnSize`](SimCity/Stacks/SimCityPanel.class#L21) | method |  |
| [`EnforceSize`](SimCity/Stacks/SimCityPanel.class#L28) | method |  |
| [`Show`](SimCity/Stacks/SimCityPanel.class#L29) | method |  |
| [`Hide`](SimCity/Stacks/SimCityPanel.class#L30) | method |  |
| [`OnOpen`](SimCity/Stacks/SimCityPanel.class#L37) | method |  |
| [`OnClose`](SimCity/Stacks/SimCityPanel.class#L38) | method |  |
| [`Activate`](SimCity/Stacks/SimCityPanel.class#L39) | method |  |
| [`DeActivate`](SimCity/Stacks/SimCityPanel.class#L50) | method |  |
| [`ToFront`](SimCity/Stacks/SimCityPanel.class#L51) | method |  |
| [`ToBack`](SimCity/Stacks/SimCityPanel.class#L52) | method |  |
| [`Iconized?`](SimCity/Stacks/SimCityPanel.class#L53) | method |  |
| [`StackCanvas`](SimCity/Stacks/SimCityPanel.class#L54) | method |  |
| [`Update`](SimCity/Stacks/SimCityPanel.class#L55) | method |  |
| [`Draw`](SimCity/Stacks/SimCityPanel.class#L64) | method |  |
| [`OnUpdate`](SimCity/Stacks/SimCityPanel.class#L72) | method |  |
| [`OnStackIconify`](SimCity/Stacks/SimCityPanel.class#L73) | method |  |
| [`OnStackDeIconify`](SimCity/Stacks/SimCityPanel.class#L74) | method |  |
| [`OffScreen?`](SimCity/Stacks/SimCityPanel.class#L75) | variable |  |
| [`OffScreen`](SimCity/Stacks/SimCityPanel.class#L76) | method |  |
| [`OnScreen`](SimCity/Stacks/SimCityPanel.class#L83) | method |  |
| [`NewPanel`](SimCity/Stacks/SimCityPanel.class#L89) | method |  |
| [`PanelClass`](SimCity/Stacks/SimCityPanel.class#L90) | variable |  |
| [`FindPanelClass`](SimCity/Stacks/SimCityPanel.class#L91) | method |  |
| [`NewArgs`](SimCity/Stacks/SimCityPanel.class#L92) | method |  |
| [`ColorMap`](SimCity/Stacks/SimCityPanel.class#L93) | method |  |
| [`?Validate`](SimCity/Stacks/SimCityPanel.class#L94) | method |  |
| [`Invalidate`](SimCity/Stacks/SimCityPanel.class#L95) | method |  |
| [`ValidatePanel`](SimCity/Stacks/SimCityPanel.class#L96) | method |  |
| [`Validate`](SimCity/Stacks/SimCityPanel.class#L104) | method |  |
| [`MyPanel`](SimCity/Stacks/SimCityPanel.class#L106) | method |  |
| [`InitPanel`](SimCity/Stacks/SimCityPanel.class#L110) | method |  |
| [`destroy`](SimCity/Stacks/SimCityPanel.class#L114) | method |  |

<a id="class-simcitypiemenu"></a>
### SimCityPieMenu

In [SimCity/Stacks/SimCityPieMenu.class:7](SimCity/Stacks/SimCityPieMenu.class#L7). Superclasses: [SimCityPanel](#class-simcitypanel) → [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`Reshape`](SimCity/Stacks/SimCityPieMenu.class#L8) | method |  |
| [`Show`](SimCity/Stacks/SimCityPieMenu.class#L14) | method |  |
| [`Hide`](SimCity/Stacks/SimCityPieMenu.class#L15) | method |  |
| [`OnOpen`](SimCity/Stacks/SimCityPieMenu.class#L22) | method |  |
| [`OnClose`](SimCity/Stacks/SimCityPieMenu.class#L23) | method |  |
| [`Draw`](SimCity/Stacks/SimCityPieMenu.class#L24) | method |  |
| [`OnStackIconify`](SimCity/Stacks/SimCityPieMenu.class#L27) | method |  |
| [`OnStackDeIconify`](SimCity/Stacks/SimCityPieMenu.class#L28) | method |  |
| [`OffScreen?`](SimCity/Stacks/SimCityPieMenu.class#L29) | variable |  |
| [`OffScreen`](SimCity/Stacks/SimCityPieMenu.class#L30) | method |  |
| [`OnScreen`](SimCity/Stacks/SimCityPieMenu.class#L31) | method |  |
| [`PanelClass`](SimCity/Stacks/SimCityPieMenu.class#L32) | variable |  |
| [`NewArgs`](SimCity/Stacks/SimCityPieMenu.class#L33) | method |  |
| [`Validate`](SimCity/Stacks/SimCityPieMenu.class#L34) | method |  |
| [`LI`](SimCity/Stacks/SimCityPieMenu.class#L35) | method |  |
| [`InitPanel`](SimCity/Stacks/SimCityPieMenu.class#L36) | method |  |
| [`MenuSetWand`](SimCity/Stacks/SimCityPieMenu.class#L96) | method |  |

<a id="class-simcitypushbutton"></a>
### SimCityPushButton

In [SimCity/Stacks/SimCityPushButton.class:7](SimCity/Stacks/SimCityPushButton.class#L7). Superclasses: [SimCityPanel](#class-simcitypanel) → [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`ItemList`](SimCity/Stacks/SimCityPushButton.class#L8) | variable |  |
| [`InitPanel`](SimCity/Stacks/SimCityPushButton.class#L9) | method |  |
| [`EnforceSize`](SimCity/Stacks/SimCityPushButton.class#L16) | method |  |
| [`Validate`](SimCity/Stacks/SimCityPushButton.class#L17) | method |  |
| [`SelectedButton`](SimCity/Stacks/SimCityPushButton.class#L33) | method |  |
| [`ButtonsNotify`](SimCity/Stacks/SimCityPushButton.class#L34) | method |  |
| [`Action`](SimCity/Stacks/SimCityPushButton.class#L41) | method |  |

<a id="class-simcitysettings"></a>
### SimCitySettings

In [SimCity/Stacks/SimCitySettings.class:7](SimCity/Stacks/SimCitySettings.class#L7). Superclasses: [SimCityPanel](#class-simcitypanel) → [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`FillColor`](SimCity/Stacks/SimCitySettings.class#L8) | variable |  |
| [`ChoiceMode`](SimCity/Stacks/SimCitySettings.class#L9) | variable |  |
| [`ItemList`](SimCity/Stacks/SimCitySettings.class#L10) | variable |  |
| [`Value`](SimCity/Stacks/SimCitySettings.class#L11) | variable |  |
| [`LayoutParameters`](SimCity/Stacks/SimCitySettings.class#L12) | variable |  |
| [`Justification`](SimCity/Stacks/SimCitySettings.class#L13) | variable |  |
| [`InitPanel`](SimCity/Stacks/SimCitySettings.class#L14) | method |  |
| [`EnforceSize`](SimCity/Stacks/SimCitySettings.class#L21) | method |  |
| [`Validate`](SimCity/Stacks/SimCitySettings.class#L22) | method |  |
| [`SelectedItems`](SimCity/Stacks/SimCitySettings.class#L50) | method |  |
| [`GetVal`](SimCity/Stacks/SimCitySettings.class#L51) | method |  |
| [`SetVal`](SimCity/Stacks/SimCitySettings.class#L63) | method |  |
| [`SetValue`](SimCity/Stacks/SimCitySettings.class#L79) | method |  |
| [`SettingsNotify`](SimCity/Stacks/SimCitySettings.class#L80) | method |  |
| [`Action`](SimCity/Stacks/SimCitySettings.class#L86) | method |  |

<a id="class-simcitysim"></a>
### SimCitySim

In [SimCity/Stacks/SimCitySim.class:7](SimCity/Stacks/SimCitySim.class#L7). Superclasses: ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`destroy`](SimCity/Stacks/SimCitySim.class#L8) | method |  |
| [`Editors`](SimCity/Stacks/SimCitySim.class#L13) | variable |  |
| [`addeditor`](SimCity/Stacks/SimCitySim.class#L14) | method |  |
| [`Maps`](SimCity/Stacks/SimCitySim.class#L18) | variable |  |
| [`addmap`](SimCity/Stacks/SimCitySim.class#L19) | method |  |

<a id="class-simcitytextfield"></a>
### SimCityTextField

In [SimCity/Stacks/SimCityTextField.class:7](SimCity/Stacks/SimCityTextField.class#L7). Superclasses: [SimCityPanel](#class-simcitypanel) → [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`FillColor`](SimCity/Stacks/SimCityTextField.class#L8) | variable |  |
| [`Value`](SimCity/Stacks/SimCityTextField.class#L9) | variable |  |
| [`PanelClass`](SimCity/Stacks/SimCityTextField.class#L10) | variable |  |
| [`NewArgs`](SimCity/Stacks/SimCityTextField.class#L11) | method |  |
| [`Validate`](SimCity/Stacks/SimCityTextField.class#L12) | method |  |
| [`EnforceSize`](SimCity/Stacks/SimCityTextField.class#L23) | method |  |
| [`InitPanel`](SimCity/Stacks/SimCityTextField.class#L24) | method |  |
| [`TextFieldNotify`](SimCity/Stacks/SimCityTextField.class#L33) | method |  |
| [`TextFieldPreview`](SimCity/Stacks/SimCityTextField.class#L40) | method |  |
| [`Val`](SimCity/Stacks/SimCityTextField.class#L41) | method |  |
| [`SetValue`](SimCity/Stacks/SimCityTextField.class#L42) | method |  |
| [`Action`](SimCity/Stacks/SimCityTextField.class#L43) | method |  |

<a id="class-simtntpanel"></a>
### SimTNTPanel

In [SimCity/Stacks/SimTNTPanel.class:7](SimCity/Stacks/SimTNTPanel.class#L7). Superclasses: ClassPanel.

| Slot | Kind | Documentation |
|---|---|---|
| [`FocusNoticeable?`](SimCity/Stacks/SimTNTPanel.class#L8) | variable |  |
| [`FocusForwardable?`](SimCity/Stacks/SimTNTPanel.class#L9) | variable |  |
| [`Numb?`](SimCity/Stacks/SimTNTPanel.class#L10) | method |  |
| [`TrackStart`](SimCity/Stacks/SimTNTPanel.class#L14) | method |  |
| [`MenuStart`](SimCity/Stacks/SimTNTPanel.class#L15) | method |  |

<a id="class-simtntpiecanvas"></a>
### SimTNTPieCanvas

In [SimCity/Stacks/SimTNTPieCanvas.class:4](SimCity/Stacks/SimTNTPieCanvas.class#L4). Superclasses: [ClassPieMenuCanvas](#class-classpiemenucanvas) → ClassCanvas.

<a id="class-simtntscrolllist"></a>
### SimTNTScrollList

In [SimCity/Stacks/SimTNTScrollList.class:7](SimCity/Stacks/SimTNTScrollList.class#L7). Superclasses: ClassScrollList.

| Slot | Kind | Documentation |
|---|---|---|
| [`Numb?`](SimCity/Stacks/SimTNTScrollList.class#L8) | method |  |
| [`TrackStart`](SimCity/Stacks/SimTNTScrollList.class#L12) | method |  |
| [`MenuStart`](SimCity/Stacks/SimTNTScrollList.class#L13) | method |  |

<a id="class-simtnttextfield"></a>
### SimTNTTextField

In [SimCity/Stacks/SimTNTTextField.class:7](SimCity/Stacks/SimTNTTextField.class#L7). Superclasses: ClassTextField.

| Slot | Kind | Documentation |
|---|---|---|
| [`Numb?`](SimCity/Stacks/SimTNTTextField.class#L8) | method |  |
| [`TrackStart`](SimCity/Stacks/SimTNTTextField.class#L12) | method |  |
| [`SelectionStart`](SimCity/Stacks/SimTNTTextField.class#L13) | method |  |
| [`KeyStart`](SimCity/Stacks/SimTNTTextField.class#L21) | method |  |

<a id="class-simtntvscrollbar"></a>
### SimTNTVScrollbar

In [SimCity/Stacks/SimTNTVScrollbar.class:7](SimCity/Stacks/SimTNTVScrollbar.class#L7). Superclasses: ClassVScrollbar.

| Slot | Kind | Documentation |
|---|---|---|
| [`Numb?`](SimCity/Stacks/SimTNTVScrollbar.class#L8) | method |  |
| [`TrackStart`](SimCity/Stacks/SimTNTVScrollbar.class#L12) | method |  |
| [`MenuStart`](SimCity/Stacks/SimTNTVScrollbar.class#L13) | method |  |

<a id="class-cam"></a>
### CAM

In [demos/CAM/CAM.class:2](demos/CAM/CAM.class#L2). Superclasses: ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`NewInit`](demos/CAM/CAM.class#L3) | method |  |
| [`past`](demos/CAM/CAM.class#L9) | method |  |
| [`setpast`](demos/CAM/CAM.class#L13) | method |  |
| [`future`](demos/CAM/CAM.class#L18) | method |  |
| [`setfuture`](demos/CAM/CAM.class#L22) | method |  |

<a id="class-camview"></a>
### CAMView

In [demos/CAM/CAMView.class:1](demos/CAM/CAMView.class#L1). Superclasses: [SharedView](#class-sharedview) → [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`Width`](demos/CAM/CAMView.class#L2) | variable |  |
| [`Height`](demos/CAM/CAMView.class#L3) | variable |  |
| [`MyView`](demos/CAM/CAMView.class#L5) | variable |  |
| [`ConnectModel`](demos/CAM/CAMView.class#L7) | method |  |
| [`OnOpen`](demos/CAM/CAMView.class#L12) | method |  |
| [`ModelCanvas`](demos/CAM/CAMView.class#L17) | method |  |
| [`Updates`](demos/CAM/CAMView.class#L26) | variable |  |
| [`UpdateModel`](demos/CAM/CAMView.class#L28) | method |  |
| [`Button`](demos/CAM/CAMView.class#L35) | variable |  |
| [`X0`](demos/CAM/CAMView.class#L37) | variable |  |
| [`Y0`](demos/CAM/CAMView.class#L37) | variable |  |
| [`OnAdjust`](demos/CAM/CAMView.class#L39) | method |  |
| [`OnMouse`](demos/CAM/CAMView.class#L41) | method |  |
| [`DoMouse`](demos/CAM/CAMView.class#L57) | method |  |
| [`PaintOnModel`](demos/CAM/CAMView.class#L77) | method |  |
| [`PasteDrawing`](demos/CAM/CAMView.class#L90) | method |  |
| [`ClipboardDrawingData`](demos/CAM/CAMView.class#L94) | method |  |
| [`GenDraw`](demos/CAM/CAMView.class#L105) | method |  |

<a id="class-clock"></a>
### Clock

In [demos/HyperLook-Clocks/Clock.class:1](demos/HyperLook-Clocks/Clock.class#L1). Superclasses: [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`Matrix`](demos/HyperLook-Clocks/Clock.class#L2) | variable |  |
| [`Width`](demos/HyperLook-Clocks/Clock.class#L3) | variable |  |
| [`Height`](demos/HyperLook-Clocks/Clock.class#L4) | variable |  |
| [`Visible?`](demos/HyperLook-Clocks/Clock.class#L5) | variable |  |
| [`Timer`](demos/HyperLook-Clocks/Clock.class#L6) | variable |  |
| [`Min`](demos/HyperLook-Clocks/Clock.class#L7) | variable |  |
| [`Hour`](demos/HyperLook-Clocks/Clock.class#L8) | variable |  |
| [`FaceDrawing`](demos/HyperLook-Clocks/Clock.class#L9) | variable, saved |  |
| [`HourHandDrawing`](demos/HyperLook-Clocks/Clock.class#L10) | variable, saved |  |
| [`MinuteHandDrawing`](demos/HyperLook-Clocks/Clock.class#L11) | variable, saved |  |
| [`HelpText`](demos/HyperLook-Clocks/Clock.class#L13) | method |  |
| [`Path`](demos/HyperLook-Clocks/Clock.class#L21) | method |  |
| [`StrokeWidth`](demos/HyperLook-Clocks/Clock.class#L39) | method |  |
| [`ArmLen`](demos/HyperLook-Clocks/Clock.class#L43) | method |  |
| [`Draw`](demos/HyperLook-Clocks/Clock.class#L47) | method |  |
| [`Tick`](demos/HyperLook-Clocks/Clock.class#L93) | method |  |
| [`OnOpen`](demos/HyperLook-Clocks/Clock.class#L99) | method |  |
| [`OnClose`](demos/HyperLook-Clocks/Clock.class#L104) | method |  |
| [`OnMouse`](demos/HyperLook-Clocks/Clock.class#L109) | method |  |
| [`OnProps`](demos/HyperLook-Clocks/Clock.class#L113) | method |  |

<a id="class-happy"></a>
### Happy

In [demos/Happy/Happy.class:21](demos/Happy/Happy.class#L21). Superclasses: [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the happy face class, implementing an anthropomorphic circle with an adjustable smile.

| Slot | Kind | Documentation |
|---|---|---|
| [`ClassHelpText`](demos/Happy/Happy.class#L35) | method |  |
| [`Visible?`](demos/Happy/Happy.class#L44) | variable |  |
| [`Width`](demos/Happy/Happy.class#L47) | variable |  |
| [`Height`](demos/Happy/Happy.class#L48) | variable |  |
| [`Matrix`](demos/Happy/Happy.class#L51) | variable |  |
| [`FillColor`](demos/Happy/Happy.class#L54) | variable |  |
| [`EyeVertical`](demos/Happy/Happy.class#L62) | variable | The vertical position of the eyes, as a fraction of the height from the bottom. |
| [`EyeHorizontal`](demos/Happy/Happy.class#L66) | variable | The horizontal position of the eyes, as a fraction of the Width from the edge. |
| [`EyeRadius`](demos/Happy/Happy.class#L70) | variable | The eye radius, in the unit coordinate system scaled by Width and Height. |
| [`MouthVertical`](demos/Happy/Happy.class#L74) | variable | The vertical position of the mouth, as a fraction of the Height from the bottom. |
| [`MouthRadius`](demos/Happy/Happy.class#L78) | variable | The width of the mouth, as a fraction of the Width of the face. |
| [`Changed?`](demos/Happy/Happy.class#L81) | variable | True if the smile value has been changed. |
| [`Value`](demos/Happy/Happy.class#L89) | variable | The smile value, ranging from -1 to 1: positive is happy, negative is sad, zero is neutral. |
| [`EyeColor`](demos/Happy/Happy.class#L97) | variable, saved, own | The color of the eyes. |
| [`SetValue`](demos/Happy/Happy.class#L111) | method | number -- Set the mood and redraw the face, if visible. The number should range from -1 to 1. If the number is positive, the face is happy. If it's negative, t… |
| [`Draw`](demos/Happy/Happy.class#L118) | method | -- Draw the happy face. |
| [`OnMouse`](demos/Happy/Happy.class#L172) | method | -- Respond to a mouse click by copying a drawing of the happy face onto the clipboard! |

<a id="class-demos-cam-sharedmodel"></a>
### SharedModel (demos)

In [demos/CAM/SharedModel.class:6](demos/CAM/SharedModel.class#L6). Superclasses: ClassCanvas.

| Slot | Kind | Documentation |
|---|---|---|
| [`NewObject`](demos/CAM/SharedModel.class#L8) | method |  |
| [`NewInit`](demos/CAM/SharedModel.class#L49) | method |  |
| [`Grabbed?`](demos/CAM/SharedModel.class#L82) | variable |  |
| [`grab`](demos/CAM/SharedModel.class#L84) | method |  |
| [`ungrab`](demos/CAM/SharedModel.class#L103) | method |  |
| [`kick`](demos/CAM/SharedModel.class#L113) | method |  |
| [`getimage`](demos/CAM/SharedModel.class#L120) | method |  |
| [`putimage`](demos/CAM/SharedModel.class#L127) | method |  |
| [`reset`](demos/CAM/SharedModel.class#L138) | method |  |
| [`destroy`](demos/CAM/SharedModel.class#L148) | method |  |
| [`mymodel`](demos/CAM/SharedModel.class#L153) | method |  |
| [`update`](demos/CAM/SharedModel.class#L157) | method |  |

<a id="class-demos-cam-sharedview"></a>
### SharedView (demos)

In [demos/CAM/SharedView.class:2](demos/CAM/SharedView.class#L2). Superclasses: [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`MyView`](demos/CAM/SharedView.class#L4) | variable |  |
| [`Visible?`](demos/CAM/SharedView.class#L5) | variable |  |
| [`Opened`](demos/CAM/SharedView.class#L6) | variable |  |
| [`Width`](demos/CAM/SharedView.class#L7) | variable |  |
| [`Height`](demos/CAM/SharedView.class#L8) | variable |  |
| [`PanX`](demos/CAM/SharedView.class#L9) | variable |  |
| [`PanY`](demos/CAM/SharedView.class#L10) | variable |  |
| [`Mag`](demos/CAM/SharedView.class#L11) | variable |  |
| [`ViewTransform`](demos/CAM/SharedView.class#L12) | method |  |
| [`PaintView`](demos/CAM/SharedView.class#L16) | method |  |
| [`UpdateModel`](demos/CAM/SharedView.class#L32) | method |  |
| [`Draw`](demos/CAM/SharedView.class#L38) | method |  |
| [`GenDraw`](demos/CAM/SharedView.class#L44) | method |  |
| [`OnMouse`](demos/CAM/SharedView.class#L75) | method |  |
| [`AddView`](demos/CAM/SharedView.class#L79) | method |  |
| [`RemoveView`](demos/CAM/SharedView.class#L102) | method |  |
| [`OnOpen`](demos/CAM/SharedView.class#L113) | method |  |
| [`OnClose`](demos/CAM/SharedView.class#L118) | method |  |

## Scripts

The handlers stack and object scripts define, by stack.

| Owner | Handlers |
|---|---|
| Stack(ButtonIdeas) in ButtonIdeas.stack | [`OnSizeObj`](HyperLook/stacks/misc/ButtonIdeas.stack#L11) |
| Button(#IconifyButton) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L21), [`OnMouse`](HyperLook/stacks/misc/ButtonIdeas.stack#L25) |
| Button(#5) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L61) |
| Button(#1) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L75) |
| Button(#NextButton) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L114) |
| Button(#PreviousButton) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L133) |
| Button(PreviousButton) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L201) |
| Button(NextButton) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L220) |
| Button(PreviouseHand) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L239) |
| Button(NextHand) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L274) |
| Button(HomeButton) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L292) |
| Button(SkipToBegin) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L312) |
| Button(SkipToEnd) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L337) |
| Button(FastBackward) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L357) |
| Button(FastForward) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L382) |
| Button(ClockWise) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L405) |
| Button(ClockWise2) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L427) |
| Button(CounterClockwise2) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L452) |
| Button(CounterClockWise) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L473) |
| Button(ResizeSW) in ButtonIdeas.stack | [`OnMouse`](HyperLook/stacks/misc/ButtonIdeas.stack#L514) |
| Button(ResizeSE) in ButtonIdeas.stack | [`OnMouse`](HyperLook/stacks/misc/ButtonIdeas.stack#L529) |
| Button(ResizeNW) in ButtonIdeas.stack | [`OnMouse`](HyperLook/stacks/misc/ButtonIdeas.stack#L544) |
| Button(ResizeNE) in ButtonIdeas.stack | [`OnMouse`](HyperLook/stacks/misc/ButtonIdeas.stack#L559) |
| Button(IconifyButton) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L574), [`OnMouse`](HyperLook/stacks/misc/ButtonIdeas.stack#L578) |
| Button(RoundClock2) in Clocks.stack | [`Path`](HyperLook/stacks/misc/Clocks.stack#L31), [`StrokeWidth`](HyperLook/stacks/misc/Clocks.stack#L36), [`ArmLen`](HyperLook/stacks/misc/Clocks.stack#L40), [`Draw`](HyperLook/stacks/misc/Clocks.stack#L44), [`Tick`](HyperLook/stacks/misc/Clocks.stack#L71), [`OnOpen`](HyperLook/stacks/misc/Clocks.stack#L77), [`OnClose`](HyperLook/stacks/misc/Clocks.stack#L83), [`OnMouse`](HyperLook/stacks/misc/Clocks.stack#L91) |
| Button(RoundClock) in Clocks.stack | [`Path`](HyperLook/stacks/misc/Clocks.stack#L107), [`StrokeWidth`](HyperLook/stacks/misc/Clocks.stack#L112), [`ArmLen`](HyperLook/stacks/misc/Clocks.stack#L116), [`Draw`](HyperLook/stacks/misc/Clocks.stack#L120), [`Tick`](HyperLook/stacks/misc/Clocks.stack#L147), [`OnOpen`](HyperLook/stacks/misc/Clocks.stack#L153), [`OnClose`](HyperLook/stacks/misc/Clocks.stack#L159), [`OnMouse`](HyperLook/stacks/misc/Clocks.stack#L167) |
| Button(#7) in Clocks.stack | [`Action`](HyperLook/stacks/misc/Clocks.stack#L200), [`OnMouse`](HyperLook/stacks/misc/Clocks.stack#L204) |
| Field(DateAndTime) in Clocks.stack | [`Tick`](HyperLook/stacks/misc/Clocks.stack#L240), [`OnOpen`](HyperLook/stacks/misc/Clocks.stack#L245), [`OnClose`](HyperLook/stacks/misc/Clocks.stack#L252) |
| Field(Date) in Clocks.stack | [`Tick`](HyperLook/stacks/misc/Clocks.stack#L279), [`OnOpen`](HyperLook/stacks/misc/Clocks.stack#L284), [`OnClose`](HyperLook/stacks/misc/Clocks.stack#L291) |
| Field(Time) in Clocks.stack | [`Tick`](HyperLook/stacks/misc/Clocks.stack#L318), [`OnOpen`](HyperLook/stacks/misc/Clocks.stack#L323), [`OnClose`](HyperLook/stacks/misc/Clocks.stack#L330) |
| Button(#5) in Clocks.stack | [`Action`](HyperLook/stacks/misc/Clocks.stack#L355) |
| Button(#1) in Clocks.stack | [`Action`](HyperLook/stacks/misc/Clocks.stack#L369) |
| Button(#60) in HyperLookInfo.stack | [`Action`](HyperLook/stacks/misc/HyperLookInfo.stack#L23) |
| Button(#NextButton) in HyperLookInfo.stack | [`Action`](HyperLook/stacks/misc/HyperLookInfo.stack#L37) |
| Button(#PreviousButton) in HyperLookInfo.stack | [`Action`](HyperLook/stacks/misc/HyperLookInfo.stack#L53) |
| Button(#48) in HyperLookInfo.stack | [`Action`](HyperLook/stacks/misc/HyperLookInfo.stack#L70) |
| Button(RoundClock) in HyperLookInfo.stack | [`Path`](HyperLook/stacks/misc/HyperLookInfo.stack#L1276), [`StrokeWidth`](HyperLook/stacks/misc/HyperLookInfo.stack#L1281), [`ArmLen`](HyperLook/stacks/misc/HyperLookInfo.stack#L1285), [`Draw`](HyperLook/stacks/misc/HyperLookInfo.stack#L1289), [`Tick`](HyperLook/stacks/misc/HyperLookInfo.stack#L1316), [`OnOpen`](HyperLook/stacks/misc/HyperLookInfo.stack#L1322), [`OnClose`](HyperLook/stacks/misc/HyperLookInfo.stack#L1328), [`OnMouse`](HyperLook/stacks/misc/HyperLookInfo.stack#L1333) |
| Button(#132) in HyperLookInfo.stack | [`Action`](HyperLook/stacks/misc/HyperLookInfo.stack#L1948) |
| Button(#131) in HyperLookInfo.stack | [`Action`](HyperLook/stacks/misc/HyperLookInfo.stack#L1979) |
| Button(#130) in HyperLookInfo.stack | [`Action`](HyperLook/stacks/misc/HyperLookInfo.stack#L2007) |
| Button(#65) in HyperLookInfo.stack | [`Action`](HyperLook/stacks/misc/HyperLookInfo.stack#L2035) |
| Button(#128) in HyperLookInfo.stack | [`Action`](HyperLook/stacks/misc/HyperLookInfo.stack#L2086) |
| Button(#127) in HyperLookInfo.stack | [`Action`](HyperLook/stacks/misc/HyperLookInfo.stack#L2114) |
| Button(#126) in HyperLookInfo.stack | [`Action`](HyperLook/stacks/misc/HyperLookInfo.stack#L2142) |
| Button(#123) in HyperLookInfo.stack | [`Action`](HyperLook/stacks/misc/HyperLookInfo.stack#L2170) |
| Button(#124) in HyperLookInfo.stack | [`Action`](HyperLook/stacks/misc/HyperLookInfo.stack#L2202) |
| Button(#125) in HyperLookInfo.stack | [`Action`](HyperLook/stacks/misc/HyperLookInfo.stack#L2230) |
| Field(CardNr) in Notepad.stack | [`OnCard`](HyperLook/stacks/misc/Notepad.stack#L12) |
| Button(NextButton) in Notepad.stack | [`Action`](HyperLook/stacks/misc/Notepad.stack#L37) |
| Button(PreviousButton) in Notepad.stack | [`Action`](HyperLook/stacks/misc/Notepad.stack#L55) |
| Card(#9) in Notepad.stack | [`Clear`](HyperLook/stacks/misc/Notepad.stack#L98) |
| Button(#6) in Notepad.stack | [`Action`](HyperLook/stacks/misc/Notepad.stack#L103) |
| Button(#17) in Notepad.stack | [`Action`](HyperLook/stacks/misc/Notepad.stack#L120) |
| Button(#10) in Notepad.stack | [`Action`](HyperLook/stacks/misc/Notepad.stack#L135) |
| Button(#11) in Notepad.stack | [`Action`](HyperLook/stacks/misc/Notepad.stack#L152) |
| Button(#15) in Notepad.stack | [`Action`](HyperLook/stacks/misc/Notepad.stack#L169) |
| Button(#IconifyButton) in PrinterQueue.stack | [`Action`](HyperLook/stacks/misc/PrinterQueue.stack#L14), [`OnMouse`](HyperLook/stacks/misc/PrinterQueue.stack#L18) |
| Button(#3) in PrinterQueue.stack | [`Action`](HyperLook/stacks/misc/PrinterQueue.stack#L71) |
| Button(#4) in PrinterQueue.stack | [`OnClose`](HyperLook/stacks/misc/PrinterQueue.stack#L88), [`OnOpen`](HyperLook/stacks/misc/PrinterQueue.stack#L95), [`Action`](HyperLook/stacks/misc/PrinterQueue.stack#L99) |
| Button(#6) in PrinterQueue.stack | [`Action`](HyperLook/stacks/misc/PrinterQueue.stack#L119) |
| Field(Time) in PrinterQueue.stack | [`OnOpen`](HyperLook/stacks/misc/PrinterQueue.stack#L151), [`Reset`](HyperLook/stacks/misc/PrinterQueue.stack#L152) |
| PullDown(Printers) in PrinterQueue.stack | [`Action`](HyperLook/stacks/misc/PrinterQueue.stack#L170) |
| Field(printer) in PrinterQueue.stack | [`SetValue`](HyperLook/stacks/misc/PrinterQueue.stack#L206), [`Action`](HyperLook/stacks/misc/PrinterQueue.stack#L210) |
| Button(#2) in PrinterQueue.stack | [`Action`](HyperLook/stacks/misc/PrinterQueue.stack#L230) |
| List(q) in PrinterQueue.stack | [`Cmd`](HyperLook/stacks/misc/PrinterQueue.stack#L244), [`RmCmd`](HyperLook/stacks/misc/PrinterQueue.stack#L247), [`theQ`](HyperLook/stacks/misc/PrinterQueue.stack#L251), [`Reset`](HyperLook/stacks/misc/PrinterQueue.stack#L257), [`Remove`](HyperLook/stacks/misc/PrinterQueue.stack#L273), [`OnOpen`](HyperLook/stacks/misc/PrinterQueue.stack#L284) |
| Button(#NextButton) in TuringInfo.stack | [`Action`](HyperLook/stacks/misc/TuringInfo.stack#L12) |
| Button(#PreviousButton) in TuringInfo.stack | [`Action`](HyperLook/stacks/misc/TuringInfo.stack#L28) |
| Button(#59) in TuringInfo.stack | [`Action`](HyperLook/stacks/misc/TuringInfo.stack#L45) |
| Button(#1) in TuringInfo.stack | [`Action`](HyperLook/stacks/misc/TuringInfo.stack#L66) |
| Button(#38) in TuringInfo.stack | [`Action`](HyperLook/stacks/misc/TuringInfo.stack#L121) |
| Button(#73) in TuringInfo.stack | [`OnMouse`](HyperLook/stacks/misc/TuringInfo.stack#L658) |
| Button(#7) in TuringInfo.stack | [`OnMouse`](HyperLook/stacks/misc/TuringInfo.stack#L680) |
| Button(MovieField) in TuringInfo.stack | [`DrawImage`](HyperLook/stacks/misc/TuringInfo.stack#L814), [`Draw`](HyperLook/stacks/misc/TuringInfo.stack#L823), [`Tick`](HyperLook/stacks/misc/TuringInfo.stack#L825), [`SetSpeed`](HyperLook/stacks/misc/TuringInfo.stack#L830), [`OnOpen`](HyperLook/stacks/misc/TuringInfo.stack#L839), [`OnClose`](HyperLook/stacks/misc/TuringInfo.stack#L849) |
| Button(IconifyButton) in UserRequest.stack | [`Action`](HyperLook/stacks/misc/UserRequest.stack#L26), [`OnMouse`](HyperLook/stacks/misc/UserRequest.stack#L30) |
| Button(#Done) in UserRequest.stack | [`Action`](HyperLook/stacks/misc/UserRequest.stack#L64) |
| Text(#6) in UserRequest.stack | [`OnOpen`](HyperLook/stacks/misc/UserRequest.stack#L102) |
| Button(#1) in UserRequest.stack | [`Action`](HyperLook/stacks/misc/UserRequest.stack#L127) |
| Field(Name) in UserRequest.stack | [`OnOpen`](HyperLook/stacks/misc/UserRequest.stack#L254) |
| Button(#10) in UserRequest.stack | [`getValue`](HyperLook/stacks/misc/UserRequest.stack#L357), [`Action`](HyperLook/stacks/misc/UserRequest.stack#L361) |
| Stack(Clipboard) in Clipboard.stack | [`TextDrawProc`](HyperLook/stacks/system/Clipboard.stack#L13), [`ImageDrawProc`](HyperLook/stacks/system/Clipboard.stack#L20), [`DrawingDrawProc`](HyperLook/stacks/system/Clipboard.stack#L28), [`HLObjectDrawProc`](HyperLook/stacks/system/Clipboard.stack#L36), [`HLObjectGroupDrawProc`](HyperLook/stacks/system/Clipboard.stack#L58), [`HLObjectPropsDrawProc`](HyperLook/stacks/system/Clipboard.stack#L71), [`Type2Msg`](HyperLook/stacks/system/Clipboard.stack#L87), [`PutText`](HyperLook/stacks/system/Clipboard.stack#L95), [`PutImage`](HyperLook/stacks/system/Clipboard.stack#L105), [`PutDrawing`](HyperLook/stacks/system/Clipboard.stack#L111), [`PutHLObject`](HyperLook/stacks/system/Clipboard.stack#L117), [`PutAny`](HyperLook/stacks/system/Clipboard.stack#L123), [`PutHLObjectGroup`](HyperLook/stacks/system/Clipboard.stack#L129), [`PutHLObjectProps`](HyperLook/stacks/system/Clipboard.stack#L135), [`CheckShelfData`](HyperLook/stacks/system/Clipboard.stack#L141), [`MatchType`](HyperLook/stacks/system/Clipboard.stack#L169), [`Get`](HyperLook/stacks/system/Clipboard.stack#L173), [`GoHomeCard`](HyperLook/stacks/system/Clipboard.stack#L199), [`GoNextCard`](HyperLook/stacks/system/Clipboard.stack#L203), [`GoPreviousCard`](HyperLook/stacks/system/Clipboard.stack#L207), [`GoLastCard`](HyperLook/stacks/system/Clipboard.stack#L211), [`GotoCard`](HyperLook/stacks/system/Clipboard.stack#L215), [`OnOpen`](HyperLook/stacks/system/Clipboard.stack#L221), [`OnClose`](HyperLook/stacks/system/Clipboard.stack#L229) |
| Button(CCanvas) in Clipboard.stack | [`SetClipboard`](HyperLook/stacks/system/Clipboard.stack#L265), [`Draw`](HyperLook/stacks/system/Clipboard.stack#L280), [`OnMiddle`](HyperLook/stacks/system/Clipboard.stack#L310), [`GoHome`](HyperLook/stacks/system/Clipboard.stack#L317), [`GoNext`](HyperLook/stacks/system/Clipboard.stack#L326), [`GoPrev`](HyperLook/stacks/system/Clipboard.stack#L331), [`GoLast`](HyperLook/stacks/system/Clipboard.stack#L338), [`GoCard`](HyperLook/stacks/system/Clipboard.stack#L344), [`OnMouse`](HyperLook/stacks/system/Clipboard.stack#L352) |
| Button(IconifyButton) in Clipboard.stack | [`Action`](HyperLook/stacks/system/Clipboard.stack#L365), [`OnMouse`](HyperLook/stacks/system/Clipboard.stack#L369) |
| Button(LeftResizeButton) in Clipboard.stack | [`OnMouse`](HyperLook/stacks/system/Clipboard.stack#L403) |
| Button(RightResizeButton) in Clipboard.stack | [`OnMouse`](HyperLook/stacks/system/Clipboard.stack#L418) |
| Button(TitleButton) in Clipboard.stack | [`OnMouse`](HyperLook/stacks/system/Clipboard.stack#L433) |
| Stack(ColorPallet) in ColorPallet.stack | [`SelectColor`](HyperLook/stacks/system/ColorPallet.stack#L10), [`Action`](HyperLook/stacks/system/ColorPallet.stack#L20), [`OnClose`](HyperLook/stacks/system/ColorPallet.stack#L32) |
| Button(cols) in ColorPallet.stack | [`VAL`](HyperLook/stacks/system/ColorPallet.stack#L55), [`CellXY`](HyperLook/stacks/system/ColorPallet.stack#L61), [`DrawCell`](HyperLook/stacks/system/ColorPallet.stack#L66), [`DrawSel`](HyperLook/stacks/system/ColorPallet.stack#L74), [`Draw`](HyperLook/stacks/system/ColorPallet.stack#L81), [`reDraw`](HyperLook/stacks/system/ColorPallet.stack#L91), [`OnMouse`](HyperLook/stacks/system/ColorPallet.stack#L99) |
| Slider(r) in ColorPallet.stack | [`ConvertValue`](HyperLook/stacks/system/ColorPallet.stack#L118) |
| Slider(b) in ColorPallet.stack | [`ConvertValue`](HyperLook/stacks/system/ColorPallet.stack#L137) |
| Slider(g) in ColorPallet.stack | [`ConvertValue`](HyperLook/stacks/system/ColorPallet.stack#L156) |
| Button(IconifyButton) in ColorPallet.stack | [`Action`](HyperLook/stacks/system/ColorPallet.stack#L175), [`OnMouse`](HyperLook/stacks/system/ColorPallet.stack#L179) |
| Stack(Confirm) in Confirm.stack | [`InitResponse`](HyperLook/stacks/system/Confirm.stack#L12), [`Init`](HyperLook/stacks/system/Confirm.stack#L20), [`Respond`](HyperLook/stacks/system/Confirm.stack#L24), [`Yes`](HyperLook/stacks/system/Confirm.stack#L34), [`No`](HyperLook/stacks/system/Confirm.stack#L39), [`OnClose`](HyperLook/stacks/system/Confirm.stack#L44) |
| Button(#1) in Confirm.stack | [`Action`](HyperLook/stacks/system/Confirm.stack#L84) |
| Button(#2) in Confirm.stack | [`Action`](HyperLook/stacks/system/Confirm.stack#L97) |
| script DocBrowser.script | [`MyPrinterCmd`](HyperLook/stacks/system/DocBrowser.script#L7), [`OnOpen`](HyperLook/stacks/system/DocBrowser.script#L9), [`DocumentClassMethod`](HyperLook/stacks/system/DocBrowser.script#L10), [`QuickFindClass`](HyperLook/stacks/system/DocBrowser.script#L16), [`FindClass`](HyperLook/stacks/system/DocBrowser.script#L23), [`UniqueSort`](HyperLook/stacks/system/DocBrowser.script#L24), [`DocClasses`](HyperLook/stacks/system/DocBrowser.script#L25), [`GotoClass`](HyperLook/stacks/system/DocBrowser.script#L32), [`IndentStr`](HyperLook/stacks/system/DocBrowser.script#L73), [`DocumentMethod`](HyperLook/stacks/system/DocBrowser.script#L74), [`DocumentMethodString`](HyperLook/stacks/system/DocBrowser.script#L75), [`DocumentVariable`](HyperLook/stacks/system/DocBrowser.script#L88), [`DocumentVariableString`](HyperLook/stacks/system/DocBrowser.script#L89), [`DocumentClassString`](HyperLook/stacks/system/DocBrowser.script#L110), [`CurrentSubClasses`](HyperLook/stacks/system/DocBrowser.script#L127), [`CurrentSubClasses2`](HyperLook/stacks/system/DocBrowser.script#L128), [`PrintAll`](HyperLook/stacks/system/DocBrowser.script#L129), [`PrintAllSub`](HyperLook/stacks/system/DocBrowser.script#L130), [`PrintClass`](HyperLook/stacks/system/DocBrowser.script#L143), [`PrintClassSub`](HyperLook/stacks/system/DocBrowser.script#L144) |
| Field(StackName) in DocBrowser.stack | [`OnStack`](HyperLook/stacks/system/DocBrowser.stack#L13), [`OnOpen`](HyperLook/stacks/system/DocBrowser.stack#L17) |
| Button(#IconifyButton) in DocBrowser.stack | [`Action`](HyperLook/stacks/system/DocBrowser.stack#L37), [`OnMouse`](HyperLook/stacks/system/DocBrowser.stack#L41) |
| Field(CurrentClassName) in DocBrowser.stack | [`Action`](HyperLook/stacks/system/DocBrowser.stack#L92) |
| PullDown(CurrentSuperClassNames) in DocBrowser.stack | [`Action`](HyperLook/stacks/system/DocBrowser.stack#L115), [`SetValue`](HyperLook/stacks/system/DocBrowser.stack#L119) |
| PullDown(CurrentSubClassNames) in DocBrowser.stack | [`Action`](HyperLook/stacks/system/DocBrowser.stack#L141), [`SetValue`](HyperLook/stacks/system/DocBrowser.stack#L145) |
| List(CurrentVariableNames) in DocBrowser.stack | [`Action`](HyperLook/stacks/system/DocBrowser.stack#L169), [`MaybeDocument`](HyperLook/stacks/system/DocBrowser.stack#L177) |
| Button(Inherited) in DocBrowser.stack | [`Action`](HyperLook/stacks/system/DocBrowser.stack#L234) |
| List(CurrentMethodNames) in DocBrowser.stack | [`Action`](HyperLook/stacks/system/DocBrowser.stack#L251), [`MaybeDocument`](HyperLook/stacks/system/DocBrowser.stack#L259) |
| Button(#8) in DocBrowser.stack | [`OnMouse`](HyperLook/stacks/system/DocBrowser.stack#L314) |
| Button(#6) in DocBrowser.stack | [`OnMouse`](HyperLook/stacks/system/DocBrowser.stack#L329) |
| Button(#7) in DocBrowser.stack | [`Action`](HyperLook/stacks/system/DocBrowser.stack#L412) |
| Button(#1) in DocBrowser.stack | [`Action`](HyperLook/stacks/system/DocBrowser.stack#L430) |
| Button(ResizeNW) in DocBrowser.stack | [`OnMouse`](HyperLook/stacks/system/DocBrowser.stack#L449) |
| Button(ResizeNE) in DocBrowser.stack | [`OnMouse`](HyperLook/stacks/system/DocBrowser.stack#L464) |
| Stack(ExitHyperLook) in ExitHyperLook.stack | [`GotoNextStack`](HyperLook/stacks/system/ExitHyperLook.stack#L11), [`Init`](HyperLook/stacks/system/ExitHyperLook.stack#L23), [`SaveCurrent`](HyperLook/stacks/system/ExitHyperLook.stack#L44), [`DontSaveCurrent`](HyperLook/stacks/system/ExitHyperLook.stack#L52) |
| Field(status) in ExitHyperLook.stack | [`OnOpen`](HyperLook/stacks/system/ExitHyperLook.stack#L66) |
| Button(#1) in ExitHyperLook.stack | [`Action`](HyperLook/stacks/system/ExitHyperLook.stack#L92) |
| Button(#2) in ExitHyperLook.stack | [`Action`](HyperLook/stacks/system/ExitHyperLook.stack#L105) |
| Button(#11) in ExitHyperLook.stack | [`Action`](HyperLook/stacks/system/ExitHyperLook.stack#L118) |
| Button(#9) in ExitHyperLook.stack | [`Action`](HyperLook/stacks/system/ExitHyperLook.stack#L170) |
| Button(#10) in ExitHyperLook.stack | [`Action`](HyperLook/stacks/system/ExitHyperLook.stack#L183) |
| Stack(Help) in Help.stack | [`Init`](HyperLook/stacks/system/Help.stack#L8), [`OnOpen`](HyperLook/stacks/system/Help.stack#L14) |
| Button(#2) in Help.stack | [`Action`](HyperLook/stacks/system/Help.stack#L36) |
| Button(#3) in Help.stack | [`Action`](HyperLook/stacks/system/Help.stack#L80) |
| Button(Pict) in Help.stack | [`Grab`](HyperLook/stacks/system/Help.stack#L100), [`Draw`](HyperLook/stacks/system/Help.stack#L111), [`OnMouse`](HyperLook/stacks/system/Help.stack#L127) |
| Stack(HyperDraw) in HyperDraw.stack | [`DrawingFile`](HyperLook/stacks/system/HyperDraw.stack#L8), [`SetValue`](HyperLook/stacks/system/HyperDraw.stack#L13), [`CloseStack`](HyperLook/stacks/system/HyperDraw.stack#L17), [`CloseDrawing`](HyperLook/stacks/system/HyperDraw.stack#L21) |
| Button(RightResizeButton) in HyperDraw.stack | [`OnMouse`](HyperLook/stacks/system/HyperDraw.stack#L39) |
| Button(LeftResizeButton) in HyperDraw.stack | [`OnMouse`](HyperLook/stacks/system/HyperDraw.stack#L54) |
| Button(#8) in HyperDraw.stack | [`OnMouse`](HyperLook/stacks/system/HyperDraw.stack#L69) |
| Button(#6) in HyperDraw.stack | [`OnMouse`](HyperLook/stacks/system/HyperDraw.stack#L84) |
| Button(TitleButton) in HyperDraw.stack | [`OnMouse`](HyperLook/stacks/system/HyperDraw.stack#L99) |
| Button(IconifyButton) in HyperDraw.stack | [`Action`](HyperLook/stacks/system/HyperDraw.stack#L113), [`OnMouse`](HyperLook/stacks/system/HyperDraw.stack#L117) |
| Stack(Input) in Input.stack | [`InitResponse`](HyperLook/stacks/system/Input.stack#L12), [`Init`](HyperLook/stacks/system/Input.stack#L21), [`Respond`](HyperLook/stacks/system/Input.stack#L25), [`Cancel`](HyperLook/stacks/system/Input.stack#L35), [`Apply`](HyperLook/stacks/system/Input.stack#L40), [`OnClose`](HyperLook/stacks/system/Input.stack#L47) |
| Field(Value) in Input.stack | [`Action`](HyperLook/stacks/system/Input.stack#L65) |
| Button(Apply) in Input.stack | [`Action`](HyperLook/stacks/system/Input.stack#L85) |
| Button(Cancel) in Input.stack | [`Action`](HyperLook/stacks/system/Input.stack#L98) |
| Stack(Introduction) in Introduction.stack | [`OnClose`](HyperLook/stacks/system/Introduction.stack#L8) |
| Button(#1) in Introduction.stack | [`Action`](HyperLook/stacks/system/Introduction.stack#L35) |
| Text(StaticText) in Introduction.stack | [`OnOpen`](HyperLook/stacks/system/Introduction.stack#L83) |
| Text(#3) in Introduction.stack | [`OnOpen`](HyperLook/stacks/system/Introduction.stack#L120) |
| Text(#7) in Introduction.stack | [`OnOpen`](HyperLook/stacks/system/Introduction.stack#L152) |
| Button(#Done) in Introduction.stack | [`Action`](HyperLook/stacks/system/Introduction.stack#L187) |
| Button(#2) in Introduction.stack | [`Action`](HyperLook/stacks/system/Introduction.stack#L199) |
| Button(#8) in Introduction.stack | [`Action`](HyperLook/stacks/system/Introduction.stack#L213) |
| Button(#4) in Introduction.stack | [`Action`](HyperLook/stacks/system/Introduction.stack#L229) |
| Stack(Message) in Message.stack | [`Init`](HyperLook/stacks/system/Message.stack#L8), [`OnOpen`](HyperLook/stacks/system/Message.stack#L13) |
| Button(#2) in Message.stack | [`Action`](HyperLook/stacks/system/Message.stack#L49) |
| Stack(OpenDir) in OpenDir.stack | [`InitResponse`](HyperLook/stacks/system/OpenDir.stack#L15), [`Init`](HyperLook/stacks/system/OpenDir.stack#L34), [`Cancel`](HyperLook/stacks/system/OpenDir.stack#L38), [`SelectFileName`](HyperLook/stacks/system/OpenDir.stack#L49), [`ChangeDir`](HyperLook/stacks/system/OpenDir.stack#L76), [`OpenFileName`](HyperLook/stacks/system/OpenDir.stack#L104), [`OnClose`](HyperLook/stacks/system/OpenDir.stack#L118) |
| List(Dirs) in OpenDir.stack | [`Action`](HyperLook/stacks/system/OpenDir.stack#L136), [`Action2`](HyperLook/stacks/system/OpenDir.stack#L140), [`NearSelect`](HyperLook/stacks/system/OpenDir.stack#L144) |
| Field(File) in OpenDir.stack | [`OnAscii`](HyperLook/stacks/system/OpenDir.stack#L168), [`Action`](HyperLook/stacks/system/OpenDir.stack#L178), [`SetValue`](HyperLook/stacks/system/OpenDir.stack#L182), [`ExpandFile`](HyperLook/stacks/system/OpenDir.stack#L191), [`SelectUp`](HyperLook/stacks/system/OpenDir.stack#L204), [`SelectDown`](HyperLook/stacks/system/OpenDir.stack#L205) |
| PullDown(dirs) in OpenDir.stack | [`Action`](HyperLook/stacks/system/OpenDir.stack#L225), [`OnOpen`](HyperLook/stacks/system/OpenDir.stack#L230) |
| Field(Dir) in OpenDir.stack | [`Remember`](HyperLook/stacks/system/OpenDir.stack#L248) |
| Button(Cancel) in OpenDir.stack | [`Action`](HyperLook/stacks/system/OpenDir.stack#L325) |
| Button(#1) in OpenDir.stack | [`Action`](HyperLook/stacks/system/OpenDir.stack#L339) |
| Button(#2) in OpenDir.stack | [`TheFileName`](HyperLook/stacks/system/OpenDir.stack#L354), [`Action`](HyperLook/stacks/system/OpenDir.stack#L369) |
| Button(Open) in OpenDir.stack | [`TheFileName`](HyperLook/stacks/system/OpenDir.stack#L384), [`Action`](HyperLook/stacks/system/OpenDir.stack#L399) |
| Stack(OpenFile) in OpenFile.stack | [`InitResponse`](HyperLook/stacks/system/OpenFile.stack#L15), [`Init`](HyperLook/stacks/system/OpenFile.stack#L40), [`Cancel`](HyperLook/stacks/system/OpenFile.stack#L44), [`ChangeDir`](HyperLook/stacks/system/OpenFile.stack#L55), [`OpenFileName`](HyperLook/stacks/system/OpenFile.stack#L83), [`OnClose`](HyperLook/stacks/system/OpenFile.stack#L131) |
| Button(Open) in OpenFile.stack | [`TheFileName`](HyperLook/stacks/system/OpenFile.stack#L149), [`Action`](HyperLook/stacks/system/OpenFile.stack#L164) |
| Button(Cancel) in OpenFile.stack | [`Action`](HyperLook/stacks/system/OpenFile.stack#L179) |
| List(Dirs) in OpenFile.stack | [`Action`](HyperLook/stacks/system/OpenFile.stack#L193), [`Action2`](HyperLook/stacks/system/OpenFile.stack#L197), [`NearSelect`](HyperLook/stacks/system/OpenFile.stack#L201) |
| Field(File) in OpenFile.stack | [`OnAscii`](HyperLook/stacks/system/OpenFile.stack#L226), [`Action`](HyperLook/stacks/system/OpenFile.stack#L236), [`SetValue`](HyperLook/stacks/system/OpenFile.stack#L240), [`ExpandFile`](HyperLook/stacks/system/OpenFile.stack#L249), [`SelectUp`](HyperLook/stacks/system/OpenFile.stack#L262), [`SelectDown`](HyperLook/stacks/system/OpenFile.stack#L263) |
| PullDown(dirs) in OpenFile.stack | [`Action`](HyperLook/stacks/system/OpenFile.stack#L281), [`OnOpen`](HyperLook/stacks/system/OpenFile.stack#L286) |
| Field(Dir) in OpenFile.stack | [`Remember`](HyperLook/stacks/system/OpenFile.stack#L305) |
| Button(#1) in OpenFile.stack | [`Action`](HyperLook/stacks/system/OpenFile.stack#L382) |
| Stack(OpenStack) in OpenStack.stack | [`Init`](HyperLook/stacks/system/OpenStack.stack#L8), [`OnOpen`](HyperLook/stacks/system/OpenStack.stack#L12) |
| Field(Message) in OpenStack.stack | [`OnOpen`](HyperLook/stacks/system/OpenStack.stack#L30) |
| Field(StackName) in OpenStack.stack | [`OnAscii`](HyperLook/stacks/system/OpenStack.stack#L56), [`Action`](HyperLook/stacks/system/OpenStack.stack#L71) |
| PullDown(StackList) in OpenStack.stack | [`OnOpen`](HyperLook/stacks/system/OpenStack.stack#L95), [`Action`](HyperLook/stacks/system/OpenStack.stack#L107) |
| Button(Open) in OpenStack.stack | [`Action`](HyperLook/stacks/system/OpenStack.stack#L146) |
| Button(Cancel) in OpenStack.stack | [`Action`](HyperLook/stacks/system/OpenStack.stack#L174) |
| Button(New) in OpenStack.stack | [`Action`](HyperLook/stacks/system/OpenStack.stack#L188) |
| Button(#2) in OpenStack.stack | [`Action`](HyperLook/stacks/system/OpenStack.stack#L216) |
| Stack(PostScriptError) in PostScriptError.stack | [`Init`](HyperLook/stacks/system/PostScriptError.stack#L11), [`OnOpen`](HyperLook/stacks/system/PostScriptError.stack#L24), [`Error`](HyperLook/stacks/system/PostScriptError.stack#L28), [`OnClose`](HyperLook/stacks/system/PostScriptError.stack#L32), [`ShowSenderScript`](HyperLook/stacks/system/PostScriptError.stack#L36), [`ShowTargetScript`](HyperLook/stacks/system/PostScriptError.stack#L42), [`ShowReceiverScript`](HyperLook/stacks/system/PostScriptError.stack#L48), [`ShowSenderInfo`](HyperLook/stacks/system/PostScriptError.stack#L54), [`ShowTargetInfo`](HyperLook/stacks/system/PostScriptError.stack#L60), [`ShowReceiverInfo`](HyperLook/stacks/system/PostScriptError.stack#L66), [`ShowDocumentation`](HyperLook/stacks/system/PostScriptError.stack#L72) |
| Button(#3) in PostScriptError.stack | [`Action`](HyperLook/stacks/system/PostScriptError.stack#L145), [`OnOpen`](HyperLook/stacks/system/PostScriptError.stack#L149) |
| Button(Done) in PostScriptError.stack | [`Action`](HyperLook/stacks/system/PostScriptError.stack#L163) |
| Button(#11) in PostScriptError.stack | [`Action`](HyperLook/stacks/system/PostScriptError.stack#L325), [`OnOpen`](HyperLook/stacks/system/PostScriptError.stack#L328) |
| Button(#12) in PostScriptError.stack | [`Action`](HyperLook/stacks/system/PostScriptError.stack#L340), [`OnOpen`](HyperLook/stacks/system/PostScriptError.stack#L343) |
| Button(#13) in PostScriptError.stack | [`Action`](HyperLook/stacks/system/PostScriptError.stack#L355), [`OnOpen`](HyperLook/stacks/system/PostScriptError.stack#L358) |
| Button(#14) in PostScriptError.stack | [`Action`](HyperLook/stacks/system/PostScriptError.stack#L370), [`OnOpen`](HyperLook/stacks/system/PostScriptError.stack#L373) |
| Button(#15) in PostScriptError.stack | [`Action`](HyperLook/stacks/system/PostScriptError.stack#L385), [`OnOpen`](HyperLook/stacks/system/PostScriptError.stack#L388) |
| Button(#16) in PostScriptError.stack | [`Action`](HyperLook/stacks/system/PostScriptError.stack#L400), [`OnOpen`](HyperLook/stacks/system/PostScriptError.stack#L403) |
| Button(#19) in PostScriptError.stack | [`Action`](HyperLook/stacks/system/PostScriptError.stack#L415) |
| Stack(ResourceMgr) in ResourceMgr.stack | [`ResourceDirsChange`](HyperLook/stacks/system/ResourceMgr.stack#L8), [`GetFiles`](HyperLook/stacks/system/ResourceMgr.stack#L15), [`AddDir`](HyperLook/stacks/system/ResourceMgr.stack#L32), [`AddSubResource`](HyperLook/stacks/system/ResourceMgr.stack#L51), [`tOpenStack`](HyperLook/stacks/system/ResourceMgr.stack#L55), [`OpenStack`](HyperLook/stacks/system/ResourceMgr.stack#L60), [`OpenDrawing`](HyperLook/stacks/system/ResourceMgr.stack#L79), [`FileIsDir?`](HyperLook/stacks/system/ResourceMgr.stack#L99), [`FileIsStack?`](HyperLook/stacks/system/ResourceMgr.stack#L103), [`FileIsDrawing?`](HyperLook/stacks/system/ResourceMgr.stack#L112), [`IdentifyFile`](HyperLook/stacks/system/ResourceMgr.stack#L121), [`ProcessFile`](HyperLook/stacks/system/ResourceMgr.stack#L141), [`Done`](HyperLook/stacks/system/ResourceMgr.stack#L155) |
| Button(Done) in ResourceMgr.stack | [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L166) |
| List(UserResourceField) in ResourceMgr.stack | [`OnOpen`](HyperLook/stacks/system/ResourceMgr.stack#L214), [`DelDir`](HyperLook/stacks/system/ResourceMgr.stack#L218), [`ResourceDirsChange`](HyperLook/stacks/system/ResourceMgr.stack#L223), [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L228) |
| Button(#21) in ResourceMgr.stack | [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L275) |
| Button(Apply) in ResourceMgr.stack | [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L289) |
| Button(#4) in ResourceMgr.stack | [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L323), [`SelectedDir`](HyperLook/stacks/system/ResourceMgr.stack#L327) |
| List(UserFiles) in ResourceMgr.stack | [`Action2`](HyperLook/stacks/system/ResourceMgr.stack#L341), [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L346), [`SetValue`](HyperLook/stacks/system/ResourceMgr.stack#L351), [`CheckConflicts`](HyperLook/stacks/system/ResourceMgr.stack#L356) |
| Button(#5) in ResourceMgr.stack | [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L381) |
| Button(#1) in ResourceMgr.stack | [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L395), [`OnMouse`](HyperLook/stacks/system/ResourceMgr.stack#L399) |
| List(SystemResourceField) in ResourceMgr.stack | [`OnOpen`](HyperLook/stacks/system/ResourceMgr.stack#L436), [`ResourceDirsChange`](HyperLook/stacks/system/ResourceMgr.stack#L442), [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L446) |
| Button(#26) in ResourceMgr.stack | [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L495) |
| List(OtherFiles) in ResourceMgr.stack | [`Action2`](HyperLook/stacks/system/ResourceMgr.stack#L529), [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L534), [`SetValue`](HyperLook/stacks/system/ResourceMgr.stack#L539), [`CheckConflicts`](HyperLook/stacks/system/ResourceMgr.stack#L544) |
| Button(#7) in ResourceMgr.stack | [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L570) |
| List(Conflicts) in ResourceMgr.stack | [`Action2`](HyperLook/stacks/system/ResourceMgr.stack#L590), [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L595) |
| Button(IconifyButton) in ResourceMgr.stack | [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L615), [`OnMouse`](HyperLook/stacks/system/ResourceMgr.stack#L619) |
| Field(ResFile) in ResourceMgr.stack | [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L677), [`Done`](HyperLook/stacks/system/ResourceMgr.stack#L687), [`DoSearch`](HyperLook/stacks/system/ResourceMgr.stack#L691), [`CheckConflicts`](HyperLook/stacks/system/ResourceMgr.stack#L696), [`GetFiles`](HyperLook/stacks/system/ResourceMgr.stack#L733) |
| Field(Used) in ResourceMgr.stack | [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L784), [`Done`](HyperLook/stacks/system/ResourceMgr.stack#L793), [`DoSearch`](HyperLook/stacks/system/ResourceMgr.stack#L797) |
| Button(#10) in ResourceMgr.stack | [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L818) |
| Button(#16) in ResourceMgr.stack | [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L869) |
| Button(#17) in ResourceMgr.stack | [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L882) |
| Stack(SaveFile) in SaveFile.stack | [`InitResponse`](HyperLook/stacks/system/SaveFile.stack#L15), [`Init`](HyperLook/stacks/system/SaveFile.stack#L39), [`Cancel`](HyperLook/stacks/system/SaveFile.stack#L43), [`ChangeDir`](HyperLook/stacks/system/SaveFile.stack#L54), [`OpenFileName`](HyperLook/stacks/system/SaveFile.stack#L82), [`OnClose`](HyperLook/stacks/system/SaveFile.stack#L131) |
| Button(Save) in SaveFile.stack | [`TheFileName`](HyperLook/stacks/system/SaveFile.stack#L149), [`Action`](HyperLook/stacks/system/SaveFile.stack#L164) |
| Button(Cancel) in SaveFile.stack | [`Action`](HyperLook/stacks/system/SaveFile.stack#L179) |
| List(Dirs) in SaveFile.stack | [`Action`](HyperLook/stacks/system/SaveFile.stack#L193), [`Action2`](HyperLook/stacks/system/SaveFile.stack#L197), [`NearSelect`](HyperLook/stacks/system/SaveFile.stack#L201) |
| Field(File) in SaveFile.stack | [`OnAscii`](HyperLook/stacks/system/SaveFile.stack#L230), [`Action`](HyperLook/stacks/system/SaveFile.stack#L240), [`SetValue`](HyperLook/stacks/system/SaveFile.stack#L244), [`ExpandFile`](HyperLook/stacks/system/SaveFile.stack#L253), [`SelectUp`](HyperLook/stacks/system/SaveFile.stack#L266), [`SelectDown`](HyperLook/stacks/system/SaveFile.stack#L267) |
| PullDown(dirs) in SaveFile.stack | [`Action`](HyperLook/stacks/system/SaveFile.stack#L285), [`OnOpen`](HyperLook/stacks/system/SaveFile.stack#L290) |
| Field(Dir) in SaveFile.stack | [`Remember`](HyperLook/stacks/system/SaveFile.stack#L308) |
| Button(#1) in SaveFile.stack | [`Action`](HyperLook/stacks/system/SaveFile.stack#L384) |
| Stack(SaveStack) in SaveStack.stack | [`Init`](HyperLook/stacks/system/SaveStack.stack#L10), [`SaveStackNow`](HyperLook/stacks/system/SaveStack.stack#L22), [`OnClose`](HyperLook/stacks/system/SaveStack.stack#L41) |
| Button(Cancel) in SaveStack.stack | [`Action`](HyperLook/stacks/system/SaveStack.stack#L59) |
| Button(Save) in SaveStack.stack | [`Action`](HyperLook/stacks/system/SaveStack.stack#L73) |
| Field(StackName) in SaveStack.stack | [`OnAscii`](HyperLook/stacks/system/SaveStack.stack#L104), [`Action`](HyperLook/stacks/system/SaveStack.stack#L111) |
| PullDown(dirs) in SaveStack.stack | [`Action`](HyperLook/stacks/system/SaveStack.stack#L169), [`OnOpen`](HyperLook/stacks/system/SaveStack.stack#L173) |
| Stack(StackMgr) in StackMgr.stack | [`TrashChange`](HyperLook/stacks/system/StackMgr.stack#L8), [`StackDictChange`](HyperLook/stacks/system/StackMgr.stack#L9) |
| Button(#IconifyButton) in StackMgr.stack | [`Action`](HyperLook/stacks/system/StackMgr.stack#L12), [`OnMouse`](HyperLook/stacks/system/StackMgr.stack#L16) |
| Button(#1) in StackMgr.stack | [`Action`](HyperLook/stacks/system/StackMgr.stack#L65) |
| List(Stacks) in StackMgr.stack | [`OnOpen`](HyperLook/stacks/system/StackMgr.stack#L79) |
| List(Trash) in StackMgr.stack | [`OnOpen`](HyperLook/stacks/system/StackMgr.stack#L110), [`ZapSelected`](HyperLook/stacks/system/StackMgr.stack#L128) |
| Button(#7) in StackMgr.stack | [`Action`](HyperLook/stacks/system/StackMgr.stack#L191) |
| Stack(SystemProps) in SystemProps.stack | [`Props`](HyperLook/stacks/system/SystemProps.stack#L10), [`Changed?`](HyperLook/stacks/system/SystemProps.stack#L16), [`AskUser`](HyperLook/stacks/system/SystemProps.stack#L24), [`ReallyReset`](HyperLook/stacks/system/SystemProps.stack#L31), [`Init`](HyperLook/stacks/system/SystemProps.stack#L37), [`Reset`](HyperLook/stacks/system/SystemProps.stack#L44), [`Check`](HyperLook/stacks/system/SystemProps.stack#L48), [`Apply`](HyperLook/stacks/system/SystemProps.stack#L52), [`Done`](HyperLook/stacks/system/SystemProps.stack#L60), [`CheckDelete`](HyperLook/stacks/system/SystemProps.stack#L64), [`ReplaceModal`](HyperLook/stacks/system/SystemProps.stack#L66), [`IconifyStack`](HyperLook/stacks/system/SystemProps.stack#L73), [`OnClose`](HyperLook/stacks/system/SystemProps.stack#L74) |
| Button(#11) in SystemProps.stack | [`Action`](HyperLook/stacks/system/SystemProps.stack#L101) |
| Button(#12) in SystemProps.stack | [`Action`](HyperLook/stacks/system/SystemProps.stack#L114) |
| Button(#13) in SystemProps.stack | [`Action`](HyperLook/stacks/system/SystemProps.stack#L127) |
| Text(FontList) in SystemProps.stack | [`CurrentValue`](HyperLook/stacks/system/SystemProps.stack#L158), [`Check`](HyperLook/stacks/system/SystemProps.stack#L169), [`ResetValue`](HyperLook/stacks/system/SystemProps.stack#L170), [`Apply`](HyperLook/stacks/system/SystemProps.stack#L171) |
| Field(Printer) in SystemProps.stack | [`CurrentValue`](HyperLook/stacks/system/SystemProps.stack#L233), [`Check`](HyperLook/stacks/system/SystemProps.stack#L234), [`ResetValue`](HyperLook/stacks/system/SystemProps.stack#L235), [`Apply`](HyperLook/stacks/system/SystemProps.stack#L236) |
| Slider(ScrollThresh) in SystemProps.stack | [`CurrentValue`](HyperLook/stacks/system/SystemProps.stack#L276), [`Check`](HyperLook/stacks/system/SystemProps.stack#L277), [`ResetValue`](HyperLook/stacks/system/SystemProps.stack#L278), [`Apply`](HyperLook/stacks/system/SystemProps.stack#L279), [`ConvertValue`](HyperLook/stacks/system/SystemProps.stack#L282) |
| Slider(ScrollDelay) in SystemProps.stack | [`CurrentValue`](HyperLook/stacks/system/SystemProps.stack#L315), [`Check`](HyperLook/stacks/system/SystemProps.stack#L316), [`ResetValue`](HyperLook/stacks/system/SystemProps.stack#L317), [`Apply`](HyperLook/stacks/system/SystemProps.stack#L318), [`ConvertValue`](HyperLook/stacks/system/SystemProps.stack#L321) |
| Button(Log) in SystemProps.stack | [`CurrentValue`](HyperLook/stacks/system/SystemProps.stack#L337), [`Check`](HyperLook/stacks/system/SystemProps.stack#L338), [`ResetValue`](HyperLook/stacks/system/SystemProps.stack#L339), [`Apply`](HyperLook/stacks/system/SystemProps.stack#L340) |
| Button(Errors) in SystemProps.stack | [`CurrentValue`](HyperLook/stacks/system/SystemProps.stack#L358), [`Check`](HyperLook/stacks/system/SystemProps.stack#L359), [`ResetValue`](HyperLook/stacks/system/SystemProps.stack#L360), [`Apply`](HyperLook/stacks/system/SystemProps.stack#L361) |
| Stack(SystemStatus) in SystemStatus.stack | [`Init`](HyperLook/stacks/system/SystemStatus.stack#L8) |
| Button(IconifyButton) in SystemStatus.stack | [`Action`](HyperLook/stacks/system/SystemStatus.stack#L29), [`OnMouse`](HyperLook/stacks/system/SystemStatus.stack#L33) |
| Field(status) in SystemStatus.stack | [`OnOpen`](HyperLook/stacks/system/SystemStatus.stack#L67) |
| Button(#1) in SystemStatus.stack | [`Action`](HyperLook/stacks/system/SystemStatus.stack#L106) |
| Field(StackName) in Untitled.stack | [`OnStack`](HyperLook/stacks/system/Untitled.stack#L11), [`OnOpen`](HyperLook/stacks/system/Untitled.stack#L15) |
| Button(#IconifyButton) in Untitled.stack | [`Action`](HyperLook/stacks/system/Untitled.stack#L35), [`OnMouse`](HyperLook/stacks/system/Untitled.stack#L39) |
| Button(#NextButton) in Untitled.stack | [`Action`](HyperLook/stacks/system/Untitled.stack#L86) |
| Button(#PreviousButton) in Untitled.stack | [`Action`](HyperLook/stacks/system/Untitled.stack#L105) |
| Field(CardNr) in Untitled.stack | [`OnCard`](HyperLook/stacks/system/Untitled.stack#L124), [`OnOpen`](HyperLook/stacks/system/Untitled.stack#L129) |
| Button(IconifyButton) in Warehouse.stack | [`Action`](HyperLook/stacks/system/Warehouse.stack#L15), [`OnMouse`](HyperLook/stacks/system/Warehouse.stack#L19) |
| Button(#5) in Warehouse.stack | [`Action`](HyperLook/stacks/system/Warehouse.stack#L54) |
| Button(#1) in Warehouse.stack | [`Action`](HyperLook/stacks/system/Warehouse.stack#L68) |
| Button(NextButton) in Warehouse.stack | [`Action`](HyperLook/stacks/system/Warehouse.stack#L107) |
| Button(PreviousButton) in Warehouse.stack | [`Action`](HyperLook/stacks/system/Warehouse.stack#L126) |
| Field(CardNr) in Warehouse.stack | [`OnCard`](HyperLook/stacks/system/Warehouse.stack#L277), [`OnOpen`](HyperLook/stacks/system/Warehouse.stack#L282) |
| Field(StackName) in Warehouse.stack | [`OnStack`](HyperLook/stacks/system/Warehouse.stack#L338), [`OnOpen`](HyperLook/stacks/system/Warehouse.stack#L342) |
| PullDown(FontPullDown) in Warehouse.stack | [`OnOpen`](HyperLook/stacks/system/Warehouse.stack#L382) |
| List(FontList) in Warehouse.stack | [`OnOpen`](HyperLook/stacks/system/Warehouse.stack#L399) |
| Stack(system) in system.stack | [`OnOpen`](HyperLook/stacks/system/system.stack#L8) |
| Button(#4) in system.stack | [`OnMouse`](HyperLook/stacks/system/system.stack#L28) |
| Button(Exit) in system.stack | [`Action`](HyperLook/stacks/system/system.stack#L69) |
| Button(Open) in system.stack | [`Action`](HyperLook/stacks/system/system.stack#L83) |
| Button(Draw) in system.stack | [`Action`](HyperLook/stacks/system/system.stack#L98) |
| PullDown(Tools) in system.stack | [`Action`](HyperLook/stacks/system/system.stack#L112) |
| Button(#1) in system.stack | [`Action`](HyperLook/stacks/system/system.stack#L138) |
| Stack(Audio) in Audio.stack | [`SoundNotFound`](SimCity/Stacks/Audio.stack#L8) |
| Field(StackName) in Audio.stack | [`OnStack`](SimCity/Stacks/Audio.stack#L23), [`OnOpen`](SimCity/Stacks/Audio.stack#L27) |
| Button(#IconifyButton) in Audio.stack | [`Action`](SimCity/Stacks/Audio.stack#L47), [`OnMouse`](SimCity/Stacks/Audio.stack#L51) |
| Button(Play) in Audio.stack | [`Action`](SimCity/Stacks/Audio.stack#L86) |
| Button(Stop) in Audio.stack | [`Action`](SimCity/Stacks/Audio.stack#L99) |
| Button(ShutUp) in Audio.stack | [`Action`](SimCity/Stacks/Audio.stack#L112) |
| Button(Open) in Audio.stack | [`Action`](SimCity/Stacks/Audio.stack#L126), [`PlayAudioFile`](SimCity/Stacks/Audio.stack#L131) |
| Field(SoundName) in Audio.stack | [`PlayThis`](SimCity/Stacks/Audio.stack#L257), [`PlayIt`](SimCity/Stacks/Audio.stack#L261), [`RepeatIt`](SimCity/Stacks/Audio.stack#L272), [`StopIt`](SimCity/Stacks/Audio.stack#L276), [`Action`](SimCity/Stacks/Audio.stack#L280), [`OnAscii`](SimCity/Stacks/Audio.stack#L284) |
| List(SoundMemory) in Audio.stack | [`RememberSound`](SimCity/Stacks/Audio.stack#L314), [`Action`](SimCity/Stacks/Audio.stack#L322), [`Action2`](SimCity/Stacks/Audio.stack#L326), [`OnAscii`](SimCity/Stacks/Audio.stack#L330) |
| Button(#8) in Audio.stack | [`OnMouse`](SimCity/Stacks/Audio.stack#L382) |
| Button(#6) in Audio.stack | [`OnMouse`](SimCity/Stacks/Audio.stack#L396) |
| Slider(PlayGain) in Audio.stack | [`SetValue`](SimCity/Stacks/Audio.stack#L478) |
| Slider(RecordGain) in Audio.stack | [`SetValue`](SimCity/Stacks/Audio.stack#L496) |
| Slider(MonitorGain) in Audio.stack | [`SetValue`](SimCity/Stacks/Audio.stack#L514) |
| PullDown(#19) in Audio.stack | [`Action`](SimCity/Stacks/Audio.stack#L532) |
| Stack(PieMenuProps) in PieMenuProps.stack | [`Props`](SimCity/Stacks/PieMenuProps.stack#L15), [`Changed?`](SimCity/Stacks/PieMenuProps.stack#L21), [`AskUser`](SimCity/Stacks/PieMenuProps.stack#L29), [`ReallyReset`](SimCity/Stacks/PieMenuProps.stack#L37), [`Init`](SimCity/Stacks/PieMenuProps.stack#L47), [`Done`](SimCity/Stacks/PieMenuProps.stack#L56), [`Reset`](SimCity/Stacks/PieMenuProps.stack#L60), [`Check`](SimCity/Stacks/PieMenuProps.stack#L64), [`Try`](SimCity/Stacks/PieMenuProps.stack#L68), [`Apply`](SimCity/Stacks/PieMenuProps.stack#L80), [`ReplaceModal`](SimCity/Stacks/PieMenuProps.stack#L103), [`CheckDelete`](SimCity/Stacks/PieMenuProps.stack#L110), [`OnClose`](SimCity/Stacks/PieMenuProps.stack#L118) |
| Text(Items) in PieMenuProps.stack | [`ResetValue`](SimCity/Stacks/PieMenuProps.stack#L147), [`CurrentValue`](SimCity/Stacks/PieMenuProps.stack#L148), [`Check`](SimCity/Stacks/PieMenuProps.stack#L149), [`Apply`](SimCity/Stacks/PieMenuProps.stack#L150) |
| PieMenu(#Preview) in PieMenuProps.stack | [`Action`](SimCity/Stacks/PieMenuProps.stack#L186) |
| Field(Angle) in PieMenuProps.stack | [`ResetValue`](SimCity/Stacks/PieMenuProps.stack#L214), [`CurrentValue`](SimCity/Stacks/PieMenuProps.stack#L215), [`Check`](SimCity/Stacks/PieMenuProps.stack#L216), [`Apply`](SimCity/Stacks/PieMenuProps.stack#L217) |
| Field(Images) in PieMenuProps.stack | [`ResetValue`](SimCity/Stacks/PieMenuProps.stack#L238), [`CurrentValue`](SimCity/Stacks/PieMenuProps.stack#L239), [`Check`](SimCity/Stacks/PieMenuProps.stack#L240), [`Apply`](SimCity/Stacks/PieMenuProps.stack#L241) |
| Button(Spiffy) in PieMenuProps.stack | [`ResetValue`](SimCity/Stacks/PieMenuProps.stack#L252), [`CurrentValue`](SimCity/Stacks/PieMenuProps.stack#L253), [`Check`](SimCity/Stacks/PieMenuProps.stack#L254), [`Apply`](SimCity/Stacks/PieMenuProps.stack#L255) |
| ColorSelect(Fill) in PieMenuProps.stack | [`ResetValue`](SimCity/Stacks/PieMenuProps.stack#L263), [`CurrentValue`](SimCity/Stacks/PieMenuProps.stack#L264), [`Check`](SimCity/Stacks/PieMenuProps.stack#L265), [`Apply`](SimCity/Stacks/PieMenuProps.stack#L266) |
| Button(#1) in PieMenuProps.stack | [`Action`](SimCity/Stacks/PieMenuProps.stack#L271) |
| Button(#2) in PieMenuProps.stack | [`Action`](SimCity/Stacks/PieMenuProps.stack#L281) |
| Button(#3) in PieMenuProps.stack | [`Action`](SimCity/Stacks/PieMenuProps.stack#L291) |
| Button(#4) in PieMenuProps.stack | [`Action`](SimCity/Stacks/PieMenuProps.stack#L301) |
| script SimCity.script | [`StackOnRight`](SimCity/Stacks/SimCity.script#L7), [`StackOnMiddle`](SimCity/Stacks/SimCity.script#L8), [`ShowNotice`](SimCity/Stacks/SimCity.script#L9), [`Wiggle`](SimCity/Stacks/SimCity.script#L10), [`Bulge`](SimCity/Stacks/SimCity.script#L12), [`StartGame`](SimCity/Stacks/SimCity.script#L43), [`ReallyStartGame`](SimCity/Stacks/SimCity.script#L60), [`NewGame`](SimCity/Stacks/SimCity.script#L65), [`StartLoad`](SimCity/Stacks/SimCity.script#L68), [`StartScenario`](SimCity/Stacks/SimCity.script#L77), [`DoStartNewCity`](SimCity/Stacks/SimCity.script#L90), [`DoPlayNewCity`](SimCity/Stacks/SimCity.script#L101), [`DoLoseGame`](SimCity/Stacks/SimCity.script#L111), [`DoLoadScenario`](SimCity/Stacks/SimCity.script#L117), [`DidLoadScenario`](SimCity/Stacks/SimCity.script#L124), [`DoLoadCity`](SimCity/Stacks/SimCity.script#L130), [`HeyLoadCity`](SimCity/Stacks/SimCity.script#L136), [`CancelLoadCity`](SimCity/Stacks/SimCity.script#L137), [`DidLoadCity`](SimCity/Stacks/SimCity.script#L138), [`DidntLoadCity`](SimCity/Stacks/SimCity.script#L144), [`DoSaveCity`](SimCity/Stacks/SimCity.script#L145), [`DoSaveCityAs`](SimCity/Stacks/SimCity.script#L146), [`HeySaveCityAs`](SimCity/Stacks/SimCity.script#L149), [`DidSaveCity`](SimCity/Stacks/SimCity.script#L150), [`DidntSaveCity`](SimCity/Stacks/SimCity.script#L153), [`DoGetKey`](SimCity/Stacks/SimCity.script#L154), [`DoQuitSimCity`](SimCity/Stacks/SimCity.script#L155), [`InitializeSound`](SimCity/Stacks/SimCity.script#L157), [`ShutDownSound`](SimCity/Stacks/SimCity.script#L162), [`SetUserSound`](SimCity/Stacks/SimCity.script#L163), [`MakeSound`](SimCity/Stacks/SimCity.script#L165), [`StartSound`](SimCity/Stacks/SimCity.script#L171), [`StopSound`](SimCity/Stacks/SimCity.script#L177), [`SoundOff`](SimCity/Stacks/SimCity.script#L180), [`EnsureEditor`](SimCity/Stacks/SimCity.script#L181), [`YoMama`](SimCity/Stacks/SimCity.script#L182), [`UckfayEthayOlicepay`](SimCity/Stacks/SimCity.script#L186), [`PrintLargeMap`](SimCity/Stacks/SimCity.script#L218), [`PrintSmallMap`](SimCity/Stacks/SimCity.script#L219), [`HyperDrawLargeMap`](SimCity/Stacks/SimCity.script#L220), [`HyperDrawSmallMap`](SimCity/Stacks/SimCity.script#L221), [`HyperDrawCityView`](SimCity/Stacks/SimCity.script#L222), [`DoPrintMap`](SimCity/Stacks/SimCity.script#L230), [`GeneratedCityImage`](SimCity/Stacks/SimCity.script#L239), [`GenerateSmallMap`](SimCity/Stacks/SimCity.script#L254), [`GenerateSmallMapPrinter`](SimCity/Stacks/SimCity.script#L262), [`GenerateLargeMap`](SimCity/Stacks/SimCity.script#L296), [`GenerateLargeMapPrinter`](SimCity/Stacks/SimCity.script#L304), [`GenerateMapHyperDraw`](SimCity/Stacks/SimCity.script#L334), [`DrawHeader0`](SimCity/Stacks/SimCity.script#L372), [`DrawHeader1`](SimCity/Stacks/SimCity.script#L383), [`DrawHeader1.5`](SimCity/Stacks/SimCity.script#L389), [`DrawHeader2`](SimCity/Stacks/SimCity.script#L396), [`DoPrintCity`](SimCity/Stacks/SimCity.script#L407), [`StartElmd`](SimCity/Stacks/SimCity.script#L408) |
| Button(#6) in SimCity.stack | [`OnStackSize`](SimCity/Stacks/SimCity.stack#L25) |
| Button(#48) in SimCity.stack | [`OnStackSize`](SimCity/Stacks/SimCity.stack#L47) |
| Button(#33) in SimCity.stack | [`OnStackSize`](SimCity/Stacks/SimCity.stack#L77) |
| Button(#26) in SimCity.stack | [`OnStackSize`](SimCity/Stacks/SimCity.stack#L98) |
| Button(#47) in SimCity.stack | [`OnStackSize`](SimCity/Stacks/SimCity.stack#L127) |
| Button(#38) in SimCity.stack | [`OnStackSize`](SimCity/Stacks/SimCity.stack#L151) |
| Button(#9) in SimCity.stack | [`OnStackSize`](SimCity/Stacks/SimCity.stack#L180) |
| Button(#242) in SimCity.stack | [`OnStackSize`](SimCity/Stacks/SimCity.stack#L201) |
| Card(SimCityIntro) in SimCity.stack | [`OnMouse`](SimCity/Stacks/SimCity.stack#L228) |
| Button(#158) in SimCity.stack | [`OnMouse`](SimCity/Stacks/SimCity.stack#L237) |
| Text(#3) in SimCity.stack | [`OnMouse`](SimCity/Stacks/SimCity.stack#L265) |
| Text(#12) in SimCity.stack | [`OnMouse`](SimCity/Stacks/SimCity.stack#L289) |
| Text(#13) in SimCity.stack | [`OnMouse`](SimCity/Stacks/SimCity.stack#L313) |
| Text(#4) in SimCity.stack | [`OnMouse`](SimCity/Stacks/SimCity.stack#L341) |
| Text(#14) in SimCity.stack | [`OnMouse`](SimCity/Stacks/SimCity.stack#L369) |
| Text(#10) in SimCity.stack | [`OnMouse`](SimCity/Stacks/SimCity.stack#L395) |
| Text(#15) in SimCity.stack | [`OnMouse`](SimCity/Stacks/SimCity.stack#L421) |
| Text(#11) in SimCity.stack | [`OnMouse`](SimCity/Stacks/SimCity.stack#L447) |
| Button(#1) in SimCity.stack | [`Action`](SimCity/Stacks/SimCity.stack#L473) |
| Button(#5) in SimCity.stack | [`Action`](SimCity/Stacks/SimCity.stack#L497) |
| Button(#23) in SimCity.stack | [`Action`](SimCity/Stacks/SimCity.stack#L534) |
| Button(#21) in SimCity.stack | [`Action`](SimCity/Stacks/SimCity.stack#L654) |
| Button(#20) in SimCity.stack | [`Action`](SimCity/Stacks/SimCity.stack#L708) |
| List(StackNames) in SimCity.stack | [`Action`](SimCity/Stacks/SimCity.stack#L740) |
| Text(#18) in SimCity.stack | [`OnStackSize`](SimCity/Stacks/SimCity.stack#L763), [`OnMouse`](SimCity/Stacks/SimCity.stack#L767) |
| script SimCityBeveledEdge.script | [`OnMouse`](SimCity/Stacks/SimCityBeveledEdge.script#L7), [`Draw`](SimCity/Stacks/SimCityBeveledEdge.script#L9) |
| script SimCityBudget.script | [`StackOnRight`](SimCity/Stacks/SimCityBudget.script#L7), [`StackOnMiddle`](SimCity/Stacks/SimCityBudget.script#L8), [`SetBudget`](SimCity/Stacks/SimCityBudget.script#L9), [`SetMaxFunds`](SimCity/Stacks/SimCityBudget.script#L14), [`StartWaiting`](SimCity/Stacks/SimCityBudget.script#L22) |
| Button(#6) in SimCityBudget.stack | [`OnStackSize`](SimCity/Stacks/SimCityBudget.stack#L23) |
| Button(#48) in SimCityBudget.stack | [`OnStackSize`](SimCity/Stacks/SimCityBudget.stack#L42) |
| Button(#38) in SimCityBudget.stack | [`OnStackSize`](SimCity/Stacks/SimCityBudget.stack#L69) |
| Button(#33) in SimCityBudget.stack | [`OnStackSize`](SimCity/Stacks/SimCityBudget.stack#L95) |
| Button(#9) in SimCityBudget.stack | [`OnStackSize`](SimCity/Stacks/SimCityBudget.stack#L113) |
| Button(#71) in SimCityBudget.stack | [`OnStackSize`](SimCity/Stacks/SimCityBudget.stack#L136) |
| Button(#46) in SimCityBudget.stack | [`OnStackSize`](SimCity/Stacks/SimCityBudget.stack#L162) |
| Button(#32) in SimCityBudget.stack | [`OnStackSize`](SimCity/Stacks/SimCityBudget.stack#L191) |
| Text(#16) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L252) |
| Text(#63) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L300) |
| Text(#64) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L323) |
| Text(#18) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L346) |
| Text(TaxesCollected) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L370) |
| Text(#20) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L394) |
| Text(#21) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L420) |
| Text(#55) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L446) |
| Text(#56) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L469) |
| Text(#24) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L492) |
| Text(FireFundRequested) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L518) |
| Text(#66) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L545) |
| Text(#26) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L567) |
| Text(PoliceFundRequested) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L593) |
| Text(#68) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L620) |
| Text(#25) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L642) |
| Text(TransFundRequested) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L670) |
| Text(#67) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L699) |
| Text(#27) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L721) |
| Text(Funds) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L749) |
| Button(HourGlass) in SimCityBudget.stack | [`OnOpen`](SimCity/Stacks/SimCityBudget.stack#L779), [`OnClose`](SimCity/Stacks/SimCityBudget.stack#L783), [`StopSand`](SimCity/Stacks/SimCityBudget.stack#L787), [`StartSand`](SimCity/Stacks/SimCityBudget.stack#L791), [`DoSand`](SimCity/Stacks/SimCityBudget.stack#L799), [`SandDone`](SimCity/Stacks/SimCityBudget.stack#L808), [`Action`](SimCity/Stacks/SimCityBudget.stack#L813) |
| SimCityFundSlider(TaxRateSlider) in SimCityBudget.stack | [`Preview`](SimCity/Stacks/SimCityBudget.stack#L890), [`Action`](SimCity/Stacks/SimCityBudget.stack#L894) |
| SimCityFundSlider(FireFund) in SimCityBudget.stack | [`Action`](SimCity/Stacks/SimCityBudget.stack#L914) |
| SimCityFundSlider(PoliceFund) in SimCityBudget.stack | [`Action`](SimCity/Stacks/SimCityBudget.stack#L930) |
| SimCityFundSlider(TransFund) in SimCityBudget.stack | [`Action`](SimCity/Stacks/SimCityBudget.stack#L946) |
| SimCityPushButton(GoWithTheseFigures) in SimCityBudget.stack | [`Action`](SimCity/Stacks/SimCityBudget.stack#L966) |
| Text(#22) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L979) |
| script SimCityCorner.script | [`OnMouse`](SimCity/Stacks/SimCityCorner.script#L7) |
| script SimCityDemandGauge.script | [`DrawBar`](SimCity/Stacks/SimCityDemandGauge.script#L7), [`DrawBars`](SimCity/Stacks/SimCityDemandGauge.script#L19), [`Draw`](SimCity/Stacks/SimCityDemandGauge.script#L24), [`SetDemand`](SimCity/Stacks/SimCityDemandGauge.script#L27) |
| script SimCityEdge.script | [`OnMouse`](SimCity/Stacks/SimCityEdge.script#L7) |
| script SimCityEditor.script | [`StackOnRight`](SimCity/Stacks/SimCityEditor.script#L7), [`StackOnMiddle`](SimCity/Stacks/SimCityEditor.script#L8), [`OnOpen`](SimCity/Stacks/SimCityEditor.script#L9), [`InitGame`](SimCity/Stacks/SimCityEditor.script#L10), [`OnAscii`](SimCity/Stacks/SimCityEditor.script#L18), [`OnAsciiUp`](SimCity/Stacks/SimCityEditor.script#L21), [`SendMotionEvent`](SimCity/Stacks/SimCityEditor.script#L25), [`SelectUp`](SimCity/Stacks/SimCityEditor.script#L33), [`SelectDown`](SimCity/Stacks/SimCityEditor.script#L34), [`SelectLeft`](SimCity/Stacks/SimCityEditor.script#L35), [`SelectRight`](SimCity/Stacks/SimCityEditor.script#L36), [`RPanTo`](SimCity/Stacks/SimCityEditor.script#L37), [`PanTo`](SimCity/Stacks/SimCityEditor.script#L38), [`PanStop`](SimCity/Stacks/SimCityEditor.script#L39), [`DoEarthQuake`](SimCity/Stacks/SimCityEditor.script#L41), [`StopQuaking`](SimCity/Stacks/SimCityEditor.script#L53), [`DoSetWandState`](SimCity/Stacks/SimCityEditor.script#L79), [`JustSetWandState`](SimCity/Stacks/SimCityEditor.script#L83), [`SetMessage`](SimCity/Stacks/SimCityEditor.script#L87) |
| Button(#6) in SimCityEditor.stack | [`OnStackSize`](SimCity/Stacks/SimCityEditor.stack#L23) |
| Button(#48) in SimCityEditor.stack | [`OnStackSize`](SimCity/Stacks/SimCityEditor.stack#L42) |
| Button(#38) in SimCityEditor.stack | [`OnStackSize`](SimCity/Stacks/SimCityEditor.stack#L72) |
| Button(#33) in SimCityEditor.stack | [`OnStackSize`](SimCity/Stacks/SimCityEditor.stack#L98) |
| Button(#9) in SimCityEditor.stack | [`OnStackSize`](SimCity/Stacks/SimCityEditor.stack#L116) |
| Button(#26) in SimCityEditor.stack | [`OnStackSize`](SimCity/Stacks/SimCityEditor.stack#L139) |
| Button(#242) in SimCityEditor.stack | [`OnStackSize`](SimCity/Stacks/SimCityEditor.stack#L165) |
| Button(#47) in SimCityEditor.stack | [`OnStackSize`](SimCity/Stacks/SimCityEditor.stack#L190) |
| Button(#51) in SimCityEditor.stack | [`Action`](SimCity/Stacks/SimCityEditor.stack#L254) |
| Slider(#183) in SimCityEditor.stack | [`SetValue`](SimCity/Stacks/SimCityEditor.stack#L284), [`Activate`](SimCity/Stacks/SimCityEditor.stack#L300), [`Deactivate`](SimCity/Stacks/SimCityEditor.stack#L307) |
| SimCityEditorView(EditorView) in SimCityEditor.stack | [`SetMagnification`](SimCity/Stacks/SimCityEditor.stack#L341) |
| Button(#158) in SimCityEditor.stack | [`Action`](SimCity/Stacks/SimCityEditor.stack#L376) |
| Button(#18) in SimCityEditor.stack | [`OnMouse`](SimCity/Stacks/SimCityEditor.stack#L569), [`ZoomIn`](SimCity/Stacks/SimCityEditor.stack#L591), [`ZoomOut`](SimCity/Stacks/SimCityEditor.stack#L597) |
| Button(#20) in SimCityEditor.stack | [`OnMouse`](SimCity/Stacks/SimCityEditor.stack#L675), [`Action`](SimCity/Stacks/SimCityEditor.stack#L689) |
| SimCityMenuButton(FileMenu) in SimCityEditor.stack | [`Action`](SimCity/Stacks/SimCityEditor.stack#L783) |
| SimCityMenuButton(OptionsMenu) in SimCityEditor.stack | [`Action`](SimCity/Stacks/SimCityEditor.stack#L838) |
| SimCityMenuButton(DisastersMenu) in SimCityEditor.stack | [`Action`](SimCity/Stacks/SimCityEditor.stack#L892) |
| SimCityMenuButton(SpeedMenu) in SimCityEditor.stack | [`Action`](SimCity/Stacks/SimCityEditor.stack#L935) |
| SimCityMenuButton(PriorityMenu) in SimCityEditor.stack | [`Action`](SimCity/Stacks/SimCityEditor.stack#L970) |
| SimCityMenuButton(WindowsMenu) in SimCityEditor.stack | [`Action`](SimCity/Stacks/SimCityEditor.stack#L1009) |
| Button(#177) in SimCityEditor.stack | [`Action`](SimCity/Stacks/SimCityEditor.stack#L1050) |
| script SimCityEditorPallet.script | [`InitGame`](SimCity/Stacks/SimCityEditorPallet.script#L7), [`SetValue`](SimCity/Stacks/SimCityEditorPallet.script#L8), [`Action`](SimCity/Stacks/SimCityEditorPallet.script#L9), [`DoPowerType`](SimCity/Stacks/SimCityEditorPallet.script#L17) |
| script SimCityEvaluation.script | [`StackOnRight`](SimCity/Stacks/SimCityEvaluation.script#L7), [`StackOnMiddle`](SimCity/Stacks/SimCityEvaluation.script#L8), [`SetEvaluation`](SimCity/Stacks/SimCityEvaluation.script#L9) |
| Button(#6) in SimCityEvaluation.stack | [`OnStackSize`](SimCity/Stacks/SimCityEvaluation.stack#L23) |
| Button(#48) in SimCityEvaluation.stack | [`OnStackSize`](SimCity/Stacks/SimCityEvaluation.stack#L42) |
| Button(#38) in SimCityEvaluation.stack | [`OnStackSize`](SimCity/Stacks/SimCityEvaluation.stack#L69) |
| Button(#33) in SimCityEvaluation.stack | [`OnStackSize`](SimCity/Stacks/SimCityEvaluation.stack#L95) |
| Button(#9) in SimCityEvaluation.stack | [`OnStackSize`](SimCity/Stacks/SimCityEvaluation.stack#L113) |
| Button(#71) in SimCityEvaluation.stack | [`OnStackSize`](SimCity/Stacks/SimCityEvaluation.stack#L136) |
| Button(#46) in SimCityEvaluation.stack | [`OnStackSize`](SimCity/Stacks/SimCityEvaluation.stack#L166) |
| Button(#32) in SimCityEvaluation.stack | [`OnStackSize`](SimCity/Stacks/SimCityEvaluation.stack#L195) |
| Text(#18) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L256) |
| Text(#16) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L282) |
| Text(#17) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L310) |
| Text(#21) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L336) |
| Text(#22) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L362) |
| Text(WorstProblemPercents) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L405) |
| Text(WorstProblemNames) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L450) |
| Text(#25) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L495) |
| Text(Statistics) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L539) |
| Text(#27) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L583) |
| Text(#28) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L616) |
| Text(#29) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L640) |
| Text(CurrentScore) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L664) |
| Text(AnnualChange) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L688) |
| Text(GoodJobPercents) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L735) |
| script SimCityGraph.script | [`StackOnRight`](SimCity/Stacks/SimCityGraph.script#L7), [`StackOnMiddle`](SimCity/Stacks/SimCityGraph.script#L8) |
| Button(#6) in SimCityGraph.stack | [`OnStackSize`](SimCity/Stacks/SimCityGraph.stack#L23) |
| Button(#48) in SimCityGraph.stack | [`OnStackSize`](SimCity/Stacks/SimCityGraph.stack#L42) |
| Button(#38) in SimCityGraph.stack | [`OnStackSize`](SimCity/Stacks/SimCityGraph.stack#L69) |
| Button(#33) in SimCityGraph.stack | [`OnStackSize`](SimCity/Stacks/SimCityGraph.stack#L95) |
| Button(#9) in SimCityGraph.stack | [`OnStackSize`](SimCity/Stacks/SimCityGraph.stack#L113) |
| Button(#71) in SimCityGraph.stack | [`OnStackSize`](SimCity/Stacks/SimCityGraph.stack#L136) |
| Button(#46) in SimCityGraph.stack | [`OnStackSize`](SimCity/Stacks/SimCityGraph.stack#L166) |
| Button(#32) in SimCityGraph.stack | [`OnStackSize`](SimCity/Stacks/SimCityGraph.stack#L195) |
| Button(Res) in SimCityGraph.stack | [`Action`](SimCity/Stacks/SimCityGraph.stack#L305) |
| Button(Com) in SimCityGraph.stack | [`Action`](SimCity/Stacks/SimCityGraph.stack#L337) |
| Button(Ind) in SimCityGraph.stack | [`Action`](SimCity/Stacks/SimCityGraph.stack#L369) |
| Button(Money) in SimCityGraph.stack | [`Action`](SimCity/Stacks/SimCityGraph.stack#L400) |
| Button(Crime) in SimCityGraph.stack | [`Action`](SimCity/Stacks/SimCityGraph.stack#L434) |
| Button(Pollution) in SimCityGraph.stack | [`Action`](SimCity/Stacks/SimCityGraph.stack#L465) |
| Button(Year10) in SimCityGraph.stack | [`Action`](SimCity/Stacks/SimCityGraph.stack#L496) |
| Button(Year120) in SimCityGraph.stack | [`Action`](SimCity/Stacks/SimCityGraph.stack#L535) |
| script SimCityGraphPlot.script | [`OnMouse`](SimCity/Stacks/SimCityGraphPlot.script#L7), [`ClearData`](SimCity/Stacks/SimCityGraphPlot.script#L17), [`InitGraph`](SimCity/Stacks/SimCityGraphPlot.script#L33), [`OnSize`](SimCity/Stacks/SimCityGraphPlot.script#L45), [`MakeBuffer`](SimCity/Stacks/SimCityGraphPlot.script#L46), [`GraphMe`](SimCity/Stacks/SimCityGraphPlot.script#L49), [`SetGraph`](SimCity/Stacks/SimCityGraphPlot.script#L50), [`Draw`](SimCity/Stacks/SimCityGraphPlot.script#L63), [`DrawGraph`](SimCity/Stacks/SimCityGraphPlot.script#L92), [`DrawAbsica`](SimCity/Stacks/SimCityGraphPlot.script#L103), [`LabelYear`](SimCity/Stacks/SimCityGraphPlot.script#L134) |
| script SimCityMap.script | [`StackOnRight`](SimCity/Stacks/SimCityMap.script#L7), [`StackOnMiddle`](SimCity/Stacks/SimCityMap.script#L8), [`OnOpen`](SimCity/Stacks/SimCityMap.script#L9), [`InitGame`](SimCity/Stacks/SimCityMap.script#L10) |
| Button(#48) in SimCityMap.stack | [`OnStackSize`](SimCity/Stacks/SimCityMap.stack#L56) |
| Button(#6) in SimCityMap.stack | [`OnStackSize`](SimCity/Stacks/SimCityMap.stack#L83) |
| Button(#38) in SimCityMap.stack | [`OnStackSize`](SimCity/Stacks/SimCityMap.stack#L102) |
| Button(#33) in SimCityMap.stack | [`OnStackSize`](SimCity/Stacks/SimCityMap.stack#L128) |
| Button(#9) in SimCityMap.stack | [`OnStackSize`](SimCity/Stacks/SimCityMap.stack#L146) |
| Button(#26) in SimCityMap.stack | [`OnStackSize`](SimCity/Stacks/SimCityMap.stack#L169) |
| Button(#47) in SimCityMap.stack | [`OnStackSize`](SimCity/Stacks/SimCityMap.stack#L195) |
| Button(#46) in SimCityMap.stack | [`OnStackSize`](SimCity/Stacks/SimCityMap.stack#L211) |
| Card(SelectScenario) in SimCityMap.stack | [`OnOpen`](SimCity/Stacks/SimCityMap.stack#L239), [`OnClose`](SimCity/Stacks/SimCityMap.stack#L244), [`StartNoises`](SimCity/Stacks/SimCityMap.stack#L248), [`StopNoises`](SimCity/Stacks/SimCityMap.stack#L257), [`RandomSound`](SimCity/Stacks/SimCityMap.stack#L266), [`MakeObnoxiousNoises`](SimCity/Stacks/SimCityMap.stack#L272) |
| Button(#158) in SimCityMap.stack | [`OnMouse`](SimCity/Stacks/SimCityMap.stack#L283) |
| Text(#159) in SimCityMap.stack | [`OnMouse`](SimCity/Stacks/SimCityMap.stack#L310) |
| Text(#18) in SimCityMap.stack | [`OnMouse`](SimCity/Stacks/SimCityMap.stack#L333) |
| Button(SoundCover) in SimCityMap.stack | [`SetValue`](SimCity/Stacks/SimCityMap.stack#L403), [`Action`](SimCity/Stacks/SimCityMap.stack#L410) |
| Button(StartCity) in SimCityMap.stack | [`OnMouse`](SimCity/Stacks/SimCityMap.stack#L457), [`Action`](SimCity/Stacks/SimCityMap.stack#L466) |
| Button(LoadCity) in SimCityMap.stack | [`OnMouse`](SimCity/Stacks/SimCityMap.stack#L501), [`Action`](SimCity/Stacks/SimCityMap.stack#L510) |
| Button(DullsvilleScenario) in SimCityMap.stack | [`OnMouse`](SimCity/Stacks/SimCityMap.stack#L545), [`Action`](SimCity/Stacks/SimCityMap.stack#L554) |
| Button(SanFranciscoScenario) in SimCityMap.stack | [`OnMouse`](SimCity/Stacks/SimCityMap.stack#L593), [`Action`](SimCity/Stacks/SimCityMap.stack#L602) |
| Button(HamburgScenario) in SimCityMap.stack | [`OnMouse`](SimCity/Stacks/SimCityMap.stack#L640), [`Action`](SimCity/Stacks/SimCityMap.stack#L649) |
| Button(BernScenario) in SimCityMap.stack | [`OnMouse`](SimCity/Stacks/SimCityMap.stack#L687), [`Action`](SimCity/Stacks/SimCityMap.stack#L696) |
| Button(TokyoScenario) in SimCityMap.stack | [`OnMouse`](SimCity/Stacks/SimCityMap.stack#L734), [`Action`](SimCity/Stacks/SimCityMap.stack#L743) |
| Button(RioScenario) in SimCityMap.stack | [`OnMouse`](SimCity/Stacks/SimCityMap.stack#L781), [`Action`](SimCity/Stacks/SimCityMap.stack#L790) |
| Button(BostonScenario) in SimCityMap.stack | [`OnMouse`](SimCity/Stacks/SimCityMap.stack#L827), [`Action`](SimCity/Stacks/SimCityMap.stack#L836) |
| Button(DetroitScenario) in SimCityMap.stack | [`OnMouse`](SimCity/Stacks/SimCityMap.stack#L873), [`Action`](SimCity/Stacks/SimCityMap.stack#L882) |
| Button(#14) in SimCityMap.stack | [`Action`](SimCity/Stacks/SimCityMap.stack#L1273) |
| Button(#25) in SimCityMap.stack | [`Action`](SimCity/Stacks/SimCityMap.stack#L1359) |
| SimCityPushButton(#1) in SimCityMap.stack | [`Action`](SimCity/Stacks/SimCityMap.stack#L1522) |
| SimCityPushButton(#2) in SimCityMap.stack | [`Action`](SimCity/Stacks/SimCityMap.stack#L1535) |
| Button(MapLegend) in SimCityMap.stack | [`OnMouse`](SimCity/Stacks/SimCityMap.stack#L1582) |
| script SimCityMapPallet.script | [`InitGame`](SimCity/Stacks/SimCityMapPallet.script#L10), [`Action`](SimCity/Stacks/SimCityMapPallet.script#L11), [`JustSetMapState`](SimCity/Stacks/SimCityMapPallet.script#L12), [`UpdateMapTitle`](SimCity/Stacks/SimCityMapPallet.script#L13), [`DoZoneType`](SimCity/Stacks/SimCityMapPallet.script#L45), [`DoPopNRate`](SimCity/Stacks/SimCityMapPallet.script#L51), [`DoPoliceRadius`](SimCity/Stacks/SimCityMapPallet.script#L57) |
| script SimCityMarble.script | [`DrawStackShape`](SimCity/Stacks/SimCityMarble.script#L13), [`DrawMarble`](SimCity/Stacks/SimCityMarble.script#L25) |
| script SimCityNotice.script | [`StackOnRight`](SimCity/Stacks/SimCityNotice.script#L7), [`StackOnMiddle`](SimCity/Stacks/SimCityNotice.script#L8), [`InitGame`](SimCity/Stacks/SimCityNotice.script#L9), [`ShowNotice`](SimCity/Stacks/SimCityNotice.script#L10), [`Wiggle`](SimCity/Stacks/SimCityNotice.script#L11), [`Bulge`](SimCity/Stacks/SimCityNotice.script#L13), [`ShowPicture`](SimCity/Stacks/SimCityNotice.script#L40), [`ShowZoneStatus`](SimCity/Stacks/SimCityNotice.script#L51), [`AreYouSure?`](SimCity/Stacks/SimCityNotice.script#L58), [`Respond`](SimCity/Stacks/SimCityNotice.script#L64), [`Yes`](SimCity/Stacks/SimCityNotice.script#L69), [`No`](SimCity/Stacks/SimCityNotice.script#L70) |
| Button(#38) in SimCityNotice.stack | [`OnStackSize`](SimCity/Stacks/SimCityNotice.stack#L23) |
| Button(#6) in SimCityNotice.stack | [`OnStackSize`](SimCity/Stacks/SimCityNotice.stack#L53) |
| Button(#48) in SimCityNotice.stack | [`OnStackSize`](SimCity/Stacks/SimCityNotice.stack#L72) |
| Button(#33) in SimCityNotice.stack | [`OnStackSize`](SimCity/Stacks/SimCityNotice.stack#L94) |
| Button(#26) in SimCityNotice.stack | [`OnStackSize`](SimCity/Stacks/SimCityNotice.stack#L112) |
| Button(#47) in SimCityNotice.stack | [`OnStackSize`](SimCity/Stacks/SimCityNotice.stack#L138) |
| Button(#242) in SimCityNotice.stack | [`OnStackSize`](SimCity/Stacks/SimCityNotice.stack#L159) |
| Button(#9) in SimCityNotice.stack | [`OnStackSize`](SimCity/Stacks/SimCityNotice.stack#L184) |
| Card(Welcome) in SimCityNotice.stack | [`OnMouse`](SimCity/Stacks/SimCityNotice.stack#L234) |
| Text(#19) in SimCityNotice.stack | [`OnMouse`](SimCity/Stacks/SimCityNotice.stack#L246) |
| Text(#17) in SimCityNotice.stack | [`OnMouse`](SimCity/Stacks/SimCityNotice.stack#L272) |
| Text(#11) in SimCityNotice.stack | [`OnMouse`](SimCity/Stacks/SimCityNotice.stack#L298) |
| Button(#177) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L324) |
| Text(#20) in SimCityNotice.stack | [`OnMouse`](SimCity/Stacks/SimCityNotice.stack#L379) |
| Text(#23) in SimCityNotice.stack | [`OnMouse`](SimCity/Stacks/SimCityNotice.stack#L402) |
| Button(#158) in SimCityNotice.stack | [`OnMouse`](SimCity/Stacks/SimCityNotice.stack#L426) |
| Button(#13) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L454) |
| Text(#22) in SimCityNotice.stack | [`OnMouse`](SimCity/Stacks/SimCityNotice.stack#L539) |
| Text(#21) in SimCityNotice.stack | [`OnMouse`](SimCity/Stacks/SimCityNotice.stack#L572) |
| SimCitySettings(GameLevelSettings) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L817) |
| Text(RUSureMessage) in SimCityNotice.stack | [`OnMouse`](SimCity/Stacks/SimCityNotice.stack#L854) |
| SimCityPushButton(#18) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L880) |
| SimCityPushButton(#12) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L893) |
| SimCityPushButton(#4) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L910) |
| SimCityPushButton(#3) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L923) |
| SimCityPushButton(#5) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L941), [`ConfirmYes`](SimCity/Stacks/SimCityNotice.stack#L946), [`ConfirmNo`](SimCity/Stacks/SimCityNotice.stack#L951) |
| SimCityPushButton(#28) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L1048) |
| SimCityTextField(PrinterCommand) in SimCityNotice.stack | [`OnOpen`](SimCity/Stacks/SimCityNotice.stack#L1062) |
| SimCityPushButton(#29) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L1078) |
| Text(PrintStatus) in SimCityNotice.stack | [`OnOpen`](SimCity/Stacks/SimCityNotice.stack#L1091) |
| SimCityPushButton(#24) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L1116) |
| SimCityPushButton(#31) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L1131) |
| SimCityPushButton(#35) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L1146) |
| SimCityPushButton(#37) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L1162) |
| SimCitySettings(NodeLocked) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L1306) |
| Field(LicenseCode) in SimCityNotice.stack | [`OnOpen`](SimCity/Stacks/SimCityNotice.stack#L1340), [`GetNodeCode`](SimCity/Stacks/SimCityNotice.stack#L1349), [`GetNetworkCode`](SimCity/Stacks/SimCityNotice.stack#L1356) |
| SimCityTextField(Key) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L1412) |
| SimCityPushButton(InstallKey) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L1434) |
| Slider(RichterScaleSlider) in SimCityNotice.stack | [`SetValue`](SimCity/Stacks/SimCityNotice.stack#L1474), [`ConvertValue`](SimCity/Stacks/SimCityNotice.stack#L1481) |
| Text(#16) in SimCityNotice.stack | [`OnMouse`](SimCity/Stacks/SimCityNotice.stack#L1499) |
| SimCityPushButton(#7) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L1525) |
| Card(DullsvilleIntro) in SimCityNotice.stack | [`OnOpen`](SimCity/Stacks/SimCityNotice.stack#L1537) |
| Card(SanFranciscoIntro) in SimCityNotice.stack | [`OnOpen`](SimCity/Stacks/SimCityNotice.stack#L1591) |
| Card(HamburgIntro) in SimCityNotice.stack | [`OnOpen`](SimCity/Stacks/SimCityNotice.stack#L1643) |
| Card(BernIntro) in SimCityNotice.stack | [`OnOpen`](SimCity/Stacks/SimCityNotice.stack#L1697) |
| Card(TokyoIntro) in SimCityNotice.stack | [`OnOpen`](SimCity/Stacks/SimCityNotice.stack#L1751) |
| Card(RioIntro) in SimCityNotice.stack | [`OnOpen`](SimCity/Stacks/SimCityNotice.stack#L1803) |
| Card(BostonIntro) in SimCityNotice.stack | [`OnOpen`](SimCity/Stacks/SimCityNotice.stack#L1856) |
| Card(DetroitIntro) in SimCityNotice.stack | [`OnOpen`](SimCity/Stacks/SimCityNotice.stack#L1909) |
| Button(#95) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L2377) |
| SimCityPushButton(#14) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L3060) |
| script SimCityPallet.script | [`Draw`](SimCity/Stacks/SimCityPallet.script#L9), [`DrawMember`](SimCity/Stacks/SimCityPallet.script#L21), [`ClipNormal`](SimCity/Stacks/SimCityPallet.script#L30), [`ClipSelected`](SimCity/Stacks/SimCityPallet.script#L31), [`SelectedRect`](SimCity/Stacks/SimCityPallet.script#L32), [`OnMouse`](SimCity/Stacks/SimCityPallet.script#L43) |
| script SimCityScenario.script | [`OnOpen`](SimCity/Stacks/SimCityScenario.script#L9), [`OnClose`](SimCity/Stacks/SimCityScenario.script#L10), [`MakeAnnoyingSounds`](SimCity/Stacks/SimCityScenario.script#L11), [`ShutUpDammit`](SimCity/Stacks/SimCityScenario.script#L12), [`RandomSound`](SimCity/Stacks/SimCityScenario.script#L17), [`MakeObnoxiousNoises`](SimCity/Stacks/SimCityScenario.script#L21) |
| script SimCitySurveyor.script | [`StackOnRight`](SimCity/Stacks/SimCitySurveyor.script#L7), [`StackOnMiddle`](SimCity/Stacks/SimCitySurveyor.script#L8), [`OnOpen`](SimCity/Stacks/SimCitySurveyor.script#L9), [`AutoGoto`](SimCity/Stacks/SimCitySurveyor.script#L14), [`AutoGotoClick`](SimCity/Stacks/SimCitySurveyor.script#L24) |
| Button(#6) in SimCitySurveyor.stack | [`OnStackSize`](SimCity/Stacks/SimCitySurveyor.stack#L12) |
| Button(#48) in SimCitySurveyor.stack | [`OnStackSize`](SimCity/Stacks/SimCitySurveyor.stack#L31) |
| Button(#38) in SimCitySurveyor.stack | [`OnStackSize`](SimCity/Stacks/SimCitySurveyor.stack#L58) |
| Button(#9) in SimCitySurveyor.stack | [`OnStackSize`](SimCity/Stacks/SimCitySurveyor.stack#L84) |
| Button(#71) in SimCitySurveyor.stack | [`OnStackSize`](SimCity/Stacks/SimCitySurveyor.stack#L107) |
| Button(#46) in SimCitySurveyor.stack | [`OnStackSize`](SimCity/Stacks/SimCitySurveyor.stack#L137) |
| Button(#32) in SimCitySurveyor.stack | [`OnStackSize`](SimCity/Stacks/SimCitySurveyor.stack#L166) |
| Card(FullCard) in SimCitySurveyor.stack | [`OnOpen`](SimCity/Stacks/SimCitySurveyor.stack#L249) |
| Button(#8) in SimCitySurveyor.stack | [`Action`](SimCity/Stacks/SimCitySurveyor.stack#L257), [`OnMouse`](SimCity/Stacks/SimCitySurveyor.stack#L261) |
| SimCityEditorView(FullView) in SimCitySurveyor.stack | [`OnMouse`](SimCity/Stacks/SimCitySurveyor.stack#L315) |
| Button(#18) in SimCitySurveyor.stack | [`OnMouse`](SimCity/Stacks/SimCitySurveyor.stack#L342), [`ZoomIn`](SimCity/Stacks/SimCitySurveyor.stack#L364), [`ZoomOut`](SimCity/Stacks/SimCitySurveyor.stack#L370) |
| Button(#20) in SimCitySurveyor.stack | [`OnMouse`](SimCity/Stacks/SimCitySurveyor.stack#L448), [`Action`](SimCity/Stacks/SimCitySurveyor.stack#L462) |
| Button(#33) in SimCitySurveyor.stack | [`OnStackSize`](SimCity/Stacks/SimCitySurveyor.stack#L524) |
| Card(ThirdCard) in SimCitySurveyor.stack | [`OnOpen`](SimCity/Stacks/SimCitySurveyor.stack#L548) |
| Button(#5) in SimCitySurveyor.stack | [`Action`](SimCity/Stacks/SimCitySurveyor.stack#L553), [`OnMouse`](SimCity/Stacks/SimCitySurveyor.stack#L557) |
| Button(#) in SimCitySurveyor.stack | [`OnStackSize`](SimCity/Stacks/SimCitySurveyor.stack#L590) |
| SimCityEditorView(ThirdView1) in SimCitySurveyor.stack | [`OnMouse`](SimCity/Stacks/SimCitySurveyor.stack#L608), [`OnStackSize`](SimCity/Stacks/SimCitySurveyor.stack#L620) |
| Button(#37) in SimCitySurveyor.stack | [`OnStackSize`](SimCity/Stacks/SimCitySurveyor.stack#L642) |
| SimCityEditorView(ThirdView2) in SimCitySurveyor.stack | [`OnMouse`](SimCity/Stacks/SimCitySurveyor.stack#L662), [`OnStackSize`](SimCity/Stacks/SimCitySurveyor.stack#L674) |
| Button(#40) in SimCitySurveyor.stack | [`OnStackSize`](SimCity/Stacks/SimCitySurveyor.stack#L698) |
| SimCityEditorView(ThirdView3) in SimCitySurveyor.stack | [`OnMouse`](SimCity/Stacks/SimCitySurveyor.stack#L715), [`OnStackSize`](SimCity/Stacks/SimCitySurveyor.stack#L727) |
| script SimCityTitle.script | [`OnStackSize`](SimCity/Stacks/SimCityTitle.script#L7), [`OnMouse`](SimCity/Stacks/SimCityTitle.script#L8), [`drawln`](SimCity/Stacks/SimCityTitle.script#L9) |
| script SimCityWMMenu.script | [`Action`](SimCity/Stacks/SimCityWMMenu.script#L13) |
| script SimTNTFixes.script | [`Calculated`](SimCity/Stacks/SimTNTFixes.script#L18), [`Grid`](SimCity/Stacks/SimTNTFixes.script#L39), [`Spaced`](SimCity/Stacks/SimTNTFixes.script#L73) |
| Stack(CAM) in CAM.stack | [`JournalSend`](demos/CAM/CAM.stack#L9), [`InitUI`](demos/CAM/CAM.stack#L14), [`LoadedRule`](demos/CAM/CAM.stack#L29), [`LoadConfig`](demos/CAM/CAM.stack#L50), [`SaveConfig`](demos/CAM/CAM.stack#L58), [`LoadCanvas`](demos/CAM/CAM.stack#L68), [`SaveCanvas`](demos/CAM/CAM.stack#L74) |
| Button(#IconifyButton) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L92), [`OnMouse`](demos/CAM/CAM.stack#L96) |
| Field(StackName) in CAM.stack | [`OnStack`](demos/CAM/CAM.stack#L132), [`OnOpen`](demos/CAM/CAM.stack#L136) |
| Button(#NextButton) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L156) |
| Button(#27) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L175) |
| Button(#37) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L189) |
| Button(#25) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L203) |
| Button(#5) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L217) |
| Button(#26) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L231) |
| Button(#4) in CAM.stack | [`OnMouse`](demos/CAM/CAM.stack#L245) |
| Button(PowerSwitch2) in CAM.stack | [`OnOpen`](demos/CAM/CAM.stack#L256), [`Action`](demos/CAM/CAM.stack#L261) |
| Button(#PreviousButton) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L312) |
| Button(#56) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L334) |
| Button(#53) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L399) |
| Button(#60) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L467) |
| Slider(DelaySlider) in CAM.stack | [`SetValue`](demos/CAM/CAM.stack#L484), [`Start`](demos/CAM/CAM.stack#L491), [`Stop`](demos/CAM/CAM.stack#L496) |
| Slider(HeatSlider) in CAM.stack | [`SetValue`](demos/CAM/CAM.stack#L534) |
| Button(#64) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L555) |
| Button(PowerSwitch) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L606) |
| Button(SmallCheckBox) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L627) |
| Button(#61) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L648) |
| List(RuleList) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L692) |
| List(ConfigList) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L739) |
| Button(#62) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L819) |
| PullDown(#18) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L885) |
| PullDown(#19) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L922) |
| Button(RandomButton) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1011) |
| Button(All0Button) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1025) |
| Button(All255Button) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1040) |
| Button(#33) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1072) |
| Slider(#34) in CAM.stack | [`OnOpen`](demos/CAM/CAM.stack#L1088), [`SetValue`](demos/CAM/CAM.stack#L1093) |
| Button(#1) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1131) |
| Button(#3) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1148) |
| Button(#10) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1182) |
| Button(#28) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1249) |
| Button(#68) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1275) |
| Button(#6) in CAM.stack | [`OnMouse`](demos/CAM/CAM.stack#L1289) |
| Button(#9) in CAM.stack | [`OnMouse`](demos/CAM/CAM.stack#L1300) |
| Button(#36) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1400) |
| Slider(#40) in CAM.stack | [`OnOpen`](demos/CAM/CAM.stack#L1416), [`SetValue`](demos/CAM/CAM.stack#L1421) |
| Button(#43) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1459) |
| Button(#44) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1473) |
| Button(#46) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1488) |
| Button(#48) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1520) |
| Button(#49) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1537) |
| Button(#58) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1571) |
| Button(#59) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1638) |
| CAMView(CAMView) in LavaLamp.stack | [`Bubble`](demos/CAM/LavaLamp.stack#L30), [`Draw`](demos/CAM/LavaLamp.stack#L39), [`Tick`](demos/CAM/LavaLamp.stack#L41), [`SetSpeed`](demos/CAM/LavaLamp.stack#L45), [`OnOpen`](demos/CAM/LavaLamp.stack#L54), [`OnClose`](demos/CAM/LavaLamp.stack#L63) |
| Button(#52) in LavaLamp.stack | [`Action`](demos/CAM/LavaLamp.stack#L78), [`OnMouse`](demos/CAM/LavaLamp.stack#L82) |
| Field(StackName) in Happy.stack | [`OnStack`](demos/Happy/Happy.stack#L12), [`OnOpen`](demos/Happy/Happy.stack#L16) |
| Button(#IconifyButton) in Happy.stack | [`Action`](demos/Happy/Happy.stack#L36), [`OnMouse`](demos/Happy/Happy.stack#L40) |
| Slider(#SmileSlider) in Happy.stack | [`Action`](demos/Happy/Happy.stack#L89), [`ConvertValue`](demos/Happy/Happy.stack#L93) |
| Stack(HappyProps) in HappyProps.stack | [`Apply`](demos/Happy/HappyProps.stack#L9), [`Done`](demos/Happy/HappyProps.stack#L10), [`Reset`](demos/Happy/HappyProps.stack#L11), [`IconifyStack`](demos/Happy/HappyProps.stack#L13), [`OnOpen`](demos/Happy/HappyProps.stack#L14), [`Move`](demos/Happy/HappyProps.stack#L15), [`ToBack`](demos/Happy/HappyProps.stack#L16), [`ToFront`](demos/Happy/HappyProps.stack#L17) |
| Button(#1) in HappyProps.stack | [`Action`](demos/Happy/HappyProps.stack#L33) |
| Button(#2) in HappyProps.stack | [`Action`](demos/Happy/HappyProps.stack#L47) |
| Button(#3) in HappyProps.stack | [`Action`](demos/Happy/HappyProps.stack#L61) |
| Button(#4) in HappyProps.stack | [`Action`](demos/Happy/HappyProps.stack#L75) |
| Button(#6) in HappyProps.stack | [`Action`](demos/Happy/HappyProps.stack#L89) |
| Slider(Mood) in HappyProps.stack | [`ResetValue`](demos/Happy/HappyProps.stack#L154), [`CurrentValue`](demos/Happy/HappyProps.stack#L158), [`Check`](demos/Happy/HappyProps.stack#L162), [`Apply`](demos/Happy/HappyProps.stack#L166), [`Action`](demos/Happy/HappyProps.stack#L171), [`ConvertValue`](demos/Happy/HappyProps.stack#L178) |
| ColorSelect(EyeColor) in HappyProps.stack | [`ResetValue`](demos/Happy/HappyProps.stack#L200), [`CurrentValue`](demos/Happy/HappyProps.stack#L204), [`Check`](demos/Happy/HappyProps.stack#L208), [`Apply`](demos/Happy/HappyProps.stack#L212), [`Action`](demos/Happy/HappyProps.stack#L216) |
| Happy(Face) in HappyProps.stack | [`ResetValue`](demos/Happy/HappyProps.stack#L234), [`CurrentValue`](demos/Happy/HappyProps.stack#L241), [`Check`](demos/Happy/HappyProps.stack#L245), [`Apply`](demos/Happy/HappyProps.stack#L252) |
| Stack(ClockEditor) in ClockEditor.stack | [`Props`](demos/HyperLook-Clocks/ClockEditor.stack#L12), [`Changed?`](demos/HyperLook-Clocks/ClockEditor.stack#L18), [`AskUser`](demos/HyperLook-Clocks/ClockEditor.stack#L26), [`ReallyReset`](demos/HyperLook-Clocks/ClockEditor.stack#L34), [`Init`](demos/HyperLook-Clocks/ClockEditor.stack#L44), [`Done`](demos/HyperLook-Clocks/ClockEditor.stack#L53), [`Reset`](demos/HyperLook-Clocks/ClockEditor.stack#L57), [`Check`](demos/HyperLook-Clocks/ClockEditor.stack#L61), [`Apply`](demos/HyperLook-Clocks/ClockEditor.stack#L65), [`ReplaceModal`](demos/HyperLook-Clocks/ClockEditor.stack#L88), [`CheckDelete`](demos/HyperLook-Clocks/ClockEditor.stack#L95), [`OnClose`](demos/HyperLook-Clocks/ClockEditor.stack#L103) |
| DrawTool(Face) in ClockEditor.stack | [`ResetValue`](demos/HyperLook-Clocks/ClockEditor.stack#L139), [`CurrentValue`](demos/HyperLook-Clocks/ClockEditor.stack#L140), [`Check`](demos/HyperLook-Clocks/ClockEditor.stack#L141), [`Apply`](demos/HyperLook-Clocks/ClockEditor.stack#L142) |
| DrawTool(HourHand) in ClockEditor.stack | [`ResetValue`](demos/HyperLook-Clocks/ClockEditor.stack#L205), [`CurrentValue`](demos/HyperLook-Clocks/ClockEditor.stack#L206), [`Check`](demos/HyperLook-Clocks/ClockEditor.stack#L207), [`Apply`](demos/HyperLook-Clocks/ClockEditor.stack#L208) |
| DrawTool(MinuteHand) in ClockEditor.stack | [`ResetValue`](demos/HyperLook-Clocks/ClockEditor.stack#L246), [`CurrentValue`](demos/HyperLook-Clocks/ClockEditor.stack#L247), [`Check`](demos/HyperLook-Clocks/ClockEditor.stack#L248), [`Apply`](demos/HyperLook-Clocks/ClockEditor.stack#L249) |
| Button(#1) in ClockEditor.stack | [`Action`](demos/HyperLook-Clocks/ClockEditor.stack#L269) |
| Button(#2) in ClockEditor.stack | [`Action`](demos/HyperLook-Clocks/ClockEditor.stack#L283) |
| Button(#3) in ClockEditor.stack | [`Action`](demos/HyperLook-Clocks/ClockEditor.stack#L297) |
| Field(StackName) in NeatClocks.stack | [`OnStack`](demos/HyperLook-Clocks/NeatClocks.stack#L12), [`OnOpen`](demos/HyperLook-Clocks/NeatClocks.stack#L16) |
| Button(#IconifyButton) in NeatClocks.stack | [`Action`](demos/HyperLook-Clocks/NeatClocks.stack#L37), [`OnMouse`](demos/HyperLook-Clocks/NeatClocks.stack#L41) |
| Button(#1) in NeatClocks.stack | [`Action`](demos/HyperLook-Clocks/NeatClocks.stack#L272) |
| Button(#2) in NeatClocks.stack | [`Action`](demos/HyperLook-Clocks/NeatClocks.stack#L300) |
| Button(ResizeCircle) in RoundClock.stack | [`OnMouse`](demos/HyperLook-Clocks/RoundClock.stack#L29) |
| Clock(Roman) in RoundClock.stack | [`OnMouse`](demos/HyperLook-Clocks/RoundClock.stack#L54) |

## HyperLook messages

Each message sent with `Send`: the classes and scripts that answer it, then where it is sent.

| Message | Answered by | Sent from |
|---|---|---|
| `AcceptAscii` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L476) | [CardObject.class:409](HyperLook/src/HyperLook/CardObject.class#L409), [DrawTool.class:2780](HyperLook/src/HyperLook/DrawTool.class#L2780), [Field.class:506](HyperLook/src/HyperLook/Field.class#L506), [Field.class:609](HyperLook/src/HyperLook/Field.class#L609) and 3 more |
| `AcceptFocus` | [CardObject](HyperLook/src/HyperLook/CardObject.class#L408), [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L2777), [Field](HyperLook/src/HyperLook/Field.class#L503), [Text](HyperLook/src/HyperLook/Text.class#L974) | [CardObject.class:252](HyperLook/src/HyperLook/CardObject.class#L252), [StackFrame.class:499](HyperLook/src/HyperLook/StackFrame.class#L499), [StackFrame.class:507](HyperLook/src/HyperLook/StackFrame.class#L507) |
| `Action` | [PieMenu](SimCity/Stacks/PieMenu.class#L147), [SimCityFundSlider](SimCity/Stacks/SimCityFundSlider.class#L95), [SimCityMenuButton](SimCity/Stacks/SimCityMenuButton.class#L139), [SimCityPushButton](SimCity/Stacks/SimCityPushButton.class#L41), [SimCitySettings](SimCity/Stacks/SimCitySettings.class#L86), [SimCityTextField](SimCity/Stacks/SimCityTextField.class#L43) and 306 more | [Button.class:161](HyperLook/src/HyperLook/Button.class#L161), [Button.class:174](HyperLook/src/HyperLook/Button.class#L174), [Button.class:190](HyperLook/src/HyperLook/Button.class#L190), [Button.class:193](HyperLook/src/HyperLook/Button.class#L193) and 56 more |
| `Action2` | [List(Dirs)](HyperLook/stacks/system/OpenDir.stack#L140), [List(Dirs)](HyperLook/stacks/system/OpenFile.stack#L197), [List(UserFiles)](HyperLook/stacks/system/ResourceMgr.stack#L341), [List(OtherFiles)](HyperLook/stacks/system/ResourceMgr.stack#L529), [List(Conflicts)](HyperLook/stacks/system/ResourceMgr.stack#L590), [List(Dirs)](HyperLook/stacks/system/SaveFile.stack#L197) and 1 more | [List.class:298](HyperLook/src/HyperLook/List.class#L298) |
| `Apply` | [Stack(Input)](HyperLook/stacks/system/Input.stack#L40), [Stack(SystemProps)](HyperLook/stacks/system/SystemProps.stack#L52), [Text(FontList)](HyperLook/stacks/system/SystemProps.stack#L171), [Field(Printer)](HyperLook/stacks/system/SystemProps.stack#L236), [Slider(ScrollThresh)](HyperLook/stacks/system/SystemProps.stack#L279), [Slider(ScrollDelay)](HyperLook/stacks/system/SystemProps.stack#L318) and 16 more | [PieMenuProps.stack:292](SimCity/Stacks/PieMenuProps.stack#L292), [HappyProps.stack:9](demos/Happy/HappyProps.stack#L9), [HappyProps.stack:48](demos/Happy/HappyProps.stack#L48), [ClockEditor.stack:284](demos/HyperLook-Clocks/ClockEditor.stack#L284) |
| `AutoGotoClick` | [script SimCitySurveyor.script](SimCity/Stacks/SimCitySurveyor.script#L24) | [SimCitySurveyor.stack:317](SimCity/Stacks/SimCitySurveyor.stack#L317), [SimCitySurveyor.stack:610](SimCity/Stacks/SimCitySurveyor.stack#L610), [SimCitySurveyor.stack:664](SimCity/Stacks/SimCitySurveyor.stack#L664), [SimCitySurveyor.stack:717](SimCity/Stacks/SimCitySurveyor.stack#L717) |
| `BackInfo` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L143), [Card](HyperLook/src/HyperLook/Card.class#L77), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L632) | [StackFrame.class:632](HyperLook/src/HyperLook/StackFrame.class#L632) |
| `ChangeMagnification` | [SimCityEditorView](SimCity/Stacks/SimCityEditorView.class#L65) | [SimCityEditor.stack:592](SimCity/Stacks/SimCityEditor.stack#L592), [SimCityEditor.stack:598](SimCity/Stacks/SimCityEditor.stack#L598), [SimCitySurveyor.stack:365](SimCity/Stacks/SimCitySurveyor.stack#L365), [SimCitySurveyor.stack:371](SimCity/Stacks/SimCitySurveyor.stack#L371) |
| `CheckConflicts` | [List(UserFiles)](HyperLook/stacks/system/ResourceMgr.stack#L356), [List(OtherFiles)](HyperLook/stacks/system/ResourceMgr.stack#L544), [Field(ResFile)](HyperLook/stacks/system/ResourceMgr.stack#L696) | [ResourceMgr.stack:382](HyperLook/stacks/system/ResourceMgr.stack#L382), [ResourceMgr.stack:571](HyperLook/stacks/system/ResourceMgr.stack#L571) |
| `CheckDelete` | [Stack(SystemProps)](HyperLook/stacks/system/SystemProps.stack#L64), [Stack(PieMenuProps)](SimCity/Stacks/PieMenuProps.stack#L110), [Stack(ClockEditor)](demos/HyperLook-Clocks/ClockEditor.stack#L95) | [Card.class:59](HyperLook/src/HyperLook/Card.class#L59), [Card.class:60](HyperLook/src/HyperLook/Card.class#L60), [CardObject.class:228](HyperLook/src/HyperLook/CardObject.class#L228), [CardObject.class:229](HyperLook/src/HyperLook/CardObject.class#L229) and 1 more |
| `CheckLicense` | — | [SimCity.script:145](SimCity/Stacks/SimCity.script#L145), [SimCity.script:149](SimCity/Stacks/SimCity.script#L149), [SimCity.script:411](SimCity/Stacks/SimCity.script#L411), [SimCityNotice.stack:1418](SimCity/Stacks/SimCityNotice.stack#L1418) |
| `Clear` | [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L1403), [Field](HyperLook/src/HyperLook/Field.class#L381), [Text](HyperLook/src/HyperLook/Text.class#L749), [Card(#9)](HyperLook/stacks/misc/Notepad.stack#L98) | [Notepad.stack:106](HyperLook/stacks/misc/Notepad.stack#L106), [Notepad.stack:121](HyperLook/stacks/misc/Notepad.stack#L121) |
| `ClearObj` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L70), [CardObject](HyperLook/src/HyperLook/CardObject.class#L236) | [CardObject.class:122](HyperLook/src/HyperLook/CardObject.class#L122), [CardObject.class:130](HyperLook/src/HyperLook/CardObject.class#L130), [CardObject.class:138](HyperLook/src/HyperLook/CardObject.class#L138), [CardObject.class:238](HyperLook/src/HyperLook/CardObject.class#L238) |
| `ClientMgr` | — | [stackio.ps:29](HyperLook/src/HyperLook/stackio.ps#L29) |
| `ClipboardEmpty` | — | [Clipboard.stack:191](HyperLook/stacks/system/Clipboard.stack#L191) |
| `ClipboardWrongType` | — | [Clipboard.stack:188](HyperLook/stacks/system/Clipboard.stack#L188) |
| `ClipChanged` | [SimCityEditorView](SimCity/Stacks/SimCityEditorView.class#L114) | [SimCityEditor.stack:593](SimCity/Stacks/SimCityEditor.stack#L593), [SimCityEditor.stack:599](SimCity/Stacks/SimCityEditor.stack#L599), [SimCityEditor.stack:691](SimCity/Stacks/SimCityEditor.stack#L691), [SimCitySurveyor.stack:366](SimCity/Stacks/SimCitySurveyor.stack#L366) and 2 more |
| `ClipToRects` | — | [SimCityEditorView.class:142](SimCity/Stacks/SimCityEditorView.class#L142) |
| `CloseDrawing` | [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L3044), [Stack(HyperDraw)](HyperLook/stacks/system/HyperDraw.stack#L21) | [HyperDraw.stack:18](HyperLook/stacks/system/HyperDraw.stack#L18) |
| `Connected` | — | [StackFrame.class:336](HyperLook/src/HyperLook/StackFrame.class#L336) |
| `ConnectModel` | [SimCityEditorView](SimCity/Stacks/SimCityEditorView.class#L46), [SimCityMapView](SimCity/Stacks/SimCityMapView.class#L10), [CAMView](demos/CAM/CAMView.class#L7) | [SimCityEditor.script:9](SimCity/Stacks/SimCityEditor.script#L9), [SimCityMap.script:9](SimCity/Stacks/SimCityMap.script#L9), [CAM.stack:25](demos/CAM/CAM.stack#L25) |
| `CopyAsDrawing` | [CardObject](HyperLook/src/HyperLook/CardObject.class#L333), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L560) | [CAM.stack:1132](demos/CAM/CAM.stack#L1132), [CAM.stack:1521](demos/CAM/CAM.stack#L1521) |
| `CopyCard` | [Card](HyperLook/src/HyperLook/Card.class#L40), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L67) | [StackFrame.class:67](HyperLook/src/HyperLook/StackFrame.class#L67), [Notepad.stack:104](HyperLook/stacks/misc/Notepad.stack#L104) |
| `CurrentMethodNames` | — | [DocBrowser.script:14](HyperLook/stacks/system/DocBrowser.script#L14) |
| `Damage` | [CardObject](HyperLook/src/HyperLook/CardObject.class#L99) | [BackGround.class:81](HyperLook/src/HyperLook/BackGround.class#L81), [CardObject.class:251](HyperLook/src/HyperLook/CardObject.class#L251), [stackio.ps:451](HyperLook/src/HyperLook/stackio.ps#L451), [stackio.ps:459](HyperLook/src/HyperLook/stackio.ps#L459) and 5 more |
| `DelDir` | [List(UserResourceField)](HyperLook/stacks/system/ResourceMgr.stack#L218) | [ResourceMgr.stack:276](HyperLook/stacks/system/ResourceMgr.stack#L276) |
| `DeleteCard` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L423) | [Notepad.stack:137](HyperLook/stacks/misc/Notepad.stack#L137) |
| `DeSelectObject` | [StackEditor](HyperLook/src/HyperLook/StackEditor.class#L47), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L468) | [CardObject.class:237](HyperLook/src/HyperLook/CardObject.class#L237), [StackFrame.class:468](HyperLook/src/HyperLook/StackFrame.class#L468) |
| `destroyobj` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L86), [Card](HyperLook/src/HyperLook/Card.class#L58), [CardObject](HyperLook/src/HyperLook/CardObject.class#L227), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L60) | [Card.class:46](HyperLook/src/HyperLook/Card.class#L46) |
| `DocumentClassMethod` | [script DocBrowser.script](HyperLook/stacks/system/DocBrowser.script#L10) | [PostScriptError.stack:76](HyperLook/stacks/system/PostScriptError.stack#L76) |
| `DoGetKey` | [script SimCity.script](SimCity/Stacks/SimCity.script#L154) | [SimCityEditor.stack:790](SimCity/Stacks/SimCityEditor.stack#L790), [SimCityMap.stack:1361](SimCity/Stacks/SimCityMap.stack#L1361), [SimCityNotice.stack:3061](SimCity/Stacks/SimCityNotice.stack#L3061) |
| `DoIt` | [RootObject](HyperLook/src/HyperLook/RootObject.class#L138) | [StackFrame.class:75](HyperLook/src/HyperLook/StackFrame.class#L75), [tntcanvas.ps:151](HyperLook/src/HyperLook/tntcanvas.ps#L151), [tntmenu.ps:219](HyperLook/src/HyperLook/tntmenu.ps#L219), [tntmenu.ps:324](HyperLook/src/HyperLook/tntmenu.ps#L324) and 9 more |
| `DoLoadCity` | [script SimCity.script](SimCity/Stacks/SimCity.script#L130) | [SimCityEditor.stack:786](SimCity/Stacks/SimCityEditor.stack#L786), [SimCityMap.stack:511](SimCity/Stacks/SimCityMap.stack#L511) |
| `DoLoadScenario` | [script SimCity.script](SimCity/Stacks/SimCity.script#L117) | [SimCityEditor.stack:784](SimCity/Stacks/SimCityEditor.stack#L784) |
| `Done` | [Stack(ResourceMgr)](HyperLook/stacks/system/ResourceMgr.stack#L155), [Field(ResFile)](HyperLook/stacks/system/ResourceMgr.stack#L687), [Field(Used)](HyperLook/stacks/system/ResourceMgr.stack#L793), [Stack(SystemProps)](HyperLook/stacks/system/SystemProps.stack#L60), [Stack(PieMenuProps)](SimCity/Stacks/PieMenuProps.stack#L56), [Stack(HappyProps)](demos/Happy/HappyProps.stack#L10) and 1 more | [PieMenuProps.stack:302](SimCity/Stacks/PieMenuProps.stack#L302), [HappyProps.stack:10](demos/Happy/HappyProps.stack#L10), [HappyProps.stack:62](demos/Happy/HappyProps.stack#L62), [ClockEditor.stack:298](demos/HyperLook-Clocks/ClockEditor.stack#L298) |
| `DoPrintCity` | [script SimCity.script](SimCity/Stacks/SimCity.script#L407) | [SimCityEditor.stack:789](SimCity/Stacks/SimCityEditor.stack#L789) |
| `DoQuitSimCity` | [script SimCity.script](SimCity/Stacks/SimCity.script#L155) | [SimCityEditor.stack:791](SimCity/Stacks/SimCityEditor.stack#L791), [SimCityWMMenu.script:19](SimCity/Stacks/SimCityWMMenu.script#L19) |
| `DoSaveCity` | [script SimCity.script](SimCity/Stacks/SimCity.script#L145) | [SimCityEditor.stack:787](SimCity/Stacks/SimCityEditor.stack#L787), [SimCityNotice.stack:911](SimCity/Stacks/SimCityNotice.stack#L911) |
| `DoSaveCityAs` | [script SimCity.script](SimCity/Stacks/SimCity.script#L146) | [SimCityEditor.stack:788](SimCity/Stacks/SimCityEditor.stack#L788) |
| `DoSearch` | [Field(ResFile)](HyperLook/stacks/system/ResourceMgr.stack#L691), [Field(Used)](HyperLook/stacks/system/ResourceMgr.stack#L797) | [ResourceMgr.stack:819](HyperLook/stacks/system/ResourceMgr.stack#L819) |
| `DoSetWandState` | [script SimCityEditor.script](SimCity/Stacks/SimCityEditor.script#L79) | [SimCityEditorPallet.script:9](SimCity/Stacks/SimCityEditorPallet.script#L9), [SimCityPieMenu.class:96](SimCity/Stacks/SimCityPieMenu.class#L96) |
| `DoStartNewCity` | [script SimCity.script](SimCity/Stacks/SimCity.script#L90) | [SimCityEditor.stack:785](SimCity/Stacks/SimCityEditor.stack#L785), [SimCityMap.stack:467](SimCity/Stacks/SimCityMap.stack#L467) |
| `Draw` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L55), [Button](HyperLook/src/HyperLook/Button.class#L105), [CardObject](HyperLook/src/HyperLook/CardObject.class#L223), [ColorSelect](HyperLook/src/HyperLook/ColorSelect.class#L51), [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L2699), [Field](HyperLook/src/HyperLook/Field.class#L254) and 25 more | [Card.class:53](HyperLook/src/HyperLook/Card.class#L53), [CardObject.class:90](HyperLook/src/HyperLook/CardObject.class#L90), [StackFrame.class:383](HyperLook/src/HyperLook/StackFrame.class#L383), [StackFrame.class:386](HyperLook/src/HyperLook/StackFrame.class#L386) and 9 more |
| `DrawAll` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L56) | [BackGround.class:55](HyperLook/src/HyperLook/BackGround.class#L55), [StackFrame.class:270](HyperLook/src/HyperLook/StackFrame.class#L270), [StackFrame.class:381](HyperLook/src/HyperLook/StackFrame.class#L381) |
| `DrawSelect` | [Stack](HyperLook/src/HyperLook/Stack.class#L190), [StackEditor](HyperLook/src/HyperLook/StackEditor.class#L34), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L274) | [StackFrame.class:274](HyperLook/src/HyperLook/StackFrame.class#L274) |
| `EditModeOff` | [StackEditor](HyperLook/src/HyperLook/StackEditor.class#L33) | [StackFrame.class:466](HyperLook/src/HyperLook/StackFrame.class#L466) |
| `EditModeOn` | [StackEditor](HyperLook/src/HyperLook/StackEditor.class#L30) | [StackFrame.class:464](HyperLook/src/HyperLook/StackFrame.class#L464) |
| `Error` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L633), [Stack(PostScriptError)](HyperLook/stacks/system/PostScriptError.stack#L28) | [class.ps:160](HyperLook/src/HyperLook/class.ps#L160) |
| `FocusForward` | [CardObject](HyperLook/src/HyperLook/CardObject.class#L405), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L505) | [CardObject.class:405](HyperLook/src/HyperLook/CardObject.class#L405) |
| `GameStarted` | — | [SimCity.script:58](SimCity/Stacks/SimCity.script#L58) |
| `GenDraw` | [CardObject](HyperLook/src/HyperLook/CardObject.class#L325), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L588), [SharedView](SimCity/Stacks/SharedView.class#L33), [CAMView](demos/CAM/CAMView.class#L105), [SharedView](demos/CAM/SharedView.class#L44) | [StackFrame.class:598](HyperLook/src/HyperLook/StackFrame.class#L598), [StackFrame.class:601](HyperLook/src/HyperLook/StackFrame.class#L601), [StackFrame.class:604](HyperLook/src/HyperLook/StackFrame.class#L604) |
| `GenerateCityImage` | — | [SimCity.script:237](SimCity/Stacks/SimCity.script#L237) |
| `GenerateNewCity` | — | [SimCityMap.stack:1523](SimCity/Stacks/SimCityMap.stack#L1523), [SimCity.script:93](SimCity/Stacks/SimCity.script#L93), [SimCity.script:104](SimCity/Stacks/SimCity.script#L104) |
| `Get` | [Stack(Clipboard)](HyperLook/stacks/system/Clipboard.stack#L173) | [DrawTool.class:1479](HyperLook/src/HyperLook/DrawTool.class#L1479), [StackFrame.class:436](HyperLook/src/HyperLook/StackFrame.class#L436), [CAMView.class:91](demos/CAM/CAMView.class#L91) |
| `GoCard` | [Button(CCanvas)](HyperLook/stacks/system/Clipboard.stack#L344) | [Clipboard.stack:216](HyperLook/stacks/system/Clipboard.stack#L216) |
| `GoHome` | [Button(CCanvas)](HyperLook/stacks/system/Clipboard.stack#L317) | [Clipboard.stack:200](HyperLook/stacks/system/Clipboard.stack#L200) |
| `GoHomeCard` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L395), [Stack(Clipboard)](HyperLook/stacks/system/Clipboard.stack#L199) | [StackFrame.class:122](HyperLook/src/HyperLook/StackFrame.class#L122) |
| `GoLast` | [Button(CCanvas)](HyperLook/stacks/system/Clipboard.stack#L338) | [Clipboard.stack:212](HyperLook/stacks/system/Clipboard.stack#L212) |
| `GoLastCard` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L398), [Stack(Clipboard)](HyperLook/stacks/system/Clipboard.stack#L211) | [StackFrame.class:125](HyperLook/src/HyperLook/StackFrame.class#L125) |
| `GoNext` | [Button(CCanvas)](HyperLook/stacks/system/Clipboard.stack#L326) | [Clipboard.stack:204](HyperLook/stacks/system/Clipboard.stack#L204) |
| `GoNextCard` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L401), [Stack(Clipboard)](HyperLook/stacks/system/Clipboard.stack#L203) | [StackFrame.class:124](HyperLook/src/HyperLook/StackFrame.class#L124) |
| `GoPrev` | [Button(CCanvas)](HyperLook/stacks/system/Clipboard.stack#L331) | [Clipboard.stack:208](HyperLook/stacks/system/Clipboard.stack#L208) |
| `GoPreviousCard` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L404), [Stack(Clipboard)](HyperLook/stacks/system/Clipboard.stack#L207) | [StackFrame.class:123](HyperLook/src/HyperLook/StackFrame.class#L123) |
| `GotoCard` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L341), [Stack(Clipboard)](HyperLook/stacks/system/Clipboard.stack#L215) | [SimCity.script:71](SimCity/Stacks/SimCity.script#L71), [SimCity.script:73](SimCity/Stacks/SimCity.script#L73), [SimCity.script:83](SimCity/Stacks/SimCity.script#L83), [SimCity.script:85](SimCity/Stacks/SimCity.script#L85) and 39 more |
| `GoWithTheseFigures` | — | [SimCityBudget.stack:967](SimCity/Stacks/SimCityBudget.stack#L967) |
| `Grab` | [Button(Pict)](HyperLook/stacks/system/Help.stack#L100) | [Help.stack:11](HyperLook/stacks/system/Help.stack#L11) |
| `GraphMe` | [script SimCityGraphPlot.script](SimCity/Stacks/SimCityGraphPlot.script#L49) | [SimCityGraph.stack:306](SimCity/Stacks/SimCityGraph.stack#L306), [SimCityGraph.stack:338](SimCity/Stacks/SimCityGraph.stack#L338), [SimCityGraph.stack:370](SimCity/Stacks/SimCityGraph.stack#L370), [SimCityGraph.stack:401](SimCity/Stacks/SimCityGraph.stack#L401) and 2 more |
| `Hide` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L35), [CardObject](HyperLook/src/HyperLook/CardObject.class#L105), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L309), [PieMenu](SimCity/Stacks/PieMenu.class#L61), [SimCityPanel](SimCity/Stacks/SimCityPanel.class#L30), [SimCityPieMenu](SimCity/Stacks/SimCityPieMenu.class#L15) | [stackio.ps:342](HyperLook/src/HyperLook/stackio.ps#L342), [SimCity.stack:230](SimCity/Stacks/SimCity.stack#L230), [SimCityBudget.stack:969](SimCity/Stacks/SimCityBudget.stack#L969), [SimCityWMMenu.script:18](SimCity/Stacks/SimCityWMMenu.script#L18) |
| `HideHilite` | [StackEditor](HyperLook/src/HyperLook/StackEditor.class#L49), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L469) | [StackFrame.class:469](HyperLook/src/HyperLook/StackFrame.class#L469), [PieMenuProps.stack:82](SimCity/Stacks/PieMenuProps.stack#L82), [ClockEditor.stack:67](demos/HyperLook-Clocks/ClockEditor.stack#L67) |
| `HyperDrawCityView` | [script SimCity.script](SimCity/Stacks/SimCity.script#L222) | [SimCityNotice.stack:1163](SimCity/Stacks/SimCityNotice.stack#L1163) |
| `HyperDrawLargeMap` | [script SimCity.script](SimCity/Stacks/SimCity.script#L220) | [SimCityNotice.stack:1117](SimCity/Stacks/SimCityNotice.stack#L1117) |
| `HyperDrawSmallMap` | [script SimCity.script](SimCity/Stacks/SimCity.script#L221) | [SimCityNotice.stack:1132](SimCity/Stacks/SimCityNotice.stack#L1132) |
| `IconifyStack` | [Stack](HyperLook/src/HyperLook/Stack.class#L345), [Stack(SystemProps)](HyperLook/stacks/system/SystemProps.stack#L73), [Stack(HappyProps)](demos/Happy/HappyProps.stack#L13) | [ButtonIdeas.stack:22](HyperLook/stacks/misc/ButtonIdeas.stack#L22), [ButtonIdeas.stack:575](HyperLook/stacks/misc/ButtonIdeas.stack#L575), [Clocks.stack:201](HyperLook/stacks/misc/Clocks.stack#L201), [PrinterQueue.stack:15](HyperLook/stacks/misc/PrinterQueue.stack#L15) and 17 more |
| `Ind` | — | [SimCityGraphPlot.script:37](SimCity/Stacks/SimCityGraphPlot.script#L37) |
| `Info` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L140), [Card](HyperLook/src/HyperLook/Card.class#L68), [CardObject](HyperLook/src/HyperLook/CardObject.class#L416), [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L530), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L622) | [BackGround.class:143](HyperLook/src/HyperLook/BackGround.class#L143), [Card.class:71](HyperLook/src/HyperLook/Card.class#L71), [StackFrame.class:625](HyperLook/src/HyperLook/StackFrame.class#L625) |
| `Init` | [Stack(Confirm)](HyperLook/stacks/system/Confirm.stack#L20), [Stack(ExitHyperLook)](HyperLook/stacks/system/ExitHyperLook.stack#L23), [Stack(Help)](HyperLook/stacks/system/Help.stack#L8), [Stack(Input)](HyperLook/stacks/system/Input.stack#L21), [Stack(Message)](HyperLook/stacks/system/Message.stack#L8), [Stack(OpenDir)](HyperLook/stacks/system/OpenDir.stack#L34) and 9 more | [BackGround.class:140](HyperLook/src/HyperLook/BackGround.class#L140), [BackGround.class:150](HyperLook/src/HyperLook/BackGround.class#L150), [Card.class:68](HyperLook/src/HyperLook/Card.class#L68), [CardObject.class:351](HyperLook/src/HyperLook/CardObject.class#L351) and 27 more |
| `InitGame` | [script SimCityEditor.script](SimCity/Stacks/SimCityEditor.script#L10), [script SimCityEditorPallet.script](SimCity/Stacks/SimCityEditorPallet.script#L7), [script SimCityMap.script](SimCity/Stacks/SimCityMap.script#L10), [script SimCityMapPallet.script](SimCity/Stacks/SimCityMapPallet.script#L10), [script SimCityNotice.script](SimCity/Stacks/SimCityNotice.script#L9) | [SimCity.script:66](SimCity/Stacks/SimCity.script#L66), [SimCityEditor.script:11](SimCity/Stacks/SimCityEditor.script#L11), [SimCityMap.script:10](SimCity/Stacks/SimCityMap.script#L10), [SimCity.script:75](SimCity/Stacks/SimCity.script#L75) and 3 more |
| `InitResponse` | [Stack(Confirm)](HyperLook/stacks/system/Confirm.stack#L12), [Stack(Input)](HyperLook/stacks/system/Input.stack#L12), [Stack(OpenDir)](HyperLook/stacks/system/OpenDir.stack#L15), [Stack(OpenFile)](HyperLook/stacks/system/OpenFile.stack#L15), [Stack(SaveFile)](HyperLook/stacks/system/SaveFile.stack#L15) | [DrawTool.class:3048](HyperLook/src/HyperLook/DrawTool.class#L3048), [DrawTool.class:3057](HyperLook/src/HyperLook/DrawTool.class#L3057), [DrawTool.class:3066](HyperLook/src/HyperLook/DrawTool.class#L3066), [DrawTool.class:3078](HyperLook/src/HyperLook/DrawTool.class#L3078) and 17 more |
| `InstallKey` | — | [SimCityNotice.stack:1416](SimCity/Stacks/SimCityNotice.stack#L1416) |
| `JournalSend` | [Stack(CAM)](demos/CAM/CAM.stack#L9) | [CAM.stack:487](demos/CAM/CAM.stack#L487), [CAM.stack:497](demos/CAM/CAM.stack#L497), [CAM.stack:536](demos/CAM/CAM.stack#L536), [CAM.stack:694](demos/CAM/CAM.stack#L694) and 8 more |
| `JustSetWandStateToo` | [SimCityEditorView](SimCity/Stacks/SimCityEditorView.class#L214) | [SimCityEditor.script:85](SimCity/Stacks/SimCityEditor.script#L85) |
| `KeyDown` | — | [SimCityEditor.script:19](SimCity/Stacks/SimCityEditor.script#L19) |
| `KeyUp` | — | [SimCityEditor.script:22](SimCity/Stacks/SimCityEditor.script#L22) |
| `LoadCity` | — | [SimCity.script:136](SimCity/Stacks/SimCity.script#L136) |
| `LoadScenario` | — | [SimCityNotice.stack:1538](SimCity/Stacks/SimCityNotice.stack#L1538), [SimCityNotice.stack:1592](SimCity/Stacks/SimCityNotice.stack#L1592), [SimCityNotice.stack:1644](SimCity/Stacks/SimCityNotice.stack#L1644), [SimCityNotice.stack:1698](SimCity/Stacks/SimCityNotice.stack#L1698) and 4 more |
| `MakeAirCrash` | — | [SimCityEditor.stack:896](SimCity/Stacks/SimCityEditor.stack#L896) |
| `MakeEarthquake` | — | [SimCity.script:197](SimCity/Stacks/SimCity.script#L197), [SimCityEditor.stack:898](SimCity/Stacks/SimCityEditor.stack#L898), [SimCityNotice.stack:1526](SimCity/Stacks/SimCityNotice.stack#L1526) |
| `MakeFire` | — | [SimCityEditor.stack:894](SimCity/Stacks/SimCityEditor.stack#L894) |
| `MakeFlood` | — | [SimCityEditor.stack:895](SimCity/Stacks/SimCityEditor.stack#L895) |
| `MakeMeltdown` | — | [SimCityEditor.stack:899](SimCity/Stacks/SimCityEditor.stack#L899) |
| `MakeMonster` | — | [SimCity.script:195](SimCity/Stacks/SimCity.script#L195), [SimCityEditor.stack:893](SimCity/Stacks/SimCityEditor.stack#L893) |
| `MakeSound` | [script SimCity.script](SimCity/Stacks/SimCity.script#L165) | [SimCity.stack:535](SimCity/Stacks/SimCity.stack#L535), [SimCity.stack:655](SimCity/Stacks/SimCity.stack#L655), [SimCity.stack:709](SimCity/Stacks/SimCity.stack#L709), [SimCityEditor.stack:377](SimCity/Stacks/SimCityEditor.stack#L377) and 13 more |
| `MakeTornado` | — | [SimCity.script:195](SimCity/Stacks/SimCity.script#L195), [SimCityEditor.stack:897](SimCity/Stacks/SimCityEditor.stack#L897) |
| `Move` | [CardObject](HyperLook/src/HyperLook/CardObject.class#L158), [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L215), [Stack](HyperLook/src/HyperLook/Stack.class#L205), [ClassPieMenu](SimCity/Stacks/pie.ps#L105), [Stack(HappyProps)](demos/Happy/HappyProps.stack#L15) | [Stack.class:307](HyperLook/src/HyperLook/Stack.class#L307), [HappyProps.stack:15](demos/Happy/HappyProps.stack#L15) |
| `MoveStackCanvas` | [Stack](HyperLook/src/HyperLook/Stack.class#L310) | [SimCityCorner.script:10](SimCity/Stacks/SimCityCorner.script#L10), [SimCityEdge.script:7](SimCity/Stacks/SimCityEdge.script#L7) |
| `NameChange` | — | [StackFrame.class:541](HyperLook/src/HyperLook/StackFrame.class#L541), [StackFrame.class:552](HyperLook/src/HyperLook/StackFrame.class#L552), [StackFrame.class:554](HyperLook/src/HyperLook/StackFrame.class#L554) |
| `NameObject` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L546) | [stackio.ps:244](HyperLook/src/HyperLook/stackio.ps#L244) |
| `NearSelect` | [List(Dirs)](HyperLook/stacks/system/OpenDir.stack#L144), [List(Dirs)](HyperLook/stacks/system/OpenFile.stack#L201), [List(Dirs)](HyperLook/stacks/system/SaveFile.stack#L201) | [OpenDir.stack:200](HyperLook/stacks/system/OpenDir.stack#L200), [OpenFile.stack:258](HyperLook/stacks/system/OpenFile.stack#L258), [SaveFile.stack:262](HyperLook/stacks/system/SaveFile.stack#L262) |
| `NewObjName` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L537) | [Card.class:50](HyperLook/src/HyperLook/Card.class#L50) |
| `ObjectToBack` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L98) | [CardObject.class:117](HyperLook/src/HyperLook/CardObject.class#L117) |
| `ObjectToFront` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L93) | [CardObject.class:114](HyperLook/src/HyperLook/CardObject.class#L114) |
| `OnAdjust` | [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L2948), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L105), [CAMView](demos/CAM/CAMView.class#L39) | [StackFrame.class:101](HyperLook/src/HyperLook/StackFrame.class#L101) |
| `OnClose` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L41), [CardObject](HyperLook/src/HyperLook/CardObject.class#L71), [PieMenu](SimCity/Stacks/PieMenu.class#L69), [SharedView](SimCity/Stacks/SharedView.class#L95), [SimCityEditorView](SimCity/Stacks/SimCityEditorView.class#L69), [SimCityMenuButton](SimCity/Stacks/SimCityMenuButton.class#L83) and 29 more | [BackGround.class:48](HyperLook/src/HyperLook/BackGround.class#L48), [CardObject.class:109](HyperLook/src/HyperLook/CardObject.class#L109), [CardObject.class:249](HyperLook/src/HyperLook/CardObject.class#L249), [PieMenu.class:65](SimCity/Stacks/PieMenu.class#L65) and 5 more |
| `OnCloseAll` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L282) | [StackFrame.class:316](HyperLook/src/HyperLook/StackFrame.class#L316), [StackFrame.class:358](HyperLook/src/HyperLook/StackFrame.class#L358) |
| `OnHelp` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L149), [CardObject](HyperLook/src/HyperLook/CardObject.class#L435), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L73) | [CardObject.class:436](HyperLook/src/HyperLook/CardObject.class#L436), [StackFrame.class:70](HyperLook/src/HyperLook/StackFrame.class#L70) |
| `OnMenu` | [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L2985), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L112) | [StackFrame.class:108](HyperLook/src/HyperLook/StackFrame.class#L108) |
| `OnMeta` | [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L3000), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L118) | [StackFrame.class:115](HyperLook/src/HyperLook/StackFrame.class#L115) |
| `OnMouse` | [Button](HyperLook/src/HyperLook/Button.class#L156), [CardObject](HyperLook/src/HyperLook/CardObject.class#L368), [ColorSelect](HyperLook/src/HyperLook/ColorSelect.class#L65), [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L2908), [Field](HyperLook/src/HyperLook/Field.class#L571), [PullDown](HyperLook/src/HyperLook/PullDown.class#L156) and 150 more | [Field.class:572](HyperLook/src/HyperLook/Field.class#L572), [Field.class:630](HyperLook/src/HyperLook/Field.class#L630), [GraphObject.class:120](HyperLook/src/HyperLook/GraphObject.class#L120), [Text.class:742](HyperLook/src/HyperLook/Text.class#L742) and 1 more |
| `OnMouseEnter` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L89) | [Stack.class:245](HyperLook/src/HyperLook/Stack.class#L245) |
| `OnMouseExit` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L92) | [Stack.class:249](HyperLook/src/HyperLook/Stack.class#L249) |
| `OnOpen` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L38), [CardObject](HyperLook/src/HyperLook/CardObject.class#L68), [PieMenu](SimCity/Stacks/PieMenu.class#L68), [SharedView](SimCity/Stacks/SharedView.class#L94), [SimCityEditorView](SimCity/Stacks/SimCityEditorView.class#L68), [SimCityMapView](SimCity/Stacks/SimCityMapView.class#L17) and 82 more | [BackGround.class:50](HyperLook/src/HyperLook/BackGround.class#L50), [CardObject.class:102](HyperLook/src/HyperLook/CardObject.class#L102), [CardObject.class:251](HyperLook/src/HyperLook/CardObject.class#L251), [DocBrowser.stack:235](HyperLook/stacks/system/DocBrowser.stack#L235) and 10 more |
| `OnOpenAll` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L275) | [StackFrame.class:296](HyperLook/src/HyperLook/StackFrame.class#L296), [StackFrame.class:376](HyperLook/src/HyperLook/StackFrame.class#L376) |
| `OnProps` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L83), [Clock](demos/HyperLook-Clocks/Clock.class#L113) | [StackFrame.class:80](HyperLook/src/HyperLook/StackFrame.class#L80) |
| `OnSize` | [CardObject](HyperLook/src/HyperLook/CardObject.class#L371), [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L3408), [Field](HyperLook/src/HyperLook/Field.class#L125), [PullDown](HyperLook/src/HyperLook/PullDown.class#L165), [Text](HyperLook/src/HyperLook/Text.class#L972), [SimCityEditorView](SimCity/Stacks/SimCityEditorView.class#L70) and 2 more | [CardObject.class:151](HyperLook/src/HyperLook/CardObject.class#L151), [CardObject.class:187](HyperLook/src/HyperLook/CardObject.class#L187), [PieMenu.class:58](SimCity/Stacks/PieMenu.class#L58), [PieMenuProps.stack:90](SimCity/Stacks/PieMenuProps.stack#L90) and 3 more |
| `OnSizeObj` | [Stack](HyperLook/src/HyperLook/Stack.class#L315), [Stack(ButtonIdeas)](HyperLook/stacks/misc/ButtonIdeas.stack#L11) | [ButtonIdeas.stack:515](HyperLook/stacks/misc/ButtonIdeas.stack#L515), [ButtonIdeas.stack:530](HyperLook/stacks/misc/ButtonIdeas.stack#L530), [ButtonIdeas.stack:545](HyperLook/stacks/misc/ButtonIdeas.stack#L545), [ButtonIdeas.stack:560](HyperLook/stacks/misc/ButtonIdeas.stack#L560) and 13 more |
| `OnStackDeIconify` | [GraphObject](HyperLook/src/HyperLook/GraphObject.class#L129), [PieMenu](SimCity/Stacks/PieMenu.class#L74), [SimCityPanel](SimCity/Stacks/SimCityPanel.class#L74), [SimCityPieMenu](SimCity/Stacks/SimCityPieMenu.class#L28) | [Stack.class:369](HyperLook/src/HyperLook/Stack.class#L369) |
| `OnStackIconify` | [GraphObject](HyperLook/src/HyperLook/GraphObject.class#L126), [PieMenu](SimCity/Stacks/PieMenu.class#L73), [SimCityPanel](SimCity/Stacks/SimCityPanel.class#L73), [SimCityPieMenu](SimCity/Stacks/SimCityPieMenu.class#L27) | [Stack.class:357](HyperLook/src/HyperLook/Stack.class#L357) |
| `OnStackSize` | [CardObject](HyperLook/src/HyperLook/CardObject.class#L195), [GraphObject](HyperLook/src/HyperLook/GraphObject.class#L123), [Button(#6)](SimCity/Stacks/SimCity.stack#L25), [Button(#48)](SimCity/Stacks/SimCity.stack#L47), [Button(#33)](SimCity/Stacks/SimCity.stack#L77), [Button(#26)](SimCity/Stacks/SimCity.stack#L98) and 68 more | [Stack.class:161](HyperLook/src/HyperLook/Stack.class#L161), [StackFrame.class:452](HyperLook/src/HyperLook/StackFrame.class#L452) |
| `Paint` | [ClassHLCanvas](HyperLook/src/HyperLook/tntcanvas.ps#L142), [ClassHLMenuCanvas](HyperLook/src/HyperLook/tntmenu.ps#L28), [ClassPieMenu](SimCity/Stacks/pie.ps#L522) | [SimCityEditor.script:56](SimCity/Stacks/SimCityEditor.script#L56) |
| `PaintOnModel` | [CAMView](demos/CAM/CAMView.class#L77) | [CAM.stack:71](demos/CAM/CAM.stack#L71), [CAM.stack:77](demos/CAM/CAM.stack#L77), [CAM.stack:1201](demos/CAM/CAM.stack#L1201), [CAM.stack:1590](demos/CAM/CAM.stack#L1590) |
| `PanStop` | [SimCityEditorView](SimCity/Stacks/SimCityEditorView.class#L181), [script SimCityEditor.script](SimCity/Stacks/SimCityEditor.script#L39) | [SimCityEditor.script:39](SimCity/Stacks/SimCityEditor.script#L39), [SimCitySurveyor.script:20](SimCity/Stacks/SimCitySurveyor.script#L20) |
| `PanTo` | [SimCityEditorView](SimCity/Stacks/SimCityEditorView.class#L159), [script SimCityEditor.script](SimCity/Stacks/SimCityEditor.script#L38) | [SimCityEditor.script:38](SimCity/Stacks/SimCityEditor.script#L38), [SimCitySurveyor.script:21](SimCity/Stacks/SimCitySurveyor.script#L21) |
| `PasteDrawing` | [CAMView](demos/CAM/CAMView.class#L90) | [CAM.stack:1149](demos/CAM/CAM.stack#L1149), [CAM.stack:1538](demos/CAM/CAM.stack#L1538) |
| `PasteObj` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L436) | [Notepad.stack:105](HyperLook/stacks/misc/Notepad.stack#L105) |
| `PasteObject` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L106), [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L1516) | [SimCity.script:226](SimCity/Stacks/SimCity.script#L226), [SimCity.script:368](SimCity/Stacks/SimCity.script#L368) |
| `Place` | — | [HappyProps.stack:14](demos/Happy/HappyProps.stack#L14) |
| `PlayIt` | [Field(SoundName)](SimCity/Stacks/Audio.stack#L261) | [Audio.stack:87](SimCity/Stacks/Audio.stack#L87) |
| `PlaySound` | — | [Audio.stack:268](SimCity/Stacks/Audio.stack#L268), [Audio.stack:273](SimCity/Stacks/Audio.stack#L273), [SimCity.script:168](SimCity/Stacks/SimCity.script#L168), [SimCity.script:174](SimCity/Stacks/SimCity.script#L174) and 1 more |
| `PlayThis` | [Field(SoundName)](SimCity/Stacks/Audio.stack#L257) | [Audio.stack:132](SimCity/Stacks/Audio.stack#L132) |
| `Pollution` | — | [SimCityGraphPlot.script:36](SimCity/Stacks/SimCityGraphPlot.script#L36) |
| `PowerSwitch2` | — | [CAM.stack:488](demos/CAM/CAM.stack#L488), [CAM.stack:493](demos/CAM/CAM.stack#L493), [CAM.stack:498](demos/CAM/CAM.stack#L498) |
| `Press` | [Button](HyperLook/src/HyperLook/Button.class#L204) | [Input.stack:66](HyperLook/stacks/system/Input.stack#L66), [OpenDir.stack:141](HyperLook/stacks/system/OpenDir.stack#L141), [OpenDir.stack:179](HyperLook/stacks/system/OpenDir.stack#L179), [OpenDir.stack:227](HyperLook/stacks/system/OpenDir.stack#L227) and 13 more |
| `Preview` | [PieMenu](SimCity/Stacks/PieMenu.class#L149), [SimCityFundSlider](SimCity/Stacks/SimCityFundSlider.class#L96), [SimCityFundSlider(TaxRateSlider)](SimCity/Stacks/SimCityBudget.stack#L890) | [PieMenu.class:144](SimCity/Stacks/PieMenu.class#L144), [SimCityFundSlider.class:55](SimCity/Stacks/SimCityFundSlider.class#L55) |
| `PrintAll` | [script DocBrowser.script](HyperLook/stacks/system/DocBrowser.script#L129) | [DocBrowser.stack:432](HyperLook/stacks/system/DocBrowser.stack#L432) |
| `PrintClass` | [script DocBrowser.script](HyperLook/stacks/system/DocBrowser.script#L143) | [DocBrowser.stack:414](HyperLook/stacks/system/DocBrowser.stack#L414) |
| `PrintLargeMap` | [script SimCity.script](SimCity/Stacks/SimCity.script#L218) | [SimCityNotice.stack:1050](SimCity/Stacks/SimCityNotice.stack#L1050) |
| `PrintSmallMap` | [script SimCity.script](SimCity/Stacks/SimCity.script#L219) | [SimCityNotice.stack:1148](SimCity/Stacks/SimCityNotice.stack#L1148) |
| `PutDrawing` | [Stack(Clipboard)](HyperLook/stacks/system/Clipboard.stack#L111) | [CardObject.class:343](HyperLook/src/HyperLook/CardObject.class#L343), [DrawTool.class:1472](HyperLook/src/HyperLook/DrawTool.class#L1472), [StackFrame.class:567](HyperLook/src/HyperLook/StackFrame.class#L567) |
| `PutHLObject` | [Stack(Clipboard)](HyperLook/stacks/system/Clipboard.stack#L117) | [Card.class:40](HyperLook/src/HyperLook/Card.class#L40), [CardObject.class:259](HyperLook/src/HyperLook/CardObject.class#L259) |
| `PutObj` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L78) | [CardObject.class:123](HyperLook/src/HyperLook/CardObject.class#L123) |
| `PutText` | [Stack(Clipboard)](HyperLook/stacks/system/Clipboard.stack#L95) | [Field.class:379](HyperLook/src/HyperLook/Field.class#L379), [Text.class:864](HyperLook/src/HyperLook/Text.class#L864) |
| `ReallyQuit` | — | [SimCityNotice.stack:924](SimCity/Stacks/SimCityNotice.stack#L924) |
| `reDraw` | [Field](HyperLook/src/HyperLook/Field.class#L269), [Text](HyperLook/src/HyperLook/Text.class#L290), [Button(cols)](HyperLook/stacks/system/ColorPallet.stack#L91) | [ColorPallet.stack:26](HyperLook/stacks/system/ColorPallet.stack#L26) |
| `RejectAscii` | [CardObject](HyperLook/src/HyperLook/CardObject.class#L413), [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L2785), [Field](HyperLook/src/HyperLook/Field.class#L509), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L473), [Text](HyperLook/src/HyperLook/Text.class#L983) | [CardObject.class:107](HyperLook/src/HyperLook/CardObject.class#L107), [CardObject.class:230](HyperLook/src/HyperLook/CardObject.class#L230), [CardObject.class:248](HyperLook/src/HyperLook/CardObject.class#L248), [CardObject.class:257](HyperLook/src/HyperLook/CardObject.class#L257) and 7 more |
| `Remember` | [Field(Dir)](HyperLook/stacks/system/OpenDir.stack#L248), [Field(Dir)](HyperLook/stacks/system/OpenFile.stack#L305), [Field(Dir)](HyperLook/stacks/system/SaveFile.stack#L308) | [OpenDir.stack:59](HyperLook/stacks/system/OpenDir.stack#L59), [OpenFile.stack:111](HyperLook/stacks/system/OpenFile.stack#L111), [SaveFile.stack:118](HyperLook/stacks/system/SaveFile.stack#L118) |
| `RememberSound` | [List(SoundMemory)](SimCity/Stacks/Audio.stack#L314) | [Audio.stack:269](SimCity/Stacks/Audio.stack#L269) |
| `Remove` | [List(q)](HyperLook/stacks/misc/PrinterQueue.stack#L273) | [PrinterQueue.stack:231](HyperLook/stacks/misc/PrinterQueue.stack#L231) |
| `ReplaceModal` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L304), [Stack(SystemProps)](HyperLook/stacks/system/SystemProps.stack#L66), [Stack(PieMenuProps)](SimCity/Stacks/PieMenuProps.stack#L103), [Stack(ClockEditor)](demos/HyperLook-Clocks/ClockEditor.stack#L88) | [stackio.ps:330](HyperLook/src/HyperLook/stackio.ps#L330) |
| `Reset` | [Field(Time)](HyperLook/stacks/misc/PrinterQueue.stack#L152), [List(q)](HyperLook/stacks/misc/PrinterQueue.stack#L257), [Stack(SystemProps)](HyperLook/stacks/system/SystemProps.stack#L44), [Stack(PieMenuProps)](SimCity/Stacks/PieMenuProps.stack#L60), [Stack(HappyProps)](demos/Happy/HappyProps.stack#L11), [Stack(ClockEditor)](demos/HyperLook-Clocks/ClockEditor.stack#L57) | [PrinterQueue.stack:101](HyperLook/stacks/misc/PrinterQueue.stack#L101), [PrinterQueue.stack:120](HyperLook/stacks/misc/PrinterQueue.stack#L120), [PrinterQueue.stack:211](HyperLook/stacks/misc/PrinterQueue.stack#L211), [PrinterQueue.stack:258](HyperLook/stacks/misc/PrinterQueue.stack#L258) and 4 more |
| `Reshape` | [CardObject](HyperLook/src/HyperLook/CardObject.class#L144), [Stack](HyperLook/src/HyperLook/Stack.class#L214), [PieMenu](SimCity/Stacks/PieMenu.class#L54), [SimCityPanel](SimCity/Stacks/SimCityPanel.class#L15), [SimCityPieMenu](SimCity/Stacks/SimCityPieMenu.class#L8) | [Stack.class:162](HyperLook/src/HyperLook/Stack.class#L162) |
| `ResourceDirsChange` | [Stack(ResourceMgr)](HyperLook/stacks/system/ResourceMgr.stack#L8), [List(UserResourceField)](HyperLook/stacks/system/ResourceMgr.stack#L223), [List(SystemResourceField)](HyperLook/stacks/system/ResourceMgr.stack#L442) | [ResourceMgr.stack:9](HyperLook/stacks/system/ResourceMgr.stack#L9), [ResourceMgr.stack:10](HyperLook/stacks/system/ResourceMgr.stack#L10) |
| `ResourceMgr` | — | [util.ps:614](HyperLook/src/HyperLook/util.ps#L614) |
| `ResumeSim` | — | [SimCityBudget.stack:968](SimCity/Stacks/SimCityBudget.stack#L968), [SimCity.script:252](SimCity/Stacks/SimCity.script#L252) |
| `RPanTo` | [SimCityEditorView](SimCity/Stacks/SimCityEditorView.class#L171), [script SimCityEditor.script](SimCity/Stacks/SimCityEditor.script#L37) | [SimCityEditor.script:33](SimCity/Stacks/SimCityEditor.script#L33), [SimCityEditor.script:34](SimCity/Stacks/SimCityEditor.script#L34), [SimCityEditor.script:35](SimCity/Stacks/SimCityEditor.script#L35), [SimCityEditor.script:36](SimCity/Stacks/SimCityEditor.script#L36) and 1 more |
| `SaveCity` | — | [SimCity.script:145](SimCity/Stacks/SimCity.script#L145) |
| `SaveCityAs` | — | [SimCity.script:149](SimCity/Stacks/SimCity.script#L149) |
| `SaveStack` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L210) | [Notepad.stack:155](HyperLook/stacks/misc/Notepad.stack#L155) |
| `Select` | — | [CAM.stack:18](demos/CAM/CAM.stack#L18) |
| `SelectAll` | [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L822), [Field](HyperLook/src/HyperLook/Field.class#L358), [Text](HyperLook/src/HyperLook/Text.class#L648) | [OpenStack.stack:149](HyperLook/stacks/system/OpenStack.stack#L149), [OpenStack.stack:194](HyperLook/stacks/system/OpenStack.stack#L194), [OpenStack.stack:197](HyperLook/stacks/system/OpenStack.stack#L197) |
| `SelectCursor` | [Stack](HyperLook/src/HyperLook/Stack.class#L374), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L522) | [StackFrame.class:532](HyperLook/src/HyperLook/StackFrame.class#L532) |
| `SelectDown` | [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L2045), [Field](HyperLook/src/HyperLook/Field.class#L362), [Text](HyperLook/src/HyperLook/Text.class#L672), [Field(File)](HyperLook/stacks/system/OpenDir.stack#L205), [Field(File)](HyperLook/stacks/system/OpenFile.stack#L263), [Field(File)](HyperLook/stacks/system/SaveFile.stack#L267) and 1 more | [OpenDir.stack:205](HyperLook/stacks/system/OpenDir.stack#L205), [OpenFile.stack:263](HyperLook/stacks/system/OpenFile.stack#L263), [SaveFile.stack:267](HyperLook/stacks/system/SaveFile.stack#L267) |
| `SelectLine` | [Field](HyperLook/src/HyperLook/Field.class#L374), [Text](HyperLook/src/HyperLook/Text.class#L644) | [SaveStack.stack:18](HyperLook/stacks/system/SaveStack.stack#L18) |
| `SelectObject` | [StackEditor](HyperLook/src/HyperLook/StackEditor.class#L46), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L467) | [BackGround.class:121](HyperLook/src/HyperLook/BackGround.class#L121), [Card.class:45](HyperLook/src/HyperLook/Card.class#L45), [StackFrame.class:467](HyperLook/src/HyperLook/StackFrame.class#L467) |
| `SelectUp` | [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L2044), [Field](HyperLook/src/HyperLook/Field.class#L360), [Text](HyperLook/src/HyperLook/Text.class#L660), [Field(File)](HyperLook/stacks/system/OpenDir.stack#L204), [Field(File)](HyperLook/stacks/system/OpenFile.stack#L262), [Field(File)](HyperLook/stacks/system/SaveFile.stack#L266) and 1 more | [OpenDir.stack:204](HyperLook/stacks/system/OpenDir.stack#L204), [OpenFile.stack:262](HyperLook/stacks/system/OpenFile.stack#L262), [SaveFile.stack:266](HyperLook/stacks/system/SaveFile.stack#L266) |
| `SetCityName` | — | [SimCityMap.stack:1539](SimCity/Stacks/SimCityMap.stack#L1539) |
| `SetClipboard` | [Button(CCanvas)](HyperLook/stacks/system/Clipboard.stack#L265) | [Clipboard.stack:102](HyperLook/stacks/system/Clipboard.stack#L102), [Clipboard.stack:108](HyperLook/stacks/system/Clipboard.stack#L108), [Clipboard.stack:114](HyperLook/stacks/system/Clipboard.stack#L114), [Clipboard.stack:120](HyperLook/stacks/system/Clipboard.stack#L120) and 4 more |
| `SetDelay` | — | [SimCityEditor.script:14](SimCity/Stacks/SimCityEditor.script#L14), [SimCityEditor.stack:974](SimCity/Stacks/SimCityEditor.stack#L974) |
| `SetFireFund` | — | [SimCityBudget.stack:915](SimCity/Stacks/SimCityBudget.stack#L915) |
| `SetGameLevel` | — | [SimCityNotice.stack:818](SimCity/Stacks/SimCityNotice.stack#L818), [SimCityMap.stack:1541](SimCity/Stacks/SimCityMap.stack#L1541) |
| `SetGraphRange` | — | [SimCityGraph.stack:499](SimCity/Stacks/SimCityGraph.stack#L499), [SimCityGraph.stack:538](SimCity/Stacks/SimCityGraph.stack#L538) |
| `SetHeatFlow` | — | [SimCityEditor.stack:296](SimCity/Stacks/SimCityEditor.stack#L296), [SimCity.script:88](SimCity/Stacks/SimCity.script#L88), [SimCity.script:99](SimCity/Stacks/SimCity.script#L99), [SimCity.script:109](SimCity/Stacks/SimCity.script#L109) and 2 more |
| `SetHeatSteps` | — | [SimCityEditor.stack:255](SimCity/Stacks/SimCityEditor.stack#L255) |
| `SetMagnification` | [SimCityEditorView](SimCity/Stacks/SimCityEditorView.class#L66), [SimCityEditorView(EditorView)](SimCity/Stacks/SimCityEditor.stack#L341) | [SimCityEditor.script:14](SimCity/Stacks/SimCityEditor.script#L14), [SimCityEditor.stack:690](SimCity/Stacks/SimCityEditor.stack#L690), [SimCitySurveyor.stack:463](SimCity/Stacks/SimCitySurveyor.stack#L463) |
| `SetMapState` | — | [SimCityMapPallet.script:11](SimCity/Stacks/SimCityMapPallet.script#L11) |
| `SetMax` | [SimCityFundSlider](SimCity/Stacks/SimCityFundSlider.class#L65) | [SimCityBudget.script:15](SimCity/Stacks/SimCityBudget.script#L15), [SimCityBudget.script:17](SimCity/Stacks/SimCityBudget.script#L17), [SimCityBudget.script:19](SimCity/Stacks/SimCityBudget.script#L19) |
| `SetMonitorGain` | — | [Audio.stack:516](SimCity/Stacks/Audio.stack#L516) |
| `SetNice` | — | [SimCityEditor.stack:973](SimCity/Stacks/SimCityEditor.stack#L973) |
| `SetOptions` | — | [SimCityEditor.stack:839](SimCity/Stacks/SimCityEditor.stack#L839) |
| `SetOutputPort` | — | [Audio.stack:533](SimCity/Stacks/Audio.stack#L533) |
| `SetPlayGain` | — | [Audio.stack:480](SimCity/Stacks/Audio.stack#L480) |
| `SetPoliceFund` | — | [SimCityBudget.stack:931](SimCity/Stacks/SimCityBudget.stack#L931) |
| `SetPoliceRadius` | — | [SimCityMapPallet.script:60](SimCity/Stacks/SimCityMapPallet.script#L60) |
| `SetPopNRate` | — | [SimCityMapPallet.script:54](SimCity/Stacks/SimCityMapPallet.script#L54) |
| `SetPowerType` | — | [SimCityEditorPallet.script:19](SimCity/Stacks/SimCityEditorPallet.script#L19) |
| `SetQuaking` | [SimCityEditorView](SimCity/Stacks/SimCityEditorView.class#L182) | [SimCityEditor.script:45](SimCity/Stacks/SimCityEditor.script#L45), [SimCityEditor.script:55](SimCity/Stacks/SimCityEditor.script#L55) |
| `SetRecordGain` | — | [Audio.stack:498](SimCity/Stacks/Audio.stack#L498) |
| `SetSpeed` | [Button(MovieField)](HyperLook/stacks/misc/TuringInfo.stack#L830), [CAMView(CAMView)](demos/CAM/LavaLamp.stack#L45) | [SimCity.script:75](SimCity/Stacks/SimCity.script#L75), [SimCity.script:88](SimCity/Stacks/SimCity.script#L88), [SimCity.script:99](SimCity/Stacks/SimCity.script#L99), [SimCity.script:109](SimCity/Stacks/SimCity.script#L109) and 2 more |
| `SetTaxRate` | — | [SimCityBudget.stack:891](SimCity/Stacks/SimCityBudget.stack#L891), [SimCityBudget.stack:895](SimCity/Stacks/SimCityBudget.stack#L895) |
| `SetTransFund` | — | [SimCityBudget.stack:947](SimCity/Stacks/SimCityBudget.stack#L947) |
| `SetVal` | [SimCityMenuButton](SimCity/Stacks/SimCityMenuButton.class#L114), [SimCitySettings](SimCity/Stacks/SimCitySettings.class#L63) | [SimCityEditor.script:12](SimCity/Stacks/SimCityEditor.script#L12), [SimCityEditor.script:13](SimCity/Stacks/SimCityEditor.script#L13) |
| `SetValue` | [Button](HyperLook/src/HyperLook/Button.class#L218), [CardObject](HyperLook/src/HyperLook/CardObject.class#L374), [ColorSelect](HyperLook/src/HyperLook/ColorSelect.class#L74), [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L3426), [Field](HyperLook/src/HyperLook/Field.class#L635), [PullDown](HyperLook/src/HyperLook/PullDown.class#L184) and 26 more | [Notepad.stack:99](HyperLook/stacks/misc/Notepad.stack#L99), [PrinterQueue.stack:171](HyperLook/stacks/misc/PrinterQueue.stack#L171), [PrinterQueue.stack:260](HyperLook/stacks/misc/PrinterQueue.stack#L260), [PrinterQueue.stack:269](HyperLook/stacks/misc/PrinterQueue.stack#L269) and 165 more |
| `SetValueSelection` | — | [OpenDir.stack:99](HyperLook/stacks/system/OpenDir.stack#L99), [OpenFile.stack:78](HyperLook/stacks/system/OpenFile.stack#L78), [SaveFile.stack:77](HyperLook/stacks/system/SaveFile.stack#L77) |
| `SetWandState` | — | [SimCityEditor.script:81](SimCity/Stacks/SimCityEditor.script#L81) |
| `SetZoneType` | — | [SimCityMapPallet.script:48](SimCity/Stacks/SimCityMapPallet.script#L48) |
| `Show` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L32), [CardObject](HyperLook/src/HyperLook/CardObject.class#L102), [Stack](HyperLook/src/HyperLook/Stack.class#L251), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L292), [HLMenu](HyperLook/src/HyperLook/tntmenu.ps#L231), [PieMenu](SimCity/Stacks/PieMenu.class#L60) and 2 more | [stackio.ps:311](HyperLook/src/HyperLook/stackio.ps#L311), [stackio.ps:318](HyperLook/src/HyperLook/stackio.ps#L318), [SimCity.script:52](SimCity/Stacks/SimCity.script#L52), [SimCity.script:70](SimCity/Stacks/SimCity.script#L70) and 18 more |
| `ShowHilite` | [StackEditor](HyperLook/src/HyperLook/StackEditor.class#L48), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L470) | [StackFrame.class:470](HyperLook/src/HyperLook/StackFrame.class#L470) |
| `ShowNotice` | [script SimCity.script](SimCity/Stacks/SimCity.script#L9), [script SimCityNotice.script](SimCity/Stacks/SimCityNotice.script#L10) | [SimCity.script:62](SimCity/Stacks/SimCity.script#L62), [SimCity.script:154](SimCity/Stacks/SimCity.script#L154), [SimCity.script:155](SimCity/Stacks/SimCity.script#L155), [SimCity.script:202](SimCity/Stacks/SimCity.script#L202) and 2 more |
| `ShutUp` | — | [Audio.stack:113](SimCity/Stacks/Audio.stack#L113), [SimCity.script:180](SimCity/Stacks/SimCity.script#L180) |
| `SimCity` | — | [SimCityMap.stack:407](SimCity/Stacks/SimCityMap.stack#L407) |
| `SimCityEditor` | — | [SimCity.script:151](SimCity/Stacks/SimCity.script#L151), [SimCityNotice.stack:1478](SimCity/Stacks/SimCityNotice.stack#L1478), [SimCitySurveyor.script:26](SimCity/Stacks/SimCitySurveyor.script#L26) |
| `SimCityGraph` | — | [SimCity.script:69](SimCity/Stacks/SimCity.script#L69), [SimCity.script:81](SimCity/Stacks/SimCity.script#L81), [SimCity.script:92](SimCity/Stacks/SimCity.script#L92), [SimCity.script:103](SimCity/Stacks/SimCity.script#L103) and 4 more |
| `SimCityMap` | — | [SimCity.script:61](SimCity/Stacks/SimCity.script#L61) |
| `SimCityNotice` | — | [SimCity.script:95](SimCity/Stacks/SimCity.script#L95), [SimCity.script:96](SimCity/Stacks/SimCity.script#L96), [SimCity.script:269](SimCity/Stacks/SimCity.script#L269), [SimCity.script:294](SimCity/Stacks/SimCity.script#L294) and 2 more |
| `StackMgr` | — | [stackio.ps:24](HyperLook/src/HyperLook/stackio.ps#L24), [stackio.ps:26](HyperLook/src/HyperLook/stackio.ps#L26) |
| `StackOnMiddle` | [Stack](HyperLook/src/HyperLook/Stack.class#L260), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L101), [script SimCity.script](SimCity/Stacks/SimCity.script#L8), [script SimCityBudget.script](SimCity/Stacks/SimCityBudget.script#L8), [script SimCityEditor.script](SimCity/Stacks/SimCityEditor.script#L8), [script SimCityEvaluation.script](SimCity/Stacks/SimCityEvaluation.script#L8) and 4 more | [Clipboard.stack:311](HyperLook/stacks/system/Clipboard.stack#L311) |
| `StackReshaped` | [StackEditor](HyperLook/src/HyperLook/StackEditor.class#L37) | [Stack.class:164](HyperLook/src/HyperLook/Stack.class#L164) |
| `StartBulldozer` | — | [SimCityEditorView.class:223](SimCity/Stacks/SimCityEditorView.class#L223) |
| `StartScenario` | [script SimCity.script](SimCity/Stacks/SimCity.script#L77) | [SimCityMap.stack:556](SimCity/Stacks/SimCityMap.stack#L556), [SimCityMap.stack:604](SimCity/Stacks/SimCityMap.stack#L604), [SimCityMap.stack:651](SimCity/Stacks/SimCityMap.stack#L651), [SimCityMap.stack:698](SimCity/Stacks/SimCityMap.stack#L698) and 4 more |
| `StopBulldozer` | — | [SimCityEditorView.class:297](SimCity/Stacks/SimCityEditorView.class#L297) |
| `StopIt` | [Field(SoundName)](SimCity/Stacks/Audio.stack#L276) | [Audio.stack:100](SimCity/Stacks/Audio.stack#L100) |
| `StopSound` | [script SimCity.script](SimCity/Stacks/SimCity.script#L177) | [Audio.stack:277](SimCity/Stacks/Audio.stack#L277), [SimCity.script:178](SimCity/Stacks/SimCity.script#L178) |
| `TARGET` | — | [HappyProps.stack:76](demos/Happy/HappyProps.stack#L76), [HappyProps.stack:90](demos/Happy/HappyProps.stack#L90) |
| `ThirdView3` | — | [SimCitySurveyor.script:9](SimCity/Stacks/SimCitySurveyor.script#L9) |
| `ToBack` | [CardObject](HyperLook/src/HyperLook/CardObject.class#L117), [Stack](HyperLook/src/HyperLook/Stack.class#L193), [SimCityPanel](SimCity/Stacks/SimCityPanel.class#L52), [Stack(HappyProps)](demos/Happy/HappyProps.stack#L16) | [SimCityWMMenu.script:17](SimCity/Stacks/SimCityWMMenu.script#L17), [HappyProps.stack:16](demos/Happy/HappyProps.stack#L16) |
| `ToFront` | [CardObject](HyperLook/src/HyperLook/CardObject.class#L114), [Stack](HyperLook/src/HyperLook/Stack.class#L196), [SimCityPanel](SimCity/Stacks/SimCityPanel.class#L51), [Stack(HappyProps)](demos/Happy/HappyProps.stack#L17) | [SimCity.stack:768](SimCity/Stacks/SimCity.stack#L768), [SimCityBudget.stack:253](SimCity/Stacks/SimCityBudget.stack#L253), [SimCityBudget.stack:301](SimCity/Stacks/SimCityBudget.stack#L301), [SimCityBudget.stack:324](SimCity/Stacks/SimCityBudget.stack#L324) and 40 more |
| `ToolDragTo` | — | [SimCityEditorView.class:290](SimCity/Stacks/SimCityEditorView.class#L290) |
| `ToolMoveTo` | — | [SimCityEditorView.class:242](SimCity/Stacks/SimCityEditorView.class#L242) |
| `ToolStop` | — | [SimCityEditorView.class:295](SimCity/Stacks/SimCityEditorView.class#L295) |
| `Try` | [Stack(PieMenuProps)](SimCity/Stacks/PieMenuProps.stack#L68) | [PieMenuProps.stack:272](SimCity/Stacks/PieMenuProps.stack#L272) |
| `Update` | [CardObject](HyperLook/src/HyperLook/CardObject.class#L87), [SimCityPanel](SimCity/Stacks/SimCityPanel.class#L55) | [BackGround.class:96](HyperLook/src/HyperLook/BackGround.class#L96), [BackGround.class:101](HyperLook/src/HyperLook/BackGround.class#L101) |
| `UpdateBudget` | — | [SimCityEditor.stack:1010](SimCity/Stacks/SimCityEditor.stack#L1010) |
| `UpdateEvaluation` | — | [SimCityEditor.stack:1011](SimCity/Stacks/SimCityEditor.stack#L1011) |
| `WaitCursor` | [StackEditor](HyperLook/src/HyperLook/StackEditor.class#L35), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L525) | [StackFrame.class:526](HyperLook/src/HyperLook/StackFrame.class#L526) |
| `WidePathAll` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L66) | [BackGround.class:65](HyperLook/src/HyperLook/BackGround.class#L65), [StackFrame.class:363](HyperLook/src/HyperLook/StackFrame.class#L363) |
| `Wiggle` | [script SimCity.script](SimCity/Stacks/SimCity.script#L10), [script SimCityNotice.script](SimCity/Stacks/SimCityNotice.script#L11) | [SimCity.stack:229](SimCity/Stacks/SimCity.stack#L229), [SimCityNotice.stack:235](SimCity/Stacks/SimCityNotice.stack#L235) |
| `ZapSelected` | [List(Trash)](HyperLook/stacks/system/StackMgr.stack#L128) | [StackMgr.stack:192](HyperLook/stacks/system/StackMgr.stack#L192) |

## NeWS methods

Methods sent with `send` to NeWS and TNT objects, with how often and where first.

| Method | Sends | First |
|---|---|---|
| `3D?` | 2 | [SimTNTFixes.script:318](SimCity/Stacks/SimTNTFixes.script#L318) |
| `?Reveal` | 1 | [pie.ps:1197](SimCity/Stacks/pie.ps#L1197) |
| `?validate` | 7 | [pie.ps:202](SimCity/Stacks/pie.ps#L202) |
| `activate` | 6 | [tntcanvas.ps:113](HyperLook/src/HyperLook/tntcanvas.ps#L113) |
| `ActivateDependents` | 1 | [pie.ps:1162](SimCity/Stacks/pie.ps#L1162) |
| `activatefullscreen` | 1 | [pie.ps:1159](SimCity/Stacks/pie.ps#L1159) |
| `addclient` | 10 | [tntcanvas.ps:107](HyperLook/src/HyperLook/tntcanvas.ps#L107) |
| `addforwarder` | 1 | [tntcanvas.ps:112](HyperLook/src/HyperLook/tntcanvas.ps#L112) |
| `addnoticer` | 1 | [tntcanvas.ps:111](HyperLook/src/HyperLook/tntcanvas.ps#L111) |
| `allcolors` | 2 | [SimTNTFixes.script:322](SimCity/Stacks/SimTNTFixes.script#L322) |
| `Apply` | 4 | [SystemProps.stack:54](HyperLook/stacks/system/SystemProps.stack#L54) |
| `b` | 1 | [ColorPallet.stack:24](HyperLook/stacks/system/ColorPallet.stack#L24) |
| `bbox` | 3 | [SimCity.script:21](SimCity/Stacks/SimCity.script#L21) |
| `CalcRect` | 2 | [pie.ps:425](SimCity/Stacks/pie.ps#L425) |
| `CancelNotify` | 5 | [pie.ps:1061](SimCity/Stacks/pie.ps#L1061) |
| `Changed?` | 3 | [SystemProps.stack:19](HyperLook/stacks/system/SystemProps.stack#L19) |
| `Check` | 4 | [SystemProps.stack:49](HyperLook/stacks/system/SystemProps.stack#L49) |
| `choicemode` | 5 | [SimCityMenuButton.class:95](SimCity/Stacks/SimCityMenuButton.class#L95) |
| `class` | 4 | [fixes.ps:59](HyperLook/src/HyperLook/fixes.ps#L59) |
| `ClassHelpText` | 1 | [Card.class:26](HyperLook/src/HyperLook/Card.class#L26) |
| `classname` | 4 | [CardObject.class:419](HyperLook/src/HyperLook/CardObject.class#L419) |
| `ClassName` | 1 | [PostScriptError.stack:74](HyperLook/stacks/system/PostScriptError.stack#L74) |
| `ClearOverlay` | 4 | [pie.ps:630](SimCity/Stacks/pie.ps#L630) |
| `clientlist` | 1 | [SimTNTFixes.script:279](SimCity/Stacks/SimTNTFixes.script#L279) |
| `ClientStatus` | 1 | [SimCity.script:159](SimCity/Stacks/SimCity.script#L159) |
| `clone` | 5 | [Card.class:33](HyperLook/src/HyperLook/Card.class#L33) |
| `CloseStack` | 1 | [HyperDraw.stack:22](HyperLook/stacks/system/HyperDraw.stack#L22) |
| `colors` | 2 | [SimTNTFixes.script:320](SimCity/Stacks/SimTNTFixes.script#L320) |
| `compileclass` | 1 | [fixes.ps:66](HyperLook/src/HyperLook/fixes.ps#L66) |
| `CurrentCard` | 5 | [CardObject.class:436](HyperLook/src/HyperLook/CardObject.class#L436) |
| `CurrentClient` | 1 | [pie.ps:748](SimCity/Stacks/pie.ps#L748) |
| `currentfocus` | 3 | [tntcanvas.ps:62](HyperLook/src/HyperLook/tntcanvas.ps#L62) |
| `CurrentMenu` | 2 | [pie.ps:662](SimCity/Stacks/pie.ps#L662) |
| `damage` | 6 | [SimCity.script:36](SimCity/Stacks/SimCity.script#L36) |
| `deactivate` | 4 | [tntcanvas.ps:120](HyperLook/src/HyperLook/tntcanvas.ps#L120) |
| `DeactivateDependents` | 1 | [pie.ps:1183](SimCity/Stacks/pie.ps#L1183) |
| `deactivatefullscreen` | 1 | [pie.ps:1181](SimCity/Stacks/pie.ps#L1181) |
| `default` | 4 | [SimCityMenuButton.class:84](SimCity/Stacks/SimCityMenuButton.class#L84) |
| `DefaultTarget` | 1 | [pie.ps:914](SimCity/Stacks/pie.ps#L914) |
| `deliver` | 2 | [class.ps:63](HyperLook/src/HyperLook/class.ps#L63) |
| `destroy` | 20 | [BackGround.class:90](HyperLook/src/HyperLook/BackGround.class#L90) |
| `destroyobj` | 4 | [BackGround.class:88](HyperLook/src/HyperLook/BackGround.class#L88) |
| `Dir` | 3 | [OpenDir.stack:193](HyperLook/stacks/system/OpenDir.stack#L193) |
| `Dirs` | 3 | [OpenDir.stack:197](HyperLook/stacks/system/OpenDir.stack#L197) |
| `Draw` | 1 | [BackGround.class:57](HyperLook/src/HyperLook/BackGround.class#L57) |
| `DrawSelect` | 1 | [Stack.class:190](HyperLook/src/HyperLook/Stack.class#L190) |
| `EventInRegion?` | 1 | [pie.ps:1432](SimCity/Stacks/pie.ps#L1432) |
| `eventmgr` | 2 | [SimCityPanel.class:40](SimCity/Stacks/SimCityPanel.class#L40) |
| `ExecDone` | 2 | [pie.ps:1325](SimCity/Stacks/pie.ps#L1325) |
| `ExecuteNotifier` | 3 | [SimCityTextField.class:30](SimCity/Stacks/SimCityTextField.class#L30) |
| `FaceDrawing` | 1 | [ClockEditor.stack:139](demos/HyperLook-Clocks/ClockEditor.stack#L139) |
| `FindTargetObject` | 1 | [Stack.class:273](HyperLook/src/HyperLook/Stack.class#L273) |
| `FixAll` | 1 | [pie.ps:518](SimCity/Stacks/pie.ps#L518) |
| `FocusRank` | 2 | [StackFrame.class:485](HyperLook/src/HyperLook/StackFrame.class#L485) |
| `framebufferof` | 13 | [PieMenu.class:105](SimCity/Stacks/PieMenu.class#L105) |
| `g` | 1 | [ColorPallet.stack:23](HyperLook/stacks/system/ColorPallet.stack#L23) |
| `GenDraw` | 1 | [CAMView.class:107](demos/CAM/CAMView.class#L107) |
| `GetVal` | 1 | [SimCityMap.stack:1540](SimCity/Stacks/SimCityMap.stack#L1540) |
| `grab` | 1 | [CAMView.class:81](demos/CAM/CAMView.class#L81) |
| `HandleDown` | 1 | [tntmenu.ps:227](HyperLook/src/HyperLook/tntmenu.ps#L227) |
| `HandleDrag` | 1 | [tntmenu.ps:228](HyperLook/src/HyperLook/tntmenu.ps#L228) |
| `HandleObsoleteTarget` | 1 | [pie.ps:905](SimCity/Stacks/pie.ps#L905) |
| `HandleUp` | 1 | [tntmenu.ps:228](HyperLook/src/HyperLook/tntmenu.ps#L228) |
| `helpable?` | 2 | [SimTNTFixes.script:329](SimCity/Stacks/SimTNTFixes.script#L329) |
| `HLKey` | 4 | [tntcanvas.ps:68](HyperLook/src/HyperLook/tntcanvas.ps#L68) |
| `HourHandDrawing` | 1 | [ClockEditor.stack:205](demos/HyperLook-Clocks/ClockEditor.stack#L205) |
| `inhibitfocus` | 1 | [SimTNTTextField.class:15](SimCity/Stacks/SimTNTTextField.class#L15) |
| `InitPieMenu` | 1 | [pie.ps:1398](SimCity/Stacks/pie.ps#L1398) |
| `insertcharacter` | 1 | [SimCityTextField.class:28](SimCity/Stacks/SimCityTextField.class#L28) |
| `insertitem` | 1 | [tntmenu.ps:428](HyperLook/src/HyperLook/tntmenu.ps#L428) |
| `installmethod` | 25 | [fixes.ps:84](HyperLook/src/HyperLook/fixes.ps#L84) |
| `invalidate` | 19 | [fixes.ps:69](HyperLook/src/HyperLook/fixes.ps#L69) |
| `Invalidate` | 1 | [PieMenuProps.stack:72](SimCity/Stacks/PieMenuProps.stack#L72) |
| `item` | 6 | [SimCityMenuButton.class:98](SimCity/Stacks/SimCityMenuButton.class#L98) |
| `Item` | 6 | [pie.ps:236](SimCity/Stacks/pie.ps#L236) |
| `itemcount` | 12 | [SimCityMenuButton.class:122](SimCity/Stacks/SimCityMenuButton.class#L122) |
| `itemlist+layout` | 2 | [SimTNTFixes.script:325](SimCity/Stacks/SimTNTFixes.script#L325) |
| `ItemOutline` | 1 | [PieMenuProps.stack:147](SimCity/Stacks/PieMenuProps.stack#L147) |
| `KeyStart` | 1 | [SimTNTTextField.class:21](SimCity/Stacks/SimTNTTextField.class#L21) |
| `kick` | 2 | [SharedModel.class:95](SimCity/Stacks/SharedModel.class#L95) |
| `label` | 1 | [SimTNTFixes.script:345](SimCity/Stacks/SimTNTFixes.script#L345) |
| `Layout` | 1 | [pie.ps:327](SimCity/Stacks/pie.ps#L327) |
| `LayoutInit` | 1 | [pie.ps:342](SimCity/Stacks/pie.ps#L342) |
| `LayoutItemRadius` | 1 | [pie.ps:344](SimCity/Stacks/pie.ps#L344) |
| `LayoutOuterRadius` | 1 | [pie.ps:345](SimCity/Stacks/pie.ps#L345) |
| `layoutparameters` | 2 | [SimTNTFixes.script:310](SimCity/Stacks/SimTNTFixes.script#L310) |
| `LayoutValidateItems` | 1 | [pie.ps:343](SimCity/Stacks/pie.ps#L343) |
| `load` | 2 | [capture.ps:70](HyperLook/src/HyperLook/capture.ps#L70) |
| `location` | 9 | [SimCityFundSlider.class:81](SimCity/Stacks/SimCityFundSlider.class#L81) |
| `map` | 9 | [tntcanvas.ps:213](HyperLook/src/HyperLook/tntcanvas.ps#L213) |
| `markitem` | 5 | [DrawTool.class:2969](HyperLook/src/HyperLook/DrawTool.class#L2969) |
| `MenuKeySelect` | 1 | [tntmenu.ps:329](HyperLook/src/HyperLook/tntmenu.ps#L329) |
| `MenuSelect` | 1 | [tntmenu.ps:217](HyperLook/src/HyperLook/tntmenu.ps#L217) |
| `MenuSelectItem` | 3 | [tntmenu.ps:200](HyperLook/src/HyperLook/tntmenu.ps#L200) |
| `MenuStart` | 3 | [SimTNTPanel.class:15](SimCity/Stacks/SimTNTPanel.class#L15) |
| `MetaKey` | 3 | [DrawTool.class:3006](HyperLook/src/HyperLook/DrawTool.class#L3006) |
| `minsize` | 7 | [SimCityFundSlider.class:75](SimCity/Stacks/SimCityFundSlider.class#L75) |
| `MinuteHandDrawing` | 1 | [ClockEditor.stack:246](demos/HyperLook-Clocks/ClockEditor.stack#L246) |
| `modifierdown?` | 16 | [DrawTool.class:116](HyperLook/src/HyperLook/DrawTool.class#L116) |
| `move` | 3 | [tntcanvas.ps:232](HyperLook/src/HyperLook/tntcanvas.ps#L232) |
| `mymodel` | 2 | [SharedModel.class:107](SimCity/Stacks/SharedModel.class#L107) |
| `MyStack` | 6 | [PieMenuProps.stack:82](SimCity/Stacks/PieMenuProps.stack#L82) |
| `NameObject` | 2 | [BackGround.class:109](HyperLook/src/HyperLook/BackGround.class#L109) |
| `new` | 66 | [DrawTool.class:124](HyperLook/src/HyperLook/DrawTool.class#L124) |
| `NewInit` | 8 | [RootObject.class:116](HyperLook/src/HyperLook/RootObject.class#L116) |
| `NewItem` | 8 | [fixes.ps:72](HyperLook/src/HyperLook/fixes.ps#L72) |
| `NewMagic` | 2 | [SharedModel.class:31](SimCity/Stacks/SharedModel.class#L31) |
| `NormalCursor` | 1 | [CardObject.class:360](HyperLook/src/HyperLook/CardObject.class#L360) |
| `notifier` | 2 | [SimTNTFixes.script:326](SimCity/Stacks/SimTNTFixes.script#L326) |
| `NotifyItem` | 1 | [pie.ps:812](SimCity/Stacks/pie.ps#L812) |
| `ObjectName` | 1 | [Notepad.stack:153](HyperLook/stacks/misc/Notepad.stack#L153) |
| `ObjectProps` | 2 | [HappyProps.stack:76](demos/Happy/HappyProps.stack#L76) |
| `ObjectString` | 1 | [util.ps:122](HyperLook/src/HyperLook/util.ps#L122) |
| `Obscured?` | 1 | [Stack.class:201](HyperLook/src/HyperLook/Stack.class#L201) |
| `OnAscii` | 5 | [OpenDir.stack:173](HyperLook/stacks/system/OpenDir.stack#L173) |
| `OnClose` | 5 | [StackFrame.class:285](HyperLook/src/HyperLook/StackFrame.class#L285) |
| `OnMouse` | 19 | [ButtonIdeas.stack:27](HyperLook/stacks/misc/ButtonIdeas.stack#L27) |
| `OnOpen` | 9 | [StackFrame.class:278](HyperLook/src/HyperLook/StackFrame.class#L278) |
| `Open` | 2 | [OpenDir.stack:192](HyperLook/stacks/system/OpenDir.stack#L192) |
| `OutlineOK?` | 1 | [PieMenuProps.stack:149](SimCity/Stacks/PieMenuProps.stack#L149) |
| `OverlayPreview` | 1 | [pie.ps:776](SimCity/Stacks/pie.ps#L776) |
| `Paint` | 1 | [tntcanvas.ps:143](HyperLook/src/HyperLook/tntcanvas.ps#L143) |
| `paint` | 4 | [SimCityMenuButton.class:77](SimCity/Stacks/SimCityMenuButton.class#L77) |
| `PaintCurrentValue` | 2 | [pie.ps:737](SimCity/Stacks/pie.ps#L737) |
| `PaintFrame` | 2 | [pie.ps:526](SimCity/Stacks/pie.ps#L526) |
| `PaintItems` | 2 | [pie.ps:527](SimCity/Stacks/pie.ps#L527) |
| `PaintView` | 1 | [SimCityEditorView.class:143](SimCity/Stacks/SimCityEditorView.class#L143) |
| `PanStop` | 1 | [SimCityMapView.class:49](SimCity/Stacks/SimCityMapView.class#L49) |
| `PieCancel` | 1 | [pie.ps:745](SimCity/Stacks/pie.ps#L745) |
| `PieMenuStart` | 4 | [pie.ps:1153](SimCity/Stacks/pie.ps#L1153) |
| `PieMenuStop` | 3 | [pie.ps:749](SimCity/Stacks/pie.ps#L749) |
| `PieMotion` | 7 | [PieMenu.class:130](SimCity/Stacks/PieMenu.class#L130) |
| `PieStart` | 2 | [pie.ps:610](SimCity/Stacks/pie.ps#L610) |
| `PieStop` | 1 | [pie.ps:745](SimCity/Stacks/pie.ps#L745) |
| `PieTrack` | 2 | [pie.ps:1284](SimCity/Stacks/pie.ps#L1284) |
| `pinnable?` | 1 | [SimTNTFixes.script:374](SimCity/Stacks/SimTNTFixes.script#L374) |
| `pinnedlabel` | 1 | [SimTNTFixes.script:346](SimCity/Stacks/SimTNTFixes.script#L346) |
| `place` | 1 | [pie.ps:945](SimCity/Stacks/pie.ps#L945) |
| `placement` | 2 | [SimTNTFixes.script:293](SimCity/Stacks/SimTNTFixes.script#L293) |
| `PointInItem?` | 1 | [pie.ps:268](SimCity/Stacks/pie.ps#L268) |
| `pointtoitem` | 2 | [pie.ps:272](SimCity/Stacks/pie.ps#L272) |
| `popdown` | 6 | [tntmenu.ps:184](HyperLook/src/HyperLook/tntmenu.ps#L184) |
| `popup` | 3 | [tntmenu.ps:182](HyperLook/src/HyperLook/tntmenu.ps#L182) |
| `preferredsize` | 6 | [SimCityFundSlider.class:82](SimCity/Stacks/SimCityFundSlider.class#L82) |
| `PreviewItem` | 1 | [pie.ps:778](SimCity/Stacks/pie.ps#L778) |
| `printer` | 2 | [PrinterQueue.stack:245](HyperLook/stacks/misc/PrinterQueue.stack#L245) |
| `promote` | 8 | [stackio.ps:447](HyperLook/src/HyperLook/stackio.ps#L447) |
| `properties` | 2 | [SimTNTFixes.script:301](SimCity/Stacks/SimTNTFixes.script#L301) |
| `r` | 1 | [ColorPallet.stack:22](HyperLook/stacks/system/ColorPallet.stack#L22) |
| `Radius` | 1 | [pie.ps:1256](SimCity/Stacks/pie.ps#L1256) |
| `range` | 2 | [SimCityFundSlider.class:37](SimCity/Stacks/SimCityFundSlider.class#L37) |
| `regionclientlist` | 1 | [pie.ps:1431](SimCity/Stacks/pie.ps#L1431) |
| `ReInit` | 2 | [RootObject.class:116](HyperLook/src/HyperLook/RootObject.class#L116) |
| `removeclient` | 2 | [pie.ps:890](SimCity/Stacks/pie.ps#L890) |
| `removeforwarder` | 1 | [tntcanvas.ps:118](HyperLook/src/HyperLook/tntcanvas.ps#L118) |
| `removenoticer` | 1 | [tntcanvas.ps:117](HyperLook/src/HyperLook/tntcanvas.ps#L117) |
| `repaint` | 1 | [tntmenu.ps:28](HyperLook/src/HyperLook/tntmenu.ps#L28) |
| `reshape` | 10 | [tntcanvas.ps:227](HyperLook/src/HyperLook/tntcanvas.ps#L227) |
| `Reveal` | 1 | [pie.ps:625](SimCity/Stacks/pie.ps#L625) |
| `RevealLater` | 3 | [pie.ps:1231](SimCity/Stacks/pie.ps#L1231) |
| `RevealNow` | 3 | [pie.ps:1189](SimCity/Stacks/pie.ps#L1189) |
| `Save` | 1 | [SaveFile.stack:254](HyperLook/stacks/system/SaveFile.stack#L254) |
| `SaveStackToFile` | 1 | [SaveStack.stack:29](HyperLook/stacks/system/SaveStack.stack#L29) |
| `SelectCursor` | 1 | [Stack.class:374](HyperLook/src/HyperLook/Stack.class#L374) |
| `SelectionStart` | 1 | [SimTNTTextField.class:19](SimCity/Stacks/SimTNTTextField.class#L19) |
| `sendtarget` | 1 | [PieMenu.class:131](SimCity/Stacks/PieMenu.class#L131) |
| `SendToX?` | 1 | [tntcanvas.ps:75](HyperLook/src/HyperLook/tntcanvas.ps#L75) |
| `set3D` | 1 | [SimTNTFixes.script:392](SimCity/Stacks/SimTNTFixes.script#L392) |
| `setabbreviated` | 1 | [SimCityMenuButton.class:56](SimCity/Stacks/SimCityMenuButton.class#L56) |
| `setchoicemode` | 2 | [SimCityMenuButton.class:71](SimCity/Stacks/SimCityMenuButton.class#L71) |
| `setcolors` | 8 | [PieMenu.class:108](SimCity/Stacks/PieMenu.class#L108) |
| `SetCurrentValue` | 3 | [pie.ps:262](SimCity/Stacks/pie.ps#L262) |
| `setcursor` | 4 | [PieMenu.class:84](SimCity/Stacks/PieMenu.class#L84) |
| `setdefault` | 2 | [SimCityMenuButton.class:70](SimCity/Stacks/SimCityMenuButton.class#L70) |
| `setdelta` | 2 | [SimCityFundSlider.class:14](SimCity/Stacks/SimCityFundSlider.class#L14) |
| `setendboxes` | 1 | [SimCityFundSlider.class:28](SimCity/Stacks/SimCityFundSlider.class#L28) |
| `SetFontMenu` | 1 | [SystemProps.stack:175](HyperLook/stacks/system/SystemProps.stack#L175) |
| `setfuture` | 1 | [CAM.class:4](demos/CAM/CAM.class#L4) |
| `setinitialangle` | 1 | [PieMenu.class:109](SimCity/Stacks/PieMenu.class#L109) |
| `setinvoker` | 3 | [pie.ps:85](SimCity/Stacks/pie.ps#L85) |
| `setitemlist` | 8 | [PieMenu.class:128](SimCity/Stacks/PieMenu.class#L128) |
| `SetItemOutline` | 1 | [PieMenuProps.stack:150](SimCity/Stacks/PieMenuProps.stack#L150) |
| `setjustification` | 1 | [SimCitySettings.class:37](SimCity/Stacks/SimCitySettings.class#L37) |
| `setlabel` | 1 | [pie.ps:942](SimCity/Stacks/pie.ps#L942) |
| `SetLayoutData` | 2 | [fixes.ps:73](HyperLook/src/HyperLook/fixes.ps#L73) |
| `setlayoutparameters` | 1 | [SimCitySettings.class:38](SimCity/Stacks/SimCitySettings.class#L38) |
| `SetMagnification` | 1 | [SimCityEditor.stack:342](SimCity/Stacks/SimCityEditor.stack#L342) |
| `setmenu` | 1 | [DrawTool.class:203](HyperLook/src/HyperLook/DrawTool.class#L203) |
| `setminimumvisible` | 1 | [SimCityFundSlider.class:18](SimCity/Stacks/SimCityFundSlider.class#L18) |
| `setnotifier` | 7 | [SimCityFundSlider.class:20](SimCity/Stacks/SimCityFundSlider.class#L20) |
| `setpast` | 1 | [CAM.class:5](demos/CAM/CAM.class#L5) |
| `setpiemenu` | 3 | [PieMenu.class:87](SimCity/Stacks/PieMenu.class#L87) |
| `setpinnable` | 1 | [SimCityMenuButton.class:73](SimCity/Stacks/SimCityMenuButton.class#L73) |
| `setpinnedlabel` | 1 | [SimCityMenuButton.class:74](SimCity/Stacks/SimCityMenuButton.class#L74) |
| `setpreviewer` | 1 | [SimCityFundSlider.class:32](SimCity/Stacks/SimCityFundSlider.class#L32) |
| `setrange` | 3 | [SimCityFundSlider.class:13](SimCity/Stacks/SimCityFundSlider.class#L13) |
| `SetScript` | 2 | [BackGround.class:49](HyperLook/src/HyperLook/BackGround.class#L49) |
| `setselection` | 1 | [Clipboard.stack:100](HyperLook/stacks/system/Clipboard.stack#L100) |
| `settarget` | 10 | [PieMenu.class:86](SimCity/Stacks/PieMenu.class#L86) |
| `settextfont` | 6 | [SimCityFundSlider.class:17](SimCity/Stacks/SimCityFundSlider.class#L17) |
| `settickmarks` | 1 | [SimCityFundSlider.class:29](SimCity/Stacks/SimCityFundSlider.class#L29) |
| `settrackable` | 1 | [tntcanvas.ps:127](HyperLook/src/HyperLook/tntcanvas.ps#L127) |
| `SetValue` | 15 | [PrinterQueue.stack:207](HyperLook/stacks/misc/PrinterQueue.stack#L207) |
| `setvalue` | 18 | [SimCityFundSlider.class:15](SimCity/Stacks/SimCityFundSlider.class#L15) |
| `Show` | 4 | [DrawTool.class:2994](HyperLook/src/HyperLook/DrawTool.class#L2994) |
| `showat` | 1 | [pie.ps:1230](SimCity/Stacks/pie.ps#L1230) |
| `Showing?` | 3 | [StackFrame.class:137](HyperLook/src/HyperLook/StackFrame.class#L137) |
| `showxy` | 2 | [PullDown.class:159](HyperLook/src/HyperLook/PullDown.class#L159) |
| `SimCity` | 2 | [SimCity.script:54](SimCity/Stacks/SimCity.script#L54) |
| `SimCityEditor` | 1 | [SimCity.script:181](SimCity/Stacks/SimCity.script#L181) |
| `SimCityMap` | 1 | [SimCity.script:393](SimCity/Stacks/SimCity.script#L393) |
| `SimCityNotice` | 2 | [SimCity.script:233](SimCity/Stacks/SimCity.script#L233) |
| `size` | 10 | [SimCity.script:27](SimCity/Stacks/SimCity.script#L27) |
| `StackColor` | 3 | [Clocks.stack:249](HyperLook/stacks/misc/Clocks.stack#L249) |
| `StackOnAscii` | 1 | [Stack.class:271](HyperLook/src/HyperLook/Stack.class#L271) |
| `StackOnAsciiUp` | 1 | [Stack.class:272](HyperLook/src/HyperLook/Stack.class#L272) |
| `StackOnLeft` | 1 | [Stack.class:258](HyperLook/src/HyperLook/Stack.class#L258) |
| `StackOnMeta` | 1 | [Stack.class:268](HyperLook/src/HyperLook/Stack.class#L268) |
| `StackOnMiddle` | 1 | [Stack.class:262](HyperLook/src/HyperLook/Stack.class#L262) |
| `StackOnRight` | 1 | [Stack.class:265](HyperLook/src/HyperLook/Stack.class#L265) |
| `StartMenuTracking` | 1 | [pie.ps:1161](SimCity/Stacks/pie.ps#L1161) |
| `StipplePath` | 3 | [SimTNTFixes.script:429](SimCity/Stacks/SimTNTFixes.script#L429) |
| `StrokeCanvas` | 1 | [Stack.class:186](HyperLook/src/HyperLook/Stack.class#L186) |
| `SubClasses` | 1 | [DocBrowser.script:122](HyperLook/stacks/system/DocBrowser.script#L122) |
| `submenu` | 1 | [pie.ps:1299](SimCity/Stacks/pie.ps#L1299) |
| `superclasses` | 3 | [CardObject.class:417](HyperLook/src/HyperLook/CardObject.class#L417) |
| `target` | 2 | [pie.ps:913](SimCity/Stacks/pie.ps#L913) |
| `textfont` | 4 | [SimTNTFixes.script:314](SimCity/Stacks/SimTNTFixes.script#L314) |
| `ThrowPie` | 1 | [pie.ps:670](SimCity/Stacks/pie.ps#L670) |
| `ToBack` | 1 | [SimCityPanel.class:52](SimCity/Stacks/SimCityPanel.class#L52) |
| `tobottom` | 1 | [SimCityPanel.class:52](SimCity/Stacks/SimCityPanel.class#L52) |
| `ToFront` | 1 | [SimCityPanel.class:51](SimCity/Stacks/SimCityPanel.class#L51) |
| `totop` | 4 | [SimCity.script:23](SimCity/Stacks/SimCity.script#L23) |
| `TrackCancel` | 1 | [track.ps:143](HyperLook/src/HyperLook/track.ps#L143) |
| `TrackMotion` | 2 | [track.ps:152](HyperLook/src/HyperLook/track.ps#L152) |
| `TrackStart` | 6 | [track.ps:105](HyperLook/src/HyperLook/track.ps#L105) |
| `TrackStop` | 1 | [track.ps:137](HyperLook/src/HyperLook/track.ps#L137) |
| `understands?` | 1 | [pie.ps:920](SimCity/Stacks/pie.ps#L920) |
| `unmap` | 10 | [tntmenu.ps:248](HyperLook/src/HyperLook/tntmenu.ps#L248) |
| `unmarkall` | 5 | [DrawTool.class:2965](HyperLook/src/HyperLook/DrawTool.class#L2965) |
| `unpin` | 1 | [SimCityMenuButton.class:84](SimCity/Stacks/SimCityMenuButton.class#L84) |
| `Untitled?` | 2 | [ExitHyperLook.stack:27](HyperLook/stacks/system/ExitHyperLook.stack#L27) |
| `untrigger` | 1 | [pie.ps:1346](SimCity/Stacks/pie.ps#L1346) |
| `update` | 1 | [CAMView.class:85](demos/CAM/CAMView.class#L85) |
| `UpdateModel` | 2 | [SharedModel.class:109](SimCity/Stacks/SharedModel.class#L109) |
| `Validate` | 4 | [SimCityFundSlider.class:92](SimCity/Stacks/SimCityFundSlider.class#L92) |
| `validate` | 1 | [pie.ps:328](SimCity/Stacks/pie.ps#L328) |
| `ValidatePanel` | 1 | [SimCityPanel.class:104](SimCity/Stacks/SimCityPanel.class#L104) |
| `value` | 17 | [SimCityFundSlider.class:58](SimCity/Stacks/SimCityFundSlider.class#L58) |
| `Value` | 1 | [SimCityMap.stack:1538](SimCity/Stacks/SimCityMap.stack#L1538) |
| `visualstate` | 2 | [SimTNTFixes.script:331](SimCity/Stacks/SimTNTFixes.script#L331) |
| `WaitCursor` | 1 | [CardObject.class:349](HyperLook/src/HyperLook/CardObject.class#L349) |
| `WidePath` | 1 | [BackGround.class:66](HyperLook/src/HyperLook/BackGround.class#L66) |
| `Width` | 6 | [SimCitySurveyor.stack:592](SimCity/Stacks/SimCitySurveyor.stack#L592) |

↑ [Funtime](README.md)
