# A HyperCard player, and then an editor, in the Machine Room

**Status: design** (Don, 1 January 2027). A HyperCard player in the browser, 100% compatible with
the original stacks and at home with the rest of the Machine Room, and then the editor. A tribute
to [Bill Atkinson](../../characters/bill-atkinson/HYPERCARD.md), and something
[Jason Scott](../../characters/jason-scott/) and the Internet Archive would want to use.

## What exists

| Project | What it is | Runs original stacks? |
|---|---|---|
| **[HC](https://github.com/cleobuline/hc)**, [Patricia Benedetto](../../characters/patricia-benedetto/) with Claude, since July 2026, MIT | A clean-room HyperCard in C99, for the Mac; **[HC-Web](https://hc-web.labynet.fr)** is the same kernel compiled to WebAssembly (about 750 KB) | **Yes**: Apple's binary format, 1987–1998, scripts as they are; 99.7% of the scripts in a corpus of real stacks accepted; behavior measured against HyperCard 2.4.1 in Basilisk II, more than 260 tests; XCMDs and XFCNs rebuilt in WebAssembly, sandboxed (WAMR); color as a superset |
| Emulation: the [Internet Archive's HyperCard collection](https://archive.org/details/hypercardstacks), [Infinite Mac](https://infinitemac.org) | The real HyperCard on an emulated Macintosh | Yes, in an emulated Mac |
| [ViperCard](https://github.com/moltenform/vipercard), Ben Fisher, GPL 3 | An open source rewrite, in the browser | Not yet (an unfunded goal) |
| [HyperCard Simulator](https://www.hcsimulator.com/) | A web app that says it imports stacks | Unknown; not open source |
| [WildCard](https://github.com/crgeee/wildcard), MIT, Rust and TypeScript | A reimagining with its own language | No |
| [Decker](https://beyondloom.com/decker/) | A loving modern HyperCard-like | No |
| [stackimport](https://github.com/uliwitness/stackimport), Uli Kusterer, from Rebecca Bettencourt and Tyler Vano's code | Stack to XML and pictures, C++ | A converter |

HC is the one that does the hard part, and does it carefully. Its stack reader is its own, written
from two public descriptions of the format (Pierre Lorenzi's HyperCardPreview and Andrew Plotkin's
mystextract) and Rebecca Bettencourt's reverse engineering of the picture compression, "Wrath of
Bill Atkinson". It was proven on Patricia's own 1990 stack, **MAC•CAM Workshop**, a cellular
automata lab modeled on Toffoli and Margolus's CAM-6, whose 68000 XFCNs were rebuilt in
WebAssembly: the same machine as Don's [CAM6](https://github.com/SimHacker/CAM6).

## The decision

Build on HC, don't start over. Bring HC-Web into the Machine Room from a pinned commit, credit
Patricia Benedetto and Claude everywhere it runs (in the code, the docs and the page), send what we
fix and add upstream as pull requests, and invite Patricia to work on it with us. What we add goes
around and on top of her kernel: a TypeScript layer, the Machine Room's tools, and the bridges.

## Several players, each for something

This is the Machine Room's way with everything: not one emulator per machine, but several,
each with its own goals and trade-offs, and you switch to whichever plays what you want best. The
same CPU, the same program, run more than one way, for live programming, for historic preservation,
for showing in a museum, for exploring, for instrumenting and analyzing, for integrating and
networking with everything else. So for HyperCard:

- **HC-Web**, wrapped as it comes: the fastest way to play the original stacks today.
- **The real HyperCard on an emulated Macintosh**: the oracle, for what nothing else runs yet.
- **Other web players** as they mature, wrapped the same way, side by side.
- **Our own**, later: a TypeScript player and editor built on the Machine Room's shared
  infrastructure (the catalog, snapshots and tangent runs, pie menus, screen angels, CraftSpace,
  the network), reading stacks with what HC has established, and checked against HC-Web and the
  emulator card by card.
- **The stretch goal: a Korz HyperTalk JIT**, compiling HyperTalk handlers to JavaScript the
  browser's own JIT optimizes, as the Korz 6502 does for machine code
  ([KORZ-CPU.md](KORZ-CPU.md)): the message path, the card, background and stack hierarchy as the
  lookup, scripts recompiled when they're edited.

The machine page lists the players beside each stack (packages/cabinet/hypercard/STACKS.yml) and
opens the stack in the one chosen.

## Phase 1: the player

**Started** (1 January 2027): HC-Web is built from source at a pinned commit
(packages/cabinet/scripts/hypercard-packs.sh), served from the data volume at
/packs/hypercard/hc-web/, and wrapped as the Machine Room's `hypercard` machine
(apps/ties/src/lib/machines/HyperCardMachine.svelte), with a room for each of HC's stacks under
Machines / HyperCard.


1. **Build it here.** HC-Web from its source with Emscripten, at a pinned commit, into a pack on the
   server's data volume, with its license and credits, rebuilt when we move the pin.
2. **A machine page**, like the Machine Room's other machines: HC-Web in the page, its stack
   chosen by the catalog room, snapshots of a stack's state, the toolbar, the guide, the source
   link pinned to the running version.
3. **Stacks to play.** The Internet Archive's HyperCard collection holds stacks on Macintosh disk
   images: read the HFS volumes in the browser or at build time, take the stacks out, and list each
   as a room (its title, author, year, a picture of its first card), so a click runs it natively.
   HC's own stacks and the Machine Room's too.
4. **The oracle beside it.** The real HyperCard on an emulated Macintosh, same stack, side by side:
   what HC measured against, now where anyone can see the difference and report it upstream.
5. **A CraftSpace of the stacks**: thousands of them, by year, author, kind, with magnets, each
   card's picture its thumbnail.

## Phase 2: at home in the Machine Room

- **Screen angels and pie menus**: the buttons of a stack as a pie; messages to the stack from the
  page.
- **A bridge between HyperTalk and the page**: an XCMD that sends a message out to JavaScript, and
  a way in, so a stack can talk to Snap!, Micropolis, CraftSpace and the emulators, and they to it.
- **Over the network, at last**: stacks talking to stacks, and to **HyperLook** stacks running on
  the SPARCstation emulator and in Noticia, through Titan, the Machine Room's network router; the
  networked HyperCard Apple never shipped, between the two systems, over the same wire.
- **Snapshots and tangent runs**, as the other machines have: a stack's state saved, shared, and
  asked questions in a side copy.

## Phase 3: the editor

HC already edits buttons, fields and scripts, and paints. From there: live editing of a running
stack, as HyperLook did, the script beside the object it belongs to; MOOLLM skills that read and
write HyperTalk; and the stack itself as files in git (its cards, fields, scripts and pictures),
so a stack can be diffed, reviewed and merged like code.

## For the Internet Archive

What would make Jason smile: a player the Archive can embed, static files and nothing else, that
runs its HyperCard stacks natively, in a second, with the emulator still there for what it can't
run yet. Built on HC, upstream where it belongs, with the Archive's collection as the test suite.

## Questions

- Would Patricia like to work on this with us, and where should each part live, upstream in HC or
  here?
- Which HyperCard stacks in the Archive's collection fail in HC today? A sweep of all of them,
  with the emulator's picture of each first card, would say.
- How should the network bridge look from HyperTalk, so old stacks can use it and new ones feel
  natural?
