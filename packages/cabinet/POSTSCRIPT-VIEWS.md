# PostScript views: what the 340 does, done with Noticias's output

Don's notes, 2026-12-01: "all we are doing with 340 vector drawings we could do with noticias ps
output." "light pen in display instruction edit mode." "the debugger should let you point at any
part of the screen and view the code that drew it."

A plan; nothing here is built. [Noticias](https://github.com/noticias-ps/noticias) is Duncan
Mak's NeWS in TypeScript, the NeWS CPU of [ROADMAP §18](ROADMAP.md#18-neopsiber-the-outline-grows-into-psiber).
The 340 work this follows is in [DESIGN.md, A universal 340 editor](DESIGN.md#a-universal-340-editor),
[340-WINDOWS.md](340-WINDOWS.md) and [TAGS-AND-PIES.md](TAGS-AND-PIES.md).

## Point at the screen, see the code

The 340 already does this for strokes: each stroke carries the address, block, subroutine, pen
state and cycle that drew it, and hovering a tagged stroke shows its tag. Noticias can do it for
every pixel, if it keeps a record of each paint as it draws (the distillery of §18):

- **The paint**: the stencil (path, glyph or image mask) in device space, the clip, the color,
  the canvas.
- **Who painted it**: the process, the executable array and the index in it of the operator that
  painted, the call stack of procedures above it, and the object it ran for (in NeWS and
  HyperLook, the instance a `send` went to).
- **Where each coordinate came from**: the number objects that became each point, through the
  current transformation matrix, and, for a procedure compiled from PdB, the PdB source line.
- **When and why**: the frame, and the event or damage that caused the repaint.

Point at any part of the screen, and the debugger finds the topmost paint covering that pixel
(fill area, stroke with its line width, or glyph) and opens it in neoPSIBER: the paint, the
procedure with the operator highlighted, the object, the source line. Older paints under it are
one step down the same list, so a pixel's whole history is there, not only its last coat.

## The light pen in instruction edit mode

The 340's instruction editor (`src/edit340.ts`) edits words in core while the machine runs: drag
a corner, and both vector words around it are rewritten so the corner moves and everything after
stays put; the next refresh shows it; a limit box shows what the word can encode. The pen hits
strokes, not objects. The same editor for PostScript:

| On the 340 | With Noticias |
|---|---|
| a pen hit is the stroke being drawn when the photocell fired | a hit is the paint record under the pointer |
| drag a corner: rewrite the vector words that made it, in core | drag a point: map it back through the matrix and rewrite the number objects in the procedure that supplied it, in the virtual memory |
| relative vectors: move one corner by changing its delta and the next one's | `rlineto` and `rmoveto` chains: the same two-delta edit |
| characters advance the beam, so moving one letter moves the rest; moving one alone means ending the string and placing the beam | `show` advances the current point the same way; moving one letter splits the string and adds a `moveto` |
| a `DJS` subroutine drawn from several places is one set of words, so an edit changes every instance | a procedure called from several places is one array, so an edit changes every use; copy it first to edit one |
| the limit box: what a 7-bit delta at this scale can reach | the limit: whether the number is a literal that can be rewritten, or was computed (then the debugger shows the arithmetic that made it, and offers its inputs) |
| the next refresh draws the edit | the next repaint draws it; for a canvas that is not repainted, Noticias damages it |
| the program may overwrite the edit (PIXIE's recompile) | the program may too, by rebuilding the procedure; a PdB edit goes back to the source instead |

**Edit mode.** As planned for the 340 drawing editor: press Edit, the processes drawing the
canvas pause after a full repaint, and the pointer goes to the editor. The pen still shows what
it would hit, but no event reaches the program's interests. Save writes back (the rewritten
numbers, or a distilled procedure in place of the old one where the drawing was edited freely);
Cancel restores. This is HyperLook's edit mode, extended from HyperLook's objects to any
PostScript drawing.

## The rest of the 340 list

| 340 | Noticias |
|---|---|
| the shadow 340 (`preview340`): one pass of a display file over a read-only view of core, without the CPU | run a canvas's paint procedure once against a copy of the virtual memory, keeping the paint list and dropping its stores |
| DTG tags; hover captions | the object a paint ran for, with its name and class; captions for free |
| latch, focus and pies on pictures | tap a paint to focus its object, double tap for a pie of the object's methods |
| capture: SVG with each stroke's address, PNG, YAML/JSONL of strokes, PIXIE rings | SVG and PDF with each element carrying its procedure, object and source line; PNG; YAML/JSONL of paints; EPS, as HyperLook's capture made |
| flat display lists: a frame as strokes with no jumps or CPU, played like a movie, stored as changes | a frame as distilled PostScript, stored as the paints that changed, played back on any Noticias |
| 340-Windows: one machine's memory drawn by your own 340, with code that travels with the view | NeWS was made for this: code sent to the server draws the view. A Noticias view of any Cabinet CPU's memory |
| one 340 for many machines | one Noticias for many CPUs, each view a canvas |
| slow motion of the beam and pen (BEAM-AND-PEN.md) | each paint appearing in order, stepped with the trace hook |
| the light odometer: how much light a program puts on the tube | how much ink: area painted per frame, and overdraw |
| source maps from stroke to word to listing line (CAUSE-AND-EFFECT.md) | from paint to operator to procedure to PdB line, and back to the event |

## Order of work

1. The paint record in Noticias, with the process, array and index.
2. Point at a pixel, see the paint and the procedure, in neoPSIBER.
3. Coordinates traced back to their number objects; the object a paint ran for.
4. The instruction editor: drag a point, rewrite its literals.
5. Edit mode: pause, edit, save or cancel.
6. Capture types, frames as changes, PdB source lines.

↑ [README](README.md) · [ROADMAP §18](ROADMAP.md#18-neopsiber-the-outline-grows-into-psiber) · [340-WINDOWS](340-WINDOWS.md)
