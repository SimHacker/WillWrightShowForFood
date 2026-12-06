# PSIBER Space Deck (cached)

Mirrored verbatim from
[donhopkins.com/home/archive/psiber/cyber/](https://donhopkins.com/home/archive/psiber/cyber/)
on 2026-08-01 — 136 files including subdirectories (`OLD/`, `dist/`,
`good/`, `ill/`). The Programmable Interactive Screen Environment in
Raw PostScript: a visual PostScript data-structure browser and
debugger for NeWS, with tabbed sub-windows and snap-dragging. Written
up in Don's UMD tech report and demoed on the 8 MB Sun 3/60 that
[Rosenthal called better than Interlisp and Smalltalk](../../sources/1989-02-05-rosenthal-news-pipes-spike-sdi-usenix.md).

Highlights of the tree:

| File | What |
|---|---|
| [cyber.ps](cyber.ps) | The full PSIBER Space Deck |
| [litecyber.ps](cyber/litecyber.ps) | The lightweight deck — the version Don links from HN |
| [empowered.ps](cyber/empowered.ps) | **Empowered** — CHI'90 live performance (CFP + [production mail](../../sources/1989-05-25-hubley-chi90-interactive-performers-cfp/performance-production.md), [director's notes](../../sources/1989-05-25-hubley-chi90-interactive-performers-cfp/director-run-sheet.md); mousee: [Siegel letter](../../sources/1990-04-11-siegel-sun-interview-mousee-art.md)) |
| [distill.ps](cyber/distill.ps) · [distillustrate.ps](cyber/distillustrate.ps) | The PostScript distillery — partial evaluator that begat Glenn Reid's, see [Distillery ↔ PDF correspondence](../../../glenn-reid/sources/distillery-pdf-correspondence.md) |
| [ps.ps](ps.ps) · [interpreter](cyber/interpreter) · [trace.ps](cyber/trace.ps) | Metacircular PostScript interpreter and tracing tools |
| [cyber.doc](cyber.doc) · [design](design) · [features](cyber/features) | Design docs and glossary, verbatim |
| bubblesort/heapsort/insertion-sort `.ps` | Visual algorithm animations for the deck |
| [maps/arpanet.yml](maps/arpanet.yml) · [maps/colossal-cave.yml](maps/colossal-cave.yml) | `arpa.map` and `advent.map` as commented YAML graphs (JSON alongside), byte-exact back to PostScript and into PIXIE rings; regenerate with `packages/pixie/scripts/psiber-maps.mjs` |

↑ [Code index](../README.md) · [Don's room](../../README.md)
