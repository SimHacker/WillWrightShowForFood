# X11 and window managers: the X-Windows Disaster, owm, and putting the frame first

The X Window System is the network window system almost every Unix has run since the late 1980s.
Don Hopkins has programmed it since X10 in 1986, wrote "The X-Windows Disaster", the X chapter of
*The UNIX-HATERS Handbook* (1994), and at Sun helped write owm, an X11 window manager in NeWS
PostScript. On Hacker News he has explained, many times and at length, what is wrong with how X
manages windows, what NeWS did instead, why Wayland didn't fix it, and what a window manager should
be. This page gathers those explanations, with links to the originals.

The NeWS side of the story is [NEWS-HISTORY.md](NEWS-HISTORY.md). owm itself runs in the Machine
Room, framing X windows on the emulated OpenWindows 3 workstation
([NEWS-HACKERS.md](NEWS-HACKERS.md)).

## The people

- **[David Rosenthal](../../../characters/david-rosenthal/README.md)** wrote the ICCCM, X's
  conventions for clients and window managers, and was also one of NeWS's architects, with James
  Gosling. ([Wikipedia](https://en.wikipedia.org/wiki/David_S._H._Rosenthal))
- **[Jim Gettys](https://en.wikipedia.org/wiki/Jim_Gettys)**, an original X architect and the
  author of Xlib, later worked on the One Laptop per Child and its Sugar interface, built on GTK
  and Cairo.
- **[Keith Packard](https://en.wikipedia.org/wiki/Keith_Packard)** and **Carl Worth** began Cairo,
  as Xr.
- **Niels Mayer** wrote WINTERP, XLisp with Motif, which he called "client-side NeWS without the
  PostScript imaging model". ([WINTERP](http://nielsmayer.com/winterp/))
- **Simon Schneegans** wrote Gnome-Pie, OpenPie, Fly-Pie and Kando; his account of pie menus
  on Wayland is [below](#what-wayland-did-to-pie-menus-simon-schneegans).
- **[Brad Myers](../../../characters/brad-myers/README.md)**, at Carnegie Mellon, teaches
  interaction techniques, pie menus among them.

## Where windows came from

In the same 2021 exchange, Alan Kay set the history of windows straight for Don, David Rosenthal and
James Gosling. The first real windowing system he knew of was in
[Ivan Sutherland](../../../characters/ivan-sutherland/README.md)'s Sketchpad, about 1962, whose
logical paper was about a third of a mile on a side, clipped, zoomed and panned in real time;
Sketchpad III soon had four windows, front, side, top and 3D, of the same object. Multiple views of
the same objects, editable from any of them, were a goal from the start.

Sutherland and [Bob Sproull](https://en.wikipedia.org/wiki/Bob_Sproull)'s 1968 paper "A Clipping
Divider", with Danny Cohen's midpoint algorithm for fast clipping, had much of what PARC later
called model-view-controller. A view had two ends, like a telescope: the rectangle on the screen
was the "viewport", and the end in the virtual world was "the window", a usage PARC later turned
around. In 1967 Alan and Ed Cheadle's Flex Machine, a desktop computer, had multiple windows too.
David Rosenthal then wrote it up on his blog.

The same year, T. H. Myer and Sutherland named the cycle window systems have gone round ever since,
the wheel of reincarnation: give a display processor jumps, then subroutines, then a stack, "for
just a little more money", until it is a whole computer that wants a display processor of its own.
"We spent a long time trapped on that wheel before we finally broke free."

- [Myer and Sutherland, "On the Design of Display Processors" (1968), cached with notes](../../../characters/ivan-sutherland/sources/1968-06-myer-sutherland-design-of-display-processors.md)
- [The wheel, lap by lap, in the cabinet's lineage](../ARCHITECTURE-AND-LINEAGE.md#the-wheel-of-reincarnation)

### X11 against NeWS, as a turn of the wheel

The X-versus-NeWS argument of the late 1980s was an argument about where to stop the wheel. X kept
the server near the bottom: fast, simple drawing and events, "mechanism, not policy", with every
decision in clients across the network, the window manager among them. NeWS turned it up: the
display server became a programmable computer, running PostScript that clients sent it, so the
window manager, the toolkit and the interaction could live beside the screen.

X won the market, and spent the next decades adding back what it had left out: extensions, the
ICCCM, and then compositors and GPU drivers. The wheel kept turning anyway. Ajax put programs next
to the display again, in the browser, and GPUs run command lists, the display lists of the 340's
day. In Don's words on Hacker News in 2026, "Now you can go around it for just a few more tokens."

- [Sketchpad](https://en.wikipedia.org/wiki/Sketchpad)
- [David Rosenthal, "History of Window Systems" (2021)](https://blog.dshr.org/2021/03/history-of-window-systems.html)
- [David Rosenthal, "X Window System At 40" (2024)](https://blog.dshr.org/2024/07/x-window-system-at-40.html)
- [The exchange (Medium)](https://donhopkins.medium.com/alan-kay-on-should-web-browsers-have-stuck-to-being-document-viewers-and-a-discussion-of-news-5cb92c7b3445)

## 1986: theta menus on X10

Don started programming X10 in June 1986. His first X10 program tested pie menus, which he then
called theta menus: given a menu name and its items on the command line, it popped up the menu,
and a chosen item could only print its name. That made it clear the menus belonged in a program
that could do things, like a window manager. He modified uwm, X10's window manager, to support pie menus defined in your
`.uwmrc`, and joined it to Mitch Bradley's Forthmacs, so the window manager could be programmed
interactively in Forth. That window manager ran the 1988 experiment comparing pie and linear menus.

- [Theta menus, the first test](https://donhopkins.com/home/pub/piemenus/theta-menus/)
- [The pie menu uwm, its Forth and C](https://donhopkins.com/home/archive/piemenu/uwm/)
- [The X10 pie menu window manager, on video](https://www.youtube.com/watch?v=IJhvB6kwmog)
- [The 1988 experiment](https://donhopkins.medium.com/an-empirical-comparison-of-pie-vs-linear-menus-466c6fdbba4b)

## The X-Windows Disaster

Don wrote the X chapter of *The UNIX-HATERS Handbook*, published in 1994. He spelled it
"X-Windows" on purpose, to annoy X fanatics, a habit he took up in June 1988 after reading "Things
That Happen When You Say 'X Windows'" in *XNextEvent*, the X User's Group newsletter; the
chapter's last sentence says so. The Medium version fixes typos and adds a flyer handed out at the
X conference.

Its best-known section is on the ICCCM, "Ice Cubed", which "tries to cover everything the X
designers forgot and tries to fix everything they got wrong", too late, since window managers and
toolkits were already written.

- [The X-Windows Disaster, on Medium](https://donhopkins.medium.com/the-x-windows-disaster-128d398ebd47)
- [The ICCCM section](https://www.donhopkins.com/home/catalog/unix-haters/x-windows/i39l.html)
- [The Motif section](https://www.donhopkins.com/home/catalog/unix-haters/x-windows/motif.html)
- [The UNIX-HATERS Handbook](https://en.wikipedia.org/wiki/The_UNIX-HATERS_Handbook)

## The window manager in the wrong place

In X, the window manager is a separate process, talking to the server over an asynchronous
protocol. That is baked in at a low level, with the ICCCM added as an afterthought, and mouse
grabs and server grabs as band-aids that cause problems of their own. An outboard window manager
can't reliably know where the next click or keystroke should go.

NeWS was designed from SunDew on to deliver input events synchronously to all applications. A
window manager in the server can handle each event at once, give feedback without context
switches, and support type-ahead and mouse-ahead: when a click changes the focus or raises a
window, the keystrokes after it go where the user meant. Window systems since then drop or
misdeliver those events, and train users to click slowly and wait.

- [The tooltip bug fixed after 22 years, and why](https://news.ycombinator.com/item?id=37829387)

## owm: X windows in NeWS frames

When Sun merged X11 and NeWS into one server, X11/NeWS, the X people wanted NeWS windows wrapped
in X frames by olwm. The NeWS people did the opposite, and wrote owm, an ICCCM window manager in
object-oriented PostScript, that wrapped X windows in NeWS frames: tabbed windows with jutting
title tabs, pie menus in round windows, rooms, a scrolling virtual desktop with a map, and several
displays. Sun never released it. It runs in the Machine Room.

- [owm.ps](https://donhopkins.com/home/archive/NeWS/owm.ps.txt)
- [Who should manage the windows, X11 or NeWS?](https://donhopkins.com/home/archive/NeWS/uwm.extensions.txt)
- [NEWS-HACKERS.md, OpenWindows 3 with owm](NEWS-HACKERS.md#the-three-servers)

## Tabs on the side

Don implemented tabbed windows in 1988, for NeWS and for UniPress Emacs, with the tabs on the side
of the window rather than along the top: text is wider than it is tall, so side tabs read like a
vertical menu of open windows, many fit on the screen, and each tab pops up a pie menu of window
commands even when its window is hidden. Browsers rediscovered side tabs decades later.

- [Side tabs](https://news.ycombinator.com/item?id=8042726)
- [Tree Style Tabs](https://news.ycombinator.com/item?id=18837730)

## The frame should come first

In X, the client comes first, and the window manager slaps a generic frame around it, one client
per frame, customized only through ICCCM properties. Don's view is that this puts the cart before
the donkey. Frames should be like HyperCard stacks: built and scripted by the user, holding any
mix of clients, widgets and scripts, saved and restored and traded. The plan in 1991 was to make
HyperLook the window manager, so several X clients and NeWS components could share one
task-oriented window. Sun cancelled NeWS first.

In SimCity for HyperLook, map and editor views could be copied into other stacks while running, and
a clock pasted into SimCity, its look edited in a PostScript drawing editor.

- [HyperLook and SimCity, in NEWS-HISTORY.md](NEWS-HISTORY.md#hyperlook-and-simcity-on-it)

## Wayland didn't fix it

Wayland bundles the window manager with the compositor, and has no extension language. Being
better than X isn't enough to displace it, NeWS showed, and Wayland is not much better and worse in
some ways. It should have been extensible, as NeWS was with PostScript, Emacs with Lisp, Blender
with Python and browsers with JavaScript.

- [Wayland](https://en.wikipedia.org/wiki/Wayland_(protocol))

### What Wayland did to pie menus: Simon Schneegans

[Simon Schneegans](../../../characters/simon-schneegans/README.md) met the problem head on. His
Gnome-Pie, a pie menu launcher for Linux desktops, depended on X11. In 2017 he wrote that Wayland's
security decisions made applications like it "basically impossible", and in 2018 he listed six
things a pie menu needs that Wayland takes away from ordinary programs:

- placing its own window, so a menu can't open at the pointer;
- grabbing input globally, so you can still Alt-Tab away from an open menu;
- global key bindings;
- warping the pointer, needed near the edges of the screen;
- listing and managing other applications' windows;
- sending synthetic key events, so a menu can't type a shortcut for you.

His answer then was OpenPie, a design for a pie menu service on Wayland, which he says Don's
retrospective on pie menus convinced him to start. It is a daemon listening on D-Bus: any program
calls `ShowMenu` with the menu as JSON and gets back `OnHover`, `OnSelect` and `OnCancel` signals
with the path of the item, the real-time tracking callbacks Don's article asked for. How menus look
and behave comes from plugins, so OpenPie is "a platform for investigating novel menu types", and
items may carry a `direction` and a `width`, the menu's shape stated by the program, as
@hyperties/pie's shape layer does. A Gnome Shell extension would be its front end. In 2020 came Fly-Pie, which runs inside the
compositor as a GNOME Shell extension, so it can do what an outside program can't, but only on
GNOME. Then he went cross-platform, with Kando, built on Electron, for Windows, macOS and Linux.
It is the same lesson as NeWS: the menu has to live where the window manager lives, or be let in.

- [Gnome-Pie 0.7.1 and Wayland (2017)](https://schneegans.github.io/news/2017/07/09/gnome-pie-071)
- [OpenPie: the six issues and the D-Bus design (2018)](https://schneegans.github.io/news/2018/05/31/openpie)
- [Fly-Pie (2020)](https://schneegans.github.io/news/2020/08/13/flypie)
- [Kando](https://kando.menu/)

## The browser is the window system now

Don's answer to what a modern window system should be: the web browser itself, run on the
hardware, with JavaScript, WebAssembly, Canvas, WebGL, WebGPU and WebRTC. The roles have flipped:
a remote app on a web server sends JavaScript to the browser and shaders to the GPU, the
programmable middleman next to the display that NeWS was. In 2013 he tried it on the Mac, making
the Slate window manager's hidden WebView a transparent topmost window that drew tabs and pie menus
over other applications' windows.

- [The Slate experiment](https://github.com/jigish/slate/issues/322)

## What X left that is good

Cairo, the 2D graphics library with the PDF imaging model, begun by Keith Packard and Carl Worth as
Xr, "cross-device rendering for vector graphics", for X, and now independent of it and used by
browsers and GTK. Jim Gettys, who wrote Xlib and designed the RandR extension with Packard,
co-wrote with him the 2004 paper on the rearchitecture of X that presents Cairo, but Cairo itself
is Packard and Worth's. Don used it for Micropolis's first tile engine, a C++ module wrapped with
SWIG so Python GTK applications could pass it a Cairo context to draw cities on directly.

- [Cairo](https://en.wikipedia.org/wiki/Cairo_(graphics))
- [Gettys and Packard, "The (Re)Architecture of the X Window System" (2004)](https://www.kernel.org/doc/ols/2004/ols2004v1-pages-227-238.pdf)
- [Keith Packard's papers and talks, Xr among them](https://www.keithp.com/~keithp/talks)
- [MicropolisCore](https://github.com/SimHacker/MicropolisCore)

## The originals on Hacker News

| Date | Thread | Comment |
|---|---|---|
| 16 July 2014 | Side Tabs | [Tabs on the side, 1988](https://news.ycombinator.com/item?id=8042726) |
| 25 September 2017 | X and NeWS history | [NeWS 1.1, X11/NeWS and owm](https://news.ycombinator.com/item?id=15327339) |
| 6 January 2019 | Tree Style Tabs | [Tabbed windows in NeWS](https://news.ycombinator.com/item?id=18837730) |
| 6 March 2020 | The X-Windows Disaster | [The flyer and XNextEvent](https://news.ycombinator.com/item?id=22501380) |
| 6 March 2020 | The X-Windows Disaster | [X10, uwm in Forth, owm](https://news.ycombinator.com/item?id=22501696) |
| 6 March 2020 | The X-Windows Disaster | [Why have a window system at all?](https://news.ycombinator.com/item?id=22506237) |
| 17 March 2020 | NsCDE | [UIL, WINTERP and Motif](https://news.ycombinator.com/item?id=22610342) |
| 4 November 2021 | How X Window Managers Work | [The long one: Wayland, HyperLook as window manager, the browser](https://news.ycombinator.com/item?id=29105919) |
| 10 October 2023 | Firefox tooltip bug fixed after 22 years | [Synchronous input](https://news.ycombinator.com/item?id=37829387) |
| 28 November 2023 | RHEL 10, Wayland and Xorg | [The frame should come first](https://news.ycombinator.com/item?id=38445174) |
| 25 June 2025 | Ancient X11 scaling technology | [Cairo and Micropolis's tile engine](https://news.ycombinator.com/item?id=44375165) |
| 16 March 2026 | Separating the Wayland compositor and window manager | [Everything old is new again](https://news.ycombinator.com/item?id=47397280) |

↑ [NEWS-HISTORY.md](NEWS-HISTORY.md) · [NEWS-HACKERS.md](NEWS-HACKERS.md) · [SPARCSTATION.md](../SPARCSTATION.md)
