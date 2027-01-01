# Reading and writing everything ourselves

A principle of the Machine Room (Don, 1 January 2027), and where it stands.

## The principle

Every machine in the room comes with TypeScript libraries that read and write its file systems
and its file formats, running in the browser beside the emulator, so the screen angels, the
importers and the exporters can use them live: open a running machine's disk, take a file out,
put one in, convert it, carry it to another machine. The same libraries run under Node for the
pipeline scripts.

And not only on disk: the room reads live memory too. It can find the structures in a running
machine's memory and show them for what they are: a PDP-7's pixie rings, a PDP-10's MacLisp cons
cells, the PostScript objects inside a running NeWS server, a HyperCard stack as HyperCard holds it.

This is a constitutional obligation, in the sense of
[the manifesto](MANIFESTO.md): being able to read and write anything ourselves. Until a format has
its own library here, off-the-shelf tools are fine for getting the work done (Python's `machfs`,
`unar`, `mtools`), and each one used says so. The libraries are written from other people's work,
with their authors credited in the code, the docs and the running page: ported or rewritten from existing readers, checked against them
on the same files.

## What the room reads and writes now

| Machine | File system or format | Where |
|---|---|---|
| Apple ][ | DOS 3.3, ProDOS, Apple Pascal, one interface over all three | `src/apple2/dos33.ts`, `prodos.ts`, `pascal.ts`, `src/tools/volume.ts` |
| Commodore 64 | The 1541's `.d64` images | `src/c64/d64.ts`, through the same `Volume` interface |
| SPARCstation | SunOS 4's UFS, read and write, from the Mac, machine stopped | [packages/sunos-ufs](../sunos-ufs/) |
| PDP-10 | ITS's jobs, symbols and display; MacLisp's and MDL's objects in memory | `src/ka10/its-jobs.ts`, `its-symbols.ts`, `maclisp.ts`, `mdl.ts` |
| PDP-7 | PIXIE's ring structures, imported and exported every way they travel: photographed from the 18-bit core memory of the running machine, and relocated; the Titan link's wire format, the blocklet transfer with its stream heading, as words or 3 bytes a word; ring images as JSON or YAML; any graph document built into rings and read back out of them, as JSON or YAML, saved into an existing file without losing what the reader doesn't know; the outline of a ring structure as YAML; and adventure maps and the PSIBER paper's dictionary networks, from their PostScript sources and written back byte for byte. The same rings from Forth: the 1972 RSPPIX linked into Mitch Bradley's PDP-7 Forth, each routine a Forth word, and the RINGS panel's 3D and outline views reading the live structure the same way in Forth and in SYMELEC ([PDP7-FORTH.md](reference/PDP7-FORTH.md#in-the-cabinet-full-names-create-does-and-pixie-rings), [FORTH-RINGS.md](FORTH-RINGS.md)) | [packages/pixie](../pixie/): `image.ts` (core and the wire), `scene.ts` (`readRings`, whatever you have), `graph.ts` and `graph-ring.ts` (graphs, JSON, YAML, rings), `outline-yaml.ts`, `advent-ring.ts`, `psiber.ts`; Forth: `tapes/pdp7forth/pixie.s`, `pixie.fs`; viewers: `apps/ties/src/lib/RingView.svelte`, `ring-outline.svelte.js` |

## What it needs

| Format | What for | Whose work to start from |
|---|---|---|
| HFS and MFS volumes, with resource forks | Mac disk images: the Archive's HyperCard items, the emulated Mac's own disks | Elliot Nunn's `machfs` (Python), Robert Leslie's `hfsutils` and `libhfs` (C) |
| MacBinary, BinHex, AppleSingle and AppleDouble | a Mac file with its forks in one file | the specifications; HC's own MacBinary reader (`hc_origine.c`, Patricia Benedetto) |
| StuffIt `.sit` | the Archive's stacks in archives | The Unarchiver's XADMaster (Dag Ågren), and `unar` |
| Resource forks | icons, sounds, XCMDs, pictures, fonts in Mac files | Apple's *Inside Macintosh*; `machfs`'s resource reader |
| HyperCard stacks, 1.x and 2.x | the stacks themselves, cards, parts, scripts, pictures | HC's stack reader (Patricia Benedetto, MIT), and the stack format notes of the HyperCard community |
| FAT12 and FAT16 | the PC's disks (PCjs) | `mtools`; PCjs's own disk code (Jeff Parsons) |
| ISO 9660, with Rock Ridge and HFS hybrids | CD-ROMs for every machine | the standard; `hdiutil` and `xorriso` to check against |
| ITS DUMP tapes, SIMH tape images | the PDP-10's files | Lars Brinkhoff's ITS tools |
| NeWS server memory | PostScript objects, dictionaries, canvases, processes, live | the NeWS server source's object layout, with PSIBER as the model of what to show |

## The order

1. HFS with resource forks and MacBinary, for HyperSpace: the Archive's stacks opened in the
   browser straight from their disk images, and the emulated Mac's disks read live.
2. StuffIt, then the HyperCard stack format itself, so a stack's cards, scripts and pictures can be
   shown and searched without a player.
3. FAT, for the PC's disks.
4. Live memory views: NeWS objects on the SPARCstation, MacLisp cons cells on the PDP-10, beside
   the pixie rings the PDP-7 has.
