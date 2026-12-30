# PCjs, as released

[PCjs](https://www.pcjs.org/) by Jeff Parsons: IBM PC, XT and AT emulation in JavaScript, from
the 8088 to the 80386, with MDA, CGA, EGA and VGA, floppy and hard disk controllers, serial ports
and the Microsoft serial mouse. Copyright © 2012–2026 Jeff Parsons, under the MIT license
([LICENSE.txt](LICENSE.txt)).

Source: https://github.com/jeffpar/pcjs

## What is here

- `pcx86.js`: PCx86 v2.32, the compiled build from `machines/pcx86/releases/2.32/`, unchanged,
  from commit 1327236 of 29 December 2026.
- `roms/ATBIOS-REV3.json5`: the IBM PC AT BIOS, revision 3 (15 November 1985), as PCjs keeps it
  (`machines/pcx86/ibm/5170/rom/bios/1985-11-15/`).
- `roms/IBM-VGA.json5`: the IBM VGA BIOS of 27 October 1986, as PCjs keeps it
  (`machines/pcx86/ibm/video/vga/1986-10-27/`).

The ROMs are IBM's, kept by PCjs for archival and demonstration, as its license notes.

## How the Machine Room runs it

The IBM PC page (`apps/ties/src/lib/machines/PcjsMachine.svelte`) runs PCx86 in a frame of its
own. PCjs's own pages turn an XML machine description into the page's HTML with XSLT; the Machine
Room writes that HTML directly instead, one element per component with its settings, and PCx86
starts the components from them when the frame loads. No XML or XSLT is used.

The disks are built from folders with PCjs's own tools, `tools/pc/pc.js` and
`tools/diskimage/diskimage.js` (`packages/cabinet/scripts/pc-disks.sh`), and served from
`/packs/pc/disks/`.

## The software on the disks

- IBM PC DOS 3.30 (1987), the system files `pc.js` puts on a disk it builds.
- Microsoft Mouse 2.50's serial driver, MOUSE.COM (1984), from PCjs's diskette library.
- HyperTIES, from the University of Maryland's Human-Computer Interaction Lab and Cognetics
  Corporation, from https://github.com/SimHacker/Hyperties.
