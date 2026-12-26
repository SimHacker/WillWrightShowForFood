# The HyperNeWS and GoodNeWS manuals in SGML

The source of HyperNeWS's manuals, written in SGML at the Turing Institute and turned into LaTeX
and into HyperNeWS stacks by the Institute's own SGML tools (Arthur van Hoff's parser and Tim
Niblett's translator). From Al Kossow's Turing Institute tapes (November 2023).

| Folder | What | From |
|---|---|---|
| [HNMAN-1990/](HNMAN-1990/) | The HyperNeWS 1.3 User Manual (dated March 1989 in its header): `user-guide.sgml` with its parts as SGML subdocuments (`preface`, `newobjects`, `c-intf`, `methods`, `lisp`, `goodnews`), the `Makefile`, and `user-guide.hn`, the guide made into a HyperNeWS stack | `people.tar.gz`, `people/tim/TAPE/tim/hyper/HNMAN/` (1990), uncompressed |
| [HNMan-tim/](HNMan-tim/) | Tim Niblett's working tree: `Sources/` (the user guide, C interface, methods, and the GoodNeWS manual `gnman.sgml`), `Manuals/` (LaTeX and HyperNeWS output), `Rules/` and `hyper.r`, `latex.r`, `latex.dtd` (the translation rules and document type), `Display/`, `Draw/` and `Mac/` (figures) | `projects.tar.gz`, `project/sgml/tim/Docs/SGML/HNMan/` (1990–94), without its SCCS history |

The manual's own credits: GoodNeWS was written by Arthur A. van Hoff, its manual from the
contributions of Arthur van Hoff, Suhayya Abu-Hakima and Tim Niblett; HyperNeWS was written by
Arthur A. van Hoff, its graphical design "masterminded by Frank Bollen", and its manual written
from the contributions of Danny Pearce, Arthur van Hoff, Suhayya Abu-Hakima, Sunil Sharma and
Tim Niblett, with thanks to Douglas Scoular for distribution.

These are the base text for a new manual of HyperLook Funtime and of hacking SimCity HyperLook
Edition, in Markdown (see [../../README.md](../../README.md), "To do").
