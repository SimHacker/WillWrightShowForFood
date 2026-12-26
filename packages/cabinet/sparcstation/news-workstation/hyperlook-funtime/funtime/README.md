# The HyperLook Funtime

The PostScript of HyperLook 1.5, SimCity's HyperLook edition and the demos, as source: decoded
from the NeWS tokens they shipped as, laid out, and from here on edited by hand. The runtime
images are built from it. What shipped stays as it was, in
[runtime/HyperLook1.5-runtime/](../runtime/HyperLook1.5-runtime/) and the tar files in
[distribution/openlook-cdrom/](../distribution/openlook-cdrom/).

[FILES.md](FILES.md) lists every source with what it is. [EDITOR.md](../EDITOR.md) is the design
of the stack editor and the property sheets, and [MANUAL.md](../MANUAL.md) the technical manual.

## Layout

| Directory | What | Shipped as |
|---|---|---|
| [HyperLook/src/HyperLook/](HyperLook/src/HyperLook/) | the system: 23 PostScript files and 16 classes | the runtime, encoded by Turing |
| [HyperLook/stacks/](HyperLook/stacks/) | the system and misc stacks | the runtime, encoded |
| [HyperLook/lib/ps/](HyperLook/lib/ps/) | the printing libraries | the runtime |
| [SimCity/Stacks/](SimCity/Stacks/) | SimCity's nine stacks, its classes and scripts, `pie.ps`, and the restored `PieMenu` | `SimCity.tar.Z` |
| [demos/](demos/) | the clocks, the happy faces, the cellular automata machine and the lava lamp | their tar files |

Each source starts with a comment naming what it is and where it shipped.

## Plain PostScript, the base of everything after

Funtime is the base of every HyperLook application from now on. It loads as plain PostScript,
which NeWS reads as well as tokens, and nothing in it is encoded again. No build strips the
editor: `globals.ps` sets `/RunTime? false`, so every stack has Edit Mode. The editor is each
stack's `#StackEditor` object, so a stack can have another editor, or none, by changing that
object ([EDITOR.md](../EDITOR.md#putting-it-in-the-stacks)).

A source that shipped as tokens says so in its header, with the encoder that made it:

- **`turing`**, the runtime: every system-token name encoded, literal names left in ASCII;
  integers in the fewest bytes; reals as 16.16 fixed point; negative numbers, integers over
  32767, radix numbers and reals under 0.05 left in ASCII.
- **`every-number`**, SimCity's stacks and most classes: every number a token, reals as IEEE
  floats, written here with an exponent (`0.75e0`) so they read back as floats.

`check` reads each source as plain PostScript and compares it with what shipped, token for
token: the test that decoding lost nothing.

**Rasters.** Drawings carry Sun raster images inline after `RC` (`currentfile readcanvas`). The
source has a line `%%raster NAME.ras` there instead, and the image beside it in `NAME.ras`.

**Added lines.** What Funtime adds to a file that shipped is marked, so `check` can leave it
out: `%%authoring` to `%%end authoring` around the editor objects `paste-editor` puts in stacks,
`%%funtime` to `%%end funtime` around new code in the system (`PostSend` in `class.ps`). Changed
lines are listed, each with why, in `changes/`, one JSON file per source (`RunTime?` in
`changes/HyperLook/src/HyperLook/globals.ps.json`).

**Inlined objects.** Code can contain objects with no text: `{ //Name ... }` puts the value of
`Name` in the procedure when it is read. In the source it is the `//` name; when you see a
dictionary in a procedure where no text could have put it, it was probably made that way.

## Commands

```
python3 tools/funtime.py check                 every source against what shipped, token for token
python3 tools/funtime.py build OUT             HyperLook, SimCity and the demos, plain PostScript, editor in
python3 tools/funtime.py paste-editor STACK... a #StackEditor object in stacks that have none
python3 tools/funtime.py files                 FILES.md again
python3 tools/hlps.py pretty FILE              decode and lay out one file
python3 tools/hlps.py encode FILE              encode one source
python3 tools/hlps.py check SHIPPED SOURCE     compare one pair
```

`init` laid this tree out once from what shipped. It refuses to run again unless asked with
`--force`, because that would throw away the hand edits.

## The check

Every source, built, has the tokens that shipped: the same names, numbers, strings and
procedures, in the same order. Byte for byte is not possible, because the space Turing's
encoder left after a number followed the layout of a source we don't have.

```
HyperLook: 72 sources, 72 with the shipped tokens, 2 byte for byte
SimCity: 48 sources, 48 with the shipped tokens, 3 byte for byte
demos/HyperLook-Clocks: 4 sources, 4 with the shipped tokens, 1 byte for byte
demos/Happy: 3 sources, 3 with the shipped tokens, 1 byte for byte
demos/CAM: 6 sources, 6 with the shipped tokens, 4 byte for byte
```

New sources, not in what shipped, are listed as `new:`: SimCity's `PieMenu.class` and
`PieMenuProps.stack`, the TNT pie menu wrapper and its editor, restored from Don's account of
them and from `SimCityPieMenu.class`, which had SimCity's menu written into its code. Their
outline code is tested in Ghostscript; the rest waits for a NeWS server.

## The editor objects

Every stack has its `#StackEditor` object. SimCity's eight stacks that shipped without one have
it now, in an `%%authoring` block; `SimCitySurveyor.stack` kept its own.

↑ [README](../README.md)
