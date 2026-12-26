# The history that comes with HyperLook

The papers, proposals, talks, product sheets and business files of GoodNeWS, HyperNeWS and
HyperLook, from the Turing Institute in Glasgow (1983–1994), where Arthur van Hoff wrote them with
Doug Scoular, Danny Pearce, Tim Niblett and the user interface group, and Don Hopkins worked with
them. The Turing Institute and Sun Microsystems no longer exist; these are the primary sources for
anyone telling the story of NeWS, HyperNeWS and HyperLook, and they ship here beside the software
they explain, as Gosling's papers sit beside his Emacs on the NeWS workstation.

Most are LaTeX sources with figures drawn in HyperDraw (`.draw`), the drawing editor in HyperLook
itself, so the figures open on the emulated workstation. They come from Al Kossow's Turing Institute
tapes (November 2023): Tim Niblett's documents (`projects.tar.gz`, `project/sgml/tim/Docs/`) and
Arthur van Hoff's home directory (the 1992 bar tape and `hypernews.tar.gz`). Mail is not here; the
story the mail tells is summarized elsewhere, without publishing it.

## What is here

| Folder | What |
|---|---|
| [turing-docs/TIPapers/GNews/](turing-docs/TIPapers/GNews/) | The first GoodNeWS papers, 1987–89 (`goodnews.tex`, `news.tex`, `ov.tex`): the system that became HyperNeWS and then HyperLook |
| [turing-docs/HN/](turing-docs/HN/), [HN2/](turing-docs/HN2/), [HNPapers/](turing-docs/HNPapers/) | HyperNeWS design documents and papers, the first version and the second ("HN2") |
| [turing-docs/TIPapers/SUN/](turing-docs/TIPapers/SUN/) | Proposals to Sun Microsystems and the drafts for Rafael Bracho (1989–91), the 1991 trip report, and the twin-track deal under which HyperNeWS 2.0 was "codenamed COOL inside Sun" |
| [turing-docs/SUN-pdb/](turing-docs/SUN-pdb/) | The proposal to Sun for PdB, Arthur's compiler from a C-like language to PostScript (1990) |
| [turing-docs/TIPapers/Management/](turing-docs/TIPapers/Management/) | Plans for distributing HyperNeWS (1989: the port to OpenWindows 1.0, beta sites, the MLT consortium, NRC Canada) and the Institute's computing arrangements |
| [turing-docs/TIPapers/HYPER-LIST](turing-docs/TIPapers/HYPER-LIST) | HyperNeWS licensees and users (1991), written for Sun |
| [turing-docs/Blurbs/](turing-docs/Blurbs/) | HyperNeWS and PdB product sheets, with screenshots of HyperDraw, the colour palette and PdB's gauges |
| [turing-docs/Marketing/](turing-docs/Marketing/), [Papers/](turing-docs/Papers/), [TPG/](turing-docs/TPG/) | HyperLook's roll-out, its paper, and the Turing Products Group's HyperLook material |
| [turing-docs/TALKS/](turing-docs/TALKS/) | Talks by Tim Niblett and others: HyperNeWS, the HyperNeWS course, UKUUG, Sun, Windows, Tolk (the SGML translator), the Turing Institute, and the Institute's AI work for BT, British Gas, Cambridge, York and others |
| [turing-docs/MLT/hnrep.tex](turing-docs/MLT/hnrep.tex) | HyperNeWS in the ESPRIT Machine Learning Toolkit project |
| [hypernews-course/](hypernews-course/) | The HyperNeWS training course: slides on the C and Prolog interfaces, and its example stacks (`ps.stack`, `psgraph`, `Console`, `Terminal`, `NewObjects`, `ScriptInfo`, `Examples`) |
| [hyperlook-business/](hyperlook-business/) | HyperLook as a product (1992): its description, info pack, licence, price list and specification sheets (as HyperDraw drawings), the press release, the bug policy, the letter to HyperNeWS 1.4 users, planning, and Tim's notes of conversations (the runtime among them) |
| [arthur/](arthur/) | Arthur van Hoff's documents: the HyperNeWS manual and the PdB paper in LaTeX (`docs-TeX-hn`, `docs-TeX-pdb-paper`), `docs-text/CHANGES` (the plan for HyperNeWS 1.5, which became HyperLook), `work.done` (the user interface group's aims and work, with biographies of Arthur and Doug Scoular), `OpenVistas` (the NeWS support group and its NeWSletter), `METACARD` (MetaCard's announcement), `SUN.prop` ("Real-time 3D modelling", the Institute's research proposal to Sun), `don.news` (Don's comp.windows.news post of November 1992 on Sun's toolkits), `etc/NOTES` (HyperNeWS release notes for developers, August 1991) and `etc/TODO` (HyperLook's bugs before release) |

The HyperNeWS manuals in their original SGML are in [../manuals/hypernews-sgml/](../manuals/hypernews-sgml/README.md).

## To do

- **Typeset them to PostScript** and put them on the workstation's disk beside HyperLook, to read
  in the NeWS PostScript previewer, with their HyperDraw figures turned into EPS by `drawps`
  (whose C source turned up on the tapes too). They are LaTeX 2.09 of 1987–92.
- **Tell the story** around them: a guide that walks through GoodNeWS to HyperNeWS to HyperLook,
  the deal with Sun, and SimCity, pointing into these documents and into the running software.
