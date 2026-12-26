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
| [BackGround](#class-background) | GraphObject | [HyperLook/src/HyperLook/BackGround.class:76](HyperLook/src/HyperLook/BackGround.class#L76) | This is the background class. |
| [Button](#class-button) | CardObject | [HyperLook/src/HyperLook/Button.class:82](HyperLook/src/HyperLook/Button.class#L82) | This is the button class, implementing push buttons, buttons with single and multiple dra… |
| [Card](#class-card) | BackGround | [HyperLook/src/HyperLook/Card.class:67](HyperLook/src/HyperLook/Card.class#L67) | This is the card class. |
| [CardObject](#class-cardobject) | GraphObject | [HyperLook/src/HyperLook/CardObject.class:96](HyperLook/src/HyperLook/CardObject.class#L96) | This is the card object class. |
| [ClassHLCanvas](#class-classhlcanvas) | ClassTrackingCanvas | [HyperLook/src/HyperLook/tntcanvas.ps:63](HyperLook/src/HyperLook/tntcanvas.ps#L63) | This is a canvas that handles HyperLook callbacks. |
| [ClassHLMenuCanvas](#class-classhlmenucanvas) | HyperLook, ClassCanvas | [HyperLook/src/HyperLook/tntmenu.ps:63](HyperLook/src/HyperLook/tntmenu.ps#L63) | This is a canvas that handles HyperLook menus. |
| [ClassTrackingCanvas](#class-classtrackingcanvas) | ClassCanvas, HyperLook | [HyperLook/src/HyperLook/track.ps:119](HyperLook/src/HyperLook/track.ps#L119) | This is a canvas that handles HyperLook tracking. |
| [ColorSelect](#class-colorselect) | CardObject | [HyperLook/src/HyperLook/ColorSelect.class:62](HyperLook/src/HyperLook/ColorSelect.class#L62) | This is the color selector class. |
| [DrawTool](#class-drawtool) | CardObject | [HyperLook/src/HyperLook/DrawTool.class:161](HyperLook/src/HyperLook/DrawTool.class#L161) | This is the drawing editor class. |
| [Field](#class-field) | CardObject | [HyperLook/src/HyperLook/Field.class:107](HyperLook/src/HyperLook/Field.class#L107) | This is a text field. |
| [GraphObject](#class-graphobject) | RootObject | [HyperLook/src/HyperLook/GraphObject.class:76](HyperLook/src/HyperLook/GraphObject.class#L76) | This is the graphical object class. |
| [HLMenu](#class-hlmenu) | HyperLook, ClassObject | [HyperLook/src/HyperLook/tntmenu.ps:179](HyperLook/src/HyperLook/tntmenu.ps#L179) | This is a class that handles HyperLook menus. |
| [HyperLook](#class-hyperlook) | ClassObject | [HyperLook/src/HyperLook/hyperlook.ps:70](HyperLook/src/HyperLook/hyperlook.ps#L70) | This is the HyperLook class, which contains all the functionality inherited by the other… |
| [List](#class-list) | CardObject | [HyperLook/src/HyperLook/List.class:97](HyperLook/src/HyperLook/List.class#L97) | This is the scrolling list class. |
| [PullDown](#class-pulldown) | CardObject | [HyperLook/src/HyperLook/PullDown.class:83](HyperLook/src/HyperLook/PullDown.class#L83) | This is the pulldown menu class. |
| [RootObject](#class-rootobject) | HyperLook | [HyperLook/src/HyperLook/RootObject.class:114](HyperLook/src/HyperLook/RootObject.class#L114) | This is the RootObject class, that supports HyperLook objects. |
| [Slider](#class-slider) | CardObject | [HyperLook/src/HyperLook/Slider.class:82](HyperLook/src/HyperLook/Slider.class#L82) | This is the slider class. It supports two types: /Bar and /ScrollBar. |
| [Stack](#class-stack) | StackFrame | [HyperLook/src/HyperLook/Stack.class:84](HyperLook/src/HyperLook/Stack.class#L84) | This is the stack class. |
| [StackEditor](#class-stackeditor) | CardObject | [HyperLook/src/HyperLook/StackEditor.class:70](HyperLook/src/HyperLook/StackEditor.class#L70) | This is the dummy stack editor class. |
| [StackFrame](#class-stackframe) | BackGround | [HyperLook/src/HyperLook/StackFrame.class:91](HyperLook/src/HyperLook/StackFrame.class#L91) | This is the stack frame class. |
| [Text](#class-text) | CardObject | [HyperLook/src/HyperLook/Text.class:129](HyperLook/src/HyperLook/Text.class#L129) | This is the text editor class. |
| [ClassPieMenu](#class-classpiemenu) | ClassCanvas, ClassControl | [SimCity/Stacks/pie.ps:74](SimCity/Stacks/pie.ps#L74) |  |
| [ClassPieMenuBag](#class-classpiemenubag) | ClassBag, ClassPieMenuCanvas | [SimCity/Stacks/pie.ps:1479](SimCity/Stacks/pie.ps#L1479) |  |
| [ClassPieMenuCanvas](#class-classpiemenucanvas) | ClassCanvas | [SimCity/Stacks/pie.ps:1416](SimCity/Stacks/pie.ps#L1416) |  |
| [ClassPieMenuService](#class-classpiemenuservice) | ClassNotifyInterest, ClassFullScreenInterest | [SimCity/Stacks/pie.ps:1082](SimCity/Stacks/pie.ps#L1082) |  |
| [ClassPreviewPieMenu](#class-classpreviewpiemenu) | ClassPieMenu | [SimCity/Stacks/pie.ps:1006](SimCity/Stacks/pie.ps#L1006) |  |
| [PieMenu](#class-piemenu) | SimCityPanel | [SimCity/Stacks/PieMenu.class:63](SimCity/Stacks/PieMenu.class#L63) | A TNT pie menu, popped up with the right button. Its items are in ItemList. |
| [SharedModel](#class-simcity-stacks-sharedmodel) | ClassCanvas | [SimCity/Stacks/SharedModel.class:46](SimCity/Stacks/SharedModel.class#L46) |  |
| [SharedView](#class-simcity-stacks-sharedview) | CardObject | [SimCity/Stacks/SharedView.class:40](SimCity/Stacks/SharedView.class#L40) |  |
| [SimCityEditorView](#class-simcityeditorview) | SharedView | [SimCity/Stacks/SimCityEditorView.class:78](SimCity/Stacks/SimCityEditorView.class#L78) |  |
| [SimCityFundSlider](#class-simcityfundslider) | SimCityPanel | [SimCity/Stacks/SimCityFundSlider.class:35](SimCity/Stacks/SimCityFundSlider.class#L35) |  |
| [SimCityMapView](#class-simcitymapview) | SharedView | [SimCity/Stacks/SimCityMapView.class:38](SimCity/Stacks/SimCityMapView.class#L38) |  |
| [SimCityMenuButton](#class-simcitymenubutton) | SimCityPanel | [SimCity/Stacks/SimCityMenuButton.class:42](SimCity/Stacks/SimCityMenuButton.class#L42) |  |
| [SimCityPanel](#class-simcitypanel) | CardObject | [SimCity/Stacks/SimCityPanel.class:62](SimCity/Stacks/SimCityPanel.class#L62) |  |
| [SimCityPieMenu](#class-simcitypiemenu) | SimCityPanel | [SimCity/Stacks/SimCityPieMenu.class:48](SimCity/Stacks/SimCityPieMenu.class#L48) |  |
| [SimCityPushButton](#class-simcitypushbutton) | SimCityPanel | [SimCity/Stacks/SimCityPushButton.class:28](SimCity/Stacks/SimCityPushButton.class#L28) |  |
| [SimCitySettings](#class-simcitysettings) | SimCityPanel | [SimCity/Stacks/SimCitySettings.class:34](SimCity/Stacks/SimCitySettings.class#L34) |  |
| [SimCitySim](#class-simcitysim) | ClassObject | [SimCity/Stacks/SimCitySim.class:29](SimCity/Stacks/SimCitySim.class#L29) |  |
| [SimCityTextField](#class-simcitytextfield) | SimCityPanel | [SimCity/Stacks/SimCityTextField.class:31](SimCity/Stacks/SimCityTextField.class#L31) |  |
| [SimTNTPanel](#class-simtntpanel) | ClassPanel | [SimCity/Stacks/SimTNTPanel.class:32](SimCity/Stacks/SimTNTPanel.class#L32) |  |
| [SimTNTPieCanvas](#class-simtntpiecanvas) | ClassPieMenuCanvas | [SimCity/Stacks/SimTNTPieCanvas.class:25](SimCity/Stacks/SimTNTPieCanvas.class#L25) |  |
| [SimTNTScrollList](#class-simtntscrolllist) | ClassScrollList | [SimCity/Stacks/SimTNTScrollList.class:25](SimCity/Stacks/SimTNTScrollList.class#L25) |  |
| [SimTNTTextField](#class-simtnttextfield) | ClassTextField | [SimCity/Stacks/SimTNTTextField.class:26](SimCity/Stacks/SimTNTTextField.class#L26) |  |
| [SimTNTVScrollbar](#class-simtntvscrollbar) | ClassVScrollbar | [SimCity/Stacks/SimTNTVScrollbar.class:24](SimCity/Stacks/SimTNTVScrollbar.class#L24) |  |
| [CAM](#class-cam) | ClassObject | [demos/CAM/CAM.class:12](demos/CAM/CAM.class#L12) |  |
| [CAMView](#class-camview) | SharedView | [demos/CAM/CAMView.class:12](demos/CAM/CAMView.class#L12) |  |
| [Clock](#class-clock) | CardObject | [demos/HyperLook-Clocks/Clock.class:15](demos/HyperLook-Clocks/Clock.class#L15) |  |
| [Happy](#class-happy) | CardObject | [demos/Happy/Happy.class:31](demos/Happy/Happy.class#L31) | This is the happy face class, implementing an anthropomorphic circle with an adjustable s… |
| [SharedModel](#class-demos-cam-sharedmodel) | ClassCanvas | [demos/CAM/SharedModel.class:19](demos/CAM/SharedModel.class#L19) |  |
| [SharedView](#class-demos-cam-sharedview) | CardObject | [demos/CAM/SharedView.class:16](demos/CAM/SharedView.class#L16) |  |

<a id="class-background"></a>
### BackGround

In [HyperLook/src/HyperLook/BackGround.class:76](HyperLook/src/HyperLook/BackGround.class#L76). Superclasses: [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the background class.

| Slot | Kind | Documentation |
|---|---|---|
| [`Objects`](HyperLook/src/HyperLook/BackGround.class#L83) | variable, saved, own | A list of objects. The front-most object appears last in the list. |
| [`Showing?`](HyperLook/src/HyperLook/BackGround.class#L86) | variable, own | A flag indicating whether the background is currently visible on the stack. |
| [`ClassHelpText`](HyperLook/src/HyperLook/BackGround.class#L89) | variable |  |
| [`Show`](HyperLook/src/HyperLook/BackGround.class#L94) | method |  |
| [`Hide`](HyperLook/src/HyperLook/BackGround.class#L97) | method | -- Hide the background. Ignored. |
| [`OnOpen`](HyperLook/src/HyperLook/BackGround.class#L100) | method | -- Called when the background is opened. |
| [`OnClose`](HyperLook/src/HyperLook/BackGround.class#L103) | method | -- Called when the backgroun is closed. |
| [`SetScript`](HyperLook/src/HyperLook/BackGround.class#L113) | method | string -- boolean Change the script of the background, sending an /OnClose message to all contained objects beforehand, and an /OnOpen message afterwards. Retu… |
| [`Draw`](HyperLook/src/HyperLook/BackGround.class#L126) | method | -- Draw all the objects contained in the background. |
| [`DrawAll`](HyperLook/src/HyperLook/BackGround.class#L131) | method |  |
| [`WidePath`](HyperLook/src/HyperLook/BackGround.class#L142) | method | -- Put a path around all the objects contained in the background, slightly larger than their bounding boxes. |
| [`WidePathAll`](HyperLook/src/HyperLook/BackGround.class#L145) | method |  |
| [`ClearObj`](HyperLook/src/HyperLook/BackGround.class#L154) | method | -- Clear an object from the background. The object that sent the message is removed. |
| [`PutObj`](HyperLook/src/HyperLook/BackGround.class#L164) | method | -- Put an object on the background. The object that sent the message is added. |
| [`destroyobj`](HyperLook/src/HyperLook/BackGround.class#L175) | method | -- Destroy the background, only when there are no more cards using it. |
| [`ObjectToFront`](HyperLook/src/HyperLook/BackGround.class#L184) | method |  |
| [`ObjectToBack`](HyperLook/src/HyperLook/BackGround.class#L191) | method |  |
| [`PasteObject`](HyperLook/src/HyperLook/BackGround.class#L207) | method | object -- Paste a given object into the background. |
| [`InsertNewObject`](HyperLook/src/HyperLook/BackGround.class#L240) | method | obj -- Insert a new object onto the background. |
| [`Info`](HyperLook/src/HyperLook/BackGround.class#L264) | method | -- Show information about this background. |
| [`BackInfo`](HyperLook/src/HyperLook/BackGround.class#L267) | method | -- Show information about this background. See /Info. |
| [`PropStack`](HyperLook/src/HyperLook/BackGround.class#L272) | method | -- stack\|null The property stack of the background. |
| [`OnHelp`](HyperLook/src/HyperLook/BackGround.class#L278) | method | -- Handle the Help key. |

<a id="class-button"></a>
### Button

In [HyperLook/src/HyperLook/Button.class:82](HyperLook/src/HyperLook/Button.class#L82). Superclasses: [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the button class, implementing push buttons, buttons with single and multiple drawings, check boxes, and transparent buttons.

| Slot | Kind | Documentation |
|---|---|---|
| [`Matrix`](HyperLook/src/HyperLook/Button.class#L87) | variable |  |
| [`Width`](HyperLook/src/HyperLook/Button.class#L88) | variable |  |
| [`Height`](HyperLook/src/HyperLook/Button.class#L89) | variable |  |
| [`Visible?`](HyperLook/src/HyperLook/Button.class#L90) | variable |  |
| [`Round`](HyperLook/src/HyperLook/Button.class#L92) | variable, saved, own | Rounding of push buttons. |
| [`ButtonWidth`](HyperLook/src/HyperLook/Button.class#L93) | variable, saved, own | Size of the checkbox button. |
| [`Value`](HyperLook/src/HyperLook/Button.class#L94) | variable | State of the button. |
| [`Label`](HyperLook/src/HyperLook/Button.class#L95) | variable |  |
| [`ButtonType`](HyperLook/src/HyperLook/Button.class#L98) | variable, saved, own | The type of button: /Push, /Drawing, /Check, or /Transparent. |
| [`DrawingData`](HyperLook/src/HyperLook/Button.class#L101) | variable, saved, own | The drawing shown by the button when it is a drawing button. |
| [`Alternating?`](HyperLook/src/HyperLook/Button.class#L102) | variable, saved |  |
| [`Changed?`](HyperLook/src/HyperLook/Button.class#L103) | variable | True if the button's value has been changed. |
| [`ClassHelpText`](HyperLook/src/HyperLook/Button.class#L111) | method |  |
| [`Path`](HyperLook/src/HyperLook/Button.class#L134) | method | -- Set the path to the shape of the button. |
| [`DrawHilite`](HyperLook/src/HyperLook/Button.class#L146) | method | value -- Draw the hilite of the button. This applies only to check boxes. |
| [`DrawPushButton`](HyperLook/src/HyperLook/Button.class#L169) | method | boolean -- Draws a push button. It the boolean argument is false the button is drawn inverted. |
| [`Draw`](HyperLook/src/HyperLook/Button.class#L189) | method | -- Draw the button. |
| [`TrackMouse`](HyperLook/src/HyperLook/Button.class#L230) | method | proc -- bool Track the mouse after pressing over a button. Executes proc when the mouse enters or leaves the current path (the shape of the button), with a boo… |
| [`OnMouse`](HyperLook/src/HyperLook/Button.class#L253) | method | -- Called when the user clicks the left mouse button in this button. An 'Action' message is send to the button if the mouse button is released inside the butto… |
| [`Press`](HyperLook/src/HyperLook/Button.class#L315) | method | -- Press the button and execute the action. |
| [`SetValue`](HyperLook/src/HyperLook/Button.class#L335) | method | nr/boolean -- Change the value of the button. This does not apply to push-buttons. A boolean value is translated into 0 or 1. |
| [`GetBestSize`](HyperLook/src/HyperLook/Button.class#L357) | method | -- width height Returns the buttons preferred size. See also: BestSize. |
| [`BestSize`](HyperLook/src/HyperLook/Button.class#L380) | method | -- Change the size of the button to fit the drawing. This only applies to drawing-type buttons. See also: GetBestSize. |
| [`SetDrawing`](HyperLook/src/HyperLook/Button.class#L386) | method | drawing -- Set the drawing of the Button. It also changes the ButtonType to Drawing. |

<a id="class-card"></a>
### Card

In [HyperLook/src/HyperLook/Card.class:67](HyperLook/src/HyperLook/Card.class#L67). Superclasses: [BackGround](#class-background) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the card class.

| Slot | Kind | Documentation |
|---|---|---|
| [`ClassHelpText`](HyperLook/src/HyperLook/Card.class#L73) | method |  |
| [`clone`](HyperLook/src/HyperLook/Card.class#L83) | method |  |
| [`CopyCard`](HyperLook/src/HyperLook/Card.class#L97) | method | -- Copy this card to the clipboard. |
| [`NewBack`](HyperLook/src/HyperLook/Card.class#L105) | method | -- Create a new background for this card. |
| [`destroyobj`](HyperLook/src/HyperLook/Card.class#L129) | method | -- Destroy this card, its background and the objects on it. |
| [`Info`](HyperLook/src/HyperLook/Card.class#L144) | method | -- Show information about this card. |
| [`CardInfo`](HyperLook/src/HyperLook/Card.class#L147) | method | -- Show information about this card. See /Info. |
| [`PropStack`](HyperLook/src/HyperLook/Card.class#L150) | method | -- stack\|null The property stack of the card. |
| [`BackInfo`](HyperLook/src/HyperLook/Card.class#L155) | method | -- Show information on this card's background. |

<a id="class-cardobject"></a>
### CardObject

In [HyperLook/src/HyperLook/CardObject.class:96](HyperLook/src/HyperLook/CardObject.class#L96). Superclasses: [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the card object class.

| Slot | Kind | Documentation |
|---|---|---|
| [`FontName`](HyperLook/src/HyperLook/CardObject.class#L103) | variable, saved, own | The name of the font which is used to display text inside the object. |
| [`FontSize`](HyperLook/src/HyperLook/CardObject.class#L106) | variable, saved, own | The size of the font (in points) which is used to display text inside the object. |
| [`Color`](HyperLook/src/HyperLook/CardObject.class#L107) | variable, saved, own | The line/stroke/text color of the object. |
| [`FillColor`](HyperLook/src/HyperLook/CardObject.class#L108) | variable, saved, own | The color used to fill the object. |
| [`Visible?`](HyperLook/src/HyperLook/CardObject.class#L111) | variable, saved, own | A flag which indicates whether the object is visible or not. |
| [`Focus?`](HyperLook/src/HyperLook/CardObject.class#L115) | variable, own | A flag which is true if the object currently holds the focus for characters typed in the stack. |
| [`FocusNr`](HyperLook/src/HyperLook/CardObject.class#L120) | variable, saved | Focus rank number. To allow tabbing through multiple fields and text items. -1 means that the object is not interested in the focus. 100 is the default for obj… |
| [`Value`](HyperLook/src/HyperLook/CardObject.class#L123) | variable, saved, own | The value of the object. The value depends on the type of the object. |
| [`Label`](HyperLook/src/HyperLook/CardObject.class#L124) | variable, saved, own | The label of the object (if any). |
| [`GlueN`](HyperLook/src/HyperLook/CardObject.class#L130) | variable, saved | A flag which, if true, makes the top edge of the object stick to the top edge of the stack. |
| [`GlueE`](HyperLook/src/HyperLook/CardObject.class#L133) | variable, saved | A flag which, if true, makes the right edge of the object stick to the right edge of the stack. |
| [`GlueS`](HyperLook/src/HyperLook/CardObject.class#L136) | variable, saved | A flag which, if true, makes the bottom edge of the object stick to the bottom edge of the stack. |
| [`GlueW`](HyperLook/src/HyperLook/CardObject.class#L139) | variable, saved | A flag which, if true, makes the left edge of the object stick to the left edge of the stack. |
| [`ClassHelpText`](HyperLook/src/HyperLook/CardObject.class#L142) | variable |  |
| [`Showing?`](HyperLook/src/HyperLook/CardObject.class#L151) | method | -- flag Returns true if the object is visible and its parent is showing. |
| [`OnOpen`](HyperLook/src/HyperLook/CardObject.class#L154) | method | -- Called when the object is opened. |
| [`OnClose`](HyperLook/src/HyperLook/CardObject.class#L157) | method | -- Called when the object is closed. |
| [`NeedsDraw?`](HyperLook/src/HyperLook/CardObject.class#L167) | method | -- flag Returns true if the object needs to draw, and if so, sets the canvas and initializes the coordinate system. |
| [`Update`](HyperLook/src/HyperLook/CardObject.class#L182) | method | -- Update the object. Make sure that all objects below and above are updated as well. |
| [`Damage`](HyperLook/src/HyperLook/CardObject.class#L197) | method | -- Repaint an object making sure that all of it is repainted properly. |
| [`Show`](HyperLook/src/HyperLook/CardObject.class#L202) | method | -- Show the object. |
| [`Hide`](HyperLook/src/HyperLook/CardObject.class#L208) | method | -- Hide the object. |
| [`ToFront`](HyperLook/src/HyperLook/CardObject.class#L222) | method | -- Send the object to the front of the pile. |
| [`ToBack`](HyperLook/src/HyperLook/CardObject.class#L225) | method | -- Send the object to the back of the pile. |
| [`ToStack`](HyperLook/src/HyperLook/CardObject.class#L230) | method | -- Send the object to the stack. |
| [`ToBackGround`](HyperLook/src/HyperLook/CardObject.class#L240) | method | -- Send the object to the background. |
| [`ToCard`](HyperLook/src/HyperLook/CardObject.class#L250) | method | -- Send the object to the card. |
| [`Reshape`](HyperLook/src/HyperLook/CardObject.class#L266) | method | x y width height -- Change the size and location of the object. |
| [`Move`](HyperLook/src/HyperLook/CardObject.class#L282) | method | x y -- Change the position of the object. |
| [`Size`](HyperLook/src/HyperLook/CardObject.class#L287) | method | width height -- Change the size of the object. |
| [`Position`](HyperLook/src/HyperLook/CardObject.class#L296) | method |  |
| [`OnStackSize`](HyperLook/src/HyperLook/CardObject.class#L339) | method | -- Called on stack size change. Positions the object as specified by the glue. See also: GlueN, GlueS, GlueE, GlueW, and Position. |
| [`Path`](HyperLook/src/HyperLook/CardObject.class#L351) | method | -- Sets the current path to the shape of the object. |
| [`WidePath`](HyperLook/src/HyperLook/CardObject.class#L357) | method | -- Sets the path to a rectangle a little bigger than the object. Useful for causing repainting. |
| [`Draw`](HyperLook/src/HyperLook/CardObject.class#L376) | method | -- Draw the object. |
| [`destroyobj`](HyperLook/src/HyperLook/CardObject.class#L386) | method | -- Destroy this object, taking down any info stacks editing it, and generally cleaning up. |
| [`ClearObj`](HyperLook/src/HyperLook/CardObject.class#L398) | method | -- Delete the object. |
| [`SetScript`](HyperLook/src/HyperLook/CardObject.class#L412) | method | string -- boolean Change the script of the object, calling /OnClose beforehand, and /OnOpen afterwards, and taking care of the focus. Returns true if successfu… |
| [`CopyObj`](HyperLook/src/HyperLook/CardObject.class#L423) | method | -- Copy the object to the clipboard. |
| [`DupObj`](HyperLook/src/HyperLook/CardObject.class#L434) | method | dx dy -- Duplicate the object, offsetting the new one by (dx,dy). |
| [`NudgeLeft`](HyperLook/src/HyperLook/CardObject.class#L444) | method | dx -- Nudge the object left a bit. |
| [`NudgeRight`](HyperLook/src/HyperLook/CardObject.class#L447) | method | dx -- Nudge the object right a bit. |
| [`NudgeUp`](HyperLook/src/HyperLook/CardObject.class#L450) | method | dy -- Nudge the object up a bit. |
| [`NudgeDown`](HyperLook/src/HyperLook/CardObject.class#L453) | method | dy -- Nudge the object down a bit. |
| [`MakeDraw`](HyperLook/src/HyperLook/CardObject.class#L466) | method | width height proc\|name -- EPSDrawing Generate an Encapsulated PostScript drawing of the results of executing the given procedure or name. |
| [`GenDraw`](HyperLook/src/HyperLook/CardObject.class#L515) | method | -- Generate a drawing of the object and put it in the global variable 'TheDrawing'. |
| [`CopyAsDrawing`](HyperLook/src/HyperLook/CardObject.class#L525) | method | -- Copy an object as a drawing to the clipboard, giving some feedback. |
| [`CopyDraw`](HyperLook/src/HyperLook/CardObject.class#L532) | method |  |
| [`SaveAsDrawing`](HyperLook/src/HyperLook/CardObject.class#L546) | method | filename -- Generate a drawing of the object, and save it to the file. |
| [`CutObj`](HyperLook/src/HyperLook/CardObject.class#L565) | method | -- Cut an object. Equivalent to CopyObj followed by ClearObj. |
| [`OnMouse`](HyperLook/src/HyperLook/CardObject.class#L572) | method | -- Called on a mouse click. |
| [`OnSize`](HyperLook/src/HyperLook/CardObject.class#L575) | method | -- Called when the object is resized. |
| [`SetValue`](HyperLook/src/HyperLook/CardObject.class#L580) | method | val -- Set the value of the object. |
| [`FontChange`](HyperLook/src/HyperLook/CardObject.class#L585) | method | -- Called when the font is changed. Adjust and repaint the object. |
| [`SetFontName`](HyperLook/src/HyperLook/CardObject.class#L591) | method | fontname -- Set the name of the font used by the object. |
| [`SetFontSize`](HyperLook/src/HyperLook/CardObject.class#L595) | method | size -- Set the size of the font used by the object. |
| [`SetFontParam`](HyperLook/src/HyperLook/CardObject.class#L608) | method | name size -- Set the name and the size of the font used by the object. |
| [`FocusRank`](HyperLook/src/HyperLook/CardObject.class#L620) | method | -- nr Return the focus rank number, which determines focus ordering. |
| [`FocusForward`](HyperLook/src/HyperLook/CardObject.class#L627) | method | -- Forward the focus to the next object in the focus order, the one with the next higher rank. |
| [`AcceptFocus`](HyperLook/src/HyperLook/CardObject.class#L632) | method | -- Take the input focus. |
| [`RejectAscii`](HyperLook/src/HyperLook/CardObject.class#L637) | method | -- Lose the input focus. |
| [`Info`](HyperLook/src/HyperLook/CardObject.class#L647) | method | -- Show the information on this object. |
| [`PropStack`](HyperLook/src/HyperLook/CardObject.class#L659) | method | -- stack\|null The property stack of the object. |
| [`OnHelp`](HyperLook/src/HyperLook/CardObject.class#L671) | method | -- Handle the Help key. |

<a id="class-classhlcanvas"></a>
### ClassHLCanvas

In [HyperLook/src/HyperLook/tntcanvas.ps:63](HyperLook/src/HyperLook/tntcanvas.ps#L63). Superclasses: [ClassTrackingCanvas](#class-classtrackingcanvas) → ClassCanvas. This is a canvas that handles HyperLook callbacks.

| Slot | Kind | Documentation |
|---|---|---|
| [`Transparent`](HyperLook/src/HyperLook/tntcanvas.ps#L66) | variable |  |
| [`Retained`](HyperLook/src/HyperLook/tntcanvas.ps#L67) | variable |  |
| [`Frontable?`](HyperLook/src/HyperLook/tntcanvas.ps#L68) | variable |  |
| [`Openable?`](HyperLook/src/HyperLook/tntcanvas.ps#L69) | variable |  |
| [`Helpable?`](HyperLook/src/HyperLook/tntcanvas.ps#L70) | variable |  |
| [`Keyable?`](HyperLook/src/HyperLook/tntcanvas.ps#L71) | variable |  |
| [`Target`](HyperLook/src/HyperLook/tntcanvas.ps#L75) | variable |  |
| [`CanvasMenu`](HyperLook/src/HyperLook/tntcanvas.ps#L76) | variable |  |
| [`OnUpdate`](HyperLook/src/HyperLook/tntcanvas.ps#L79) | variable |  |
| [`OnAscii`](HyperLook/src/HyperLook/tntcanvas.ps#L80) | variable |  |
| [`OnAsciiUp`](HyperLook/src/HyperLook/tntcanvas.ps#L81) | variable |  |
| [`OnLeft`](HyperLook/src/HyperLook/tntcanvas.ps#L82) | variable |  |
| [`OnMiddle`](HyperLook/src/HyperLook/tntcanvas.ps#L83) | variable |  |
| [`OnRight`](HyperLook/src/HyperLook/tntcanvas.ps#L84) | variable |  |
| [`OnEnter`](HyperLook/src/HyperLook/tntcanvas.ps#L85) | variable |  |
| [`OnExit`](HyperLook/src/HyperLook/tntcanvas.ps#L86) | variable |  |
| [`OnMeta`](HyperLook/src/HyperLook/tntcanvas.ps#L87) | variable |  |
| [`OnHelp`](HyperLook/src/HyperLook/tntcanvas.ps#L88) | variable |  |
| [`OnAgain`](HyperLook/src/HyperLook/tntcanvas.ps#L89) | variable |  |
| [`OnProps`](HyperLook/src/HyperLook/tntcanvas.ps#L90) | variable |  |
| [`OnUndo`](HyperLook/src/HyperLook/tntcanvas.ps#L91) | variable |  |
| [`OnFront`](HyperLook/src/HyperLook/tntcanvas.ps#L92) | variable |  |
| [`OnCopy`](HyperLook/src/HyperLook/tntcanvas.ps#L93) | variable |  |
| [`OnOpen`](HyperLook/src/HyperLook/tntcanvas.ps#L94) | variable |  |
| [`OnPaste`](HyperLook/src/HyperLook/tntcanvas.ps#L95) | variable |  |
| [`OnFind`](HyperLook/src/HyperLook/tntcanvas.ps#L96) | variable |  |
| [`OnCut`](HyperLook/src/HyperLook/tntcanvas.ps#L97) | variable |  |
| [`HandleHelp`](HyperLook/src/HyperLook/tntcanvas.ps#L136) | method |  |
| [`HandleAgain`](HyperLook/src/HyperLook/tntcanvas.ps#L137) | method |  |
| [`HandleProps`](HyperLook/src/HyperLook/tntcanvas.ps#L138) | method |  |
| [`HandleUndo`](HyperLook/src/HyperLook/tntcanvas.ps#L139) | method |  |
| [`HandleFront`](HyperLook/src/HyperLook/tntcanvas.ps#L140) | method |  |
| [`HandleCopy`](HyperLook/src/HyperLook/tntcanvas.ps#L141) | method |  |
| [`HandleOpen`](HyperLook/src/HyperLook/tntcanvas.ps#L142) | method |  |
| [`HandlePaste`](HyperLook/src/HyperLook/tntcanvas.ps#L143) | method |  |
| [`HandleFind`](HyperLook/src/HyperLook/tntcanvas.ps#L144) | method |  |
| [`HandleCut`](HyperLook/src/HyperLook/tntcanvas.ps#L145) | method |  |
| [`KeyStart`](HyperLook/src/HyperLook/tntcanvas.ps#L151) | method |  |
| [`KeyStop`](HyperLook/src/HyperLook/tntcanvas.ps#L157) | method |  |
| [`StandardKey`](HyperLook/src/HyperLook/tntcanvas.ps#L160) | method |  |
| [`StandardKeyUp`](HyperLook/src/HyperLook/tntcanvas.ps#L161) | method |  |
| [`FunctionKey`](HyperLook/src/HyperLook/tntcanvas.ps#L165) | method |  |
| [`MetaKey`](HyperLook/src/HyperLook/tntcanvas.ps#L171) | variable |  |
| [`HyperLookTrackRight?`](HyperLook/src/HyperLook/tntcanvas.ps#L183) | variable |  |
| [`activate`](HyperLook/src/HyperLook/tntcanvas.ps#L186) | method |  |
| [`deactivate`](HyperLook/src/HyperLook/tntcanvas.ps#L193) | method |  |
| [`settrackable`](HyperLook/src/HyperLook/tntcanvas.ps#L200) | method |  |
| [`HandleFocusNotice`](HyperLook/src/HyperLook/tntcanvas.ps#L208) | method |  |
| [`mouseevent`](HyperLook/src/HyperLook/tntcanvas.ps#L213) | method |  |
| [`onadjust`](HyperLook/src/HyperLook/tntcanvas.ps#L217) | method |  |
| [`onpoint`](HyperLook/src/HyperLook/tntcanvas.ps#L218) | method |  |
| [`onmenu`](HyperLook/src/HyperLook/tntcanvas.ps#L221) | method |  |
| [`Paint`](HyperLook/src/HyperLook/tntcanvas.ps#L231) | method |  |
| [`CanvasPaint`](HyperLook/src/HyperLook/tntcanvas.ps#L232) | method |  |
| [`sendtarget`](HyperLook/src/HyperLook/tntcanvas.ps#L235) | method |  |
| [`sendit`](HyperLook/src/HyperLook/tntcanvas.ps#L240) | method |  |
| [`path`](HyperLook/src/HyperLook/tntcanvas.ps#L252) | method |  |
| [`Obscured?`](HyperLook/src/HyperLook/tntcanvas.ps#L255) | method |  |

<a id="class-classhlmenucanvas"></a>
### ClassHLMenuCanvas

In [HyperLook/src/HyperLook/tntmenu.ps:63](HyperLook/src/HyperLook/tntmenu.ps#L63). Superclasses: [HyperLook](#class-hyperlook) → ClassObject. This is a canvas that handles HyperLook menus.

| Slot | Kind | Documentation |
|---|---|---|
| [`target`](HyperLook/src/HyperLook/tntmenu.ps#L64) | variable |  |
| [`Transparent`](HyperLook/src/HyperLook/tntmenu.ps#L65) | variable |  |
| [`SaveBehind`](HyperLook/src/HyperLook/tntmenu.ps#L66) | variable |  |
| [`Paint`](HyperLook/src/HyperLook/tntmenu.ps#L69) | method |  |
| [`NewInit`](HyperLook/src/HyperLook/tntmenu.ps#L72) | method |  |
| [`destroy`](HyperLook/src/HyperLook/tntmenu.ps#L78) | method |  |
| [`map`](HyperLook/src/HyperLook/tntmenu.ps#L80) | method |  |

<a id="class-classtrackingcanvas"></a>
### ClassTrackingCanvas

In [HyperLook/src/HyperLook/track.ps:119](HyperLook/src/HyperLook/track.ps#L119). Superclasses: ClassCanvas. This is a canvas that handles HyperLook tracking.

| Slot | Kind | Documentation |
|---|---|---|
| [`Trackable?`](HyperLook/src/HyperLook/track.ps#L121) | variable |  |
| [`track_lev`](HyperLook/src/HyperLook/track.ps#L124) | variable |  |
| [`TrackMon`](HyperLook/src/HyperLook/track.ps#L126) | variable |  |
| [`NewInit`](HyperLook/src/HyperLook/track.ps#L128) | method |  |
| [`onpoint`](HyperLook/src/HyperLook/track.ps#L131) | method |  |
| [`onadjust`](HyperLook/src/HyperLook/track.ps#L132) | method |  |
| [`onmenu`](HyperLook/src/HyperLook/track.ps#L133) | method |  |
| [`track_send`](HyperLook/src/HyperLook/track.ps#L137) | method |  |
| [`HyperLookTrack?`](HyperLook/src/HyperLook/track.ps#L146) | variable |  |
| [`TrackStop`](HyperLook/src/HyperLook/track.ps#L208) | method |  |
| [`Canceled?`](HyperLook/src/HyperLook/track.ps#L214) | variable |  |
| [`TrackCancel`](HyperLook/src/HyperLook/track.ps#L217) | method |  |

<a id="class-colorselect"></a>
### ColorSelect

In [HyperLook/src/HyperLook/ColorSelect.class:62](HyperLook/src/HyperLook/ColorSelect.class#L62). Superclasses: [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the color selector class.

| Slot | Kind | Documentation |
|---|---|---|
| [`Matrix`](HyperLook/src/HyperLook/ColorSelect.class#L65) | variable |  |
| [`Width`](HyperLook/src/HyperLook/ColorSelect.class#L66) | variable |  |
| [`Height`](HyperLook/src/HyperLook/ColorSelect.class#L67) | variable |  |
| [`Visible?`](HyperLook/src/HyperLook/ColorSelect.class#L68) | variable |  |
| [`Value`](HyperLook/src/HyperLook/ColorSelect.class#L70) | variable | The currently selected color. |
| [`Label`](HyperLook/src/HyperLook/ColorSelect.class#L71) | variable |  |
| [`Changed?`](HyperLook/src/HyperLook/ColorSelect.class#L74) | variable | True if the color selector's value has been changed. |
| [`ClassHelpText`](HyperLook/src/HyperLook/ColorSelect.class#L77) | variable |  |
| [`DrawValue`](HyperLook/src/HyperLook/ColorSelect.class#L85) | method | -- Draw the value (the selected color). |
| [`Draw`](HyperLook/src/HyperLook/ColorSelect.class#L100) | method | -- Draw the color selector. |
| [`OnMouse`](HyperLook/src/HyperLook/ColorSelect.class#L118) | method | -- Called when the user clicks the left mouse button in the color selector. Pops up a nice color menu. |
| [`SetValue`](HyperLook/src/HyperLook/ColorSelect.class#L131) | method | color -- Change the value to a color. |

<a id="class-drawtool"></a>
### DrawTool

In [HyperLook/src/HyperLook/DrawTool.class:161](HyperLook/src/HyperLook/DrawTool.class#L161). Superclasses: [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the drawing editor class.

| Slot | Kind | Documentation |
|---|---|---|
| [`PanW`](HyperLook/src/HyperLook/DrawTool.class#L179) | variable |  |
| [`PanH`](HyperLook/src/HyperLook/DrawTool.class#L180) | variable |  |
| [`PanelW`](HyperLook/src/HyperLook/DrawTool.class#L181) | variable |  |
| [`ZoomW`](HyperLook/src/HyperLook/DrawTool.class#L182) | variable |  |
| [`ScrollW`](HyperLook/src/HyperLook/DrawTool.class#L183) | variable |  |
| [`PaperY`](HyperLook/src/HyperLook/DrawTool.class#L184) | variable |  |
| [`PaperMar`](HyperLook/src/HyperLook/DrawTool.class#L185) | variable |  |
| [`PaperMar2`](HyperLook/src/HyperLook/DrawTool.class#L186) | variable |  |
| [`MinGridLine`](HyperLook/src/HyperLook/DrawTool.class#L187) | variable |  |
| [`LineWidths`](HyperLook/src/HyperLook/DrawTool.class#L188) | variable |  |
| [`MX`](HyperLook/src/HyperLook/DrawTool.class#L189) | variable |  |
| [`Modes`](HyperLook/src/HyperLook/DrawTool.class#L193) | variable |  |
| [`ClassHelpText`](HyperLook/src/HyperLook/DrawTool.class#L201) | method |  |
| [`HScrollX`](HyperLook/src/HyperLook/DrawTool.class#L219) | method |  |
| [`HScrollW`](HyperLook/src/HyperLook/DrawTool.class#L220) | method |  |
| [`HScrollValue`](HyperLook/src/HyperLook/DrawTool.class#L221) | method |  |
| [`HScrollMax`](HyperLook/src/HyperLook/DrawTool.class#L222) | method |  |
| [`HScrollPageSize`](HyperLook/src/HyperLook/DrawTool.class#L223) | method |  |
| [`HScrollLineSize`](HyperLook/src/HyperLook/DrawTool.class#L224) | method |  |
| [`VScrollX`](HyperLook/src/HyperLook/DrawTool.class#L226) | method |  |
| [`VScrollY`](HyperLook/src/HyperLook/DrawTool.class#L227) | variable |  |
| [`VScrollH`](HyperLook/src/HyperLook/DrawTool.class#L228) | method |  |
| [`VScrollValue`](HyperLook/src/HyperLook/DrawTool.class#L229) | method |  |
| [`VScrollMax`](HyperLook/src/HyperLook/DrawTool.class#L230) | method |  |
| [`VScrollPageSize`](HyperLook/src/HyperLook/DrawTool.class#L231) | method |  |
| [`VScrollLineSize`](HyperLook/src/HyperLook/DrawTool.class#L232) | method |  |
| [`ScrollPreview`](HyperLook/src/HyperLook/DrawTool.class#L234) | variable |  |
| [`ScrollStroke`](HyperLook/src/HyperLook/DrawTool.class#L235) | method |  |
| [`ScrollFill`](HyperLook/src/HyperLook/DrawTool.class#L236) | method |  |
| [`ScrollColor`](HyperLook/src/HyperLook/DrawTool.class#L237) | method |  |
| [`Matrix`](HyperLook/src/HyperLook/DrawTool.class#L245) | variable |  |
| [`Width`](HyperLook/src/HyperLook/DrawTool.class#L246) | variable |  |
| [`Height`](HyperLook/src/HyperLook/DrawTool.class#L247) | variable |  |
| [`Visible?`](HyperLook/src/HyperLook/DrawTool.class#L248) | variable |  |
| [`PaperX`](HyperLook/src/HyperLook/DrawTool.class#L251) | method |  |
| [`PaperWidth`](HyperLook/src/HyperLook/DrawTool.class#L252) | variable, saved |  |
| [`PaperHeight`](HyperLook/src/HyperLook/DrawTool.class#L253) | variable, saved |  |
| [`PaperMx`](HyperLook/src/HyperLook/DrawTool.class#L258) | method, saved |  |
| [`Color`](HyperLook/src/HyperLook/DrawTool.class#L260) | variable |  |
| [`FillColor`](HyperLook/src/HyperLook/DrawTool.class#L261) | variable |  |
| [`PaperColor`](HyperLook/src/HyperLook/DrawTool.class#L262) | variable, saved | Color used to draw the paper. |
| [`PaperOutsideColor`](HyperLook/src/HyperLook/DrawTool.class#L263) | variable, saved | Color used to draw the area outside of the paper. |
| [`MarkerColor`](HyperLook/src/HyperLook/DrawTool.class#L265) | variable, saved | Color used to draw the markers. |
| [`GridColor`](HyperLook/src/HyperLook/DrawTool.class#L266) | variable, saved | Color used to draw the grid. |
| [`ActiveColor`](HyperLook/src/HyperLook/DrawTool.class#L267) | variable, saved | Color used to draw the active controls. |
| [`PaperW`](HyperLook/src/HyperLook/DrawTool.class#L270) | method |  |
| [`PaperH`](HyperLook/src/HyperLook/DrawTool.class#L271) | method |  |
| [`Connect`](HyperLook/src/HyperLook/DrawTool.class#L273) | variable |  |
| [`PanelSel`](HyperLook/src/HyperLook/DrawTool.class#L274) | variable |  |
| [`Zoom`](HyperLook/src/HyperLook/DrawTool.class#L275) | method |  |
| [`Grid`](HyperLook/src/HyperLook/DrawTool.class#L277) | variable, saved |  |
| [`GridLine`](HyperLook/src/HyperLook/DrawTool.class#L278) | variable, saved |  |
| [`RotGrid`](HyperLook/src/HyperLook/DrawTool.class#L279) | variable, saved |  |
| [`GridLines?`](HyperLook/src/HyperLook/DrawTool.class#L280) | variable, saved | True to display grid lines. |
| [`EditText?`](HyperLook/src/HyperLook/DrawTool.class#L282) | variable |  |
| [`Editable?`](HyperLook/src/HyperLook/DrawTool.class#L283) | variable, saved | True if the drawing is editable. |
| [`Changed?`](HyperLook/src/HyperLook/DrawTool.class#L284) | variable |  |
| [`DrawFileName`](HyperLook/src/HyperLook/DrawTool.class#L285) | variable |  |
| [`DupX`](HyperLook/src/HyperLook/DrawTool.class#L286) | variable |  |
| [`DupY`](HyperLook/src/HyperLook/DrawTool.class#L287) | variable |  |
| [`LineWidth`](HyperLook/src/HyperLook/DrawTool.class#L288) | variable |  |
| [`Focus?`](HyperLook/src/HyperLook/DrawTool.class#L289) | variable |  |
| [`Objects`](HyperLook/src/HyperLook/DrawTool.class#L294) | variable, saved |  |
| [`Marked`](HyperLook/src/HyperLook/DrawTool.class#L295) | variable |  |
| [`UndoFileName`](HyperLook/src/HyperLook/DrawTool.class#L298) | variable |  |
| [`UndoObjects`](HyperLook/src/HyperLook/DrawTool.class#L299) | variable |  |
| [`UndoMarked`](HyperLook/src/HyperLook/DrawTool.class#L300) | variable |  |
| [`CurrentFontName`](HyperLook/src/HyperLook/DrawTool.class#L304) | variable |  |
| [`CurrentFontStyle`](HyperLook/src/HyperLook/DrawTool.class#L305) | variable |  |
| [`CurrentFontSize`](HyperLook/src/HyperLook/DrawTool.class#L306) | variable |  |
| [`CurrentFont`](HyperLook/src/HyperLook/DrawTool.class#L307) | method |  |
| [`CurrentAdjust`](HyperLook/src/HyperLook/DrawTool.class#L308) | variable |  |
| [`CurrentStroke`](HyperLook/src/HyperLook/DrawTool.class#L309) | variable |  |
| [`CurrentFill`](HyperLook/src/HyperLook/DrawTool.class#L310) | variable |  |
| [`CurrentStrokeColor`](HyperLook/src/HyperLook/DrawTool.class#L311) | variable |  |
| [`CurrentFillColor`](HyperLook/src/HyperLook/DrawTool.class#L312) | variable |  |
| [`CurrentArrow`](HyperLook/src/HyperLook/DrawTool.class#L313) | variable |  |
| [`CurrentLineWidth`](HyperLook/src/HyperLook/DrawTool.class#L314) | method |  |
| [`CurrentMode`](HyperLook/src/HyperLook/DrawTool.class#L315) | method |  |
| [`Cursor`](HyperLook/src/HyperLook/DrawTool.class#L317) | method |  |
| [`ChangeCursor`](HyperLook/src/HyperLook/DrawTool.class#L318) | method |  |
| [`ModeSticks?`](HyperLook/src/HyperLook/DrawTool.class#L319) | variable |  |
| [`Adjust?`](HyperLook/src/HyperLook/DrawTool.class#L320) | variable |  |
| [`Shift?`](HyperLook/src/HyperLook/DrawTool.class#L323) | method |  |
| [`Ctrl?`](HyperLook/src/HyperLook/DrawTool.class#L324) | method |  |
| [`Meta?`](HyperLook/src/HyperLook/DrawTool.class#L325) | method |  |
| [`Itransform`](HyperLook/src/HyperLook/DrawTool.class#L329) | method |  |
| [`Transform`](HyperLook/src/HyperLook/DrawTool.class#L330) | method |  |
| [`Div`](HyperLook/src/HyperLook/DrawTool.class#L331) | method |  |
| [`SetFontMenu`](HyperLook/src/HyperLook/DrawTool.class#L475) | method |  |
| [`EditClasses`](HyperLook/src/HyperLook/DrawTool.class#L510) | variable |  |
| [`SetText`](HyperLook/src/HyperLook/DrawTool.class#L516) | method |  |
| [`SetFontSize`](HyperLook/src/HyperLook/DrawTool.class#L517) | method |  |
| [`sign`](HyperLook/src/HyperLook/DrawTool.class#L520) | method |  |
| [`PaperPt`](HyperLook/src/HyperLook/DrawTool.class#L523) | method |  |
| [`Translate`](HyperLook/src/HyperLook/DrawTool.class#L526) | method |  |
| [`Size`](HyperLook/src/HyperLook/DrawTool.class#L529) | method |  |
| [`Move`](HyperLook/src/HyperLook/DrawTool.class#L534) | method |  |
| [`RectPath`](HyperLook/src/HyperLook/DrawTool.class#L543) | method |  |
| [`Flip`](HyperLook/src/HyperLook/DrawTool.class#L546) | method |  |
| [`StartPoint`](HyperLook/src/HyperLook/DrawTool.class#L549) | method |  |
| [`EndPoint`](HyperLook/src/HyperLook/DrawTool.class#L550) | method |  |
| [`MarkerEditNr`](HyperLook/src/HyperLook/DrawTool.class#L552) | variable |  |
| [`RatioConstrain`](HyperLook/src/HyperLook/DrawTool.class#L557) | method |  |
| [`Constrain`](HyperLook/src/HyperLook/DrawTool.class#L572) | method |  |
| [`MarkerEditPath`](HyperLook/src/HyperLook/DrawTool.class#L578) | method |  |
| [`MarkerEdit`](HyperLook/src/HyperLook/DrawTool.class#L585) | method |  |
| [`MarkerPoints`](HyperLook/src/HyperLook/DrawTool.class#L611) | method |  |
| [`WidePath`](HyperLook/src/HyperLook/DrawTool.class#L618) | method |  |
| [`BoundPath`](HyperLook/src/HyperLook/DrawTool.class#L622) | method |  |
| [`ScaleSize`](HyperLook/src/HyperLook/DrawTool.class#L629) | method |  |
| [`DrawRect`](HyperLook/src/HyperLook/DrawTool.class#L636) | variable |  |
| [`DrawRRect`](HyperLook/src/HyperLook/DrawTool.class#L641) | variable |  |
| [`CornerPt`](HyperLook/src/HyperLook/DrawTool.class#L652) | method |  |
| [`DrawOval`](HyperLook/src/HyperLook/DrawTool.class#L697) | variable |  |
| [`DrawLine`](HyperLook/src/HyperLook/DrawTool.class#L703) | variable |  |
| [`DrawArc`](HyperLook/src/HyperLook/DrawTool.class#L754) | variable |  |
| [`DrawPie`](HyperLook/src/HyperLook/DrawTool.class#L820) | variable |  |
| [`MarkerAng`](HyperLook/src/HyperLook/DrawTool.class#L845) | variable |  |
| [`DrawPoly`](HyperLook/src/HyperLook/DrawTool.class#L879) | variable |  |
| [`GetPoint`](HyperLook/src/HyperLook/DrawTool.class#L895) | method |  |
| [`PutPoint`](HyperLook/src/HyperLook/DrawTool.class#L896) | method |  |
| [`LeftPoint`](HyperLook/src/HyperLook/DrawTool.class#L916) | method |  |
| [`MiddlePoint`](HyperLook/src/HyperLook/DrawTool.class#L925) | method |  |
| [`RightPoint`](HyperLook/src/HyperLook/DrawTool.class#L927) | method |  |
| [`DrawSpline`](HyperLook/src/HyperLook/DrawTool.class#L979) | variable |  |
| [`DrawText`](HyperLook/src/HyperLook/DrawTool.class#L988) | variable |  |
| [`FntHeight`](HyperLook/src/HyperLook/DrawTool.class#L993) | method |  |
| [`FontHeight`](HyperLook/src/HyperLook/DrawTool.class#L994) | method |  |
| [`Info`](HyperLook/src/HyperLook/DrawTool.class#L997) | method |  |
| [`DrawEdit`](HyperLook/src/HyperLook/DrawTool.class#L1043) | method |  |
| [`DrawPict`](HyperLook/src/HyperLook/DrawTool.class#L1091) | variable |  |
| [`DrawEPS`](HyperLook/src/HyperLook/DrawTool.class#L1096) | variable |  |
| [`Drawing`](HyperLook/src/HyperLook/DrawTool.class#L1103) | variable |  |
| [`DrawSend`](HyperLook/src/HyperLook/DrawTool.class#L1146) | method |  |
| [`EditSend`](HyperLook/src/HyperLook/DrawTool.class#L1159) | method |  |
| [`MarkPointPath`](HyperLook/src/HyperLook/DrawTool.class#L1184) | method |  |
| [`DrawMarkPoints`](HyperLook/src/HyperLook/DrawTool.class#L1194) | method |  |
| [`DrawAllMarkers`](HyperLook/src/HyperLook/DrawTool.class#L1207) | method |  |
| [`MarkedRect0`](HyperLook/src/HyperLook/DrawTool.class#L1223) | method |  |
| [`MarkedRect`](HyperLook/src/HyperLook/DrawTool.class#L1233) | method |  |
| [`SetProps`](HyperLook/src/HyperLook/DrawTool.class#L1252) | method |  |
| [`MarkedProps`](HyperLook/src/HyperLook/DrawTool.class#L1308) | method |  |
| [`DoSelect`](HyperLook/src/HyperLook/DrawTool.class#L1324) | method |  |
| [`SelectFromRect`](HyperLook/src/HyperLook/DrawTool.class#L1362) | method |  |
| [`SelectFromPoint`](HyperLook/src/HyperLook/DrawTool.class#L1379) | method |  |
| [`SelectAll`](HyperLook/src/HyperLook/DrawTool.class#L1396) | method |  |
| [`SaveUndo`](HyperLook/src/HyperLook/DrawTool.class#L1409) | method |  |
| [`NoUndo`](HyperLook/src/HyperLook/DrawTool.class#L1422) | method |  |
| [`ShowAtCursor`](HyperLook/src/HyperLook/DrawTool.class#L1429) | method |  |
| [`AnimateProc`](HyperLook/src/HyperLook/DrawTool.class#L1439) | method |  |
| [`AnimateSnap`](HyperLook/src/HyperLook/DrawTool.class#L1440) | method |  |
| [`AnimateX`](HyperLook/src/HyperLook/DrawTool.class#L1441) | variable |  |
| [`AnimateY`](HyperLook/src/HyperLook/DrawTool.class#L1442) | variable |  |
| [`AnX`](HyperLook/src/HyperLook/DrawTool.class#L1443) | variable |  |
| [`AnY`](HyperLook/src/HyperLook/DrawTool.class#L1444) | variable |  |
| [`Animate`](HyperLook/src/HyperLook/DrawTool.class#L1452) | method |  |
| [`RubberRect`](HyperLook/src/HyperLook/DrawTool.class#L1486) | method |  |
| [`SelectionToFront`](HyperLook/src/HyperLook/DrawTool.class#L1498) | method |  |
| [`SelectionToBack`](HyperLook/src/HyperLook/DrawTool.class#L1517) | method |  |
| [`SmallDist?`](HyperLook/src/HyperLook/DrawTool.class#L1536) | method |  |
| [`FindPointObjects`](HyperLook/src/HyperLook/DrawTool.class#L1543) | method |  |
| [`InMarkerPoint0?`](HyperLook/src/HyperLook/DrawTool.class#L1556) | method |  |
| [`InMarkerPoint?`](HyperLook/src/HyperLook/DrawTool.class#L1569) | method |  |
| [`InMarked?`](HyperLook/src/HyperLook/DrawTool.class#L1581) | method |  |
| [`EditMarker`](HyperLook/src/HyperLook/DrawTool.class#L1596) | method |  |
| [`DragMarked`](HyperLook/src/HyperLook/DrawTool.class#L1611) | method |  |
| [`Ang`](HyperLook/src/HyperLook/DrawTool.class#L1645) | variable |  |
| [`Atan`](HyperLook/src/HyperLook/DrawTool.class#L1648) | method |  |
| [`PtToAng`](HyperLook/src/HyperLook/DrawTool.class#L1658) | method |  |
| [`RotateMarked`](HyperLook/src/HyperLook/DrawTool.class#L1676) | method |  |
| [`Group`](HyperLook/src/HyperLook/DrawTool.class#L1738) | method |  |
| [`Groupies`](HyperLook/src/HyperLook/DrawTool.class#L1799) | variable |  |
| [`UnGroup`](HyperLook/src/HyperLook/DrawTool.class#L1805) | method |  |
| [`BasicObject`](HyperLook/src/HyperLook/DrawTool.class#L1853) | method |  |
| [`CreateObject`](HyperLook/src/HyperLook/DrawTool.class#L1871) | method |  |
| [`Drag`](HyperLook/src/HyperLook/DrawTool.class#L1890) | method |  |
| [`ModesDict`](HyperLook/src/HyperLook/DrawTool.class#L1904) | variable |  |
| [`AddRect`](HyperLook/src/HyperLook/DrawTool.class#L1939) | method |  |
| [`AddRRect`](HyperLook/src/HyperLook/DrawTool.class#L1943) | method |  |
| [`AddLine`](HyperLook/src/HyperLook/DrawTool.class#L1950) | method |  |
| [`AddArc`](HyperLook/src/HyperLook/DrawTool.class#L1957) | method |  |
| [`AddOval`](HyperLook/src/HyperLook/DrawTool.class#L1964) | method |  |
| [`AddPie`](HyperLook/src/HyperLook/DrawTool.class#L1968) | method |  |
| [`AddPoly`](HyperLook/src/HyperLook/DrawTool.class#L1977) | method |  |
| [`AddSpline`](HyperLook/src/HyperLook/DrawTool.class#L1992) | method |  |
| [`AddText`](HyperLook/src/HyperLook/DrawTool.class#L2000) | method |  |
| [`AddNone`](HyperLook/src/HyperLook/DrawTool.class#L2024) | method |  |
| [`FreeList`](HyperLook/src/HyperLook/DrawTool.class#L2033) | variable |  |
| [`FreeX`](HyperLook/src/HyperLook/DrawTool.class#L2034) | variable |  |
| [`FreeY`](HyperLook/src/HyperLook/DrawTool.class#L2035) | variable |  |
| [`AddFreeForm`](HyperLook/src/HyperLook/DrawTool.class#L2036) | method |  |
| [`Duplicate`](HyperLook/src/HyperLook/DrawTool.class#L2133) | method |  |
| [`Undo`](HyperLook/src/HyperLook/DrawTool.class#L2178) | method |  |
| [`Clear`](HyperLook/src/HyperLook/DrawTool.class#L2201) | method |  |
| [`MakeDrawing`](HyperLook/src/HyperLook/DrawTool.class#L2226) | method |  |
| [`GetValue`](HyperLook/src/HyperLook/DrawTool.class#L2265) | method | -- drawing Returns the editor's current value, the drawing. |
| [`GetGroupValue`](HyperLook/src/HyperLook/DrawTool.class#L2275) | method | -- drawing Returns a group containing editor's value, a drawing. |
| [`Copy`](HyperLook/src/HyperLook/DrawTool.class#L2280) | method |  |
| [`Cut`](HyperLook/src/HyperLook/DrawTool.class#L2290) | method |  |
| [`Paste`](HyperLook/src/HyperLook/DrawTool.class#L2295) | method |  |
| [`ClipboardDrawingData`](HyperLook/src/HyperLook/DrawTool.class#L2301) | method |  |
| [`ClipboardHLObjectData`](HyperLook/src/HyperLook/DrawTool.class#L2308) | method |  |
| [`PlaceObjects`](HyperLook/src/HyperLook/DrawTool.class#L2320) | method |  |
| [`PasteObject`](HyperLook/src/HyperLook/DrawTool.class#L2347) | method |  |
| [`AlignObjects`](HyperLook/src/HyperLook/DrawTool.class#L2369) | method |  |
| [`AlignCenter`](HyperLook/src/HyperLook/DrawTool.class#L2389) | method |  |
| [`AlignLeft`](HyperLook/src/HyperLook/DrawTool.class#L2400) | method |  |
| [`AlignRight`](HyperLook/src/HyperLook/DrawTool.class#L2407) | method |  |
| [`AlignBottom`](HyperLook/src/HyperLook/DrawTool.class#L2415) | method |  |
| [`AlignTop`](HyperLook/src/HyperLook/DrawTool.class#L2423) | method |  |
| [`AlignVertical`](HyperLook/src/HyperLook/DrawTool.class#L2431) | method |  |
| [`AlignHorizontal`](HyperLook/src/HyperLook/DrawTool.class#L2442) | method |  |
| [`AlignToGrid`](HyperLook/src/HyperLook/DrawTool.class#L2454) | method |  |
| [`ScaleMarked`](HyperLook/src/HyperLook/DrawTool.class#L2475) | method |  |
| [`FlipTopBottom`](HyperLook/src/HyperLook/DrawTool.class#L2493) | method |  |
| [`FlipLeftRight`](HyperLook/src/HyperLook/DrawTool.class#L2508) | method |  |
| [`FlipNormal`](HyperLook/src/HyperLook/DrawTool.class#L2524) | method |  |
| [`FlipPolySpline`](HyperLook/src/HyperLook/DrawTool.class#L2540) | method |  |
| [`DoublePoints`](HyperLook/src/HyperLook/DrawTool.class#L2558) | method |  |
| [`DoublePolyPoints`](HyperLook/src/HyperLook/DrawTool.class#L2574) | method |  |
| [`ReducePoints`](HyperLook/src/HyperLook/DrawTool.class#L2588) | method |  |
| [`ReducePolyPoints`](HyperLook/src/HyperLook/DrawTool.class#L2606) | method |  |
| [`Solid1`](HyperLook/src/HyperLook/DrawTool.class#L2625) | variable |  |
| [`FindSolidConnection`](HyperLook/src/HyperLook/DrawTool.class#L2630) | method |  |
| [`ArrangeForSolid`](HyperLook/src/HyperLook/DrawTool.class#L2654) | method |  |
| [`SolidGroup`](HyperLook/src/HyperLook/DrawTool.class#L2667) | method |  |
| [`ClippedGroup`](HyperLook/src/HyperLook/DrawTool.class#L2720) | method |  |
| [`LastXY`](HyperLook/src/HyperLook/DrawTool.class#L2793) | method |  |
| [`CenterOfPaper`](HyperLook/src/HyperLook/DrawTool.class#L2796) | method |  |
| [`ScreenDims`](HyperLook/src/HyperLook/DrawTool.class#L2801) | method |  |
| [`BottomLeftScreen`](HyperLook/src/HyperLook/DrawTool.class#L2806) | method |  |
| [`CenterOfScreen`](HyperLook/src/HyperLook/DrawTool.class#L2812) | method |  |
| [`ScreenRect`](HyperLook/src/HyperLook/DrawTool.class#L2818) | method |  |
| [`VisualCenter`](HyperLook/src/HyperLook/DrawTool.class#L2826) | method |  |
| [`NormalizeBottomLeft`](HyperLook/src/HyperLook/DrawTool.class#L2858) | method |  |
| [`SetBottomLeft`](HyperLook/src/HyperLook/DrawTool.class#L2870) | method |  |
| [`SetCenter`](HyperLook/src/HyperLook/DrawTool.class#L2878) | method |  |
| [`SnapToGrid`](HyperLook/src/HyperLook/DrawTool.class#L2887) | method |  |
| [`Normalize`](HyperLook/src/HyperLook/DrawTool.class#L2899) | method |  |
| [`ResetGridLines`](HyperLook/src/HyperLook/DrawTool.class#L2916) | method |  |
| [`SetGrid`](HyperLook/src/HyperLook/DrawTool.class#L2928) | method |  |
| [`ChangeGrid`](HyperLook/src/HyperLook/DrawTool.class#L2942) | method |  |
| [`ScrollPaper`](HyperLook/src/HyperLook/DrawTool.class#L2953) | method |  |
| [`HScrollJump`](HyperLook/src/HyperLook/DrawTool.class#L2996) | method |  |
| [`VScrollJump`](HyperLook/src/HyperLook/DrawTool.class#L2997) | method |  |
| [`CenterOnDrawing`](HyperLook/src/HyperLook/DrawTool.class#L3000) | method |  |
| [`FocusOnDrawing`](HyperLook/src/HyperLook/DrawTool.class#L3014) | method |  |
| [`MoveMarked`](HyperLook/src/HyperLook/DrawTool.class#L3025) | method |  |
| [`SelectLeft`](HyperLook/src/HyperLook/DrawTool.class#L3038) | method |  |
| [`SelectRight`](HyperLook/src/HyperLook/DrawTool.class#L3039) | method |  |
| [`SelectUp`](HyperLook/src/HyperLook/DrawTool.class#L3040) | method |  |
| [`SelectDown`](HyperLook/src/HyperLook/DrawTool.class#L3041) | method |  |
| [`SetScale`](HyperLook/src/HyperLook/DrawTool.class#L3050) | method |  |
| [`ZoomIn`](HyperLook/src/HyperLook/DrawTool.class#L3070) | method |  |
| [`ZoomOut`](HyperLook/src/HyperLook/DrawTool.class#L3074) | method |  |
| [`ZoomNormal`](HyperLook/src/HyperLook/DrawTool.class#L3078) | method |  |
| [`ResetPaper`](HyperLook/src/HyperLook/DrawTool.class#L3081) | method |  |
| [`InitPaperMx`](HyperLook/src/HyperLook/DrawTool.class#L3089) | method |  |
| [`InitPaper`](HyperLook/src/HyperLook/DrawTool.class#L3094) | method |  |
| [`DrawGrid`](HyperLook/src/HyperLook/DrawTool.class#L3109) | method |  |
| [`DrawPaper`](HyperLook/src/HyperLook/DrawTool.class#L3143) | method |  |
| [`ClipPanel`](HyperLook/src/HyperLook/DrawTool.class#L3167) | method |  |
| [`Panel`](HyperLook/src/HyperLook/DrawTool.class#L3177) | variable |  |
| [`DrawPan`](HyperLook/src/HyperLook/DrawTool.class#L3235) | method |  |
| [`SelectPanel`](HyperLook/src/HyperLook/DrawTool.class#L3261) | method |  |
| [`SetMode`](HyperLook/src/HyperLook/DrawTool.class#L3270) | method |  |
| [`DrawColors`](HyperLook/src/HyperLook/DrawTool.class#L3281) | method |  |
| [`ColorOnMouse`](HyperLook/src/HyperLook/DrawTool.class#L3343) | method |  |
| [`LWS`](HyperLook/src/HyperLook/DrawTool.class#L3417) | variable |  |
| [`NR`](HyperLook/src/HyperLook/DrawTool.class#L3418) | variable |  |
| [`MAR`](HyperLook/src/HyperLook/DrawTool.class#L3419) | variable |  |
| [`H`](HyperLook/src/HyperLook/DrawTool.class#L3420) | variable |  |
| [`WIDTH`](HyperLook/src/HyperLook/DrawTool.class#L3421) | variable |  |
| [`W`](HyperLook/src/HyperLook/DrawTool.class#L3422) | variable |  |
| [`HEIGHT`](HyperLook/src/HyperLook/DrawTool.class#L3423) | variable |  |
| [`DRAWSEL`](HyperLook/src/HyperLook/DrawTool.class#L3426) | method |  |
| [`LineWidthMenu`](HyperLook/src/HyperLook/DrawTool.class#L3435) | method |  |
| [`ARS`](HyperLook/src/HyperLook/DrawTool.class#L3536) | variable |  |
| [`ArrowMenu`](HyperLook/src/HyperLook/DrawTool.class#L3551) | method |  |
| [`DrawLineParam`](HyperLook/src/HyperLook/DrawTool.class#L3666) | method |  |
| [`LineParamOnMouse`](HyperLook/src/HyperLook/DrawTool.class#L3721) | method |  |
| [`DrawZoom`](HyperLook/src/HyperLook/DrawTool.class#L3758) | method |  |
| [`ScrollOnMouse`](HyperLook/src/HyperLook/DrawTool.class#L3777) | method |  |
| [`DrawObjects`](HyperLook/src/HyperLook/DrawTool.class#L3795) | method |  |
| [`UpdateDraw`](HyperLook/src/HyperLook/DrawTool.class#L3814) | method |  |
| [`UpdateAll`](HyperLook/src/HyperLook/DrawTool.class#L3822) | method |  |
| [`UpdateAllMarked`](HyperLook/src/HyperLook/DrawTool.class#L3829) | method |  |
| [`UpdateAllMarkedRect`](HyperLook/src/HyperLook/DrawTool.class#L3837) | method |  |
| [`Draw`](HyperLook/src/HyperLook/DrawTool.class#L3845) | method |  |
| [`BeginEditText`](HyperLook/src/HyperLook/DrawTool.class#L3872) | method |  |
| [`EndEditText`](HyperLook/src/HyperLook/DrawTool.class#L3885) | method |  |
| [`SetTextStyle`](HyperLook/src/HyperLook/DrawTool.class#L3900) | method |  |
| [`SetTextFont`](HyperLook/src/HyperLook/DrawTool.class#L3914) | method |  |
| [`SetTextFontSize`](HyperLook/src/HyperLook/DrawTool.class#L3928) | method |  |
| [`SetTextAdjust`](HyperLook/src/HyperLook/DrawTool.class#L3941) | method |  |
| [`AcceptFocus`](HyperLook/src/HyperLook/DrawTool.class#L3954) | method |  |
| [`RejectAscii`](HyperLook/src/HyperLook/DrawTool.class#L3964) | method |  |
| [`OnAscii`](HyperLook/src/HyperLook/DrawTool.class#L3972) | method |  |
| [`PanelOnMouse`](HyperLook/src/HyperLook/DrawTool.class#L4035) | method |  |
| [`OnMouse`](HyperLook/src/HyperLook/DrawTool.class#L4081) | method |  |
| [`OnAdjust`](HyperLook/src/HyperLook/DrawTool.class#L4127) | method |  |
| [`PrepareMenus`](HyperLook/src/HyperLook/DrawTool.class#L4146) | method |  |
| [`OnMenu`](HyperLook/src/HyperLook/DrawTool.class#L4173) | method |  |
| [`OnMeta`](HyperLook/src/HyperLook/DrawTool.class#L4190) | method |  |
| [`RevObjects`](HyperLook/src/HyperLook/DrawTool.class#L4214) | variable |  |
| [`RevFileName`](HyperLook/src/HyperLook/DrawTool.class#L4215) | variable |  |
| [`Changed`](HyperLook/src/HyperLook/DrawTool.class#L4218) | method |  |
| [`CloseDraw`](HyperLook/src/HyperLook/DrawTool.class#L4229) | method |  |
| [`NewDraw`](HyperLook/src/HyperLook/DrawTool.class#L4243) | method | -- Erase the drawing. |
| [`CloseDrawing`](HyperLook/src/HyperLook/DrawTool.class#L4265) | method | -- Close the drawing. |
| [`NewDrawing`](HyperLook/src/HyperLook/DrawTool.class#L4275) | method | -- Erase the current drawing, ask the user. |
| [`RevertDrawing`](HyperLook/src/HyperLook/DrawTool.class#L4285) | method | -- Revert the drawing and ask the user. |
| [`OpenDrawing`](HyperLook/src/HyperLook/DrawTool.class#L4296) | method | -- Ask the user to open a drawing. |
| [`SaveDrawing`](HyperLook/src/HyperLook/DrawTool.class#L4315) | method | -- Save the drawing |
| [`SaveAsDrawing`](HyperLook/src/HyperLook/DrawTool.class#L4325) | method | -- Ask the user for a file name and save the drawing |
| [`SaveEPSDrawing`](HyperLook/src/HyperLook/DrawTool.class#L4335) | method | -- Ask the user for an eps file name and save the drawing as epsf |
| [`OpenDraw`](HyperLook/src/HyperLook/DrawTool.class#L4350) | method | filename -- Load a drawing into the drawing tool |
| [`ImportDataFile`](HyperLook/src/HyperLook/DrawTool.class#L4392) | method |  |
| [`ImportDraw`](HyperLook/src/HyperLook/DrawTool.class#L4400) | method |  |
| [`EXTDICT`](HyperLook/src/HyperLook/DrawTool.class#L4420) | variable |  |
| [`ImportFile`](HyperLook/src/HyperLook/DrawTool.class#L4522) | method | filename -- Import an image/drawing/eps into the drawing tool |
| [`SaveEPSDraw`](HyperLook/src/HyperLook/DrawTool.class#L4542) | method | filename -- Save the drawing as EPSF to a file. |
| [`SaveDraw`](HyperLook/src/HyperLook/DrawTool.class#L4585) | method | filename -- Save the drawing to a file. |
| [`RevertDraw`](HyperLook/src/HyperLook/DrawTool.class#L4628) | method | -- Revert the drawing. |
| [`PrintDrawing`](HyperLook/src/HyperLook/DrawTool.class#L4659) | method | -- Print the current drawing. |
| [`OnSize`](HyperLook/src/HyperLook/DrawTool.class#L4685) | method |  |
| [`SetValueData`](HyperLook/src/HyperLook/DrawTool.class#L4694) | method |  |
| [`SetValue`](HyperLook/src/HyperLook/DrawTool.class#L4718) | method | null\|drawing\|filename -- Assign a value to the drawing tool. |
| [`SetEditable`](HyperLook/src/HyperLook/DrawTool.class#L4745) | method | bool -- Make the drawing tool editable or not. |
| [`SetGridLines`](HyperLook/src/HyperLook/DrawTool.class#L4756) | method | bool -- Switch the grid lines on or off. |

<a id="class-field"></a>
### Field

In [HyperLook/src/HyperLook/Field.class:107](HyperLook/src/HyperLook/Field.class#L107). Superclasses: [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is a text field.

| Slot | Kind | Documentation |
|---|---|---|
| [`Editable?`](HyperLook/src/HyperLook/Field.class#L114) | variable, saved | True if the text is editable. |
| [`EditTrans?`](HyperLook/src/HyperLook/Field.class#L116) | variable, saved | True if the text is transparent. |
| [`EditBox?`](HyperLook/src/HyperLook/Field.class#L124) | variable, saved | True if a box is drawn around the text. |
| [`Changed?`](HyperLook/src/HyperLook/Field.class#L127) | variable | True if the text has been changed since the last SetValue. |
| [`Number?`](HyperLook/src/HyperLook/Field.class#L129) | variable, saved | True if the text may only contain numbers. |
| [`Valid?`](HyperLook/src/HyperLook/Field.class#L131) | variable |  |
| [`Visible?`](HyperLook/src/HyperLook/Field.class#L132) | variable |  |
| [`Value`](HyperLook/src/HyperLook/Field.class#L133) | variable | The string that is being edited. |
| [`MaxLength`](HyperLook/src/HyperLook/Field.class#L134) | variable, saved | The maximum length of the Value. |
| [`showStart`](HyperLook/src/HyperLook/Field.class#L138) | variable |  |
| [`showEnd`](HyperLook/src/HyperLook/Field.class#L139) | variable |  |
| [`selStart`](HyperLook/src/HyperLook/Field.class#L140) | variable |  |
| [`selEnd`](HyperLook/src/HyperLook/Field.class#L141) | variable |  |
| [`FocusNr`](HyperLook/src/HyperLook/Field.class#L142) | variable |  |
| [`Adjust`](HyperLook/src/HyperLook/Field.class#L144) | variable, saved | How the text is adjusted (/Left, /Center, /Right). |
| [`Width`](HyperLook/src/HyperLook/Field.class#L148) | variable |  |
| [`Height`](HyperLook/src/HyperLook/Field.class#L149) | variable |  |
| [`Matrix`](HyperLook/src/HyperLook/Field.class#L150) | variable |  |
| [`ScrollColor`](HyperLook/src/HyperLook/Field.class#L152) | variable, saved | The stroke color of the scroll buttons. |
| [`ScrollFill`](HyperLook/src/HyperLook/Field.class#L155) | variable, saved | The fill color of the scroll buttons. |
| [`SelectionColor`](HyperLook/src/HyperLook/Field.class#L158) | variable, saved | The color of the text selection. |
| [`WordSp`](HyperLook/src/HyperLook/Field.class#L165) | variable | A string containing the characters that seperate words. |
| [`ClassHelpText`](HyperLook/src/HyperLook/Field.class#L173) | method |  |
| [`FitValue`](HyperLook/src/HyperLook/Field.class#L192) | method |  |
| [`validate`](HyperLook/src/HyperLook/Field.class#L244) | method | -- Format and validate the text. |
| [`invalidate`](HyperLook/src/HyperLook/Field.class#L261) | method | -- Invalidate the text. |
| [`OnSize`](HyperLook/src/HyperLook/Field.class#L263) | method |  |
| [`initdraw`](HyperLook/src/HyperLook/Field.class#L269) | method |  |
| [`LeftArrowPath`](HyperLook/src/HyperLook/Field.class#L272) | method |  |
| [`RightArrowPath`](HyperLook/src/HyperLook/Field.class#L282) | method |  |
| [`DrawInterior`](HyperLook/src/HyperLook/Field.class#L297) | method |  |
| [`DrawSelection$s1`](HyperLook/src/HyperLook/Field.class#L327) | variable |  |
| [`Center`](HyperLook/src/HyperLook/Field.class#L329) | method |  |
| [`Right`](HyperLook/src/HyperLook/Field.class#L330) | method |  |
| [`DrawSelection`](HyperLook/src/HyperLook/Field.class#L340) | method |  |
| [`DoSelect`](HyperLook/src/HyperLook/Field.class#L381) | method |  |
| [`DrawCursor`](HyperLook/src/HyperLook/Field.class#L404) | method |  |
| [`DrawValue$s2`](HyperLook/src/HyperLook/Field.class#L416) | variable |  |
| [`DrawValue`](HyperLook/src/HyperLook/Field.class#L428) | method |  |
| [`Draw`](HyperLook/src/HyperLook/Field.class#L437) | method |  |
| [`reDraw`](HyperLook/src/HyperLook/Field.class#L457) | method |  |
| [`scrollDraw`](HyperLook/src/HyperLook/Field.class#L504) | method |  |
| [`Selection`](HyperLook/src/HyperLook/Field.class#L527) | method | -- str The currently selected text. |
| [`spaceBegin`](HyperLook/src/HyperLook/Field.class#L533) | method |  |
| [`spaceEnd`](HyperLook/src/HyperLook/Field.class#L542) | method |  |
| [`wordBegin`](HyperLook/src/HyperLook/Field.class#L552) | method |  |
| [`wordEnd`](HyperLook/src/HyperLook/Field.class#L560) | method |  |
| [`SelectText`](HyperLook/src/HyperLook/Field.class#L566) | method |  |
| [`SelectAll`](HyperLook/src/HyperLook/Field.class#L578) | method | -- Select all text. |
| [`SelectUp`](HyperLook/src/HyperLook/Field.class#L580) | method | -- Go to the beginning of the text. |
| [`SelectDown`](HyperLook/src/HyperLook/Field.class#L582) | method | -- Go to the end of the text. |
| [`SelectLeft`](HyperLook/src/HyperLook/Field.class#L586) | method | -- Move the cursor left. |
| [`SelectRight`](HyperLook/src/HyperLook/Field.class#L590) | method | -- Move the cursor right. |
| [`SelectLine`](HyperLook/src/HyperLook/Field.class#L596) | method | n -- Select a line of text. |
| [`Copy`](HyperLook/src/HyperLook/Field.class#L602) | method | -- Copy the current selection to the clipboard. |
| [`Clear`](HyperLook/src/HyperLook/Field.class#L610) | method | -- Clear the current selection. |
| [`Cut`](HyperLook/src/HyperLook/Field.class#L620) | method | -- Cut the current selection to the clipboard. |
| [`Paste`](HyperLook/src/HyperLook/Field.class#L628) | method | -- Paste text from the clipboard. |
| [`isNumber`](HyperLook/src/HyperLook/Field.class#L638) | method |  |
| [`EditInsertString`](HyperLook/src/HyperLook/Field.class#L660) | method | str -- Insert a string. |
| [`ClipboardTextData`](HyperLook/src/HyperLook/Field.class#L677) | method |  |
| [`OnAsciiUp`](HyperLook/src/HyperLook/Field.class#L687) | method |  |
| [`OnAscii$s3`](HyperLook/src/HyperLook/Field.class#L698) | variable |  |
| [`Action`](HyperLook/src/HyperLook/Field.class#L712) | variable |  |
| [`OnAscii`](HyperLook/src/HyperLook/Field.class#L762) | method |  |
| [`FocusRank`](HyperLook/src/HyperLook/Field.class#L768) | method |  |
| [`AcceptFocus`](HyperLook/src/HyperLook/Field.class#L771) | method |  |
| [`RejectAscii`](HyperLook/src/HyperLook/Field.class#L779) | method |  |
| [`ExecWordAction`](HyperLook/src/HyperLook/Field.class#L791) | method |  |
| [`selBegin`](HyperLook/src/HyperLook/Field.class#L803) | variable |  |
| [`xy2off$s4`](HyperLook/src/HyperLook/Field.class#L806) | variable |  |
| [`xy2off`](HyperLook/src/HyperLook/Field.class#L819) | method |  |
| [`TrackMouse`](HyperLook/src/HyperLook/Field.class#L845) | method |  |
| [`OnMouse`](HyperLook/src/HyperLook/Field.class#L871) | method |  |
| [`SetValue`](HyperLook/src/HyperLook/Field.class#L949) | method | text -- Set the value of the field. |
| [`SetValue$s5`](HyperLook/src/HyperLook/Field.class#L950) | variable |  |
| [`integertype`](HyperLook/src/HyperLook/Field.class#L952) | method |  |
| [`realtype`](HyperLook/src/HyperLook/Field.class#L953) | method |  |
| [`stringtype`](HyperLook/src/HyperLook/Field.class#L954) | method |  |
| [`arraytype`](HyperLook/src/HyperLook/Field.class#L955) | method |  |
| [`nametype`](HyperLook/src/HyperLook/Field.class#L956) | method |  |
| [`SetAdjust`](HyperLook/src/HyperLook/Field.class#L981) | method | name -- Set the field adjust (/Left, /Center, /Right). |
| [`SetBoxed`](HyperLook/src/HyperLook/Field.class#L988) | method | bool -- Make the field boxed or not. |
| [`SetEditable`](HyperLook/src/HyperLook/Field.class#L995) | method | bool -- Make the field editable or not. |
| [`SetTransparent`](HyperLook/src/HyperLook/Field.class#L1006) | method | bool -- Make the field transparent or not. |
| [`FontChange`](HyperLook/src/HyperLook/Field.class#L1015) | method |  |

<a id="class-graphobject"></a>
### GraphObject

In [HyperLook/src/HyperLook/GraphObject.class:76](HyperLook/src/HyperLook/GraphObject.class#L76). Superclasses: [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the graphical object class.

| Slot | Kind | Documentation |
|---|---|---|
| [`Matrix`](HyperLook/src/HyperLook/GraphObject.class#L83) | variable, saved, own | The matrix which defines the coordinate system in which the object is displayed. |
| [`Width`](HyperLook/src/HyperLook/GraphObject.class#L86) | variable, saved, own | The width of the object in its own coordinate system. |
| [`Height`](HyperLook/src/HyperLook/GraphObject.class#L89) | variable, saved, own | The height of the object in its own coordinate system. |
| [`MyStack`](HyperLook/src/HyperLook/GraphObject.class#L93) | variable, own | A reference to the stack to which this object belongs. For stacks, this is identical to 'Self'. |
| [`ClassHelpText`](HyperLook/src/HyperLook/GraphObject.class#L99) | variable | The default help text for this object. |
| [`HelpText`](HyperLook/src/HyperLook/GraphObject.class#L100) | variable, saved | Help text describing the object. |
| [`GetHelpText`](HyperLook/src/HyperLook/GraphObject.class#L108) | method | -- str\|null Return some help text fordescribing the object. Redefine this in your script if you want to provide help for an object. |
| [`HelpInfo`](HyperLook/src/HyperLook/GraphObject.class#L119) | method | -- Show the help text properties for this object. |
| [`x`](HyperLook/src/HyperLook/GraphObject.class#L127) | method | -- x The x coordinate of the object, on the stack. |
| [`y`](HyperLook/src/HyperLook/GraphObject.class#L130) | method | -- x The y coordinate of the object, on the stack. |
| [`InitMatrix`](HyperLook/src/HyperLook/GraphObject.class#L137) | method | -- Set the current transformation matrix to the object's coordinate system. |
| [`MyCanvas`](HyperLook/src/HyperLook/GraphObject.class#L142) | method | -- canvas Return the canvas on which the object draws. |
| [`SetCanvas`](HyperLook/src/HyperLook/GraphObject.class#L149) | method | -- Set the current canvas to the object's canvas, and initialize the coordinate system. |
| [`SetScript`](HyperLook/src/HyperLook/GraphObject.class#L162) | method | string -- boolean Change the script of the object. Returns true if successful. |
| [`ScriptInfo`](HyperLook/src/HyperLook/GraphObject.class#L210) | method | -- Show the script for this object. |
| [`NewGroup`](HyperLook/src/HyperLook/GraphObject.class#L217) | method |  |
| [`OnMouse2`](HyperLook/src/HyperLook/GraphObject.class#L237) | method | -- Called on a mouse double click. |
| [`OnStackSize`](HyperLook/src/HyperLook/GraphObject.class#L240) | method | -- Called on stack size change. |
| [`OnStackIconify`](HyperLook/src/HyperLook/GraphObject.class#L243) | method | -- Called on stack iconification. |
| [`OnStackDeIconify`](HyperLook/src/HyperLook/GraphObject.class#L246) | method | -- Called on stack deiconification. |

<a id="class-hlmenu"></a>
### HLMenu

In [HyperLook/src/HyperLook/tntmenu.ps:179](HyperLook/src/HyperLook/tntmenu.ps#L179). Superclasses: [HyperLook](#class-hyperlook) → ClassObject. This is a class that handles HyperLook menus.

| Slot | Kind | Documentation |
|---|---|---|
| [`MenuFontSize`](HyperLook/src/HyperLook/tntmenu.ps#L182) | variable |  |
| [`MenuFontName`](HyperLook/src/HyperLook/tntmenu.ps#L183) | variable |  |
| [`MenuFont`](HyperLook/src/HyperLook/tntmenu.ps#L184) | variable |  |
| [`MenuInActiveFont`](HyperLook/src/HyperLook/tntmenu.ps#L185) | variable |  |
| [`MenuMinWidth`](HyperLook/src/HyperLook/tntmenu.ps#L186) | variable |  |
| [`MenuLeftMargin`](HyperLook/src/HyperLook/tntmenu.ps#L187) | variable |  |
| [`MenuRightMargin`](HyperLook/src/HyperLook/tntmenu.ps#L188) | variable |  |
| [`MenuTopMargin`](HyperLook/src/HyperLook/tntmenu.ps#L189) | variable |  |
| [`MenuBottomMargin`](HyperLook/src/HyperLook/tntmenu.ps#L190) | variable |  |
| [`MenuColor`](HyperLook/src/HyperLook/tntmenu.ps#L191) | variable |  |
| [`MenuFillColor`](HyperLook/src/HyperLook/tntmenu.ps#L192) | variable |  |
| [`MenuShadowColor`](HyperLook/src/HyperLook/tntmenu.ps#L193) | variable |  |
| [`MenuShadowWidth`](HyperLook/src/HyperLook/tntmenu.ps#L194) | variable |  |
| [`MenuDictSize`](HyperLook/src/HyperLook/tntmenu.ps#L195) | variable |  |
| [`MenuMarkMargin`](HyperLook/src/HyperLook/tntmenu.ps#L196) | variable |  |
| [`MenuPullMargin`](HyperLook/src/HyperLook/tntmenu.ps#L197) | variable |  |
| [`MenuPullMin`](HyperLook/src/HyperLook/tntmenu.ps#L198) | variable |  |
| [`MenuPullMax`](HyperLook/src/HyperLook/tntmenu.ps#L199) | variable |  |
| [`MenuMaxY`](HyperLook/src/HyperLook/tntmenu.ps#L200) | variable |  |
| [`MenuMaxX`](HyperLook/src/HyperLook/tntmenu.ps#L201) | variable |  |
| [`MenuIndex`](HyperLook/src/HyperLook/tntmenu.ps#L202) | variable |  |
| [`MenuStack`](HyperLook/src/HyperLook/tntmenu.ps#L203) | variable |  |
| [`MenuTarget`](HyperLook/src/HyperLook/tntmenu.ps#L204) | variable |  |
| [`MenuItemHeight`](HyperLook/src/HyperLook/tntmenu.ps#L205) | variable |  |
| [`MenuDingWidth`](HyperLook/src/HyperLook/tntmenu.ps#L206) | variable |  |
| [`MenuItemString`](HyperLook/src/HyperLook/tntmenu.ps#L211) | method |  |
| [`MenuItemFlags`](HyperLook/src/HyperLook/tntmenu.ps#L212) | method |  |
| [`MenuItemAction`](HyperLook/src/HyperLook/tntmenu.ps#L213) | method |  |
| [`MenuItemKey`](HyperLook/src/HyperLook/tntmenu.ps#L214) | method |  |
| [`MenuItemPull?`](HyperLook/src/HyperLook/tntmenu.ps#L215) | method |  |
| [`MenuItemActive?`](HyperLook/src/HyperLook/tntmenu.ps#L216) | method |  |
| [`MenuItemMarked?`](HyperLook/src/HyperLook/tntmenu.ps#L217) | method |  |
| [`MenuKey?`](HyperLook/src/HyperLook/tntmenu.ps#L218) | method |  |
| [`MenuKeyString`](HyperLook/src/HyperLook/tntmenu.ps#L221) | method |  |
| [`layout`](HyperLook/src/HyperLook/tntmenu.ps#L231) | method |  |
| [`MenuNrItems`](HyperLook/src/HyperLook/tntmenu.ps#L256) | method |  |
| [`MenuWidth`](HyperLook/src/HyperLook/tntmenu.ps#L257) | method |  |
| [`MenuHeight`](HyperLook/src/HyperLook/tntmenu.ps#L258) | method |  |
| [`invalidate`](HyperLook/src/HyperLook/tntmenu.ps#L261) | method |  |
| [`setmenu`](HyperLook/src/HyperLook/tntmenu.ps#L267) | method |  |
| [`new`](HyperLook/src/HyperLook/tntmenu.ps#L270) | method |  |
| [`TopMenu`](HyperLook/src/HyperLook/tntmenu.ps#L274) | method |  |
| [`TopCanvas`](HyperLook/src/HyperLook/tntmenu.ps#L275) | method |  |
| [`PushMenu`](HyperLook/src/HyperLook/tntmenu.ps#L278) | method |  |
| [`PopMenu`](HyperLook/src/HyperLook/tntmenu.ps#L281) | method |  |
| [`WhichMenu`](HyperLook/src/HyperLook/tntmenu.ps#L287) | method |  |
| [`HandleDown`](HyperLook/src/HyperLook/tntmenu.ps#L292) | method |  |
| [`HandleDrag`](HyperLook/src/HyperLook/tntmenu.ps#L302) | method |  |
| [`HandleUp`](HyperLook/src/HyperLook/tntmenu.ps#L326) | method |  |
| [`showxy`](HyperLook/src/HyperLook/tntmenu.ps#L333) | method |  |
| [`Show`](HyperLook/src/HyperLook/tntmenu.ps#L345) | method |  |
| [`shownow`](HyperLook/src/HyperLook/tntmenu.ps#L348) | method |  |
| [`popup`](HyperLook/src/HyperLook/tntmenu.ps#L364) | method |  |
| [`popdown`](HyperLook/src/HyperLook/tntmenu.ps#L365) | method |  |
| [`DrawMenuItem`](HyperLook/src/HyperLook/tntmenu.ps#L371) | method |  |
| [`InvertItem`](HyperLook/src/HyperLook/tntmenu.ps#L416) | method |  |
| [`repaint`](HyperLook/src/HyperLook/tntmenu.ps#L429) | method |  |
| [`currentkey`](HyperLook/src/HyperLook/tntmenu.ps#L447) | method |  |
| [`MenuKeySelect`](HyperLook/src/HyperLook/tntmenu.ps#L454) | method |  |
| [`MetaKey`](HyperLook/src/HyperLook/tntmenu.ps#L473) | method |  |
| [`MenuSelect`](HyperLook/src/HyperLook/tntmenu.ps#L482) | method |  |
| [`SelectItem`](HyperLook/src/HyperLook/tntmenu.ps#L491) | method |  |
| [`MenuSelectItem`](HyperLook/src/HyperLook/tntmenu.ps#L498) | method |  |
| [`indexitemstring`](HyperLook/src/HyperLook/tntmenu.ps#L521) | method |  |
| [`destroy`](HyperLook/src/HyperLook/tntmenu.ps#L528) | method |  |
| [`deleteitem`](HyperLook/src/HyperLook/tntmenu.ps#L531) | method |  |
| [`markitem`](HyperLook/src/HyperLook/tntmenu.ps#L543) | method |  |
| [`unmarkitem`](HyperLook/src/HyperLook/tntmenu.ps#L552) | method |  |
| [`unmarkall`](HyperLook/src/HyperLook/tntmenu.ps#L560) | method |  |
| [`activeitem`](HyperLook/src/HyperLook/tntmenu.ps#L563) | method |  |
| [`inactiveitem`](HyperLook/src/HyperLook/tntmenu.ps#L572) | method |  |
| [`inactiveall`](HyperLook/src/HyperLook/tntmenu.ps#L581) | method |  |
| [`activeall`](HyperLook/src/HyperLook/tntmenu.ps#L584) | method |  |
| [`insertitem`](HyperLook/src/HyperLook/tntmenu.ps#L589) | method |  |
| [`appenditem`](HyperLook/src/HyperLook/tntmenu.ps#L597) | method |  |
| [`changeitem`](HyperLook/src/HyperLook/tntmenu.ps#L600) | method |  |

<a id="class-hyperlook"></a>
### HyperLook

In [HyperLook/src/HyperLook/hyperlook.ps:70](HyperLook/src/HyperLook/hyperlook.ps#L70). Superclasses: ClassObject. This is the HyperLook class, which contains all the functionality inherited by the other HyperLook objects.

| Slot | Kind | Documentation |
|---|---|---|
| [`LoadDocumentation?`](HyperLook/src/HyperLook/hyperlook.ps#L72) | variable |  |
| [`Documentation`](HyperLook/src/HyperLook/hyperlook.ps#L73) | variable |  |
| [`document`](HyperLook/src/HyperLook/hyperlook.ps#L77) | method |  |
| [`documentq`](HyperLook/src/HyperLook/hyperlook.ps#L85) | method |  |
| [`doc`](HyperLook/src/HyperLook/hyperlook.ps#L89) | method |  |
| [`MyStack`](HyperLook/src/HyperLook/hyperlook.ps#L121) | variable | The stack containing the current object. |
| [`ObjectParent`](HyperLook/src/HyperLook/hyperlook.ps#L122) | variable | The parent of the object. |
| [`Self`](HyperLook/src/HyperLook/hyperlook.ps#L123) | variable | The current object |
| [`ObjectString`](HyperLook/src/HyperLook/hyperlook.ps#L128) | variable | -- Returns a string, describing the type and name of the object. |

<a id="class-list"></a>
### List

In [HyperLook/src/HyperLook/List.class:97](HyperLook/src/HyperLook/List.class#L97). Superclasses: [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the scrolling list class.

| Slot | Kind | Documentation |
|---|---|---|
| [`Lines`](HyperLook/src/HyperLook/List.class#L105) | variable | The number of visible lines. |
| [`LineHeight`](HyperLook/src/HyperLook/List.class#L106) | variable | The Height of the lines. |
| [`Top`](HyperLook/src/HyperLook/List.class#L107) | variable | The number of the top item. |
| [`Value`](HyperLook/src/HyperLook/List.class#L108) | variable | A list of strings, the items of the list. |
| [`Selection`](HyperLook/src/HyperLook/List.class#L110) | variable, saved | True if the selection has changed since the last SetValue. |
| [`Changed?`](HyperLook/src/HyperLook/List.class#L114) | variable |  |
| [`Exclusive?`](HyperLook/src/HyperLook/List.class#L115) | variable, saved | True if at most one item can be selected at any time. |
| [`Required?`](HyperLook/src/HyperLook/List.class#L118) | variable, saved | True if at least one item must be selected at any time. |
| [`Boxed?`](HyperLook/src/HyperLook/List.class#L121) | variable, saved | True if a box should be drawn around the list. |
| [`Editable?`](HyperLook/src/HyperLook/List.class#L124) | variable, saved | True if the selection can be changed. |
| [`Focus?`](HyperLook/src/HyperLook/List.class#L129) | variable |  |
| [`Visible?`](HyperLook/src/HyperLook/List.class#L130) | variable |  |
| [`Color`](HyperLook/src/HyperLook/List.class#L131) | variable |  |
| [`FillColor`](HyperLook/src/HyperLook/List.class#L132) | variable |  |
| [`ScrollColor`](HyperLook/src/HyperLook/List.class#L134) | variable, saved | The stroke color of the scrollbar. |
| [`ScrollFill`](HyperLook/src/HyperLook/List.class#L137) | variable, saved | The fill color of the scrollbar. |
| [`SelectionColor`](HyperLook/src/HyperLook/List.class#L140) | variable, saved | The color of the selected items. |
| [`Width`](HyperLook/src/HyperLook/List.class#L144) | variable |  |
| [`Height`](HyperLook/src/HyperLook/List.class#L145) | variable |  |
| [`Matrix`](HyperLook/src/HyperLook/List.class#L146) | variable |  |

<a id="class-pulldown"></a>
### PullDown

In [HyperLook/src/HyperLook/PullDown.class:83](HyperLook/src/HyperLook/PullDown.class#L83). Superclasses: [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the pulldown menu class.

| Slot | Kind | Documentation |
|---|---|---|
| [`Matrix`](HyperLook/src/HyperLook/PullDown.class#L88) | variable |  |
| [`Width`](HyperLook/src/HyperLook/PullDown.class#L89) | variable |  |
| [`Height`](HyperLook/src/HyperLook/PullDown.class#L90) | variable |  |
| [`Visible?`](HyperLook/src/HyperLook/PullDown.class#L91) | variable |  |
| [`ShadowSize`](HyperLook/src/HyperLook/PullDown.class#L93) | variable, saved, own | The size of the shadow. |
| [`ShadowColor`](HyperLook/src/HyperLook/PullDown.class#L94) | variable, saved, own | The color of the shadow. |
| [`MenuFillColor`](HyperLook/src/HyperLook/PullDown.class#L95) | variable, saved | The color of the menu. |
| [`SetLabel?`](HyperLook/src/HyperLook/PullDown.class#L98) | variable, saved, own | True if the label is to be changed when the user makes a selection. |
| [`Value`](HyperLook/src/HyperLook/PullDown.class#L103) | variable | A list of menu items. A single '-' will appear as a horizontal line. |
| [`Label`](HyperLook/src/HyperLook/PullDown.class#L104) | variable |  |
| [`Changed?`](HyperLook/src/HyperLook/PullDown.class#L105) | variable | True if the pulldown's value has been changed. |
| [`MenuFontName`](HyperLook/src/HyperLook/PullDown.class#L108) | variable, saved | The name of the font which is used to display text in the menu. |
| [`MenuFontSize`](HyperLook/src/HyperLook/PullDown.class#L111) | variable, saved | The size of the font (in points) which is used to display text in the menu. |
| [`ClassHelpText`](HyperLook/src/HyperLook/PullDown.class#L114) | variable |  |
| [`DrawValue`](HyperLook/src/HyperLook/PullDown.class#L124) | method | -- Draw the label of the object. Usually called after a 'SetValue'. |
| [`Draw`](HyperLook/src/HyperLook/PullDown.class#L140) | method | -- Draw the object. |
| [`MenuItemString`](HyperLook/src/HyperLook/PullDown.class#L158) | method |  |
| [`MenuItemIndent`](HyperLook/src/HyperLook/PullDown.class#L170) | method |  |
| [`CreateMenu`](HyperLook/src/HyperLook/PullDown.class#L188) | method | menulist -- menu Creates a real live menu from the list of strings. Indented items are magically put into submenus at the appropriate depths. |
| [`MakeMenu`](HyperLook/src/HyperLook/PullDown.class#L207) | method | -- menu Makes a nested set of menus from the pulldown's list of strings. |
| [`TheMenu`](HyperLook/src/HyperLook/PullDown.class#L238) | method | -- menu Returns the pulldown menu. |
| [`DoSelect`](HyperLook/src/HyperLook/PullDown.class#L258) | method | string -- Called when a menu item is selected. |
| [`OnMouse`](HyperLook/src/HyperLook/PullDown.class#L272) | method | -- Called when the user clicks the left mouse button in this pulldown. Pop up a menu. |
| [`OnSize`](HyperLook/src/HyperLook/PullDown.class#L283) | method | -- Called when the pulldown is resized. Throw away the menu. |
| [`SetMenu`](HyperLook/src/HyperLook/PullDown.class#L290) | method | text -- Set the menu of the object. |
| [`SetValue`](HyperLook/src/HyperLook/PullDown.class#L310) | method | name/string/list -- If the argument is a name or a string the label of the object is changed. If the argument is a list of strings, then the menu is changed. |

<a id="class-rootobject"></a>
### RootObject

In [HyperLook/src/HyperLook/RootObject.class:114](HyperLook/src/HyperLook/RootObject.class#L114). Superclasses: [HyperLook](#class-hyperlook) → ClassObject. This is the RootObject class, that supports HyperLook objects.

| Slot | Kind | Documentation |
|---|---|---|
| [`persistent`](HyperLook/src/HyperLook/RootObject.class#L123) | variable | An array of persistent variable names. |
| [`persistentdict`](HyperLook/src/HyperLook/RootObject.class#L128) | variable | A dictionary of persistent variable names. |
| [`persist`](HyperLook/src/HyperLook/RootObject.class#L144) | method | name\|list -- Cause the named variable or list of variable names to be persistent, so the value is saved with the object. See also: pers. |
| [`pers`](HyperLook/src/HyperLook/RootObject.class#L164) | method | name val -- name val Declare the name as a persistent variable. See also: persist. |
| [`Instance`](HyperLook/src/HyperLook/RootObject.class#L169) | variable |  |
| [`instance`](HyperLook/src/HyperLook/RootObject.class#L177) | method, own | name\|list -- Cause the named variable or list of variable names to be stored in the instance instead of the class, so each object gets its own private copy. S… |
| [`inst`](HyperLook/src/HyperLook/RootObject.class#L189) | method, own | name val -- name val Declare the name as an instance variable. See also: instance. |
| [`cleanoutclass`](HyperLook/src/HyperLook/RootObject.class#L193) | method |  |
| [`ObjectName`](HyperLook/src/HyperLook/RootObject.class#L204) | variable, own | The name of the object. |
| [`ObjectParent`](HyperLook/src/HyperLook/RootObject.class#L205) | variable, saved, own | The parent of the object. |
| [`Script`](HyperLook/src/HyperLook/RootObject.class#L208) | variable, own | The script of the object. A textual version of user-defined methods. |
| [`ForeignScript`](HyperLook/src/HyperLook/RootObject.class#L212) | variable, saved | The foreign language version of the object's script. If not null it should be compiled to produce the PostScript script. |
| [`LocalDict`](HyperLook/src/HyperLook/RootObject.class#L215) | variable, saved |  |
| [`LocalInstances`](HyperLook/src/HyperLook/RootObject.class#L216) | variable |  |
| [`ReInit`](HyperLook/src/HyperLook/RootObject.class#L228) | method | -- Reinitialize an instance by cleaning it out, executing the script, and installing persistent, instance, and local variables. |
| [`NewInit`](HyperLook/src/HyperLook/RootObject.class#L273) | method |  |
| [`clone`](HyperLook/src/HyperLook/RootObject.class#L284) | method | -- clone Make a copy of the object. |
| [`destroy`](HyperLook/src/HyperLook/RootObject.class#L299) | method | -- Murder the object. |
| [`obsolete`](HyperLook/src/HyperLook/RootObject.class#L301) | method |  |
| [`Self`](HyperLook/src/HyperLook/RootObject.class#L304) | method |  |
| [`DoIt`](HyperLook/src/HyperLook/RootObject.class#L311) | method | ... args proc -- Execute the procedure in the context of the object. |
| [`ObjectString`](HyperLook/src/HyperLook/RootObject.class#L314) | method |  |

<a id="class-slider"></a>
### Slider

In [HyperLook/src/HyperLook/Slider.class:82](HyperLook/src/HyperLook/Slider.class#L82). Superclasses: [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the slider class. It supports two types: /Bar and /ScrollBar.

| Slot | Kind | Documentation |
|---|---|---|
| [`Matrix`](HyperLook/src/HyperLook/Slider.class#L87) | variable |  |
| [`Width`](HyperLook/src/HyperLook/Slider.class#L88) | variable |  |
| [`Height`](HyperLook/src/HyperLook/Slider.class#L89) | variable |  |
| [`Visible?`](HyperLook/src/HyperLook/Slider.class#L90) | variable |  |
| [`SliderType`](HyperLook/src/HyperLook/Slider.class#L92) | variable, saved, own | The type of the slider: /Bar, or /ScrollBar. |
| [`Box?`](HyperLook/src/HyperLook/Slider.class#L93) | variable, saved, own | True if there is a box around the slider. |
| [`ShowValue?`](HyperLook/src/HyperLook/Slider.class#L94) | variable, saved, own | True if the value of the slider is shown. |
| [`Vertical?`](HyperLook/src/HyperLook/Slider.class#L97) | variable, saved, own | True if the slider's height is greater than its width. |
| [`Editable?`](HyperLook/src/HyperLook/Slider.class#L98) | variable, saved, own | True if the slider can be changed by the user. |
| [`MinValue`](HyperLook/src/HyperLook/Slider.class#L99) | variable, saved, own | The minimum value of the slider. |
| [`MaxValue`](HyperLook/src/HyperLook/Slider.class#L100) | variable, saved, own | The maximum value of the slider. |
| [`Value`](HyperLook/src/HyperLook/Slider.class#L101) | variable | The value of the slider. |
| [`ValueColor`](HyperLook/src/HyperLook/Slider.class#L102) | variable, saved, own | The color of the slider's value part. |
| [`Changed?`](HyperLook/src/HyperLook/Slider.class#L103) | variable | True if the slider's value has been changed. |
| [`ClassHelpText`](HyperLook/src/HyperLook/Slider.class#L109) | method |  |
| [`HScrollX`](HyperLook/src/HyperLook/Slider.class#L129) | variable |  |
| [`HScrollY`](HyperLook/src/HyperLook/Slider.class#L130) | variable |  |
| [`HScrollW`](HyperLook/src/HyperLook/Slider.class#L131) | method |  |
| [`HScrollValue`](HyperLook/src/HyperLook/Slider.class#L132) | method |  |
| [`HScrollMax`](HyperLook/src/HyperLook/Slider.class#L133) | method |  |
| [`HScrollPageSize`](HyperLook/src/HyperLook/Slider.class#L134) | method |  |
| [`HScrollJump`](HyperLook/src/HyperLook/Slider.class#L135) | method |  |
| [`VScrollX`](HyperLook/src/HyperLook/Slider.class#L138) | variable |  |
| [`VScrollY`](HyperLook/src/HyperLook/Slider.class#L139) | variable |  |
| [`VScrollH`](HyperLook/src/HyperLook/Slider.class#L140) | method |  |
| [`VScrollValue`](HyperLook/src/HyperLook/Slider.class#L141) | variable |  |
| [`VScrollMax`](HyperLook/src/HyperLook/Slider.class#L142) | variable |  |
| [`VScrollPageSize`](HyperLook/src/HyperLook/Slider.class#L143) | variable |  |
| [`VScrollJump`](HyperLook/src/HyperLook/Slider.class#L144) | variable |  |
| [`ScrollColor`](HyperLook/src/HyperLook/Slider.class#L147) | method |  |
| [`ScrollStroke`](HyperLook/src/HyperLook/Slider.class#L148) | method |  |
| [`ScrollFill`](HyperLook/src/HyperLook/Slider.class#L149) | method |  |
| [`ScrollPreview`](HyperLook/src/HyperLook/Slider.class#L150) | variable |  |
| [`Active?`](HyperLook/src/HyperLook/Slider.class#L157) | method | -- boolean Returns true when the slider is active. |
| [`RelValue`](HyperLook/src/HyperLook/Slider.class#L161) | method | -- relative-value Returns the relative value position (relative number between 0 and 1). |
| [`ValuePos`](HyperLook/src/HyperLook/Slider.class#L166) | method | -- pos Returns the absolute value position. |
| [`DrawActiveBar`](HyperLook/src/HyperLook/Slider.class#L179) | method |  |
| [`DrawInActiveBar`](HyperLook/src/HyperLook/Slider.class#L215) | method |  |
| [`STR`](HyperLook/src/HyperLook/Slider.class#L223) | variable |  |
| [`ConvertValue`](HyperLook/src/HyperLook/Slider.class#L227) | method | value -- string Convert the integer value to a string for display. |
| [`Draw`](HyperLook/src/HyperLook/Slider.class#L233) | method | -- Draw the slider. |
| [`OnMouseBar`](HyperLook/src/HyperLook/Slider.class#L249) | method |  |
| [`OnMouse`](HyperLook/src/HyperLook/Slider.class#L261) | method | -- Called when the user clicks the left mouse button in this slider. Track the slider. |
| [`SetValue`](HyperLook/src/HyperLook/Slider.class#L285) | method | value -- Change the value of the slider. The value must lie between the minvalue and maxvalue of the slider. See 'SetRange'. |
| [`SetRange`](HyperLook/src/HyperLook/Slider.class#L303) | method | minvalue value maxvalue -- Change the range of the slider. The minvalue must be less or equal to the maxvalue. The value must lie between the min and max value… |

<a id="class-stack"></a>
### Stack

In [HyperLook/src/HyperLook/Stack.class:84](HyperLook/src/HyperLook/Stack.class#L84). Superclasses: [StackFrame](#class-stackframe) → [BackGround](#class-background) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the stack class.

| Slot | Kind | Documentation |
|---|---|---|
| [`StackShape`](HyperLook/src/HyperLook/Stack.class#L91) | variable, saved, own | A drawing which describes the shape and background of the stack. |
| [`StackPath`](HyperLook/src/HyperLook/Stack.class#L95) | variable, saved, own | An executable array which, when executed, sets the current path to the shape of the stack. It is derived from the stack shape. |
| [`SaveBehind`](HyperLook/src/HyperLook/Stack.class#L98) | variable, saved, own | True if the stack's canvas is in SaveBehind mode. |
| [`Retained`](HyperLook/src/HyperLook/Stack.class#L101) | variable, saved, own | True if the stack's canvas is in Retained mode. |
| [`Drag`](HyperLook/src/HyperLook/Stack.class#L102) | variable, saved, own | True if the user is allowed to drag the stack. |
| [`Resizable?`](HyperLook/src/HyperLook/Stack.class#L103) | variable, saved, own | True if the stack can be resized. |
| [`ScreenX`](HyperLook/src/HyperLook/Stack.class#L106) | variable, saved, own | The current X position of the stack on the screen. |
| [`ScreenY`](HyperLook/src/HyperLook/Stack.class#L109) | variable, saved, own | The current Y position of the stack on the screen. |
| [`MinWidth`](HyperLook/src/HyperLook/Stack.class#L112) | variable, saved, own | If 'Resizable?' is true, then the minimum allowed width for the stack. |
| [`MinHeight`](HyperLook/src/HyperLook/Stack.class#L115) | variable, saved, own | If 'Resizable?' is true, then the minimum allowed height for the stack. |
| [`Iconized?`](HyperLook/src/HyperLook/Stack.class#L116) | variable, own | True if the stack is iconized. |
| [`IconX`](HyperLook/src/HyperLook/Stack.class#L120) | variable, own | The X position of the stack's icon on the screen. It is -1 when it is not yet initialized. |
| [`IconY`](HyperLook/src/HyperLook/Stack.class#L124) | variable, own | The Y position of the stack's icon on the screen. It is -1 when it is not yet initialized. |
| [`IconScale`](HyperLook/src/HyperLook/Stack.class#L125) | variable, own |  |
| [`ClassHelpText`](HyperLook/src/HyperLook/Stack.class#L131) | method |  |
| [`destroy`](HyperLook/src/HyperLook/Stack.class#L149) | method |  |
| [`InitStack`](HyperLook/src/HyperLook/Stack.class#L162) | method | -- Create and initialize the stack canvas. |
| [`StackColorMap`](HyperLook/src/HyperLook/Stack.class#L196) | method | -- colormap Returns the colormap to use in creating the stack canvas. |
| [`IsIconized?`](HyperLook/src/HyperLook/Stack.class#L200) | method | -- bool Returns true if the stack is in the iconic state. |
| [`InitStackCanvas`](HyperLook/src/HyperLook/Stack.class#L205) | method | -- A hook called after the stack canvas is created. |
| [`StackCanvasPath`](HyperLook/src/HyperLook/Stack.class#L213) | method |  |
| [`ReshapeStackCanvas`](HyperLook/src/HyperLook/Stack.class#L234) | method | -- Reshape the canvas of this stack. |
| [`SetShape`](HyperLook/src/HyperLook/Stack.class#L272) | method | drawing -- Change the shape of the stack |
| [`StackColor`](HyperLook/src/HyperLook/Stack.class#L282) | method |  |
| [`DrawStackBackground`](HyperLook/src/HyperLook/Stack.class#L289) | method | -- Draw the stack shape. |
| [`DrawSelect`](HyperLook/src/HyperLook/Stack.class#L300) | method |  |
| [`ToBack`](HyperLook/src/HyperLook/Stack.class#L307) | method | -- Send the stack to the bottom of the pile. |
| [`ToFront`](HyperLook/src/HyperLook/Stack.class#L310) | method | -- Send the stack to the top of the pile. |
| [`ToFrontBack`](HyperLook/src/HyperLook/Stack.class#L316) | method | -- Send the stack to the top or bottom of the pile. |
| [`Move`](HyperLook/src/HyperLook/Stack.class#L323) | method | x y -- Move the stack to a new location. |
| [`Reshape`](HyperLook/src/HyperLook/Stack.class#L336) | method | x y width height -- Change the size and location of the stack. |
| [`Size`](HyperLook/src/HyperLook/Stack.class#L355) | method | width height -- Change the size of the stack. |
| [`OnMouse`](HyperLook/src/HyperLook/Stack.class#L362) | method | -- Send the stack to the top of the pile, or move the stack. See also: ToFront, OnMoveObj. |
| [`Redisplay`](HyperLook/src/HyperLook/Stack.class#L367) | method | -- Redisplay the entire stack. |
| [`StackOnEnter`](HyperLook/src/HyperLook/Stack.class#L375) | method | -- Called when the cursor enters the stack. |
| [`StackOnExit`](HyperLook/src/HyperLook/Stack.class#L383) | method | -- Called when the cursor exits the stack. |
| [`ShowNow`](HyperLook/src/HyperLook/Stack.class#L386) | method |  |
| [`Show`](HyperLook/src/HyperLook/Stack.class#L387) | method |  |
| [`HideNow`](HyperLook/src/HyperLook/Stack.class#L388) | method |  |
| [`StackOnLeft`](HyperLook/src/HyperLook/Stack.class#L395) | method |  |
| [`StackOnMiddle`](HyperLook/src/HyperLook/Stack.class#L407) | method |  |
| [`StackOnRight`](HyperLook/src/HyperLook/Stack.class#L412) | method |  |
| [`StackOnMeta`](HyperLook/src/HyperLook/Stack.class#L413) | method |  |
| [`StackOnAscii`](HyperLook/src/HyperLook/Stack.class#L418) | method |  |
| [`StackOnAsciiUp`](HyperLook/src/HyperLook/Stack.class#L419) | method |  |
| [`FindTargetObject`](HyperLook/src/HyperLook/Stack.class#L422) | method |  |
| [`OnMoveObj`](HyperLook/src/HyperLook/Stack.class#L433) | method | -- Interactively move the stack window, if possible. Otherwise, bring it to the front. |
| [`MoveStackCanvas`](HyperLook/src/HyperLook/Stack.class#L479) | method |  |
| [`OnSizeObj`](HyperLook/src/HyperLook/Stack.class#L489) | method | -- Interactively resize the stack window if 'Resizable?' is true. The user will resize the stack by its nearest corner. |
| [`FlipIconifyStack`](HyperLook/src/HyperLook/Stack.class#L529) | method | -- Iconify the stack if it's an icon, or DeIconify it if not. |
| [`IconifyStack`](HyperLook/src/HyperLook/Stack.class#L537) | method | -- Iconify the stack. |
| [`DeIconifyStack`](HyperLook/src/HyperLook/Stack.class#L560) | method | -- DeIconify the stack. |
| [`SelectCursor`](HyperLook/src/HyperLook/Stack.class#L571) | method |  |
| [`GenDrawBackground`](HyperLook/src/HyperLook/Stack.class#L575) | method |  |
| [`PropStack`](HyperLook/src/HyperLook/Stack.class#L587) | method | -- stack\|null The property stack of the stack. |

<a id="class-stackeditor"></a>
### StackEditor

In [HyperLook/src/HyperLook/StackEditor.class:70](HyperLook/src/HyperLook/StackEditor.class#L70). Superclasses: [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the dummy stack editor class.

| Slot | Kind | Documentation |
|---|---|---|
| [`Matrix`](HyperLook/src/HyperLook/StackEditor.class#L73) | variable |  |
| [`Width`](HyperLook/src/HyperLook/StackEditor.class#L74) | variable |  |
| [`Height`](HyperLook/src/HyperLook/StackEditor.class#L75) | variable |  |
| [`Visible?`](HyperLook/src/HyperLook/StackEditor.class#L76) | variable |  |
| [`HelpText`](HyperLook/src/HyperLook/StackEditor.class#L79) | variable |  |
| [`EditModeOn`](HyperLook/src/HyperLook/StackEditor.class#L85) | method |  |
| [`EditModeOff`](HyperLook/src/HyperLook/StackEditor.class#L88) | method |  |
| [`DrawSelect`](HyperLook/src/HyperLook/StackEditor.class#L89) | method |  |
| [`WaitCursor`](HyperLook/src/HyperLook/StackEditor.class#L90) | method |  |
| [`NormalCursor`](HyperLook/src/HyperLook/StackEditor.class#L91) | method |  |
| [`StackReshaped`](HyperLook/src/HyperLook/StackEditor.class#L92) | method |  |
| [`d`](HyperLook/src/HyperLook/StackEditor.class#L99) | method |  |
| [`e`](HyperLook/src/HyperLook/StackEditor.class#L102) | variable |  |
| [`f`](HyperLook/src/HyperLook/StackEditor.class#L103) | variable |  |
| [`SelectObject`](HyperLook/src/HyperLook/StackEditor.class#L118) | method |  |
| [`DeSelectObject`](HyperLook/src/HyperLook/StackEditor.class#L119) | method |  |
| [`ShowHilite`](HyperLook/src/HyperLook/StackEditor.class#L120) | method |  |
| [`HideHilite`](HyperLook/src/HyperLook/StackEditor.class#L121) | method |  |

<a id="class-stackframe"></a>
### StackFrame

In [HyperLook/src/HyperLook/StackFrame.class:91](HyperLook/src/HyperLook/StackFrame.class#L91). Superclasses: [BackGround](#class-background) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the stack frame class.

| Slot | Kind | Documentation |
|---|---|---|
| [`MyCanvas`](HyperLook/src/HyperLook/StackFrame.class#L98) | variable, own | The canvas of the stack window. This canvas is created as soon as the stack is loaded. |
| [`CardList`](HyperLook/src/HyperLook/StackFrame.class#L102) | variable, saved, own | The ordered list of cards in the stack. The first element of the list is the home card of the stack. |
| [`ObjectDict`](HyperLook/src/HyperLook/StackFrame.class#L107) | variable, own | The dictionary which relates object names to actual objects. Every object of the stack must be defined in this dictionary under its current name. |
| [`Creator`](HyperLook/src/HyperLook/StackFrame.class#L108) | variable, saved, own | The login name of the stack's creator. |
| [`Cdate`](HyperLook/src/HyperLook/StackFrame.class#L109) | variable, saved, own | The creation date of the stack. |
| [`Mdate`](HyperLook/src/HyperLook/StackFrame.class#L110) | variable, own | The modification date of the stack. |
| [`CurrentAscii`](HyperLook/src/HyperLook/StackFrame.class#L113) | variable, own | The object which currently holds the focus for characters typed in the stack. |
| [`Showing?`](HyperLook/src/HyperLook/StackFrame.class#L114) | variable | True if the stack is visible. |
| [`Updated?`](HyperLook/src/HyperLook/StackFrame.class#L115) | variable, own | True if the stack has been updated. |
| [`Untitled?`](HyperLook/src/HyperLook/StackFrame.class#L116) | variable, own | True if the stack is untitled. |
| [`CurrentBack`](HyperLook/src/HyperLook/StackFrame.class#L117) | variable, own | The current background of the stack. |
| [`CurrentCard`](HyperLook/src/HyperLook/StackFrame.class#L118) | variable, own | The current card of the stack. |
| [`ObjectNr`](HyperLook/src/HyperLook/StackFrame.class#L119) | variable, own |  |
| [`LoadFileName`](HyperLook/src/HyperLook/StackFrame.class#L120) | variable, own | The file from which the stack was loaded. |
| [`TrashDelay`](HyperLook/src/HyperLook/StackFrame.class#L124) | variable, saved, own | The number of minutes before the stack is automatically zapped from the thrash. The stack is never zapped if this is less than 0. |
| [`ClassHelpText`](HyperLook/src/HyperLook/StackFrame.class#L126) | variable |  |
| [`destroyobj`](HyperLook/src/HyperLook/StackFrame.class#L141) | method | -- Hide the stack and destroy the canvas. |
| [`destroy`](HyperLook/src/HyperLook/StackFrame.class#L144) | method |  |
| [`CopyCard`](HyperLook/src/HyperLook/StackFrame.class#L158) | method | -- Copy the current card to the clipboard. |
| [`StackOnHelp`](HyperLook/src/HyperLook/StackFrame.class#L162) | method | -- Called when the Help key is pressed. |
| [`OnHelp`](HyperLook/src/HyperLook/StackFrame.class#L168) | method | -- Handle the Help key pressed over this stack. |
| [`StackOnProps`](HyperLook/src/HyperLook/StackFrame.class#L176) | method | -- Called when the Props key is pressed. |
| [`OnProps`](HyperLook/src/HyperLook/StackFrame.class#L179) | method | -- Handle the Props key pressed over this stack. |
| [`StackOnAgain`](HyperLook/src/HyperLook/StackFrame.class#L182) | method | -- Called when the Again key is pressed. |
| [`OnMouseEnter`](HyperLook/src/HyperLook/StackFrame.class#L185) | method | -- Handle the mouse entering the stack. |
| [`OnMouseExit`](HyperLook/src/HyperLook/StackFrame.class#L188) | method | -- Handle the mouse exiting the stack. |
| [`StackOnLeft`](HyperLook/src/HyperLook/StackFrame.class#L193) | method | -- Called when the left mouse button is clicked. |
| [`StackOnMiddle`](HyperLook/src/HyperLook/StackFrame.class#L201) | method | -- Called when the middle mouse button is clicked. |
| [`OnAdjust`](HyperLook/src/HyperLook/StackFrame.class#L205) | method | -- Handle the middle mouse button clicking on the stack. |
| [`StackOnRight`](HyperLook/src/HyperLook/StackFrame.class#L211) | method | -- Called when the right mouse button is clicked. |
| [`OnMenu`](HyperLook/src/HyperLook/StackFrame.class#L215) | method | -- Handle the right mouse button clicking on the stack. |
| [`StackOnMeta`](HyperLook/src/HyperLook/StackFrame.class#L220) | method | -- Called when a meta key is typed. |
| [`OnMeta`](HyperLook/src/HyperLook/StackFrame.class#L227) | method | -- Handle a meta key menu shortcut. |
| [`StackOnUpdate`](HyperLook/src/HyperLook/StackFrame.class#L243) | method | -- Called when the stack canvas is damaged. |
| [`StackOnAscii`](HyperLook/src/HyperLook/StackFrame.class#L250) | method | -- Called when a key is pressed. |
| [`StackOnAsciiUp`](HyperLook/src/HyperLook/StackFrame.class#L259) | method | -- Called when a key is released. |
| [`InObject?`](HyperLook/src/HyperLook/StackFrame.class#L272) | method |  |
| [`FindClickObjects`](HyperLook/src/HyperLook/StackFrame.class#L282) | method |  |
| [`FindTargetObject`](HyperLook/src/HyperLook/StackFrame.class#L299) | method | -- obj Returns the topmost visible object under the last event, or the stack, if iconic. |
| [`SaveStackToFile`](HyperLook/src/HyperLook/StackFrame.class#L316) | method | filename -- boolean Save the stack and give it a new name. Nothing happens if the name is invalid. |
| [`SaveStack`](HyperLook/src/HyperLook/StackFrame.class#L361) | method | stack\|name\|filename -- Save the stack, giving it an appropriate new name. Nothing happens when the name is invalid. |
| [`Save`](HyperLook/src/HyperLook/StackFrame.class#L370) | method | -- Save the stack using its current name. |
| [`SaveAs`](HyperLook/src/HyperLook/StackFrame.class#L391) | method | -- Ask the user for a new name for the stack and save it. |
| [`Revert`](HyperLook/src/HyperLook/StackFrame.class#L396) | method | -- Revert the stack to the last version saved. |
| [`ReallyRevert`](HyperLook/src/HyperLook/StackFrame.class#L413) | method | -- Revert the stack without asking for confirmation. |
| [`DrawStackBackground`](HyperLook/src/HyperLook/StackFrame.class#L431) | method | -- Draw the background of the stack. |
| [`Draw`](HyperLook/src/HyperLook/StackFrame.class#L437) | method | -- Draw the stack and its contents. |
| [`DrawSelect`](HyperLook/src/HyperLook/StackFrame.class#L448) | method |  |
| [`OnOpenAll`](HyperLook/src/HyperLook/StackFrame.class#L452) | method |  |
| [`OnCloseAll`](HyperLook/src/HyperLook/StackFrame.class#L461) | method |  |
| [`ShowNow`](HyperLook/src/HyperLook/StackFrame.class#L472) | method |  |
| [`Show`](HyperLook/src/HyperLook/StackFrame.class#L480) | method | -- Show the stack, deiconifying it if iconified. |
| [`ReplaceModal`](HyperLook/src/HyperLook/StackFrame.class#L493) | method |  |
| [`HideNow`](HyperLook/src/HyperLook/StackFrame.class#L494) | method |  |
| [`Hide`](HyperLook/src/HyperLook/StackFrame.class#L502) | method | -- Hide the stack. Send /OnClose to all objects that were showing. |
| [`CloseStack`](HyperLook/src/HyperLook/StackFrame.class#L520) | method | -- Hide the stack. If the stack has been updated the user will be asked for confirmation. |
| [`Connect`](HyperLook/src/HyperLook/StackFrame.class#L530) | method | -- Connect a client to the stack. This should only be sent from a client to a stack. |
| [`GotoCard`](HyperLook/src/HyperLook/StackFrame.class#L543) | method | card/cardname/cardnumber -- Go to the indicated card. |
| [`GoHomeCard`](HyperLook/src/HyperLook/StackFrame.class#L612) | method | -- Go to the home (first) card of the stack. |
| [`GoLastCard`](HyperLook/src/HyperLook/StackFrame.class#L615) | method | -- Go to the last card of the stack. |
| [`GoNextCard`](HyperLook/src/HyperLook/StackFrame.class#L620) | method | -- Go to the next card of the stack. |
| [`GoPreviousCard`](HyperLook/src/HyperLook/StackFrame.class#L625) | method | -- Go to the previous card of this stack. |
| [`NewCard`](HyperLook/src/HyperLook/StackFrame.class#L635) | method | -- Insert a new card just after the current card, and make it the current card. |
| [`DeleteCard`](HyperLook/src/HyperLook/StackFrame.class#L653) | method | -- Delete the current card. You can't delete all cards in a stack. |
| [`PasteObj`](HyperLook/src/HyperLook/StackFrame.class#L669) | method | -- Paste the clipboard contents into the stack if it is a card. |
| [`ClipboardHLObjectData`](HyperLook/src/HyperLook/StackFrame.class#L678) | method | HLObject -- Called by the clipboard to paste an HLObject. If it's a Card, paste it into the stack. |
| [`StackEditor`](HyperLook/src/HyperLook/StackFrame.class#L705) | method |  |
| [`StartEditMode`](HyperLook/src/HyperLook/StackFrame.class#L708) | method |  |
| [`StopEditMode`](HyperLook/src/HyperLook/StackFrame.class#L714) | method |  |
| [`SelectObject`](HyperLook/src/HyperLook/StackFrame.class#L715) | method |  |
| [`DeSelectObject`](HyperLook/src/HyperLook/StackFrame.class#L716) | method |  |
| [`HideHilite`](HyperLook/src/HyperLook/StackFrame.class#L717) | method |  |
| [`ShowHilite`](HyperLook/src/HyperLook/StackFrame.class#L718) | method |  |
| [`RejectAscii`](HyperLook/src/HyperLook/StackFrame.class#L727) | method | -- Disable the current focus (if any). |
| [`AcceptAscii`](HyperLook/src/HyperLook/StackFrame.class#L732) | method | -- Give the focus to the sender of this message. |
| [`FindNextFocus`](HyperLook/src/HyperLook/StackFrame.class#L740) | method |  |
| [`FocusInit`](HyperLook/src/HyperLook/StackFrame.class#L761) | method | -- Initialize the focus to the first appropriate object. |
| [`FocusForward`](HyperLook/src/HyperLook/StackFrame.class#L771) | method | -- Change the focus to the next object in order after the Sender of this message. |
| [`OnStackMenu`](HyperLook/src/HyperLook/StackFrame.class#L782) | method | args menuchoice -- Menu handler that sends a message to the stack. |
| [`OnFocusMenu`](HyperLook/src/HyperLook/StackFrame.class#L785) | method |  |
| [`OnSelectMenu`](HyperLook/src/HyperLook/StackFrame.class#L793) | method |  |
| [`SelectCursor`](HyperLook/src/HyperLook/StackFrame.class#L800) | method | -- Select the appropriate cursor. |
| [`WaitCursor`](HyperLook/src/HyperLook/StackFrame.class#L803) | method | -- Set the cursor to an hour glass. |
| [`NormalCursor`](HyperLook/src/HyperLook/StackFrame.class#L809) | method | -- Set the cursor back to normal. |
| [`NewObjName`](HyperLook/src/HyperLook/StackFrame.class#L822) | method | obj -- Find a new name for an object. |
| [`NameObject`](HyperLook/src/HyperLook/StackFrame.class#L834) | method | obj -- Define an object under its name. If the name is in use, then choose another name. |
| [`CopyAsDrawing`](HyperLook/src/HyperLook/StackFrame.class#L852) | method | -- Create a drawing of the stack and put it on the clipboard, giving feedback. |
| [`CopyDraw`](HyperLook/src/HyperLook/StackFrame.class#L859) | method | -- Create a drawing of the stack and put it on the clipboard. |
| [`SaveAsDrawing`](HyperLook/src/HyperLook/StackFrame.class#L863) | method | filename -- Create a drawing of the stack and save it to a file. |
| [`PrintCard`](HyperLook/src/HyperLook/StackFrame.class#L874) | method | -- Print the current card of the stack on the default printer |
| [`GenDrawBackground`](HyperLook/src/HyperLook/StackFrame.class#L883) | method |  |
| [`GenDraw`](HyperLook/src/HyperLook/StackFrame.class#L893) | method |  |
| [`PropStack`](HyperLook/src/HyperLook/StackFrame.class#L936) | variable | -- stack\|null The property stack of the stack. |
| [`Info`](HyperLook/src/HyperLook/StackFrame.class#L939) | method | -- Show the information on this stack. |
| [`StackInfo`](HyperLook/src/HyperLook/StackFrame.class#L942) | method | -- Show the information on this stack. See /Info. |
| [`StackScriptInfo`](HyperLook/src/HyperLook/StackFrame.class#L945) | method | -- Show the script for this stack. |
| [`BackInfo`](HyperLook/src/HyperLook/StackFrame.class#L949) | method | -- Show the information on this stack's current background. |
| [`Error`](HyperLook/src/HyperLook/StackFrame.class#L952) | method |  |

<a id="class-text"></a>
### Text

In [HyperLook/src/HyperLook/Text.class:129](HyperLook/src/HyperLook/Text.class#L129). Superclasses: [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the text editor class.

| Slot | Kind | Documentation |
|---|---|---|
| [`Value`](HyperLook/src/HyperLook/Text.class#L136) | variable | The text, a string seperated by newlines. |
| [`lnmap`](HyperLook/src/HyperLook/Text.class#L137) | method, saved | An array of offsets into the text defining the lines of the screen. |
| [`EditTopLn`](HyperLook/src/HyperLook/Text.class#L140) | variable | The top line on the screen. |
| [`EditLines`](HyperLook/src/HyperLook/Text.class#L141) | variable, saved | The number of lines in the text. |
| [`selStart`](HyperLook/src/HyperLook/Text.class#L143) | variable |  |
| [`selEnd`](HyperLook/src/HyperLook/Text.class#L144) | variable |  |
| [`FocusNr`](HyperLook/src/HyperLook/Text.class#L145) | variable |  |
| [`Changed?`](HyperLook/src/HyperLook/Text.class#L146) | variable | True if the text has been changed since the last SetValue. |
| [`Scroll?`](HyperLook/src/HyperLook/Text.class#L148) | variable, saved | True if the text is scrollable. |
| [`Cursor?`](HyperLook/src/HyperLook/Text.class#L150) | variable, saved |  |
| [`Editable?`](HyperLook/src/HyperLook/Text.class#L152) | variable, saved | True if the text is editable. |
| [`EditTrans?`](HyperLook/src/HyperLook/Text.class#L154) | variable, saved | True if the text is transparent. |
| [`EditBox?`](HyperLook/src/HyperLook/Text.class#L157) | variable, saved | True if the text has a bounding box. |
| [`EditAutoIndent?`](HyperLook/src/HyperLook/Text.class#L160) | variable, saved | True if auto indentation is active. |
| [`Visible?`](HyperLook/src/HyperLook/Text.class#L163) | variable |  |
| [`Adjust`](HyperLook/src/HyperLook/Text.class#L164) | variable, saved | The way the text is formatted (/None, /Wrap, /Left, /Center, /Right). |
| [`tabWidth`](HyperLook/src/HyperLook/Text.class#L167) | variable, saved | The width of a tab. |
| [`ScrollColor`](HyperLook/src/HyperLook/Text.class#L169) | variable, saved | The stroke color of the scroll buttons. |
| [`ScrollFill`](HyperLook/src/HyperLook/Text.class#L172) | variable, saved | The fill color of the scroll buttons. |
| [`SelectionColor`](HyperLook/src/HyperLook/Text.class#L175) | variable, saved | The color of the selected text. |
| [`txtWidth`](HyperLook/src/HyperLook/Text.class#L181) | method |  |
| [`txtHeight`](HyperLook/src/HyperLook/Text.class#L182) | method |  |
| [`Width`](HyperLook/src/HyperLook/Text.class#L184) | variable |  |
| [`Height`](HyperLook/src/HyperLook/Text.class#L185) | variable |  |
| [`Matrix`](HyperLook/src/HyperLook/Text.class#L186) | variable |  |
| [`WordSp`](HyperLook/src/HyperLook/Text.class#L190) | variable | A string containing the characters that seperate words. |
| [`ClassHelpText$s1`](HyperLook/src/HyperLook/Text.class#L197) | variable |  |
| [`Center`](HyperLook/src/HyperLook/Text.class#L200) | method |  |
| [`Right`](HyperLook/src/HyperLook/Text.class#L202) | method |  |
| [`Left`](HyperLook/src/HyperLook/Text.class#L204) | method |  |
| [`ClassHelpText`](HyperLook/src/HyperLook/Text.class#L211) | method |  |
| [`VScrollX`](HyperLook/src/HyperLook/Text.class#L232) | method |  |
| [`VScrollH`](HyperLook/src/HyperLook/Text.class#L233) | method |  |
| [`VScrollValue`](HyperLook/src/HyperLook/Text.class#L234) | method |  |
| [`VScrollMax`](HyperLook/src/HyperLook/Text.class#L235) | method |  |
| [`VScrollPageSize`](HyperLook/src/HyperLook/Text.class#L236) | method |  |
| [`VScrollJump`](HyperLook/src/HyperLook/Text.class#L237) | method |  |
| [`ScrollStroke`](HyperLook/src/HyperLook/Text.class#L238) | method |  |
| [`tabwidth`](HyperLook/src/HyperLook/Text.class#L244) | method |  |
| [`txtlength`](HyperLook/src/HyperLook/Text.class#L247) | method |  |
| [`txtoffset`](HyperLook/src/HyperLook/Text.class#L253) | method |  |
| [`txtshow`](HyperLook/src/HyperLook/Text.class#L264) | method |  |
| [`txtwidth`](HyperLook/src/HyperLook/Text.class#L275) | method |  |
| [`txttrim`](HyperLook/src/HyperLook/Text.class#L283) | method |  |
| [`strxoff`](HyperLook/src/HyperLook/Text.class#L292) | method |  |
| [`txtxoff`](HyperLook/src/HyperLook/Text.class#L302) | method |  |
| [`x2off$s2`](HyperLook/src/HyperLook/Text.class#L318) | variable |  |
| [`x2off`](HyperLook/src/HyperLook/Text.class#L327) | method |  |
| [`xy2off`](HyperLook/src/HyperLook/Text.class#L358) | method |  |
| [`off2x$s3`](HyperLook/src/HyperLook/Text.class#L365) | variable |  |
| [`off2x`](HyperLook/src/HyperLook/Text.class#L379) | method |  |
| [`initdraw`](HyperLook/src/HyperLook/Text.class#L398) | method |  |
| [`drawlnsel`](HyperLook/src/HyperLook/Text.class#L409) | method |  |
| [`drawsel`](HyperLook/src/HyperLook/Text.class#L429) | method |  |
| [`DrawCursor`](HyperLook/src/HyperLook/Text.class#L432) | method |  |
| [`drawln$s4`](HyperLook/src/HyperLook/Text.class#L435) | variable |  |
| [`drawln`](HyperLook/src/HyperLook/Text.class#L444) | method |  |
| [`redrawln`](HyperLook/src/HyperLook/Text.class#L461) | method |  |
| [`redrawlnpart`](HyperLook/src/HyperLook/Text.class#L472) | method |  |
| [`Draw`](HyperLook/src/HyperLook/Text.class#L486) | method |  |
| [`reDraw`](HyperLook/src/HyperLook/Text.class#L503) | method |  |
| [`ShowCursor`](HyperLook/src/HyperLook/Text.class#L518) | method |  |
| [`HideCursor`](HyperLook/src/HyperLook/Text.class#L519) | method |  |
| [`TXTBRK`](HyperLook/src/HyperLook/Text.class#L526) | variable |  |
| [`txtbrk`](HyperLook/src/HyperLook/Text.class#L534) | method |  |
| [`txtbrksp`](HyperLook/src/HyperLook/Text.class#L555) | method |  |
| [`breakstr`](HyperLook/src/HyperLook/Text.class#L570) | method |  |
| [`breakln0`](HyperLook/src/HyperLook/Text.class#L580) | method |  |
| [`breakln1$s5`](HyperLook/src/HyperLook/Text.class#L591) | variable |  |
| [`breakln1`](HyperLook/src/HyperLook/Text.class#L612) | method |  |
| [`breakln2$s6`](HyperLook/src/HyperLook/Text.class#L622) | variable |  |
| [`breakln2`](HyperLook/src/HyperLook/Text.class#L638) | method |  |
| [`breakln3$s7`](HyperLook/src/HyperLook/Text.class#L648) | variable |  |
| [`breakln3`](HyperLook/src/HyperLook/Text.class#L664) | method |  |
| [`breakln$s8`](HyperLook/src/HyperLook/Text.class#L674) | variable |  |
| [`Wrap`](HyperLook/src/HyperLook/Text.class#L679) | method |  |
| [`breakln`](HyperLook/src/HyperLook/Text.class#L685) | method |  |
| [`EditBotLn`](HyperLook/src/HyperLook/Text.class#L696) | method |  |
| [`formatinvalidate`](HyperLook/src/HyperLook/Text.class#L706) | method | -- Invalidate the text formatting. |
| [`formatok`](HyperLook/src/HyperLook/Text.class#L712) | method | -- flag Check if the text is formatted. |
| [`formatinvalid`](HyperLook/src/HyperLook/Text.class#L720) | method |  |
| [`txtformat`](HyperLook/src/HyperLook/Text.class#L731) | method | -- Format the text. |
| [`txtreformat`](HyperLook/src/HyperLook/Text.class#L751) | method |  |
| [`SetTopLine`](HyperLook/src/HyperLook/Text.class#L816) | method | n -- Scroll the text to the new top line. |
| [`FocusOffset`](HyperLook/src/HyperLook/Text.class#L857) | method | off -- Focus the text on a character. |
| [`FocusCursor`](HyperLook/src/HyperLook/Text.class#L875) | method | -- Focus the text on the cursor. |
| [`selectedText`](HyperLook/src/HyperLook/Text.class#L884) | method |  |
| [`Selection`](HyperLook/src/HyperLook/Text.class#L889) | method | -- string The currently selected text. |
| [`SelectedLine`](HyperLook/src/HyperLook/Text.class#L895) | method | -- string The currently selected line of text. |
| [`spaceBegin`](HyperLook/src/HyperLook/Text.class#L903) | method |  |
| [`spaceEnd`](HyperLook/src/HyperLook/Text.class#L912) | method |  |
| [`wordBegin`](HyperLook/src/HyperLook/Text.class#L922) | method |  |
| [`wordEnd`](HyperLook/src/HyperLook/Text.class#L930) | method |  |
| [`lineBegin`](HyperLook/src/HyperLook/Text.class#L935) | method |  |
| [`lineEnd`](HyperLook/src/HyperLook/Text.class#L940) | method |  |
| [`lineNext`](HyperLook/src/HyperLook/Text.class#L945) | method |  |
| [`selText$s9`](HyperLook/src/HyperLook/Text.class#L948) | variable |  |
| [`selText`](HyperLook/src/HyperLook/Text.class#L958) | method |  |
| [`SelectText`](HyperLook/src/HyperLook/Text.class#L978) | method | from to -- Select a portion of the text. |
| [`SelectLine`](HyperLook/src/HyperLook/Text.class#L994) | method | n -- Select a line of the text. |
| [`SelectAll`](HyperLook/src/HyperLook/Text.class#L999) | method | -- Select all of the text. |
| [`selectUp`](HyperLook/src/HyperLook/Text.class#L1003) | method |  |
| [`SelectUp`](HyperLook/src/HyperLook/Text.class#L1013) | method | -- Move the cursor up a line. |
| [`selectDown`](HyperLook/src/HyperLook/Text.class#L1017) | method |  |
| [`SelectDown`](HyperLook/src/HyperLook/Text.class#L1027) | method | -- Move the cursor down a line. |
| [`SelectRight`](HyperLook/src/HyperLook/Text.class#L1029) | method | -- Move the cursor right. |
| [`SelectLeft`](HyperLook/src/HyperLook/Text.class#L1033) | method | -- Move the cursor left. |
| [`ExecWordAction`](HyperLook/src/HyperLook/Text.class#L1043) | method |  |
| [`selBegin`](HyperLook/src/HyperLook/Text.class#L1055) | variable |  |
| [`SelectTrack`](HyperLook/src/HyperLook/Text.class#L1060) | method |  |
| [`OnMouse`](HyperLook/src/HyperLook/Text.class#L1082) | method |  |
| [`Clear`](HyperLook/src/HyperLook/Text.class#L1139) | method | -- Clear the current selection. |
| [`InsertOptimized`](HyperLook/src/HyperLook/Text.class#L1210) | method |  |
| [`Insert`](HyperLook/src/HyperLook/Text.class#L1261) | method | str -- Insert a string in the text. |
| [`Copy`](HyperLook/src/HyperLook/Text.class#L1300) | method |  |
| [`Cut`](HyperLook/src/HyperLook/Text.class#L1301) | method |  |
| [`Paste`](HyperLook/src/HyperLook/Text.class#L1305) | method | -- Paste text from the clipboard into the text. |
| [`ClipboardTextData`](HyperLook/src/HyperLook/Text.class#L1312) | method |  |
| [`EditAutoIndentStr`](HyperLook/src/HyperLook/Text.class#L1317) | method |  |
| [`EditAutoIndent`](HyperLook/src/HyperLook/Text.class#L1338) | method | -- Indent the cursor according to the previous line. |
| [`OnAsciiUp`](HyperLook/src/HyperLook/Text.class#L1347) | method |  |
| [`OnAscii$s10`](HyperLook/src/HyperLook/Text.class#L1363) | variable |  |
| [`Action`](HyperLook/src/HyperLook/Text.class#L1394) | variable |  |
| [`OnAscii`](HyperLook/src/HyperLook/Text.class#L1436) | method |  |
| [`OnSize`](HyperLook/src/HyperLook/Text.class#L1444) | method |  |
| [`FocusRank`](HyperLook/src/HyperLook/Text.class#L1445) | method |  |
| [`AcceptFocus`](HyperLook/src/HyperLook/Text.class#L1448) | method |  |
| [`RejectAscii`](HyperLook/src/HyperLook/Text.class#L1459) | method |  |
| [`DefaultTabWidth`](HyperLook/src/HyperLook/Text.class#L1472) | method | -- width Compute the width of a tab. |
| [`SetValue`](HyperLook/src/HyperLook/Text.class#L1479) | method | string -- Set the value of the text. |
| [`SetValue$s11`](HyperLook/src/HyperLook/Text.class#L1480) | variable |  |
| [`stringtype`](HyperLook/src/HyperLook/Text.class#L1482) | method |  |
| [`arraytype`](HyperLook/src/HyperLook/Text.class#L1483) | method |  |
| [`nametype`](HyperLook/src/HyperLook/Text.class#L1484) | method |  |
| [`SetScroll`](HyperLook/src/HyperLook/Text.class#L1505) | method | bool -- Make the text scrollable or not. |
| [`SetAdjust`](HyperLook/src/HyperLook/Text.class#L1513) | method | name -- Change the adjustment of the text, /None, /Wrap, /Left, /Center, /Right. |
| [`FontChange`](HyperLook/src/HyperLook/Text.class#L1524) | method |  |
| [`SetTabWidth`](HyperLook/src/HyperLook/Text.class#L1532) | method | float -- Set the width of a tab. |
| [`SetEditable`](HyperLook/src/HyperLook/Text.class#L1543) | method | bool -- Make the text editable or not. |
| [`SetTransparent`](HyperLook/src/HyperLook/Text.class#L1559) | method | bool -- Make the text transparent or not. |
| [`SetBoxed`](HyperLook/src/HyperLook/Text.class#L1568) | method | bool -- Make the text boxed or not. |
| [`SetAutoIndent`](HyperLook/src/HyperLook/Text.class#L1577) | method | bool -- Make the text autoindented or not. |

<a id="class-classpiemenu"></a>
### ClassPieMenu

In [SimCity/Stacks/pie.ps:74](SimCity/Stacks/pie.ps#L74). Superclasses: ClassCanvas.

| Slot | Kind | Documentation |
|---|---|---|
| [`SaveBehind`](SimCity/Stacks/pie.ps#L78) | variable |  |
| [`Transparent`](SimCity/Stacks/pie.ps#L79) | variable |  |
| [`Mapped`](SimCity/Stacks/pie.ps#L80) | variable |  |
| [`Retained`](SimCity/Stacks/pie.ps#L81) | variable |  |
| [`BaseMenu?`](SimCity/Stacks/pie.ps#L85) | variable |  |
| [`SkipNextDamage?`](SimCity/Stacks/pie.ps#L86) | variable |  |
| [`Label`](SimCity/Stacks/pie.ps#L87) | variable |  |
| [`ItemList`](SimCity/Stacks/pie.ps#L88) | variable |  |
| [`ItemListValid?`](SimCity/Stacks/pie.ps#L89) | variable |  |
| [`Invoker`](SimCity/Stacks/pie.ps#L90) | variable |  |
| [`Border`](SimCity/Stacks/pie.ps#L91) | variable |  |
| [`Gap`](SimCity/Stacks/pie.ps#L92) | variable |  |
| [`Pad`](SimCity/Stacks/pie.ps#L93) | variable |  |
| [`InactiveRadius`](SimCity/Stacks/pie.ps#L94) | variable |  |
| [`RadiusMin`](SimCity/Stacks/pie.ps#L95) | variable |  |
| [`RadiusExtra`](SimCity/Stacks/pie.ps#L96) | variable |  |
| [`RadiusStep`](SimCity/Stacks/pie.ps#L97) | variable |  |
| [`Clockwise?`](SimCity/Stacks/pie.ps#L98) | variable |  |
| [`InitialAngle`](SimCity/Stacks/pie.ps#L99) | variable |  |
| [`Sliced?`](SimCity/Stacks/pie.ps#L100) | variable |  |
| [`Spiffy?`](SimCity/Stacks/pie.ps#L101) | variable |  |
| [`ThrowSec`](SimCity/Stacks/pie.ps#L102) | variable |  |
| [`TextFont`](SimCity/Stacks/pie.ps#L104) | variable |  |
| [`NewInit`](SimCity/Stacks/pie.ps#L110) | method |  |
| [`destroy`](SimCity/Stacks/pie.ps#L116) | method |  |
| [`label`](SimCity/Stacks/pie.ps#L123) | method |  |
| [`setlabel`](SimCity/Stacks/pie.ps#L127) | method |  |
| [`List`](SimCity/Stacks/pie.ps#L133) | method |  |
| [`Move`](SimCity/Stacks/pie.ps#L137) | method |  |
| [`Size`](SimCity/Stacks/pie.ps#L144) | method |  |
| [`Location`](SimCity/Stacks/pie.ps#L152) | method |  |
| [`ResolveReference`](SimCity/Stacks/pie.ps#L160) | method |  |
| [`setitemlist`](SimCity/Stacks/pie.ps#L166) | method |  |
| [`insertitem`](SimCity/Stacks/pie.ps#L179) | method |  |
| [`deleteitem`](SimCity/Stacks/pie.ps#L187) | method |  |
| [`replaceitem`](SimCity/Stacks/pie.ps#L194) | method |  |
| [`appenditem`](SimCity/Stacks/pie.ps#L202) | method |  |
| [`NewItem`](SimCity/Stacks/pie.ps#L216) | method |  |
| [`itemsize`](SimCity/Stacks/pie.ps#L233) | method |  |
| [`itembbox`](SimCity/Stacks/pie.ps#L240) | method |  |
| [`itemlocation`](SimCity/Stacks/pie.ps#L247) | method |  |
| [`itemlist`](SimCity/Stacks/pie.ps#L254) | method |  |
| [`itemcount`](SimCity/Stacks/pie.ps#L263) | method |  |
| [`item`](SimCity/Stacks/pie.ps#L267) | method |  |
| [`Item`](SimCity/Stacks/pie.ps#L287) | method |  |
| [`pointtoitem`](SimCity/Stacks/pie.ps#L291) | method |  |
| [`pointinitem?`](SimCity/Stacks/pie.ps#L298) | method |  |
| [`PointInItem?`](SimCity/Stacks/pie.ps#L303) | method |  |
| [`clockwise?`](SimCity/Stacks/pie.ps#L309) | method |  |
| [`setclockwise`](SimCity/Stacks/pie.ps#L313) | method |  |
| [`initialangle`](SimCity/Stacks/pie.ps#L318) | method |  |
| [`setinitialangle`](SimCity/Stacks/pie.ps#L322) | method |  |
| [`radiusmin`](SimCity/Stacks/pie.ps#L327) | method |  |
| [`setradiusmin`](SimCity/Stacks/pie.ps#L331) | method |  |
| [`inactiveradius`](SimCity/Stacks/pie.ps#L336) | method |  |
| [`setinactiveradius`](SimCity/Stacks/pie.ps#L340) | method |  |
| [`sliced?`](SimCity/Stacks/pie.ps#L345) | method |  |
| [`setsliced`](SimCity/Stacks/pie.ps#L349) | method |  |
| [`minsize`](SimCity/Stacks/pie.ps#L353) | method |  |
| [`validate`](SimCity/Stacks/pie.ps#L358) | method |  |
| [`Layout`](SimCity/Stacks/pie.ps#L372) | method |  |
| [`LayoutInit`](SimCity/Stacks/pie.ps#L381) | method |  |
| [`LayoutValidateItems`](SimCity/Stacks/pie.ps#L390) | method |  |
| [`LayoutItemRadius`](SimCity/Stacks/pie.ps#L442) | method |  |
| [`LayoutOuterRadius`](SimCity/Stacks/pie.ps#L474) | method |  |
| [`CalcRect`](SimCity/Stacks/pie.ps#L519) | method |  |
| [`NormalAngle`](SimCity/Stacks/pie.ps#L527) | method |  |
| [`PieGSave`](SimCity/Stacks/pie.ps#L538) | method |  |
| [`FixAll`](SimCity/Stacks/pie.ps#L545) | method |  |
| [`Paint`](SimCity/Stacks/pie.ps#L554) | method |  |
| [`PaintFrame`](SimCity/Stacks/pie.ps#L564) | method |  |
| [`PaintItems`](SimCity/Stacks/pie.ps#L575) | method |  |
| [`PaintCurrentValue`](SimCity/Stacks/pie.ps#L596) | method |  |
| [`PaintSlice`](SimCity/Stacks/pie.ps#L604) | method |  |
| [`path`](SimCity/Stacks/pie.ps#L629) | method |  |
| [`showat`](SimCity/Stacks/pie.ps#L635) | method |  |
| [`popup`](SimCity/Stacks/pie.ps#L645) | method |  |
| [`?Reveal`](SimCity/Stacks/pie.ps#L657) | method |  |
| [`Reveal`](SimCity/Stacks/pie.ps#L663) | method |  |
| [`ThrowPie`](SimCity/Stacks/pie.ps#L717) | method |  |
| [`popdown`](SimCity/Stacks/pie.ps#L782) | method |  |
| [`UnPaintValue`](SimCity/Stacks/pie.ps#L795) | method |  |
| [`PieStart`](SimCity/Stacks/pie.ps#L802) | method |  |
| [`PieMotion`](SimCity/Stacks/pie.ps#L806) | method |  |
| [`OverlayPreview`](SimCity/Stacks/pie.ps#L821) | method |  |
| [`PieStop`](SimCity/Stacks/pie.ps#L847) | method |  |
| [`PieCancel`](SimCity/Stacks/pie.ps#L855) | method |  |
| [`Overlay`](SimCity/Stacks/pie.ps#L860) | method |  |
| [`ClearOverlay`](SimCity/Stacks/pie.ps#L865) | method |  |
| [`Notifier`](SimCity/Stacks/pie.ps#L873) | method |  |
| [`Previewer`](SimCity/Stacks/pie.ps#L875) | method |  |
| [`NotifyItem`](SimCity/Stacks/pie.ps#L877) | method |  |
| [`PreviewItem`](SimCity/Stacks/pie.ps#L883) | method |  |
| [`SetCurrentValue`](SimCity/Stacks/pie.ps#L894) | method |  |
| [`submenu`](SimCity/Stacks/pie.ps#L910) | method |  |
| [`invoker`](SimCity/Stacks/pie.ps#L928) | method |  |
| [`setinvoker`](SimCity/Stacks/pie.ps#L932) | method |  |
| [`HandleObsoleteTarget`](SimCity/Stacks/pie.ps#L946) | method |  |
| [`eventmgr`](SimCity/Stacks/pie.ps#L953) | method |  |
| [`target`](SimCity/Stacks/pie.ps#L957) | method |  |
| [`DefaultTarget`](SimCity/Stacks/pie.ps#L963) | method |  |
| [`demo`](SimCity/Stacks/pie.ps#L975) | method |  |

<a id="class-classpiemenubag"></a>
### ClassPieMenuBag

In [SimCity/Stacks/pie.ps:1479](SimCity/Stacks/pie.ps#L1479). Superclasses: ClassBag.

| Slot | Kind | Documentation |
|---|---|---|
| [`PieMenuStart`](SimCity/Stacks/pie.ps#L1480) | method |  |
| [`PieMenuStop`](SimCity/Stacks/pie.ps#L1504) | method |  |

<a id="class-classpiemenucanvas"></a>
### ClassPieMenuCanvas

In [SimCity/Stacks/pie.ps:1416](SimCity/Stacks/pie.ps#L1416). Superclasses: ClassCanvas.

| Slot | Kind | Documentation |
|---|---|---|
| [`PieMenuable?`](SimCity/Stacks/pie.ps#L1417) | variable |  |
| [`PieMenu`](SimCity/Stacks/pie.ps#L1419) | variable |  |
| [`activate`](SimCity/Stacks/pie.ps#L1421) | method |  |
| [`deactivate`](SimCity/Stacks/pie.ps#L1428) | method |  |
| [`piemenuable?`](SimCity/Stacks/pie.ps#L1435) | method |  |
| [`setpiemenuable`](SimCity/Stacks/pie.ps#L1439) | method |  |
| [`PieMenuStart`](SimCity/Stacks/pie.ps#L1447) | method |  |
| [`PieMenuStop`](SimCity/Stacks/pie.ps#L1455) | method |  |
| [`InitPieMenu`](SimCity/Stacks/pie.ps#L1459) | method |  |
| [`piemenu`](SimCity/Stacks/pie.ps#L1463) | method |  |
| [`setpiemenu`](SimCity/Stacks/pie.ps#L1467) | method |  |

<a id="class-classpiemenuservice"></a>
### ClassPieMenuService

In [SimCity/Stacks/pie.ps:1082](SimCity/Stacks/pie.ps#L1082). Superclasses: ClassNotifyInterest.

| Slot | Kind | Documentation |
|---|---|---|
| [`PointName`](SimCity/Stacks/pie.ps#L1086) | variable |  |
| [`AdjustName`](SimCity/Stacks/pie.ps#L1087) | variable |  |
| [`MenuName`](SimCity/Stacks/pie.ps#L1088) | variable |  |
| [`NewInit`](SimCity/Stacks/pie.ps#L1094) | method |  |
| [`destroy`](SimCity/Stacks/pie.ps#L1111) | method |  |
| [`TriggerName`](SimCity/Stacks/pie.ps#L1117) | variable |  |
| [`CancelNotify`](SimCity/Stacks/pie.ps#L1125) | method |  |
| [`NullActionUnblock`](SimCity/Stacks/pie.ps#L1137) | method |  |
| [`MenuAction`](SimCity/Stacks/pie.ps#L1145) | variable |  |
| [`UpTransition`](SimCity/Stacks/pie.ps#L1150) | method |  |
| [`MotionName`](SimCity/Stacks/pie.ps#L1156) | variable |  |
| [`RevealName`](SimCity/Stacks/pie.ps#L1163) | variable |  |
| [`CreateDependents`](SimCity/Stacks/pie.ps#L1172) | method |  |
| [`ButtonDictDef`](SimCity/Stacks/pie.ps#L1195) | method |  |
| [`ActivateDependents`](SimCity/Stacks/pie.ps#L1202) | method |  |
| [`DeactivateDependents`](SimCity/Stacks/pie.ps#L1231) | method |  |
| [`Reveal`](SimCity/Stacks/pie.ps#L1238) | method |  |
| [`RevealNow`](SimCity/Stacks/pie.ps#L1243) | method |  |
| [`StartMenuTracking`](SimCity/Stacks/pie.ps#L1273) | method |  |
| [`PieTrack`](SimCity/Stacks/pie.ps#L1294) | method |  |
| [`ClickDown`](SimCity/Stacks/pie.ps#L1303) | method |  |
| [`CheckClick`](SimCity/Stacks/pie.ps#L1325) | method |  |
| [`ExecDone`](SimCity/Stacks/pie.ps#L1386) | method |  |

<a id="class-classpreviewpiemenu"></a>
### ClassPreviewPieMenu

In [SimCity/Stacks/pie.ps:1006](SimCity/Stacks/pie.ps#L1006). Superclasses: [ClassPieMenu](#class-classpiemenu) → ClassCanvas.

| Slot | Kind | Documentation |
|---|---|---|
| [`PreviewCanvas`](SimCity/Stacks/pie.ps#L1008) | method |  |
| [`PreviewValue`](SimCity/Stacks/pie.ps#L1017) | variable |  |
| [`ClearOverlay`](SimCity/Stacks/pie.ps#L1020) | method |  |
| [`OverlayPreview`](SimCity/Stacks/pie.ps#L1026) | method |  |

<a id="class-piemenu"></a>
### PieMenu

In [SimCity/Stacks/PieMenu.class:63](SimCity/Stacks/PieMenu.class#L63). Superclasses: [SimCityPanel](#class-simcitypanel) → [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. A TNT pie menu, popped up with the right button. Its items are in ItemList.

| Slot | Kind | Documentation |
|---|---|---|
| [`ItemList`](SimCity/Stacks/PieMenu.class#L69) | variable, saved, own | The menu: an array of (label), [(label) value], [(label) [items]] or [(label) [items] angle]. |
| [`InitialAngle`](SimCity/Stacks/PieMenu.class#L72) | variable, saved, own | The direction of the first item, in degrees: 90 is up. |
| [`ImageFormat`](SimCity/Stacks/PieMenu.class#L75) | variable, saved, own | A sprintf format turning a label into an image file name, or null for text labels only. SimCity's is (PICT.%.img). |
| [`Spiffy?`](SimCity/Stacks/PieMenu.class#L76) | variable, saved, own | True for the menu's 3D look. |
| [`PieFillColor`](SimCity/Stacks/PieMenu.class#L78) | variable, saved, own | The colour the pie is filled with. |
| [`PanelClass`](SimCity/Stacks/PieMenu.class#L80) | variable |  |
| [`NewArgs`](SimCity/Stacks/PieMenu.class#L81) | method |  |
| [`InitPanel`](SimCity/Stacks/PieMenu.class#L82) | method |  |
| [`Reshape`](SimCity/Stacks/PieMenu.class#L86) | method |  |
| [`Show`](SimCity/Stacks/PieMenu.class#L92) | method |  |
| [`Hide`](SimCity/Stacks/PieMenu.class#L93) | method |  |
| [`OnOpen`](SimCity/Stacks/PieMenu.class#L100) | method |  |
| [`OnClose`](SimCity/Stacks/PieMenu.class#L101) | method |  |
| [`Draw`](SimCity/Stacks/PieMenu.class#L102) | method |  |
| [`OnStackIconify`](SimCity/Stacks/PieMenu.class#L105) | method |  |
| [`OnStackDeIconify`](SimCity/Stacks/PieMenu.class#L106) | method |  |
| [`OffScreen?`](SimCity/Stacks/PieMenu.class#L107) | variable |  |
| [`OffScreen`](SimCity/Stacks/PieMenu.class#L108) | method |  |
| [`OnScreen`](SimCity/Stacks/PieMenu.class#L109) | method |  |
| [`Validate`](SimCity/Stacks/PieMenu.class#L114) | method |  |
| [`DisplayItem`](SimCity/Stacks/PieMenu.class#L124) | method | label -- displayitem The label, or the image ImageFormat names, if it loads. |
| [`MakePie`](SimCity/Stacks/PieMenu.class#L132) | method | items path angle -- pie A TNT pie menu, and its submenus, from items. |
| [`PieAction`](SimCity/Stacks/PieMenu.class#L170) | method |  |
| [`PiePreview`](SimCity/Stacks/PieMenu.class#L176) | method |  |
| [`Action`](SimCity/Stacks/PieMenu.class#L179) | method | value -- Sent when an item is chosen. |
| [`Preview`](SimCity/Stacks/PieMenu.class#L181) | method | path index\|null -- Sent when the mouse moves to another item. |
| [`Value2Str`](SimCity/Stacks/PieMenu.class#L187) | method | value -- string A value as PostScript text: 1, /name, (string), true. |
| [`ItemOutline`](SimCity/Stacks/PieMenu.class#L196) | method | -- string ItemList as an indented outline. |
| [`OutlineLines`](SimCity/Stacks/PieMenu.class#L200) | method | items indent -- line ... |
| [`SetItemOutline`](SimCity/Stacks/PieMenu.class#L222) | method | string -- Set ItemList from an outline, and build the menu again. |
| [`OutlineOK?`](SimCity/Stacks/PieMenu.class#L229) | method | string -- bool True if the outline can be read. |
| [`OutlineItems`](SimCity/Stacks/PieMenu.class#L231) | method | string -- items |
| [`Indent`](SimCity/Stacks/PieMenu.class#L240) | method | line -- n The line's indent: a space counts 1, a tab 4. |
| [`Trim`](SimCity/Stacks/PieMenu.class#L246) | method | string -- string |
| [`ReadLevel`](SimCity/Stacks/PieMenu.class#L255) | method | indent -- items The items at this indent, from LineNr on, with their submenus. |

<a id="class-simcity-stacks-sharedmodel"></a>
### SharedModel (SimCity)

In [SimCity/Stacks/SharedModel.class:46](SimCity/Stacks/SharedModel.class#L46). Superclasses: ClassCanvas.

| Slot | Kind | Documentation |
|---|---|---|
| [`NewObject`](SimCity/Stacks/SharedModel.class#L50) | method |  |
| [`NewInit`](SimCity/Stacks/SharedModel.class#L85) | method |  |
| [`Grabbed?`](SimCity/Stacks/SharedModel.class#L117) | variable |  |
| [`grab`](SimCity/Stacks/SharedModel.class#L121) | method |  |
| [`ungrab`](SimCity/Stacks/SharedModel.class#L135) | method |  |
| [`kick`](SimCity/Stacks/SharedModel.class#L140) | method |  |
| [`getimage`](SimCity/Stacks/SharedModel.class#L149) | method |  |
| [`putimage`](SimCity/Stacks/SharedModel.class#L152) | method |  |
| [`reset`](SimCity/Stacks/SharedModel.class#L163) | method |  |
| [`destroy`](SimCity/Stacks/SharedModel.class#L175) | method |  |
| [`mymodel`](SimCity/Stacks/SharedModel.class#L178) | method |  |
| [`update`](SimCity/Stacks/SharedModel.class#L182) | method |  |

<a id="class-simcity-stacks-sharedview"></a>
### SharedView (SimCity)

In [SimCity/Stacks/SharedView.class:40](SimCity/Stacks/SharedView.class#L40). Superclasses: [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`MyView`](SimCity/Stacks/SharedView.class#L42) | variable |  |
| [`Visible?`](SimCity/Stacks/SharedView.class#L43) | variable |  |
| [`Opened`](SimCity/Stacks/SharedView.class#L44) | variable |  |
| [`Width`](SimCity/Stacks/SharedView.class#L45) | variable |  |
| [`Height`](SimCity/Stacks/SharedView.class#L46) | variable |  |
| [`PanX`](SimCity/Stacks/SharedView.class#L47) | variable |  |
| [`PanY`](SimCity/Stacks/SharedView.class#L48) | variable |  |
| [`Mag`](SimCity/Stacks/SharedView.class#L49) | variable |  |
| [`ViewTransform`](SimCity/Stacks/SharedView.class#L52) | method |  |
| [`PaintView`](SimCity/Stacks/SharedView.class#L55) | method |  |
| [`UpdateModel`](SimCity/Stacks/SharedView.class#L75) | method |  |
| [`Draw`](SimCity/Stacks/SharedView.class#L78) | method |  |
| [`GenDraw`](SimCity/Stacks/SharedView.class#L81) | method |  |
| [`OnMouse`](SimCity/Stacks/SharedView.class#L123) | method |  |
| [`AddView`](SimCity/Stacks/SharedView.class#L127) | method |  |
| [`RemoveView`](SimCity/Stacks/SharedView.class#L150) | method |  |
| [`OnOpen`](SimCity/Stacks/SharedView.class#L158) | method |  |
| [`OnClose`](SimCity/Stacks/SharedView.class#L159) | method |  |

<a id="class-simcityeditorview"></a>
### SimCityEditorView

In [SimCity/Stacks/SimCityEditorView.class:78](SimCity/Stacks/SimCityEditorView.class#L78). Superclasses: [SharedView](#class-sharedview) → [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`MyView`](SimCity/Stacks/SimCityEditorView.class#L80) | variable |  |
| [`Model`](SimCity/Stacks/SimCityEditorView.class#L81) | variable |  |
| [`Pad`](SimCity/Stacks/SimCityEditorView.class#L84) | variable |  |
| [`Mag`](SimCity/Stacks/SimCityEditorView.class#L85) | variable |  |
| [`Rot`](SimCity/Stacks/SimCityEditorView.class#L86) | variable |  |
| [`CX0`](SimCity/Stacks/SimCityEditorView.class#L87) | variable |  |
| [`CY0`](SimCity/Stacks/SimCityEditorView.class#L88) | variable |  |
| [`CX1`](SimCity/Stacks/SimCityEditorView.class#L89) | variable |  |
| [`CY1`](SimCity/Stacks/SimCityEditorView.class#L90) | variable |  |
| [`PanDX`](SimCity/Stacks/SimCityEditorView.class#L93) | variable |  |
| [`PanDY`](SimCity/Stacks/SimCityEditorView.class#L94) | variable |  |
| [`PanAhead`](SimCity/Stacks/SimCityEditorView.class#L95) | variable |  |
| [`LastPanX`](SimCity/Stacks/SimCityEditorView.class#L96) | variable |  |
| [`LastPanY`](SimCity/Stacks/SimCityEditorView.class#L97) | variable |  |
| [`DynaPanning?`](SimCity/Stacks/SimCityEditorView.class#L98) | variable |  |
| [`PanSpeedThreshold`](SimCity/Stacks/SimCityEditorView.class#L99) | variable |  |
| [`SkidSpeed`](SimCity/Stacks/SimCityEditorView.class#L100) | variable |  |
| [`MaxPanSpeed`](SimCity/Stacks/SimCityEditorView.class#L101) | variable |  |
| [`Quaking?`](SimCity/Stacks/SimCityEditorView.class#L104) | variable |  |
| [`QuakeScale`](SimCity/Stacks/SimCityEditorView.class#L105) | variable |  |
| [`ToolX`](SimCity/Stacks/SimCityEditorView.class#L108) | variable |  |
| [`ToolY`](SimCity/Stacks/SimCityEditorView.class#L109) | variable |  |
| [`ToolW`](SimCity/Stacks/SimCityEditorView.class#L110) | variable |  |
| [`ToolH`](SimCity/Stacks/SimCityEditorView.class#L111) | variable |  |
| [`ToolXOffset`](SimCity/Stacks/SimCityEditorView.class#L112) | variable |  |
| [`ToolYOffset`](SimCity/Stacks/SimCityEditorView.class#L113) | variable |  |
| [`ToolMsg`](SimCity/Stacks/SimCityEditorView.class#L114) | variable |  |
| [`WandState`](SimCity/Stacks/SimCityEditorView.class#L115) | variable |  |
| [`Constrained?`](SimCity/Stacks/SimCityEditorView.class#L116) | variable |  |
| [`KeyConstrained?`](SimCity/Stacks/SimCityEditorView.class#L117) | variable |  |
| [`AutoDX`](SimCity/Stacks/SimCityEditorView.class#L120) | variable |  |
| [`AutoDY`](SimCity/Stacks/SimCityEditorView.class#L121) | variable |  |
| [`AutoPad`](SimCity/Stacks/SimCityEditorView.class#L122) | variable |  |
| [`AutoScrollSpeed`](SimCity/Stacks/SimCityEditorView.class#L123) | variable |  |
| [`ConnectModel`](SimCity/Stacks/SimCityEditorView.class#L127) | method |  |
| [`destroy`](SimCity/Stacks/SimCityEditorView.class#L143) | method |  |
| [`MapModel`](SimCity/Stacks/SimCityEditorView.class#L146) | method |  |
| [`ChangeMagnification`](SimCity/Stacks/SimCityEditorView.class#L152) | method |  |
| [`SetMagnification`](SimCity/Stacks/SimCityEditorView.class#L153) | method |  |
| [`SetRotation`](SimCity/Stacks/SimCityEditorView.class#L154) | method |  |
| [`OnOpen`](SimCity/Stacks/SimCityEditorView.class#L156) | method |  |
| [`OnClose`](SimCity/Stacks/SimCityEditorView.class#L157) | method |  |
| [`OnSize`](SimCity/Stacks/SimCityEditorView.class#L158) | method |  |
| [`ViewTransform`](SimCity/Stacks/SimCityEditorView.class#L161) | method |  |
| [`TileTransform`](SimCity/Stacks/SimCityEditorView.class#L169) | method |  |
| [`Draw`](SimCity/Stacks/SimCityEditorView.class#L172) | method |  |
| [`UpdateModel`](SimCity/Stacks/SimCityEditorView.class#L180) | method |  |
| [`PaintView`](SimCity/Stacks/SimCityEditorView.class#L183) | method |  |
| [`ClipChanged`](SimCity/Stacks/SimCityEditorView.class#L225) | method |  |
| [`LastPanTime`](SimCity/Stacks/SimCityEditorView.class#L270) | method |  |
| [`DynaPan`](SimCity/Stacks/SimCityEditorView.class#L273) | method |  |
| [`BigPad`](SimCity/Stacks/SimCityEditorView.class#L280) | method |  |
| [`SmallPad`](SimCity/Stacks/SimCityEditorView.class#L281) | method |  |
| [`Boing`](SimCity/Stacks/SimCityEditorView.class#L284) | method |  |
| [`Skid`](SimCity/Stacks/SimCityEditorView.class#L285) | method |  |
| [`PanTo`](SimCity/Stacks/SimCityEditorView.class#L288) | method |  |
| [`RPanTo`](SimCity/Stacks/SimCityEditorView.class#L303) | method |  |
| [`SetPanSpeed`](SimCity/Stacks/SimCityEditorView.class#L306) | method |  |
| [`PanPush`](SimCity/Stacks/SimCityEditorView.class#L315) | method |  |
| [`PanStop`](SimCity/Stacks/SimCityEditorView.class#L316) | method |  |
| [`SetQuaking`](SimCity/Stacks/SimCityEditorView.class#L318) | method |  |
| [`SetQuakeScale`](SimCity/Stacks/SimCityEditorView.class#L319) | method |  |
| [`OnMouse`](SimCity/Stacks/SimCityEditorView.class#L322) | method |  |
| [`MouseDrag`](SimCity/Stacks/SimCityEditorView.class#L323) | method |  |
| [`DoInertia?`](SimCity/Stacks/SimCityEditorView.class#L325) | variable |  |
| [`DoDragInertia`](SimCity/Stacks/SimCityEditorView.class#L326) | method |  |
| [`DoDrag`](SimCity/Stacks/SimCityEditorView.class#L327) | method |  |
| [`MyDoDrag`](SimCity/Stacks/SimCityEditorView.class#L332) | method |  |
| [`SizeTool`](SimCity/Stacks/SimCityEditorView.class#L359) | method |  |
| [`ToolSize`](SimCity/Stacks/SimCityEditorView.class#L360) | method |  |
| [`MoveTool`](SimCity/Stacks/SimCityEditorView.class#L361) | method |  |
| [`ToolLocation`](SimCity/Stacks/SimCityEditorView.class#L362) | method |  |
| [`SetConstrained`](SimCity/Stacks/SimCityEditorView.class#L363) | method |  |
| [`JustSetWandStateToo`](SimCity/Stacks/SimCityEditorView.class#L366) | method |  |
| [`MouseTool`](SimCity/Stacks/SimCityEditorView.class#L380) | method |  |

<a id="class-simcityfundslider"></a>
### SimCityFundSlider

In [SimCity/Stacks/SimCityFundSlider.class:35](SimCity/Stacks/SimCityFundSlider.class#L35). Superclasses: [SimCityPanel](#class-simcitypanel) → [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`Max`](SimCity/Stacks/SimCityFundSlider.class#L37) | variable, saved, own |  |
| [`Value`](SimCity/Stacks/SimCityFundSlider.class#L38) | variable |  |
| [`InitPanel`](SimCity/Stacks/SimCityFundSlider.class#L41) | method |  |
| [`NumFieldNotify`](SimCity/Stacks/SimCityFundSlider.class#L74) | method |  |
| [`SliderNotify`](SimCity/Stacks/SimCityFundSlider.class#L77) | method |  |
| [`SliderPreview`](SimCity/Stacks/SimCityFundSlider.class#L83) | method |  |
| [`DoAction`](SimCity/Stacks/SimCityFundSlider.class#L89) | method |  |
| [`DoPreview`](SimCity/Stacks/SimCityFundSlider.class#L97) | method |  |
| [`GetValue`](SimCity/Stacks/SimCityFundSlider.class#L105) | method |  |
| [`SetValue`](SimCity/Stacks/SimCityFundSlider.class#L108) | method |  |
| [`SetMax`](SimCity/Stacks/SimCityFundSlider.class#L117) | method |  |
| [`SetSlider`](SimCity/Stacks/SimCityFundSlider.class#L125) | method |  |
| [`EnforceSize`](SimCity/Stacks/SimCityFundSlider.class#L130) | method |  |
| [`Validate`](SimCity/Stacks/SimCityFundSlider.class#L134) | method |  |
| [`Action`](SimCity/Stacks/SimCityFundSlider.class#L154) | method |  |
| [`Preview`](SimCity/Stacks/SimCityFundSlider.class#L155) | method |  |

<a id="class-simcitymapview"></a>
### SimCityMapView

In [SimCity/Stacks/SimCityMapView.class:38](SimCity/Stacks/SimCityMapView.class#L38). Superclasses: [SharedView](#class-sharedview) → [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`MyView`](SimCity/Stacks/SimCityMapView.class#L40) | variable |  |
| [`Model`](SimCity/Stacks/SimCityMapView.class#L41) | variable |  |
| [`ConnectModel`](SimCity/Stacks/SimCityMapView.class#L44) | method |  |
| [`destroy`](SimCity/Stacks/SimCityMapView.class#L46) | method |  |
| [`EditorModel`](SimCity/Stacks/SimCityMapView.class#L50) | method |  |
| [`OnOpen`](SimCity/Stacks/SimCityMapView.class#L56) | method |  |
| [`Draw`](SimCity/Stacks/SimCityMapView.class#L59) | method |  |
| [`UpdateModel`](SimCity/Stacks/SimCityMapView.class#L66) | method |  |
| [`PaintView`](SimCity/Stacks/SimCityMapView.class#L69) | method |  |
| [`ViewTransform`](SimCity/Stacks/SimCityMapView.class#L91) | method |  |
| [`TileTransform`](SimCity/Stacks/SimCityMapView.class#L94) | method |  |
| [`DoInertia?`](SimCity/Stacks/SimCityMapView.class#L96) | variable |  |
| [`OnMouse`](SimCity/Stacks/SimCityMapView.class#L99) | method |  |
| [`FreezeAll`](SimCity/Stacks/SimCityMapView.class#L102) | method |  |
| [`MouseDrag`](SimCity/Stacks/SimCityMapView.class#L107) | method |  |

<a id="class-simcitymenubutton"></a>
### SimCityMenuButton

In [SimCity/Stacks/SimCityMenuButton.class:42](SimCity/Stacks/SimCityMenuButton.class#L42). Superclasses: [SimCityPanel](#class-simcitypanel) → [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`Label`](SimCity/Stacks/SimCityMenuButton.class#L44) | variable |  |
| [`FillColor`](SimCity/Stacks/SimCityMenuButton.class#L45) | variable |  |
| [`Abbreviated?`](SimCity/Stacks/SimCityMenuButton.class#L46) | variable |  |
| [`ItemList`](SimCity/Stacks/SimCityMenuButton.class#L47) | variable |  |
| [`ChoiceMode`](SimCity/Stacks/SimCityMenuButton.class#L48) | variable |  |
| [`Pinnable?`](SimCity/Stacks/SimCityMenuButton.class#L49) | variable |  |
| [`MenuDefault`](SimCity/Stacks/SimCityMenuButton.class#L50) | variable, saved, own |  |
| [`InitPanel`](SimCity/Stacks/SimCityMenuButton.class#L53) | method |  |
| [`EnforceSize`](SimCity/Stacks/SimCityMenuButton.class#L98) | method |  |
| [`Validate`](SimCity/Stacks/SimCityMenuButton.class#L101) | method |  |
| [`O?`](SimCity/Stacks/SimCityMenuButton.class#L140) | variable |  |
| [`OnClose`](SimCity/Stacks/SimCityMenuButton.class#L143) | method |  |
| [`OnOpen`](SimCity/Stacks/SimCityMenuButton.class#L149) | method |  |
| [`SelectedValue`](SimCity/Stacks/SimCityMenuButton.class#L157) | method |  |
| [`GetVal`](SimCity/Stacks/SimCityMenuButton.class#L168) | method |  |
| [`SetVal`](SimCity/Stacks/SimCityMenuButton.class#L184) | method |  |
| [`ButtonNotify`](SimCity/Stacks/SimCityMenuButton.class#L206) | method |  |
| [`Action`](SimCity/Stacks/SimCityMenuButton.class#L216) | method |  |

<a id="class-simcitypanel"></a>
### SimCityPanel

In [SimCity/Stacks/SimCityPanel.class:62](SimCity/Stacks/SimCityPanel.class#L62). Superclasses: [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`Matrix`](SimCity/Stacks/SimCityPanel.class#L64) | variable |  |
| [`Width`](SimCity/Stacks/SimCityPanel.class#L65) | variable |  |
| [`Height`](SimCity/Stacks/SimCityPanel.class#L66) | variable |  |
| [`Visible?`](SimCity/Stacks/SimCityPanel.class#L67) | variable |  |
| [`Valid?`](SimCity/Stacks/SimCityPanel.class#L68) | variable |  |
| [`Cursor`](SimCity/Stacks/SimCityPanel.class#L69) | variable, saved, own |  |
| [`NeedsUpdate?`](SimCity/Stacks/SimCityPanel.class#L70) | variable |  |
| [`Reshape`](SimCity/Stacks/SimCityPanel.class#L74) | method |  |
| [`OnSize`](SimCity/Stacks/SimCityPanel.class#L83) | method |  |
| [`EnforceSize`](SimCity/Stacks/SimCityPanel.class#L92) | method |  |
| [`Show`](SimCity/Stacks/SimCityPanel.class#L94) | method |  |
| [`Hide`](SimCity/Stacks/SimCityPanel.class#L95) | method |  |
| [`OnOpen`](SimCity/Stacks/SimCityPanel.class#L103) | method |  |
| [`OnClose`](SimCity/Stacks/SimCityPanel.class#L104) | method |  |
| [`Activate`](SimCity/Stacks/SimCityPanel.class#L108) | method |  |
| [`DeActivate`](SimCity/Stacks/SimCityPanel.class#L120) | method |  |
| [`ToFront`](SimCity/Stacks/SimCityPanel.class#L123) | method |  |
| [`ToBack`](SimCity/Stacks/SimCityPanel.class#L124) | method |  |
| [`Iconized?`](SimCity/Stacks/SimCityPanel.class#L126) | method |  |
| [`StackCanvas`](SimCity/Stacks/SimCityPanel.class#L127) | method |  |
| [`Update`](SimCity/Stacks/SimCityPanel.class#L130) | method |  |
| [`Draw`](SimCity/Stacks/SimCityPanel.class#L141) | method |  |
| [`OnUpdate`](SimCity/Stacks/SimCityPanel.class#L150) | method |  |
| [`OnStackIconify`](SimCity/Stacks/SimCityPanel.class#L151) | method |  |
| [`OnStackDeIconify`](SimCity/Stacks/SimCityPanel.class#L152) | method |  |
| [`OffScreen?`](SimCity/Stacks/SimCityPanel.class#L154) | variable |  |
| [`OffScreen`](SimCity/Stacks/SimCityPanel.class#L157) | method |  |
| [`OnScreen`](SimCity/Stacks/SimCityPanel.class#L166) | method |  |
| [`NewPanel`](SimCity/Stacks/SimCityPanel.class#L174) | method |  |
| [`PanelClass`](SimCity/Stacks/SimCityPanel.class#L175) | variable |  |
| [`FindPanelClass`](SimCity/Stacks/SimCityPanel.class#L176) | method |  |
| [`NewArgs`](SimCity/Stacks/SimCityPanel.class#L177) | method |  |
| [`ColorMap`](SimCity/Stacks/SimCityPanel.class#L180) | method |  |
| [`?Validate`](SimCity/Stacks/SimCityPanel.class#L182) | method |  |
| [`Invalidate`](SimCity/Stacks/SimCityPanel.class#L183) | method |  |
| [`ValidatePanel`](SimCity/Stacks/SimCityPanel.class#L186) | method |  |
| [`Validate`](SimCity/Stacks/SimCityPanel.class#L195) | method |  |
| [`MyPanel`](SimCity/Stacks/SimCityPanel.class#L200) | method |  |
| [`InitPanel`](SimCity/Stacks/SimCityPanel.class#L206) | method |  |
| [`destroy`](SimCity/Stacks/SimCityPanel.class#L211) | method |  |

<a id="class-simcitypiemenu"></a>
### SimCityPieMenu

In [SimCity/Stacks/SimCityPieMenu.class:48](SimCity/Stacks/SimCityPieMenu.class#L48). Superclasses: [SimCityPanel](#class-simcitypanel) → [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`Reshape`](SimCity/Stacks/SimCityPieMenu.class#L51) | method |  |
| [`Show`](SimCity/Stacks/SimCityPieMenu.class#L58) | method |  |
| [`Hide`](SimCity/Stacks/SimCityPieMenu.class#L59) | method |  |
| [`OnOpen`](SimCity/Stacks/SimCityPieMenu.class#L67) | method |  |
| [`OnClose`](SimCity/Stacks/SimCityPieMenu.class#L68) | method |  |
| [`Draw`](SimCity/Stacks/SimCityPieMenu.class#L71) | method |  |
| [`OnStackIconify`](SimCity/Stacks/SimCityPieMenu.class#L75) | method |  |
| [`OnStackDeIconify`](SimCity/Stacks/SimCityPieMenu.class#L76) | method |  |
| [`OffScreen?`](SimCity/Stacks/SimCityPieMenu.class#L77) | variable |  |
| [`OffScreen`](SimCity/Stacks/SimCityPieMenu.class#L78) | method |  |
| [`OnScreen`](SimCity/Stacks/SimCityPieMenu.class#L79) | method |  |
| [`PanelClass`](SimCity/Stacks/SimCityPieMenu.class#L81) | variable |  |
| [`NewArgs`](SimCity/Stacks/SimCityPieMenu.class#L82) | method |  |
| [`Validate`](SimCity/Stacks/SimCityPieMenu.class#L83) | method |  |
| [`LI`](SimCity/Stacks/SimCityPieMenu.class#L86) | method |  |
| [`InitPanel`](SimCity/Stacks/SimCityPieMenu.class#L92) | method |  |
| [`MenuSetWand`](SimCity/Stacks/SimCityPieMenu.class#L184) | method |  |

<a id="class-simcitypushbutton"></a>
### SimCityPushButton

In [SimCity/Stacks/SimCityPushButton.class:28](SimCity/Stacks/SimCityPushButton.class#L28). Superclasses: [SimCityPanel](#class-simcitypanel) → [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`ItemList`](SimCity/Stacks/SimCityPushButton.class#L30) | variable |  |
| [`InitPanel`](SimCity/Stacks/SimCityPushButton.class#L33) | method |  |
| [`EnforceSize`](SimCity/Stacks/SimCityPushButton.class#L41) | method |  |
| [`Validate`](SimCity/Stacks/SimCityPushButton.class#L44) | method |  |
| [`SelectedButton`](SimCity/Stacks/SimCityPushButton.class#L61) | method |  |
| [`ButtonsNotify`](SimCity/Stacks/SimCityPushButton.class#L64) | method |  |
| [`Action`](SimCity/Stacks/SimCityPushButton.class#L72) | method |  |

<a id="class-simcitysettings"></a>
### SimCitySettings

In [SimCity/Stacks/SimCitySettings.class:34](SimCity/Stacks/SimCitySettings.class#L34). Superclasses: [SimCityPanel](#class-simcitypanel) → [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`FillColor`](SimCity/Stacks/SimCitySettings.class#L36) | variable |  |
| [`ChoiceMode`](SimCity/Stacks/SimCitySettings.class#L37) | variable |  |
| [`ItemList`](SimCity/Stacks/SimCitySettings.class#L38) | variable |  |
| [`Value`](SimCity/Stacks/SimCitySettings.class#L39) | variable |  |
| [`LayoutParameters`](SimCity/Stacks/SimCitySettings.class#L40) | variable |  |
| [`Justification`](SimCity/Stacks/SimCitySettings.class#L41) | variable |  |
| [`InitPanel`](SimCity/Stacks/SimCitySettings.class#L44) | method |  |
| [`EnforceSize`](SimCity/Stacks/SimCitySettings.class#L52) | method |  |
| [`Validate`](SimCity/Stacks/SimCitySettings.class#L55) | method |  |
| [`SelectedItems`](SimCity/Stacks/SimCitySettings.class#L90) | method |  |
| [`GetVal`](SimCity/Stacks/SimCitySettings.class#L93) | method |  |
| [`SetVal`](SimCity/Stacks/SimCitySettings.class#L108) | method |  |
| [`SetValue`](SimCity/Stacks/SimCitySettings.class#L128) | method |  |
| [`SettingsNotify`](SimCity/Stacks/SimCitySettings.class#L131) | method |  |
| [`Action`](SimCity/Stacks/SimCitySettings.class#L138) | method |  |

<a id="class-simcitysim"></a>
### SimCitySim

In [SimCity/Stacks/SimCitySim.class:29](SimCity/Stacks/SimCitySim.class#L29). Superclasses: ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`destroy`](SimCity/Stacks/SimCitySim.class#L32) | method |  |
| [`Editors`](SimCity/Stacks/SimCitySim.class#L38) | variable |  |
| [`addeditor`](SimCity/Stacks/SimCitySim.class#L42) | method |  |
| [`Maps`](SimCity/Stacks/SimCitySim.class#L47) | variable |  |
| [`addmap`](SimCity/Stacks/SimCitySim.class#L50) | method |  |

<a id="class-simcitytextfield"></a>
### SimCityTextField

In [SimCity/Stacks/SimCityTextField.class:31](SimCity/Stacks/SimCityTextField.class#L31). Superclasses: [SimCityPanel](#class-simcitypanel) → [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`FillColor`](SimCity/Stacks/SimCityTextField.class#L33) | variable |  |
| [`Value`](SimCity/Stacks/SimCityTextField.class#L34) | variable |  |
| [`PanelClass`](SimCity/Stacks/SimCityTextField.class#L35) | variable |  |
| [`NewArgs`](SimCity/Stacks/SimCityTextField.class#L36) | method |  |
| [`Validate`](SimCity/Stacks/SimCityTextField.class#L39) | method |  |
| [`EnforceSize`](SimCity/Stacks/SimCityTextField.class#L52) | method |  |
| [`InitPanel`](SimCity/Stacks/SimCityTextField.class#L55) | method |  |
| [`TextFieldNotify`](SimCity/Stacks/SimCityTextField.class#L66) | method |  |
| [`TextFieldPreview`](SimCity/Stacks/SimCityTextField.class#L75) | method |  |
| [`Val`](SimCity/Stacks/SimCityTextField.class#L77) | method |  |
| [`SetValue`](SimCity/Stacks/SimCityTextField.class#L78) | method |  |
| [`Action`](SimCity/Stacks/SimCityTextField.class#L79) | method |  |

<a id="class-simtntpanel"></a>
### SimTNTPanel

In [SimCity/Stacks/SimTNTPanel.class:32](SimCity/Stacks/SimTNTPanel.class#L32). Superclasses: ClassPanel.

| Slot | Kind | Documentation |
|---|---|---|
| [`FocusNoticeable?`](SimCity/Stacks/SimTNTPanel.class#L35) | variable |  |
| [`FocusForwardable?`](SimCity/Stacks/SimTNTPanel.class#L36) | variable |  |
| [`Numb?`](SimCity/Stacks/SimTNTPanel.class#L42) | method |  |
| [`TrackStart`](SimCity/Stacks/SimTNTPanel.class#L49) | method |  |
| [`MenuStart`](SimCity/Stacks/SimTNTPanel.class#L53) | method |  |

<a id="class-simtntpiecanvas"></a>
### SimTNTPieCanvas

In [SimCity/Stacks/SimTNTPieCanvas.class:25](SimCity/Stacks/SimTNTPieCanvas.class#L25). Superclasses: [ClassPieMenuCanvas](#class-classpiemenucanvas) → ClassCanvas.

<a id="class-simtntscrolllist"></a>
### SimTNTScrollList

In [SimCity/Stacks/SimTNTScrollList.class:25](SimCity/Stacks/SimTNTScrollList.class#L25). Superclasses: ClassScrollList.

| Slot | Kind | Documentation |
|---|---|---|
| [`Numb?`](SimCity/Stacks/SimTNTScrollList.class#L29) | method |  |
| [`TrackStart`](SimCity/Stacks/SimTNTScrollList.class#L35) | method |  |
| [`MenuStart`](SimCity/Stacks/SimTNTScrollList.class#L38) | method |  |

<a id="class-simtnttextfield"></a>
### SimTNTTextField

In [SimCity/Stacks/SimTNTTextField.class:26](SimCity/Stacks/SimTNTTextField.class#L26). Superclasses: ClassTextField.

| Slot | Kind | Documentation |
|---|---|---|
| [`Numb?`](SimCity/Stacks/SimTNTTextField.class#L30) | method |  |
| [`TrackStart`](SimCity/Stacks/SimTNTTextField.class#L36) | method |  |
| [`SelectionStart`](SimCity/Stacks/SimTNTTextField.class#L45) | method |  |
| [`KeyStart`](SimCity/Stacks/SimTNTTextField.class#L56) | method |  |

<a id="class-simtntvscrollbar"></a>
### SimTNTVScrollbar

In [SimCity/Stacks/SimTNTVScrollbar.class:24](SimCity/Stacks/SimTNTVScrollbar.class#L24). Superclasses: ClassVScrollbar.

| Slot | Kind | Documentation |
|---|---|---|
| [`Numb?`](SimCity/Stacks/SimTNTVScrollbar.class#L28) | method |  |
| [`TrackStart`](SimCity/Stacks/SimTNTVScrollbar.class#L34) | method |  |
| [`MenuStart`](SimCity/Stacks/SimTNTVScrollbar.class#L37) | method |  |

<a id="class-cam"></a>
### CAM

In [demos/CAM/CAM.class:12](demos/CAM/CAM.class#L12). Superclasses: ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`NewInit`](demos/CAM/CAM.class#L15) | method |  |
| [`past`](demos/CAM/CAM.class#L22) | method |  |
| [`setpast`](demos/CAM/CAM.class#L26) | method |  |
| [`future`](demos/CAM/CAM.class#L32) | method |  |
| [`setfuture`](demos/CAM/CAM.class#L36) | method |  |

<a id="class-camview"></a>
### CAMView

In [demos/CAM/CAMView.class:12](demos/CAM/CAMView.class#L12). Superclasses: [SharedView](#class-sharedview) → [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`Width`](demos/CAM/CAMView.class#L13) | variable |  |
| [`Height`](demos/CAM/CAMView.class#L14) | variable |  |
| [`MyView`](demos/CAM/CAMView.class#L17) | variable |  |
| [`ConnectModel`](demos/CAM/CAMView.class#L20) | method |  |
| [`OnOpen`](demos/CAM/CAMView.class#L25) | method |  |
| [`ModelCanvas`](demos/CAM/CAMView.class#L32) | method |  |
| [`Updates`](demos/CAM/CAMView.class#L41) | variable |  |
| [`UpdateModel`](demos/CAM/CAMView.class#L44) | method |  |
| [`Button`](demos/CAM/CAMView.class#L51) | variable |  |
| [`X0`](demos/CAM/CAMView.class#L54) | variable |  |
| [`Y0`](demos/CAM/CAMView.class#L54) | variable |  |
| [`OnAdjust`](demos/CAM/CAMView.class#L57) | method |  |
| [`OnMouse`](demos/CAM/CAMView.class#L61) | method |  |
| [`DoMouse`](demos/CAM/CAMView.class#L79) | method |  |
| [`PaintOnModel`](demos/CAM/CAMView.class#L101) | method |  |
| [`PasteDrawing`](demos/CAM/CAMView.class#L115) | method |  |
| [`ClipboardDrawingData`](demos/CAM/CAMView.class#L120) | method |  |
| [`GenDraw`](demos/CAM/CAMView.class#L133) | method |  |

<a id="class-clock"></a>
### Clock

In [demos/HyperLook-Clocks/Clock.class:15](demos/HyperLook-Clocks/Clock.class#L15). Superclasses: [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`Matrix`](demos/HyperLook-Clocks/Clock.class#L16) | variable |  |
| [`Width`](demos/HyperLook-Clocks/Clock.class#L17) | variable |  |
| [`Height`](demos/HyperLook-Clocks/Clock.class#L18) | variable |  |
| [`Visible?`](demos/HyperLook-Clocks/Clock.class#L19) | variable |  |
| [`Timer`](demos/HyperLook-Clocks/Clock.class#L22) | variable |  |
| [`Min`](demos/HyperLook-Clocks/Clock.class#L23) | variable |  |
| [`Hour`](demos/HyperLook-Clocks/Clock.class#L24) | variable |  |
| [`FaceDrawing`](demos/HyperLook-Clocks/Clock.class#L27) | variable, saved |  |
| [`HourHandDrawing`](demos/HyperLook-Clocks/Clock.class#L28) | variable, saved |  |
| [`MinuteHandDrawing`](demos/HyperLook-Clocks/Clock.class#L29) | variable, saved |  |
| [`HelpText`](demos/HyperLook-Clocks/Clock.class#L32) | method |  |
| [`Path`](demos/HyperLook-Clocks/Clock.class#L41) | method |  |
| [`StrokeWidth`](demos/HyperLook-Clocks/Clock.class#L60) | method |  |
| [`ArmLen`](demos/HyperLook-Clocks/Clock.class#L65) | method |  |
| [`Draw`](demos/HyperLook-Clocks/Clock.class#L72) | method |  |
| [`Tick`](demos/HyperLook-Clocks/Clock.class#L119) | method |  |
| [`OnOpen`](demos/HyperLook-Clocks/Clock.class#L126) | method |  |
| [`OnClose`](demos/HyperLook-Clocks/Clock.class#L132) | method |  |
| [`OnMouse`](demos/HyperLook-Clocks/Clock.class#L138) | method |  |
| [`OnProps`](demos/HyperLook-Clocks/Clock.class#L143) | method |  |

<a id="class-happy"></a>
### Happy

In [demos/Happy/Happy.class:31](demos/Happy/Happy.class#L31). Superclasses: [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject. This is the happy face class, implementing an anthropomorphic circle with an adjustable smile.

| Slot | Kind | Documentation |
|---|---|---|
| [`ClassHelpText`](demos/Happy/Happy.class#L45) | method |  |
| [`Visible?`](demos/Happy/Happy.class#L54) | variable |  |
| [`Width`](demos/Happy/Happy.class#L57) | variable |  |
| [`Height`](demos/Happy/Happy.class#L58) | variable |  |
| [`Matrix`](demos/Happy/Happy.class#L61) | variable |  |
| [`FillColor`](demos/Happy/Happy.class#L64) | variable |  |
| [`EyeVertical`](demos/Happy/Happy.class#L72) | variable | The vertical position of the eyes, as a fraction of the height from the bottom. |
| [`EyeHorizontal`](demos/Happy/Happy.class#L76) | variable | The horizontal position of the eyes, as a fraction of the Width from the edge. |
| [`EyeRadius`](demos/Happy/Happy.class#L80) | variable | The eye radius, in the unit coordinate system scaled by Width and Height. |
| [`MouthVertical`](demos/Happy/Happy.class#L84) | variable | The vertical position of the mouth, as a fraction of the Height from the bottom. |
| [`MouthRadius`](demos/Happy/Happy.class#L88) | variable | The width of the mouth, as a fraction of the Width of the face. |
| [`Changed?`](demos/Happy/Happy.class#L91) | variable | True if the smile value has been changed. |
| [`Value`](demos/Happy/Happy.class#L99) | variable | The smile value, ranging from -1 to 1: positive is happy, negative is sad, zero is neutral. |
| [`EyeColor`](demos/Happy/Happy.class#L107) | variable, saved, own | The color of the eyes. |
| [`SetValue`](demos/Happy/Happy.class#L121) | method | number -- Set the mood and redraw the face, if visible. The number should range from -1 to 1. If the number is positive, the face is happy. If it's negative, t… |
| [`Draw`](demos/Happy/Happy.class#L128) | method | -- Draw the happy face. |
| [`OnMouse`](demos/Happy/Happy.class#L182) | method | -- Respond to a mouse click by copying a drawing of the happy face onto the clipboard! |

<a id="class-demos-cam-sharedmodel"></a>
### SharedModel (demos)

In [demos/CAM/SharedModel.class:19](demos/CAM/SharedModel.class#L19). Superclasses: ClassCanvas.

| Slot | Kind | Documentation |
|---|---|---|
| [`NewObject`](demos/CAM/SharedModel.class#L24) | method |  |
| [`NewInit`](demos/CAM/SharedModel.class#L67) | method |  |
| [`Grabbed?`](demos/CAM/SharedModel.class#L100) | variable |  |
| [`grab`](demos/CAM/SharedModel.class#L104) | method |  |
| [`ungrab`](demos/CAM/SharedModel.class#L124) | method |  |
| [`kick`](demos/CAM/SharedModel.class#L135) | method |  |
| [`getimage`](demos/CAM/SharedModel.class#L143) | method |  |
| [`putimage`](demos/CAM/SharedModel.class#L151) | method |  |
| [`reset`](demos/CAM/SharedModel.class#L163) | method |  |
| [`destroy`](demos/CAM/SharedModel.class#L174) | method |  |
| [`mymodel`](demos/CAM/SharedModel.class#L180) | method |  |
| [`update`](demos/CAM/SharedModel.class#L186) | method |  |

<a id="class-demos-cam-sharedview"></a>
### SharedView (demos)

In [demos/CAM/SharedView.class:16](demos/CAM/SharedView.class#L16). Superclasses: [CardObject](#class-cardobject) → [GraphObject](#class-graphobject) → [RootObject](#class-rootobject) → [HyperLook](#class-hyperlook) → ClassObject.

| Slot | Kind | Documentation |
|---|---|---|
| [`MyView`](demos/CAM/SharedView.class#L20) | variable |  |
| [`Visible?`](demos/CAM/SharedView.class#L21) | variable |  |
| [`Opened`](demos/CAM/SharedView.class#L22) | variable |  |
| [`Width`](demos/CAM/SharedView.class#L23) | variable |  |
| [`Height`](demos/CAM/SharedView.class#L24) | variable |  |
| [`PanX`](demos/CAM/SharedView.class#L25) | variable |  |
| [`PanY`](demos/CAM/SharedView.class#L26) | variable |  |
| [`Mag`](demos/CAM/SharedView.class#L27) | variable |  |
| [`ViewTransform`](demos/CAM/SharedView.class#L30) | method |  |
| [`PaintView`](demos/CAM/SharedView.class#L38) | method |  |
| [`UpdateModel`](demos/CAM/SharedView.class#L56) | method |  |
| [`Draw`](demos/CAM/SharedView.class#L64) | method |  |
| [`GenDraw`](demos/CAM/SharedView.class#L73) | method |  |
| [`OnMouse`](demos/CAM/SharedView.class#L106) | method |  |
| [`AddView`](demos/CAM/SharedView.class#L113) | method |  |
| [`RemoveView`](demos/CAM/SharedView.class#L138) | method |  |
| [`OnOpen`](demos/CAM/SharedView.class#L151) | method |  |
| [`OnClose`](demos/CAM/SharedView.class#L158) | method |  |

## Scripts

The handlers stack and object scripts define, by stack.

| Owner | Handlers |
|---|---|
| Stack(ButtonIdeas) in ButtonIdeas.stack | [`OnSizeObj`](HyperLook/stacks/misc/ButtonIdeas.stack#L40) |
| Button(#IconifyButton) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L55), [`OnMouse`](HyperLook/stacks/misc/ButtonIdeas.stack#L59) |
| Button(#5) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L104) |
| Button(#1) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L125) |
| Button(#NextButton) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L183) |
| Button(#PreviousButton) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L210) |
| Button(PreviousButton) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L306) |
| Button(NextButton) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L333) |
| Button(PreviouseHand) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L361) |
| Button(NextHand) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L404) |
| Button(HomeButton) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L430) |
| Button(SkipToBegin) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L458) |
| Button(SkipToEnd) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L491) |
| Button(FastBackward) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L519) |
| Button(FastForward) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L552) |
| Button(ClockWise) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L588) |
| Button(ClockWise2) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L618) |
| Button(CounterClockwise2) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L651) |
| Button(CounterClockWise) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L680) |
| Button(ResizeSW) in ButtonIdeas.stack | [`OnMouse`](HyperLook/stacks/misc/ButtonIdeas.stack#L740) |
| Button(ResizeSE) in ButtonIdeas.stack | [`OnMouse`](HyperLook/stacks/misc/ButtonIdeas.stack#L763) |
| Button(ResizeNW) in ButtonIdeas.stack | [`OnMouse`](HyperLook/stacks/misc/ButtonIdeas.stack#L786) |
| Button(ResizeNE) in ButtonIdeas.stack | [`OnMouse`](HyperLook/stacks/misc/ButtonIdeas.stack#L809) |
| Button(IconifyButton) in ButtonIdeas.stack | [`Action`](HyperLook/stacks/misc/ButtonIdeas.stack#L832), [`OnMouse`](HyperLook/stacks/misc/ButtonIdeas.stack#L836) |
| Button(RoundClock2) in Clocks.stack | [`Path`](HyperLook/stacks/misc/Clocks.stack#L73), [`StrokeWidth`](HyperLook/stacks/misc/Clocks.stack#L78), [`ArmLen`](HyperLook/stacks/misc/Clocks.stack#L82), [`Draw`](HyperLook/stacks/misc/Clocks.stack#L86), [`Tick`](HyperLook/stacks/misc/Clocks.stack#L113), [`OnOpen`](HyperLook/stacks/misc/Clocks.stack#L119), [`OnClose`](HyperLook/stacks/misc/Clocks.stack#L125), [`OnMouse`](HyperLook/stacks/misc/Clocks.stack#L133) |
| Button(RoundClock) in Clocks.stack | [`Path`](HyperLook/stacks/misc/Clocks.stack#L155), [`StrokeWidth`](HyperLook/stacks/misc/Clocks.stack#L160), [`ArmLen`](HyperLook/stacks/misc/Clocks.stack#L164), [`Draw`](HyperLook/stacks/misc/Clocks.stack#L168), [`Tick`](HyperLook/stacks/misc/Clocks.stack#L195), [`OnOpen`](HyperLook/stacks/misc/Clocks.stack#L201), [`OnClose`](HyperLook/stacks/misc/Clocks.stack#L207), [`OnMouse`](HyperLook/stacks/misc/Clocks.stack#L215) |
| Button(#7) in Clocks.stack | [`Action`](HyperLook/stacks/misc/Clocks.stack#L262), [`OnMouse`](HyperLook/stacks/misc/Clocks.stack#L266) |
| Field(DateAndTime) in Clocks.stack | [`Tick`](HyperLook/stacks/misc/Clocks.stack#L312), [`OnOpen`](HyperLook/stacks/misc/Clocks.stack#L317), [`OnClose`](HyperLook/stacks/misc/Clocks.stack#L324) |
| Field(Date) in Clocks.stack | [`Tick`](HyperLook/stacks/misc/Clocks.stack#L357), [`OnOpen`](HyperLook/stacks/misc/Clocks.stack#L362), [`OnClose`](HyperLook/stacks/misc/Clocks.stack#L369) |
| Field(Time) in Clocks.stack | [`Tick`](HyperLook/stacks/misc/Clocks.stack#L402), [`OnOpen`](HyperLook/stacks/misc/Clocks.stack#L407), [`OnClose`](HyperLook/stacks/misc/Clocks.stack#L414) |
| Button(#5) in Clocks.stack | [`Action`](HyperLook/stacks/misc/Clocks.stack#L445) |
| Button(#1) in Clocks.stack | [`Action`](HyperLook/stacks/misc/Clocks.stack#L466) |
| Button(#60) in HyperLookInfo.stack | [`Action`](HyperLook/stacks/misc/HyperLookInfo.stack#L68) |
| Button(#NextButton) in HyperLookInfo.stack | [`Action`](HyperLook/stacks/misc/HyperLookInfo.stack#L88) |
| Button(#PreviousButton) in HyperLookInfo.stack | [`Action`](HyperLook/stacks/misc/HyperLookInfo.stack#L112) |
| Button(#48) in HyperLookInfo.stack | [`Action`](HyperLook/stacks/misc/HyperLookInfo.stack#L137) |
| Button(RoundClock) in HyperLookInfo.stack | [`Path`](HyperLook/stacks/misc/HyperLookInfo.stack#L1589), [`StrokeWidth`](HyperLook/stacks/misc/HyperLookInfo.stack#L1594), [`ArmLen`](HyperLook/stacks/misc/HyperLookInfo.stack#L1598), [`Draw`](HyperLook/stacks/misc/HyperLookInfo.stack#L1602), [`Tick`](HyperLook/stacks/misc/HyperLookInfo.stack#L1629), [`OnOpen`](HyperLook/stacks/misc/HyperLookInfo.stack#L1635), [`OnClose`](HyperLook/stacks/misc/HyperLookInfo.stack#L1641), [`OnMouse`](HyperLook/stacks/misc/HyperLookInfo.stack#L1646) |
| Button(#132) in HyperLookInfo.stack | [`Action`](HyperLook/stacks/misc/HyperLookInfo.stack#L2483) |
| Button(#131) in HyperLookInfo.stack | [`Action`](HyperLook/stacks/misc/HyperLookInfo.stack#L2526) |
| Button(#130) in HyperLookInfo.stack | [`Action`](HyperLook/stacks/misc/HyperLookInfo.stack#L2566) |
| Button(#65) in HyperLookInfo.stack | [`Action`](HyperLook/stacks/misc/HyperLookInfo.stack#L2606) |
| Button(#128) in HyperLookInfo.stack | [`Action`](HyperLook/stacks/misc/HyperLookInfo.stack#L2671) |
| Button(#127) in HyperLookInfo.stack | [`Action`](HyperLook/stacks/misc/HyperLookInfo.stack#L2711) |
| Button(#126) in HyperLookInfo.stack | [`Action`](HyperLook/stacks/misc/HyperLookInfo.stack#L2751) |
| Button(#123) in HyperLookInfo.stack | [`Action`](HyperLook/stacks/misc/HyperLookInfo.stack#L2791) |
| Button(#124) in HyperLookInfo.stack | [`Action`](HyperLook/stacks/misc/HyperLookInfo.stack#L2837) |
| Button(#125) in HyperLookInfo.stack | [`Action`](HyperLook/stacks/misc/HyperLookInfo.stack#L2877) |
| Field(CardNr) in Notepad.stack | [`OnCard`](HyperLook/stacks/misc/Notepad.stack#L37) |
| Button(NextButton) in Notepad.stack | [`Action`](HyperLook/stacks/misc/Notepad.stack#L72) |
| Button(PreviousButton) in Notepad.stack | [`Action`](HyperLook/stacks/misc/Notepad.stack#L98) |
| Card(#9) in Notepad.stack | [`Clear`](HyperLook/stacks/misc/Notepad.stack#L170) |
| Button(#6) in Notepad.stack | [`Action`](HyperLook/stacks/misc/Notepad.stack#L183) |
| Button(#17) in Notepad.stack | [`Action`](HyperLook/stacks/misc/Notepad.stack#L206) |
| Button(#10) in Notepad.stack | [`Action`](HyperLook/stacks/misc/Notepad.stack#L227) |
| Button(#11) in Notepad.stack | [`Action`](HyperLook/stacks/misc/Notepad.stack#L250) |
| Button(#15) in Notepad.stack | [`Action`](HyperLook/stacks/misc/Notepad.stack#L273) |
| Button(#IconifyButton) in PrinterQueue.stack | [`Action`](HyperLook/stacks/misc/PrinterQueue.stack#L35), [`OnMouse`](HyperLook/stacks/misc/PrinterQueue.stack#L39) |
| Button(#3) in PrinterQueue.stack | [`Action`](HyperLook/stacks/misc/PrinterQueue.stack#L116) |
| Button(#4) in PrinterQueue.stack | [`OnClose`](HyperLook/stacks/misc/PrinterQueue.stack#L142), [`OnOpen`](HyperLook/stacks/misc/PrinterQueue.stack#L149), [`Action`](HyperLook/stacks/misc/PrinterQueue.stack#L153) |
| Button(#6) in PrinterQueue.stack | [`Action`](HyperLook/stacks/misc/PrinterQueue.stack#L179) |
| Field(Time) in PrinterQueue.stack | [`OnOpen`](HyperLook/stacks/misc/PrinterQueue.stack#L224), [`Reset`](HyperLook/stacks/misc/PrinterQueue.stack#L225) |
| PullDown(Printers) in PrinterQueue.stack | [`Action`](HyperLook/stacks/misc/PrinterQueue.stack#L250) |
| Field(printer) in PrinterQueue.stack | [`SetValue`](HyperLook/stacks/misc/PrinterQueue.stack#L299), [`Action`](HyperLook/stacks/misc/PrinterQueue.stack#L303) |
| Button(#2) in PrinterQueue.stack | [`Action`](HyperLook/stacks/misc/PrinterQueue.stack#L329) |
| List(q) in PrinterQueue.stack | [`Cmd`](HyperLook/stacks/misc/PrinterQueue.stack#L358), [`RmCmd`](HyperLook/stacks/misc/PrinterQueue.stack#L361), [`theQ`](HyperLook/stacks/misc/PrinterQueue.stack#L365), [`Reset`](HyperLook/stacks/misc/PrinterQueue.stack#L371), [`Remove`](HyperLook/stacks/misc/PrinterQueue.stack#L387), [`OnOpen`](HyperLook/stacks/misc/PrinterQueue.stack#L398) |
| Button(#NextButton) in TuringInfo.stack | [`Action`](HyperLook/stacks/misc/TuringInfo.stack#L45) |
| Button(#PreviousButton) in TuringInfo.stack | [`Action`](HyperLook/stacks/misc/TuringInfo.stack#L69) |
| Button(#59) in TuringInfo.stack | [`Action`](HyperLook/stacks/misc/TuringInfo.stack#L94) |
| Button(#1) in TuringInfo.stack | [`Action`](HyperLook/stacks/misc/TuringInfo.stack#L133) |
| Button(#38) in TuringInfo.stack | [`Action`](HyperLook/stacks/misc/TuringInfo.stack#L209) |
| Button(#73) in TuringInfo.stack | [`OnMouse`](HyperLook/stacks/misc/TuringInfo.stack#L883) |
| Button(#7) in TuringInfo.stack | [`OnMouse`](HyperLook/stacks/misc/TuringInfo.stack#L912) |
| Button(MovieField) in TuringInfo.stack | [`DrawImage`](HyperLook/stacks/misc/TuringInfo.stack#L1099), [`Draw`](HyperLook/stacks/misc/TuringInfo.stack#L1108), [`Tick`](HyperLook/stacks/misc/TuringInfo.stack#L1110), [`SetSpeed`](HyperLook/stacks/misc/TuringInfo.stack#L1115), [`OnOpen`](HyperLook/stacks/misc/TuringInfo.stack#L1124), [`OnClose`](HyperLook/stacks/misc/TuringInfo.stack#L1134) |
| Button(IconifyButton) in UserRequest.stack | [`Action`](HyperLook/stacks/misc/UserRequest.stack#L63), [`OnMouse`](HyperLook/stacks/misc/UserRequest.stack#L67) |
| Button(#Done) in UserRequest.stack | [`Action`](HyperLook/stacks/misc/UserRequest.stack#L109) |
| Text(#6) in UserRequest.stack | [`OnOpen`](HyperLook/stacks/misc/UserRequest.stack#L161) |
| Button(#1) in UserRequest.stack | [`Action`](HyperLook/stacks/misc/UserRequest.stack#L192) |
| Field(Name) in UserRequest.stack | [`OnOpen`](HyperLook/stacks/misc/UserRequest.stack#L366) |
| Button(#10) in UserRequest.stack | [`getValue`](HyperLook/stacks/misc/UserRequest.stack#L501), [`Action`](HyperLook/stacks/misc/UserRequest.stack#L505) |
| Stack(Clipboard) in Clipboard.stack | [`TextDrawProc`](HyperLook/stacks/system/Clipboard.stack#L55), [`ImageDrawProc`](HyperLook/stacks/system/Clipboard.stack#L62), [`DrawingDrawProc`](HyperLook/stacks/system/Clipboard.stack#L70), [`HLObjectDrawProc`](HyperLook/stacks/system/Clipboard.stack#L78), [`HLObjectGroupDrawProc`](HyperLook/stacks/system/Clipboard.stack#L100), [`HLObjectPropsDrawProc`](HyperLook/stacks/system/Clipboard.stack#L113), [`Type2Msg`](HyperLook/stacks/system/Clipboard.stack#L129), [`PutText`](HyperLook/stacks/system/Clipboard.stack#L137), [`PutImage`](HyperLook/stacks/system/Clipboard.stack#L147), [`PutDrawing`](HyperLook/stacks/system/Clipboard.stack#L153), [`PutHLObject`](HyperLook/stacks/system/Clipboard.stack#L159), [`PutAny`](HyperLook/stacks/system/Clipboard.stack#L165), [`PutHLObjectGroup`](HyperLook/stacks/system/Clipboard.stack#L171), [`PutHLObjectProps`](HyperLook/stacks/system/Clipboard.stack#L177), [`CheckShelfData`](HyperLook/stacks/system/Clipboard.stack#L183), [`MatchType`](HyperLook/stacks/system/Clipboard.stack#L211), [`Get`](HyperLook/stacks/system/Clipboard.stack#L215), [`GoHomeCard`](HyperLook/stacks/system/Clipboard.stack#L241), [`GoNextCard`](HyperLook/stacks/system/Clipboard.stack#L245), [`GoPreviousCard`](HyperLook/stacks/system/Clipboard.stack#L249), [`GoLastCard`](HyperLook/stacks/system/Clipboard.stack#L253), [`GotoCard`](HyperLook/stacks/system/Clipboard.stack#L257), [`OnOpen`](HyperLook/stacks/system/Clipboard.stack#L263), [`OnClose`](HyperLook/stacks/system/Clipboard.stack#L271) |
| Button(CCanvas) in Clipboard.stack | [`SetClipboard`](HyperLook/stacks/system/Clipboard.stack#L336), [`Draw`](HyperLook/stacks/system/Clipboard.stack#L351), [`OnMiddle`](HyperLook/stacks/system/Clipboard.stack#L381), [`GoHome`](HyperLook/stacks/system/Clipboard.stack#L388), [`GoNext`](HyperLook/stacks/system/Clipboard.stack#L397), [`GoPrev`](HyperLook/stacks/system/Clipboard.stack#L402), [`GoLast`](HyperLook/stacks/system/Clipboard.stack#L409), [`GoCard`](HyperLook/stacks/system/Clipboard.stack#L415), [`OnMouse`](HyperLook/stacks/system/Clipboard.stack#L423) |
| Button(IconifyButton) in Clipboard.stack | [`Action`](HyperLook/stacks/system/Clipboard.stack#L443), [`OnMouse`](HyperLook/stacks/system/Clipboard.stack#L447) |
| Button(LeftResizeButton) in Clipboard.stack | [`OnMouse`](HyperLook/stacks/system/Clipboard.stack#L490) |
| Button(RightResizeButton) in Clipboard.stack | [`OnMouse`](HyperLook/stacks/system/Clipboard.stack#L513) |
| Button(TitleButton) in Clipboard.stack | [`OnMouse`](HyperLook/stacks/system/Clipboard.stack#L537) |
| Stack(ColorPallet) in ColorPallet.stack | [`SelectColor`](HyperLook/stacks/system/ColorPallet.stack#L30), [`Action`](HyperLook/stacks/system/ColorPallet.stack#L40), [`OnClose`](HyperLook/stacks/system/ColorPallet.stack#L52) |
| Button(cols) in ColorPallet.stack | [`VAL`](HyperLook/stacks/system/ColorPallet.stack#L99), [`CellXY`](HyperLook/stacks/system/ColorPallet.stack#L105), [`DrawCell`](HyperLook/stacks/system/ColorPallet.stack#L110), [`DrawSel`](HyperLook/stacks/system/ColorPallet.stack#L118), [`Draw`](HyperLook/stacks/system/ColorPallet.stack#L125), [`reDraw`](HyperLook/stacks/system/ColorPallet.stack#L135), [`OnMouse`](HyperLook/stacks/system/ColorPallet.stack#L143) |
| Slider(r) in ColorPallet.stack | [`ConvertValue`](HyperLook/stacks/system/ColorPallet.stack#L167) |
| Slider(b) in ColorPallet.stack | [`ConvertValue`](HyperLook/stacks/system/ColorPallet.stack#L192) |
| Slider(g) in ColorPallet.stack | [`ConvertValue`](HyperLook/stacks/system/ColorPallet.stack#L217) |
| Button(IconifyButton) in ColorPallet.stack | [`Action`](HyperLook/stacks/system/ColorPallet.stack#L244), [`OnMouse`](HyperLook/stacks/system/ColorPallet.stack#L248) |
| Stack(Confirm) in Confirm.stack | [`InitResponse`](HyperLook/stacks/system/Confirm.stack#L34), [`Init`](HyperLook/stacks/system/Confirm.stack#L42), [`Respond`](HyperLook/stacks/system/Confirm.stack#L46), [`Yes`](HyperLook/stacks/system/Confirm.stack#L56), [`No`](HyperLook/stacks/system/Confirm.stack#L61), [`OnClose`](HyperLook/stacks/system/Confirm.stack#L66) |
| Button(#1) in Confirm.stack | [`Action`](HyperLook/stacks/system/Confirm.stack#L131) |
| Button(#2) in Confirm.stack | [`Action`](HyperLook/stacks/system/Confirm.stack#L149) |
| script DocBrowser.script | [`MyPrinterCmd`](HyperLook/stacks/system/DocBrowser.script#L20), [`OnOpen`](HyperLook/stacks/system/DocBrowser.script#L24), [`DocumentClassMethod`](HyperLook/stacks/system/DocBrowser.script#L29), [`QuickFindClass`](HyperLook/stacks/system/DocBrowser.script#L38), [`FindClass`](HyperLook/stacks/system/DocBrowser.script#L48), [`UniqueSort`](HyperLook/stacks/system/DocBrowser.script#L52), [`DocClasses`](HyperLook/stacks/system/DocBrowser.script#L57), [`GotoClass`](HyperLook/stacks/system/DocBrowser.script#L69), [`IndentStr`](HyperLook/stacks/system/DocBrowser.script#L113), [`DocumentMethod`](HyperLook/stacks/system/DocBrowser.script#L118), [`DocumentMethodString`](HyperLook/stacks/system/DocBrowser.script#L119), [`DocumentVariable`](HyperLook/stacks/system/DocBrowser.script#L136), [`DocumentVariableString`](HyperLook/stacks/system/DocBrowser.script#L137), [`DocumentClassString`](HyperLook/stacks/system/DocBrowser.script#L161), [`CurrentSubClasses`](HyperLook/stacks/system/DocBrowser.script#L181), [`CurrentSubClasses2`](HyperLook/stacks/system/DocBrowser.script#L182), [`PrintAll`](HyperLook/stacks/system/DocBrowser.script#L188), [`PrintAllSub`](HyperLook/stacks/system/DocBrowser.script#L189), [`PrintClass`](HyperLook/stacks/system/DocBrowser.script#L206), [`PrintClassSub`](HyperLook/stacks/system/DocBrowser.script#L207) |
| Field(StackName) in DocBrowser.stack | [`OnStack`](HyperLook/stacks/system/DocBrowser.stack#L35), [`OnOpen`](HyperLook/stacks/system/DocBrowser.stack#L39) |
| Button(#IconifyButton) in DocBrowser.stack | [`Action`](HyperLook/stacks/system/DocBrowser.stack#L66), [`OnMouse`](HyperLook/stacks/system/DocBrowser.stack#L70) |
| Field(CurrentClassName) in DocBrowser.stack | [`Action`](HyperLook/stacks/system/DocBrowser.stack#L143) |
| PullDown(CurrentSuperClassNames) in DocBrowser.stack | [`Action`](HyperLook/stacks/system/DocBrowser.stack#L173), [`SetValue`](HyperLook/stacks/system/DocBrowser.stack#L177) |
| PullDown(CurrentSubClassNames) in DocBrowser.stack | [`Action`](HyperLook/stacks/system/DocBrowser.stack#L206), [`SetValue`](HyperLook/stacks/system/DocBrowser.stack#L210) |
| List(CurrentVariableNames) in DocBrowser.stack | [`Action`](HyperLook/stacks/system/DocBrowser.stack#L245), [`MaybeDocument`](HyperLook/stacks/system/DocBrowser.stack#L253) |
| Button(Inherited) in DocBrowser.stack | [`Action`](HyperLook/stacks/system/DocBrowser.stack#L323) |
| List(CurrentMethodNames) in DocBrowser.stack | [`Action`](HyperLook/stacks/system/DocBrowser.stack#L346), [`MaybeDocument`](HyperLook/stacks/system/DocBrowser.stack#L354) |
| Button(#8) in DocBrowser.stack | [`OnMouse`](HyperLook/stacks/system/DocBrowser.stack#L415) |
| Button(#6) in DocBrowser.stack | [`OnMouse`](HyperLook/stacks/system/DocBrowser.stack#L438) |
| Button(#7) in DocBrowser.stack | [`Action`](HyperLook/stacks/system/DocBrowser.stack#L553) |
| Button(#1) in DocBrowser.stack | [`Action`](HyperLook/stacks/system/DocBrowser.stack#L578) |
| Button(ResizeNW) in DocBrowser.stack | [`OnMouse`](HyperLook/stacks/system/DocBrowser.stack#L603) |
| Button(ResizeNE) in DocBrowser.stack | [`OnMouse`](HyperLook/stacks/system/DocBrowser.stack#L626) |
| Stack(ExitHyperLook) in ExitHyperLook.stack | [`GotoNextStack`](HyperLook/stacks/system/ExitHyperLook.stack#L35), [`Init`](HyperLook/stacks/system/ExitHyperLook.stack#L47), [`SaveCurrent`](HyperLook/stacks/system/ExitHyperLook.stack#L68), [`DontSaveCurrent`](HyperLook/stacks/system/ExitHyperLook.stack#L76) |
| Field(status) in ExitHyperLook.stack | [`OnOpen`](HyperLook/stacks/system/ExitHyperLook.stack#L109) |
| Button(#1) in ExitHyperLook.stack | [`Action`](HyperLook/stacks/system/ExitHyperLook.stack#L144) |
| Button(#2) in ExitHyperLook.stack | [`Action`](HyperLook/stacks/system/ExitHyperLook.stack#L162) |
| Button(#11) in ExitHyperLook.stack | [`Action`](HyperLook/stacks/system/ExitHyperLook.stack#L180) |
| Button(#9) in ExitHyperLook.stack | [`Action`](HyperLook/stacks/system/ExitHyperLook.stack#L254) |
| Button(#10) in ExitHyperLook.stack | [`Action`](HyperLook/stacks/system/ExitHyperLook.stack#L272) |
| Stack(Help) in Help.stack | [`Init`](HyperLook/stacks/system/Help.stack#L24), [`OnOpen`](HyperLook/stacks/system/Help.stack#L30) |
| Button(#2) in Help.stack | [`Action`](HyperLook/stacks/system/Help.stack#L71) |
| Button(#3) in Help.stack | [`Action`](HyperLook/stacks/system/Help.stack#L128) |
| Button(Pict) in Help.stack | [`Grab`](HyperLook/stacks/system/Help.stack#L158), [`Draw`](HyperLook/stacks/system/Help.stack#L169), [`OnMouse`](HyperLook/stacks/system/Help.stack#L185) |
| Stack(HyperDraw) in HyperDraw.stack | [`DrawingFile`](HyperLook/stacks/system/HyperDraw.stack#L28), [`SetValue`](HyperLook/stacks/system/HyperDraw.stack#L33), [`CloseStack`](HyperLook/stacks/system/HyperDraw.stack#L37), [`CloseDrawing`](HyperLook/stacks/system/HyperDraw.stack#L41) |
| Button(RightResizeButton) in HyperDraw.stack | [`OnMouse`](HyperLook/stacks/system/HyperDraw.stack#L78) |
| Button(LeftResizeButton) in HyperDraw.stack | [`OnMouse`](HyperLook/stacks/system/HyperDraw.stack#L101) |
| Button(#8) in HyperDraw.stack | [`OnMouse`](HyperLook/stacks/system/HyperDraw.stack#L124) |
| Button(#6) in HyperDraw.stack | [`OnMouse`](HyperLook/stacks/system/HyperDraw.stack#L147) |
| Button(TitleButton) in HyperDraw.stack | [`OnMouse`](HyperLook/stacks/system/HyperDraw.stack#L171) |
| Button(IconifyButton) in HyperDraw.stack | [`Action`](HyperLook/stacks/system/HyperDraw.stack#L194), [`OnMouse`](HyperLook/stacks/system/HyperDraw.stack#L198) |
| Stack(Input) in Input.stack | [`InitResponse`](HyperLook/stacks/system/Input.stack#L36), [`Init`](HyperLook/stacks/system/Input.stack#L45), [`Respond`](HyperLook/stacks/system/Input.stack#L49), [`Cancel`](HyperLook/stacks/system/Input.stack#L59), [`Apply`](HyperLook/stacks/system/Input.stack#L64), [`OnClose`](HyperLook/stacks/system/Input.stack#L71) |
| Field(Value) in Input.stack | [`Action`](HyperLook/stacks/system/Input.stack#L109) |
| Button(Apply) in Input.stack | [`Action`](HyperLook/stacks/system/Input.stack#L135) |
| Button(Cancel) in Input.stack | [`Action`](HyperLook/stacks/system/Input.stack#L153) |
| Stack(Introduction) in Introduction.stack | [`OnClose`](HyperLook/stacks/system/Introduction.stack#L33) |
| Button(#1) in Introduction.stack | [`Action`](HyperLook/stacks/system/Introduction.stack#L70) |
| Text(StaticText) in Introduction.stack | [`OnOpen`](HyperLook/stacks/system/Introduction.stack#L145) |
| Text(#3) in Introduction.stack | [`OnOpen`](HyperLook/stacks/system/Introduction.stack#L189) |
| Text(#7) in Introduction.stack | [`OnOpen`](HyperLook/stacks/system/Introduction.stack#L231) |
| Button(#Done) in Introduction.stack | [`Action`](HyperLook/stacks/system/Introduction.stack#L271) |
| Button(#2) in Introduction.stack | [`Action`](HyperLook/stacks/system/Introduction.stack#L289) |
| Button(#8) in Introduction.stack | [`Action`](HyperLook/stacks/system/Introduction.stack#L310) |
| Button(#4) in Introduction.stack | [`Action`](HyperLook/stacks/system/Introduction.stack#L332) |
| Stack(Message) in Message.stack | [`Init`](HyperLook/stacks/system/Message.stack#L22), [`OnOpen`](HyperLook/stacks/system/Message.stack#L27) |
| Button(#2) in Message.stack | [`Action`](HyperLook/stacks/system/Message.stack#L88) |
| Stack(OpenDir) in OpenDir.stack | [`InitResponse`](HyperLook/stacks/system/OpenDir.stack#L56), [`Init`](HyperLook/stacks/system/OpenDir.stack#L75), [`Cancel`](HyperLook/stacks/system/OpenDir.stack#L79), [`SelectFileName`](HyperLook/stacks/system/OpenDir.stack#L90), [`ChangeDir`](HyperLook/stacks/system/OpenDir.stack#L117), [`OpenFileName`](HyperLook/stacks/system/OpenDir.stack#L145), [`OnClose`](HyperLook/stacks/system/OpenDir.stack#L159) |
| List(Dirs) in OpenDir.stack | [`Action`](HyperLook/stacks/system/OpenDir.stack#L200), [`Action2`](HyperLook/stacks/system/OpenDir.stack#L204), [`NearSelect`](HyperLook/stacks/system/OpenDir.stack#L208) |
| Field(File) in OpenDir.stack | [`OnAscii`](HyperLook/stacks/system/OpenDir.stack#L243), [`Action`](HyperLook/stacks/system/OpenDir.stack#L253), [`SetValue`](HyperLook/stacks/system/OpenDir.stack#L257), [`ExpandFile`](HyperLook/stacks/system/OpenDir.stack#L266), [`SelectUp`](HyperLook/stacks/system/OpenDir.stack#L279), [`SelectDown`](HyperLook/stacks/system/OpenDir.stack#L280) |
| PullDown(dirs) in OpenDir.stack | [`Action`](HyperLook/stacks/system/OpenDir.stack#L308), [`OnOpen`](HyperLook/stacks/system/OpenDir.stack#L313) |
| Field(Dir) in OpenDir.stack | [`Remember`](HyperLook/stacks/system/OpenDir.stack#L339) |
| Button(Cancel) in OpenDir.stack | [`Action`](HyperLook/stacks/system/OpenDir.stack#L442) |
| Button(#1) in OpenDir.stack | [`Action`](HyperLook/stacks/system/OpenDir.stack#L462) |
| Button(#2) in OpenDir.stack | [`TheFileName`](HyperLook/stacks/system/OpenDir.stack#L484), [`Action`](HyperLook/stacks/system/OpenDir.stack#L499) |
| Button(Open) in OpenDir.stack | [`TheFileName`](HyperLook/stacks/system/OpenDir.stack#L521), [`Action`](HyperLook/stacks/system/OpenDir.stack#L536) |
| Stack(OpenFile) in OpenFile.stack | [`InitResponse`](HyperLook/stacks/system/OpenFile.stack#L52), [`Init`](HyperLook/stacks/system/OpenFile.stack#L77), [`Cancel`](HyperLook/stacks/system/OpenFile.stack#L81), [`ChangeDir`](HyperLook/stacks/system/OpenFile.stack#L92), [`OpenFileName`](HyperLook/stacks/system/OpenFile.stack#L120), [`OnClose`](HyperLook/stacks/system/OpenFile.stack#L168) |
| Button(Open) in OpenFile.stack | [`TheFileName`](HyperLook/stacks/system/OpenFile.stack#L208), [`Action`](HyperLook/stacks/system/OpenFile.stack#L223) |
| Button(Cancel) in OpenFile.stack | [`Action`](HyperLook/stacks/system/OpenFile.stack#L245) |
| List(Dirs) in OpenFile.stack | [`Action`](HyperLook/stacks/system/OpenFile.stack#L269), [`Action2`](HyperLook/stacks/system/OpenFile.stack#L273), [`NearSelect`](HyperLook/stacks/system/OpenFile.stack#L277) |
| Field(File) in OpenFile.stack | [`OnAscii`](HyperLook/stacks/system/OpenFile.stack#L313), [`Action`](HyperLook/stacks/system/OpenFile.stack#L323), [`SetValue`](HyperLook/stacks/system/OpenFile.stack#L327), [`ExpandFile`](HyperLook/stacks/system/OpenFile.stack#L336), [`SelectUp`](HyperLook/stacks/system/OpenFile.stack#L349), [`SelectDown`](HyperLook/stacks/system/OpenFile.stack#L350) |
| PullDown(dirs) in OpenFile.stack | [`Action`](HyperLook/stacks/system/OpenFile.stack#L376), [`OnOpen`](HyperLook/stacks/system/OpenFile.stack#L381) |
| Field(Dir) in OpenFile.stack | [`Remember`](HyperLook/stacks/system/OpenFile.stack#L408) |
| Button(#1) in OpenFile.stack | [`Action`](HyperLook/stacks/system/OpenFile.stack#L510) |
| Stack(OpenStack) in OpenStack.stack | [`Init`](HyperLook/stacks/system/OpenStack.stack#L30), [`OnOpen`](HyperLook/stacks/system/OpenStack.stack#L34) |
| Field(Message) in OpenStack.stack | [`OnOpen`](HyperLook/stacks/system/OpenStack.stack#L71) |
| Field(StackName) in OpenStack.stack | [`OnAscii`](HyperLook/stacks/system/OpenStack.stack#L105), [`Action`](HyperLook/stacks/system/OpenStack.stack#L120) |
| PullDown(StackList) in OpenStack.stack | [`OnOpen`](HyperLook/stacks/system/OpenStack.stack#L153), [`Action`](HyperLook/stacks/system/OpenStack.stack#L165) |
| Button(Open) in OpenStack.stack | [`Action`](HyperLook/stacks/system/OpenStack.stack#L218) |
| Button(Cancel) in OpenStack.stack | [`Action`](HyperLook/stacks/system/OpenStack.stack#L255) |
| Button(New) in OpenStack.stack | [`Action`](HyperLook/stacks/system/OpenStack.stack#L276) |
| Button(#2) in OpenStack.stack | [`Action`](HyperLook/stacks/system/OpenStack.stack#L316) |
| Stack(PostScriptError) in PostScriptError.stack | [`Init`](HyperLook/stacks/system/PostScriptError.stack#L36), [`OnOpen`](HyperLook/stacks/system/PostScriptError.stack#L49), [`Error`](HyperLook/stacks/system/PostScriptError.stack#L53), [`OnClose`](HyperLook/stacks/system/PostScriptError.stack#L57), [`ShowSenderScript`](HyperLook/stacks/system/PostScriptError.stack#L61), [`ShowTargetScript`](HyperLook/stacks/system/PostScriptError.stack#L67), [`ShowReceiverScript`](HyperLook/stacks/system/PostScriptError.stack#L73), [`ShowSenderInfo`](HyperLook/stacks/system/PostScriptError.stack#L79), [`ShowTargetInfo`](HyperLook/stacks/system/PostScriptError.stack#L85), [`ShowReceiverInfo`](HyperLook/stacks/system/PostScriptError.stack#L91), [`ShowDocumentation`](HyperLook/stacks/system/PostScriptError.stack#L97) |
| Button(#3) in PostScriptError.stack | [`Action`](HyperLook/stacks/system/PostScriptError.stack#L197), [`OnOpen`](HyperLook/stacks/system/PostScriptError.stack#L201) |
| Button(Done) in PostScriptError.stack | [`Action`](HyperLook/stacks/system/PostScriptError.stack#L221) |
| Button(#11) in PostScriptError.stack | [`Action`](HyperLook/stacks/system/PostScriptError.stack#L439), [`OnOpen`](HyperLook/stacks/system/PostScriptError.stack#L442) |
| Button(#12) in PostScriptError.stack | [`Action`](HyperLook/stacks/system/PostScriptError.stack#L460), [`OnOpen`](HyperLook/stacks/system/PostScriptError.stack#L463) |
| Button(#13) in PostScriptError.stack | [`Action`](HyperLook/stacks/system/PostScriptError.stack#L482), [`OnOpen`](HyperLook/stacks/system/PostScriptError.stack#L485) |
| Button(#14) in PostScriptError.stack | [`Action`](HyperLook/stacks/system/PostScriptError.stack#L503), [`OnOpen`](HyperLook/stacks/system/PostScriptError.stack#L506) |
| Button(#15) in PostScriptError.stack | [`Action`](HyperLook/stacks/system/PostScriptError.stack#L524), [`OnOpen`](HyperLook/stacks/system/PostScriptError.stack#L527) |
| Button(#16) in PostScriptError.stack | [`Action`](HyperLook/stacks/system/PostScriptError.stack#L545), [`OnOpen`](HyperLook/stacks/system/PostScriptError.stack#L548) |
| Button(#19) in PostScriptError.stack | [`Action`](HyperLook/stacks/system/PostScriptError.stack#L567) |
| Stack(ResourceMgr) in ResourceMgr.stack | [`ResourceDirsChange`](HyperLook/stacks/system/ResourceMgr.stack#L51), [`GetFiles`](HyperLook/stacks/system/ResourceMgr.stack#L58), [`AddDir`](HyperLook/stacks/system/ResourceMgr.stack#L75), [`AddSubResource`](HyperLook/stacks/system/ResourceMgr.stack#L94), [`tOpenStack`](HyperLook/stacks/system/ResourceMgr.stack#L98), [`OpenStack`](HyperLook/stacks/system/ResourceMgr.stack#L103), [`OpenDrawing`](HyperLook/stacks/system/ResourceMgr.stack#L122), [`FileIsDir?`](HyperLook/stacks/system/ResourceMgr.stack#L142), [`FileIsStack?`](HyperLook/stacks/system/ResourceMgr.stack#L146), [`FileIsDrawing?`](HyperLook/stacks/system/ResourceMgr.stack#L155), [`IdentifyFile`](HyperLook/stacks/system/ResourceMgr.stack#L164), [`ProcessFile`](HyperLook/stacks/system/ResourceMgr.stack#L184), [`Done`](HyperLook/stacks/system/ResourceMgr.stack#L198) |
| Button(Done) in ResourceMgr.stack | [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L213) |
| List(UserResourceField) in ResourceMgr.stack | [`OnOpen`](HyperLook/stacks/system/ResourceMgr.stack#L292), [`DelDir`](HyperLook/stacks/system/ResourceMgr.stack#L296), [`ResourceDirsChange`](HyperLook/stacks/system/ResourceMgr.stack#L301), [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L306) |
| Button(#21) in ResourceMgr.stack | [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L365) |
| Button(Apply) in ResourceMgr.stack | [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L385) |
| Button(#4) in ResourceMgr.stack | [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L432), [`SelectedDir`](HyperLook/stacks/system/ResourceMgr.stack#L436) |
| List(UserFiles) in ResourceMgr.stack | [`Action2`](HyperLook/stacks/system/ResourceMgr.stack#L459), [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L464), [`SetValue`](HyperLook/stacks/system/ResourceMgr.stack#L469), [`CheckConflicts`](HyperLook/stacks/system/ResourceMgr.stack#L474) |
| Button(#5) in ResourceMgr.stack | [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L505) |
| Button(#1) in ResourceMgr.stack | [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L527), [`OnMouse`](HyperLook/stacks/system/ResourceMgr.stack#L531) |
| List(SystemResourceField) in ResourceMgr.stack | [`OnOpen`](HyperLook/stacks/system/ResourceMgr.stack#L583), [`ResourceDirsChange`](HyperLook/stacks/system/ResourceMgr.stack#L589), [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L593) |
| Button(#26) in ResourceMgr.stack | [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L654) |
| List(OtherFiles) in ResourceMgr.stack | [`Action2`](HyperLook/stacks/system/ResourceMgr.stack#L700), [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L705), [`SetValue`](HyperLook/stacks/system/ResourceMgr.stack#L710), [`CheckConflicts`](HyperLook/stacks/system/ResourceMgr.stack#L715) |
| Button(#7) in ResourceMgr.stack | [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L747) |
| List(Conflicts) in ResourceMgr.stack | [`Action2`](HyperLook/stacks/system/ResourceMgr.stack#L784), [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L789) |
| Button(IconifyButton) in ResourceMgr.stack | [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L817), [`OnMouse`](HyperLook/stacks/system/ResourceMgr.stack#L821) |
| Field(ResFile) in ResourceMgr.stack | [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L898), [`Done`](HyperLook/stacks/system/ResourceMgr.stack#L908), [`DoSearch`](HyperLook/stacks/system/ResourceMgr.stack#L912), [`CheckConflicts`](HyperLook/stacks/system/ResourceMgr.stack#L917), [`GetFiles`](HyperLook/stacks/system/ResourceMgr.stack#L954) |
| Field(Used) in ResourceMgr.stack | [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L1021), [`Done`](HyperLook/stacks/system/ResourceMgr.stack#L1030), [`DoSearch`](HyperLook/stacks/system/ResourceMgr.stack#L1034) |
| Button(#10) in ResourceMgr.stack | [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L1061) |
| Button(#16) in ResourceMgr.stack | [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L1130) |
| Button(#17) in ResourceMgr.stack | [`Action`](HyperLook/stacks/system/ResourceMgr.stack#L1148) |
| Stack(SaveFile) in SaveFile.stack | [`InitResponse`](HyperLook/stacks/system/SaveFile.stack#L50), [`Init`](HyperLook/stacks/system/SaveFile.stack#L74), [`Cancel`](HyperLook/stacks/system/SaveFile.stack#L78), [`ChangeDir`](HyperLook/stacks/system/SaveFile.stack#L89), [`OpenFileName`](HyperLook/stacks/system/SaveFile.stack#L117), [`OnClose`](HyperLook/stacks/system/SaveFile.stack#L166) |
| Button(Save) in SaveFile.stack | [`TheFileName`](HyperLook/stacks/system/SaveFile.stack#L205), [`Action`](HyperLook/stacks/system/SaveFile.stack#L220) |
| Button(Cancel) in SaveFile.stack | [`Action`](HyperLook/stacks/system/SaveFile.stack#L242) |
| List(Dirs) in SaveFile.stack | [`Action`](HyperLook/stacks/system/SaveFile.stack#L266), [`Action2`](HyperLook/stacks/system/SaveFile.stack#L270), [`NearSelect`](HyperLook/stacks/system/SaveFile.stack#L274) |
| Field(File) in SaveFile.stack | [`OnAscii`](HyperLook/stacks/system/SaveFile.stack#L315), [`Action`](HyperLook/stacks/system/SaveFile.stack#L325), [`SetValue`](HyperLook/stacks/system/SaveFile.stack#L329), [`ExpandFile`](HyperLook/stacks/system/SaveFile.stack#L338), [`SelectUp`](HyperLook/stacks/system/SaveFile.stack#L351), [`SelectDown`](HyperLook/stacks/system/SaveFile.stack#L352) |
| PullDown(dirs) in SaveFile.stack | [`Action`](HyperLook/stacks/system/SaveFile.stack#L378), [`OnOpen`](HyperLook/stacks/system/SaveFile.stack#L383) |
| Field(Dir) in SaveFile.stack | [`Remember`](HyperLook/stacks/system/SaveFile.stack#L409) |
| Button(#1) in SaveFile.stack | [`Action`](HyperLook/stacks/system/SaveFile.stack#L510) |
| Stack(SaveStack) in SaveStack.stack | [`Init`](HyperLook/stacks/system/SaveStack.stack#L28), [`SaveStackNow`](HyperLook/stacks/system/SaveStack.stack#L40), [`OnClose`](HyperLook/stacks/system/SaveStack.stack#L59) |
| Button(Cancel) in SaveStack.stack | [`Action`](HyperLook/stacks/system/SaveStack.stack#L96) |
| Button(Save) in SaveStack.stack | [`Action`](HyperLook/stacks/system/SaveStack.stack#L116) |
| Field(StackName) in SaveStack.stack | [`OnAscii`](HyperLook/stacks/system/SaveStack.stack#L166), [`Action`](HyperLook/stacks/system/SaveStack.stack#L173) |
| PullDown(dirs) in SaveStack.stack | [`Action`](HyperLook/stacks/system/SaveStack.stack#L256), [`OnOpen`](HyperLook/stacks/system/SaveStack.stack#L260) |
| Stack(StackMgr) in StackMgr.stack | [`TrashChange`](HyperLook/stacks/system/StackMgr.stack#L28), [`StackDictChange`](HyperLook/stacks/system/StackMgr.stack#L29) |
| Button(#IconifyButton) in StackMgr.stack | [`Action`](HyperLook/stacks/system/StackMgr.stack#L38), [`OnMouse`](HyperLook/stacks/system/StackMgr.stack#L42) |
| Button(#1) in StackMgr.stack | [`Action`](HyperLook/stacks/system/StackMgr.stack#L115) |
| List(Stacks) in StackMgr.stack | [`OnOpen`](HyperLook/stacks/system/StackMgr.stack#L136) |
| List(Trash) in StackMgr.stack | [`OnOpen`](HyperLook/stacks/system/StackMgr.stack#L179), [`ZapSelected`](HyperLook/stacks/system/StackMgr.stack#L197) |
| Button(#7) in StackMgr.stack | [`Action`](HyperLook/stacks/system/StackMgr.stack#L279) |
| Stack(SystemProps) in SystemProps.stack | [`Props`](HyperLook/stacks/system/SystemProps.stack#L39), [`Changed?`](HyperLook/stacks/system/SystemProps.stack#L45), [`AskUser`](HyperLook/stacks/system/SystemProps.stack#L53), [`ReallyReset`](HyperLook/stacks/system/SystemProps.stack#L60), [`Init`](HyperLook/stacks/system/SystemProps.stack#L66), [`Reset`](HyperLook/stacks/system/SystemProps.stack#L73), [`Check`](HyperLook/stacks/system/SystemProps.stack#L77), [`Apply`](HyperLook/stacks/system/SystemProps.stack#L81), [`Done`](HyperLook/stacks/system/SystemProps.stack#L89), [`CheckDelete`](HyperLook/stacks/system/SystemProps.stack#L93), [`ReplaceModal`](HyperLook/stacks/system/SystemProps.stack#L95), [`IconifyStack`](HyperLook/stacks/system/SystemProps.stack#L102), [`OnClose`](HyperLook/stacks/system/SystemProps.stack#L103) |
| Button(#11) in SystemProps.stack | [`Action`](HyperLook/stacks/system/SystemProps.stack#L158) |
| Button(#12) in SystemProps.stack | [`Action`](HyperLook/stacks/system/SystemProps.stack#L176) |
| Button(#13) in SystemProps.stack | [`Action`](HyperLook/stacks/system/SystemProps.stack#L194) |
| Text(FontList) in SystemProps.stack | [`CurrentValue`](HyperLook/stacks/system/SystemProps.stack#L239), [`Check`](HyperLook/stacks/system/SystemProps.stack#L250), [`ResetValue`](HyperLook/stacks/system/SystemProps.stack#L251), [`Apply`](HyperLook/stacks/system/SystemProps.stack#L252) |
| Field(Printer) in SystemProps.stack | [`CurrentValue`](HyperLook/stacks/system/SystemProps.stack#L326), [`Check`](HyperLook/stacks/system/SystemProps.stack#L327), [`ResetValue`](HyperLook/stacks/system/SystemProps.stack#L328), [`Apply`](HyperLook/stacks/system/SystemProps.stack#L329) |
| Slider(ScrollThresh) in SystemProps.stack | [`CurrentValue`](HyperLook/stacks/system/SystemProps.stack#L382), [`Check`](HyperLook/stacks/system/SystemProps.stack#L383), [`ResetValue`](HyperLook/stacks/system/SystemProps.stack#L384), [`Apply`](HyperLook/stacks/system/SystemProps.stack#L385), [`ConvertValue`](HyperLook/stacks/system/SystemProps.stack#L388) |
| Slider(ScrollDelay) in SystemProps.stack | [`CurrentValue`](HyperLook/stacks/system/SystemProps.stack#L433), [`Check`](HyperLook/stacks/system/SystemProps.stack#L434), [`ResetValue`](HyperLook/stacks/system/SystemProps.stack#L435), [`Apply`](HyperLook/stacks/system/SystemProps.stack#L436), [`ConvertValue`](HyperLook/stacks/system/SystemProps.stack#L439) |
| Button(Log) in SystemProps.stack | [`CurrentValue`](HyperLook/stacks/system/SystemProps.stack#L462), [`Check`](HyperLook/stacks/system/SystemProps.stack#L463), [`ResetValue`](HyperLook/stacks/system/SystemProps.stack#L464), [`Apply`](HyperLook/stacks/system/SystemProps.stack#L465) |
| Button(Errors) in SystemProps.stack | [`CurrentValue`](HyperLook/stacks/system/SystemProps.stack#L490), [`Check`](HyperLook/stacks/system/SystemProps.stack#L491), [`ResetValue`](HyperLook/stacks/system/SystemProps.stack#L492), [`Apply`](HyperLook/stacks/system/SystemProps.stack#L493) |
| Stack(SystemStatus) in SystemStatus.stack | [`Init`](HyperLook/stacks/system/SystemStatus.stack#L26) |
| Button(IconifyButton) in SystemStatus.stack | [`Action`](HyperLook/stacks/system/SystemStatus.stack#L69), [`OnMouse`](HyperLook/stacks/system/SystemStatus.stack#L73) |
| Field(status) in SystemStatus.stack | [`OnOpen`](HyperLook/stacks/system/SystemStatus.stack#L117) |
| Button(#1) in SystemStatus.stack | [`Action`](HyperLook/stacks/system/SystemStatus.stack#L170) |
| Field(StackName) in Untitled.stack | [`OnStack`](HyperLook/stacks/system/Untitled.stack#L30), [`OnOpen`](HyperLook/stacks/system/Untitled.stack#L34) |
| Button(#IconifyButton) in Untitled.stack | [`Action`](HyperLook/stacks/system/Untitled.stack#L61), [`OnMouse`](HyperLook/stacks/system/Untitled.stack#L65) |
| Button(#NextButton) in Untitled.stack | [`Action`](HyperLook/stacks/system/Untitled.stack#L135) |
| Button(#PreviousButton) in Untitled.stack | [`Action`](HyperLook/stacks/system/Untitled.stack#L162) |
| Field(CardNr) in Untitled.stack | [`OnCard`](HyperLook/stacks/system/Untitled.stack#L190), [`OnOpen`](HyperLook/stacks/system/Untitled.stack#L195) |
| Button(IconifyButton) in Warehouse.stack | [`Action`](HyperLook/stacks/system/Warehouse.stack#L47), [`OnMouse`](HyperLook/stacks/system/Warehouse.stack#L51) |
| Button(#5) in Warehouse.stack | [`Action`](HyperLook/stacks/system/Warehouse.stack#L94) |
| Button(#1) in Warehouse.stack | [`Action`](HyperLook/stacks/system/Warehouse.stack#L117) |
| Button(NextButton) in Warehouse.stack | [`Action`](HyperLook/stacks/system/Warehouse.stack#L176) |
| Button(PreviousButton) in Warehouse.stack | [`Action`](HyperLook/stacks/system/Warehouse.stack#L203) |
| Field(CardNr) in Warehouse.stack | [`OnCard`](HyperLook/stacks/system/Warehouse.stack#L415), [`OnOpen`](HyperLook/stacks/system/Warehouse.stack#L420) |
| Field(StackName) in Warehouse.stack | [`OnStack`](HyperLook/stacks/system/Warehouse.stack#L494), [`OnOpen`](HyperLook/stacks/system/Warehouse.stack#L498) |
| PullDown(FontPullDown) in Warehouse.stack | [`OnOpen`](HyperLook/stacks/system/Warehouse.stack#L555) |
| List(FontList) in Warehouse.stack | [`OnOpen`](HyperLook/stacks/system/Warehouse.stack#L578) |
| Stack(system) in system.stack | [`OnOpen`](HyperLook/stacks/system/system.stack#L34) |
| Button(#4) in system.stack | [`OnMouse`](HyperLook/stacks/system/system.stack#L77) |
| Button(Exit) in system.stack | [`Action`](HyperLook/stacks/system/system.stack#L128) |
| Button(Open) in system.stack | [`Action`](HyperLook/stacks/system/system.stack#L148) |
| Button(Draw) in system.stack | [`Action`](HyperLook/stacks/system/system.stack#L170) |
| PullDown(Tools) in system.stack | [`Action`](HyperLook/stacks/system/system.stack#L193) |
| Button(#1) in system.stack | [`Action`](HyperLook/stacks/system/system.stack#L226) |
| Stack(Audio) in Audio.stack | [`SoundNotFound`](SimCity/Stacks/Audio.stack#L55) |
| Field(StackName) in Audio.stack | [`OnStack`](SimCity/Stacks/Audio.stack#L76), [`OnOpen`](SimCity/Stacks/Audio.stack#L80) |
| Button(#IconifyButton) in Audio.stack | [`Action`](SimCity/Stacks/Audio.stack#L105), [`OnMouse`](SimCity/Stacks/Audio.stack#L109) |
| Button(Play) in Audio.stack | [`Action`](SimCity/Stacks/Audio.stack#L151) |
| Button(Stop) in Audio.stack | [`Action`](SimCity/Stacks/Audio.stack#L168) |
| Button(ShutUp) in Audio.stack | [`Action`](SimCity/Stacks/Audio.stack#L186) |
| Button(Open) in Audio.stack | [`Action`](SimCity/Stacks/Audio.stack#L205), [`PlayAudioFile`](SimCity/Stacks/Audio.stack#L210) |
| Field(SoundName) in Audio.stack | [`PlayThis`](SimCity/Stacks/Audio.stack#L371), [`PlayIt`](SimCity/Stacks/Audio.stack#L375), [`RepeatIt`](SimCity/Stacks/Audio.stack#L386), [`StopIt`](SimCity/Stacks/Audio.stack#L390), [`Action`](SimCity/Stacks/Audio.stack#L394), [`OnAscii`](SimCity/Stacks/Audio.stack#L398) |
| List(SoundMemory) in Audio.stack | [`RememberSound`](SimCity/Stacks/Audio.stack#L434), [`Action`](SimCity/Stacks/Audio.stack#L442), [`Action2`](SimCity/Stacks/Audio.stack#L446), [`OnAscii`](SimCity/Stacks/Audio.stack#L450) |
| Button(#8) in Audio.stack | [`OnMouse`](SimCity/Stacks/Audio.stack#L519) |
| Button(#6) in Audio.stack | [`OnMouse`](SimCity/Stacks/Audio.stack#L540) |
| Slider(PlayGain) in Audio.stack | [`SetValue`](SimCity/Stacks/Audio.stack#L645) |
| Slider(RecordGain) in Audio.stack | [`SetValue`](SimCity/Stacks/Audio.stack#L667) |
| Slider(MonitorGain) in Audio.stack | [`SetValue`](SimCity/Stacks/Audio.stack#L690) |
| PullDown(#19) in Audio.stack | [`Action`](SimCity/Stacks/Audio.stack#L712) |
| Stack(PieMenuProps) in PieMenuProps.stack | [`Props`](SimCity/Stacks/PieMenuProps.stack#L70), [`Changed?`](SimCity/Stacks/PieMenuProps.stack#L76), [`AskUser`](SimCity/Stacks/PieMenuProps.stack#L84), [`ReallyReset`](SimCity/Stacks/PieMenuProps.stack#L92), [`Init`](SimCity/Stacks/PieMenuProps.stack#L102), [`Done`](SimCity/Stacks/PieMenuProps.stack#L111), [`Reset`](SimCity/Stacks/PieMenuProps.stack#L115), [`Check`](SimCity/Stacks/PieMenuProps.stack#L119), [`Try`](SimCity/Stacks/PieMenuProps.stack#L123), [`Apply`](SimCity/Stacks/PieMenuProps.stack#L135), [`ReplaceModal`](SimCity/Stacks/PieMenuProps.stack#L158), [`CheckDelete`](SimCity/Stacks/PieMenuProps.stack#L165), [`OnClose`](SimCity/Stacks/PieMenuProps.stack#L173) |
| Text(Items) in PieMenuProps.stack | [`ResetValue`](SimCity/Stacks/PieMenuProps.stack#L227), [`CurrentValue`](SimCity/Stacks/PieMenuProps.stack#L228), [`Check`](SimCity/Stacks/PieMenuProps.stack#L229), [`Apply`](SimCity/Stacks/PieMenuProps.stack#L230) |
| PieMenu(#Preview) in PieMenuProps.stack | [`Action`](SimCity/Stacks/PieMenuProps.stack#L276) |
| Field(Angle) in PieMenuProps.stack | [`ResetValue`](SimCity/Stacks/PieMenuProps.stack#L318), [`CurrentValue`](SimCity/Stacks/PieMenuProps.stack#L319), [`Check`](SimCity/Stacks/PieMenuProps.stack#L320), [`Apply`](SimCity/Stacks/PieMenuProps.stack#L321) |
| Field(Images) in PieMenuProps.stack | [`ResetValue`](SimCity/Stacks/PieMenuProps.stack#L352), [`CurrentValue`](SimCity/Stacks/PieMenuProps.stack#L353), [`Check`](SimCity/Stacks/PieMenuProps.stack#L354), [`Apply`](SimCity/Stacks/PieMenuProps.stack#L355) |
| Button(Spiffy) in PieMenuProps.stack | [`ResetValue`](SimCity/Stacks/PieMenuProps.stack#L370), [`CurrentValue`](SimCity/Stacks/PieMenuProps.stack#L371), [`Check`](SimCity/Stacks/PieMenuProps.stack#L372), [`Apply`](SimCity/Stacks/PieMenuProps.stack#L373) |
| ColorSelect(Fill) in PieMenuProps.stack | [`ResetValue`](SimCity/Stacks/PieMenuProps.stack#L385), [`CurrentValue`](SimCity/Stacks/PieMenuProps.stack#L386), [`Check`](SimCity/Stacks/PieMenuProps.stack#L387), [`Apply`](SimCity/Stacks/PieMenuProps.stack#L388) |
| Button(#1) in PieMenuProps.stack | [`Action`](SimCity/Stacks/PieMenuProps.stack#L398) |
| Button(#2) in PieMenuProps.stack | [`Action`](SimCity/Stacks/PieMenuProps.stack#L413) |
| Button(#3) in PieMenuProps.stack | [`Action`](SimCity/Stacks/PieMenuProps.stack#L427) |
| Button(#4) in PieMenuProps.stack | [`Action`](SimCity/Stacks/PieMenuProps.stack#L442) |
| script SimCity.script | [`StackOnRight`](SimCity/Stacks/SimCity.script#L92), [`StackOnMiddle`](SimCity/Stacks/SimCity.script#L93), [`ShowNotice`](SimCity/Stacks/SimCity.script#L98), [`Wiggle`](SimCity/Stacks/SimCity.script#L101), [`Bulge`](SimCity/Stacks/SimCity.script#L109), [`StartGame`](SimCity/Stacks/SimCity.script#L150), [`ReallyStartGame`](SimCity/Stacks/SimCity.script#L175), [`NewGame`](SimCity/Stacks/SimCity.script#L182), [`StartLoad`](SimCity/Stacks/SimCity.script#L187), [`StartScenario`](SimCity/Stacks/SimCity.script#L199), [`DoStartNewCity`](SimCity/Stacks/SimCity.script#L217), [`DoPlayNewCity`](SimCity/Stacks/SimCity.script#L230), [`DoLoseGame`](SimCity/Stacks/SimCity.script#L242), [`DoLoadScenario`](SimCity/Stacks/SimCity.script#L250), [`DidLoadScenario`](SimCity/Stacks/SimCity.script#L259), [`DoLoadCity`](SimCity/Stacks/SimCity.script#L271), [`HeyLoadCity`](SimCity/Stacks/SimCity.script#L279), [`CancelLoadCity`](SimCity/Stacks/SimCity.script#L282), [`DidLoadCity`](SimCity/Stacks/SimCity.script#L285), [`DidntLoadCity`](SimCity/Stacks/SimCity.script#L293), [`DoSaveCity`](SimCity/Stacks/SimCity.script#L296), [`DoSaveCityAs`](SimCity/Stacks/SimCity.script#L299), [`HeySaveCityAs`](SimCity/Stacks/SimCity.script#L304), [`DidSaveCity`](SimCity/Stacks/SimCity.script#L307), [`DidntSaveCity`](SimCity/Stacks/SimCity.script#L312), [`DoGetKey`](SimCity/Stacks/SimCity.script#L315), [`DoQuitSimCity`](SimCity/Stacks/SimCity.script#L316), [`InitializeSound`](SimCity/Stacks/SimCity.script#L324), [`ShutDownSound`](SimCity/Stacks/SimCity.script#L331), [`SetUserSound`](SimCity/Stacks/SimCity.script#L332), [`MakeSound`](SimCity/Stacks/SimCity.script#L338), [`StartSound`](SimCity/Stacks/SimCity.script#L346), [`StopSound`](SimCity/Stacks/SimCity.script#L354), [`SoundOff`](SimCity/Stacks/SimCity.script#L359), [`EnsureEditor`](SimCity/Stacks/SimCity.script#L364), [`YoMama`](SimCity/Stacks/SimCity.script#L368), [`UckfayEthayOlicepay`](SimCity/Stacks/SimCity.script#L378), [`PrintLargeMap`](SimCity/Stacks/SimCity.script#L427), [`PrintSmallMap`](SimCity/Stacks/SimCity.script#L428), [`HyperDrawLargeMap`](SimCity/Stacks/SimCity.script#L429), [`HyperDrawSmallMap`](SimCity/Stacks/SimCity.script#L430), [`HyperDrawCityView`](SimCity/Stacks/SimCity.script#L433), [`DoPrintMap`](SimCity/Stacks/SimCity.script#L446), [`GeneratedCityImage`](SimCity/Stacks/SimCity.script#L461), [`GenerateSmallMap`](SimCity/Stacks/SimCity.script#L480), [`GenerateSmallMapPrinter`](SimCity/Stacks/SimCity.script#L490), [`GenerateLargeMap`](SimCity/Stacks/SimCity.script#L536), [`GenerateLargeMapPrinter`](SimCity/Stacks/SimCity.script#L545), [`GenerateMapHyperDraw`](SimCity/Stacks/SimCity.script#L586), [`DrawHeader0`](SimCity/Stacks/SimCity.script#L631), [`DrawHeader1`](SimCity/Stacks/SimCity.script#L644), [`DrawHeader1.5`](SimCity/Stacks/SimCity.script#L652), [`DrawHeader2`](SimCity/Stacks/SimCity.script#L661), [`DoPrintCity`](SimCity/Stacks/SimCity.script#L674), [`StartElmd`](SimCity/Stacks/SimCity.script#L680) |
| Button(#6) in SimCity.stack | [`OnStackSize`](SimCity/Stacks/SimCity.stack#L86) |
| Button(#48) in SimCity.stack | [`OnStackSize`](SimCity/Stacks/SimCity.stack#L115) |
| Button(#33) in SimCity.stack | [`OnStackSize`](SimCity/Stacks/SimCity.stack#L153) |
| Button(#26) in SimCity.stack | [`OnStackSize`](SimCity/Stacks/SimCity.stack#L181) |
| Button(#47) in SimCity.stack | [`OnStackSize`](SimCity/Stacks/SimCity.stack#L218) |
| Button(#38) in SimCity.stack | [`OnStackSize`](SimCity/Stacks/SimCity.stack#L249) |
| Button(#9) in SimCity.stack | [`OnStackSize`](SimCity/Stacks/SimCity.stack#L286) |
| Button(#242) in SimCity.stack | [`OnStackSize`](SimCity/Stacks/SimCity.stack#L314) |
| Card(SimCityIntro) in SimCity.stack | [`OnMouse`](SimCity/Stacks/SimCity.stack#L353) |
| Button(#158) in SimCity.stack | [`OnMouse`](SimCity/Stacks/SimCity.stack#L369) |
| Text(#3) in SimCity.stack | [`OnMouse`](SimCity/Stacks/SimCity.stack#L405) |
| Text(#12) in SimCity.stack | [`OnMouse`](SimCity/Stacks/SimCity.stack#L432) |
| Text(#13) in SimCity.stack | [`OnMouse`](SimCity/Stacks/SimCity.stack#L461) |
| Text(#4) in SimCity.stack | [`OnMouse`](SimCity/Stacks/SimCity.stack#L492) |
| Text(#14) in SimCity.stack | [`OnMouse`](SimCity/Stacks/SimCity.stack#L524) |
| Text(#10) in SimCity.stack | [`OnMouse`](SimCity/Stacks/SimCity.stack#L553) |
| Text(#15) in SimCity.stack | [`OnMouse`](SimCity/Stacks/SimCity.stack#L583) |
| Text(#11) in SimCity.stack | [`OnMouse`](SimCity/Stacks/SimCity.stack#L612) |
| Button(#1) in SimCity.stack | [`Action`](SimCity/Stacks/SimCity.stack#L642) |
| Button(#5) in SimCity.stack | [`Action`](SimCity/Stacks/SimCity.stack#L673) |
| Button(#23) in SimCity.stack | [`Action`](SimCity/Stacks/SimCity.stack#L717) |
| Button(#21) in SimCity.stack | [`Action`](SimCity/Stacks/SimCity.stack#L844) |
| Button(#20) in SimCity.stack | [`Action`](SimCity/Stacks/SimCity.stack#L905) |
| List(StackNames) in SimCity.stack | [`Action`](SimCity/Stacks/SimCity.stack#L955) |
| Text(#18) in SimCity.stack | [`OnStackSize`](SimCity/Stacks/SimCity.stack#L983), [`OnMouse`](SimCity/Stacks/SimCity.stack#L987) |
| script SimCityBeveledEdge.script | [`OnMouse`](SimCity/Stacks/SimCityBeveledEdge.script#L23), [`Draw`](SimCity/Stacks/SimCityBeveledEdge.script#L27) |
| script SimCityBudget.script | [`StackOnRight`](SimCity/Stacks/SimCityBudget.script#L30), [`StackOnMiddle`](SimCity/Stacks/SimCityBudget.script#L31), [`SetBudget`](SimCity/Stacks/SimCityBudget.script#L34), [`SetMaxFunds`](SimCity/Stacks/SimCityBudget.script#L42), [`StartWaiting`](SimCity/Stacks/SimCityBudget.script#L54) |
| Button(#6) in SimCityBudget.stack | [`OnStackSize`](SimCity/Stacks/SimCityBudget.stack#L81) |
| Button(#48) in SimCityBudget.stack | [`OnStackSize`](SimCity/Stacks/SimCityBudget.stack#L108) |
| Button(#38) in SimCityBudget.stack | [`OnStackSize`](SimCity/Stacks/SimCityBudget.stack#L144) |
| Button(#33) in SimCityBudget.stack | [`OnStackSize`](SimCity/Stacks/SimCityBudget.stack#L179) |
| Button(#9) in SimCityBudget.stack | [`OnStackSize`](SimCity/Stacks/SimCityBudget.stack#L205) |
| Button(#71) in SimCityBudget.stack | [`OnStackSize`](SimCity/Stacks/SimCityBudget.stack#L236) |
| Button(#46) in SimCityBudget.stack | [`OnStackSize`](SimCity/Stacks/SimCityBudget.stack#L271) |
| Button(#32) in SimCityBudget.stack | [`OnStackSize`](SimCity/Stacks/SimCityBudget.stack#L309) |
| Text(#16) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L395) |
| Text(#63) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L454) |
| Text(#64) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L482) |
| Text(#18) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L510) |
| Text(TaxesCollected) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L539) |
| Text(#20) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L568) |
| Text(#21) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L599) |
| Text(#55) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L629) |
| Text(#56) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L657) |
| Text(#24) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L685) |
| Text(FireFundRequested) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L716) |
| Text(#66) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L747) |
| Text(#26) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L774) |
| Text(PoliceFundRequested) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L805) |
| Text(#68) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L836) |
| Text(#25) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L863) |
| Text(TransFundRequested) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L896) |
| Text(#67) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L929) |
| Text(#27) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L956) |
| Text(Funds) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L988) |
| Button(HourGlass) in SimCityBudget.stack | [`OnOpen`](SimCity/Stacks/SimCityBudget.stack#L1026), [`OnClose`](SimCity/Stacks/SimCityBudget.stack#L1030), [`StopSand`](SimCity/Stacks/SimCityBudget.stack#L1034), [`StartSand`](SimCity/Stacks/SimCityBudget.stack#L1038), [`DoSand`](SimCity/Stacks/SimCityBudget.stack#L1046), [`SandDone`](SimCity/Stacks/SimCityBudget.stack#L1055), [`Action`](SimCity/Stacks/SimCityBudget.stack#L1060) |
| SimCityFundSlider(TaxRateSlider) in SimCityBudget.stack | [`Preview`](SimCity/Stacks/SimCityBudget.stack#L1148), [`Action`](SimCity/Stacks/SimCityBudget.stack#L1152) |
| SimCityFundSlider(FireFund) in SimCityBudget.stack | [`Action`](SimCity/Stacks/SimCityBudget.stack#L1178) |
| SimCityFundSlider(PoliceFund) in SimCityBudget.stack | [`Action`](SimCity/Stacks/SimCityBudget.stack#L1199) |
| SimCityFundSlider(TransFund) in SimCityBudget.stack | [`Action`](SimCity/Stacks/SimCityBudget.stack#L1220) |
| SimCityPushButton(GoWithTheseFigures) in SimCityBudget.stack | [`Action`](SimCity/Stacks/SimCityBudget.stack#L1246) |
| Text(#22) in SimCityBudget.stack | [`OnMouse`](SimCity/Stacks/SimCityBudget.stack#L1264) |
| script SimCityCorner.script | [`OnMouse`](SimCity/Stacks/SimCityCorner.script#L22) |
| script SimCityDemandGauge.script | [`DrawBar`](SimCity/Stacks/SimCityDemandGauge.script#L28), [`DrawBars`](SimCity/Stacks/SimCityDemandGauge.script#L50), [`Draw`](SimCity/Stacks/SimCityDemandGauge.script#L57), [`SetDemand`](SimCity/Stacks/SimCityDemandGauge.script#L62) |
| script SimCityEdge.script | [`OnMouse`](SimCity/Stacks/SimCityEdge.script#L23) |
| script SimCityEditor.script | [`StackOnRight`](SimCity/Stacks/SimCityEditor.script#L51), [`StackOnMiddle`](SimCity/Stacks/SimCityEditor.script#L52), [`OnOpen`](SimCity/Stacks/SimCityEditor.script#L55), [`InitGame`](SimCity/Stacks/SimCityEditor.script#L58), [`OnAscii`](SimCity/Stacks/SimCityEditor.script#L70), [`OnAsciiUp`](SimCity/Stacks/SimCityEditor.script#L75), [`SendMotionEvent`](SimCity/Stacks/SimCityEditor.script#L83), [`SelectUp`](SimCity/Stacks/SimCityEditor.script#L93), [`SelectDown`](SimCity/Stacks/SimCityEditor.script#L94), [`SelectLeft`](SimCity/Stacks/SimCityEditor.script#L95), [`SelectRight`](SimCity/Stacks/SimCityEditor.script#L96), [`RPanTo`](SimCity/Stacks/SimCityEditor.script#L99), [`PanTo`](SimCity/Stacks/SimCityEditor.script#L100), [`PanStop`](SimCity/Stacks/SimCityEditor.script#L101), [`DoEarthQuake`](SimCity/Stacks/SimCityEditor.script#L107), [`StopQuaking`](SimCity/Stacks/SimCityEditor.script#L123), [`DoSetWandState`](SimCity/Stacks/SimCityEditor.script#L153), [`JustSetWandState`](SimCity/Stacks/SimCityEditor.script#L159), [`SetMessage`](SimCity/Stacks/SimCityEditor.script#L165) |
| Button(#6) in SimCityEditor.stack | [`OnStackSize`](SimCity/Stacks/SimCityEditor.stack#L81) |
| Button(#48) in SimCityEditor.stack | [`OnStackSize`](SimCity/Stacks/SimCityEditor.stack#L108) |
| Button(#38) in SimCityEditor.stack | [`OnStackSize`](SimCity/Stacks/SimCityEditor.stack#L146) |
| Button(#33) in SimCityEditor.stack | [`OnStackSize`](SimCity/Stacks/SimCityEditor.stack#L181) |
| Button(#9) in SimCityEditor.stack | [`OnStackSize`](SimCity/Stacks/SimCityEditor.stack#L207) |
| Button(#26) in SimCityEditor.stack | [`OnStackSize`](SimCity/Stacks/SimCityEditor.stack#L238) |
| Button(#242) in SimCityEditor.stack | [`OnStackSize`](SimCity/Stacks/SimCityEditor.stack#L273) |
| Button(#47) in SimCityEditor.stack | [`OnStackSize`](SimCity/Stacks/SimCityEditor.stack#L307) |
| Button(#51) in SimCityEditor.stack | [`Action`](SimCity/Stacks/SimCityEditor.stack#L407) |
| Slider(#183) in SimCityEditor.stack | [`SetValue`](SimCity/Stacks/SimCityEditor.stack#L447), [`Activate`](SimCity/Stacks/SimCityEditor.stack#L463), [`Deactivate`](SimCity/Stacks/SimCityEditor.stack#L470) |
| SimCityEditorView(EditorView) in SimCityEditor.stack | [`SetMagnification`](SimCity/Stacks/SimCityEditor.stack#L516) |
| Button(#158) in SimCityEditor.stack | [`Action`](SimCity/Stacks/SimCityEditor.stack#L561) |
| Button(#18) in SimCityEditor.stack | [`OnMouse`](SimCity/Stacks/SimCityEditor.stack#L800), [`ZoomIn`](SimCity/Stacks/SimCityEditor.stack#L822), [`ZoomOut`](SimCity/Stacks/SimCityEditor.stack#L828) |
| Button(#20) in SimCityEditor.stack | [`OnMouse`](SimCity/Stacks/SimCityEditor.stack#L914), [`Action`](SimCity/Stacks/SimCityEditor.stack#L928) |
| SimCityMenuButton(FileMenu) in SimCityEditor.stack | [`Action`](SimCity/Stacks/SimCityEditor.stack#L1042) |
| SimCityMenuButton(OptionsMenu) in SimCityEditor.stack | [`Action`](SimCity/Stacks/SimCityEditor.stack#L1103) |
| SimCityMenuButton(DisastersMenu) in SimCityEditor.stack | [`Action`](SimCity/Stacks/SimCityEditor.stack#L1162) |
| SimCityMenuButton(SpeedMenu) in SimCityEditor.stack | [`Action`](SimCity/Stacks/SimCityEditor.stack#L1210) |
| SimCityMenuButton(PriorityMenu) in SimCityEditor.stack | [`Action`](SimCity/Stacks/SimCityEditor.stack#L1252) |
| SimCityMenuButton(WindowsMenu) in SimCityEditor.stack | [`Action`](SimCity/Stacks/SimCityEditor.stack#L1297) |
| Button(#177) in SimCityEditor.stack | [`Action`](SimCity/Stacks/SimCityEditor.stack#L1343) |
| script SimCityEditorPallet.script | [`InitGame`](SimCity/Stacks/SimCityEditorPallet.script#L35), [`SetValue`](SimCity/Stacks/SimCityEditorPallet.script#L38), [`Action`](SimCity/Stacks/SimCityEditorPallet.script#L41), [`DoPowerType`](SimCity/Stacks/SimCityEditorPallet.script#L62) |
| script SimCityEvaluation.script | [`StackOnRight`](SimCity/Stacks/SimCityEvaluation.script#L24), [`StackOnMiddle`](SimCity/Stacks/SimCityEvaluation.script#L25), [`SetEvaluation`](SimCity/Stacks/SimCityEvaluation.script#L28) |
| Button(#6) in SimCityEvaluation.stack | [`OnStackSize`](SimCity/Stacks/SimCityEvaluation.stack#L75) |
| Button(#48) in SimCityEvaluation.stack | [`OnStackSize`](SimCity/Stacks/SimCityEvaluation.stack#L102) |
| Button(#38) in SimCityEvaluation.stack | [`OnStackSize`](SimCity/Stacks/SimCityEvaluation.stack#L138) |
| Button(#33) in SimCityEvaluation.stack | [`OnStackSize`](SimCity/Stacks/SimCityEvaluation.stack#L173) |
| Button(#9) in SimCityEvaluation.stack | [`OnStackSize`](SimCity/Stacks/SimCityEvaluation.stack#L199) |
| Button(#71) in SimCityEvaluation.stack | [`OnStackSize`](SimCity/Stacks/SimCityEvaluation.stack#L230) |
| Button(#46) in SimCityEvaluation.stack | [`OnStackSize`](SimCity/Stacks/SimCityEvaluation.stack#L269) |
| Button(#32) in SimCityEvaluation.stack | [`OnStackSize`](SimCity/Stacks/SimCityEvaluation.stack#L307) |
| Text(#18) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L393) |
| Text(#16) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L425) |
| Text(#17) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L459) |
| Text(#21) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L491) |
| Text(#22) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L522) |
| Text(WorstProblemPercents) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L570) |
| Text(WorstProblemNames) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L619) |
| Text(#25) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L669) |
| Text(Statistics) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L717) |
| Text(#27) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L768) |
| Text(#28) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L805) |
| Text(#29) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L834) |
| Text(CurrentScore) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L862) |
| Text(AnnualChange) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L891) |
| Text(GoodJobPercents) in SimCityEvaluation.stack | [`OnMouse`](SimCity/Stacks/SimCityEvaluation.stack#L949) |
| script SimCityGraph.script | [`StackOnRight`](SimCity/Stacks/SimCityGraph.script#L21), [`StackOnMiddle`](SimCity/Stacks/SimCityGraph.script#L22) |
| Button(#6) in SimCityGraph.stack | [`OnStackSize`](SimCity/Stacks/SimCityGraph.stack#L75) |
| Button(#48) in SimCityGraph.stack | [`OnStackSize`](SimCity/Stacks/SimCityGraph.stack#L102) |
| Button(#38) in SimCityGraph.stack | [`OnStackSize`](SimCity/Stacks/SimCityGraph.stack#L138) |
| Button(#33) in SimCityGraph.stack | [`OnStackSize`](SimCity/Stacks/SimCityGraph.stack#L173) |
| Button(#9) in SimCityGraph.stack | [`OnStackSize`](SimCity/Stacks/SimCityGraph.stack#L199) |
| Button(#71) in SimCityGraph.stack | [`OnStackSize`](SimCity/Stacks/SimCityGraph.stack#L230) |
| Button(#46) in SimCityGraph.stack | [`OnStackSize`](SimCity/Stacks/SimCityGraph.stack#L269) |
| Button(#32) in SimCityGraph.stack | [`OnStackSize`](SimCity/Stacks/SimCityGraph.stack#L307) |
| Button(Res) in SimCityGraph.stack | [`Action`](SimCity/Stacks/SimCityGraph.stack#L461) |
| Button(Com) in SimCityGraph.stack | [`Action`](SimCity/Stacks/SimCityGraph.stack#L501) |
| Button(Ind) in SimCityGraph.stack | [`Action`](SimCity/Stacks/SimCityGraph.stack#L540) |
| Button(Money) in SimCityGraph.stack | [`Action`](SimCity/Stacks/SimCityGraph.stack#L580) |
| Button(Crime) in SimCityGraph.stack | [`Action`](SimCity/Stacks/SimCityGraph.stack#L621) |
| Button(Pollution) in SimCityGraph.stack | [`Action`](SimCity/Stacks/SimCityGraph.stack#L659) |
| Button(Year10) in SimCityGraph.stack | [`Action`](SimCity/Stacks/SimCityGraph.stack#L698) |
| Button(Year120) in SimCityGraph.stack | [`Action`](SimCity/Stacks/SimCityGraph.stack#L745) |
| script SimCityGraphPlot.script | [`OnMouse`](SimCity/Stacks/SimCityGraphPlot.script#L38), [`ClearData`](SimCity/Stacks/SimCityGraphPlot.script#L54), [`InitGraph`](SimCity/Stacks/SimCityGraphPlot.script#L77), [`OnSize`](SimCity/Stacks/SimCityGraphPlot.script#L93), [`MakeBuffer`](SimCity/Stacks/SimCityGraphPlot.script#L96), [`GraphMe`](SimCity/Stacks/SimCityGraphPlot.script#L101), [`SetGraph`](SimCity/Stacks/SimCityGraphPlot.script#L104), [`Draw`](SimCity/Stacks/SimCityGraphPlot.script#L120), [`DrawGraph`](SimCity/Stacks/SimCityGraphPlot.script#L159), [`DrawAbsica`](SimCity/Stacks/SimCityGraphPlot.script#L173), [`LabelYear`](SimCity/Stacks/SimCityGraphPlot.script#L217) |
| script SimCityMap.script | [`StackOnRight`](SimCity/Stacks/SimCityMap.script#L26), [`StackOnMiddle`](SimCity/Stacks/SimCityMap.script#L27), [`OnOpen`](SimCity/Stacks/SimCityMap.script#L30), [`InitGame`](SimCity/Stacks/SimCityMap.script#L33) |
| Button(#48) in SimCityMap.stack | [`OnStackSize`](SimCity/Stacks/SimCityMap.stack#L120) |
| Button(#6) in SimCityMap.stack | [`OnStackSize`](SimCity/Stacks/SimCityMap.stack#L156) |
| Button(#38) in SimCityMap.stack | [`OnStackSize`](SimCity/Stacks/SimCityMap.stack#L183) |
| Button(#33) in SimCityMap.stack | [`OnStackSize`](SimCity/Stacks/SimCityMap.stack#L218) |
| Button(#9) in SimCityMap.stack | [`OnStackSize`](SimCity/Stacks/SimCityMap.stack#L244) |
| Button(#26) in SimCityMap.stack | [`OnStackSize`](SimCity/Stacks/SimCityMap.stack#L275) |
| Button(#47) in SimCityMap.stack | [`OnStackSize`](SimCity/Stacks/SimCityMap.stack#L310) |
| Button(#46) in SimCityMap.stack | [`OnStackSize`](SimCity/Stacks/SimCityMap.stack#L334) |
| Card(SelectScenario) in SimCityMap.stack | [`OnOpen`](SimCity/Stacks/SimCityMap.stack#L378), [`OnClose`](SimCity/Stacks/SimCityMap.stack#L383), [`StartNoises`](SimCity/Stacks/SimCityMap.stack#L387), [`StopNoises`](SimCity/Stacks/SimCityMap.stack#L396), [`RandomSound`](SimCity/Stacks/SimCityMap.stack#L405), [`MakeObnoxiousNoises`](SimCity/Stacks/SimCityMap.stack#L411) |
| Button(#158) in SimCityMap.stack | [`OnMouse`](SimCity/Stacks/SimCityMap.stack#L429) |
| Text(#159) in SimCityMap.stack | [`OnMouse`](SimCity/Stacks/SimCityMap.stack#L464) |
| Text(#18) in SimCityMap.stack | [`OnMouse`](SimCity/Stacks/SimCityMap.stack#L492) |
| Button(SoundCover) in SimCityMap.stack | [`SetValue`](SimCity/Stacks/SimCityMap.stack#L574), [`Action`](SimCity/Stacks/SimCityMap.stack#L581) |
| Button(StartCity) in SimCityMap.stack | [`OnMouse`](SimCity/Stacks/SimCityMap.stack#L637), [`Action`](SimCity/Stacks/SimCityMap.stack#L646) |
| Button(LoadCity) in SimCityMap.stack | [`OnMouse`](SimCity/Stacks/SimCityMap.stack#L689), [`Action`](SimCity/Stacks/SimCityMap.stack#L698) |
| Button(DullsvilleScenario) in SimCityMap.stack | [`OnMouse`](SimCity/Stacks/SimCityMap.stack#L742), [`Action`](SimCity/Stacks/SimCityMap.stack#L751) |
| Button(SanFranciscoScenario) in SimCityMap.stack | [`OnMouse`](SimCity/Stacks/SimCityMap.stack#L802), [`Action`](SimCity/Stacks/SimCityMap.stack#L811) |
| Button(HamburgScenario) in SimCityMap.stack | [`OnMouse`](SimCity/Stacks/SimCityMap.stack#L860), [`Action`](SimCity/Stacks/SimCityMap.stack#L869) |
| Button(BernScenario) in SimCityMap.stack | [`OnMouse`](SimCity/Stacks/SimCityMap.stack#L918), [`Action`](SimCity/Stacks/SimCityMap.stack#L927) |
| Button(TokyoScenario) in SimCityMap.stack | [`OnMouse`](SimCity/Stacks/SimCityMap.stack#L976), [`Action`](SimCity/Stacks/SimCityMap.stack#L985) |
| Button(RioScenario) in SimCityMap.stack | [`OnMouse`](SimCity/Stacks/SimCityMap.stack#L1034), [`Action`](SimCity/Stacks/SimCityMap.stack#L1043) |
| Button(BostonScenario) in SimCityMap.stack | [`OnMouse`](SimCity/Stacks/SimCityMap.stack#L1091), [`Action`](SimCity/Stacks/SimCityMap.stack#L1100) |
| Button(DetroitScenario) in SimCityMap.stack | [`OnMouse`](SimCity/Stacks/SimCityMap.stack#L1152), [`Action`](SimCity/Stacks/SimCityMap.stack#L1161) |
| Button(#14) in SimCityMap.stack | [`Action`](SimCity/Stacks/SimCityMap.stack#L1618) |
| Button(#25) in SimCityMap.stack | [`Action`](SimCity/Stacks/SimCityMap.stack#L1711) |
| SimCityPushButton(#1) in SimCityMap.stack | [`Action`](SimCity/Stacks/SimCityMap.stack#L1906) |
| SimCityPushButton(#2) in SimCityMap.stack | [`Action`](SimCity/Stacks/SimCityMap.stack#L1925) |
| Button(MapLegend) in SimCityMap.stack | [`OnMouse`](SimCity/Stacks/SimCityMap.stack#L1991) |
| script SimCityMapPallet.script | [`InitGame`](SimCity/Stacks/SimCityMapPallet.script#L45), [`Action`](SimCity/Stacks/SimCityMapPallet.script#L48), [`JustSetMapState`](SimCity/Stacks/SimCityMapPallet.script#L51), [`UpdateMapTitle`](SimCity/Stacks/SimCityMapPallet.script#L54), [`DoZoneType`](SimCity/Stacks/SimCityMapPallet.script#L106), [`DoPopNRate`](SimCity/Stacks/SimCityMapPallet.script#L113), [`DoPoliceRadius`](SimCity/Stacks/SimCityMapPallet.script#L120) |
| script SimCityMarble.script | [`DrawStackShape`](SimCity/Stacks/SimCityMarble.script#L40), [`DrawMarble`](SimCity/Stacks/SimCityMarble.script#L58) |
| script SimCityNotice.script | [`StackOnRight`](SimCity/Stacks/SimCityNotice.script#L42), [`StackOnMiddle`](SimCity/Stacks/SimCityNotice.script#L43), [`InitGame`](SimCity/Stacks/SimCityNotice.script#L46), [`ShowNotice`](SimCity/Stacks/SimCityNotice.script#L49), [`Wiggle`](SimCity/Stacks/SimCityNotice.script#L52), [`Bulge`](SimCity/Stacks/SimCityNotice.script#L59), [`ShowPicture`](SimCity/Stacks/SimCityNotice.script#L106), [`ShowZoneStatus`](SimCity/Stacks/SimCityNotice.script#L132), [`AreYouSure?`](SimCity/Stacks/SimCityNotice.script#L142), [`Respond`](SimCity/Stacks/SimCityNotice.script#L151), [`Yes`](SimCity/Stacks/SimCityNotice.script#L160), [`No`](SimCity/Stacks/SimCityNotice.script#L161) |
| Button(#38) in SimCityNotice.stack | [`OnStackSize`](SimCity/Stacks/SimCityNotice.stack#L87) |
| Button(#6) in SimCityNotice.stack | [`OnStackSize`](SimCity/Stacks/SimCityNotice.stack#L126) |
| Button(#48) in SimCityNotice.stack | [`OnStackSize`](SimCity/Stacks/SimCityNotice.stack#L153) |
| Button(#33) in SimCityNotice.stack | [`OnStackSize`](SimCity/Stacks/SimCityNotice.stack#L184) |
| Button(#26) in SimCityNotice.stack | [`OnStackSize`](SimCity/Stacks/SimCityNotice.stack#L210) |
| Button(#47) in SimCityNotice.stack | [`OnStackSize`](SimCity/Stacks/SimCityNotice.stack#L245) |
| Button(#242) in SimCityNotice.stack | [`OnStackSize`](SimCity/Stacks/SimCityNotice.stack#L274) |
| Button(#9) in SimCityNotice.stack | [`OnStackSize`](SimCity/Stacks/SimCityNotice.stack#L308) |
| Card(Welcome) in SimCityNotice.stack | [`OnMouse`](SimCity/Stacks/SimCityNotice.stack#L377) |
| Text(#19) in SimCityNotice.stack | [`OnMouse`](SimCity/Stacks/SimCityNotice.stack#L396) |
| Text(#17) in SimCityNotice.stack | [`OnMouse`](SimCity/Stacks/SimCityNotice.stack#L427) |
| Text(#11) in SimCityNotice.stack | [`OnMouse`](SimCity/Stacks/SimCityNotice.stack#L458) |
| Button(#177) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L489) |
| Text(#20) in SimCityNotice.stack | [`OnMouse`](SimCity/Stacks/SimCityNotice.stack#L551) |
| Text(#23) in SimCityNotice.stack | [`OnMouse`](SimCity/Stacks/SimCityNotice.stack#L579) |
| Button(#158) in SimCityNotice.stack | [`OnMouse`](SimCity/Stacks/SimCityNotice.stack#L607) |
| Button(#13) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L641) |
| Text(#22) in SimCityNotice.stack | [`OnMouse`](SimCity/Stacks/SimCityNotice.stack#L733) |
| Text(#21) in SimCityNotice.stack | [`OnMouse`](SimCity/Stacks/SimCityNotice.stack#L769) |
| SimCitySettings(GameLevelSettings) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L1082) |
| Text(RUSureMessage) in SimCityNotice.stack | [`OnMouse`](SimCity/Stacks/SimCityNotice.stack#L1136) |
| SimCityPushButton(#18) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L1167) |
| SimCityPushButton(#12) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L1185) |
| SimCityPushButton(#4) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L1213) |
| SimCityPushButton(#3) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L1231) |
| SimCityPushButton(#5) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L1256), [`ConfirmYes`](SimCity/Stacks/SimCityNotice.stack#L1261), [`ConfirmNo`](SimCity/Stacks/SimCityNotice.stack#L1266) |
| SimCityPushButton(#28) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L1392) |
| SimCityTextField(PrinterCommand) in SimCityNotice.stack | [`OnOpen`](SimCity/Stacks/SimCityNotice.stack#L1412) |
| SimCityPushButton(#29) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L1433) |
| Text(PrintStatus) in SimCityNotice.stack | [`OnOpen`](SimCity/Stacks/SimCityNotice.stack#L1451) |
| SimCityPushButton(#24) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L1481) |
| SimCityPushButton(#31) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L1501) |
| SimCityPushButton(#35) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L1521) |
| SimCityPushButton(#37) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L1542) |
| SimCitySettings(NodeLocked) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L1717) |
| Field(LicenseCode) in SimCityNotice.stack | [`OnOpen`](SimCity/Stacks/SimCityNotice.stack#L1762), [`GetNodeCode`](SimCity/Stacks/SimCityNotice.stack#L1771), [`GetNetworkCode`](SimCity/Stacks/SimCityNotice.stack#L1778) |
| SimCityTextField(Key) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L1845) |
| SimCityPushButton(InstallKey) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L1871) |
| Slider(RichterScaleSlider) in SimCityNotice.stack | [`SetValue`](SimCity/Stacks/SimCityNotice.stack#L1926), [`ConvertValue`](SimCity/Stacks/SimCityNotice.stack#L1933) |
| Text(#16) in SimCityNotice.stack | [`OnMouse`](SimCity/Stacks/SimCityNotice.stack#L1956) |
| SimCityPushButton(#7) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L1986) |
| Card(DullsvilleIntro) in SimCityNotice.stack | [`OnOpen`](SimCity/Stacks/SimCityNotice.stack#L2005) |
| Card(SanFranciscoIntro) in SimCityNotice.stack | [`OnOpen`](SimCity/Stacks/SimCityNotice.stack#L2074) |
| Card(HamburgIntro) in SimCityNotice.stack | [`OnOpen`](SimCity/Stacks/SimCityNotice.stack#L2141) |
| Card(BernIntro) in SimCityNotice.stack | [`OnOpen`](SimCity/Stacks/SimCityNotice.stack#L2210) |
| Card(TokyoIntro) in SimCityNotice.stack | [`OnOpen`](SimCity/Stacks/SimCityNotice.stack#L2279) |
| Card(RioIntro) in SimCityNotice.stack | [`OnOpen`](SimCity/Stacks/SimCityNotice.stack#L2345) |
| Card(BostonIntro) in SimCityNotice.stack | [`OnOpen`](SimCity/Stacks/SimCityNotice.stack#L2412) |
| Card(DetroitIntro) in SimCityNotice.stack | [`OnOpen`](SimCity/Stacks/SimCityNotice.stack#L2479) |
| Button(#95) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L3074) |
| SimCityPushButton(#14) in SimCityNotice.stack | [`Action`](SimCity/Stacks/SimCityNotice.stack#L3884) |
| script SimCityPallet.script | [`Draw`](SimCity/Stacks/SimCityPallet.script#L36), [`DrawMember`](SimCity/Stacks/SimCityPallet.script#L54), [`ClipNormal`](SimCity/Stacks/SimCityPallet.script#L67), [`ClipSelected`](SimCity/Stacks/SimCityPallet.script#L70), [`SelectedRect`](SimCity/Stacks/SimCityPallet.script#L73), [`OnMouse`](SimCity/Stacks/SimCityPallet.script#L89) |
| script SimCityScenario.script | [`OnOpen`](SimCity/Stacks/SimCityScenario.script#L37), [`OnClose`](SimCity/Stacks/SimCityScenario.script#L38), [`MakeAnnoyingSounds`](SimCity/Stacks/SimCityScenario.script#L41), [`ShutUpDammit`](SimCity/Stacks/SimCityScenario.script#L44), [`RandomSound`](SimCity/Stacks/SimCityScenario.script#L52), [`MakeObnoxiousNoises`](SimCity/Stacks/SimCityScenario.script#L58) |
| script SimCitySurveyor.script | [`StackOnRight`](SimCity/Stacks/SimCitySurveyor.script#L31), [`StackOnMiddle`](SimCity/Stacks/SimCitySurveyor.script#L32), [`OnOpen`](SimCity/Stacks/SimCitySurveyor.script#L35), [`AutoGoto`](SimCity/Stacks/SimCitySurveyor.script#L43), [`AutoGotoClick`](SimCity/Stacks/SimCitySurveyor.script#L57) |
| Button(#6) in SimCitySurveyor.stack | [`OnStackSize`](SimCity/Stacks/SimCitySurveyor.stack#L70) |
| Button(#48) in SimCitySurveyor.stack | [`OnStackSize`](SimCity/Stacks/SimCitySurveyor.stack#L97) |
| Button(#38) in SimCitySurveyor.stack | [`OnStackSize`](SimCity/Stacks/SimCitySurveyor.stack#L133) |
| Button(#9) in SimCitySurveyor.stack | [`OnStackSize`](SimCity/Stacks/SimCitySurveyor.stack#L168) |
| Button(#71) in SimCitySurveyor.stack | [`OnStackSize`](SimCity/Stacks/SimCitySurveyor.stack#L199) |
| Button(#46) in SimCitySurveyor.stack | [`OnStackSize`](SimCity/Stacks/SimCitySurveyor.stack#L238) |
| Button(#32) in SimCitySurveyor.stack | [`OnStackSize`](SimCity/Stacks/SimCitySurveyor.stack#L276) |
| Card(FullCard) in SimCitySurveyor.stack | [`OnOpen`](SimCity/Stacks/SimCitySurveyor.stack#L389) |
| Button(#8) in SimCitySurveyor.stack | [`Action`](SimCity/Stacks/SimCitySurveyor.stack#L404), [`OnMouse`](SimCity/Stacks/SimCitySurveyor.stack#L408) |
| SimCityEditorView(FullView) in SimCitySurveyor.stack | [`OnMouse`](SimCity/Stacks/SimCitySurveyor.stack#L477) |
| Button(#18) in SimCitySurveyor.stack | [`OnMouse`](SimCity/Stacks/SimCitySurveyor.stack#L512), [`ZoomIn`](SimCity/Stacks/SimCitySurveyor.stack#L534), [`ZoomOut`](SimCity/Stacks/SimCitySurveyor.stack#L540) |
| Button(#20) in SimCitySurveyor.stack | [`OnMouse`](SimCity/Stacks/SimCitySurveyor.stack#L626), [`Action`](SimCity/Stacks/SimCitySurveyor.stack#L640) |
| Button(#33) in SimCitySurveyor.stack | [`OnStackSize`](SimCity/Stacks/SimCitySurveyor.stack#L716) |
| Card(ThirdCard) in SimCitySurveyor.stack | [`OnOpen`](SimCity/Stacks/SimCitySurveyor.stack#L748) |
| Button(#5) in SimCitySurveyor.stack | [`Action`](SimCity/Stacks/SimCitySurveyor.stack#L759), [`OnMouse`](SimCity/Stacks/SimCitySurveyor.stack#L763) |
| Button(#) in SimCitySurveyor.stack | [`OnStackSize`](SimCity/Stacks/SimCitySurveyor.stack#L806) |
| SimCityEditorView(ThirdView1) in SimCitySurveyor.stack | [`OnMouse`](SimCity/Stacks/SimCitySurveyor.stack#L829), [`OnStackSize`](SimCity/Stacks/SimCitySurveyor.stack#L841) |
| Button(#37) in SimCitySurveyor.stack | [`OnStackSize`](SimCity/Stacks/SimCitySurveyor.stack#L869) |
| SimCityEditorView(ThirdView2) in SimCitySurveyor.stack | [`OnMouse`](SimCity/Stacks/SimCitySurveyor.stack#L894), [`OnStackSize`](SimCity/Stacks/SimCitySurveyor.stack#L906) |
| Button(#40) in SimCitySurveyor.stack | [`OnStackSize`](SimCity/Stacks/SimCitySurveyor.stack#L936) |
| SimCityEditorView(ThirdView3) in SimCitySurveyor.stack | [`OnMouse`](SimCity/Stacks/SimCitySurveyor.stack#L958), [`OnStackSize`](SimCity/Stacks/SimCitySurveyor.stack#L970) |
| script SimCityTitle.script | [`OnStackSize`](SimCity/Stacks/SimCityTitle.script#L27), [`OnMouse`](SimCity/Stacks/SimCityTitle.script#L30), [`drawln`](SimCity/Stacks/SimCityTitle.script#L34) |
| script SimCityWMMenu.script | [`Action`](SimCity/Stacks/SimCityWMMenu.script#L39) |
| script SimTNTFixes.script | [`Calculated`](SimCity/Stacks/SimTNTFixes.script#L49), [`Grid`](SimCity/Stacks/SimTNTFixes.script#L70), [`Spaced`](SimCity/Stacks/SimTNTFixes.script#L104) |
| Stack(CAM) in CAM.stack | [`JournalSend`](demos/CAM/CAM.stack#L69), [`InitUI`](demos/CAM/CAM.stack#L74), [`LoadedRule`](demos/CAM/CAM.stack#L89), [`LoadConfig`](demos/CAM/CAM.stack#L110), [`SaveConfig`](demos/CAM/CAM.stack#L118), [`LoadCanvas`](demos/CAM/CAM.stack#L128), [`SaveCanvas`](demos/CAM/CAM.stack#L134) |
| Button(#IconifyButton) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L163), [`OnMouse`](demos/CAM/CAM.stack#L167) |
| Field(StackName) in CAM.stack | [`OnStack`](demos/CAM/CAM.stack#L211), [`OnOpen`](demos/CAM/CAM.stack#L215) |
| Button(#NextButton) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L240) |
| Button(#27) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L266) |
| Button(#37) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L285) |
| Button(#25) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L304) |
| Button(#5) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L323) |
| Button(#26) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L342) |
| Button(#4) in CAM.stack | [`OnMouse`](demos/CAM/CAM.stack#L361) |
| Button(PowerSwitch2) in CAM.stack | [`OnOpen`](demos/CAM/CAM.stack#L378), [`Action`](demos/CAM/CAM.stack#L383) |
| Button(#PreviousButton) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L461) |
| Button(#56) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L493) |
| Button(#53) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L570) |
| Button(#60) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L661) |
| Slider(DelaySlider) in CAM.stack | [`SetValue`](demos/CAM/CAM.stack#L685), [`Start`](demos/CAM/CAM.stack#L692), [`Stop`](demos/CAM/CAM.stack#L697) |
| Slider(HeatSlider) in CAM.stack | [`SetValue`](demos/CAM/CAM.stack#L745) |
| Button(#64) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L770) |
| Button(PowerSwitch) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L834) |
| Button(SmallCheckBox) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L864) |
| Button(#61) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L896) |
| List(RuleList) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L949) |
| List(ConfigList) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1006) |
| Button(#62) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1111) |
| PullDown(#18) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1194) |
| PullDown(#19) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1241) |
| Button(RandomButton) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1350) |
| Button(All0Button) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1369) |
| Button(All255Button) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1388) |
| Button(#33) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1428) |
| Slider(#34) in CAM.stack | [`OnOpen`](demos/CAM/CAM.stack#L1449), [`SetValue`](demos/CAM/CAM.stack#L1454) |
| Button(#1) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1501) |
| Button(#3) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1523) |
| Button(#10) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1569) |
| Button(#28) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1641) |
| Button(#68) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1680) |
| Button(#6) in CAM.stack | [`OnMouse`](demos/CAM/CAM.stack#L1699) |
| Button(#9) in CAM.stack | [`OnMouse`](demos/CAM/CAM.stack#L1715) |
| Button(#36) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1863) |
| Slider(#40) in CAM.stack | [`OnOpen`](demos/CAM/CAM.stack#L1883), [`SetValue`](demos/CAM/CAM.stack#L1888) |
| Button(#43) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1934) |
| Button(#44) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1952) |
| Button(#46) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L1971) |
| Button(#48) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L2011) |
| Button(#49) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L2032) |
| Button(#58) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L2074) |
| Button(#59) in CAM.stack | [`Action`](demos/CAM/CAM.stack#L2145) |
| CAMView(CAMView) in LavaLamp.stack | [`Bubble`](demos/CAM/LavaLamp.stack#L96), [`Draw`](demos/CAM/LavaLamp.stack#L105), [`Tick`](demos/CAM/LavaLamp.stack#L107), [`SetSpeed`](demos/CAM/LavaLamp.stack#L111), [`OnOpen`](demos/CAM/LavaLamp.stack#L120), [`OnClose`](demos/CAM/LavaLamp.stack#L129) |
| Button(#52) in LavaLamp.stack | [`Action`](demos/CAM/LavaLamp.stack#L149), [`OnMouse`](demos/CAM/LavaLamp.stack#L153) |
| Field(StackName) in Happy.stack | [`OnStack`](demos/Happy/Happy.stack#L58), [`OnOpen`](demos/Happy/Happy.stack#L62) |
| Button(#IconifyButton) in Happy.stack | [`Action`](demos/Happy/Happy.stack#L87), [`OnMouse`](demos/Happy/Happy.stack#L91) |
| Slider(#SmileSlider) in Happy.stack | [`Action`](demos/Happy/Happy.stack#L163), [`ConvertValue`](demos/Happy/Happy.stack#L167) |
| Stack(HappyProps) in HappyProps.stack | [`Apply`](demos/Happy/HappyProps.stack#L57), [`Done`](demos/Happy/HappyProps.stack#L58), [`Reset`](demos/Happy/HappyProps.stack#L59), [`IconifyStack`](demos/Happy/HappyProps.stack#L61), [`OnOpen`](demos/Happy/HappyProps.stack#L62), [`Move`](demos/Happy/HappyProps.stack#L63), [`ToBack`](demos/Happy/HappyProps.stack#L64), [`ToFront`](demos/Happy/HappyProps.stack#L65) |
| Button(#1) in HappyProps.stack | [`Action`](demos/Happy/HappyProps.stack#L99) |
| Button(#2) in HappyProps.stack | [`Action`](demos/Happy/HappyProps.stack#L117) |
| Button(#3) in HappyProps.stack | [`Action`](demos/Happy/HappyProps.stack#L135) |
| Button(#4) in HappyProps.stack | [`Action`](demos/Happy/HappyProps.stack#L154) |
| Button(#6) in HappyProps.stack | [`Action`](demos/Happy/HappyProps.stack#L172) |
| Slider(Mood) in HappyProps.stack | [`ResetValue`](demos/Happy/HappyProps.stack#L255), [`CurrentValue`](demos/Happy/HappyProps.stack#L259), [`Check`](demos/Happy/HappyProps.stack#L263), [`Apply`](demos/Happy/HappyProps.stack#L267), [`Action`](demos/Happy/HappyProps.stack#L272), [`ConvertValue`](demos/Happy/HappyProps.stack#L279) |
| ColorSelect(EyeColor) in HappyProps.stack | [`ResetValue`](demos/Happy/HappyProps.stack#L306), [`CurrentValue`](demos/Happy/HappyProps.stack#L310), [`Check`](demos/Happy/HappyProps.stack#L314), [`Apply`](demos/Happy/HappyProps.stack#L318), [`Action`](demos/Happy/HappyProps.stack#L322) |
| Happy(Face) in HappyProps.stack | [`ResetValue`](demos/Happy/HappyProps.stack#L344), [`CurrentValue`](demos/Happy/HappyProps.stack#L351), [`Check`](demos/Happy/HappyProps.stack#L355), [`Apply`](demos/Happy/HappyProps.stack#L362) |
| Stack(ClockEditor) in ClockEditor.stack | [`Props`](demos/HyperLook-Clocks/ClockEditor.stack#L70), [`Changed?`](demos/HyperLook-Clocks/ClockEditor.stack#L76), [`AskUser`](demos/HyperLook-Clocks/ClockEditor.stack#L84), [`ReallyReset`](demos/HyperLook-Clocks/ClockEditor.stack#L92), [`Init`](demos/HyperLook-Clocks/ClockEditor.stack#L102), [`Done`](demos/HyperLook-Clocks/ClockEditor.stack#L111), [`Reset`](demos/HyperLook-Clocks/ClockEditor.stack#L115), [`Check`](demos/HyperLook-Clocks/ClockEditor.stack#L119), [`Apply`](demos/HyperLook-Clocks/ClockEditor.stack#L123), [`ReplaceModal`](demos/HyperLook-Clocks/ClockEditor.stack#L146), [`CheckDelete`](demos/HyperLook-Clocks/ClockEditor.stack#L153), [`OnClose`](demos/HyperLook-Clocks/ClockEditor.stack#L161) |
| DrawTool(Face) in ClockEditor.stack | [`ResetValue`](demos/HyperLook-Clocks/ClockEditor.stack#L220), [`CurrentValue`](demos/HyperLook-Clocks/ClockEditor.stack#L221), [`Check`](demos/HyperLook-Clocks/ClockEditor.stack#L222), [`Apply`](demos/HyperLook-Clocks/ClockEditor.stack#L223) |
| DrawTool(HourHand) in ClockEditor.stack | [`ResetValue`](demos/HyperLook-Clocks/ClockEditor.stack#L297), [`CurrentValue`](demos/HyperLook-Clocks/ClockEditor.stack#L298), [`Check`](demos/HyperLook-Clocks/ClockEditor.stack#L299), [`Apply`](demos/HyperLook-Clocks/ClockEditor.stack#L300) |
| DrawTool(MinuteHand) in ClockEditor.stack | [`ResetValue`](demos/HyperLook-Clocks/ClockEditor.stack#L348), [`CurrentValue`](demos/HyperLook-Clocks/ClockEditor.stack#L349), [`Check`](demos/HyperLook-Clocks/ClockEditor.stack#L350), [`Apply`](demos/HyperLook-Clocks/ClockEditor.stack#L351) |
| Button(#1) in ClockEditor.stack | [`Action`](demos/HyperLook-Clocks/ClockEditor.stack#L377) |
| Button(#2) in ClockEditor.stack | [`Action`](demos/HyperLook-Clocks/ClockEditor.stack#L395) |
| Button(#3) in ClockEditor.stack | [`Action`](demos/HyperLook-Clocks/ClockEditor.stack#L413) |
| Field(StackName) in NeatClocks.stack | [`OnStack`](demos/HyperLook-Clocks/NeatClocks.stack#L57), [`OnOpen`](demos/HyperLook-Clocks/NeatClocks.stack#L61) |
| Button(#IconifyButton) in NeatClocks.stack | [`Action`](demos/HyperLook-Clocks/NeatClocks.stack#L87), [`OnMouse`](demos/HyperLook-Clocks/NeatClocks.stack#L91) |
| Button(#1) in NeatClocks.stack | [`Action`](demos/HyperLook-Clocks/NeatClocks.stack#L407) |
| Button(#2) in NeatClocks.stack | [`Action`](demos/HyperLook-Clocks/NeatClocks.stack#L439) |
| Button(ResizeCircle) in RoundClock.stack | [`OnMouse`](demos/HyperLook-Clocks/RoundClock.stack#L89) |
| Clock(Roman) in RoundClock.stack | [`OnMouse`](demos/HyperLook-Clocks/RoundClock.stack#L121) |

## HyperLook messages

Each message sent with `Send`: the classes and scripts that answer it, then where it is sent.

| Message | Answered by | Sent from |
|---|---|---|
| `AcceptAscii` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L732) | [CardObject.class:633](HyperLook/src/HyperLook/CardObject.class#L633), [DrawTool.class:3957](HyperLook/src/HyperLook/DrawTool.class#L3957), [Field.class:774](HyperLook/src/HyperLook/Field.class#L774), [Field.class:915](HyperLook/src/HyperLook/Field.class#L915) and 3 more |
| `AcceptFocus` | [CardObject](HyperLook/src/HyperLook/CardObject.class#L632), [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L3954), [Field](HyperLook/src/HyperLook/Field.class#L771), [Text](HyperLook/src/HyperLook/Text.class#L1448) | [CardObject.class:417](HyperLook/src/HyperLook/CardObject.class#L417), [StackFrame.class:763](HyperLook/src/HyperLook/StackFrame.class#L763), [StackFrame.class:773](HyperLook/src/HyperLook/StackFrame.class#L773) |
| `Action` | [PieMenu](SimCity/Stacks/PieMenu.class#L179), [SimCityFundSlider](SimCity/Stacks/SimCityFundSlider.class#L154), [SimCityMenuButton](SimCity/Stacks/SimCityMenuButton.class#L216), [SimCityPushButton](SimCity/Stacks/SimCityPushButton.class#L72), [SimCitySettings](SimCity/Stacks/SimCitySettings.class#L138), [SimCityTextField](SimCity/Stacks/SimCityTextField.class#L79) and 306 more | [Button.class:260](HyperLook/src/HyperLook/Button.class#L260), [Button.class:276](HyperLook/src/HyperLook/Button.class#L276), [Button.class:296](HyperLook/src/HyperLook/Button.class#L296), [Button.class:299](HyperLook/src/HyperLook/Button.class#L299) and 56 more |
| `Action2` | [List(Dirs)](HyperLook/stacks/system/OpenDir.stack#L204), [List(Dirs)](HyperLook/stacks/system/OpenFile.stack#L273), [List(UserFiles)](HyperLook/stacks/system/ResourceMgr.stack#L459), [List(OtherFiles)](HyperLook/stacks/system/ResourceMgr.stack#L700), [List(Conflicts)](HyperLook/stacks/system/ResourceMgr.stack#L784), [List(Dirs)](HyperLook/stacks/system/SaveFile.stack#L270) and 1 more | [List.class:505](HyperLook/src/HyperLook/List.class#L505) |
| `Apply` | [Stack(Input)](HyperLook/stacks/system/Input.stack#L64), [Stack(SystemProps)](HyperLook/stacks/system/SystemProps.stack#L81), [Text(FontList)](HyperLook/stacks/system/SystemProps.stack#L252), [Field(Printer)](HyperLook/stacks/system/SystemProps.stack#L329), [Slider(ScrollThresh)](HyperLook/stacks/system/SystemProps.stack#L385), [Slider(ScrollDelay)](HyperLook/stacks/system/SystemProps.stack#L436) and 16 more | [PieMenuProps.stack:428](SimCity/Stacks/PieMenuProps.stack#L428), [HappyProps.stack:57](demos/Happy/HappyProps.stack#L57), [HappyProps.stack:118](demos/Happy/HappyProps.stack#L118), [ClockEditor.stack:396](demos/HyperLook-Clocks/ClockEditor.stack#L396) |
| `AutoGotoClick` | [script SimCitySurveyor.script](SimCity/Stacks/SimCitySurveyor.script#L57) | [SimCitySurveyor.stack:479](SimCity/Stacks/SimCitySurveyor.stack#L479), [SimCitySurveyor.stack:831](SimCity/Stacks/SimCitySurveyor.stack#L831), [SimCitySurveyor.stack:896](SimCity/Stacks/SimCitySurveyor.stack#L896), [SimCitySurveyor.stack:960](SimCity/Stacks/SimCitySurveyor.stack#L960) |
| `BackInfo` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L267), [Card](HyperLook/src/HyperLook/Card.class#L155), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L949) | [StackFrame.class:949](HyperLook/src/HyperLook/StackFrame.class#L949) |
| `ChangeMagnification` | [SimCityEditorView](SimCity/Stacks/SimCityEditorView.class#L152) | [SimCityEditor.stack:823](SimCity/Stacks/SimCityEditor.stack#L823), [SimCityEditor.stack:829](SimCity/Stacks/SimCityEditor.stack#L829), [SimCitySurveyor.stack:535](SimCity/Stacks/SimCitySurveyor.stack#L535), [SimCitySurveyor.stack:541](SimCity/Stacks/SimCitySurveyor.stack#L541) |
| `CheckConflicts` | [List(UserFiles)](HyperLook/stacks/system/ResourceMgr.stack#L474), [List(OtherFiles)](HyperLook/stacks/system/ResourceMgr.stack#L715), [Field(ResFile)](HyperLook/stacks/system/ResourceMgr.stack#L917) | [ResourceMgr.stack:506](HyperLook/stacks/system/ResourceMgr.stack#L506), [ResourceMgr.stack:748](HyperLook/stacks/system/ResourceMgr.stack#L748) |
| `CheckDelete` | [Stack(SystemProps)](HyperLook/stacks/system/SystemProps.stack#L93), [Stack(PieMenuProps)](SimCity/Stacks/PieMenuProps.stack#L165), [Stack(ClockEditor)](demos/HyperLook-Clocks/ClockEditor.stack#L153) | [Card.class:130](HyperLook/src/HyperLook/Card.class#L130), [Card.class:131](HyperLook/src/HyperLook/Card.class#L131), [CardObject.class:387](HyperLook/src/HyperLook/CardObject.class#L387), [CardObject.class:388](HyperLook/src/HyperLook/CardObject.class#L388) and 1 more |
| `CheckLicense` | — | [SimCity.script:296](SimCity/Stacks/SimCity.script#L296), [SimCity.script:304](SimCity/Stacks/SimCity.script#L304), [SimCity.script:683](SimCity/Stacks/SimCity.script#L683), [SimCityNotice.stack:1851](SimCity/Stacks/SimCityNotice.stack#L1851) |
| `Clear` | [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L2201), [Field](HyperLook/src/HyperLook/Field.class#L610), [Text](HyperLook/src/HyperLook/Text.class#L1139), [Card(#9)](HyperLook/stacks/misc/Notepad.stack#L170) | [Notepad.stack:186](HyperLook/stacks/misc/Notepad.stack#L186), [Notepad.stack:207](HyperLook/stacks/misc/Notepad.stack#L207) |
| `ClearObj` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L154), [CardObject](HyperLook/src/HyperLook/CardObject.class#L398) | [CardObject.class:232](HyperLook/src/HyperLook/CardObject.class#L232), [CardObject.class:242](HyperLook/src/HyperLook/CardObject.class#L242), [CardObject.class:252](HyperLook/src/HyperLook/CardObject.class#L252), [CardObject.class:400](HyperLook/src/HyperLook/CardObject.class#L400) |
| `ClientMgr` | — | [stackio.ps:77](HyperLook/src/HyperLook/stackio.ps#L77) |
| `ClipboardEmpty` | — | [Clipboard.stack:233](HyperLook/stacks/system/Clipboard.stack#L233) |
| `ClipboardWrongType` | — | [Clipboard.stack:230](HyperLook/stacks/system/Clipboard.stack#L230) |
| `ClipChanged` | [SimCityEditorView](SimCity/Stacks/SimCityEditorView.class#L225) | [SimCityEditor.stack:824](SimCity/Stacks/SimCityEditor.stack#L824), [SimCityEditor.stack:830](SimCity/Stacks/SimCityEditor.stack#L830), [SimCityEditor.stack:930](SimCity/Stacks/SimCityEditor.stack#L930), [SimCitySurveyor.stack:536](SimCity/Stacks/SimCitySurveyor.stack#L536) and 2 more |
| `ClipToRects` | — | [SimCityEditorView.class:262](SimCity/Stacks/SimCityEditorView.class#L262) |
| `CloseDrawing` | [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L4265), [Stack(HyperDraw)](HyperLook/stacks/system/HyperDraw.stack#L41) | [HyperDraw.stack:38](HyperLook/stacks/system/HyperDraw.stack#L38) |
| `Connected` | — | [StackFrame.class:533](HyperLook/src/HyperLook/StackFrame.class#L533) |
| `ConnectModel` | [SimCityEditorView](SimCity/Stacks/SimCityEditorView.class#L127), [SimCityMapView](SimCity/Stacks/SimCityMapView.class#L44), [CAMView](demos/CAM/CAMView.class#L20) | [SimCityEditor.script:55](SimCity/Stacks/SimCityEditor.script#L55), [SimCityMap.script:30](SimCity/Stacks/SimCityMap.script#L30), [CAM.stack:85](demos/CAM/CAM.stack#L85) |
| `CopyAsDrawing` | [CardObject](HyperLook/src/HyperLook/CardObject.class#L525), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L852) | [CAM.stack:1502](demos/CAM/CAM.stack#L1502), [CAM.stack:2012](demos/CAM/CAM.stack#L2012) |
| `CopyCard` | [Card](HyperLook/src/HyperLook/Card.class#L97), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L158) | [StackFrame.class:158](HyperLook/src/HyperLook/StackFrame.class#L158), [Notepad.stack:184](HyperLook/stacks/misc/Notepad.stack#L184) |
| `CurrentMethodNames` | — | [DocBrowser.script:33](HyperLook/stacks/system/DocBrowser.script#L33) |
| `Damage` | [CardObject](HyperLook/src/HyperLook/CardObject.class#L197) | [BackGround.class:167](HyperLook/src/HyperLook/BackGround.class#L167), [CardObject.class:416](HyperLook/src/HyperLook/CardObject.class#L416), [stackio.ps:624](HyperLook/src/HyperLook/stackio.ps#L624), [stackio.ps:633](HyperLook/src/HyperLook/stackio.ps#L633) and 5 more |
| `DelDir` | [List(UserResourceField)](HyperLook/stacks/system/ResourceMgr.stack#L296) | [ResourceMgr.stack:366](HyperLook/stacks/system/ResourceMgr.stack#L366) |
| `DeleteCard` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L653) | [Notepad.stack:229](HyperLook/stacks/misc/Notepad.stack#L229) |
| `DeSelectObject` | [StackEditor](HyperLook/src/HyperLook/StackEditor.class#L119), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L716) | [CardObject.class:399](HyperLook/src/HyperLook/CardObject.class#L399), [StackFrame.class:716](HyperLook/src/HyperLook/StackFrame.class#L716) |
| `destroyobj` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L175), [Card](HyperLook/src/HyperLook/Card.class#L129), [CardObject](HyperLook/src/HyperLook/CardObject.class#L386), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L141) | [Card.class:108](HyperLook/src/HyperLook/Card.class#L108) |
| `DocumentClassMethod` | [script DocBrowser.script](HyperLook/stacks/system/DocBrowser.script#L29) | [PostScriptError.stack:101](HyperLook/stacks/system/PostScriptError.stack#L101) |
| `DoGetKey` | [script SimCity.script](SimCity/Stacks/SimCity.script#L315) | [SimCityEditor.stack:1049](SimCity/Stacks/SimCityEditor.stack#L1049), [SimCityMap.stack:1713](SimCity/Stacks/SimCityMap.stack#L1713), [SimCityNotice.stack:3885](SimCity/Stacks/SimCityNotice.stack#L3885) |
| `DoIt` | [RootObject](HyperLook/src/HyperLook/RootObject.class#L311) | [StackFrame.class:170](HyperLook/src/HyperLook/StackFrame.class#L170), [tntcanvas.ps:246](HyperLook/src/HyperLook/tntcanvas.ps#L246), [tntmenu.ps:329](HyperLook/src/HyperLook/tntmenu.ps#L329), [tntmenu.ps:459](HyperLook/src/HyperLook/tntmenu.ps#L459) and 9 more |
| `DoLoadCity` | [script SimCity.script](SimCity/Stacks/SimCity.script#L271) | [SimCityEditor.stack:1045](SimCity/Stacks/SimCityEditor.stack#L1045), [SimCityMap.stack:699](SimCity/Stacks/SimCityMap.stack#L699) |
| `DoLoadScenario` | [script SimCity.script](SimCity/Stacks/SimCity.script#L250) | [SimCityEditor.stack:1043](SimCity/Stacks/SimCityEditor.stack#L1043) |
| `Done` | [Stack(ResourceMgr)](HyperLook/stacks/system/ResourceMgr.stack#L198), [Field(ResFile)](HyperLook/stacks/system/ResourceMgr.stack#L908), [Field(Used)](HyperLook/stacks/system/ResourceMgr.stack#L1030), [Stack(SystemProps)](HyperLook/stacks/system/SystemProps.stack#L89), [Stack(PieMenuProps)](SimCity/Stacks/PieMenuProps.stack#L111), [Stack(HappyProps)](demos/Happy/HappyProps.stack#L58) and 1 more | [PieMenuProps.stack:443](SimCity/Stacks/PieMenuProps.stack#L443), [HappyProps.stack:58](demos/Happy/HappyProps.stack#L58), [HappyProps.stack:136](demos/Happy/HappyProps.stack#L136), [ClockEditor.stack:414](demos/HyperLook-Clocks/ClockEditor.stack#L414) |
| `DoPrintCity` | [script SimCity.script](SimCity/Stacks/SimCity.script#L674) | [SimCityEditor.stack:1048](SimCity/Stacks/SimCityEditor.stack#L1048) |
| `DoQuitSimCity` | [script SimCity.script](SimCity/Stacks/SimCity.script#L316) | [SimCityEditor.stack:1050](SimCity/Stacks/SimCityEditor.stack#L1050), [SimCityWMMenu.script:47](SimCity/Stacks/SimCityWMMenu.script#L47) |
| `DoSaveCity` | [script SimCity.script](SimCity/Stacks/SimCity.script#L296) | [SimCityEditor.stack:1046](SimCity/Stacks/SimCityEditor.stack#L1046), [SimCityNotice.stack:1214](SimCity/Stacks/SimCityNotice.stack#L1214) |
| `DoSaveCityAs` | [script SimCity.script](SimCity/Stacks/SimCity.script#L299) | [SimCityEditor.stack:1047](SimCity/Stacks/SimCityEditor.stack#L1047) |
| `DoSearch` | [Field(ResFile)](HyperLook/stacks/system/ResourceMgr.stack#L912), [Field(Used)](HyperLook/stacks/system/ResourceMgr.stack#L1034) | [ResourceMgr.stack:1062](HyperLook/stacks/system/ResourceMgr.stack#L1062) |
| `DoSetWandState` | [script SimCityEditor.script](SimCity/Stacks/SimCityEditor.script#L153) | [SimCityEditorPallet.script:41](SimCity/Stacks/SimCityEditorPallet.script#L41), [SimCityPieMenu.class:184](SimCity/Stacks/SimCityPieMenu.class#L184) |
| `DoStartNewCity` | [script SimCity.script](SimCity/Stacks/SimCity.script#L217) | [SimCityEditor.stack:1044](SimCity/Stacks/SimCityEditor.stack#L1044), [SimCityMap.stack:647](SimCity/Stacks/SimCityMap.stack#L647) |
| `Draw` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L126), [Button](HyperLook/src/HyperLook/Button.class#L189), [CardObject](HyperLook/src/HyperLook/CardObject.class#L376), [ColorSelect](HyperLook/src/HyperLook/ColorSelect.class#L100), [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L3845), [Field](HyperLook/src/HyperLook/Field.class#L437) and 25 more | [Card.class:117](HyperLook/src/HyperLook/Card.class#L117), [CardObject.class:185](HyperLook/src/HyperLook/CardObject.class#L185), [StackFrame.class:599](HyperLook/src/HyperLook/StackFrame.class#L599), [StackFrame.class:602](HyperLook/src/HyperLook/StackFrame.class#L602) and 9 more |
| `DrawAll` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L131) | [BackGround.class:126](HyperLook/src/HyperLook/BackGround.class#L126), [StackFrame.class:442](HyperLook/src/HyperLook/StackFrame.class#L442), [StackFrame.class:597](HyperLook/src/HyperLook/StackFrame.class#L597) |
| `DrawSelect` | [Stack](HyperLook/src/HyperLook/Stack.class#L300), [StackEditor](HyperLook/src/HyperLook/StackEditor.class#L89), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L448) | [StackFrame.class:448](HyperLook/src/HyperLook/StackFrame.class#L448) |
| `EditModeOff` | [StackEditor](HyperLook/src/HyperLook/StackEditor.class#L88) | [StackFrame.class:714](HyperLook/src/HyperLook/StackFrame.class#L714) |
| `EditModeOn` | [StackEditor](HyperLook/src/HyperLook/StackEditor.class#L85) | [StackFrame.class:711](HyperLook/src/HyperLook/StackFrame.class#L711) |
| `Error` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L952), [Stack(PostScriptError)](HyperLook/stacks/system/PostScriptError.stack#L53) | [class.ps:334](HyperLook/src/HyperLook/class.ps#L334) |
| `FocusForward` | [CardObject](HyperLook/src/HyperLook/CardObject.class#L627), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L771) | [CardObject.class:627](HyperLook/src/HyperLook/CardObject.class#L627) |
| `GameStarted` | — | [SimCity.script:171](SimCity/Stacks/SimCity.script#L171) |
| `GenDraw` | [CardObject](HyperLook/src/HyperLook/CardObject.class#L515), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L893), [SharedView](SimCity/Stacks/SharedView.class#L81), [CAMView](demos/CAM/CAMView.class#L133), [SharedView](demos/CAM/SharedView.class#L73) | [StackFrame.class:906](HyperLook/src/HyperLook/StackFrame.class#L906), [StackFrame.class:909](HyperLook/src/HyperLook/StackFrame.class#L909), [StackFrame.class:912](HyperLook/src/HyperLook/StackFrame.class#L912) |
| `GenerateCityImage` | — | [SimCity.script:456](SimCity/Stacks/SimCity.script#L456) |
| `GenerateNewCity` | — | [SimCityMap.stack:1907](SimCity/Stacks/SimCityMap.stack#L1907), [SimCity.script:220](SimCity/Stacks/SimCity.script#L220), [SimCity.script:233](SimCity/Stacks/SimCity.script#L233) |
| `Get` | [Stack(Clipboard)](HyperLook/stacks/system/Clipboard.stack#L215) | [DrawTool.class:2297](HyperLook/src/HyperLook/DrawTool.class#L2297), [StackFrame.class:669](HyperLook/src/HyperLook/StackFrame.class#L669), [CAMView.class:116](demos/CAM/CAMView.class#L116) |
| `GoCard` | [Button(CCanvas)](HyperLook/stacks/system/Clipboard.stack#L415) | [Clipboard.stack:258](HyperLook/stacks/system/Clipboard.stack#L258) |
| `GoHome` | [Button(CCanvas)](HyperLook/stacks/system/Clipboard.stack#L388) | [Clipboard.stack:242](HyperLook/stacks/system/Clipboard.stack#L242) |
| `GoHomeCard` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L612), [Stack(Clipboard)](HyperLook/stacks/system/Clipboard.stack#L241) | [StackFrame.class:231](HyperLook/src/HyperLook/StackFrame.class#L231) |
| `GoLast` | [Button(CCanvas)](HyperLook/stacks/system/Clipboard.stack#L409) | [Clipboard.stack:254](HyperLook/stacks/system/Clipboard.stack#L254) |
| `GoLastCard` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L615), [Stack(Clipboard)](HyperLook/stacks/system/Clipboard.stack#L253) | [StackFrame.class:234](HyperLook/src/HyperLook/StackFrame.class#L234) |
| `GoNext` | [Button(CCanvas)](HyperLook/stacks/system/Clipboard.stack#L397) | [Clipboard.stack:246](HyperLook/stacks/system/Clipboard.stack#L246) |
| `GoNextCard` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L620), [Stack(Clipboard)](HyperLook/stacks/system/Clipboard.stack#L245) | [StackFrame.class:233](HyperLook/src/HyperLook/StackFrame.class#L233) |
| `GoPrev` | [Button(CCanvas)](HyperLook/stacks/system/Clipboard.stack#L402) | [Clipboard.stack:250](HyperLook/stacks/system/Clipboard.stack#L250) |
| `GoPreviousCard` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L625), [Stack(Clipboard)](HyperLook/stacks/system/Clipboard.stack#L249) | [StackFrame.class:232](HyperLook/src/HyperLook/StackFrame.class#L232) |
| `GotoCard` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L543), [Stack(Clipboard)](HyperLook/stacks/system/Clipboard.stack#L257) | [SimCity.script:190](SimCity/Stacks/SimCity.script#L190), [SimCity.script:192](SimCity/Stacks/SimCity.script#L192), [SimCity.script:206](SimCity/Stacks/SimCity.script#L206), [SimCity.script:208](SimCity/Stacks/SimCity.script#L208) and 39 more |
| `GoWithTheseFigures` | — | [SimCityBudget.stack:1247](SimCity/Stacks/SimCityBudget.stack#L1247) |
| `Grab` | [Button(Pict)](HyperLook/stacks/system/Help.stack#L158) | [Help.stack:27](HyperLook/stacks/system/Help.stack#L27) |
| `GraphMe` | [script SimCityGraphPlot.script](SimCity/Stacks/SimCityGraphPlot.script#L101) | [SimCityGraph.stack:462](SimCity/Stacks/SimCityGraph.stack#L462), [SimCityGraph.stack:502](SimCity/Stacks/SimCityGraph.stack#L502), [SimCityGraph.stack:541](SimCity/Stacks/SimCityGraph.stack#L541), [SimCityGraph.stack:581](SimCity/Stacks/SimCityGraph.stack#L581) and 2 more |
| `Hide` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L97), [CardObject](HyperLook/src/HyperLook/CardObject.class#L208), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L502), [PieMenu](SimCity/Stacks/PieMenu.class#L93), [SimCityPanel](SimCity/Stacks/SimCityPanel.class#L95), [SimCityPieMenu](SimCity/Stacks/SimCityPieMenu.class#L59) | [stackio.ps:481](HyperLook/src/HyperLook/stackio.ps#L481), [SimCity.stack:355](SimCity/Stacks/SimCity.stack#L355), [SimCityBudget.stack:1249](SimCity/Stacks/SimCityBudget.stack#L1249), [SimCityWMMenu.script:46](SimCity/Stacks/SimCityWMMenu.script#L46) |
| `HideHilite` | [StackEditor](HyperLook/src/HyperLook/StackEditor.class#L121), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L717) | [StackFrame.class:717](HyperLook/src/HyperLook/StackFrame.class#L717), [PieMenuProps.stack:137](SimCity/Stacks/PieMenuProps.stack#L137), [ClockEditor.stack:125](demos/HyperLook-Clocks/ClockEditor.stack#L125) |
| `HyperDrawCityView` | [script SimCity.script](SimCity/Stacks/SimCity.script#L433) | [SimCityNotice.stack:1543](SimCity/Stacks/SimCityNotice.stack#L1543) |
| `HyperDrawLargeMap` | [script SimCity.script](SimCity/Stacks/SimCity.script#L429) | [SimCityNotice.stack:1482](SimCity/Stacks/SimCityNotice.stack#L1482) |
| `HyperDrawSmallMap` | [script SimCity.script](SimCity/Stacks/SimCity.script#L430) | [SimCityNotice.stack:1502](SimCity/Stacks/SimCityNotice.stack#L1502) |
| `IconifyStack` | [Stack](HyperLook/src/HyperLook/Stack.class#L537), [Stack(SystemProps)](HyperLook/stacks/system/SystemProps.stack#L102), [Stack(HappyProps)](demos/Happy/HappyProps.stack#L61) | [ButtonIdeas.stack:56](HyperLook/stacks/misc/ButtonIdeas.stack#L56), [ButtonIdeas.stack:833](HyperLook/stacks/misc/ButtonIdeas.stack#L833), [Clocks.stack:263](HyperLook/stacks/misc/Clocks.stack#L263), [PrinterQueue.stack:36](HyperLook/stacks/misc/PrinterQueue.stack#L36) and 17 more |
| `Ind` | — | [SimCityGraphPlot.script:81](SimCity/Stacks/SimCityGraphPlot.script#L81) |
| `Info` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L264), [Card](HyperLook/src/HyperLook/Card.class#L144), [CardObject](HyperLook/src/HyperLook/CardObject.class#L647), [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L997), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L939) | [BackGround.class:267](HyperLook/src/HyperLook/BackGround.class#L267), [Card.class:147](HyperLook/src/HyperLook/Card.class#L147), [StackFrame.class:942](HyperLook/src/HyperLook/StackFrame.class#L942) |
| `Init` | [Stack(Confirm)](HyperLook/stacks/system/Confirm.stack#L42), [Stack(ExitHyperLook)](HyperLook/stacks/system/ExitHyperLook.stack#L47), [Stack(Help)](HyperLook/stacks/system/Help.stack#L24), [Stack(Input)](HyperLook/stacks/system/Input.stack#L45), [Stack(Message)](HyperLook/stacks/system/Message.stack#L22), [Stack(OpenDir)](HyperLook/stacks/system/OpenDir.stack#L75) and 9 more | [BackGround.class:264](HyperLook/src/HyperLook/BackGround.class#L264), [BackGround.class:279](HyperLook/src/HyperLook/BackGround.class#L279), [Card.class:144](HyperLook/src/HyperLook/Card.class#L144), [CardObject.class:549](HyperLook/src/HyperLook/CardObject.class#L549) and 27 more |
| `InitGame` | [script SimCityEditor.script](SimCity/Stacks/SimCityEditor.script#L58), [script SimCityEditorPallet.script](SimCity/Stacks/SimCityEditorPallet.script#L35), [script SimCityMap.script](SimCity/Stacks/SimCityMap.script#L33), [script SimCityMapPallet.script](SimCity/Stacks/SimCityMapPallet.script#L45), [script SimCityNotice.script](SimCity/Stacks/SimCityNotice.script#L46) | [SimCity.script:183](SimCity/Stacks/SimCity.script#L183), [SimCityEditor.script:59](SimCity/Stacks/SimCityEditor.script#L59), [SimCityMap.script:33](SimCity/Stacks/SimCityMap.script#L33), [SimCity.script:194](SimCity/Stacks/SimCity.script#L194) and 3 more |
| `InitResponse` | [Stack(Confirm)](HyperLook/stacks/system/Confirm.stack#L34), [Stack(Input)](HyperLook/stacks/system/Input.stack#L36), [Stack(OpenDir)](HyperLook/stacks/system/OpenDir.stack#L56), [Stack(OpenFile)](HyperLook/stacks/system/OpenFile.stack#L52), [Stack(SaveFile)](HyperLook/stacks/system/SaveFile.stack#L50) | [DrawTool.class:4269](HyperLook/src/HyperLook/DrawTool.class#L4269), [DrawTool.class:4279](HyperLook/src/HyperLook/DrawTool.class#L4279), [DrawTool.class:4289](HyperLook/src/HyperLook/DrawTool.class#L4289), [DrawTool.class:4303](HyperLook/src/HyperLook/DrawTool.class#L4303) and 17 more |
| `InstallKey` | — | [SimCityNotice.stack:1849](SimCity/Stacks/SimCityNotice.stack#L1849) |
| `JournalSend` | [Stack(CAM)](demos/CAM/CAM.stack#L69) | [CAM.stack:688](demos/CAM/CAM.stack#L688), [CAM.stack:698](demos/CAM/CAM.stack#L698), [CAM.stack:747](demos/CAM/CAM.stack#L747), [CAM.stack:951](demos/CAM/CAM.stack#L951) and 8 more |
| `JustSetWandStateToo` | [SimCityEditorView](SimCity/Stacks/SimCityEditorView.class#L366) | [SimCityEditor.script:161](SimCity/Stacks/SimCityEditor.script#L161) |
| `KeyDown` | — | [SimCityEditor.script:71](SimCity/Stacks/SimCityEditor.script#L71) |
| `KeyUp` | — | [SimCityEditor.script:76](SimCity/Stacks/SimCityEditor.script#L76) |
| `LoadCity` | — | [SimCity.script:279](SimCity/Stacks/SimCity.script#L279) |
| `LoadScenario` | — | [SimCityNotice.stack:2006](SimCity/Stacks/SimCityNotice.stack#L2006), [SimCityNotice.stack:2075](SimCity/Stacks/SimCityNotice.stack#L2075), [SimCityNotice.stack:2142](SimCity/Stacks/SimCityNotice.stack#L2142), [SimCityNotice.stack:2211](SimCity/Stacks/SimCityNotice.stack#L2211) and 4 more |
| `MakeAirCrash` | — | [SimCityEditor.stack:1166](SimCity/Stacks/SimCityEditor.stack#L1166) |
| `MakeEarthquake` | — | [SimCity.script:397](SimCity/Stacks/SimCity.script#L397), [SimCityEditor.stack:1168](SimCity/Stacks/SimCityEditor.stack#L1168), [SimCityNotice.stack:1987](SimCity/Stacks/SimCityNotice.stack#L1987) |
| `MakeFire` | — | [SimCityEditor.stack:1164](SimCity/Stacks/SimCityEditor.stack#L1164) |
| `MakeFlood` | — | [SimCityEditor.stack:1165](SimCity/Stacks/SimCityEditor.stack#L1165) |
| `MakeMeltdown` | — | [SimCityEditor.stack:1169](SimCity/Stacks/SimCityEditor.stack#L1169) |
| `MakeMonster` | — | [SimCity.script:395](SimCity/Stacks/SimCity.script#L395), [SimCityEditor.stack:1163](SimCity/Stacks/SimCityEditor.stack#L1163) |
| `MakeSound` | [script SimCity.script](SimCity/Stacks/SimCity.script#L338) | [SimCity.stack:718](SimCity/Stacks/SimCity.stack#L718), [SimCity.stack:845](SimCity/Stacks/SimCity.stack#L845), [SimCity.stack:906](SimCity/Stacks/SimCity.stack#L906), [SimCityEditor.stack:562](SimCity/Stacks/SimCityEditor.stack#L562) and 13 more |
| `MakeTornado` | — | [SimCity.script:395](SimCity/Stacks/SimCity.script#L395), [SimCityEditor.stack:1167](SimCity/Stacks/SimCityEditor.stack#L1167) |
| `Move` | [CardObject](HyperLook/src/HyperLook/CardObject.class#L282), [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L534), [Stack](HyperLook/src/HyperLook/Stack.class#L323), [ClassPieMenu](SimCity/Stacks/pie.ps#L137), [Stack(HappyProps)](demos/Happy/HappyProps.stack#L63) | [Stack.class:475](HyperLook/src/HyperLook/Stack.class#L475), [HappyProps.stack:63](demos/Happy/HappyProps.stack#L63) |
| `MoveStackCanvas` | [Stack](HyperLook/src/HyperLook/Stack.class#L479) | [SimCityCorner.script:26](SimCity/Stacks/SimCityCorner.script#L26), [SimCityEdge.script:23](SimCity/Stacks/SimCityEdge.script#L23) |
| `NameChange` | — | [StackFrame.class:826](HyperLook/src/HyperLook/StackFrame.class#L826), [StackFrame.class:840](HyperLook/src/HyperLook/StackFrame.class#L840), [StackFrame.class:842](HyperLook/src/HyperLook/StackFrame.class#L842) |
| `NameObject` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L834) | [stackio.ps:353](HyperLook/src/HyperLook/stackio.ps#L353) |
| `NearSelect` | [List(Dirs)](HyperLook/stacks/system/OpenDir.stack#L208), [List(Dirs)](HyperLook/stacks/system/OpenFile.stack#L277), [List(Dirs)](HyperLook/stacks/system/SaveFile.stack#L274) | [OpenDir.stack:275](HyperLook/stacks/system/OpenDir.stack#L275), [OpenFile.stack:345](HyperLook/stacks/system/OpenFile.stack#L345), [SaveFile.stack:347](HyperLook/stacks/system/SaveFile.stack#L347) |
| `NewObjName` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L822) | [Card.class:113](HyperLook/src/HyperLook/Card.class#L113) |
| `ObjectToBack` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L191) | [CardObject.class:225](HyperLook/src/HyperLook/CardObject.class#L225) |
| `ObjectToFront` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L184) | [CardObject.class:222](HyperLook/src/HyperLook/CardObject.class#L222) |
| `OnAdjust` | [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L4127), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L205), [CAMView](demos/CAM/CAMView.class#L57) | [StackFrame.class:201](HyperLook/src/HyperLook/StackFrame.class#L201) |
| `OnClose` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L103), [CardObject](HyperLook/src/HyperLook/CardObject.class#L157), [PieMenu](SimCity/Stacks/PieMenu.class#L101), [SharedView](SimCity/Stacks/SharedView.class#L159), [SimCityEditorView](SimCity/Stacks/SimCityEditorView.class#L157), [SimCityMenuButton](SimCity/Stacks/SimCityMenuButton.class#L143) and 29 more | [BackGround.class:114](HyperLook/src/HyperLook/BackGround.class#L114), [CardObject.class:212](HyperLook/src/HyperLook/CardObject.class#L212), [CardObject.class:414](HyperLook/src/HyperLook/CardObject.class#L414), [PieMenu.class:97](SimCity/Stacks/PieMenu.class#L97) and 5 more |
| `OnCloseAll` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L461) | [StackFrame.class:509](HyperLook/src/HyperLook/StackFrame.class#L509), [StackFrame.class:569](HyperLook/src/HyperLook/StackFrame.class#L569) |
| `OnHelp` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L278), [CardObject](HyperLook/src/HyperLook/CardObject.class#L671), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L168) | [CardObject.class:672](HyperLook/src/HyperLook/CardObject.class#L672), [StackFrame.class:162](HyperLook/src/HyperLook/StackFrame.class#L162) |
| `OnMenu` | [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L4173), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L215) | [StackFrame.class:211](HyperLook/src/HyperLook/StackFrame.class#L211) |
| `OnMeta` | [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L4190), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L227) | [StackFrame.class:220](HyperLook/src/HyperLook/StackFrame.class#L220) |
| `OnMouse` | [Button](HyperLook/src/HyperLook/Button.class#L253), [CardObject](HyperLook/src/HyperLook/CardObject.class#L572), [ColorSelect](HyperLook/src/HyperLook/ColorSelect.class#L118), [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L4081), [Field](HyperLook/src/HyperLook/Field.class#L871), [PullDown](HyperLook/src/HyperLook/PullDown.class#L272) and 150 more | [Field.class:872](HyperLook/src/HyperLook/Field.class#L872), [Field.class:939](HyperLook/src/HyperLook/Field.class#L939), [GraphObject.class:237](HyperLook/src/HyperLook/GraphObject.class#L237), [Text.class:1121](HyperLook/src/HyperLook/Text.class#L1121) and 1 more |
| `OnMouseEnter` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L185) | [Stack.class:379](HyperLook/src/HyperLook/Stack.class#L379) |
| `OnMouseExit` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L188) | [Stack.class:383](HyperLook/src/HyperLook/Stack.class#L383) |
| `OnOpen` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L100), [CardObject](HyperLook/src/HyperLook/CardObject.class#L154), [PieMenu](SimCity/Stacks/PieMenu.class#L100), [SharedView](SimCity/Stacks/SharedView.class#L158), [SimCityEditorView](SimCity/Stacks/SimCityEditorView.class#L156), [SimCityMapView](SimCity/Stacks/SimCityMapView.class#L56) and 82 more | [BackGround.class:116](HyperLook/src/HyperLook/BackGround.class#L116), [CardObject.class:202](HyperLook/src/HyperLook/CardObject.class#L202), [CardObject.class:416](HyperLook/src/HyperLook/CardObject.class#L416), [DocBrowser.stack:324](HyperLook/stacks/system/DocBrowser.stack#L324) and 10 more |
| `OnOpenAll` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L452) | [StackFrame.class:484](HyperLook/src/HyperLook/StackFrame.class#L484), [StackFrame.class:589](HyperLook/src/HyperLook/StackFrame.class#L589) |
| `OnProps` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L179), [Clock](demos/HyperLook-Clocks/Clock.class#L143) | [StackFrame.class:176](HyperLook/src/HyperLook/StackFrame.class#L176) |
| `OnSize` | [CardObject](HyperLook/src/HyperLook/CardObject.class#L575), [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L4685), [Field](HyperLook/src/HyperLook/Field.class#L263), [PullDown](HyperLook/src/HyperLook/PullDown.class#L283), [Text](HyperLook/src/HyperLook/Text.class#L1444), [SimCityEditorView](SimCity/Stacks/SimCityEditorView.class#L158) and 2 more | [CardObject.class:273](HyperLook/src/HyperLook/CardObject.class#L273), [CardObject.class:329](HyperLook/src/HyperLook/CardObject.class#L329), [PieMenu.class:90](SimCity/Stacks/PieMenu.class#L90), [PieMenuProps.stack:145](SimCity/Stacks/PieMenuProps.stack#L145) and 3 more |
| `OnSizeObj` | [Stack](HyperLook/src/HyperLook/Stack.class#L489), [Stack(ButtonIdeas)](HyperLook/stacks/misc/ButtonIdeas.stack#L40) | [ButtonIdeas.stack:741](HyperLook/stacks/misc/ButtonIdeas.stack#L741), [ButtonIdeas.stack:764](HyperLook/stacks/misc/ButtonIdeas.stack#L764), [ButtonIdeas.stack:787](HyperLook/stacks/misc/ButtonIdeas.stack#L787), [ButtonIdeas.stack:810](HyperLook/stacks/misc/ButtonIdeas.stack#L810) and 14 more |
| `OnStackDeIconify` | [GraphObject](HyperLook/src/HyperLook/GraphObject.class#L246), [PieMenu](SimCity/Stacks/PieMenu.class#L106), [SimCityPanel](SimCity/Stacks/SimCityPanel.class#L152), [SimCityPieMenu](SimCity/Stacks/SimCityPieMenu.class#L76) | [Stack.class:564](HyperLook/src/HyperLook/Stack.class#L564) |
| `OnStackIconify` | [GraphObject](HyperLook/src/HyperLook/GraphObject.class#L243), [PieMenu](SimCity/Stacks/PieMenu.class#L105), [SimCityPanel](SimCity/Stacks/SimCityPanel.class#L151), [SimCityPieMenu](SimCity/Stacks/SimCityPieMenu.class#L75) | [Stack.class:549](HyperLook/src/HyperLook/Stack.class#L549) |
| `OnStackSize` | [CardObject](HyperLook/src/HyperLook/CardObject.class#L339), [GraphObject](HyperLook/src/HyperLook/GraphObject.class#L240), [Button(#6)](SimCity/Stacks/SimCity.stack#L86), [Button(#48)](SimCity/Stacks/SimCity.stack#L115), [Button(#33)](SimCity/Stacks/SimCity.stack#L153), [Button(#26)](SimCity/Stacks/SimCity.stack#L181) and 68 more | [Stack.class:261](HyperLook/src/HyperLook/Stack.class#L261), [StackFrame.class:690](HyperLook/src/HyperLook/StackFrame.class#L690) |
| `Paint` | [ClassHLCanvas](HyperLook/src/HyperLook/tntcanvas.ps#L231), [ClassHLMenuCanvas](HyperLook/src/HyperLook/tntmenu.ps#L69), [ClassPieMenu](SimCity/Stacks/pie.ps#L554) | [SimCityEditor.script:126](SimCity/Stacks/SimCityEditor.script#L126) |
| `PaintOnModel` | [CAMView](demos/CAM/CAMView.class#L101) | [CAM.stack:131](demos/CAM/CAM.stack#L131), [CAM.stack:137](demos/CAM/CAM.stack#L137), [CAM.stack:1588](demos/CAM/CAM.stack#L1588), [CAM.stack:2093](demos/CAM/CAM.stack#L2093) |
| `PanStop` | [SimCityEditorView](SimCity/Stacks/SimCityEditorView.class#L316), [script SimCityEditor.script](SimCity/Stacks/SimCityEditor.script#L101) | [SimCityEditor.script:101](SimCity/Stacks/SimCityEditor.script#L101), [SimCitySurveyor.script:51](SimCity/Stacks/SimCitySurveyor.script#L51) |
| `PanTo` | [SimCityEditorView](SimCity/Stacks/SimCityEditorView.class#L288), [script SimCityEditor.script](SimCity/Stacks/SimCityEditor.script#L100) | [SimCityEditor.script:100](SimCity/Stacks/SimCityEditor.script#L100), [SimCitySurveyor.script:52](SimCity/Stacks/SimCitySurveyor.script#L52) |
| `PasteDrawing` | [CAMView](demos/CAM/CAMView.class#L115) | [CAM.stack:1524](demos/CAM/CAM.stack#L1524), [CAM.stack:2033](demos/CAM/CAM.stack#L2033) |
| `PasteObj` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L669) | [Notepad.stack:185](HyperLook/stacks/misc/Notepad.stack#L185) |
| `PasteObject` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L207), [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L2347) | [SimCity.script:438](SimCity/Stacks/SimCity.script#L438), [SimCity.script:624](SimCity/Stacks/SimCity.script#L624) |
| `Place` | — | [HappyProps.stack:62](demos/Happy/HappyProps.stack#L62) |
| `PlayIt` | [Field(SoundName)](SimCity/Stacks/Audio.stack#L375) | [Audio.stack:152](SimCity/Stacks/Audio.stack#L152) |
| `PlaySound` | — | [Audio.stack:382](SimCity/Stacks/Audio.stack#L382), [Audio.stack:387](SimCity/Stacks/Audio.stack#L387), [SimCity.script:341](SimCity/Stacks/SimCity.script#L341), [SimCity.script:349](SimCity/Stacks/SimCity.script#L349) and 1 more |
| `PlayThis` | [Field(SoundName)](SimCity/Stacks/Audio.stack#L371) | [Audio.stack:211](SimCity/Stacks/Audio.stack#L211) |
| `Pollution` | — | [SimCityGraphPlot.script:80](SimCity/Stacks/SimCityGraphPlot.script#L80) |
| `PowerSwitch2` | — | [CAM.stack:689](demos/CAM/CAM.stack#L689), [CAM.stack:694](demos/CAM/CAM.stack#L694), [CAM.stack:699](demos/CAM/CAM.stack#L699) |
| `Press` | [Button](HyperLook/src/HyperLook/Button.class#L315) | [Input.stack:110](HyperLook/stacks/system/Input.stack#L110), [OpenDir.stack:205](HyperLook/stacks/system/OpenDir.stack#L205), [OpenDir.stack:254](HyperLook/stacks/system/OpenDir.stack#L254), [OpenDir.stack:310](HyperLook/stacks/system/OpenDir.stack#L310) and 13 more |
| `Preview` | [PieMenu](SimCity/Stacks/PieMenu.class#L181), [SimCityFundSlider](SimCity/Stacks/SimCityFundSlider.class#L155), [SimCityFundSlider(TaxRateSlider)](SimCity/Stacks/SimCityBudget.stack#L1148) | [PieMenu.class:176](SimCity/Stacks/PieMenu.class#L176), [SimCityFundSlider.class:101](SimCity/Stacks/SimCityFundSlider.class#L101) |
| `PrintAll` | [script DocBrowser.script](HyperLook/stacks/system/DocBrowser.script#L188) | [DocBrowser.stack:580](HyperLook/stacks/system/DocBrowser.stack#L580) |
| `PrintClass` | [script DocBrowser.script](HyperLook/stacks/system/DocBrowser.script#L206) | [DocBrowser.stack:555](HyperLook/stacks/system/DocBrowser.stack#L555) |
| `PrintLargeMap` | [script SimCity.script](SimCity/Stacks/SimCity.script#L427) | [SimCityNotice.stack:1394](SimCity/Stacks/SimCityNotice.stack#L1394) |
| `PrintSmallMap` | [script SimCity.script](SimCity/Stacks/SimCity.script#L428) | [SimCityNotice.stack:1523](SimCity/Stacks/SimCityNotice.stack#L1523) |
| `PutDrawing` | [Stack(Clipboard)](HyperLook/stacks/system/Clipboard.stack#L153) | [CardObject.class:538](HyperLook/src/HyperLook/CardObject.class#L538), [DrawTool.class:2285](HyperLook/src/HyperLook/DrawTool.class#L2285), [StackFrame.class:859](HyperLook/src/HyperLook/StackFrame.class#L859) |
| `PutHLObject` | [Stack(Clipboard)](HyperLook/stacks/system/Clipboard.stack#L159) | [Card.class:97](HyperLook/src/HyperLook/Card.class#L97), [CardObject.class:426](HyperLook/src/HyperLook/CardObject.class#L426) |
| `PutObj` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L164) | [CardObject.class:233](HyperLook/src/HyperLook/CardObject.class#L233) |
| `PutText` | [Stack(Clipboard)](HyperLook/stacks/system/Clipboard.stack#L137) | [Field.class:605](HyperLook/src/HyperLook/Field.class#L605), [Text.class:1300](HyperLook/src/HyperLook/Text.class#L1300) |
| `ReallyQuit` | — | [SimCityNotice.stack:1232](SimCity/Stacks/SimCityNotice.stack#L1232) |
| `reDraw` | [Field](HyperLook/src/HyperLook/Field.class#L457), [Text](HyperLook/src/HyperLook/Text.class#L503), [Button(cols)](HyperLook/stacks/system/ColorPallet.stack#L135) | [ColorPallet.stack:46](HyperLook/stacks/system/ColorPallet.stack#L46) |
| `RejectAscii` | [CardObject](HyperLook/src/HyperLook/CardObject.class#L637), [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L3964), [Field](HyperLook/src/HyperLook/Field.class#L779), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L727), [Text](HyperLook/src/HyperLook/Text.class#L1459) | [CardObject.class:210](HyperLook/src/HyperLook/CardObject.class#L210), [CardObject.class:389](HyperLook/src/HyperLook/CardObject.class#L389), [CardObject.class:413](HyperLook/src/HyperLook/CardObject.class#L413), [CardObject.class:424](HyperLook/src/HyperLook/CardObject.class#L424) and 7 more |
| `Remember` | [Field(Dir)](HyperLook/stacks/system/OpenDir.stack#L339), [Field(Dir)](HyperLook/stacks/system/OpenFile.stack#L408), [Field(Dir)](HyperLook/stacks/system/SaveFile.stack#L409) | [OpenDir.stack:100](HyperLook/stacks/system/OpenDir.stack#L100), [OpenFile.stack:148](HyperLook/stacks/system/OpenFile.stack#L148), [SaveFile.stack:153](HyperLook/stacks/system/SaveFile.stack#L153) |
| `RememberSound` | [List(SoundMemory)](SimCity/Stacks/Audio.stack#L434) | [Audio.stack:383](SimCity/Stacks/Audio.stack#L383) |
| `Remove` | [List(q)](HyperLook/stacks/misc/PrinterQueue.stack#L387) | [PrinterQueue.stack:330](HyperLook/stacks/misc/PrinterQueue.stack#L330) |
| `ReplaceModal` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L493), [Stack(SystemProps)](HyperLook/stacks/system/SystemProps.stack#L95), [Stack(PieMenuProps)](SimCity/Stacks/PieMenuProps.stack#L158), [Stack(ClockEditor)](demos/HyperLook-Clocks/ClockEditor.stack#L146) | [stackio.ps:465](HyperLook/src/HyperLook/stackio.ps#L465) |
| `Reset` | [Field(Time)](HyperLook/stacks/misc/PrinterQueue.stack#L225), [List(q)](HyperLook/stacks/misc/PrinterQueue.stack#L371), [Stack(SystemProps)](HyperLook/stacks/system/SystemProps.stack#L73), [Stack(PieMenuProps)](SimCity/Stacks/PieMenuProps.stack#L115), [Stack(HappyProps)](demos/Happy/HappyProps.stack#L59), [Stack(ClockEditor)](demos/HyperLook-Clocks/ClockEditor.stack#L115) | [PrinterQueue.stack:155](HyperLook/stacks/misc/PrinterQueue.stack#L155), [PrinterQueue.stack:180](HyperLook/stacks/misc/PrinterQueue.stack#L180), [PrinterQueue.stack:304](HyperLook/stacks/misc/PrinterQueue.stack#L304), [PrinterQueue.stack:372](HyperLook/stacks/misc/PrinterQueue.stack#L372) and 4 more |
| `Reshape` | [CardObject](HyperLook/src/HyperLook/CardObject.class#L266), [Stack](HyperLook/src/HyperLook/Stack.class#L336), [PieMenu](SimCity/Stacks/PieMenu.class#L86), [SimCityPanel](SimCity/Stacks/SimCityPanel.class#L74), [SimCityPieMenu](SimCity/Stacks/SimCityPieMenu.class#L51) | [Stack.class:262](HyperLook/src/HyperLook/Stack.class#L262) |
| `ResourceDirsChange` | [Stack(ResourceMgr)](HyperLook/stacks/system/ResourceMgr.stack#L51), [List(UserResourceField)](HyperLook/stacks/system/ResourceMgr.stack#L301), [List(SystemResourceField)](HyperLook/stacks/system/ResourceMgr.stack#L589) | [ResourceMgr.stack:52](HyperLook/stacks/system/ResourceMgr.stack#L52), [ResourceMgr.stack:53](HyperLook/stacks/system/ResourceMgr.stack#L53) |
| `ResourceMgr` | — | [util.ps:834](HyperLook/src/HyperLook/util.ps#L834) |
| `ResumeSim` | — | [SimCityBudget.stack:1248](SimCity/Stacks/SimCityBudget.stack#L1248), [SimCity.script:476](SimCity/Stacks/SimCity.script#L476) |
| `RPanTo` | [SimCityEditorView](SimCity/Stacks/SimCityEditorView.class#L303), [script SimCityEditor.script](SimCity/Stacks/SimCityEditor.script#L99) | [SimCityEditor.script:93](SimCity/Stacks/SimCityEditor.script#L93), [SimCityEditor.script:94](SimCity/Stacks/SimCityEditor.script#L94), [SimCityEditor.script:95](SimCity/Stacks/SimCityEditor.script#L95), [SimCityEditor.script:96](SimCity/Stacks/SimCityEditor.script#L96) and 1 more |
| `SaveCity` | — | [SimCity.script:296](SimCity/Stacks/SimCity.script#L296) |
| `SaveCityAs` | — | [SimCity.script:304](SimCity/Stacks/SimCity.script#L304) |
| `SaveStack` | [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L361) | [Notepad.stack:253](HyperLook/stacks/misc/Notepad.stack#L253) |
| `Select` | — | [CAM.stack:78](demos/CAM/CAM.stack#L78) |
| `SelectAll` | [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L1396), [Field](HyperLook/src/HyperLook/Field.class#L578), [Text](HyperLook/src/HyperLook/Text.class#L999) | [OpenStack.stack:221](HyperLook/stacks/system/OpenStack.stack#L221), [OpenStack.stack:282](HyperLook/stacks/system/OpenStack.stack#L282), [OpenStack.stack:285](HyperLook/stacks/system/OpenStack.stack#L285) |
| `SelectCursor` | [Stack](HyperLook/src/HyperLook/Stack.class#L571), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L800) | [StackFrame.class:810](HyperLook/src/HyperLook/StackFrame.class#L810) |
| `SelectDown` | [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L3041), [Field](HyperLook/src/HyperLook/Field.class#L582), [Text](HyperLook/src/HyperLook/Text.class#L1027), [Field(File)](HyperLook/stacks/system/OpenDir.stack#L280), [Field(File)](HyperLook/stacks/system/OpenFile.stack#L350), [Field(File)](HyperLook/stacks/system/SaveFile.stack#L352) and 1 more | [OpenDir.stack:280](HyperLook/stacks/system/OpenDir.stack#L280), [OpenFile.stack:350](HyperLook/stacks/system/OpenFile.stack#L350), [SaveFile.stack:352](HyperLook/stacks/system/SaveFile.stack#L352) |
| `SelectLine` | [Field](HyperLook/src/HyperLook/Field.class#L596), [Text](HyperLook/src/HyperLook/Text.class#L994) | [SaveStack.stack:36](HyperLook/stacks/system/SaveStack.stack#L36) |
| `SelectObject` | [StackEditor](HyperLook/src/HyperLook/StackEditor.class#L118), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L715) | [BackGround.class:232](HyperLook/src/HyperLook/BackGround.class#L232), [Card.class:107](HyperLook/src/HyperLook/Card.class#L107), [StackFrame.class:715](HyperLook/src/HyperLook/StackFrame.class#L715) |
| `SelectUp` | [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L3040), [Field](HyperLook/src/HyperLook/Field.class#L580), [Text](HyperLook/src/HyperLook/Text.class#L1013), [Field(File)](HyperLook/stacks/system/OpenDir.stack#L279), [Field(File)](HyperLook/stacks/system/OpenFile.stack#L349), [Field(File)](HyperLook/stacks/system/SaveFile.stack#L351) and 1 more | [OpenDir.stack:279](HyperLook/stacks/system/OpenDir.stack#L279), [OpenFile.stack:349](HyperLook/stacks/system/OpenFile.stack#L349), [SaveFile.stack:351](HyperLook/stacks/system/SaveFile.stack#L351) |
| `SetCityName` | — | [SimCityMap.stack:1929](SimCity/Stacks/SimCityMap.stack#L1929) |
| `SetClipboard` | [Button(CCanvas)](HyperLook/stacks/system/Clipboard.stack#L336) | [Clipboard.stack:144](HyperLook/stacks/system/Clipboard.stack#L144), [Clipboard.stack:150](HyperLook/stacks/system/Clipboard.stack#L150), [Clipboard.stack:156](HyperLook/stacks/system/Clipboard.stack#L156), [Clipboard.stack:162](HyperLook/stacks/system/Clipboard.stack#L162) and 4 more |
| `SetDelay` | — | [SimCityEditor.script:62](SimCity/Stacks/SimCityEditor.script#L62), [SimCityEditor.stack:1256](SimCity/Stacks/SimCityEditor.stack#L1256) |
| `SetFireFund` | — | [SimCityBudget.stack:1179](SimCity/Stacks/SimCityBudget.stack#L1179) |
| `SetGameLevel` | — | [SimCityNotice.stack:1083](SimCity/Stacks/SimCityNotice.stack#L1083), [SimCityMap.stack:1931](SimCity/Stacks/SimCityMap.stack#L1931) |
| `SetGraphRange` | — | [SimCityGraph.stack:701](SimCity/Stacks/SimCityGraph.stack#L701), [SimCityGraph.stack:748](SimCity/Stacks/SimCityGraph.stack#L748) |
| `SetHeatFlow` | — | [SimCityEditor.stack:459](SimCity/Stacks/SimCityEditor.stack#L459), [SimCity.script:212](SimCity/Stacks/SimCity.script#L212), [SimCity.script:226](SimCity/Stacks/SimCity.script#L226), [SimCity.script:238](SimCity/Stacks/SimCity.script#L238) and 2 more |
| `SetHeatSteps` | — | [SimCityEditor.stack:408](SimCity/Stacks/SimCityEditor.stack#L408) |
| `SetMagnification` | [SimCityEditorView](SimCity/Stacks/SimCityEditorView.class#L153), [SimCityEditorView(EditorView)](SimCity/Stacks/SimCityEditor.stack#L516) | [SimCityEditor.script:62](SimCity/Stacks/SimCityEditor.script#L62), [SimCityEditor.stack:929](SimCity/Stacks/SimCityEditor.stack#L929), [SimCitySurveyor.stack:641](SimCity/Stacks/SimCitySurveyor.stack#L641) |
| `SetMapState` | — | [SimCityMapPallet.script:48](SimCity/Stacks/SimCityMapPallet.script#L48) |
| `SetMax` | [SimCityFundSlider](SimCity/Stacks/SimCityFundSlider.class#L117) | [SimCityBudget.script:43](SimCity/Stacks/SimCityBudget.script#L43), [SimCityBudget.script:46](SimCity/Stacks/SimCityBudget.script#L46), [SimCityBudget.script:49](SimCity/Stacks/SimCityBudget.script#L49) |
| `SetMonitorGain` | — | [Audio.stack:692](SimCity/Stacks/Audio.stack#L692) |
| `SetNice` | — | [SimCityEditor.stack:1255](SimCity/Stacks/SimCityEditor.stack#L1255) |
| `SetOptions` | — | [SimCityEditor.stack:1104](SimCity/Stacks/SimCityEditor.stack#L1104) |
| `SetOutputPort` | — | [Audio.stack:713](SimCity/Stacks/Audio.stack#L713) |
| `SetPlayGain` | — | [Audio.stack:647](SimCity/Stacks/Audio.stack#L647) |
| `SetPoliceFund` | — | [SimCityBudget.stack:1200](SimCity/Stacks/SimCityBudget.stack#L1200) |
| `SetPoliceRadius` | — | [SimCityMapPallet.script:123](SimCity/Stacks/SimCityMapPallet.script#L123) |
| `SetPopNRate` | — | [SimCityMapPallet.script:116](SimCity/Stacks/SimCityMapPallet.script#L116) |
| `SetPowerType` | — | [SimCityEditorPallet.script:64](SimCity/Stacks/SimCityEditorPallet.script#L64) |
| `SetQuaking` | [SimCityEditorView](SimCity/Stacks/SimCityEditorView.class#L318) | [SimCityEditor.script:111](SimCity/Stacks/SimCityEditor.script#L111), [SimCityEditor.script:125](SimCity/Stacks/SimCityEditor.script#L125) |
| `SetRecordGain` | — | [Audio.stack:669](SimCity/Stacks/Audio.stack#L669) |
| `SetSpeed` | [Button(MovieField)](HyperLook/stacks/misc/TuringInfo.stack#L1115), [CAMView(CAMView)](demos/CAM/LavaLamp.stack#L111) | [SimCity.script:194](SimCity/Stacks/SimCity.script#L194), [SimCity.script:212](SimCity/Stacks/SimCity.script#L212), [SimCity.script:226](SimCity/Stacks/SimCity.script#L226), [SimCity.script:238](SimCity/Stacks/SimCity.script#L238) and 2 more |
| `SetTaxRate` | — | [SimCityBudget.stack:1149](SimCity/Stacks/SimCityBudget.stack#L1149), [SimCityBudget.stack:1153](SimCity/Stacks/SimCityBudget.stack#L1153) |
| `SetTransFund` | — | [SimCityBudget.stack:1221](SimCity/Stacks/SimCityBudget.stack#L1221) |
| `SetVal` | [SimCityMenuButton](SimCity/Stacks/SimCityMenuButton.class#L184), [SimCitySettings](SimCity/Stacks/SimCitySettings.class#L108) | [SimCityEditor.script:60](SimCity/Stacks/SimCityEditor.script#L60), [SimCityEditor.script:61](SimCity/Stacks/SimCityEditor.script#L61) |
| `SetValue` | [Button](HyperLook/src/HyperLook/Button.class#L335), [CardObject](HyperLook/src/HyperLook/CardObject.class#L580), [ColorSelect](HyperLook/src/HyperLook/ColorSelect.class#L131), [DrawTool](HyperLook/src/HyperLook/DrawTool.class#L4718), [Field](HyperLook/src/HyperLook/Field.class#L949), [PullDown](HyperLook/src/HyperLook/PullDown.class#L310) and 26 more | [Notepad.stack:171](HyperLook/stacks/misc/Notepad.stack#L171), [PrinterQueue.stack:251](HyperLook/stacks/misc/PrinterQueue.stack#L251), [PrinterQueue.stack:374](HyperLook/stacks/misc/PrinterQueue.stack#L374), [PrinterQueue.stack:383](HyperLook/stacks/misc/PrinterQueue.stack#L383) and 165 more |
| `SetValueSelection` | — | [OpenDir.stack:140](HyperLook/stacks/system/OpenDir.stack#L140), [OpenFile.stack:115](HyperLook/stacks/system/OpenFile.stack#L115), [SaveFile.stack:112](HyperLook/stacks/system/SaveFile.stack#L112) |
| `SetWandState` | — | [SimCityEditor.script:155](SimCity/Stacks/SimCityEditor.script#L155) |
| `SetZoneType` | — | [SimCityMapPallet.script:109](SimCity/Stacks/SimCityMapPallet.script#L109) |
| `Show` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L94), [CardObject](HyperLook/src/HyperLook/CardObject.class#L202), [Stack](HyperLook/src/HyperLook/Stack.class#L387), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L480), [HLMenu](HyperLook/src/HyperLook/tntmenu.ps#L345), [PieMenu](SimCity/Stacks/PieMenu.class#L92) and 2 more | [stackio.ps:441](HyperLook/src/HyperLook/stackio.ps#L441), [stackio.ps:450](HyperLook/src/HyperLook/stackio.ps#L450), [SimCity.script:161](SimCity/Stacks/SimCity.script#L161), [SimCity.script:189](SimCity/Stacks/SimCity.script#L189) and 18 more |
| `ShowHilite` | [StackEditor](HyperLook/src/HyperLook/StackEditor.class#L120), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L718) | [StackFrame.class:718](HyperLook/src/HyperLook/StackFrame.class#L718) |
| `ShowNotice` | [script SimCity.script](SimCity/Stacks/SimCity.script#L98), [script SimCityNotice.script](SimCity/Stacks/SimCityNotice.script#L49) | [SimCity.script:177](SimCity/Stacks/SimCity.script#L177), [SimCity.script:315](SimCity/Stacks/SimCity.script#L315), [SimCity.script:316](SimCity/Stacks/SimCity.script#L316), [SimCity.script:403](SimCity/Stacks/SimCity.script#L403) and 2 more |
| `ShutUp` | — | [Audio.stack:187](SimCity/Stacks/Audio.stack#L187), [SimCity.script:359](SimCity/Stacks/SimCity.script#L359) |
| `SimCity` | — | [SimCityMap.stack:578](SimCity/Stacks/SimCityMap.stack#L578) |
| `SimCityEditor` | — | [SimCity.script:308](SimCity/Stacks/SimCity.script#L308), [SimCityNotice.stack:1930](SimCity/Stacks/SimCityNotice.stack#L1930), [SimCitySurveyor.script:59](SimCity/Stacks/SimCitySurveyor.script#L59) |
| `SimCityGraph` | — | [SimCity.script:188](SimCity/Stacks/SimCity.script#L188), [SimCity.script:204](SimCity/Stacks/SimCity.script#L204), [SimCity.script:219](SimCity/Stacks/SimCity.script#L219), [SimCity.script:232](SimCity/Stacks/SimCity.script#L232) and 4 more |
| `SimCityMap` | — | [SimCity.script:176](SimCity/Stacks/SimCity.script#L176) |
| `SimCityNotice` | — | [SimCity.script:222](SimCity/Stacks/SimCity.script#L222), [SimCity.script:223](SimCity/Stacks/SimCity.script#L223), [SimCity.script:499](SimCity/Stacks/SimCity.script#L499), [SimCity.script:532](SimCity/Stacks/SimCity.script#L532) and 2 more |
| `StackMgr` | — | [stackio.ps:72](HyperLook/src/HyperLook/stackio.ps#L72), [stackio.ps:74](HyperLook/src/HyperLook/stackio.ps#L74) |
| `StackOnMiddle` | [Stack](HyperLook/src/HyperLook/Stack.class#L407), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L201), [script SimCity.script](SimCity/Stacks/SimCity.script#L93), [script SimCityBudget.script](SimCity/Stacks/SimCityBudget.script#L31), [script SimCityEditor.script](SimCity/Stacks/SimCityEditor.script#L52), [script SimCityEvaluation.script](SimCity/Stacks/SimCityEvaluation.script#L25) and 4 more | [Clipboard.stack:382](HyperLook/stacks/system/Clipboard.stack#L382) |
| `StackReshaped` | [StackEditor](HyperLook/src/HyperLook/StackEditor.class#L92) | [Stack.class:264](HyperLook/src/HyperLook/Stack.class#L264) |
| `StartBulldozer` | — | [SimCityEditorView.class:381](SimCity/Stacks/SimCityEditorView.class#L381) |
| `StartScenario` | [script SimCity.script](SimCity/Stacks/SimCity.script#L199) | [SimCityMap.stack:753](SimCity/Stacks/SimCityMap.stack#L753), [SimCityMap.stack:813](SimCity/Stacks/SimCityMap.stack#L813), [SimCityMap.stack:871](SimCity/Stacks/SimCityMap.stack#L871), [SimCityMap.stack:929](SimCity/Stacks/SimCityMap.stack#L929) and 4 more |
| `StopBulldozer` | — | [SimCityEditorView.class:473](SimCity/Stacks/SimCityEditorView.class#L473) |
| `StopIt` | [Field(SoundName)](SimCity/Stacks/Audio.stack#L390) | [Audio.stack:169](SimCity/Stacks/Audio.stack#L169) |
| `StopSound` | [script SimCity.script](SimCity/Stacks/SimCity.script#L354) | [Audio.stack:391](SimCity/Stacks/Audio.stack#L391), [SimCity.script:355](SimCity/Stacks/SimCity.script#L355) |
| `TARGET` | — | [HappyProps.stack:155](demos/Happy/HappyProps.stack#L155), [HappyProps.stack:173](demos/Happy/HappyProps.stack#L173) |
| `ThirdView3` | — | [SimCitySurveyor.script:35](SimCity/Stacks/SimCitySurveyor.script#L35) |
| `ToBack` | [CardObject](HyperLook/src/HyperLook/CardObject.class#L225), [Stack](HyperLook/src/HyperLook/Stack.class#L307), [SimCityPanel](SimCity/Stacks/SimCityPanel.class#L124), [Stack(HappyProps)](demos/Happy/HappyProps.stack#L64) | [SimCityWMMenu.script:44](SimCity/Stacks/SimCityWMMenu.script#L44), [HappyProps.stack:64](demos/Happy/HappyProps.stack#L64) |
| `ToFront` | [CardObject](HyperLook/src/HyperLook/CardObject.class#L222), [Stack](HyperLook/src/HyperLook/Stack.class#L310), [SimCityPanel](SimCity/Stacks/SimCityPanel.class#L123), [Stack(HappyProps)](demos/Happy/HappyProps.stack#L65) | [SimCity.stack:988](SimCity/Stacks/SimCity.stack#L988), [SimCityBudget.stack:396](SimCity/Stacks/SimCityBudget.stack#L396), [SimCityBudget.stack:455](SimCity/Stacks/SimCityBudget.stack#L455), [SimCityBudget.stack:483](SimCity/Stacks/SimCityBudget.stack#L483) and 40 more |
| `ToolDragTo` | — | [SimCityEditorView.class:464](SimCity/Stacks/SimCityEditorView.class#L464) |
| `ToolMoveTo` | — | [SimCityEditorView.class:407](SimCity/Stacks/SimCityEditorView.class#L407) |
| `ToolStop` | — | [SimCityEditorView.class:471](SimCity/Stacks/SimCityEditorView.class#L471) |
| `Try` | [Stack(PieMenuProps)](SimCity/Stacks/PieMenuProps.stack#L123) | [PieMenuProps.stack:399](SimCity/Stacks/PieMenuProps.stack#L399) |
| `Update` | [CardObject](HyperLook/src/HyperLook/CardObject.class#L182), [SimCityPanel](SimCity/Stacks/SimCityPanel.class#L130) | [BackGround.class:187](HyperLook/src/HyperLook/BackGround.class#L187), [BackGround.class:194](HyperLook/src/HyperLook/BackGround.class#L194) |
| `UpdateBudget` | — | [SimCityEditor.stack:1298](SimCity/Stacks/SimCityEditor.stack#L1298) |
| `UpdateEvaluation` | — | [SimCityEditor.stack:1299](SimCity/Stacks/SimCityEditor.stack#L1299) |
| `WaitCursor` | [StackEditor](HyperLook/src/HyperLook/StackEditor.class#L90), [StackFrame](HyperLook/src/HyperLook/StackFrame.class#L803) | [StackFrame.class:804](HyperLook/src/HyperLook/StackFrame.class#L804) |
| `WidePathAll` | [BackGround](HyperLook/src/HyperLook/BackGround.class#L145) | [BackGround.class:142](HyperLook/src/HyperLook/BackGround.class#L142), [StackFrame.class:574](HyperLook/src/HyperLook/StackFrame.class#L574) |
| `Wiggle` | [script SimCity.script](SimCity/Stacks/SimCity.script#L101), [script SimCityNotice.script](SimCity/Stacks/SimCityNotice.script#L52) | [SimCity.stack:354](SimCity/Stacks/SimCity.stack#L354), [SimCityNotice.stack:378](SimCity/Stacks/SimCityNotice.stack#L378) |
| `ZapSelected` | [List(Trash)](HyperLook/stacks/system/StackMgr.stack#L197) | [StackMgr.stack:280](HyperLook/stacks/system/StackMgr.stack#L280) |

## NeWS methods

Methods sent with `send` to NeWS and TNT objects, with how often and where first.

| Method | Sends | First |
|---|---|---|
| `3D?` | 2 | [SimTNTFixes.script:349](SimCity/Stacks/SimTNTFixes.script#L349) |
| `?Reveal` | 1 | [pie.ps:1248](SimCity/Stacks/pie.ps#L1248) |
| `?validate` | 7 | [pie.ps:234](SimCity/Stacks/pie.ps#L234) |
| `activate` | 6 | [tntcanvas.ps:189](HyperLook/src/HyperLook/tntcanvas.ps#L189) |
| `ActivateDependents` | 1 | [pie.ps:1213](SimCity/Stacks/pie.ps#L1213) |
| `activatefullscreen` | 1 | [pie.ps:1210](SimCity/Stacks/pie.ps#L1210) |
| `addclient` | 10 | [tntcanvas.ps:180](HyperLook/src/HyperLook/tntcanvas.ps#L180) |
| `addforwarder` | 1 | [tntcanvas.ps:188](HyperLook/src/HyperLook/tntcanvas.ps#L188) |
| `addnoticer` | 1 | [tntcanvas.ps:187](HyperLook/src/HyperLook/tntcanvas.ps#L187) |
| `allcolors` | 2 | [SimTNTFixes.script:353](SimCity/Stacks/SimTNTFixes.script#L353) |
| `Apply` | 4 | [SystemProps.stack:83](HyperLook/stacks/system/SystemProps.stack#L83) |
| `b` | 1 | [ColorPallet.stack:44](HyperLook/stacks/system/ColorPallet.stack#L44) |
| `bbox` | 3 | [SimCity.script:119](SimCity/Stacks/SimCity.script#L119) |
| `CalcRect` | 2 | [pie.ps:457](SimCity/Stacks/pie.ps#L457) |
| `callmanager` | 1 | [class.ps:288](HyperLook/src/HyperLook/class.ps#L288) |
| `CancelNotify` | 5 | [pie.ps:1112](SimCity/Stacks/pie.ps#L1112) |
| `Changed?` | 3 | [SystemProps.stack:48](HyperLook/stacks/system/SystemProps.stack#L48) |
| `Check` | 4 | [SystemProps.stack:78](HyperLook/stacks/system/SystemProps.stack#L78) |
| `choicemode` | 5 | [SimCityMenuButton.class:159](SimCity/Stacks/SimCityMenuButton.class#L159) |
| `class` | 4 | [fixes.ps:154](HyperLook/src/HyperLook/fixes.ps#L154) |
| `ClassHelpText` | 1 | [Card.class:74](HyperLook/src/HyperLook/Card.class#L74) |
| `classname` | 4 | [CardObject.class:650](HyperLook/src/HyperLook/CardObject.class#L650) |
| `ClassName` | 1 | [PostScriptError.stack:99](HyperLook/stacks/system/PostScriptError.stack#L99) |
| `ClearOverlay` | 4 | [pie.ps:665](SimCity/Stacks/pie.ps#L665) |
| `clientlist` | 1 | [SimTNTFixes.script:310](SimCity/Stacks/SimTNTFixes.script#L310) |
| `ClientStatus` | 1 | [SimCity.script:326](SimCity/Stacks/SimCity.script#L326) |
| `clone` | 5 | [Card.class:85](HyperLook/src/HyperLook/Card.class#L85) |
| `CloseStack` | 1 | [HyperDraw.stack:42](HyperLook/stacks/system/HyperDraw.stack#L42) |
| `colors` | 2 | [SimTNTFixes.script:351](SimCity/Stacks/SimTNTFixes.script#L351) |
| `compileclass` | 1 | [fixes.ps:170](HyperLook/src/HyperLook/fixes.ps#L170) |
| `CurrentCard` | 5 | [CardObject.class:672](HyperLook/src/HyperLook/CardObject.class#L672) |
| `CurrentClient` | 1 | [pie.ps:787](SimCity/Stacks/pie.ps#L787) |
| `currentfocus` | 3 | [tntcanvas.ps:115](HyperLook/src/HyperLook/tntcanvas.ps#L115) |
| `CurrentMenu` | 2 | [pie.ps:697](SimCity/Stacks/pie.ps#L697) |
| `damage` | 6 | [SimCity.script:136](SimCity/Stacks/SimCity.script#L136) |
| `deactivate` | 4 | [tntcanvas.ps:197](HyperLook/src/HyperLook/tntcanvas.ps#L197) |
| `DeactivateDependents` | 1 | [pie.ps:1234](SimCity/Stacks/pie.ps#L1234) |
| `deactivatefullscreen` | 1 | [pie.ps:1232](SimCity/Stacks/pie.ps#L1232) |
| `default` | 4 | [SimCityMenuButton.class:144](SimCity/Stacks/SimCityMenuButton.class#L144) |
| `DefaultTarget` | 1 | [pie.ps:959](SimCity/Stacks/pie.ps#L959) |
| `deliver` | 2 | [class.ps:133](HyperLook/src/HyperLook/class.ps#L133) |
| `destroy` | 20 | [BackGround.class:179](HyperLook/src/HyperLook/BackGround.class#L179) |
| `destroyobj` | 4 | [BackGround.class:177](HyperLook/src/HyperLook/BackGround.class#L177) |
| `Dir` | 3 | [OpenDir.stack:268](HyperLook/stacks/system/OpenDir.stack#L268) |
| `Dirs` | 3 | [OpenDir.stack:272](HyperLook/stacks/system/OpenDir.stack#L272) |
| `Draw` | 1 | [BackGround.class:132](HyperLook/src/HyperLook/BackGround.class#L132) |
| `DrawSelect` | 1 | [Stack.class:300](HyperLook/src/HyperLook/Stack.class#L300) |
| `EventInRegion?` | 1 | [pie.ps:1484](SimCity/Stacks/pie.ps#L1484) |
| `eventmgr` | 2 | [SimCityPanel.class:109](SimCity/Stacks/SimCityPanel.class#L109) |
| `ExecDone` | 2 | [pie.ps:1376](SimCity/Stacks/pie.ps#L1376) |
| `ExecuteNotifier` | 3 | [SimCityTextField.class:61](SimCity/Stacks/SimCityTextField.class#L61) |
| `FaceDrawing` | 1 | [ClockEditor.stack:220](demos/HyperLook-Clocks/ClockEditor.stack#L220) |
| `FindTargetObject` | 1 | [Stack.class:422](HyperLook/src/HyperLook/Stack.class#L422) |
| `FixAll` | 1 | [pie.ps:550](SimCity/Stacks/pie.ps#L550) |
| `FocusRank` | 2 | [StackFrame.class:745](HyperLook/src/HyperLook/StackFrame.class#L745) |
| `framebufferof` | 13 | [PieMenu.class:137](SimCity/Stacks/PieMenu.class#L137) |
| `g` | 1 | [ColorPallet.stack:43](HyperLook/stacks/system/ColorPallet.stack#L43) |
| `GenDraw` | 1 | [CAMView.class:135](demos/CAM/CAMView.class#L135) |
| `GetVal` | 1 | [SimCityMap.stack:1930](SimCity/Stacks/SimCityMap.stack#L1930) |
| `grab` | 1 | [CAMView.class:105](demos/CAM/CAMView.class#L105) |
| `HandleDown` | 1 | [tntmenu.ps:339](HyperLook/src/HyperLook/tntmenu.ps#L339) |
| `HandleDrag` | 1 | [tntmenu.ps:340](HyperLook/src/HyperLook/tntmenu.ps#L340) |
| `HandleObsoleteTarget` | 1 | [pie.ps:950](SimCity/Stacks/pie.ps#L950) |
| `HandleUp` | 1 | [tntmenu.ps:340](HyperLook/src/HyperLook/tntmenu.ps#L340) |
| `helpable?` | 2 | [SimTNTFixes.script:360](SimCity/Stacks/SimTNTFixes.script#L360) |
| `HLKey` | 4 | [tntcanvas.ps:122](HyperLook/src/HyperLook/tntcanvas.ps#L122) |
| `HourHandDrawing` | 1 | [ClockEditor.stack:297](demos/HyperLook-Clocks/ClockEditor.stack#L297) |
| `inhibitfocus` | 1 | [SimTNTTextField.class:47](SimCity/Stacks/SimTNTTextField.class#L47) |
| `InitPieMenu` | 1 | [pie.ps:1450](SimCity/Stacks/pie.ps#L1450) |
| `insertcharacter` | 1 | [SimCityTextField.class:59](SimCity/Stacks/SimCityTextField.class#L59) |
| `insertitem` | 1 | [tntmenu.ps:597](HyperLook/src/HyperLook/tntmenu.ps#L597) |
| `installmethod` | 25 | [fixes.ps:202](HyperLook/src/HyperLook/fixes.ps#L202) |
| `invalidate` | 19 | [fixes.ps:180](HyperLook/src/HyperLook/fixes.ps#L180) |
| `Invalidate` | 1 | [PieMenuProps.stack:127](SimCity/Stacks/PieMenuProps.stack#L127) |
| `item` | 6 | [SimCityMenuButton.class:162](SimCity/Stacks/SimCityMenuButton.class#L162) |
| `Item` | 6 | [pie.ps:268](SimCity/Stacks/pie.ps#L268) |
| `itemcount` | 12 | [SimCityMenuButton.class:195](SimCity/Stacks/SimCityMenuButton.class#L195) |
| `itemlist+layout` | 2 | [SimTNTFixes.script:356](SimCity/Stacks/SimTNTFixes.script#L356) |
| `ItemOutline` | 1 | [PieMenuProps.stack:227](SimCity/Stacks/PieMenuProps.stack#L227) |
| `KeyStart` | 1 | [SimTNTTextField.class:56](SimCity/Stacks/SimTNTTextField.class#L56) |
| `kick` | 2 | [SharedModel.class:166](SimCity/Stacks/SharedModel.class#L166) |
| `label` | 1 | [SimTNTFixes.script:376](SimCity/Stacks/SimTNTFixes.script#L376) |
| `Layout` | 1 | [pie.ps:359](SimCity/Stacks/pie.ps#L359) |
| `LayoutInit` | 1 | [pie.ps:374](SimCity/Stacks/pie.ps#L374) |
| `LayoutItemRadius` | 1 | [pie.ps:376](SimCity/Stacks/pie.ps#L376) |
| `LayoutOuterRadius` | 1 | [pie.ps:377](SimCity/Stacks/pie.ps#L377) |
| `layoutparameters` | 2 | [SimTNTFixes.script:341](SimCity/Stacks/SimTNTFixes.script#L341) |
| `LayoutValidateItems` | 1 | [pie.ps:375](SimCity/Stacks/pie.ps#L375) |
| `load` | 2 | [capture.ps:129](HyperLook/src/HyperLook/capture.ps#L129) |
| `location` | 9 | [SimCityFundSlider.class:139](SimCity/Stacks/SimCityFundSlider.class#L139) |
| `map` | 9 | [tntcanvas.ps:323](HyperLook/src/HyperLook/tntcanvas.ps#L323) |
| `markitem` | 5 | [DrawTool.class:4151](HyperLook/src/HyperLook/DrawTool.class#L4151) |
| `MenuKeySelect` | 1 | [tntmenu.ps:464](HyperLook/src/HyperLook/tntmenu.ps#L464) |
| `MenuSelect` | 1 | [tntmenu.ps:327](HyperLook/src/HyperLook/tntmenu.ps#L327) |
| `MenuSelectItem` | 3 | [tntmenu.ps:307](HyperLook/src/HyperLook/tntmenu.ps#L307) |
| `MenuStart` | 3 | [SimTNTPanel.class:53](SimCity/Stacks/SimTNTPanel.class#L53) |
| `MetaKey` | 3 | [DrawTool.class:4196](HyperLook/src/HyperLook/DrawTool.class#L4196) |
| `minsize` | 7 | [SimCityFundSlider.class:130](SimCity/Stacks/SimCityFundSlider.class#L130) |
| `MinuteHandDrawing` | 1 | [ClockEditor.stack:348](demos/HyperLook-Clocks/ClockEditor.stack#L348) |
| `modifierdown?` | 16 | [DrawTool.class:323](HyperLook/src/HyperLook/DrawTool.class#L323) |
| `move` | 3 | [tntcanvas.ps:350](HyperLook/src/HyperLook/tntcanvas.ps#L350) |
| `mymodel` | 2 | [SharedModel.class:186](SimCity/Stacks/SharedModel.class#L186) |
| `MyStack` | 6 | [PieMenuProps.stack:137](SimCity/Stacks/PieMenuProps.stack#L137) |
| `NameObject` | 2 | [BackGround.class:212](HyperLook/src/HyperLook/BackGround.class#L212) |
| `new` | 66 | [DrawTool.class:345](HyperLook/src/HyperLook/DrawTool.class#L345) |
| `NewInit` | 8 | [RootObject.class:273](HyperLook/src/HyperLook/RootObject.class#L273) |
| `NewItem` | 8 | [fixes.ps:188](HyperLook/src/HyperLook/fixes.ps#L188) |
| `NewMagic` | 2 | [SharedModel.class:80](SimCity/Stacks/SharedModel.class#L80) |
| `NormalCursor` | 1 | [CardObject.class:558](HyperLook/src/HyperLook/CardObject.class#L558) |
| `notifier` | 2 | [SimTNTFixes.script:357](SimCity/Stacks/SimTNTFixes.script#L357) |
| `NotifyItem` | 1 | [pie.ps:851](SimCity/Stacks/pie.ps#L851) |
| `ObjectName` | 1 | [Notepad.stack:251](HyperLook/stacks/misc/Notepad.stack#L251) |
| `ObjectProps` | 2 | [HappyProps.stack:155](demos/Happy/HappyProps.stack#L155) |
| `ObjectString` | 1 | [util.ps:209](HyperLook/src/HyperLook/util.ps#L209) |
| `Obscured?` | 1 | [Stack.class:317](HyperLook/src/HyperLook/Stack.class#L317) |
| `OnAscii` | 5 | [OpenDir.stack:248](HyperLook/stacks/system/OpenDir.stack#L248) |
| `OnClose` | 5 | [StackFrame.class:464](HyperLook/src/HyperLook/StackFrame.class#L464) |
| `OnMouse` | 19 | [ButtonIdeas.stack:61](HyperLook/stacks/misc/ButtonIdeas.stack#L61) |
| `OnOpen` | 9 | [StackFrame.class:455](HyperLook/src/HyperLook/StackFrame.class#L455) |
| `Open` | 2 | [OpenDir.stack:267](HyperLook/stacks/system/OpenDir.stack#L267) |
| `OutlineOK?` | 1 | [PieMenuProps.stack:229](SimCity/Stacks/PieMenuProps.stack#L229) |
| `OverlayPreview` | 1 | [pie.ps:815](SimCity/Stacks/pie.ps#L815) |
| `Paint` | 1 | [tntcanvas.ps:232](HyperLook/src/HyperLook/tntcanvas.ps#L232) |
| `paint` | 4 | [SimCityMenuButton.class:133](SimCity/Stacks/SimCityMenuButton.class#L133) |
| `PaintCurrentValue` | 2 | [pie.ps:776](SimCity/Stacks/pie.ps#L776) |
| `PaintFrame` | 2 | [pie.ps:558](SimCity/Stacks/pie.ps#L558) |
| `PaintItems` | 2 | [pie.ps:559](SimCity/Stacks/pie.ps#L559) |
| `PaintView` | 1 | [SimCityEditorView.class:263](SimCity/Stacks/SimCityEditorView.class#L263) |
| `PanStop` | 1 | [SimCityMapView.class:103](SimCity/Stacks/SimCityMapView.class#L103) |
| `PieCancel` | 1 | [pie.ps:784](SimCity/Stacks/pie.ps#L784) |
| `PieMenuStart` | 4 | [pie.ps:1204](SimCity/Stacks/pie.ps#L1204) |
| `PieMenuStop` | 3 | [pie.ps:788](SimCity/Stacks/pie.ps#L788) |
| `PieMotion` | 7 | [PieMenu.class:162](SimCity/Stacks/PieMenu.class#L162) |
| `PieStart` | 2 | [pie.ps:642](SimCity/Stacks/pie.ps#L642) |
| `PieStop` | 1 | [pie.ps:784](SimCity/Stacks/pie.ps#L784) |
| `PieTrack` | 2 | [pie.ps:1335](SimCity/Stacks/pie.ps#L1335) |
| `pinnable?` | 1 | [SimTNTFixes.script:405](SimCity/Stacks/SimTNTFixes.script#L405) |
| `pinnedlabel` | 1 | [SimTNTFixes.script:377](SimCity/Stacks/SimTNTFixes.script#L377) |
| `place` | 1 | [pie.ps:990](SimCity/Stacks/pie.ps#L990) |
| `placement` | 2 | [SimTNTFixes.script:324](SimCity/Stacks/SimTNTFixes.script#L324) |
| `PointInItem?` | 1 | [pie.ps:300](SimCity/Stacks/pie.ps#L300) |
| `pointtoitem` | 2 | [pie.ps:304](SimCity/Stacks/pie.ps#L304) |
| `popdown` | 6 | [tntmenu.ps:282](HyperLook/src/HyperLook/tntmenu.ps#L282) |
| `popup` | 3 | [tntmenu.ps:278](HyperLook/src/HyperLook/tntmenu.ps#L278) |
| `preferredsize` | 6 | [SimCityFundSlider.class:140](SimCity/Stacks/SimCityFundSlider.class#L140) |
| `PreviewItem` | 1 | [pie.ps:817](SimCity/Stacks/pie.ps#L817) |
| `printer` | 2 | [PrinterQueue.stack:359](HyperLook/stacks/misc/PrinterQueue.stack#L359) |
| `promote` | 8 | [stackio.ps:619](HyperLook/src/HyperLook/stackio.ps#L619) |
| `properties` | 2 | [SimTNTFixes.script:332](SimCity/Stacks/SimTNTFixes.script#L332) |
| `r` | 1 | [ColorPallet.stack:42](HyperLook/stacks/system/ColorPallet.stack#L42) |
| `Radius` | 1 | [pie.ps:1307](SimCity/Stacks/pie.ps#L1307) |
| `range` | 2 | [SimCityFundSlider.class:78](SimCity/Stacks/SimCityFundSlider.class#L78) |
| `regionclientlist` | 1 | [pie.ps:1483](SimCity/Stacks/pie.ps#L1483) |
| `ReInit` | 2 | [RootObject.class:273](HyperLook/src/HyperLook/RootObject.class#L273) |
| `removeclient` | 2 | [pie.ps:935](SimCity/Stacks/pie.ps#L935) |
| `removeforwarder` | 1 | [tntcanvas.ps:195](HyperLook/src/HyperLook/tntcanvas.ps#L195) |
| `removenoticer` | 1 | [tntcanvas.ps:194](HyperLook/src/HyperLook/tntcanvas.ps#L194) |
| `repaint` | 1 | [tntmenu.ps:69](HyperLook/src/HyperLook/tntmenu.ps#L69) |
| `reshape` | 10 | [tntcanvas.ps:343](HyperLook/src/HyperLook/tntcanvas.ps#L343) |
| `Reveal` | 1 | [pie.ps:658](SimCity/Stacks/pie.ps#L658) |
| `RevealLater` | 3 | [pie.ps:1282](SimCity/Stacks/pie.ps#L1282) |
| `RevealNow` | 3 | [pie.ps:1240](SimCity/Stacks/pie.ps#L1240) |
| `Save` | 1 | [SaveFile.stack:339](HyperLook/stacks/system/SaveFile.stack#L339) |
| `SaveStackToFile` | 1 | [SaveStack.stack:47](HyperLook/stacks/system/SaveStack.stack#L47) |
| `SelectCursor` | 1 | [Stack.class:571](HyperLook/src/HyperLook/Stack.class#L571) |
| `SelectionStart` | 1 | [SimTNTTextField.class:51](SimCity/Stacks/SimTNTTextField.class#L51) |
| `sendtarget` | 1 | [PieMenu.class:163](SimCity/Stacks/PieMenu.class#L163) |
| `SendToX?` | 1 | [tntcanvas.ps:131](HyperLook/src/HyperLook/tntcanvas.ps#L131) |
| `set3D` | 1 | [SimTNTFixes.script:423](SimCity/Stacks/SimTNTFixes.script#L423) |
| `setabbreviated` | 1 | [SimCityMenuButton.class:110](SimCity/Stacks/SimCityMenuButton.class#L110) |
| `setchoicemode` | 2 | [SimCityMenuButton.class:127](SimCity/Stacks/SimCityMenuButton.class#L127) |
| `setcolors` | 8 | [PieMenu.class:140](SimCity/Stacks/PieMenu.class#L140) |
| `SetCurrentValue` | 3 | [pie.ps:294](SimCity/Stacks/pie.ps#L294) |
| `setcursor` | 4 | [PieMenu.class:116](SimCity/Stacks/PieMenu.class#L116) |
| `setdefault` | 2 | [SimCityMenuButton.class:126](SimCity/Stacks/SimCityMenuButton.class#L126) |
| `setdelta` | 2 | [SimCityFundSlider.class:46](SimCity/Stacks/SimCityFundSlider.class#L46) |
| `setendboxes` | 1 | [SimCityFundSlider.class:62](SimCity/Stacks/SimCityFundSlider.class#L62) |
| `SetFontMenu` | 1 | [SystemProps.stack:256](HyperLook/stacks/system/SystemProps.stack#L256) |
| `setfuture` | 1 | [CAM.class:16](demos/CAM/CAM.class#L16) |
| `setinitialangle` | 1 | [PieMenu.class:141](SimCity/Stacks/PieMenu.class#L141) |
| `setinvoker` | 3 | [pie.ps:117](SimCity/Stacks/pie.ps#L117) |
| `setitemlist` | 8 | [PieMenu.class:160](SimCity/Stacks/PieMenu.class#L160) |
| `SetItemOutline` | 1 | [PieMenuProps.stack:230](SimCity/Stacks/PieMenuProps.stack#L230) |
| `setjustification` | 1 | [SimCitySettings.class:75](SimCity/Stacks/SimCitySettings.class#L75) |
| `setlabel` | 1 | [pie.ps:987](SimCity/Stacks/pie.ps#L987) |
| `SetLayoutData` | 2 | [fixes.ps:189](HyperLook/src/HyperLook/fixes.ps#L189) |
| `setlayoutparameters` | 1 | [SimCitySettings.class:76](SimCity/Stacks/SimCitySettings.class#L76) |
| `SetMagnification` | 1 | [SimCityEditor.stack:517](SimCity/Stacks/SimCityEditor.stack#L517) |
| `setmenu` | 1 | [DrawTool.class:479](HyperLook/src/HyperLook/DrawTool.class#L479) |
| `setminimumvisible` | 1 | [SimCityFundSlider.class:50](SimCity/Stacks/SimCityFundSlider.class#L50) |
| `setnotifier` | 7 | [SimCityFundSlider.class:52](SimCity/Stacks/SimCityFundSlider.class#L52) |
| `setpast` | 1 | [CAM.class:17](demos/CAM/CAM.class#L17) |
| `setpiemenu` | 3 | [PieMenu.class:119](SimCity/Stacks/PieMenu.class#L119) |
| `setpinnable` | 1 | [SimCityMenuButton.class:129](SimCity/Stacks/SimCityMenuButton.class#L129) |
| `setpinnedlabel` | 1 | [SimCityMenuButton.class:130](SimCity/Stacks/SimCityMenuButton.class#L130) |
| `setpreviewer` | 1 | [SimCityFundSlider.class:69](SimCity/Stacks/SimCityFundSlider.class#L69) |
| `setrange` | 3 | [SimCityFundSlider.class:45](SimCity/Stacks/SimCityFundSlider.class#L45) |
| `SetScript` | 2 | [BackGround.class:115](HyperLook/src/HyperLook/BackGround.class#L115) |
| `setselection` | 1 | [Clipboard.stack:142](HyperLook/stacks/system/Clipboard.stack#L142) |
| `settarget` | 10 | [PieMenu.class:118](SimCity/Stacks/PieMenu.class#L118) |
| `settextfont` | 6 | [SimCityFundSlider.class:49](SimCity/Stacks/SimCityFundSlider.class#L49) |
| `settickmarks` | 1 | [SimCityFundSlider.class:63](SimCity/Stacks/SimCityFundSlider.class#L63) |
| `settrackable` | 1 | [tntcanvas.ps:205](HyperLook/src/HyperLook/tntcanvas.ps#L205) |
| `SetValue` | 15 | [PrinterQueue.stack:300](HyperLook/stacks/misc/PrinterQueue.stack#L300) |
| `setvalue` | 18 | [SimCityFundSlider.class:47](SimCity/Stacks/SimCityFundSlider.class#L47) |
| `Show` | 4 | [DrawTool.class:4182](HyperLook/src/HyperLook/DrawTool.class#L4182) |
| `showat` | 1 | [pie.ps:1281](SimCity/Stacks/pie.ps#L1281) |
| `Showing?` | 3 | [StackFrame.class:252](HyperLook/src/HyperLook/StackFrame.class#L252) |
| `showxy` | 2 | [PullDown.class:275](HyperLook/src/HyperLook/PullDown.class#L275) |
| `SimCity` | 2 | [SimCity.script:166](SimCity/Stacks/SimCity.script#L166) |
| `SimCityEditor` | 1 | [SimCity.script:364](SimCity/Stacks/SimCity.script#L364) |
| `SimCityMap` | 1 | [SimCity.script:656](SimCity/Stacks/SimCity.script#L656) |
| `SimCityNotice` | 2 | [SimCity.script:450](SimCity/Stacks/SimCity.script#L450) |
| `size` | 10 | [SimCity.script:126](SimCity/Stacks/SimCity.script#L126) |
| `StackColor` | 3 | [Clocks.stack:321](HyperLook/stacks/misc/Clocks.stack#L321) |
| `StackOnAscii` | 1 | [Stack.class:418](HyperLook/src/HyperLook/Stack.class#L418) |
| `StackOnAsciiUp` | 1 | [Stack.class:419](HyperLook/src/HyperLook/Stack.class#L419) |
| `StackOnLeft` | 1 | [Stack.class:400](HyperLook/src/HyperLook/Stack.class#L400) |
| `StackOnMeta` | 1 | [Stack.class:415](HyperLook/src/HyperLook/Stack.class#L415) |
| `StackOnMiddle` | 1 | [Stack.class:409](HyperLook/src/HyperLook/Stack.class#L409) |
| `StackOnRight` | 1 | [Stack.class:412](HyperLook/src/HyperLook/Stack.class#L412) |
| `StartMenuTracking` | 1 | [pie.ps:1212](SimCity/Stacks/pie.ps#L1212) |
| `StipplePath` | 3 | [SimTNTFixes.script:460](SimCity/Stacks/SimTNTFixes.script#L460) |
| `StrokeCanvas` | 1 | [Stack.class:294](HyperLook/src/HyperLook/Stack.class#L294) |
| `SubClasses` | 1 | [DocBrowser.script:173](HyperLook/stacks/system/DocBrowser.script#L173) |
| `submenu` | 1 | [pie.ps:1350](SimCity/Stacks/pie.ps#L1350) |
| `superclasses` | 3 | [CardObject.class:648](HyperLook/src/HyperLook/CardObject.class#L648) |
| `target` | 2 | [pie.ps:958](SimCity/Stacks/pie.ps#L958) |
| `textfont` | 4 | [SimTNTFixes.script:345](SimCity/Stacks/SimTNTFixes.script#L345) |
| `ThrowPie` | 1 | [pie.ps:705](SimCity/Stacks/pie.ps#L705) |
| `ToBack` | 1 | [SimCityPanel.class:124](SimCity/Stacks/SimCityPanel.class#L124) |
| `tobottom` | 1 | [SimCityPanel.class:124](SimCity/Stacks/SimCityPanel.class#L124) |
| `ToFront` | 1 | [SimCityPanel.class:123](SimCity/Stacks/SimCityPanel.class#L123) |
| `totop` | 4 | [SimCity.script:121](SimCity/Stacks/SimCity.script#L121) |
| `TrackCancel` | 1 | [track.ps:220](HyperLook/src/HyperLook/track.ps#L220) |
| `TrackMotion` | 2 | [track.ps:231](HyperLook/src/HyperLook/track.ps#L231) |
| `TrackStart` | 6 | [track.ps:175](HyperLook/src/HyperLook/track.ps#L175) |
| `TrackStop` | 1 | [track.ps:211](HyperLook/src/HyperLook/track.ps#L211) |
| `understands?` | 1 | [pie.ps:965](SimCity/Stacks/pie.ps#L965) |
| `unmap` | 10 | [tntmenu.ps:365](HyperLook/src/HyperLook/tntmenu.ps#L365) |
| `unmarkall` | 5 | [DrawTool.class:4147](HyperLook/src/HyperLook/DrawTool.class#L4147) |
| `unpin` | 1 | [SimCityMenuButton.class:144](SimCity/Stacks/SimCityMenuButton.class#L144) |
| `Untitled?` | 2 | [ExitHyperLook.stack:51](HyperLook/stacks/system/ExitHyperLook.stack#L51) |
| `untrigger` | 1 | [pie.ps:1397](SimCity/Stacks/pie.ps#L1397) |
| `update` | 1 | [CAMView.class:109](demos/CAM/CAMView.class#L109) |
| `UpdateModel` | 2 | [SharedModel.class:188](SimCity/Stacks/SharedModel.class#L188) |
| `Validate` | 4 | [SimCityFundSlider.class:150](SimCity/Stacks/SimCityFundSlider.class#L150) |
| `validate` | 1 | [pie.ps:360](SimCity/Stacks/pie.ps#L360) |
| `ValidatePanel` | 1 | [SimCityPanel.class:195](SimCity/Stacks/SimCityPanel.class#L195) |
| `value` | 17 | [SimCityFundSlider.class:105](SimCity/Stacks/SimCityFundSlider.class#L105) |
| `Value` | 1 | [SimCityMap.stack:1928](SimCity/Stacks/SimCityMap.stack#L1928) |
| `visualstate` | 2 | [SimTNTFixes.script:362](SimCity/Stacks/SimTNTFixes.script#L362) |
| `WaitCursor` | 1 | [CardObject.class:547](HyperLook/src/HyperLook/CardObject.class#L547) |
| `WidePath` | 1 | [BackGround.class:145](HyperLook/src/HyperLook/BackGround.class#L145) |
| `Width` | 6 | [SimCitySurveyor.stack:808](SimCity/Stacks/SimCitySurveyor.stack#L808) |

↑ [Funtime](README.md)
