# 6. Object Properties

From the HyperLook 1.5 manual (The Turing Institute, 1992), chapter 6, pages 6-1 to 6-28: the
OCR text of the scan ([../hyperlook-manual-ocr/](../hyperlook-manual-ocr/)), corrected by hand
against it. Names in the manual's typewriter face (menu items, buttons, fields) are in `code`.
Figures are described in brackets, with the page of the scan they are on: part 4 is
`HyperLook-Manual-Part-4-of-6.pdf`. Page 6-1 is the chapter's title page and 6-28 is blank.

<!-- 6-2 -->

This chapter explains the properties of the HyperLook user interface objects. In Chapter 5,
"Editing Stacks" you found out how to create and edit objects interactively.

In this chapter you will find out how to change an object's properties so that it looks just the
way you want it to. You have the freedom to change object properties such as, color, font, shape
and size. Every HyperLook object has properties which can be changed.

> **Figure 124.** Every object has properties. [A stack, `Untitled-1#1`, with a pair of arrow
> buttons in the bottom left corner and a "card 1 of 1" field in the bottom right. Arrows lead
> from each to its property sheet: the arrow button's (`Button: NextButton`, `Layer:
> BackGround`, `Type: Drawing`, with the arrow drawing in the graphics editor) and the field's
> (`Layer: BackGround`, `Adjust: Right`, `Focus Number: 100`, `Value: card 1 of 1`,
> `Transparent` checked). Part 4, page 10.]

Before reading this chapter, you should be familiar with Chapter 3, "Using HyperLook" and
Chapter 5, "Editing Stacks".

<!-- 6-3 -->

## Generic Properties

When editing a stack you can edit the properties of an object by selecting the object and then
choosing `Info` from the stack's `Object` menu. You can also double click on the selected object
or press the Props function key on the keyboard, while the object is selected. This shows the
object's property stack.

[In the margin: the Props key.]

> **Figure 125.** The properties of a Button object. [The `Object Properties` stack. Its top
> half, labelled Generic Properties: the line `Button: #NextButton`, with the object type
> (`Button`) and the object name (`#NextButton`) pointed out; `Layer: BackGround`; `Glue:` N, E,
> S and W checkboxes, S and W checked; `Pos: 65 15`, `Size: 35 40`, `Visible` checked; `Font:
> Times`, `18`, `P`; the `Stroke` and `Fill` color selectors. Its bottom half, labelled Specific
> Properties (Button): `Label: NextButton`, `Type: Drawing`, and a graphics editor with the
> arrow drawing at 100%. Along the bottom the buttons `Script` and `Help` on the left, `Reset`,
> `Apply` and `Done` on the right. Part 4, page 11.]

The property stack is divided into two sections. The top half contains properties that apply to
every object in the system (generic properties). The bottom half contains the properties that
apply only to the type of object which you have selected (specific properties).

The generic properties are explained next. After that you'll find out about the specific
properties of each type of object.

<!-- 6-4 -->

## Editing Properties

When editing properties, no changes are made to the selected object until you press the `Apply`
button. The properties are then applied to the object and the object is given the new values.

You can throw away changes made to the properties by pressing `Reset`. When you have finished
editing the properties press `Done`. Remember to press `Apply` if you want to make the changes
permanent. You will be warned if you press `Done` without first pressing `Apply`.

The `Script` button shows the object's script. See Chapter 7, "Scripting".

It is possible, but not advisable, to select another object while an object's properties are
visible. The object properties will still apply to the first object.

The `Help` button edit the object's help text and is explained in "Defining Help" on page 5-29.

## Object Name Property

The object name field (the top most field in the `ObjectProps` stack), lets you change the name
of an object. The name should contain only letters and digits. This makes it easier to interface
with programming languages like C.

Object names must be unique within each stack. You cannot define two components with the same
name on the same stack. A warning is displayed if you have chosen a name which is already in
use.

> **Figure 126.** Somebody tried to create a second object called `ExitButton`. [A `Message`
> window: "Duplicate Object Name ExitButton", and a `Done` button. Part 4, page 12.]

<!-- 6-5 -->

## Layer Property

The `Layer` pulldown lets you select the layer of the object. You can select `Stack`,
`Background` or `Card`. See "Cards and BackGrounds" on page 5-24 on how these layers affect the
object's behavior.

## Glue Property

The `Glue` checkboxes[^1] let you specify the way an object behaves when the stack is resized
(see "Making a Stack Resizable" on page 5-11 on how to make a stack resizable). You can define
how the object is *glued* to the edges of the stack.

> **Figure 127.** An object glued to the north and to the east edge of the stack. [An `Ok`
> button with arrows from it to the top and right edges, in a small stack ("before") and a
> larger one ("after"), where it has kept its distance from the top right corner. Part 4,
> page 13.]

For example, an object which is glued to the north edge and to the east edge of the stack will
remain in the same position relative to the north east corner of the stack.

If an object is glued to opposing edges, i.e. the west and the east edge, it will be stretched
in order to satisfy the glue constraints.

> **Figure 128.** An object glued to the east and to the west side of the stack. [The `Ok`
> button with arrows to the left and right edges, "before" and "after": in the wider stack it
> has stretched. Part 4, page 13.]

[^1]: **N** = north, **E** = east, **S** = south, **W** = west

<!-- 6-6 -->

## Position and Size Properties

The `Pos` and `Size` numeric fields let you specify the exact position and size of the object.
See "Moving Objects" on page 5-16 and "Sizing Objects" on page 5-17 on how to change these
parameters interactively.

> **Figure 129.** The coordinate system of a stack. [A stack drawn on axes, the x-axis from 0
> to 300 along the bottom and the y-axis from 0 to 200 up the left, with a `Button` whose
> corners are marked at x 210 and 310, y 45 and 70: "position=210,45 size=100x25". Part 4,
> page 14.]

The coordinates are relative to the bottom left corner of the stack.

## Visible Property

The `Visible` checkbox lets you select whether an object is visible or not. It is sometimes
convenient to make an object invisible. The user can not interact with an invisible object in
any way, until you make it visible again!

<!-- 6-7 -->

## Font Property

The `Font` pulldowns let you change the font, font size and font style[^2] of the object. See
"Changing the System Fonts" on page 3-31 to see how to change the list of fonts.

> **Figure 130.** Buttons with different fonts. [Three square buttons: "Button" in LucidaSans
> Bold, "Button" in Times-Roman Italic, and a row of dingbats in ZapfDingbats Plain. Part 4,
> page 15.]

## Color Properties

The `Stroke` color selector lets you select the stroke (line and text) color of the object. The
`Fill` color selector lets you select the fill (interior) color of the object.

> **Figure 131.** Changing the color properties. [The same scrolling text, "The stroke color
> selector lets you select the", twice: dark text on a light fill, then light text on a dark
> fill. Part 4, page 15.]

See "The Color Pallet" on page 3-20 on how to change the default set of colors.

These are the generic object properties. They apply to all object types. Let's now look at
specific object properties for different types of object.

[^2]: **P** = plain, **B** = bold, **I** = italic, **BI** = bold and italic

<!-- 6-8 -->

## Button Properties

Buttons do something when you press them and they are used a lot in HyperLook. Lots of
different types of button are provided, but you can also draw your own with the graphics editor.

Buttons are activated by pressing them with the left mouse button. The button's action is
executed when the mouse is released inside the perimeter of the button.

> **Figure 132.** The properties of a Button object. [`Button: OpenClose`, `Layer: Card`, `Pos:
> 65 100`, `Size: 75 110`, `Visible` checked, `Font: Times 18 P`. The bottom half: `Label:
> Button`, `Type: Alternating Drawing`, and the graphics editor with a lever drawing. Part 4,
> page 16.]

We're only interested in the specific button properties, so concentrate on the bottom half of
Figure 132.

The `Type` pulldown lets you select the type of button. You can choose from `Rounded Button`,
`Square Button`, `Transparent Button`, `Checkbox`, `Small Checkbox`, `Drawing` and `Alternating
Drawing`. The button types are discussed below.

<!-- 6-9 -->

### Push Buttons

Rounded push buttons and square push buttons are the most common types of button. When the
mouse is clicked in the button, it highlights. When the mouse is released, the button returns
to its normal state.

> **Figure 133.** Examples of rounded and square buttons. [Rounded buttons "Rounded" and "ok",
> square buttons `Reset` and `Apply`. Part 4, page 17.]

Fill in the `Label` field to specify the text displayed in the button.

### Transparent Buttons

Transparent buttons are used to detect mouse clicks in an area. You can overlay them on a
drawing of some sort to detect a click in a certain part of the drawing.

> **Figure 134.** Transparent buttons on top of a drawing. [A drawing of a robot arm with three
> hatched rectangles over it, the transparent buttons, labelled shoulder, elbow and hand. Part
> 4, page 17.]

Transparent buttons act as normal buttons but they have no visual appearance, so you can't see
them. You can specify a label for a transparent button if you want to, but you won't see it!

<!-- 6-10 -->

### Checkboxes

A checkbox button is used to indicate a Boolean state, on or off. They come in two sizes, big or
small.

> **Figure 135.** Examples of checkboxes. ["Married" unchecked, "Happy" checked, and a small
> checkbox "Visible" checked. Part 4, page 18.]

The value of a checkbox is `0` for false (not highlighted) and `1` for true (highlighted). Fill
in the `Label` field to specify the text printed next to the text box.

### Drawing Buttons

A drawing button is most frequently used to display a drawing in a stack. Pasting a drawing from
a graphics editor into a stack automatically creates a drawing button containing the drawing
(see "Pasting Text and Graphics" on page 5-22).

> **Figure 136.** A drawing button. [A cartoon egghead in a tie and glasses thinking "Impress
> me!". Part 4, page 18.]

The graphics editor lets you create or edit the drawing for the button. Note that you sometimes
need to adjust the size of the button before you can see the whole drawing.

### Alternating Drawing Buttons

An alternating drawing button contains multiple drawings, which are used to display different
states of the button. There is one drawing for each state of the button, and each time you press
the button the drawing changes from one to the next.

<!-- 6-11 -->

In this way it is easy to create graphically pleasing buttons like switches and levers.

> **Figure 137.** Examples of alternating drawing buttons. [A lever in a slotted panel, a toggle
> switch marked ON and OFF, and a half-round dial with a pointer and positions 1, 2 and 3. Part
> 4, page 19.]

To specify the states for the button you need to draw each state in the graphics editor on the
button properties stack. Each state should be a single drawing object, so group objects together
so that you have one object per state. Place all the states on top of each other starting with
the initial state at the bottom of the pile.

> **Figure 138.** Button states drawn on top of each other. [Two drawings of the lever panel, one
> with the lever up and one with it tilted, with arrows to the two drawn one on top of the other.
> Part 4, page 19.]

Now you have given HyperLook all the information it needs to create an alternating drawing
button.

Note that the button will redraw between states using the fill color of the button as the
background of the drawing. Make sure that the fill color matches the background color of the
window!

<!-- 6-12 -->

## Field Properties

> **Figure 139.** Examples of field objects. [`Name: Marcel` and `Address: ange straat 123`,
> the address scrolled, with the editable field, its scroll left button and a non editable
> field pointed out. Part 4, page 20.]

> **Figure 140.** The property stack of a Field object. [`Field: #9`, `Layer: Card`, `Pos: 160
> 35`, `Size: 100 30`, `Font: LucidaSans 14 B`. The bottom half: `Adjust: Left`, `Focus Number:
> 100`, the `Selection`, `Scroll` and `Scroll Fill` color selectors, `Value:`, `Max length:`,
> and the checkboxes `Editable` (checked), `Transparent`, `Boxed` and `Number`. Part 4, page
> 20.]

A field is a single line of text which can scroll horizontally. It is used for labels or to let
the user enter a single line of text.

You usually finish editing a text field by hitting the Return or Esc key, then the action
associated with the field is then executed.

See "Editing Text" on page 3-14 on how to edit text using keyboard short cuts. You can copy and
paste text to and from fields using the clipboard, see "The System Properties" on page 3-31. See
"Text Properties" on page 6-15 if you want to use a multi line text editor.

### Field Properties Explained

We're only interested in the specific properties of field objects, so concentrate on the bottom
half of Figure 140.

<!-- 6-13 -->

The `Value` field lets you enter the text to be displayed in the field. You can do this even if
the text field itself is not editable.

The `Transparent` checkbox lets you choose whether the text field is transparent or opaque. A
transparent field can not be edited.

The `Boxed` checkbox lets you choose whether a box is drawn around the text field. The border
color of the box is the same as the text color.

The `Selection`, `Scroll` and `Scroll Fill` color selectors let you change the colors of
selected text and scroll buttons.

The `Editable` checkbox determines whether the user can type into the field directly. If the
field is not editable it is usually used for display only.

The `Adjust` pulldown lets you select how the field is adjusted. You can choose `Left`, `Center`
or `Right`.

The `Max length` field lets you limit the length of the text field to a maximum number of
characters. If you don't enter a value here, then the maximum length is 65000 characters.

### Numeric Fields

The `Number` checkbox is used to specify whether or not a field is numeric. A numeric field
restricts the user to entering numbers. Numbers can start with a "-" and may contain a decimal
point.

### Controlling the Input Focus

The object which is receiving typed characters is said to hold the input focus. It's useful to
be able to control the input focus so that user of your application can enter text in a logical
sequence.

The `Focus Number` field lets you specify the focus number of the field. This number is used to
establish some ordering between text objects when more than one editable text object is visible.
The order is used to decide the sequence in which input focus is passed around between objects.

<!-- 6-14 -->

[In the margin: the Control and T keys.]

When editing text in a stack, typing `Control-T` forwards the input focus to next editable text
object in the stack. You can also force the input focus to go to a particular text object by
clicking on it. This applies to any object which can accept typed characters.

> **Figure 141.** The focus number affects the order. The order is: Title, Name, Address,
> Country. [Four fields with their focus numbers: `Name: Marcel` 100 (second), `Address: ange
> straat 123` 100 (third), `Country: Holland` 101 (last), `Title: Research Assist` 50 (first).
> Part 4, page 22.]

The object with the *smallest* focus number gets the initial focus, that is when the stack or
card is opened. After that, the focus is forwarded to the text object with the next higher focus
number.

If there is more than one text object with the same focus number, then the front to back
ordering is used.

The default input focus number is 100. This number is chosen so that there are plenty of lower
and higher input focus numbers. Leaving the input focus number field empty means that the object
does not compete for the input focus. It means that you have to click on it to give it the input
focus.

<!-- 6-15 -->

## Text Properties

Text objects are used for multi-line text editing. They provide editing facilities that allow
editing of text up to 65000 characters long.

> **Figure 142.** Some examples of text objects. ["The quick brown fox jumps over the lazy dog."
> three times, in boxes of different widths and fonts. Part 4, page 23.]

In this section we're concerned with text properties, not text editing. See "Editing Text" on
page 3-14 to see how to edit text using keyboard short cuts. See "The Clipboard" on page 3-18 to
see how to copy and paste text.

> **Figure 143.** The properties of a Text object. [`Text: #7`, `Pos: 60 100`, `Size: 120 95`,
> `Font: LucidaSans 14 B`. The bottom half: `Adjust: Left`, `Focus Number: 100`, a `Value:`
> text, the `Selection`, `Scroll Act` and `Scroll Fill` color selectors, and the checkboxes
> `Editable` (checked), `Scrollbar` (checked), `Transparent`, `Boxed` (checked) and
> `AutoIndent` (checked). Part 4, page 23.]

### Text Properties Explained

We're only interested in the specific properties of text objects, so concentrate on the bottom
half of Figure 143.

<!-- 6-16 -->

The `Value` field lets you enter the text for the text object. You can do this even if the text
object is not editable.

The `Adjust` field lets you select the way the text is formatted. You can choose from:

- `None`. No formatting, lines are broken only where you type a newline.
- `Wrap`. Lines are broken at the last character that fits.
- `Left`. Lines are broken at word boundaries. The text is left justified.
- `Center`. Lines are broken at word boundaries. The text is centered.
- `Right`. Lines are broken at word boundaries. The text is right justified.

> **Figure 144.** Different text adjustments. ["The quick brown fox jumps over the lazy dog." in
> five narrow boxes: none (one line, cut off: "The quick br"), wrap (broken mid-word: "own fox
> jum", "ps over the l"), left, center and right. Part 4, page 24.]

The `Selection`, `Scroll Act` and `Scroll Fill` color selectors let you change the colors of the
selection and the scroll bar.

The `Editable` checkbox controls whether the user can edit the text. If the text is not editable
it is usually used for display only.

The `Scrollbar` checkbox lets you choose whether the text has a scrollbar. The text cannot be
transparent and scrollable at the same time.

The `Transparent` checkbox lets you choose whether the text is transparent or opaque. A
transparent text object cannot be editable.

The `Boxed` checkbox lets you choose whether a box is drawn around the text. The border color of
the box is the same as the text color.

The `AutoIndent` checkbox lets you select whether the text is in *auto indent* mode. If the text
is in *auto indent* mode, typing a newline will indent the new line the same as the previous
line. This feature is useful for entering program text.

<!-- 6-17 -->

See "Controlling the Input Focus" on page 6-13 for how to use the `Focus Number` field to
control the input focus.

<!-- 6-18 -->

## List Properties

> **Figure 145.** Some examples of List objects. [A font list, Times, Helvetica (selected),
> Courier, Symbol, a line, AvantGarde; and a list of Dutch numbers, drie, vier, vijf, zes,
> zeven, with several selected. Part 4, page 26.]

> **Figure 146.** The properties of a List object. [`List: #10`, `Pos: 225 105`, `Size: 110
> 95`. The bottom half: `Value:` one, two, three; the `Selection`, `Scroll Act` and `Scroll
> Fill` color selectors; `Editable`, `Required`, `Exclusive` and `Boxed` all checked; `Focus
> Number:` empty. Part 4, page 26.]

List objects are used to select items from a list. List items are useful if you want to present
a long list of items, for example, fonts.

List objects are either exclusive or nonexclusive. An exclusive list object can only have one
item selected at any time. A nonexclusive list object can have many items selected. See
"Scrolling Lists" on page 3-16 on how to use List objects with keyboard short cuts.

<!-- 6-19 -->

### List Properties Explained

We're only interested in the specific properties of list objects, so concentrate on the bottom
half of Figure 146.

Section "Generic Properties" on page 6-3 explains how to change the generic properties of a List
object.

The `Value` field lets you specify the items in the list. You can specify any number of items
separated by newlines.

The `Selection`, `Scroll Act` and `Scroll Fill` color selectors let you change the colors of the
selection and the scroll bar.

The `Editable` checkbox determines whether the user can change the selection by clicking on
items.

The `Required` checkbox indicates whether at least one item must be selected or not.

The `Exclusive` checkbox lets you choose whether the list is exclusive or nonexclusive. An
exclusive list can have at most one item selected.

The `Boxed` checkbox lets you choose whether a box is drawn around the list. The border color of
the box is the same color as the items.

See "Controlling the Input Focus" on page 6-13 on how to use the `Focus Number` field to control
the input focus.

<!-- 6-20 -->

## PullDown Properties

Pulldown objects are buttons with a pulldown menu. Pulldowns are displayed as a square button,
usually with a shadow.

> **Figure 147.** Some examples of Pulldown objects. [A `Helvetica` pulldown, and an `English`
> one pulled down to its menu, Dutch, American, German, English, French, with the button and
> the menu pointed out. Part 4, page 28.]

PullDown objects are used to select from a menu. A good example of a pulldown object is the font
selector pulldown in the object properties stack.

> **Figure 148.** The properties of a PullDown object. [`PullDown: #11`, `Pos: 100 50`, `Size:
> 140 25`. The bottom half: `Label: pulldown`, the `Shadow` color selector, `Menu Font:
> LucidaSans 14`, the `Menu Fill` color selector, `Value:` one, two, three, a "-", four, then
> five and six indented under it; `Shadow` and `Set label` checked. Part 4, page 28.]

<!-- 6-21 -->

### PullDown Properties Explained

We're only interested in the specific properties of PullDown objects, so concentrate on the
bottom half of Figure 148.

The `Value` field lets you specify the items in the pulldown menu. You can specify any number of
items (one line per item). A single "-" item will put a horizontal line in the menu. See also
"Pull Right Menus in PullDown Objects" later in this section.

The `Label` field lets you enter the text displayed in the pulldown button. The `Set Label`
checkbox indicates whether the label of the pulldown button should change when a selection is
made from the menu. If `Set Label` is true, the label will display the most recent selection.

The `Shadow`, and `Menu Fill` color selectors let you change the colors of the shadow and the
menu.

The `Menu Font` pulldowns let you select the font which is used in the menu.

The `Shadow` checkbox determines whether the pulldown button has a shadow to distinguish it from
ordinary square buttons.

### Pull Right Menus in PullDown Objects

You can specify pull right menus for PullDown objects by indenting the items in the `Value`
field accordingly. Items which are indented by equal amounts are assumed to be part of the same
menu. For example:

```
Dutch
    een
    twee
    drie
English
    one
    two
    three
```

<!-- 6-22 -->

This results in three menus. The top level pulldown menu contains two items, `Dutch` and
`English`. Each item has a pull right menu with three items.

> **Figure 149.** An example of a pull right menu in a PullDown object. [A `Language` pulldown,
> its menu Dutch (with a "»" for its pull right) and English, highlighted, its pull right menu
> one, two (highlighted), three. Part 4, page 30.]

<!-- 6-23 -->

## Slider Properties

> **Figure 150.** Some examples of Slider objects. [A vertical scrollbar, an active and an
> inactive horizontal scrollbar, and a bar slider showing 80. Part 4, page 31.]

> **Figure 151.** The properties of a Slider object. [`Slider: #12`, `Layer: Card`, `Pos: 100
> 80`, `Size: 130 20`, `Visible` checked. The bottom half: `Min: 10`, `Value: 80`, `Max: 100`,
> the `Value` color selector, `Type: ScrollBar`, `Editable` checked, `Vertical` unchecked, `Show
> value` checked, `Boxed` checked. Part 4, page 31.]

Slider objects let you select a numeric value. Sliders come in two flavors: bar and scrollbar.
Bar sliders are usually used to select a value from a range. Scrollbars are used to scroll data
such as text or graphics.

See "Moving Around" on page 4-8 to see how to use scrollbars.

### Slider Properties Explained

We're only interested in the specific properties of slider objects, so concentrate on the bottom
half of Figure 151.

The `Min`, `Max`, and `Value` numeric fields let you specify the minimum, maximum and current
value of the slider itself. If the minimum value is greater or equal to the maximum, or if the
current value is outside the legal range, the slider is made inactive.

The value color selector lets you change the color of the bar or scrollbar.

<!-- 6-24 -->

The `Type` pulldown lets you select the type of slider, either `Bar` or `ScrollBar`.

The `Editable` checkbox determines whether the user can change the value of the slider.

The `Vertical` checkbox indicates whether the slider moves vertically or horizontally.

The `Show Value` checkbox lets you choose whether a `Bar` slider shows its current value.

The `Boxed` checkbox lets you choose whether a box is drawn around the Slider.

<!-- 6-25 -->

## ColorSelect Properties

ColorSelect objects let you select a color from a popup color pallet. The currently selected
color is displayed in the color rectangle. See "The Color Pallet" on page 3-20 on how to change
the colors on the popup color pallet.

> **Figure 152.** Some examples of ColorSelect objects. [`Line Color:` and `Fill Color:`, each
> with its color rectangle. Part 4, page 33.]

An example of how to use a popup color pallet is described in "Color Selectors" on page 3-17.

> **Figure 153.** The properties of a ColorSelect object. [`ColorSelect: #14`, `Layer: Card`,
> `Pos: 100 50`, `Size: 100 20`, `Visible` checked, `Font: LucidaSans 14 B`. The bottom half
> has only `Label: Color:`. Part 4, page 33.]

### ColorSelect Properties Explained

We're only interested in the specific properties of ColorSelect objects, so concentrate on the
bottom half of Figure 153.

ColorSelect objects are really very simple. All you can change is the `Label`. The size of the
color rectangle is controlled by changing the size of the object.

To change the colors appearing in the popup menu, use the `ColorPallet` stack and modify the
specific entries as described in "The Color Pallet" on page 3-20.

<!-- 6-26 -->

## DrawTool Properties

The DrawTool object is a complete graphics editor in the shape of a HyperLook object. It lets
you incorporate the graphics editing features in your own application.

> **Figure 154.** An example of a DrawTool object. [A graphics editor with its tool pallet down
> the left (the arrow, text, lines, oval, rectangle, arcs, polygons, and the line styles), a
> circle and an overlapping square on gridded paper, scrollbars, and "100%". Part 4, page 34.]

See "Graphics Editing" on page 4-1 for detailed information on how to use the graphics editor.

> **Figure 155.** The properties of a DrawTool object. [`DrawTool: #15`, `Layer: Card`, `Pos: 30
> 30`, `Size: 200 200`, `Visible` checked, `Font: LucidaSans 14 B`. The bottom half: a graphics
> editor, empty, beside the `Scroll`, `Paper`, `Border`, `Grid` and `Markers` color selectors and
> the checkboxes `Editable` and `Grid lines`, both checked. Part 4, page 34.]

<!-- 6-27 -->

### DrawTool Properties Explained

We're only interested in the specific properties of DrawTool objects, so concentrate on the
bottom half of Figure 155.

The graphics editor on the properties stack lets you edit the drawing of the DrawTool object.
You can do this even if the object is not editable.

The `Editable` checkbox determines whether the user can change the drawing in the DrawTool
object. A non editable DrawTool object does not have the tool pallet and its menu is restricted.

> **Figure 156.** An example of a *non* editable DrawTool object. [The drawing of Figure 154,
> the circle and the square, with scrollbars and "100%" but no tool pallet. Part 4, page 35.]

The `GridLines` checkbox lets you choose whether the grid lines are drawn or not.

The `Scroll` color selector lets you choose the color of the scrollbars.

The `Paper`, `Grid` and `Border` color selectors let you choose the color of the paper, the grid
lines, and the borders of the paper.

The `Markers` color selector determines the color of the markers used to indicate the selected
object.

↑ [The manual](README.md)
