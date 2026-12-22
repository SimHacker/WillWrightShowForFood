# The Machine Room: how these pages work

Every machine in the Machine Room (the PDP-7, the Apple ][, the PDP-10 and the SPARCstation) has the same kind of page around it. This guide is to the page, not to any one machine. Each machine and program has a guide of its own, which is the first thing its page shows.

## What is on a page

- The screen, at the top: the machine's own display. Click it and type; the keys go to the machine.
- The toolbar, under the screen: the controls used most. It is yours to change.
- The outline, under the toolbar: everything else about the machine, in rows that open and close. It starts with only what you need first.

## Places: where everything else is

A machine page has many more parts than anyone wants at once: the drives, the network, memory, the debugger, the music, preferences, and what the Machine Room is. They start put away, and a line under the outline says how many and of what kind; what starts out is what the program on the page needs first.

🥧 Places lists every part of the page, out or put away. Open it any of four ways:

- press the round 🥧 at the start of the toolbar (on the Apple, 🥧 Places);
- press the right mouse button on the page's background (hold Shift for the browser's own menu);
- press one of the mouse's side buttons, anywhere;
- from the keyboard, Tab to that 🥧 and press Enter.

This program's own parts come first, then the rest in groups: Help, Screens, Computer, Save, Advanced and Settings. The page's guide is first under Help. Choosing a part goes to it, bringing it out into the outline first if it was put away. A 🥧 after a name means it opens another menu. Under Settings, "Show all" brings out every part at once, and "Reset" goes back to what the page starts with.

To put a part away, press the ✕ on its row. What you bring out and put away is remembered for each page in this browser.

## Pie menus

Places is a pie menu, and so are the menus on rows and controls. The items are round the pointer, each in its own direction.

- Press, move toward an item, and let go. The direction is what counts, not the distance, so you can move as far as you like to be sure.
- Or click, then click an item. A press let go without moving leaves the menu up.
- Let go in the middle to choose nothing. In a menu inside a menu, the middle goes back. With the back slice on in Preferences, so does a Back item opposite the way you came in.
- Once you know where an item is, you don't have to wait for the menu. Press, flick, and let go: the menu only draws when your hand stops, and a quick flick chooses without it.
- The menu's name is above it. Below it is what the item you point at does, or what the whole menu is for while you point at nothing.
- Items you can choose are white with round corners. Square grey boxes, like the name and the description, are information to read, not choices. Letting go on one, or clicking it, reads it aloud to a screen reader and leaves the menu up.
- 🥧 marks anything that opens a pie: a row's handle, Places, and the start of a tooltip. An item that opens another menu ends with a small mark: 🥧 for a pie, ☰ for a list. Preferences can change the marks to arrows or turn them off.

From the keyboard: the arrow keys aim (two together aim between them), Tab steps through every item, Enter chooses, Escape closes. A numeric keypad picks by direction at once: 8 is up, 6 is right, 5 is the middle.

## Rows

Each row of the outline opens and closes with a click. The emoji at the left end of a row is its handle (🥧 unless the row has one of its own): press it for the row's pie, or click it and the pie stays up to be clicked in. A right press on a row, or the Menu key on its title, opens the same pie. It has the same directions on every row:

- the middle opens or closes it;
- up and down move it up or down the outline (so does dragging its ⠿ grip, or Alt with the up and down arrows);
- left puts it away;
- right gives it a browser tab of its own, live, which you can drag to another window or monitor (⧉ on the row does the same);
- up and right puts it in the toolbar (📌 on the row does the same);
- down and left is Places, from any row;
- down and right is what the row's content offers, if it offers anything: on the PDP-7's Play, the demo, recording and replaying.

Pies don't open over a machine's screen: there the mouse buttons are the machine's.

How pies look and behave is under "Machine Room Preferences", in Places: whether they hold the pointer, show their title and descriptions, slide in from the window's edge, and have a back slice in submenus; which marks end items that open another menu; whether lists grow away from the centre; their colours; how long to wait before drawing the menu; and how dark the shadow behind the labels is. The settings are kept in this browser for every page. "Pie menus: how to use them, and menus to try", in the guides in Places (or Try them, by the pie settings), explains them and has a set of menus to try, with links to the code, design notes, papers and videos.

## The toolbar

A 📌 beside a control or a part in the outline puts a copy of it in the toolbar, and lights up while it is there; press it again, or the ✕ on the copy, to take it out. The original stays where it was in the outline, and both work. Drag a control by its ⠿ grip to move it.

Press the right button on a control in the toolbar for its pie: left and right move it along the row, down takes it out, up finds its home in the outline, and up and right sends it to the other end of the row.

## On the SPARCstation

- The Sun's keys. A Sun keyboard has keys yours lacks: Stop, Again, Props, Undo, Front, Copy, Open, Paste, Find, Cut and Help. They are a row of buttons in the toolbar, and the whole keyboard is in "The Sun keyboard", in Places.
- Keys go where the pointer was. Help, Copy and the others act on what is under the Sun's pointer. Rest the pointer on something, move off the screen to the buttons, and press one: the Sun's pointer goes back to where it rested first. A ring marks the place.
- On a Mac, Command-C, X, V and Z are the Sun's Copy, Cut, Paste and Undo, and Command-/ is Help. Option is the Sun's Meta key, for Emacs.
- The mouse on the page, the little mouse beside the Sun's keys: drag its body to move the Sun's pointer without pressing anything; click one of its three buttons to click; press a button and move down to click, up to double-click, left to hold it down, right to release it. With a button held, dragging the body drags on the Sun. From the keyboard, the arrow keys move it and Enter clicks.
- Your pointing device. A Sun mouse has three buttons. If you have a trackpad or a two-button mouse, say so under "Preferences", in Places: on a Mac, Command-click is then the Sun's middle button.
- The pointer. A click on the screen locks your pointer to it, as a real mouse would be, and Escape lets it go. Turn that off in the toolbar to have the Sun's pointer follow yours instead.

## Looking inside, and changing it while it runs

Every machine here is open while it runs. Under "Advanced" in Places are its processor, its memory, and on some machines the running system's own tables, read without disturbing them. On the Apple ][ and the PDP-7, "Korz" shows the emulator itself (built with Korz, David Ungar's programming language): which piece of it answers the instruction running now, and the code it compiled.

"Snapshots" saves a machine exactly as it is, and loads one back. A snapshot is kept in your browser; you can download it and send it to someone.

## Where this is going

These pages are growing into a place to read, run and change old software together, drawing on three things. From gwern.net: anything can be shown beside or inside what you are reading, without leaving it. From HyperTIES, the hypertext system this site is named for: every link says where it leads before you follow it, and pie menus choose where it opens. From PSIBER, a visual debugger for the NeWS window system: the running program's own objects are on the screen to be pointed at, pulled out, and changed.

What is here now is the first part: an outline that starts small, one menu to find everything, and pies on the rows and controls. Next are windows and side panels for the parts, more than one view of a screen, and menus you make yourself by dragging things into them.

## Source

- [SimHacker/WillWrightShowForFood](https://github.com/SimHacker/WillWrightShowForFood): all of it. The machines and their emulators are in [packages/cabinet](https://github.com/SimHacker/WillWrightShowForFood/tree/main/packages/cabinet), and the pages in [apps/ties](https://github.com/SimHacker/WillWrightShowForFood/tree/main/apps/ties).
- [Files, souls and machines](https://github.com/SimHacker/moollm/blob/main/designs/DIGITAL-TOPOLOGY-REPLY.md): why the machines are kept as downloadable files with their source beside them.
