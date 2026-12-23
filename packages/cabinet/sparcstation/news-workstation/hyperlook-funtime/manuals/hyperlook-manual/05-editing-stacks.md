# 5. Editing Stacks

From the HyperLook 1.5 manual (The Turing Institute, 1992), chapter 5, pages 5-1 to 5-40: the
OCR text of the scan ([../hyperlook-manual-ocr/](../hyperlook-manual-ocr/)), corrected by hand
against it. Names in the manual's typewriter face (menu items, buttons, fields) are in `code`.
Figures are described in brackets, with the page of the scan they are on: part 3 is
`HyperLook-Manual-Part-3-of-6.pdf`, part 4 is `HyperLook-Manual-Part-4-of-6.pdf`.

<!-- 5-2 -->

Every editable HyperLook stack can be in one of two modes.[^1] The first is called *browse* mode.
In this mode you can use the stack, move from card to card, etc. The other mode is *edit* mode.
It lets you change the stack and its objects.

This chapter explains how to create and edit stacks and objects. How to create and use cards
and backgrounds is also described in detail (see "Cards and BackGrounds" on page 5-24).

Chapter 6, "Object Properties" explains how to modify HyperLook objects. Chapter 7, "Scripting"
explains how to program components and stacks.

[^1]: Some applications use non-editable stacks.

## Designing Your Own Stack

Before going into details, it is useful to explain the process by which you create and design
stacks.

Normally you will start by creating a new stack from scratch. You then switch the stack into
edit mode and add, edit and delete objects, cards and backgrounds.

> **Figure 94.** Designing your own stacks. [A small stack with the text "Some question text
> goes here", an `Answer` button and two arrows, and a pencil drawing it. Part 3, page 20.]

When you are happy with your stack, you switch it into browse mode and test it.

When you have finished editing the stack, save it in a file. The stack can be reloaded at any
time.

Now you can connect a C program to your stack. See Chapter 8, "Client Programming" on how to
communicate with stacks from C programs.

<!-- 5-3 -->

At any point in the design process, you can test the stack, save it, or revert to a previously
saved version. This gives you the confidence to try things out!

## Edit Mode

In edit mode you can modify the stack, its cards, backgrounds, and components.

To get to edit mode you can use the stack menu (see "Using Menus" on page 3-5). You will often
read instructions like "select `Save` from the `Stack` menu". This really means "select the
`Save` option from the `Stack` sub menu of the stack menu".

Select `Edit Mode` from the stack's `Edit` menu to switch to edit mode. To leave edit mode
select `Browse Mode` from the `Edit` menu. A quick way to enter and exit edit mode is by typing
Meta-E.

In edit mode, the objects of a stack do not respond to user input. The stack editor intercepts
all user interaction until the stack is in browse mode again.

It is not possible to move a stack when it is in edit mode. To move the stack, first return to
browse mode (see "Moving Stacks" on page 3-9).

The fact that a stack is in edit mode is reflected by a change in the cursor. Usually the cursor
in browse mode is a little hand, in edit mode the cursor is usually a bull's eye.[^2]

> **Figure 95.** HyperLook cursors. [The browse cursor, a hand, and the edit cursors. Part 3,
> page 21.]

[^2]: You will notice that in edit mode the cursor changes depending on its position.

<!-- 5-4 -->

## The Stack Menu in Edit Mode

A stack in edit mode has an extended menu. There are 3 different menus which are active
depending on the number of selected objects:

- no object selected
- one object selected
- multiple objects selected

Each of the menus is different. The `Look` menu is always available.

Most menu functions apply to either the selected object or objects, the current card, the
current background or the stack itself.

If you want to see at a glance what all the menus do, read "Edit Mode Menus" on page 5-36.
Otherwise read on and you'll find out about how to edit stacks, encountering options on the
stack menu along the way.

<!-- 5-5 -->

## Editing and Saving Stacks

This section explains how to create new stacks and how to save them when you have finished
editing them.

### Creating a New Stack

To create a new stack, press the `Open` button in the system stack. This will show the
OpenStack stack (see "Opening Stacks" on page 3-8).

> **Figure 96.** The new button in the OpenStack. [Part 3, page 23.]

Now click on the `New` button and a new untitled stack will appear.

> **Figure 97.** Creating a copy of the Untitled stack. [Part 3, page 23.]

The standard Untitled stack has some useful components which you can remove if you don't need
them.

If you enter the name of an existing stack before hitting the `New` button you will create a copy
of the stack. The new stack is given a name that differs from the original.

Another way to create a new stack is to save an existing stack using a new name (see "Saving
Stacks" on page 5-6). You can still reload the original stack!

<!-- 5-6 -->

### Saving Stacks

After you have made changes to your stack, you can save the stack by selecting `Save` from the
`Stack` menu. The stack is saved to the file from which it was loaded.

If the stack is untitled, or if you select `Save As...` from the `Stack` menu, a dialog is shown
which lets you choose a new name and a new directory for the stack.

> **Figure 98.** The SaveStack dialog. [With the stack name and the directory pointed out.
> Part 3, page 24.]

Type the name of the stack in the `Name` field and click on the `Save` button. The stack will be
saved to the directory which is listed below the name.

The "?" pulldown lets you select a different user resource directory. Use the resource manager
to add new resource directories (see "The Resource Manager" on page 3-23).

### Reverting Stacks

You can revert a stack to the previously saved version by selecting `Revert` from the `Stack`
menu. You cannot revert a stack if it has not yet been saved.

<!-- 5-7 -->

### Throw Away Changes?

If you try to zap or revert a stack which has been modified, the changes to the stack will be
lost. An attempt to do this will show a dialog asking whether you really want to throw away the
changes.

> **Figure 99.** Are you sure you want to throw away changes? [Part 3, page 25.]

If you really want to throw away the changes, press the `Yes` button. If you have changed your
mind and want to save the changes, press `No`.

### Printing Cards

The current card of the stack is printed by selecting `Print Card` from the `Card` menu. See
"Specifying a Printer" on page 3-32 if you want to change the printer.

<!-- 5-8 -->

### Stack Properties

You can change the properties of a stack by selecting `Stack Info` from the `Stack` menu to show
the properties window of a stack.

> **Figure 100.** The properties of a stack. [A window titled "Stack Properties". The top part:
> `Stack: Untitled-#1`, `File:`, `Client: [?]`, `Objects: 1 Card and 0 Card objects, 1 BackGround
> and 3 BackGround objects, 3 Stack objects`. Below: `AutoZap: 10 min`, `Min Size: 400 x 300`,
> check boxes `SaveBehind`, `Retained`, `Fixed position`, `Resizable`; a graphics editor with its
> tool palette, scroll bars and a zoom of 50%, showing the stack's shape; buttons `Script`,
> `Help`, `Reset`, `Apply`, `Done`. Part 3, page 26.]

After changing the properties of the stack press the `Apply` button. You can undo the changes made
by pressing `Reset`. When you have finished, press `Done`.

Don't worry about the `Script` and `Help` buttons as they are explained later.

<!-- 5-9 -->

### Stack Properties Explained

The stack name field shows the name of the stack. The `File` field shows the file from which the
stack was loaded (if any).

The `Client` field shows the name and process id of the client which is connected to the stack.
If no client is connected, `[?]` is shown.

The `Objects` field shows some information on the objects, cards and backgrounds of the stack
(these are explained later).

The `AutoZap` numeric field lets you specify the time in minutes between the stack being zapped
from the screen and really being deleted from memory. See also "The Stack Manager" on page 3-22.
If this field is left empty, the stack is not automatically deleted from memory after zapping it
(it remains in the trash indefinitely).

The `MinSize` numeric fields let you specify the minimum width and height of the stack. These
fields are ignored if the stack is not resizable (see "Making a Stack Resizable" on page 5-11 on
how to create resizable stacks).

The `SaveBehind` checkbox determines whether the screen behind the stack is saved to allow for
fast drawing when the stack is hidden. This feature is useful for stacks which are visible for a
short time only, but you may want to disable this feature if you are short of memory.

The `Retained` checkbox determines whether the stack's content is retained to allow for fast
redrawing. This feature is useful when drawing the stack takes a long time. Retained stacks take
up a lot of memory!

The `Fixed position` checkbox lets you specify whether the stack can be moved around on the
screen or not.

The `Resizable` checkbox indicates whether the stack can be resized or not. See "Making a Stack
Resizable" on page 5-11 on how to create resizable stacks.

<!-- 5-10 -->

### Designing the Shape of a Stack

The graphics editor in the stack properties window lets you draw the shape of the stack. The
drawing you enter here must consist of at least one graphical object, for example a circle or a
rectangle.

The shape of the stack window is defined by the back most graphical object. All the graphics are
drawn into that shape.

For example, to create a window with rounded corners you can draw a rounded corner rectangle.
You can also create more complex shapes. The Notepad stack is a good example of a stack with a
complex shape.

> **Figure 101.** Defining a stack shape for the Notepad stack. [Part 3, page 28.]

First the ring binder shape was created by linking a set of lines and arcs together into a solid
object (see "Solid Objects" on page 4-31). This is then used as the shape of the stack.

Next the rings are drawn on top of the stack shape. The stack shape is now ready. You have
created a stack shaped like a ring-binder simply by drawing!

Sometimes the outline of the stack is not completely visible. This is because the outline is
clipped by the stack shape. Avoid using complex curves as a stack shape for this reason.

Make sure that the shape of the stack is completely filled with graphics. If parts of the
stack's interior are not filled, bits of the things behind the stack may not be painted and show
through.

<!-- 5-11 -->

### Making a Stack Resizable

By default stacks are not resizable. To make a stack resizable, you must first switch on the
`Resizable` property of the stack (see "Stack Properties Explained" on page 5-9).

Now you have to add some resize corners to the stack. The ButtonIdeas stack contains a few resize
corners you can use. Install all the components of the ButtonIdeas stack into the `New` menu by
following the directions in "Using the Object Warehouse" on page 5-13.

> **Figure 102.** A resize corner added to the Untitled stack. [With the resize corner pointed
> out. Part 3, page 29.]

When you resize the stack, the stack shape changes. This usually works best for simple stack
shapes such as rectangles. Any graphics on a resizable stack should be encapsulated in buttons
(see "Drawing Buttons" on page 6-10), otherwise they may be resized incorrectly.

For each object in the stack, you should set its glue to make sure that it is moved to its
appropriate location after the stack has been reshaped. The glue of an object is set from the
object's property stack (see "Glue Property" on page 6-5).

<!-- 5-12 -->

## Creating New Objects

Once you have created your own stack, you can create new objects by selecting an object type
from the sub menus of the `New` menu.

These menus give you a choice of HyperLook objects. You can, for example, create a new push
button object by selecting `Button` from the `System` sub menu.

> **Figure 103.** Adding a button to the Untitled stack. [Part 3, page 30.]

The newly created object is automatically selected. See "Selecting Objects" on page 5-15 for how
to select objects.

<!-- 5-13 -->

### Using the Object Warehouse

HyperLook provides an object warehouse. To see the warehouse select `Show Warehouse` from the
`New` menu.

> **Figure 104.** The object Warehouse. [Part 3, page 31.]

You can copy objects from the Warehouse stack or you can install the Warehouse menu by pressing
the `Install` button.

After pressing the `Install` button you will find that the `New` menu has a new sub menu called
`Warehouse`. This sub menu contains a list of the objects on the Warehouse stack. Selecting an
object from this menu creates a new copy of the object from the warehouse.

<!-- 5-14 -->

Another source of objects is the ButtonIdeas stack. Use the OpenStack dialog (see "Opening
Stacks" on page 3-8) to open the ButtonIdeas stack and press `Install`.

> **Figure 105.** The ButtonIdeas stack. [Part 3, page 32.]

Again you'll see that the `New` menu has a new submenu called `ButtonIdeas`. In particular, the
`ButtonIdeas` submenu contains resize corners that may be used when creating a resizable stack.

<!-- 5-15 -->

## Editing Objects

This section explains how to edit objects on a stack.

A grid is active while editing objects. The grid is not visible but it controls how finely you
can adjust the position of objects on the stack. See "Stack Editor Properties" on page 5-33 to
see how to configure the stack editor to use a different grid size.

### Selecting Objects

A stack can contain lots of objects. To edit an object you must first select it. A double
rectangle with resize corners is drawn around the object to show that it is selected.

> **Figure 106.** A selected object. [The select cursor; the selection rectangle and a resize
> corner pointed out. Part 3, page 33.]

The easiest way to select an object is simply to click on it. If several objects are overlapping,
click again to select the object below.

You can select more than one object at a time. Hold down the mouse and drag a rectangle around
the center points of the objects that you want to select. While you hold down the mouse button
all object rectangles and center points are highlighted.

> **Figure 107.** Selecting multiple objects. [During selection and after selection. Part 3,
> page 33.]

<!-- 5-16 -->

Clicking on an object with the middle mouse button adds or subtracts it from the selection. It is
an easy way to select several objects which are far apart.

### Moving Objects

An object (or a set of objects) can be moved to a new position by holding down the mouse inside
the object's boundary. While holding the mouse down, drag the object to the desired position and
release the mouse.

> **Figure 108.** Moving an object. [The move cursor. Part 3, page 34.]

You can move more than one object at the same time in the same way.

See also "Position and Size Properties" on page 6-6 on how to change the position of an object
from the object properties stack.

You can also move objects using the arrow keys on the right hand side of the keyboard. The
selected objects are nudged in the appropriate direction by one grid measure (see "Stack Editor
Properties" on page 5-33 on how to change the grid).

<!-- 5-17 -->

### Sizing Objects

To change the size of an object, hold the mouse down in one of the resize corners of a selected
object. While holding down the mouse, change the size by dragging. The object is redrawn at its
new size when you release the mouse.

> **Figure 109.** Changing the size of an object. [The size cursor. Part 3, page 35.]

Some objects have a fixed size which does not depend on the object's bounding rectangle.
Horizontal scrollbars, for example, have a fixed width.

### Constrained Editing

When you resize or move objects it is often useful to constrain the movement horizontally or
vertically. Hold down the Control key while sizing or moving objects for constrained editing.

Another constraint is activated when holding down the Meta key while moving or sizing an object.
The mouse will move in *tiptoe* mode. The movements of the mouse are slowed down to give you more
control.

<!-- 5-18 -->

### Aligning Objects

When more than one object is selected, it is possible to arrange them relative to each other.

> **Figure 110.** Aligning objects using Align Left. [Before and after. Part 3, page 36.]

Objects are aligned by selecting from the `Objects` menu:

- `Align Center`: center around the same point.
- `Align Left`: left side against a vertical line.
- `Align Right`: right side against a vertical line.
- `Align Top`: top side against a horizontal line.
- `Align Bottom`: bottom side against a horizontal line.
- `Align Vertical`: center along a vertical line.
- `Align Horizontal`: center along a horizontal line.

The position of the objects is dictated by the first object in the selection. It remains
stationary while the other objects are repositioned.

### Front to Back Order

The objects of a stack can overlap. Usually this causes no problems. Problems may occur when an
object underneath another object redraws itself. Overlapping objects will be affected.

<!-- 5-19 -->

> **Figure 111.** Sending some static text to the back. [Part 3, page 37.]

This means that it is only safe to have static objects (such as graphics and static text)
overlapped by other objects. It is not safe to have dynamic objects (like editable text) below
other objects, because it may cause the stack to be updated incorrectly.

To bring an object to the front, select `To Front` from the `Object` menu. To send an object to
the back, select `To Back` from the `Object` menu.

<!-- 5-20 -->

## Using the Clipboard

Before reading this section you should be familiar with the use of the clipboard (see "The
Clipboard" on page 3-18).

### Copying and Pasting Objects

Objects can be copied to the clipboard just like text and graphics. Select one or more objects
and use `Copy` from the `Edit` menu, or use the Copy key.

> **Figure 112.** A button pasted into the stack. [Part 3, page 38.]

You can now paste the object into another stack by selecting `Paste` from the `Edit` menu, or use
the Paste key. Copying and pasting objects is useful if you want to use objects from other
stacks.

In the example above the `Draw` button from the system stack was copied from the system stack
and pasted into an untitled stack.[^3]

[^3]: It still produces a drawing tool when pressed!

<!-- 5-21 -->

### Duplicating Objects

To create a duplicate of an object, select the original and use `Duplicate` from the `Edit` menu.

> **Figure 113.** Duplicating an object. [Before and after. Part 3, page 39.]

Duplicating an object creates an identical copy of the original. It is offset by a few pixels.
Duplication of objects is useful when you want to create a row of buttons each of the same size.

### Deleting Objects

To delete an object simply hit the Delete key while the object is selected. You can also select
`Clear` from the `Edit` menu.

Selecting `Cut` from the `Edit` menu, or using the Cut key, copies the object to the clipboard
before deleting it.

<!-- 5-22 -->

### Copying and Pasting Object Properties

Often you want to copy the style of an object to other objects. It is possible to copy an
object's properties to the clipboard. Make sure that the object of the desired style is selected
and select `Copy Object Props` from the `Edit` menu.

> **Figure 114.** Copying properties. [Copy the properties, now select and paste, the result.
> Part 3, page 40.]

Now select one or more other objects and select `Paste` from the `Edit` menu. The properties of
the selected object will be set to be identical to the original.

### Pasting Text and Graphics

You can paste text directly into a stack when the stack is in edit mode. The text is inserted
either as a field object (if it is a single line of text) or as a text object (if it contains
newline characters).

Pasting a drawing into a stack creates a button of the right size to hold the drawing (see
"Drawing Buttons" on page 6-10).

> **Figure 115.** Pasting a drawing into a stack. [Part 3, page 40.]

<!-- 5-23 -->

### Copy as Drawing

You can copy an object as a drawing to the clipboard by selecting the object and using `Copy
Object as Drawing` from the `Edit` menu. An Encapsulated PostScript drawing is generated by
drawing the object and capturing the PostScript instructions that are executed.

You can also copy a whole stack as a drawing. When no object is selected, select `Copy Stack as
Drawing` from the `Edit` menu. Most illustrations in this manual were created this way (apart
from some screen snap shots).

> **Figure 116.** A stack, after being copied as a drawing, really is a drawing! [Part 3,
> page 41.]

Due to its complex nature, the copy as drawing operation may take some time.[^4] Keep an eye on
the SystemStatus stack (see "The SystemStatus Stack" on page 2-6). It will tell you when the
drawing is ready. Then you can paste it into a graphics editor.

[^4]: It can take from a few seconds to a full minute for complex stacks.

<!-- 5-24 -->

## Cards and BackGrounds

Each stack can have multiple cards and each card has a background which it can share with other
cards. See "Using Stacks" on page 3-7 to see how to move between cards in a stack. The stack,
background and cards are arranged in a tree structure as shown in Figure 117.

You can see that each *layout* is made up of objects from the card, background and stack layers.
The word *layout* is normally dropped, because there is a one-to-one relationship between
layouts and cards. Trace a path back from the layout to the stack and you will be able to work
out how each layout is drawn.

> **Figure 117.** An example of how cards and backgrounds are organized within a stack. [A tree,
> "Stack/BackGround/Card structure": the stack at the top, with a bar across it; under it
> background #1, empty, and background #2, with previous and next arrows; under background #1
> card #1 (home), "Introduction", with three buttons; under background #2 card #2 "Spare
> plugs", card #3 "Exhausts" and card #4 "Wind Screens". Below, the "Layout" of each card: the
> stack's bar, the card's title, and the buttons or arrows from its background. Part 3, page 42.]

<!-- 5-25 -->

The objects of a stack can be on one of three layers:

1. Stack layer. Objects on this layer appear on every card. It is often used to hold components
   such as resize corners.
2. Background layer. Objects on this layer appear only if the current card has this background.
   Multiple cards can share the same background. This layer is therefore used to hold objects
   which should appear on a set of cards.
3. Card layer. Objects on this layer appear only if the card is visible.

Objects on the stack layer always appear behind objects from the background or card layer.
Objects from the background layer always appear behind objects from the card layer but in front
of objects from the stack layer. See "Generic Properties" on page 6-3 on how to specify the layer
of an object.

### Adding and Deleting Cards

To add a card simply select `New Card` from the `Card` menu. This adds a card just after the
current card.

The new card will have the same background as the current card. This means that the stack and
background objects of the current card will appear on the new card too. The card itself will be
empty.

To delete the current card select `Delete Card` from the `Card` menu. A stack must contain at
least one card.

### Card Properties

Selecting `Card Info` from the `Card` menu shows the card properties stack.

> **Figure 118.** The properties of a card. [A window titled "Card Properties": `Name: #5`, a
> `BackGround` pulldown, "Card number 1 of 1", and the buttons `Script`, `Help`, `Reset`,
> `Apply`, `Done`. Part 3, page 43.]

<!-- 5-26 -->

After changing the properties of the card, press the `Apply` button. You can undo the changes made
to the properties by pressing `Reset`. When you are finished press `Done`.

Don't worry about the `Script` and `Help` buttons; they are explained later.

### Card Properties Explained

The `Name` field lets you specify the name of the card.

The `BackGround` pulldown lets you select either `New BackGround` to give the card a completely
new background, or the name of an already existing background. See "Using BackGrounds" later in
this section on how backgrounds are used.

### Copying Cards to the Clipboard

You can copy a card and its contents to the clipboard by selecting `Copy Card` from the `Edit`
menu.

Pasting the card into a stack (when in edit mode) causes the card to be added after the current
card of the stack. The card will have the same background as the current card.

### Using BackGrounds

Backgrounds are useful if you want some objects to appear on a group of cards. Figure 117 on page
5-24 shows an example of an application where the next and previous buttons (the arrows) appear
on every card of the stack except the first one.

<!-- 5-27 -->

This arrangement is achieved as follows:

1. Create a new stack.
2. Edit the first card of the stack.
3. Add a new card to the stack, then go to the new card and give the new card a new background
   (see "Card Properties" explained earlier).
4. Create next and previous buttons and set their layer property to BackGround (see "Generic
   Properties" on page 6-3).
5. Add two new cards to the stack. They will both use the background with the previous and next
   buttons.

The advantage of using backgrounds is that the objects on the background are shared between
cards.[^5] If you make changes to an object on a background these will affect all the cards that
share the background.[^6]

[^5]: This saves memory!
[^6]: This saves time!

You can assign a new background to the current card by selecting `New Background` from the `Card`
menu. A new background can also be assigned from the card properties (see "Card Properties"
earlier in this section).

### BackGround Properties

Selecting `Background Info` from the `Card` menu shows the properties of the current background.

> **Figure 119.** The properties of a background. [A window titled "BackGround Properties":
> `Name: #0`, "Contains 3 objects.", and the buttons `Script`, `Help`, `Reset`, `Apply`, `Done`.
> Part 3, page 45.]

The only property that you can change for a BackGround is the name. Enter the name in the `Name`
field.

<!-- 5-28 -->

After changing the properties of the background, press the `Apply` button. You can undo the
changes made to the properties by pressing `Reset`. When you are finished press `Done`.

Don't worry about the `Script` and `Help` buttons as they are explained later.

<!-- 5-29 -->

## Defining Help

You can add help text to any HyperLook object. This text is shown when the Help key is pressed
while the mouse is over the object.

> **Figure 120.** Getting help text on an object. [Help shown for a previous button and for a
> drawing button ("This is a drawing button. Use the left mouse button."). Part 3, page 47.]

The section "Using Help" on page 3-3 describes how to get help on HyperLook objects while you are
in browse mode. In this section, you'll find out how to change the help text for HyperLook
objects. You do this in edit mode, and you don't need to do any programming!

<!-- 5-30 -->

### Editing Help Text

When you press the `Help` key in *edit* mode, a text editor is shown which lets you edit the help
text of the selected object.

> **Figure 121.** Editing the help text of an object. [A window titled "Object Help Text": the
> line `Button(#PreviousButton) on Stack(Untitled-#1)`, a scrolling text "This is a previous
> button. It takes you to the previous card of the stack. Use the left mouse button.", and the
> buttons `Script`, `Props`, `Reset`, `Apply`, `Done`. Part 3, page 48.]

After editing the help text, press the `Apply` button. Press `Reset` to undo the changes that you
have made. When you have finished editing the help text, press `Done`.

You can also edit the help text by pressing the `Help` button on the property stack of an object,
card, background or stack.

### Looking for Help

Every object, including stacks, cards and backgrounds, can have help text. When the Help key is
pressed, the text is located in the following order:

1. The object under the cursor
2. The current card
3. The current background
4. The stack

<!-- 5-31 -->

If no help is found, then some generic help is shown for the object or the current card. If help
text is found at more than one level, the first help found is shown.

The way help text is located lets you specify generic help for a stack. If no help text is
defined for an object, the current card and the current background, then the stack's help text is
shown. It also lets you define help text per card or per background.

To edit the help text of a stack, background or card, press `Help` in the relevant property
window. It is really very easy to add help to your application.

<!-- 5-32 -->

## Black and White Stacks

HyperLook stacks that are designed for a color screen may look bad on black and white screens.
This is because colors with different hues can have equal intensities. Also, the stipple patterns
which are used to represent colors of varying intensities can look bad on low resolution screens.

You can design black and white versions of your stacks, and save them in a sub directory of your
resource directory called `mono`. The resource manager will add the `mono` directory to the
resource directory list only when HyperLook is running on a black and white screen.

See "The Resource Manager" on page 3-23, which explains how to add and remove resource
directories from the resource directory list (see also hlpath(1) on page C-5).

You don't need to worry about the `mono` directory if you design your application for black and
white screens only.

<!-- 5-33 -->

## Customizing Your Editing Environment

HyperLook lets you customize your stack editing environment in a number of ways. You can define
new types of stacks, new types of object, and you can customize the stack editor.

This is very useful, for example, if you want to impose a company style on all stacks and
objects.

### Stack Editor Properties

Selecting `Editor Info` from the `Edit` menu shows the editor properties for the stack. Each
stack has its own editor properties. This means that you can configure each stack differently.

> **Figure 122.** The editor properties of a stack. [A window titled "Stack Properties". The top
> part as in Figure 100: `Stack: Untitled-#2`, `File:`, `Client: [?]`, `Objects: 1 Card and 1
> Card object, 1 BackGround and 3 BackGround objects, 3 Stack objects`. Below: `Grid: 5`,
> `Border: 10`, a checked `Edit Invisible`, and the color selectors `Select Color`, `Resize
> Color`, `Drag Color`, `Center Color`; the buttons `Script`, `Help`, `Reset`, `Apply`, `Done`.
> Part 4, page 1.]

### Stack Editor Properties Explained

The `Grid` numeric field lets you set the grid size which is used when dragging and resizing
objects in the stack.

The `Border` numeric field defines how big the resize corners of selected objects are. The wider
the resize corners, the easier it is to resize objects.

<!-- 5-34 -->

The `Edit Invisible` checkbox specifies whether invisible objects can be selected and edited.

The `Select Color`, `Resize Color`, `Drag Color`, and `Center Color` color selectors let you
choose various colors which are used by the editor to draw the selection borders etc.

### Creating Your Own Untitled Stack

HyperLook lets you re-define the Untitled stack. This means that you can create your own style of
stacks.

> **Figure 123.** Creating your own style of stack. [Part 4, page 2.]

Create a stack to your own specification, then save it using `Save As...` from the `Stack` menu,
with the name Untitled.

Now when you press the `New` button in the OpenStack stack a new copy of your Untitled stack will
be used!

You can define several generic stacks and use them as templates when creating new stacks. Let's
say you've created a stack called Template. To create a copy of this stack, use the OpenStack
dialog (see "Creating a New Stack" on page 5-5), type Template in the `Name` field and press
`New`.

### Creating Your Own Object Warehouse

When designing your own systems with HyperLook, you may want to create your own set of object
templates. To create your object warehouse, create a stack with template objects. Each card of
the stack should hold a set of related objects.

<!-- 5-35 -->

The names of the template objects should reflect what they do, since the name will be used as a
menu item (see "Object Name Property" on page 6-4 on how to set the object name). Objects that
have a name which starts with "#" are not considered as template objects.

Copy the `Install` button from the Warehouse stack and paste it into your warehouse stack. Now
you are ready to install the template objects into the `New` menu.

<!-- 5-36 -->

## Edit Mode Menus

Some of the menus explained here provide different choices depending on whether *no* object is
selected, *one* object is selected or *several* objects are selected.

> [The margins of pages 5-36 to 5-39 picture the menus as they pop up (part 4, pages 4 to 7),
> with their keys, ◇ being Meta:
>
> - The stack menu in edit mode: `Look`, `Edit`, `Stack`, `Card`, `New`, and `Object` with one
>   object selected or `Objects` with several; with none there is no `Object(s)` item.
> - `Look`: `Home` ◇H, `Next` ◇N, `Previous` ◇P; `Refresh`, `Front/Back`, `Close`; `Zap`.
> - `Edit`, no object selected: `Select All` ◇A, `Paste` ◇V, `Copy Stack as Drawing`;
>   `Editor Info`, `Browse Mode` ◇E.
> - `Edit`, one object selected: `Select All` ◇A, `Cut` ◇X, `Copy` ◇C, `Paste` ◇V, `Clear`,
>   `Duplicate` ◇D, `Copy Object Props`, `Copy Object as Drawing`; `Nudge Up` R8, `Nudge Down`
>   R14, `Nudge Left` R10, `Nudge Right` R12 (the keypad's arrows); `Editor Info`,
>   `Browse Mode` ◇E.
> - `Edit`, several objects selected: the same without `Copy Object as Drawing`.
> - `Stack`: `Open`; `Save`, `Save as...`; `Revert...`; `Stack Info`, `Stack Script`.
> - `Card`: `Card Info` ◇R, `New Card`, `Copy Card`, `Delete Card`, `Print Card`;
>   `Background Info` ◇U, `New Background`.
> - `New`: `Show Warehouse`, `Create from Class`; `System`, a submenu.
> - `Object`, one selected: `Info`, `Script`; `To Front`, `To Back`.
> - `Objects`, several selected: `To Front`, `To Back`; `Align Center`, `Align Left`, `Align
>   Right`, `Align Top`, `Align Bottom`, `Align Vertical`, `Align Horizontal`.]

### Look

The `Look` menu is explained in "The Stack Menu" on page 3-36.

### Edit

| Item | What |
|---|---|
| `Select All` | Select all the objects on the stack, current background and current card (see "Selecting Objects" on page 5-15). |
| `Cut`, `Copy`, `Paste`, `Clear`, `Duplicate` | Clipboard editing operations. Only `Paste` is available when no objects are selected (see "Copying and Pasting Objects" on page 5-20). |
| `Copy Object Props` | Copy the properties of an object to the clipboard (see "Copying and Pasting Object Properties" on page 5-22). |
| `Copy Object as Drawing`, `Copy Stack as Drawing` | Copy an object (if one object is selected) or copy the stack to the clipboard as a drawing (see "Copy as Drawing" on page 5-23). |
| `Nudge Up`, `Nudge Down`, `Nudge Left`, `Nudge Right` | Nudge the selected objects in the indicated direction (see "Moving Objects" on page 5-16). |
| `Editor Info` | Show the editor properties of the stack (see "Stack Editor Properties" on page 5-33). |
| `Browse Mode` | Switch the stack out of edit mode (see "Edit Mode" on page 5-3). |

<!-- 5-37 -->

### Stack

| Item | What |
|---|---|
| `Open` | Show the OpenStack dialog (see "Opening Stacks" on page 3-8). |
| `Save`, `Save as...` | Save the stack (see "Saving Stacks" on page 5-6). |
| `Revert` | Revert the stack to the previously saved version (see "Reverting Stacks" on page 5-6). |
| `Stack Info` | Show the stack properties (see "Stack Properties" on page 5-8). |
| `Stack Script` | Show the stack's script (see "Scripting" on page 7-1). |

<!-- 5-38 -->

### Card

| Item | What |
|---|---|
| `Card Info` | Show the properties of the current card (see "Card Properties Explained" on page 5-26). |
| `New Card` | Create a new card (see "Adding and Deleting Cards" on page 5-25). |
| `Copy Card` | Copy the current card to the clipboard (see "Copying Cards to the Clipboard" on page 5-26). |
| `Delete Card` | Delete the current card (see "Adding and Deleting Cards" on page 5-25). |
| `Print Card` | Print the current card (see "Printing Cards" on page 5-7). |
| `Background Info` | Show the properties of the background of the current card. See "BackGround Properties" on page 5-27. |
| `New Background` | Give the current card a new background (see "Using BackGrounds" on page 5-26). |

### New

| Item | What |
|---|---|
| `Show Warehouse` | Show the object warehouse (see "Using the Object Warehouse" on page 5-13). |

<!-- 5-39 -->

| Item | What |
|---|---|
| `Create from Class` | Create an object from a resource class (see "Scripting" on page 7-1). |
| `System` | Create a new system object (see "Creating New Objects" on page 5-12). |

More submenus can be added to the `New` menu (see "Using the Object Warehouse" on page 5-13).

### Object(s)

| Item | What |
|---|---|
| `Info` | Show the object properties. This menu item is only available if a single object is selected (see "Object Properties" on page 6-1). |
| `Script` | Show the script of the selected object. This menu item is only available if a single object is selected (see "Scripting" on page 7-1). |
| `To Front`, `To Back` | Send objects to the front or to the back (see "Front to Back Order" on page 5-18). |
| `Align Center`, `Align Left`, `Align Right`, `Align Top`, `Align Bottom`, `Align Vertical`, `Align Horizontal` | Align multiple objects. This menu item is only available when more than one object is selected (see "Aligning Objects" on page 5-18). |

<!-- 5-40 is blank -->

↑ [The manual](README.md)
