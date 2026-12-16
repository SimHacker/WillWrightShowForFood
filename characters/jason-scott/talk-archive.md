---
status: draft
character_id: jason-scott
public: true
---

# The Archive: what it would take to run the Machine Room there

*Don's notes, questions and ideas for talking with Jason Scott. Not Jason Scott.
[The agenda](talk-agenda.md).*

## What Don thinks

The Archive is where software goes to be found and played, and the Machine Room should end up
there, not only on hyperties.org. What gets preserved should be the **cartridge**, not a link to
one emulator: David Rosenthal's 2016 criticism was that links to an emulation instance break when
the emulator is replaced ([PRESERVATION.md](../../packages/cabinet/PRESERVATION.md#the-criticism-to-take-seriously)).
A cartridge is a directory: the media (tapes, disks, listings, scans), what machine and devices it
needs, the provenance and license of every file, and checksums, with nothing that depends on the
Machine Room's code ([CARTRIDGES.md](../../packages/cabinet/CARTRIDGES.md)). The Machine Room plays it today;
something else can tomorrow.

Jason's March 2025 point was a division of labor: MAME keeps to accuracy, the Archive packages and
serves. The Machine Room tries to fit the same split. microM8 runs beside the Machine Room's Apple ][ as the
reference it is checked against, SIMH is the PDP-7's and PDP-10's, and the SS2 follows MAME's
`sun4.cpp` and its frame buffer drivers, and is checked against MAME running the same disks.

## What Don can provide

- **Static files only.** The emulators are JavaScript and WebAssembly in workers. They need no
  server code and no special headers (no `SharedArrayBuffer`, so no cross-origin isolation).
- **Packs by plain HTTP.** An ITS Zork snapshot is a 0.8 MB zip. A SPARCstation snapshot is about
  7 MB on top of a 2 GB disk image, which the page reads in ranges as the guest asks for blocks,
  so a session fetches a small part of it.
- **Snapshots** that start where they were saved, so an item can open on the game rather than
  on a boot.
- **Provenance per file**: where each image came from and its checksum
  (the SPARCstation's sources are listed in `packages/cabinet/sparcstation/README.md`).
- **Listings and scans tied to the running code**: every word in a PDP-7's core maps to its source
  line and the scanned page.
- **Hosting meanwhile**: hyperties.org serves everything now, and can stay a mirror.

## Questions for Jason

1. What does an emulator have to be for archive.org to run it? A license, a build, a size, a way
   of loading files from an item, a way of saving, keyboard and pointer capture?
2. Would the Archive run the Machine Room itself, as it runs MAME, DOSBox and Ruffle, or link out
   to it, or embed it in an iframe from elsewhere?
3. How should items be cut: one per machine, per program, per snapshot? Can one item's snapshot
   depend on another item's disk image?
4. Does archive.org serve byte ranges of a 2 GB file to a page, and is that welcome traffic?
5. Is there a metadata convention for emulated items that a cartridge's manifest should map to?
6. Save states: what has the Archive learned about keeping them working across emulator
   versions? (WEB-BENCH.md takes the Emularity's lessons as rules, and that came from him.)
7. Who maintains an emulator once it is on archive.org: the Archive, the author, nobody?
8. Would a "Machine Room" collection make sense, with the listings, manuals and films beside the
   machines?
9. What would he want to see first, as a single item, to judge whether this is worth doing?

## Ideas

- **A first item**: SYMELEC/PIXIE as a cartridge, with its 1972 listing, the scans and the two
  Cambridge films. It is clean on rights (Heinz Lemke's permission) and complete.
- **The PIXIE films**: a durable home, attributed, with Cambridge University Library's blessing.
- **Emulator items next to software items**: the Machine Room as its own item, versioned, that
  software items name, the way the Emularity loads MAME.
- **A media type for cartridges**, so a page links to the artifact and the reader's browser picks
  the player; Rosenthal proposed emulation MIME types and an "emul.js" like pdf.js.

## Seeds

- "You told me MAME keeps to accuracy and the Archive keeps the collection. I built to that split.
  What would the Archive need from me to take the collection side?"
- "If I sent you one cartridge to try as an item, which would you want?"
- "Can an archive.org page serve a 2 GB disk image in pieces, or should a machine like the
  SPARCstation only ever start from a snapshot?"
