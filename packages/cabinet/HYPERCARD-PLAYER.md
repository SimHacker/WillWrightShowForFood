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
- **Our own**, later: HyperLook on Noticias as the authoring tool, making stacks HC and the Mac
  play, rather than a new HyperCard written from scratch
  ([below](#hyperlook-on-noticias-as-hypercards-authoring-tool-don-1-january-2027)), on the
  Machine Room's shared infrastructure (the catalog, snapshots and tangent runs, pie menus,
  screen angels, CraftSpace, the network), and checked against HC-Web and the emulator card by
  card.
- **The stretch goal: a Korz HyperTalk JIT**, compiling HyperTalk handlers to JavaScript the
  browser's own JIT optimizes, as the Korz 6502 does for machine code
  ([KORZ-CPU.md](KORZ-CPU.md)): the message path, the card, background and stack hierarchy as the
  lookup, scripts recompiled when they're edited.

The machine page lists the players beside each stack (packages/cabinet/hypercard/STACKS.yml) and
opens the stack in the one chosen.

## One stack, moved between players (Don, 1 January 2027)

The stack belongs to you, not to the player. Play and edit it on the emulated Mac, then pick HC-Web
from the machine's menu, and the screen angel carries it across:

1. It saves the stack where you are, in the player you're leaving: the card you're on, the fields
   as you typed them, global variables and the message box, as far as that player can report them.
2. It exports the stack as a file: out of the emulated Mac's disk image, or out of HC-Web's files.
3. It imports that file into the player you picked, and opens it on the same card, so you go on
   from where you left off.

Switch back and the same happens the other way. Either side can be the one you edit in, and the
stack moves between players as often as you like.

It is the same idea as moving one city between SimCity's emulators, the C64, the NES, the Mac,
Micropolis, insofar as they have the same save file or one we can convert. For each pair we write
conversions both ways, import and export. A smaller city goes into a rectangle of a larger city's
save file, and comes back out of the same rectangle.

For HyperCard the file is usually the same one: HC opens Apple's own stack format, so the stack
moves as it is. What needs work is around it:

- **Resources.** Sounds, icons, XCMDs and XFCNs live in the stack's resource fork on the Mac. HC
  runs XCMDs as WebAssembly, so each one the stack uses needs its WASM twin, or the angel says
  which parts will not run in the player you picked.
- **Where you were.** The current card moves with the stack; the rest of the running state (globals,
  handlers in progress) goes only as far as both players can report and restore it. A Mac
  emulator snapshot keeps all of it, for going back to the same player.
- **Color and HC's additions.** A stack that uses HC's color, polygon buttons or video in a card
  plays in HC; on the real HyperCard those parts are ignored or shown as they would be, and the
  angel says so before you switch.
- **A check both ways.** Each move can be compared: the same stack, the same card, drawn by both
  players, the differences shown. That is the oracle, and the bug reports Patricia asks for.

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

## Stacks like floppy disks: a library, and a few showcased (Don, 1 January 2027)

One HyperCard machine has the whole library: every stack we have, not only the one its catalog
item names. Stacks are treated like the Apple ]['s floppy disks:

- **Switch in one session.** Open a stack, then another, then go back, in the same player, as you
  would swap floppies. HC-Web runs a stack from its directory, so every stack of the library sits
  in one directory and a stack's own `go stack` finds the others.
- **Explore a huge collection.** The library can be a whole hard disk's worth, or the Internet
  Archive's thousands, browsed and searched from the machine page's Stacks panel, and loaded into
  the running session with a click.
- **Or package a few.** An item can name one or two stacks and their saved state, as Little
  Computer People's cartridge carries its floppies and save files.

So a catalog item is how a stack surfaces, not the only way to reach it. The catalog and the
spaces (HyperSpace) showcase the important stacks, curated, each with its room, story, picture, and
snapshots of it in use where HC can save one. Once any stack is running, the whole library is a
click away. The same design holds the Apple ]['s vast libraries of floppies.

People on the site make items too: their own stacks or a stack from the library, with their own
snapshots and several recorded runs, speedruns among them, shared, added to, and traded back and
forth, as [PLAYING-TOGETHER.md](PLAYING-TOGETHER.md) and [KEEP-AND-SHARE.md](KEEP-AND-SHARE.md)
design for every machine.

Underneath HyperSpace, the high-profile catalog, is the much larger library: every stack has its
own id, a directory, `packages/cabinet/hypercard/stacks/<id>/`, that anything can point to. Its
`STACK.yml` says where the stack came from, its file, its title and what it is, and the directory
gathers more over time: metadata, screen snapshots of its cards, keywords, links, the XCMDs it
needs, which players run it, and notes on what doesn't work yet. The stack files and pictures
themselves live on the server's data volume, served under `/packs/hypercard/`; the directory in git
is the metadata. `STACKS.yml` is the index the machine page reads, made from the directories, with
the players. A stack gets a room in `machine-room/06-machines/hypercard/` only when it is showcased.

## The stack pipeline (Don, 1 January 2027)

One reusable pipeline takes a stack from wherever it lives into the library, run by scripts and
under an LLM's control:

1. **Find** its stacks: MacBinary `.bin` files, the stacks on Mac disk images (read with `machfs`,
   each written out as MacBinary II with its resource fork), and later StuffIt archives
   (`unar`). `scripts/hypercard-ia.py` does the first two for the Internet Archive's items.
2. **Check** each stack's format: HC reads HyperCard 2.x stacks (format 9 and 10) and not yet 1.x
   ones (up to 8), which are many of the landmarks, such as *Caper in the Castro* (1989).
3. **Convert** the 1.x stacks in the real HyperCard 2.x on an emulated Mac, which converts a stack
   as it opens it. The Archive has a HyperCard boot disk (`HyperCardBootSystem6`) that its own
   emulator boots; a startup script in its Home stack can convert every stack in a shared folder
   and save them, so a bash script puts the stacks in, boots the Mac headless, waits, and takes
   them out. Patricia measured HC against HyperCard 2.4.1 in Basilisk II, so she knows this road.
4. **Cache** each stack once, on our own server, in the pack's `ia/<item>/` beside HC-Web, so the
   Machine Room loads it from there and never leans on the Archive; the Archive stays its source,
   recorded in the stack's directory, as a second place to fetch it from.
5. **Picture** its first card (`scripts/hypercard-cards.mjs`), **index** it (`hypercard/library.py`),
   and **upload** the pack (`scripts/hypercard-packs.sh`).

### Doing it live

The conversion is a reason to have the real emulator in the Machine Room, not only in a script:
a screen angel can orchestrate it live, sending messages back and forth between the emulated Mac
and HC-Web, a stack carried from one to the other in front of you. And the same can pass live
stacks around between browsers, over the net, several people at once, each playing, one handing a
stack to the next. Titan, the room's hub, will share files between machines the way a GatorBox
did, AppleShare, SMB and NFS onto the same trees
([VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md)).

## Angelic controls: LiveCard's lesson (Don, 1 January 2027)

Stacks were on the web once already. Chuck Shotton's MacHTTP, and WebSTAR after it, served the web
from a Mac, and in 1996 Royal Software's LiveCard used HyperCard itself as a CGI behind them: it
showed a stack's cards as compressed image maps with HTML form elements for its fields and
buttons, translating between HTML, HTTP and HyperCard on the fly, so people could browse a stack,
and add and change its data, from any browser ([TidBITS, July 1996](https://tidbits.com/1996/07/29/livecard-hits-the-web/),
and Don on [Hacker News](https://news.ycombinator.com/item?id=7865263)). It was one of the first
scriptable web authoring tools ordinary people and children could use.

That is exactly what the Machine Room's screen angels do for Little Computer People and Zork: under
the picture of the screen, ordinary HTML controls bound to what is on it. These angelic controls
bring everything the browser gives for free: accessibility and screen readers, copy and paste,
dictation, speech, password managers, translation, find in page. Retrofitting all of that into a
stack's own drawn controls is hard.

So for HC-Web: hot-synced controls below the card, one for each field and button on it, kept in
step both ways. HC-Web exposes, over the WASM and JavaScript bridge, the card's parts and their
values, so the page can peek and poke them and hear when they change, like Svelte 5's runes
binding a value to the DOM. HC-Web already draws a stack's fields as HTML elements, which is a
head start: they can be joined to the browser's accessibility tree as they are. Something to
design with Patricia, and to show Chuck.

## Next, soon (Don, 1 January 2027)

Two things make HyperSpace real, and they come before the rest of Phase 2:

- **Wrap an existing Mac emulator.** [Infinite Mac](https://github.com/mihaip/infinite-mac),
  Mihai Parparita's classic Mac OS in the browser, has Mini vMac, Basilisk II and SheepShaver built
  as WebAssembly, is under the Apache 2.0 license, is kept up to date, and is made to be embedded
  in other pages and controlled from them ([its embedding guide](https://infinitemac.org/embed-docs)).
  Wrapped as a second player of the `hypercard` machine, with Apple's HyperCard on its disk, it is
  the oracle beside HC-Web, and the player for stacks HC can't run yet.
- **Run the Internet Archive's stacks in HC, with no emulation.** The Archive's HyperCard items
  are stacks on Macintosh disk images, played today by booting a Mac in Mini vMac. Read the HFS
  volume, take the stack out with its resource fork (its icons, sounds and XCMDs), and open it
  straight in HC-Web, in a fraction of a second. Infinite Mac's own disk tools and Python's
  `machfs` read HFS; a small reader in TypeScript could do it in the page, so any Archive item
  opens in HC from its URL.

Then each stack opens in HC-Web first and in the emulated Mac with one click, and the screen angel
carries it between them ([above](#one-stack-moved-between-players-don-1-january-2027)).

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

## HyperLook on Noticias as HyperCard's authoring tool (Don, 1 January 2027)

Don plans to port HyperLook, from OpenWindows 3 on the emulated SPARCstation 2, to
[Noticias](https://github.com/noticias-ps/noticias), Duncan Mak's NeWS in TypeScript, so it runs
in the page with no emulator under it ([POSTSCRIPT-VIEWS.md](POSTSCRIPT-VIEWS.md)). From there it
can meet HyperCard both ways:

- **HyperCard into HyperLook.** HC reads the stack, and Noticias HyperLook imports its cards,
  backgrounds, buttons, fields and pictures as HyperLook objects.
- **HyperLook out to HyperCard.** Noticias renders PostScript graphics and animations as bitmaps a
  HyperCard stack can use: card pictures, icons, frames of an animation.
- **An authoring tool for stacks.** HyperLook in Noticias becomes a place to make HyperCard stacks
  that play on HC, or on a real or emulated Mac. It uses a subset of HyperLook: a set of objects
  meant to be rendered and mapped to HyperCard's (a card, a background, a button, a field, a
  picture), drawn in PostScript, exported as HyperCard's.
- **Scripts.** HyperLook's objects are scripted in PostScript, HyperCard's in HyperTalk. The export
  writes HyperTalk, generated with the help of an LLM from what the object does, and checked by
  running the stack in HC-Web and on the emulated Mac.

That makes "our own player and editor" a matter of joining what exists, HC for playing stacks and
HyperLook on Noticias for authoring them, more than of writing a new HyperCard.

## HyperSpace

The stacks as a CraftSpace collection, HyperSpace: [catalogs/hyperspace](../../catalogs/hyperspace/README.md).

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
