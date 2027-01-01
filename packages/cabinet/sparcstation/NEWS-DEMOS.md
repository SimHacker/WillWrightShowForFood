# The NeWS demo stack (plan, Don, 1 January 2027)

One snapshot of the NeWS workstation with every demo on it, opened from one HyperLook stack:
a page per demo, with its thumbnail, a line about it, and a button that launches it. HyperLook
already has its own demo stack with thumbnails; this one is much bigger, with many more pages,
and it covers all of NeWS, not only HyperLook: "All the NeWS demos in one emulator, even big boys
like nemacs and FrameMaker."

Around the same demos, a guide: a Markdown document with each demo's full-size screenshot and
icon, what it is, who made it, and how to run it, for the NeWS workstation cartridge. It goes on
GitHub with the rest of the cabinet, and becomes a Patreon post.

## The demos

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

Some run on NeWS 1.1 or in X with olwm rather than on OpenWindows 3 with owm; the stack's button
says so, and launches what it can in the running session.

## Steps

1. A recipe for each demo still without one, with a `shot` for its thumbnail and one full size.
2. The guide, `NEWS-DEMOS-GUIDE.md` or in the cartridge's guide, written from those shots.
3. The stack: a HyperLook stack, written as PostScript, one card per demo, its picture made from
   the thumbnail, its button running the demo's command. The launching shell commands are those
   the recipes type.
4. The super demo snapshot: OpenWindows 3 up, HyperLook running the stack, saved by a recipe.
5. The catalog entry, the upload, and a Patreon post.
