# man pizzatool

## Play with your food

- **Spin it.** Drag the pizza with the left button and let go while it's still moving. Click it to stop.
- **Start it over.** Uncheck a topping, and the pizza stops and is painted again from the crust up. Throw
  it again while the toppings land. Checking one sprinkles it on top.
- **Put a picture on it.** In RasterRap, click a picture at the right edge to choose it, then drag that
  same picture onto the pizza. Put the Mona Lisa in, spin her, then check some bell peppers.
- **Wash it out.** Do the same with the wave, the last picture in the list, and spin.
- **Make it small.** Drag a corner of the pizza's window inward. A small pizza spins really fast.
- **Vandalize the Mona Lisa.** Choose an effect at RasterRap's left edge, then drag in its big picture.
  Some effects use the picture chosen at the right.
- **Read the terminals.** The top one has the manual, the one below it the program's source. Click one
  and press Space for the next page.
- **Melt it.** Leave it spinning. Each turn copies the pizza onto itself at a slight angle, and every
  copy smears it a little more. Don once left it running over Christmas, and came back to a pizza that
  had melted completely.

The story of PizzaTool, its mail, and the demo Don gave of it at the Exploratorium have tabs of their
own beside this one. The rest of this page is
PizzaTool's own manual, as OpenWindows 3 installed it.

**PIZZATOOL(6)** · Games and Demos · 8 March 1991

## Name

pizzatool: a graphical pizza menu user interface

## Synopsis

`/usr/openwin/demo/pizzatool`

## Description

*PizzaTool* is a NeWS and tnt application that lets you select a pizza by choosing toppings from
checkboxes and menus, and preview a drawing of your pizza in a round spinning window.

The main PizzaTool window has some buttons, menus, and text fields that you can use to configure
your order. The "Pizza Parlor" menu selects between various pizza servers. The "Topping..."
"Preview..." and "Edit..." buttons pop up associated control panels. The "Order!" button sends your
order to the pizza server. You need to fill in your name and address so they know who you are and
where to deliver your pizza.

The Topping panel has a "Preview..." button that pops up the pizza preview panel, and an "Order!"
button to send your order, like the main PizzaTool window. There are settings to select how big a
pizza you want, and to choose a whole or a half pizza. There is an abbreviated menu button for
selecting popular pizza styles, and lots and lots of checkboxes, for selecting individual toppings.
The field at the bottom of the panel displays the estimated cost of the currently selected pizza.

Popping up the pizza Preview panel paints a picture of the particular pizza you've picked. The round
pizza is magically suspended in the hollow frame (it's supposed to be that way), and you can resize
the frame to get a closer look at the pizza. Pressing the *MENU* button over the pizza pops up a menu
of popular pizza styles, and you can spin the pizza around with the *SELECT* button, to cook it.

The Pizza Menu Editor panel is for use by authorized pizza parlor personell only. It can be used to
add, delete, rename, and edit pizza styles, and to change all the prices.

## See also

- *The NeWS Toolkit Reference Manual*
- *NeWS 2.1 Programmer's Guide*
- *OPEN LOOK Graphical User Interface Functional Specification*

## Notes

NeWS is a registered trademark of Sun Microsystems, Inc. OPEN LOOK is a trademark of AT&T.

## Bugs

There is presently no way to pay off your tab.

## On this page

- *SELECT* is the left mouse button and *MENU* is the right one.
- "Order!" sends nothing out of this page. The machine has no mail or fax connection to the outside.

## Where it came from

Ordering food from a workstation was David LaValle's idea, at NeXT in 1989. Ben Stoltz built the
first working one at Sun, for Tony & Alba's Pizza, and Don Hopkins wrote this one in
PostScript with The NeWS Toolkit.

- [The Story of Sun Microsystems PizzaTool](../../../characters/don-hopkins/code/pizzatool/the-story-of-pizzatool.md), by Don
- [The whole program](../../../characters/don-hopkins/code/pizzatool/pizzatool.txt), a shell script full of PostScript, the same one that's in the lower terminal
- [This manual page's source](../../../characters/don-hopkins/code/pizzatool/pizzatool.6.txt)
- [Its mail](../../../characters/don-hopkins/code/pizzatool/pizzatool-mail.md), October 1990 to August 1991: the first order, the fax server's receipt, and everybody who wanted a copy
- [The demo at the Exploratorium](../../../characters/don-hopkins/code/pizzatool/pizzatool-hacker-news-2019.md), word for word, and a talk about it on Hacker News in 2019. [The video](https://www.youtube.com/watch?v=avJnpDKHxPY&t=21m43s)
- [Who thought of it and who built what](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/don-hopkins/sources/1991-pizzatool-provenance-unix-today.md), the engineers' 1991 letter to UNIX Today
