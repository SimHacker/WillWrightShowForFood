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

## Steps

1. Copy the vault's directories and the chosen Lars files into a local branch of the ITS
   repository, listed in the build's DOC and SRC.
2. Add machine MR, from KA.
3. Build (`make EMULATOR=pdp10-ka MCHN=MR`) in the background, and check it boots.
4. Remake the snapshots (its/README.md) and the warm file, upload the packs and the snapshots, and
   check the rooms.
5. Offer the changes back to PDP-10/its, where they're of use to everyone.
