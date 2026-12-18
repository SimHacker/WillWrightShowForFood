# The paper stack: from a scanned page up to notes, and down into a running machine

A scanned document goes through layers on its way to being useful: the page images, the text
read off them, the corrections, the cleaned pages, the pieces it is cut into, where the pieces
are put, and what people have said about them. [LISTING-WALK.md](LISTING-WALK.md) works these
out for one document, Heinz Lemke's PIXIE listing. This page says what is general: the layers,
one tool to look at and repair any of them, and the links that run between them, which for a
program go on down into the memory of the machine running it. It is a plan; the scan map and
the source maps exist ([ASSEMBLERS.md](ASSEMBLERS.md)), the rest does not.

## The layers

Each layer is made from the one below by a step that can be run again, and each keeps the map
back to the one below, so a place in any layer can be taken to the same place in any other.

| Layer | What it is |
|---|---|
| **scan** | The page images of the PDF, untouched. The evidence. |
| **registration** | Each page's rotate, scale, translate and clip, so pages are level and one size. |
| **recognition** | Text read off the page, by one reader or several, each word or line with its rectangle. |
| **marks** | What is on the paper besides the printed text: pencilled corrections, handwritten notes, underlining, stains. Each a region, with who made it if known, and a transcription if it is writing. |
| **correction** | The text as it should read, with each change from recognition recorded and why. A pencilled correction on the paper is a mark that the correction layer follows. |
| **attribution** | Whose words each run of text is: the document's authors, a reviewer, a later hand. |
| **framing** | What on each page is content and what is furniture: headings, page numbers, margins, the fold. With the furniture out, the pages join into one pageless text. |
| **clustering** | The pageless text cut into pieces: routines of a program, sections of a document. Every line in one piece once. |
| **placement** | The pieces put on a map, by how they relate. |
| **instruments** | What a running program adds, for code: the light, the trail, the heat. |
| **notes** | What people have written about a place: explanation, questions, links to other documents. Attached to lines, so they hold in every layer above the text. Literate programming, done to a program after the fact, by its readers. |

A pipeline is a list of such steps, as data. Documents differ in which they need: a design
document has no instruments, a typed memo needs no recognition, a disassembly starts with no
scan at all and has its text made from core. New steps can be added and old ones run again; a
layer that was corrected by hand keeps the corrections when the step below it is rerun.

## One tool, up and down

A single viewer shows a place in a document at any layer, and moves between layers without
losing the place: down to the raw scan of that line, up through what was read there, how it was
corrected, which piece it is in, where the piece sits on the map, and what has been written
about it. Two layers can be laid over each other or shown side by side, linked, so pointing at
a thing in one shows it in the other.

The same tool is where each layer is repaired by hand:

- **registration:** drag a page's corners, rotation and clip when the automatic fit is off;
  the fit of the pages after it can start from the correction;
- **recognition and correction:** move, join and split rectangles, fix the text;
- **marks:** outline a pencilled correction, a handwritten note or a stain, and transcribe it;
- **attribution:** select text and say whose it is;
- **framing and clustering:** move the edge of the content, and the cuts between pieces;
- **placement:** move pieces on the map;
- **notes:** write one, attached to what is selected.

Every hand correction is kept as data beside the layer it corrects, with who made it and when,
and can be turned off to see what the automatic step did alone. Corrections also say how well
the automatic steps are doing, and are what they are improved against.

## Down into the machine

For a program, the links do not stop at the text. They go on:

    the scanned page → the line's rectangle → the recognized and corrected line
      → the source line → the word it assembled to → that word's address in core
      → the 18 bits there now, in this emulator, at this cycle
      → what the machine is doing with them: the program counter, the registers,
        the devices' state, the display file it is writing, the stroke on the tube

So a pencil mark on page 61 of a 1972 printout and a bit in the memory of a machine running in
a browser tab are two ends of one chain, and can be walked in either direction: from a stroke on
the tube up to the note someone wrote about the routine that drew it, or from a coffee stain
down to the instruction executing under it. The upper layers are about the document, which is
the same for everyone. The lower ones are about one machine at one moment, its memory and its
devices, which is what a snapshot holds.

## Documents to do first

- **The PIXIE listing,** as [LISTING-WALK.md](LISTING-WALK.md) says. Heinz's pencilled
  corrections go in the marks layer, each linked to the line it corrects and to what the
  correction layer did about it.
- **The Sims design documents, Don's 1998 review copies**
  ([the archive](../../characters/don-hopkins/sources/sims-design-documents/README.md)). Two
  problems the stack is for:
  - *Drafts 3, 5 and 7, reviewed in Word.* Don typed his comments straight into the document, so
    they read as the team's text. The attribution layer is where that is put right: his passages
    are selected and marked as his, once, and from then on every view can show the original
    document, the comments, or both told apart. Comparing a reviewed draft with the next draft,
    and with any unreviewed copy, can propose most of the selections; a person confirms them.
  - *Draft 5, the handwritten copy.* A scan of the printout with handwritten notes over the
    type, and coffee and bong water stains. The type goes through recognition as usual; the
    handwriting goes in the marks layer, each note outlined, transcribed and tied to the passage
    it is about; the stains are marks too, real ones this time, kept as they are.
- **Disassemblies and design notes,** the first with no scan below them and the second with no
  machine, to show the stack does not depend on either end.

## Order of work

1. The layers as data for the PIXIE listing, from what exists: scan, the line rectangles,
   the transcription and its corrections, the source map.
2. The viewer: one place, any layer, overlay and side by side.
3. Hand repair of registration and rectangles in the viewer, kept as data.
4. Marks: outlining and transcribing, on Heinz's pencil corrections first.
5. Attribution, on Draft 3 of the Sims design document; then the handwritten Draft 5.
6. Notes attached to lines; then the layers above, with [LISTING-WALK.md](LISTING-WALK.md).
