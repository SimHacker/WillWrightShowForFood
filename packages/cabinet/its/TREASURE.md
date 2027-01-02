# Pimping out ITS: what to install on the packs, and what else to bring in

Don, 2 January 2027: gather everything worth putting on the Machine Room's ITS, then rename the
machine MR and rebuild the packs with it. This is the gathering. Almost all of it comes from Lars
Brinkhoff and the PDP-10 project on GitHub, whose work the Machine Room's ITS already stands on.

## Where our packs stand

The packs are PDP-10/its's build for the KA10 (`make EMULATOR=pdp10-ka`), machine name KA. The
build puts the directories its Makefile lists (SRC, DOC, BIN, about 580 names) on the sources tape,
from the ITS repository's `src/`, `doc/` and `bin/`. What isn't listed, or is only partly in the
repository, isn't on our packs.

A find on the way: `src/a2deh/adv.logo` is in the ITS repository, a Logo adventure under Don's
own username, and it's on our packs.

## From PDP-10/its-vault

[PDP-10/its-vault](https://github.com/PDP-10/its-vault) holds ITS files in 273 directories, many
more than the build installs. Measured 2 January 2027 from the repository's tree:

**126 directories that aren't on our packs at all.** The biggest and best:

| Directory | Files | What it is |
| --- | --- | --- |
| `lispm`, `lispm1`, `lispm2`, `lmwin`, `lmwind`, `lmfont`, `lmunet`, `lmdemo`, `lmxbus`, `lmgrey`, `nzwei` | about 800 | the MIT Lisp Machine's sources, window system, fonts and ZWEI editor, as they sat on ITS |
| `cadr`, `cadr1`, `cadrtv`, `cadrmw`, `cadrdc`, `cadrio`, `cadrm`, `cadrpt`, `lcadr` | about 600 | the CADR Lisp Machine's microcode, diagnostics and hardware files |
| `pub` | 135 | PUB, the document compiler, and documents in it |
| `maps`, `maps2`, `maps3` | 129 | maps |
| `muddle` | 64 | MDL, Muddle, the language Zork is written in: its sources (`agc`, `arith`, `atomhk`, the compiler) |
| `lchess` | 36 | the Lisp Machine chess program |
| `tenex`, `ten11`, `ten11n` | 127 | TENEX and PDP-10 to PDP-11 interface files |
| `woods` | 21 | William Woods's Augmented Transition Network parser (`+atn`, `+parse`, `+sem`, `+dict`, `ts.woods`), from the line of his LUNAR system |
| `grammar`, `gramar` | 15 | a grammar and parser |
| `humor1` | 5 | more HUMOR |
| `backup`, `_tape0`, `_tape1`, `_tape_` | 37 | tape and backup files |
| people's own | many | `gjs1` (Sussman), `moon2`, `bkph1`, `gsb1`, `mly`, `rwg1`, `jinx`, and more |

**Directories we have, but with far fewer files than the vault:**

| Directory | Vault | Ours | What it adds |
| --- | --- | --- | --- |
| `manual` | 514 | 1 | the manuals |
| `teach` | 259 | 50 | the tutorials |
| `humor` | 173 | 7 | HUMOR, including `TS FTP` (`humor/ts.ftp`) |
| `syseng` | 247 | 88 | system programs' sources |
| `system` | 220 | 55 | ITS's own sources, older versions |
| `emacs`, `emacs1` | 369 | 92 | EMACS and its libraries |
| `macsym`, `maxdoc` | 194 | 16 | MACSYMA and its documentation |
| `moon` | 114 | 10 | David Moon's files |
| `lmdoc`, `lmman`, `lmio`, `lmio1`, `lmcons` | 459 | 12 | Lisp Machine documentation and I/O |
| `info` | 105 | 77 | INFO documentation |
| `shrdlu` | 63 | 36 | Terry Winograd's SHRDLU |
| `chaos` | 75 | 1 | Chaosnet |

Adding these is a matter of listing the directories in the build's DOC (or SRC) list, with the
vault's files copied into the ITS repository's tree where the build reads them, then rebuilding.
Files are kept as they are; where a file is on both, the repository's is kept.

## From Lars's own repositories

For the packs, as directories on ITS:

- **[its-archives](https://github.com/larsbrinkhoff/its-archives):** the BUG-ITS, ITS-LOVERS and
  ITS-HACKERS mailing lists, and the AI Lab, LCS and DMCG memos. The mailing lists belong on ITS
  itself, as the lab read them.
- **[scheme-files](https://github.com/larsbrinkhoff/scheme-files)** and
  **[scheme-chip-files](https://github.com/larsbrinkhoff/scheme-chip-files):** the original PDP-10
  files for Scheme, and the Scheme chip's, with Steele's and Sussman's notes.
- **[mit-logo-and-sits-raw-files](https://github.com/larsbrinkhoff/mit-logo-and-sits-raw-files):**
  the Logo group's files and SITS, the Small ITS for the PDP-11.
- **[tt2500-raw-data](https://github.com/larsbrinkhoff/tt2500-raw-data):** Minsky's TT2500 computer's
  files.
- **[imlac-software](https://github.com/larsbrinkhoff/imlac-software):** software for the Imlac
  PDS-1, the display many ITS users sat at.

For the Machine Room beside ITS:

- **[aifilms](https://github.com/larsbrinkhoff/aifilms):** the AI Lab's films, 1.7 GB: for the
  rooms, the way the PIXIE films are.
- **[philippe-brou-ai-lab-photos](https://github.com/larsbrinkhoff/philippe-brou-ai-lab-photos)**
  and **[pdp6-timeline](https://github.com/larsbrinkhoff/pdp6-timeline):** photographs of the lab
  and its PDP-6, for a CraftSpace.
- **[its-interviews](https://github.com/larsbrinkhoff/its-interviews)** and
  **[its-presentation](https://github.com/larsbrinkhoff/its-presentation):** notes from interviews
  about ITS, and his talk about it.
- **[ooits](https://github.com/larsbrinkhoff/ooits):** ITS of 1971 to 1973, resurrected: an older
  ITS to run beside this one.
- **[gratuity](https://github.com/larsbrinkhoff/gratuity)** (an ARPANET TIP emulator),
  **[arpanet-map](https://github.com/larsbrinkhoff/arpanet-map)** (the ARPANET's topology),
  **[impcode-mirror](https://github.com/larsbrinkhoff/impcode-mirror)** (the IMP's code) and
  **[linux-ncp](https://github.com/larsbrinkhoff/linux-ncp):** the pieces of HackSpace's route from
  a BBS through a TIP onto the ARPANET ([HackSpace](../../../catalogs/hackspace/README.md),
  [TINY-ARPA.md](../TINY-ARPA.md)).
- **[emacs-history](https://github.com/larsbrinkhoff/emacs-history):** historical Emacs software,
  for the Emacs rooms.
- **[abermud](https://github.com/larsbrinkhoff/abermud):** AberMUD, the next MUD after Essex, for
  the MUDs beside Essex MUD, TinyMUD and LambdaMOO.
- **[ai-memo-reprints](https://github.com/larsbrinkhoff/ai-memo-reprints):** AI memos freshly
  typeset, for the Reading Room and the rooms that cite them.
- **[terminal-simulator](https://github.com/larsbrinkhoff/terminal-simulator)**,
  **[vt52-simulator](https://github.com/larsbrinkhoff/vt52-simulator)**,
  **[crt-simulation](https://github.com/larsbrinkhoff/crt-simulation)** and
  **[xgp-emulator-versus-photos](https://github.com/larsbrinkhoff/xgp-emulator-versus-photos):** the
  terminals and the XGP printer, simulated down to the hardware and the phosphor.
- **[dtss-backup](https://github.com/larsbrinkhoff/dtss-backup):** Dartmouth's time-sharing system
  and BASIC, another machine for the room.

## The rename: MR

The build names the machine from `MCHN`, KA by default for the KA10, with a directory of its own
under `build/mchn/` (BC, DB, HX, KA, KL, PT and TT are there). Some sources have sections per
machine (`MCONDX` in `SYSTEM;TTYTYP`; `IFE MCOND` in DUMP). MR means a `build/mchn/MR` made from
KA's, MR added where KA's sections are, a rebuild, and then every snapshot and warm file remade and
uploaded. AI, the lab's own KA10, is in the sources too, but building as AI brings in AI's hardware,
which our emulator doesn't have.

## What fits: the limits

The packs are four RP03s, about 10,000 blocks of 1,024 words each. On 2 January 2027 `:LISTF`
showed 2,845 blocks free across the four: about 2.9 million words, or 14 MB of text at five
characters a word. That is the first limit, and it is already tight.

The page reads a pack in 32 KB chunks with HTTP Range requests, so a bigger disk costs a visitor
nothing until a file on it is opened. ITS's RP10 controller takes eight drives (DPA0 to DPA7), and
the build marks each pack in `mark_packs` (`build/mchn/KA/mchn.tcl`). Two more packs for MR would
add about 20,000 blocks, near 100 MB of text: room for everything below.

The sizes here are the files' bytes in the vault and in Lars's repositories, close to what they
take on ITS as text.

## SHRDLU runs

SHRDLU was on our packs all along: the ITS build compiles the reconstruction by EJS and dumps
`SHRDLU;TS SHRDLU`. It now has its room, [PDP-10 SHRDLU](../machine-room/03-applications/shrdlu/ROOM.yml),
started from the DDT snapshot. Of the 1971 dialogue, PICK UP A BIG RED BLOCK, WHAT DOES THE BOX
CONTAIN, HOW MANY BLOCKS ARE NOT IN THE BOX, STACK UP TWO PYRAMIDS and WHICH CUBE IS SITTING ON THE
TABLE all answer.

Sentences that refer back, like THE ONE YOU ARE HOLDING, stop at a Lisp break in DOBACKREF, and GO
carries on. The vault has 63 SHRDLU files to our 36. The 27 missing ones (1.4 MB) may hold what
DOBACKREF needs. `SHRDLU;DEMO FLICK` is the 1971 dialogue as a film for the DEC 340 display, which
the KA10 page could draw one day.

## The first set, on the packs as they are (about 13 MB)

| What | Size | Why |
| --- | --- | --- |
| Mailing lists from its-archives: ITS-LOVERS, BUG-ITS (`its.bugs`, `obugs0` to `2`), ITS-HACKERS (unpacked), KS-ITS, BUG-MIDAS, BUG-DDT | about 5 MB | the lab's own mail, put back in the MAIL files of the lists' regulars, who received it; anyone on ITS can read them, as anyone could then |
| HUMOR and HUMOR1, all 178 files, `TS FTP` among them | 1.5 MB | the lab's jokes, and the hoaxes that ran |
| SHRDLU's 27 missing files | 1.4 MB | the whole of Winograd's directory, and maybe the fix for DOBACKREF |
| MUDDLE | 1.6 MB | the language Zork is written in |
| WOODS | 1.1 MB | William Woods's ATN parser, the line of LUNAR |
| Steele's and Sussman's notes on the Scheme chip | 7 KB | for the tribute to Lynn Conway |

## The second set, with two more packs (about 75 MB)

| What | Size | Why |
| --- | --- | --- |
| Scheme: the latest of each of the 269 files in scheme-files | 14 MB | Scheme as Sussman and Steele wrote it, on the machine it was written on |
| The Scheme chip's text files (sources, layout, notes), leaving out 5.5 MB of dumps | 9.6 MB | Scheme-78 and Scheme-79 as they were designed |
| MANUAL, the full 514 | 19 MB | the manuals |
| TEACH, the full 259 | 3.6 MB | the tutorials, for the rooms' visitors |
| EMACS and EMACS1 | 9.6 MB | EMACS's libraries, for the Emacs rooms |
| INFO | 4.7 MB | all of INFO |
| MACSYM and MAXDOC | 4.4 MB | MACSYMA's documentation beside the one that runs |
| LMMAN and LMDOC | 4.5 MB | the Lisp Machine manual and notes, the documents without the machine |
| MOON, CHAOS | 5.4 MB | David Moon's files; Chaosnet |

## Left out

Left out on purpose, as heavy and not much to read: the Lisp Machine and CADR sources and
microcode (about 1,400 files), ITS's own older SYSTEM and SYSENG versions (30 MB), the MAPS, the
backup and tape directories, TENEX and DECtape files, and the per-user directories beyond the
ones whose mail goes back in.

## Beside ITS, on our own volume

The VM's data disk has 60 GB free. These go there, served with the Machine Room, not on ITS:

- The AI Lab films (1.7 GB, [aifilms](https://github.com/larsbrinkhoff/aifilms)), played in the
  rooms as the PIXIE films are.
- The memos and reports in its-archives (605 MB of PDFs) and the memo reprints (88 MB), for the
  Reading Room and the rooms that cite them.
- The lab's photographs: its-archives (67 MB), Philippe Brou's (47 MB) and the PDP-6 timeline, as a
  CraftSpace.
- The Scheme chip's publications (34 MB) and photographs (23 MB), for the tribute to Lynn Conway.

## A tribute to Lynn Conway

[Lynn Conway](https://en.wikipedia.org/wiki/Lynn_Conway) taught the VLSI design course at MIT in
1978, from the method she wrote with Carver Mead. Guy Steele designed the first Scheme chip in that
course; Gerald Sussman's group built Scheme-79 after it. The chip files, the notes and the
publications make a room in her honor ([lynn-conway](../../../characters/lynn-conway/)).

## Built, 2 January 2027

MR is built and on the page. The ITS side is four small changes on the `mr` branch of a PDP-10/its
checkout, each a copy of KA's with MR's name:
- an `IFE MCOND MR` section in `build/pdp10-ka/config.202`, with `NQS==8`;
- `build/mchn/MR/`, with drives 4 to 7 attached and marked;
- MR's sections in SALV (`LASTPK==7`), DUMP and `SYSTEM;TTYTYP`;
- `SALV==:110*2000` in ITS itself, as for KA.

NAME finds its machine in TTYTYP by the comment `;;; MR`, so that line carries nothing after the
name. [`its-mr-stage.py`](../scripts/its-mr-stage.py) adds 2,699 files in 70 directories and
leaves out 26 MACSYMA FASL files that itstar can't pack. It puts nothing in a directory the build
compiles in (EMACS1 filled up when it did), so the vault's EMACS files are in EMACS2 and EMACS3,
and INFO's in INFO1.

The users of [USERS.yml](USERS.yml) have their INQUIR entries (`:whois a2deh` answers "Don
Hopkins") and their MAIL files. POURNE's is SF-LOVERS, 5,159 messages in 1,494 blocks. The new
files carry the build's date, since the vault doesn't record theirs.

## Steps

1. Copy the vault's directories and the chosen Lars files into a local branch of the ITS
   repository, listed in the build's DOC and SRC; put each list's mail in its regulars' MAIL files.
2. Add machine MR, from KA, with six packs for the second set.
3. Build (`make EMULATOR=pdp10-ka MCHN=MR`) in the background, and check it boots.
4. Remake the snapshots (its/README.md) and the warm file, upload the packs and the snapshots, and
   check the rooms.
5. Offer the changes back to PDP-10/its, where they're of use to everyone.
