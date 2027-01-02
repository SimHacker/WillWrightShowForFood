# Gwern.net's Manual of Style: Aesthetics & UI/UX

[Gwern Branwen](https://gwern.net/me)'s rules for how gwern.net looks and behaves, written by Gwern
with GPT-5 Pro and Claude 4.7 Opus, 2025 to December 2026, for the LLMs and people who write its CSS,
JavaScript and HTML. It is part of his [Manual of Style](https://gwern.net/style-guide). gwern.net is
public domain (CC0).

## Where HyperTIES comes in

The stance section names the systems the site follows. The target is "a monochrome, high-contrast,
book-like page that foregrounds the text and hides everything else until asked for". Its models are
Tufte's books, a well-set scholarly monograph, "and the older hypertext systems (Xanadu, MediaWiki,
HyperTIES, GNU Info, Everything2, and the Symbolics Document Examiner) which Gwern.net tries to
realize in HTML."

## The rules that shape everything else

- Four principles: minimalism that pleases, accessibility and progressive enhancement, speed, and
  "semantic zoom": link icon, title, abstract, section, whole page.
- Type: Source Serif 4 for text, Source Sans 3 for UI, IBM Plex Mono for code, one font per role,
  self-hosted and subsetted, `font-display: swap`.
- Color: monochrome at rest, black, white and grays; color only for semantic state, such as a link's
  hover tint keyed to where it leads.
- UI text in square brackets, in the sans, so a linear reader can skip it: [click to expand].
- Dropcaps as a topical signature: a set per kind of essay, dropcat for cat pages.
- Three kinds of disclosure, no more: popups, popovers and collapses.
- Thumbnails that add information, credited with model, version, date and author in
  `thumbnail-text:`.
- No gradients, cards with shadows, emoji in UI, comment widgets or ads.

CatSpace's gwern.net cards follow it (catalogs/catspace/GWERN-CATS.yml, made by
packages/craftspace/scripts/gwern-import.py).
