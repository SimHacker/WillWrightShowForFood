# Squeak in the Machine Room

A plan, December 2026: SqueakJS as a Machine Room cartridge, with snapshots of the Smalltalk systems
most worth sitting down at, from Smalltalk-72 to Squeak 6, and the panels and guides that go with
them. Nothing here is built yet.

## What SqueakJS is

[SqueakJS](https://github.com/codefrau/SqueakJS) is a virtual machine for Squeak Smalltalk written
in plain JavaScript by [Vanessa Freudenberg](../../characters/vanessa-freudenberg/README.md), first
announced on 20 December 2013, 1.0 on 20 December 2020, MIT licensed. It runs unmodified Squeak
images in any browser: Squeak from the 1996 release to 6.0, Etoys, Scratch, Cuis, Pharo, and
Croquet. It began after she saw Dan Ingalls's Smalltalk-72 emulator at the Hackers conference in
November 2013 ([squeak.js.org](https://squeak.js.org/)), and the Computer History Museum's
[Smalltalk Zoo](https://smalltalkzoo.computerhistory.org/), curated by Dan Ingalls, was built in
part with it. Her Smalltalk-78 VM, which revived the NoteTaker system with Dan from a rescued disk
pack, is based on it.

She made a bet on JavaScript: "do as little as necessary to leverage the enormous engineering
achievements in modern JS runtimes" ([the SqueakJS paper, memorial
edition](../../characters/vanessa-freudenberg/sources/Freudenberg-2014-SqueakJS-memorial-edition.pdf)).
Squeak objects are plain JavaScript objects, the host's garbage collector does the work, and the
JIT she sketched generates readable JavaScript for the browser's own JIT to compile, rather than a
WebAssembly VM ([her JIT notes](../../characters/vanessa-freudenberg/sources/jit-notes/jit.md)). The
Machine Room's emulators are built on the same bet: the PDP-7, PDP-10, Apple II and SPARCstation run
as JavaScript and TypeScript in the page, and Korz's machines generate JavaScript for the host to
compile ([KORZ-MACHINES.md](KORZ-MACHINES.md), "JavaScript, not Wasm, for now";
[ARCHITECTURE-AND-LINEAGE.md](ARCHITECTURE-AND-LINEAGE.md)).

## What to put on the shelf

Each an entry with its own snapshot, the system already running at the place worth starting from.

| System | Year | Runs in | Why |
|---|---|---|---|
| Smalltalk-72, on the Alto | 1972 | Dan Ingalls's Alto emulator (Smalltalk Zoo) | where it began: a 65k Alto memory image of the time |
| Smalltalk-72 Redux | 1972 | Dan's interpreter in Lively (Zoo) | the same language, fast enough to play with |
| Smalltalk-78, the NoteTaker | 1978 | Vanessa's Smalltalk-78 VM (Zoo) | the first modern Smalltalk, and the system Alan Kay used for his tribute to Ted Nelson at Intertwingled, Chapman University, 24 April 2014 |
| Smalltalk-80, Xerox and Apple releases | 1983 | the Zoo | the Smalltalk the world got |
| Squeak 1.13 | 1996 | SqueakJS | Squeak as Apple's team released it: Smalltalk-80 again, open |
| Squeak 2.8, 3.8, 3.9 | 2000 to 2008 | SqueakJS | Morphic and the demos of the Squeak years |
| Etoys | 2000s | SqueakJS | Alan Kay's environment for children, the One Laptop per Child years |
| Scratch 1.4 | 2009 | SqueakJS | MIT's Scratch as it was, written in Squeak |
| Croquet Jasmine | 2004 | SqueakJS | the 3D shared world, which Vanessa went on to co-found Croquet the company to rebuild |
| Squeak 6.0 | 2022 | SqueakJS | Squeak now |
| Cuis, Pharo 1.0 | 2010, 2023 | SqueakJS | the two other living lines of the family |

Squeak 4.5 and 5.0, the SpeechPlugin demo and the JavaScript bridge demo are on the SqueakJS
launcher too, for later.

## Snapshots

A Squeak image is already a snapshot: saving the image writes the whole object memory, and
loading it resumes where it was saved. So a Machine Room snapshot of a SqueakJS machine is the
image and changes files the image saves, with a small header, and putting one back loads that
image. SqueakJS keeps files in the browser's own database (IndexedDB) and a running image saves
there; the cartridge reads the saved files from there for the shelf, and writes them there to
restore. The Zoo's older systems (Smalltalk-72 on the Alto, Smalltalk-78) are not Squeak images,
and their snapshots depend on what their emulators can save: to find out.

## Panels and guides

- **Images**: the systems above, each with a line on what it is and who made it, opening it in
  the page.
- **Snapshots**: the shelf, as every machine has.
- **Files**: SqueakJS's file store (what the image's FileList sees), to bring files in and out:
  drop a file to put it there, click one to download it.
- **A Smalltalk history**: Alan Kay's and Dan Ingalls's HOPL papers (*The Early History of
  Smalltalk*, *The Evolution of Smalltalk from Smalltalk-72 through Squeak*), the Zoo, and the
  videos of the demos that used these systems.
- **About Vanessa Freudenberg**: SqueakJS, Etoys, Croquet and Multisynq, her bet on JavaScript and
  what it gave the Machine Room, linking [her page](../../characters/vanessa-freudenberg/README.md)
  and [its memorial](../../characters/vanessa-freudenberg/memorial.md). In memorial mode, as her page
  sets out: we describe her work in her own words and others', and never speak as her.
- **Guides**: one per kind of system (a first hour in Squeak and Morphic; Etoys; Scratch 1.4;
  Smalltalk-78 and Smalltalk-72), on how to get around (the world menu, browsers, halos,
  workspaces, do it and print it), and one on the mouse: Squeak's red, yellow and blue buttons
  and how this page gives them.
- **Input**: a layer for Squeak (the three buttons, Command and Alt keys), as the SPARCstation has.

## Doing it carefully

- **Names**: Vanessa Freudenberg, always; older citations carry another name, which we do not
  repeat ([the memorial edition](../../characters/vanessa-freudenberg/sources/README.md) explains).
- **Licenses**: SqueakJS is MIT. Squeak images since 2006 are MIT and Apache 2; Etoys is MIT; Croquet
  Jasmine is open source. Scratch 1.4's source is under MIT's Scratch Source Code License, which
  restricts the Scratch name and logo; the entry says what it is plainly. The Zoo's images
  (Smalltalk-72, -78, -80) have no license stated on the Zoo's pages, so they are loaded from the Zoo
  and credited to it, not copied, unless Dan Ingalls says otherwise.
- **Asking first**: Dan Ingalls for the Zoo's systems; Alan Kay for the tribute and the guides
  that use his work, through the single [permission and review](../../characters/alan-kay/permission-and-review.md)
  already prepared; Craig Latta, who carries SqueakJS on in Caffeine.
- **Upstream unchanged**: SqueakJS loaded as released, from its own repository, as Snap! is; what the
  Machine Room adds (the shelf, the file panel, the input layer) sits outside it.

## Open questions

- The Ted Nelson tribute: which Smalltalk-78 contents it used, and whether that image is the Zoo's.
- Whether the Zoo's Alto and Smalltalk-78 emulators can save and restore their state.
- Squeak 1.1, which SqueakJS ran in 2014 but its launcher no longer lists.
