# NeWSSpace: the NeWS demo stack (plan, Don, 1 January 2027)

One snapshot of the NeWS workstation with every demo on it, opened from one HyperLook stack:
a page per demo, with its thumbnail, a line about it, and a button that launches it. HyperLook
already has its own demo stack with thumbnails; this one is much bigger, with many more pages,
and it covers all of NeWS, not only HyperLook: "All the NeWS demos in one emulator, even big boys
like nemacs and FrameMaker."

Around the same demos, a guide: a Markdown document with each demo's full-size screenshot and
icon, what it is, who made it, and how to run it, for the NeWS workstation cartridge. It goes on
GitHub with the rest of the cabinet, and becomes a Patreon post.

NeWSSpace is its name among the Machine Room's collections (MachineSpace, SciFiSpace, CatSpace,
CrackSpace, DemoSpace, HackSpace): all the NeWS demos, and much better than the root menu for
finding and starting them.

## The catalog rendered into a stack

The demos' catalog, the same data the Machine Room's catalog and the guide are made from, is
rendered into PostScript and loaded into the stack as a stack-level global: every demo's title,
description, category, keywords, author, pictures, links, and the command that launches it.

Everything that presents it is written by hand in HyperLook, with PostScript scripts and
HyperLook's components: backgrounds and cards for the categories, lists of demos, a card for each
demo with its description, pictures and keywords, searching, and links between them, and the
buttons that launch the demos.

When demos are added, turning the crank regenerates the data file only. The hand-written
backgrounds, cards, objects and scripts are not touched; they read the new data and show it. So
the stack grows with the catalog, and its design is kept.

## A TNT Warehouse, for pie menus

HyperLook's Object Warehouse is a template stack of objects you drag into your own stacks
(`Warehouse.stack`, [hyperlook-funtime/EDITOR.md](news-workstation/hyperlook-funtime/EDITOR.md)).
A TNT Warehouse would do the same for The NeWS Toolkit's components, wrapped as HyperLook
objects: Don's pie menus, OPEN LOOK sliders, buttons, settings and the rest. NeWSSpace's stack uses
it first, so the demo catalog is browsed with pie menus.

## What goes in

Everything that ran on NeWS that we can get running, in six groups:

1. **Sun's own demos**, the ones Sun shipped: OpenWindows' demos in `$OPENWINHOME/demo`, the TNT
   sampler, pizzatool, Raster Rap, spider, the eyes, and the NeWS 1.1 demos on NeWS 1.1.
2. **HyperLook's demos and applications**: its own demo stack, SimCity, the CAM-6 and Lava Lamp,
   Happy, the Clocks, Flowers, and the Funtime builds you can edit.
3. **Commercial products** of the time: FrameMaker 2.1 for NeWS, Altsys Virtuoso, Aldus's, and
   any others that turn up.
4. **The NeWS tape**, which Don curated at the University of Maryland from 1988 to 1991, lots of
   other people's work: about 90 utilities, about 50 fun demos and games (boing, breakout, lander,
   mandel, melt, psgammon, spirograph, square-limit, warhol, wallpaper, ...), and the applications
   (newsdraw, paint, psterm, faces, popi, ...). It is in
   [PieMenus/NeWS/news-tape](https://github.com/SimHacker/PieMenus/tree/master/NeWS/news-tape).
5. **NeMACS**, UniPress Emacs with NeWS menus and pie menus, and the other Emacses' NeWS faces.
6. **HyperTIES**, when it is recovered and reincarnated: on a Sun-3 emulator, as it ran on NeWS
   1.1, or on the SPARCstation with Mitch Bradley's Sun Forth for SPARC (Forthmacs), which
   HyperTIES's build needs ([NEWS-WORKBENCH.md](NEWS-WORKBENCH.md), Missing).

Most of the tape is for NeWS 1.1 and OpenWindows 1 and 2, so much of it runs on the workstation's
NeWS 1.1, or on OpenWindows 3 through the Lite package ([NEWS-HACKERS.md](NEWS-HACKERS.md)).
Each program that runs gets a page in the stack; each that doesn't yet gets a note of why.

## The people

The tape is other people's work, and the stack and the guide credit every program to its author
by name, with the tape's own notes on where it came from. Some of them are still Don's friends:

- **Elizabeth Zwicky**: spirograph, wallpaper, wrappingpaper.
- **Stan Switzer**: boing, catchme, display-face, ifs, kanji, pspyro, quine, runit, track, warhol,
  the clocks, colors, graph, keysee, newsbomb, patternfill, blankscreen, and work on GNU Emacs's
  NeWS interface.
- **Josh Siegel**: strange, logo, mail-popup, newsbiff, pspp, scrolldata, stickem, zap, duper, and
  more among the utilities.

The rest are to look up, from the names in their files and the NeWS-makers archive, and to write
to, with a link to their program running again in the browser.

## The demos with recipes

Each has a recipe in [recipes/news-workstation/](recipes/news-workstation/) already, or needs one.
The recipe is what makes its thumbnail, its screenshot and its snapshot, so the stack and the
guide are remade by playing the recipes again.

| Demo | What | Recipe |
|---|---|---|
| HyperLook | Arthur van Hoff's HyperCard for NeWS, its own demo stack | `hyperlook`, `hyperlook-funtime` |
| SimCity for HyperLook | Don's multi-player SimCity, DUX 1993 | `simcity-hyperlook`, `simcity-funtime` |
| Cellular Automata Machine | Don's CAM-6 for HyperLook, with its Lava Lamp | `cam` |
| Happy, Clocks, Flowers | HyperLook's stacks from the OPEN LOOK CD | `hyperlook-happy`, `hyperlook-clocks` |
| GoodNeWS | van Hoff's toolkit on NeWS 1.1, with newsdraw | `goodnews` |
| NeWS 1.1 | Sun's first NeWS, on the color screen | `news11` |
| PSIBER | Don's visual PostScript debugger | `psiber`, `news11-psiber` |
| NeMACS | UniPress Emacs with NeWS menus and pie menus | `nemacs`, `news11-nemacs` |
| GNU Emacs 18, Lucid Emacs | with their NeWS and X interfaces | `emacs18`, `lemacs` |
| FrameMaker 2.1 | the NeWS version, for OPEN LOOK | `framemaker` |
| Altsys Virtuoso | a NeWS drawing program | to write |
| Fake Fish | Don's image composition for Sun's Ruby project, 1991 | to write ([ruby/](news-workstation/ruby/README.md)) |
| Raster Rap | Don's prototype of the Ruby design in Sun's image demo, 1990 | to write |
| The eyes | Red Eyes, Floating Eyes, NeWS 1's Eyeball, monaeyes | to write |
| Lite | OpenWindows 2's toolkit on OpenWindows 3 | `lite-install` |
| Self 4.0 | Self's desktop | `self-4` |
| SimCity for X11, SimCityNet | X11 SimCity, networked | `simcitynet-x11`, `simcity-x11-two` |
| SDI | Mark Weiser's SunView game | `sunview-sdi-game` |
| Garnet, Lucid | Garnet's demos; Lucid's tools | `garnet`, `lucid` |
| Mosaic, Netscape | the first browsers, on SunOS | `mosaic`, `netscape-1`, `netscape-4-61` |
| Pizzatool | Sun's pizza ordering tool | `pizzatool` |
| The TNT sampler, spider, OpenWindows' demos | Sun's own | to write |
| The NeWS tape | a page each, as they run | to write, a recipe per group |
| HyperTIES | when recovered | to write |

Some run on NeWS 1.1 or in X with olwm rather than on OpenWindows 3 with owm; the stack's button
says so, and launches what it can in the running session.

## Steps

1. Which of the tape's programs run, on NeWS 1.1 or through Lite on OpenWindows 3: a probe
   recipe per group of them, with a shot each.
2. A recipe for each demo still without one, with a `shot` for its thumbnail and one full size.
3. The guide, `NEWS-DEMOS-GUIDE.md` or in the cartridge's guide, written from those shots.
4. The stack: the catalog rendered as a PostScript data file, loaded as a stack-level global; the
   hand-written HyperLook backgrounds, cards and scripts that present it, with search and links;
   the launching commands are those the recipes type. The TNT Warehouse, with pie menus, for it.
5. The super demo snapshot: OpenWindows 3 up, HyperLook running the stack, saved by a recipe.
6. The catalog entry, the upload, and a Patreon post.
7. Letters to the authors, with links to their programs running.
