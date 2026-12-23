# The HyperLook 1.5 manual, in Markdown

The manual's text from the scans, corrected by hand against them, one file a chapter. Figures
are described in brackets, with the scan page they are on, until they are cut out of the scans.

| Chapter | Pages | State |
|---|---|---|
| [5. Editing Stacks](05-editing-stacks.md) | 5-1 to 5-40 | text checked against the scans; the menus' margin pictures written out with their keys |
| [6. Object Properties](06-object-properties.md) | 6-1 to 6-28 | text checked against the scans (part 4, pages 9 to 36) |
| 7. Scripting | 7-1 to 7-34 | to do (part 4, page 37, to part 5, page 22) |

The other chapters (1 to 4, 8, the appendices) come after these three, which describe the editor
([../../EDITOR.md](../../EDITOR.md)).

## The plan (Don, 12 December 2026; to do, not yet)

A beautiful, accessible Markdown edition of the whole manual, illustrated from the scans: every
figure a PNG with its caption and alt text. Later, a second edition with screen snapshots from
the emulated SPARCstation in place of the scanned figures.

In that edition a screen figure is an emulator snapshot, not only a picture (Don, 12 December
2026: "the screen snapshots in the manual can be emulator state snapshots that have clipped
screenshot views embedded in the document, click to open up the live emulator view full size.
embedded illustrations could even run live. cropped emulator screen." "this is what Prefab was
doing!"). Each figure has a snapshot recipe in the cabinet (WWSFF,
`packages/cabinet/sparcstation/NEWS-WORKBENCH.md`, "Snapshot recipes") that makes its machine
state from a base snapshot, and the recipe's cropped shot is the figure's PNG, so a figure is
remade by rerunning its recipe. On the page the PNG is the still; clicking it resumes the
snapshot in a live emulator cropped to the figure's rectangle, and opens it full size. "multiple
live windows into one or more emulators at the same or different states": several figures can
be views into one running machine, or into machines at different states, as Figures 127 and 128
show a stack before and after resizing. Figure 125,
the Button's property sheet, then is the sheet itself, to press `Apply` on.

The scan recovery pipeline it needs, with source maps from every piece of the Markdown back to
its rectangle on the scan:

1. **Text with its rectangles.** Tesseract's word boxes (TSV or hOCR) for each page, kept, so
   each paragraph maps to its place on the scan. [../../tools/ocr2md.py](../../tools/ocr2md.py) is
   the first pass from the OCR text to Markdown (running headers, page numbers, broken words,
   paragraphs); the rest is by hand.
2. **Figure boxes, proposed by a tool.** [../../tools/figbox.py](../../tools/figbox.py), a first try
   (OpenCV and tesseract): the ink that is not body text, joined into boxes, each given the
   nearest "Figure N" caption. On part 3's pages 20, 24, 26, 42 and 47 it boxed the screen shot
   figures exactly (Figure 100 with its callout), split Figure 98 in two, broke the line diagram
   of Figure 117 into pieces (thin lines and small labels drop out), and took a margin icon (the
   Help key on page 5-29) for a figure. Next: use the layout, so a figure is the main column
   between the paragraphs above and below it, level with its caption, then tightened to its ink;
   and a kind for margin art and menu pictures.
3. **Review by an LLM looking at the render.** The page with its boxes drawn on it, and each
   crop: does it cut anything off, take in body text, belong with another box, have the right
   caption? Its answers are edits (merge, split, relabel, move an edge), and the tool snaps an
   edge it moves to the nearest gap between ink and white, since an LLM's own pixel coordinates
   are rough while its judgment of a drawn box is good. The LLM writes the alt text from the crop.
   Repeat until nothing changes.
4. **Human editable.** One YAML file a page: each figure's number, box (in the scan's page
   coordinates, so any resolution can be rendered), kind (figure, margin art, menu), alt text, and
   who last set it (tool, LLM, person). A small HTML page shows the scan with the boxes to drag,
   and writes the YAML back. A person's edit is never overwritten by the tool or the LLM.
5. **The crops** rendered from the PDF at 300 dpi, into the Markdown as images with their
   captions and alt text.

↑ [Manuals](../README.md)
