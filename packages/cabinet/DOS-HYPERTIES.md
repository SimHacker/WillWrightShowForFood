# DOS HyperTIES in the cabinet

What the DOS releases of HyperTIES needed, which browser emulators can run them, which one to
integrate now, and what the first snapshot is. Surveyed 18 December 2026. The software and
databases are in the [Hyperties repository](https://github.com/SimHacker/Hyperties) (local
checkout `~/GroundUp/git/Hyperties`); Ben Shneiderman holds the Cognetics rights
([Hyperties README](https://github.com/SimHacker/Hyperties#provenance)).

## What is on disk here

| Release | Local folder (under `Hyperties/corpus/`) | Browser program | Disk image |
|---|---|---|---|
| ACM *Hypertext on Hypertext*, IBM PC, fall 1988 | `books-and-literature/CACM-Hypertext Conference issue July 1988/` | none in the folder; `cacm.bat` runs `browser /dm` | none, anywhere found |
| Computing-literature database (ACM) | `books-and-literature/ACM/` | `BROWSER.EXE`, "HyperTies (TM) 2.40 alpha b", © 1984–1988 Cognetics and University of Maryland, Microsoft C 1988 runtime | none |
| *Hypertext Hands-On!* (Shneiderman and Kearsley, Addison-Wesley 1989) | `books-and-literature/HHO-Hypertext on Hypertext book-1988/` (the folder name is wrong; it is the HHO book) | `browser.exe`, "1.0a HHO"; `setup.com` is a Turbo C 1988 MZ executable, "(c) 1989 Cognetics Corporation" | on archive.org, below |
| HyperTIES 3.0 tours, 1990–91 | `hyperties-demos/tour30/`, `tour7_91/`, `ht30tour/`, `ht30glos/` | `browser.exe`, Borland C++ 1991, © 1984–1990/91 Cognetics | none |

The *Hypertext on Hypertext* tree has its database (`index.tie`, `index.new`, `bigfile.tie`,
`bigraph.tie`, 307 `.fil` articles, 40 `.pcx` figures, `ties.sys`) but not its `browser.exe`.
The 2.40 alpha b `BROWSER.EXE` from the `ACM` folder, which reads the same file set, runs it
(tested below). Whether the shipped ACM disk carried exactly that build is not known.

`packages/cabinet/disks/pc/` holds only Mind Mirror. No HyperTIES or *Hypertext on Hypertext*
disk image exists in either repository.

### archive.org

- [`hypertext-hands-on`](https://archive.org/details/hypertext-hands-on): *Hypertext Hands-On!*,
  two 5.25" 360K disks as ImageDisk files
  ([`HYPTXT1.IMD`](https://archive.org/download/hypertext-hands-on/Hypertext%20Hands%20On%20Disk%20A%205_25in%20360k/HYPTXT1.IMD),
  `HYPTXT2.IMD`) and as extracted files, uploaded July 2026. Its `BROWSER.EXE` has the same MD5
  (`715d1136161daa2acb2ac9fecb2dee49`) as the local `browser.exe`, and `HELP.TXT` matches. The local
  `bigfile.tie` (206,205 bytes) differs from the disk's (206,223), so the local copy is a slightly
  different build of the database. The disk's `TIES.H1`–`H3` are the three colour sets `SETUP`
  writes to `TIES.SYS`; the local `ties.sys` is `TIES.H2`. Disk B has `COPYHHO.EXE`, which per the
  disk's `READ.ME` copies both disks onto one 3.5" disk.
- [`hypertexthandson00shne_0`](https://archive.org/details/hypertexthandson00shne_0): the printed
  book, lending library only.
- No item for *Hypertext on Hypertext* or for Cognetics' HyperTIES product was found by searching
  archive.org for hyperties, Cognetics, Shneiderman and the title. The
  [`hypertext`](https://archive.org/details/hypertext) item is a 1990 TV segment that covers
  Hyperties 3.0. The Cognetics Corporation that made Apple II educational software and *Amnesia*
  for Electronic Arts appears on archive.org; those items are not HyperTIES.

## What the DOS releases needed

**CPU.** Nothing found states a CPU. Both 1988 browsers use the 8086 `push bp; mov bp,sp`
prologue throughout (351 and 386 times) and no `leave`, which is what Microsoft C and Turbo C emit
for 8086/8088 targets. *Hypertext Hands-On!* supports running from one or two floppy drives
(`setup.com` strings), which fits an 8088 PC or XT. An 8088 PC/XT is the working assumption; it is
inferred, not documented.

**Memory.** *Hypertext Hands-On!*: "IBM-PC or compatible computer with at least 384K of memory"
([HCIL book page](https://www.cs.umd.edu/hcil/pubs/books/hypertext-hands-on.shtml)). Its `SETUP`
reads INT 12h and compares against 256 and 384 (disassembly of `setup.com`), printing "not
enough", "enough memory to run all functions except search", or "enough memory to run all
functions". So 256K browses without search, 384K browses with search. No expanded or extended
memory is used by the 1988 browsers (no EMS strings). The 3.0 browser (1990) can use EMS: it has
"Unable to read EMS!" among its error strings.

**DOS.** No source states a DOS version. Both runtimes run on DOS 2.x and later as far as is known;
not checked.

**Display.** Articles are 80×25 colour text with attribute colours set in `TIES.SYS`
(`TEXT-COLOR`, `HIGHLIGHT-COLOR`, `CURSOR-COLOR`, `SELECTION-COLOR`, as IBM attribute bytes). The
2.40 browser detects a monochrome adapter ("Computer has a monochrome adapter") and then cannot
show pictures; it has messages for pictures needing EGA, MCGA or VGA. Pictures are `.pcx`. The
*Hypertext on Hypertext* figures are CGA: 38 are 320×200 four-colour (mode 4), the cover is
640×200 two-colour (mode 6), and one (`bigger.pcx`) is 640×350 16-colour EGA. Jakob Nielsen's
[Hypertext '89 trip report](https://www.nngroup.com/articles/trip-report-hypertext-89/) says the
team "had chosen to use CGA as their graphics platform to ensure the universality of the
Hyperties version" and later added disclaimers where the printed figure was better. The HHO book
page: colour or monochrome monitor, "CGA, EGA, or VGA graphics adapter required to view graphics".
The Hyperties 2.3 Author's Guide (`Hyperties/reference/manuals/Hyperties User Manual.pdf`) lists
Monochrome, Hercules, CGA, EGA and VGA on its registration card, says the tour has CGA and EGA
graphics and no VGA, and that the cover needs EGA. The 3.0 browser loads CGA, EGA, Hercules, VGA
and Prism graphics drivers, MicroTouch and IBM InfoWindow touch drivers, and a Pioneer 4200
videodisc driver (strings in `tour30/browser.exe`).

**Input.** Keyboard by default: arrow keys move the selector, Enter follows, a letter jumps to a
link, PgUp/PgDn/Home/End page, Ctrl-I index, Ctrl-Q quit (the databases' `HELP.TXT`). Mouse is
switched on with `DEVICE = M` in `TIES.SYS` or the `/dm` switch (Author's Guide, chapter 9:
"You will need to make sure that the DRIVER program for your Mouse is loaded ... usually called
something like PCMOUSE or MOUSE"). So it is the INT 33h mouse driver interface. The *Hypertext on
Hypertext* `ties.sys` says `device = mouse` and its `cacm.bat` runs `browser /dm`. Touchscreen and
videodisc needed "a special version".

**Disks.** *Hypertext Hands-On!*: two 5.25" 360K disks (archive.org item; HCIL book page: "Two
5.25" floppy disk drives or one 5.25" floppy disk drive with a hard disk"), 768,000 bytes free
needed for a hard-disk install (`setup.com`). *Hypertext on Hypertext*: HCIL's
[Hyperties page](https://www.cs.umd.edu/projects/hcil/hyperties) describes a "Hyperties disk with
1Mbyte data and graphics"; the surviving tree is 1.43 MB. Its disk count and format are not
recorded anywhere found. Nielsen reports 307 nodes and 1,800 copies sold of the Hyperties version.
The Cognetics HyperTIES 2.3 product shipped on 360K, 1.2M, 720K or 1.44M disks to order (the
manual's registration card).

## Browser emulators

| | Language, size | License (from the repo) | CPU, video | Mouse | Save state | Disk loading | Node headless | Maintained |
|---|---|---|---|---|---|---|---|---|
| [js-dos](https://github.com/caiiiycuk/js-dos) 8.5.4 over [emulators](https://github.com/caiiiycuk/emulators) 8.5.3 | C++ DOSBox and DOSBox-X to WASM, TypeScript API. `wdosbox.wasm` 1.46 MB, `wdosbox-x.wasm` 8.0 MB | GPL-2.0 (`package.json` of both; no LICENSE file in js-dos; emulators' ADR-0003 says so) | DOSBox's CPU (not cycle exact); `machine=` cga, ega, hercules, pcjr, tandy, vgaonly, svga; DOSBox-X adds MDA, MCGA and more | DOSBox's built-in INT 33h driver, no `MOUSE.COM`; `sendMouseMotion`, `sendMouseButton` | DOSBox core: none. DOSBox-X: `sendBackendEvent({type:"wc-trigger-event", event:"hand_savestate"})` and `hand_loadstate`; bytes not returned by the API | `.jsdos` bundle (a zip with `.jsdos/dosbox.conf`); `fsWriteFile`, `fsReadFile`; `persist()` returns changed files | yes: `dosboxNode`, `dosboxXNode`; `onFrame` gives RGBA, `screenshot()` | active, pushed 24 Nov 2026 |
| [em-dosbox](https://github.com/dreamlayers/em-dosbox) | DOSBox SVN via Emscripten | GPL-2.0 | DOSBox | built-in INT 33h | none | Emscripten FS, packager | not a target | last push Jan 2023; behind the Internet Archive's [Emularity](https://github.com/db48x/emularity) (GPL-3.0, last push Mar 2024) |
| [v86](https://github.com/copy/v86) 0.5.494 | JS plus Rust to WASM, x86 JIT. `v86.wasm` 1.99 MB, `libv86.mjs` 360 KB, plus SeaBIOS/VGABIOS and a DOS image | BSD-2-Clause (floppy code MIT, from QEMU) | Pentium-class with JIT; a generic VGA with SVGA and Bochs VBE; CGA and EGA modes come through the VGA | PS/2 mouse, so the guest needs a DOS driver (FreeDOS `CTMOUSE`); bus events `mouse-delta`, `mouse-click`, `mouse-absolute` | `save_state()` returns an `ArrayBuffer`, `restore_state(buf)`; zstd-compressed; works in Node ([`examples/nodejs_state.js`](https://github.com/copy/v86/blob/master/examples/nodejs_state.js)) | `fda`/`fdb`/`hda` image URLs or buffers, `set_fda` at run time, `create_file`/`read_file` on 9p | yes; the Node screen adapter keeps text only, graphics need our own adapter | active, pushed 27 Nov 2026; no AI-written PRs accepted |
| [PCjs](https://github.com/jeffpar/pcjs) (Jeff Parsons) | plain JS; `pcx86.js` 2.32 is 551 KB | MIT (`LICENSE.txt`, archived software excluded) | 8088, 80286, 80386 with cycle counts; named IBM and Compaq models with their ROMs (5150, 5160, 5170, Deskpro) and IBM MDA, CGA, EGA, VGA | serial, bus and InPort mice; the guest loads a Microsoft mouse driver | machine state as JSON; `resume` options and predefined `state` files open a machine already running | machine XML/JSON names diskettes from its library; [`pc.js`](https://www.pcjs.org/tools/pc/) builds a hard disk from a local folder | `pc.js` runs headless with TTY output; no pixels | active, pushed 18 Dec 2026 |
| [MartyPC](https://github.com/dbalsom/martypc) | Rust, has a [web build](https://martypc.net) | MIT | cycle-accurate 8088 (tested against a real chip), NEC V20; CGA (with composite), MDA, Hercules, EGA cycle- or character-clocked; VGA in progress | Microsoft serial mouse | not in the README | config files | not documented | active, pushed Oct 2026 |
| [PCem-WebAssembly](https://github.com/va3jfl/PCem-WebAssembly) | C, Emscripten, headless core | GPL-2.0 | PCem's machines | PCem's | PCem has none | PCem config | no | third-party, 19 stars |
| 86Box | C | GPL-2.0 ([86Box/86Box](https://github.com/86Box/86Box)) | many period machines and cards | yes | no | | | no official web build; one week-old third-party port ([Retro486](https://github.com/Indr1d-C0ld/Retro486)) |
| [Boxedwine](https://github.com/danoon2/Boxedwine) | C++ | GPL-2.0 | runs Win32 programs through Wine | | | | | not relevant: it is for Windows programs, not DOS |

## Tested: both databases run in js-dos under Node

In a scratch directory, `npm install emulators@8.5.3`, a zip with this `.jsdos/dosbox.conf` and the
database folder, and `emulators.dosboxNode(bundle)`:

```ini
[dosbox]
machine=cga
memsize=1
[cpu]
cycles=fixed 3000
[autoexec]
mount c .
c:
cd CACM
browser /dm
```

- *Hypertext Hands-On!* (local files, `browser /dm`): after 12 s the frame was 320×200, the CGA
  four-colour title page with "? for instruct. Click mouse to start".
- *Hypertext on Hypertext* (the CACM tree plus the `ACM` folder's 2.40 alpha b `BROWSER.EXE`): the
  640×200 cover ("Hyperties™ © Cognetics Corporation and the University of Maryland ... ACM order
  number 217880"); after `sendMouseMotion(0.5, 0.5)` and a left click from the API, the
  "Introduction" article in 80×25 colour text with its links highlighted in cyan and the NEXT PAGE
  and EXTRA commands. DOSBox reported 640×400 (each scan line doubled).
- DOSBox-X in Node accepted `hand_savestate` without error, but no new file appeared in `fsTree()`,
  so where the state goes and how to read it out is not established.

Nothing else was needed: no DOS image, no mouse driver, no install step.

## Which to integrate now

Requirements: snapshots, our own input layer, reading pixels, headless Node for recipe-built
snapshots, period display.

- **js-dos** boots the software today with no DOS and no driver to supply, reads pixels and takes
  input from code in Node and the page, and is maintained. Its gap is snapshots: the DOSBox core has
  none, and the DOSBox-X core's save state is a hotkey event with no bytes returned. Its display is
  DOSBox's CGA (correct modes, palette and 8×8 font, not the CGA's timing or snow). GPL-2.0 is fine
  for a separately loaded module in an MIT page, as long as the WASM and its source offer travel
  together.
- **v86** is the one with a real snapshot API: `save_state()` gives bytes and `restore_state()` takes
  them back, in Node and the page, under BSD-2. It needs a DOS boot disk (FreeDOS, GPL, freely
  distributable), `CTMOUSE`, and a small screen adapter of our own for pixels in Node. Its display is
  a VGA: CGA modes look right in colour but text uses the VGA's 9×16 font, not the CGA's 8×8. That
  can be fixed by drawing text mode ourselves from the character and attribute cells it reports.
  Its snapshots, like MAME's, are tied to the build; our snapshot records must pin the v86 version.
- **PCjs** has the period machines (an IBM 5160 with CGA) and JSON state, under MIT, but it is a
  page framework built around its own XML machines and DOM controls, its Node mode prints TTY output
  only, and the guest needs a Microsoft mouse driver. Harder to drop in as one more machine.
- **MartyPC** is the most exact 8088 and CGA, MIT, with a web build, but no documented embedding
  API or save states.

**Now: v86**, because snapshots and Node are the two requirements the others do not meet, and the
license is the easiest. Use **js-dos** in parallel as the check that a database runs at all (it
needs nothing), which is how both databases were tested above. If v86 with FreeDOS fails to run
the 1988 browsers, js-dos with DOSBox-X is the fallback, accepting slower snapshot work.

**Reference for our own TypeScript PC later: PCjs** for structure (JS components per chip,
per-model ROMs and video, JSON state, all MIT), with **MartyPC** as the reference for 8088 timing
and CGA/EGA behaviour (MIT, hardware-validated). Our machine needs only an 8088, 8259, 8253, 8255,
keyboard, a floppy or a host-folder drive, CGA/EGA and an INT 33h mouse; DOSBox shows that
emulating the INT 33h driver in the machine itself, as we do for other devices, removes the
driver step.

## To do: PCjs, and every HyperTIES on disk images

Don, 27 December 2026: integrate PCjs, and put *Hypertext on Hypertext* and every other version of
HyperTIES we can find on disk images, each as a snapshot. This settles the choice above in favor of
PCjs, for its period machines (the IBM 5160 with CGA), its JSON machine state and its MIT license;
the v86 reasoning is kept here for comparison. Don: "eventually we will write our own Korz x86 and
other emulators but now we can wrap existing ones": PCjs is wrapped as it is, and our own x86 in
Korz comes later.

- **The machine**: PCjs's `pcx86.js` as a Machine Room machine like the others, its state saved
  and restored as our snapshots, input from our input layer, its screen read for pictures. Its Node
  mode prints TTY output only, so recipe-built snapshots need its video read another way (an open
  question, listed below).
- **The disks**: [`pc.js`](https://www.pcjs.org/tools/pc/) builds a hard disk image from a folder,
  so each release's folder in the Hyperties repository becomes a disk; the *Hypertext Hands-On!*
  floppies come from archive.org's ImageDisk files.
- **The versions**, each a snapshot at its first screen: *Hypertext on Hypertext* (ACM, 1988, with
  the 2.40 alpha b browser); the ACM computing-literature database (2.40 alpha b); *Hypertext
  Hands-On!* (1989, browser 1.0a HHO); the HyperTIES 3.0 tours (1990–91: `tour30`, `tour7_91`,
  `ht30tour`, `ht30glos`); and any other version that turns up, on archive.org or elsewhere.

## Recommendation and steps

It is close to a no-brainer: the software and both databases are here, Ben holds the rights, and
both run unmodified in a browser emulator today. The work is plumbing, not research.

**First snapshot:** *Hypertext on Hypertext* on its Introduction article (the screen above), CGA,
mouse on, taken from a recipe that boots, runs `browser /dm`, waits for the cover and clicks.
*Hypertext Hands-On!* at its title page is the second, built the same way from the archive.org disk
files, whose provenance is clearer.

1. Add `packages/cabinet/disks/pc/hyperties/` with a `DISKS.yml` naming the archive.org HHO images
   by URL and SHA-1, and the HoH and HHO folders by path in the Hyperties repo. Build a FAT12
   floppy or hard-disk image from each folder in TypeScript (there is already disk code for the
   Apple; a FAT writer is small). Note in the manifest that the HoH browser is the `ACM` folder's
   2.40 alpha b.
2. Vendor v86 (`build/libv86.mjs`, `build/v86.wasm`, SeaBIOS, VGABIOS) and a FreeDOS floppy with
   `CTMOUSE`, pinned by version, the way microM8 is pinned (`src/microm8/`).
3. Write `src/pc/v86.ts` with the shape of `src/microm8/microm8.ts`: start, insert disk, key and
   text, mouse delta and buttons from our input layer, `frame()` into RGBA (a screen adapter that
   keeps the graphics buffer, and text mode drawn by us with the IBM CGA 8×8 font), `saveState()`,
   `restoreState()`, and `node.ts` for Node.
4. A recipe script (like the Apple's) boots FreeDOS, runs `browser /dm` from the HoH disk, waits for
   the cover text, clicks, waits for "INTRODUCTION", and writes the snapshot plus a PNG.
5. Put the machine on a page beside the others; restore the snapshot on load.
6. Keep the js-dos test as a smoke test in CI (both databases reach their first screen).

## Not verified

- The CPU minimum (8088) is inferred from the code generation, not documented.
- The DOS version minimum is not documented anywhere found.
- The disk count and format of the ACM *Hypertext on Hypertext* release, and whether it shipped the
  2.40 alpha b browser.
- How a DOSBox-X save state is read out of js-dos.
- That v86 with FreeDOS runs these browsers; only js-dos was tested.
- MartyPC save states and embedding API; PCjs pixel access from Node, which recipe-built PCjs
  snapshots need.
- The ACM Digital Library pages ([10.1145/74224.74255](https://doi.org/10.1145/74224.74255),
  [10.1145/51120](https://dl.acm.org/doi/book/10.1145/51120)) refuse automated requests and were
  not read here; they are cited from the Hyperties repository.
