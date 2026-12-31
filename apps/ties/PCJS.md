# The IBM PC in the Machine Room

The Machine Room's IBM PC is an IBM PC AT with VGA, running on PCjs, Jeff Parsons's emulator of
the IBM PC family in JavaScript. It boots PC DOS 3.30 from hard disks built from the programs'
own files. The first program on it is HyperTIES, the hypertext system of Ben Shneiderman's lab at
the University of Maryland, as Cognetics Corporation sold it for the PC.

This document is for whoever works on the machine: what runs now, how it is built, and what comes
next, the three ways of reaching the PC with the browser's pointer.

## Credits

- **PCjs**, by Jeff Parsons, 2012–2026, MIT license. The emulator, PCx86 v2.32, unchanged, and
  the tools that build the disks, `pc.js` and DiskImage.

  https://www.pcjs.org/

  https://github.com/jeffpar/pcjs

- **IBM**: the PC AT BIOS (1985) and the VGA BIOS (1986), as PCjs keeps them, and PC DOS 3.30
  (1987).
- **Microsoft**: the mouse driver MOUSE.COM 6.24 (1988), from PCjs's diskette library. The 1988 HyperTIES browser finds the mouse through it; Mouse 2.50's and 5.00's drivers did not find PCjs's serial mouse.
- **HyperTIES**: Ben Shneiderman's Human-Computer Interaction Lab at the University of Maryland,
  from 1983, and Cognetics Corporation, founded by Charles Kreitzberg, which sold it. The corpus
  is the one Ben Shneiderman supplied.

  https://github.com/SimHacker/Hyperties

The same credits are in `static/pcjs/README.md`, in the page's "Jeff Parsons and PCjs" and
"HyperTIES on the IBM PC" panels, and in the line under the screen.

## How it runs

- **No XML or XSLT.** PCjs's own pages describe a machine in XML and turn it into the page's HTML
  with XSLT, which browsers are dropping. The HTML is one element per component with its settings
  in a `data-value` attribute, and PCx86 starts the components from those elements when the page
  loads. `src/lib/pcjs-machine.js` writes that HTML from a plain description instead.
- **A frame of its own.** `src/lib/machines/PcjsMachine.svelte` puts that document in a
  `srcdoc` frame, as the SqueakJS page does, so PCjs's globals and key handlers stay in it.
- **Disks from folders.** `packages/cabinet/scripts/pc-disks.sh` builds each hard disk with
  `pc.js`: PC DOS 3.30's system files, MOUSE.COM, an AUTOEXEC.BAT that starts the program, and
  the program's files, unchanged. `pc-packs-upload.sh` sends them to `/packs/pc/disks/` on the
  server. In dev, Vite serves them from `~/GroundUp/git/pc-packs`.
- **The keyboard.** PCjs reads keys from a clear textarea laid over the screen; a click on the
  screen gives it the keys.

## Disks rebuilt from their sources

Every disk is made by a script, never by hand, so any of them can be built again, checked, or
changed:

- **`packages/cabinet/scripts/pc-disks.sh`** builds the public disks. Each says where its files come
  from: the HyperTIES corpus, PCjs's diskette library (diskettes.pcjs.org and miscdisks.pcjs.org),
  or the Internet Archive, by URL. What it fetches is cached in `$PC_WORK` (`~/GroundUp/git/pc-packs`):
  `diskettes/` and `sources/`. `pc-packs-upload.sh` sends `disks/`, `floppies/` and `private/`.
- **`packages/cabinet/pc/INSTALLS.yml`** records, for a program that must run its own installer,
  its source with a sha1, its original floppy, and every key that answers the installer.
  **`scripts/pc-install.mjs`** replays it in the PC and keeps what the installer wrote, which
  `pc-disks.sh` then puts on the program's disk. SimCity's is the first.
- **Private disks** are built from scripts in the private DonHopkins repo, with the code that names
  them; they mount as D: by that code (`?private=`), and nothing about them is in a public repo.

## Quirks we hit, and what the tools should do about them

- **pc.js and DiskImage skip a folder with a ZIP of the same name beside it** (DiskLib's
  `checkArchive`: it takes the folder for the ZIP unpacked). `SIMBU\` beside `SIMBU.ZIP` vanished
  from the disk without a word. The build moves such ZIPs into a `ZIPS\` folder.
- **Some ZIPs are encrypted,** with the password in a TXT beside them. The build reads it from there
  at build time rather than copying it anywhere.
- **pc.js builds a 10 MB disk unless asked** (`--target`), and the size picks the AT's drive type
  from its table: 10 MB is type 1 (306 by 4), 20 MB type 13 (306 by 8), 30 MB type 3 (615 by 6). The
  page has to be told the same type, so each disk entry says it.
- **PC DOS 3.30's partitions stop at 32 MB.** A bigger disk needs MS-DOS 5.00 or later.
- **The AT boots from A: first.** A floppy left in A: stops the boot ("This diskette does not
  contain a copy of DOS"), so an installer's floppy goes in B:, made a 3.5-inch drive for a 720K disk.
- **Turbo Pascal 3 reads TURBO.MSG from the directory it was started in,** not its own; a TURBO.BAT
  in the root changes there first.
- **SimCity's INSTALL only installs from A: or B:** and writes a 5-byte SIMCITY.CFG; without it
  SimCity says "SimCity must be installed".
- **Microsoft's mouse drivers of 1984 and 1985 don't find PCjs's serial mouse;** MOUSE.COM 6.24 does.
- **PCjs's speaker is a tone generator,** a square wave at the timer's frequency, switched on and off.
  A program that makes sound by flipping the speaker bit thousands of times a second, as SimCity's
  IBM sound does even while nothing happens, comes out as a high screech. The page has a speaker
  switch (off for SimCity) that suspends the frame's audio; the real fix is emulating the speaker
  as a waveform of its bit's flips, which would suit PCjs as a pull request.
- **SimCity asks a copy protection question** from its Red Sheet: the NAME or population of the city
  at a page, row and column, drawn as three little squares with black quarters. A wrong answer
  brings disasters. SimCity's screen angel (src/lib/pcjs-angel.js) answers it by itself, as LCP's
  angel puts in the next floppy. Once a second it reads PCjs's canvas, which PCjs draws in 2D.
  It finds the white box with the red border, reads each square's quarters as a number, and looks
  the city up in the Red Sheet's 352 cities. Then it types the name or population into the PC with
  key events on PCjs's textarea, showing and saying what it does. When SimCity says
  "Congratulations, you passed." it presses Continue (Enter does it). The Red Sheet panel lists
  every city, with the one it answered marked. Colors on PCjs's canvas are VGA's, 0 to 252: the
  land is brown (168, 84, 0), as red as it is green, so red is told from brown by red over green.
- **DOS text needs CR and LF;** a file written with LF alone staircases down the screen.
- **PCjs's compiled build renames its fields,** so reading its disk from the page means finding the
  sectors by their shape: an array of cylinders of heads of `{ c, h, s, l, d }`.
- **The dev server reads the catalog when it starts;** a new room needs a restart to appear.
- **Chrome has dropped XSLT,** which PCjs's own pages use; the page writes the machine's HTML itself.

## Our own disk tools

All of that argues for tools of our own, in TypeScript, that run in node and in the browser and
work on disk images directly, so putting a program on a disk is copying its files:

- **Read and write FAT12 and FAT16,** on floppies and partitioned hard disks, in PCjs's JSON images
  and raw .img files: list a directory, read a file, write a file, make a directory, delete.
- **No surprises:** every file or folder it leaves out, it says, and why; ZIPs and folders of the
  same name both kept; DOS line endings where a text file needs them; 8.3 names made and reported.
- **Unpack archives** (ZIP, with its password; ARC; self-extracting EXEs where they can be) as part
  of a copy.
- **Diff two disks** by files, to see what an installer or a session changed: the same tool makes
  the snapshot overlays and reports what a snapshot holds.
- **In the browser,** the same code reads the running PC's disk, so a page can list what is on C:,
  let you drag a file in or out, and save a disk of your own.
- **The recipes stay** for installers that compute something, like SimCity's configuration.

## Which HyperTIES browsers use what

- **The 3.0 sneak preview** (1990), the first disk: the keyboard only, arrows and Enter.
- **The 1988 browsers** (the ACM disk, the AIDS disk): a touchscreen, a mouse or the keyboard.
  They ask "Touch the screen", "Click mouse button" or "Press any key". On *Hypertext on
  Hypertext*, with MOUSE.COM 6.24, it asks for the mouse: dragging moves the selector box, and a
  click follows the selected link.
- **The 1990–91 museum and HP guide browsers**: a right mouse button binding, and the MicroTouch
  touchscreen driver.

The mouse modes below are tested on the 1988 and 1990–91 disks.

## Three ways to reach the PC

The page offers all three, so people can try each and feel the difference.

### 1. The serial mouse, as it was

PCjs's Microsoft serial mouse on COM1. A serial mouse only reports how far it moved, so the PC
keeps its own idea of where the cursor is. With the pointer locked, the browser's motion goes
straight to it, as a real mouse's did. This is what runs now, with "Lock the pointer when the
screen is clicked" in the Mouse panel.

### 2. Mind meld: the cursor where the pointer is

The screen angel writes the pointer's position and buttons straight into the PC's memory, so the
PC's cursor sits under the browser's pointer with no lock and no drift. It is an example of what
a screen angel can do with direct access to an emulator's memory.

- **First, as a proof:** find where MOUSE.COM 6.24 keeps x, y and the buttons. The `INT 33h`
  vector at `0000:00CC` gives its segment; function 3, which returns them, gives the offsets. The
  angel writes them each frame.
- **Then, our own driver:** a small `INT 33h` driver of our own, in 8086 assembly, that reads x, y
  and the buttons from a fixed mailbox the page writes. It works for every program that uses the
  standard mouse calls, whatever driver it was written for. It is documented, and the Korz PC will
  use it too.
- Programs that read the serial port directly still need mode 1.

### 3. The touchscreen, with a hand on the glass

HyperTIES ran in museum kiosks on touchscreens. In 1988 Richard Potter, Linda Weldon and Ben
Shneiderman compared three ways a touchscreen can decide what was chosen: land-on (where the
finger first lands), first-contact (the first target the finger reaches), and take-off (where the
finger lifts, with a cursor drawn above the fingertip so the finger does not hide it). Take-off
was the most accurate. This mode lets people feel why, with a mouse.

- **The hand.** An opaque hand and wrist, drawn in SVG, reaching up from the bottom edge of the
  screen. Its fingertip follows the pointer, and it hides what a real finger would.
- **The strategies.** Land-on, first-contact and take-off, chosen in a pie menu. Take-off draws
  the offset selection cursor above the fingertip, and the choice happens on release.
- **The PC's side.** The touch reaches the PC as the program expects: the MicroTouch driver's
  input for the 1990–91 browsers, the mouse calls for the others.
- **Pie menus for the hand:**
  - Left hand or right hand.
  - Skin tones, a range of them.
  - Nail polish, and plain nails.
- **Later:** a fingernail designer, for patterns and colors of one's own.

## A library of PC software on one big disk

There is too much PC software for a disk per program. The plan, as on the SPARCstation: one big
disk with many programs installed, each in its own folder, read from the server only as the PC
touches it. Its writes are kept in this browser, beside the image, which never changes.

Two ways to get there:

- **A CD-ROM, with no change to PCjs.** PCjs already reads CD-ROM images on demand, by byte range
  (`DiskMenu.readImage` and `WebLib.getRange` in PCx86). The library goes on a big ISO as drive D:.
  C: stays a small hard disk with DOS, the CD-ROM driver and MSCDEX, and each program's writes. A
  program that writes into its own folder has that folder copied to C: first.
- **A big hard disk, read on demand.** PCjs v2 loads a whole hard disk into memory as JSON. Reading
  a raw image by range needs a small block device under PCjs's disk component, with the writes in
  an overlay. It is written as the Korz PC's disk, since that needs one too. It would be offered to
  Jeff Parsons as a pull request: PCjs is very active (a hundred commits in November and December
  2026), he answers pull requests within days, and he uses Claude himself.

## Saving your changes: the disk's writes in the snapshot

The disk images never change. What a program writes goes to an overlay, copy on write, and a
snapshot carries the overlay with the machine, so a document you wrote or a game you saved comes
back with it, and so does everyone else's starting point, untouched.

- **PCjs already keeps the writes.** Each sector remembers the part of it written since the disk
  loaded, and `Disk.save()` returns only those: the disk's path, checksum and geometry, then each
  changed sector's place and its changed words. `Disk.restore()` plays them back over a freshly
  loaded disk. PCjs's saved machine state includes them.
- **Two kinds of snapshot.**
  - **Bootable:** the disk's changes only, no machine state. Loading one boots a fresh PC on the
    changed disk. It is the cheapest there is, a few sectors, and it outlives new versions of PCjs,
    since there is no machine state to go stale. Your saved game or document is on the disk; you
    start the program again to get to it.
  - **Running:** the disk's changes and the machine's state (its memory, registers and devices),
    to come back exactly where you were, mid-game. Bigger, and tied to the PCjs version that made it.
  - **Either one boots.** A running snapshot can also be booted: its machine state is set aside and
    the PC starts fresh on its disk's changes, as from a bootable one. So a running snapshot made
    by an older PCjs, whose state no longer loads, still gives back everything it saved to disk.
- **A snapshot is small** either way: the disk's changes, never the disk. A program run for an
  hour writes a few sectors.
- **Kept in this browser,** under the disk's name and checksum, and saved as a file you can keep,
  share and load again, like the Machine Room's other snapshots. A snapshot made on one disk
  won't load over another: the checksum says which it was made on.
- **With the big library disk,** read on demand, the overlay holds whole sectors, in the browser's
  storage: a read checks the overlay first, then the server. Each sub-cartridge's own writes stay
  with it, so two programs on the same disk don't see each other's saved games unless you want
  them to.
- **Start over** forgets the overlay and goes back to the disk as it came.

## Sub-cartridges, one for each program

Each program on the library disk is a small file of its own:

- the folder it runs from and the command that starts it;
- a saved machine state, taken once the program is up, so it starts in a second (PCjs saves and
  restores a running machine's whole state);
- its own overlay of writes, so a saved game or document comes back ("Saving your changes", above);
- its screen angel.

## Screen angels, after TRIGGERS

Richard Potter's TRIGGERS, made in the same lab in the early 1990s, automated programs on the
Macintosh by reading the pixels on the screen to decide when to act. It is in Allen Cypher's book on
programming by demonstration, *Watch What I Do* (1993). Screen angels bring the idea back for every
machine here, as the Apple ][ angel does for Little Computer People. On the PC, each program's
angel can have:

- triggers that recognize what is on the screen, from the pixels or the text in video memory;
- pie menus for what can be done there, which press the program's own keys;
- an input driver suited to it: the mind-meld mouse, the touchscreen hand, or keys alone.

## A CAM-6 board in the PC

Tommaso Toffoli and Norman Margolus's CAM-6, from MIT, was a cellular automata machine on a card
for the IBM PC, driven from Forth and documented in their book *Cellular Automata Machines* (MIT
Press, 1987). Don's CAM6.js is a simulator of it, compatible with its rules. The PC can make it the
real thing: the board emulated on the PC's I/O ports, programmed by the original software.

- **The original software survives.** Don saved Toffoli and Margolus's Forth screens,
  "CAM 5.1 IBM-PC FORTH SOFTWARE 07/07/84", with the users' screens beside them:

  https://donhopkins.com/home/code/tomt-cam-forth-scr.txt

  https://donhopkins.com/home/code/tomt-users-forth-scr.txt

- **It runs on PC/FORTH 2.0,** Laboratory Microsystems' Forth, by Ray Duncan, which it extends. A
  copy of LMI's PC/FORTH+ 2.0 (March 1984) has been offered on WinWorld's forum; whether the CAM
  screens need PC/FORTH or PC/FORTH+ is to be checked.

  https://forum.winworldpc.com/discussion/11778/offer-lmi-pc-forth-2-0

- **The board's interface is in the screens.** An Intel 8255 at I/O ports 380h to 383h: PORTA (380h)
  carries the data, PORTB (381h) selects a region of the board (the bit planes at 10h plus the
  plane, the rule tables at 18h plus the table), PORTC (382h) has the board's ready bit (bit 7),
  and 383h is the 8255's control port, with a request, release and strobe handshake.
- **The emulated board** is a PCjs device on those four ports that speaks that handshake and keeps
  the planes and tables in CAM6.js, which runs the rules. The CAM-6 drove a monitor of its own, so
  its picture is drawn beside the PC's screen, as it was on a desk.
- **The book's rules,** typed into the original Forth as the book gives them, are the test: each
  should run as CAM6.js runs it now.

## Keyboard clicks

Optional, off by default: the sound of IBM's buckling-spring keyboards, the Model F that came with
the PC AT and the Model M that followed it, played as keys go down and come up. The sound is a
recording, of a real keyboard, that we make or that has a free license, credited with the rest.

## Next

1. Disks for the 1988 browsers (the ACM disk first) and the 1990–91 museum disk, with the mouse
   tested on each.
2. Mode 2, mind meld: the proof with MOUSE.COM, then our own driver.
3. Mode 3, the touchscreen hand, with its pie menus.
4. The screen angel for HyperTIES: what each screen is, the links on it, a pie menu to follow
   them.
5. Keyboard clicks.
6. The CAM-6 board, with the original CAM Forth on LMI's PC/FORTH.
7. The Korz PC, our own emulator, tested against PCjs on the same disks.
