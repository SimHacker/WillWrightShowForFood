# TOPS-10 6.03 and Essex MUD

DEC's TOPS-10 6.03 for the KA10, with Roy Trubshaw and Richard Bartle's MUD built on its packs,
for the PDP-10 page's `mud` entry (its room in [machine-room/](../machine-room/), `runs: { boot: tops10, program: mud }`).
PDP10.md's "MUD on a KA10, under TOPS-10" says what MUD needed to run on a KA10 and why.

MUD's sources: "Released by Richard Bartle exclusively for not for profit use 18 May 2020 under
GNU General Public Licence version 3". `mud/` holds the four files changed for the KA10, and
`TXTHRS.GET` with the hours opened.

## What it is built from

| Download | sha1 |
| --- | --- |
| [tops603ka.zip](https://obsolescence.dev/pidp10-sw/tops603ka.zip), the PiDP-10 project's KA10 packs `ka_dskb0`–`3.rp3`, as [timereshared's quickstart](https://github.com/timereshared/dec-tops-10-simh-quickstart) fetches them | `9cbf6d15a392553bc3e0c417dc4102e8788563dc` |
| [mud86.tap](https://raw.githubusercontent.com/PDP-10/MUD1/zip/mud86.tap), the 1986 sources ([PDP-10/MUD1](https://github.com/PDP-10/MUD1), branch `zip`) | `d4dfa30bdaa7b305963b150fce3e8e92c592c828` |
| [BCPL.tap](https://raw.githubusercontent.com/PDP-10/essex-bcpl/HEAD/BCPL.tap), Essex BCPL 3H(103) and its libraries ([PDP-10/essex-bcpl](https://github.com/PDP-10/essex-bcpl)) | `206c6dc61dde41c716e12a55fdd10b1a9262aacd` |

and SIMH's `pdp10-ka` ([open-simh](https://github.com/open-simh/simh), `make pdp10-ka`).

## The tools here

- `run.ini` boots 6.03 on SIMH with the four packs, the DC10 on telnet 10603, SIMH's remote
  console on 10690, and the tapes on `mta0` and `mta1`. Run it from a work directory holding
  `disks/`, `tapes/` and `units/`.
- `t10.py` logs in on a DC10 line and types commands, reading each answer.
- `ptrbin.py` makes a text file into an image-binary paper tape for `PIP x=PTR:/H`.
- `taptext.py` reads a SIMH tape as text; `kasto.py` makes `KASTO.BCL` from `BCPL.tap`.

## The build

So far it is run by hand, a `t10.py` session at a time, in a work directory outside the repo
(`~/GroundUp/git/tops10`): restore `mud86.tap` and `BCPL.tap`'s libraries into [100,100] with
BACKUP; put `mud/`'s files and `KASTO.BCL` over the restored ones; compile every module
with `/o/s:40/x:1`; link DBASE (`dbase,kasto,wscpa,dsk:bcplib[100,100]/search/set:.high.:502700,dbadat/g`,
then `save`) and MUD as `MUD.MIC`'s R2 step does; `run dbase`; then `run dsk:mud[100,100]`
as the maintainer, which loads the world and saves it with `ssa`. The packs in `disks/` are
then the built ones, and are copied to `out/`.

The hours are compiled into each world from `TXTHRS.GET`, and Bartle suggests changing them
there. `mud/TXTHRS.GET` keeps Essex's 1986 hours as comments and opens every day from 0 to 24,
so MUD is open whatever the simulated date.

Valley, the second land east of the mist at MUD's start, is its own program: MUD's `wayout` room
runs `VALLEY.EXE` from the maintainer's PPN, which must be saved under the world's `*name`
("Wrong name for VALLEY!" otherwise). DBASE writes `MUD.DMP` whatever the world, then runs
`ALL:MUD` as the maintainer, which would load the Valley world into MUD; so MUD.EXE and MUD.DMP
are renamed out of the way first. Then `run dbase-valley` (the name after the `-` picks
`VALLEY.TXT` and writes `VALLEY.RM`, `.TM`, `.OM`, `.MM`, `.CM`, `.GM`); link as for MUD and
`ssave valley`; `run dsk:valley[100,100]` as the maintainer, which loads `MUD.DMP` and saves it
with `ssa`; rename that `MUD.DMP` to `VALLEY.DMP`, and build MUD after it. Valley shares MUD's
personas (`*persona mud`).

A single script that goes from the downloads to the packs is still to be written.

## The packs as built

| Pack | sha1 |
| --- | --- |
| `ka_dskb0.rp3` | `ba5f42a62a2a5fa9c6b30fe1ac662c1102291ebb` |
| `ka_dskb1.rp3` | `8c938f0721aea7bced0adfc860eca384b991ce70` |
| `ka_dskb2.rp3` | `3ebd78d10d6ccbfd4fea5da3b5a3ec323f251488` |
| `ka_dskb3.rp3` | `89f28d9391224bfde73d5e2af6bb546c90860521` |

They are not in the repo. On the server they live beside ITS's, in
`/data/releases/hyperties/packs/tops10/`, which every release links as `packs`
(`apps/ties/scripts/deploy-app.sh`), so the site serves them at `/packs/tops10/`.
`bash packages/cabinet/scripts/tops10-packs-upload.sh [workdir]` puts them there, gzipped over
the wire and checked against their sha1 on the server. In `vite dev` the app serves them from
`TOPS10_PACKS` (default `~/GroundUp/git/tops10/out`).

## In the browser, and checked in Node

The worker (`apps/ties/src/lib/its-worker.js`) boots `Tops10Machine` on the halves rung from
the packs, reading them in 32 KB chunks with Range requests: first the chunks in `warm.json`,
118 of them, 3.9 MB, then any other the moment TOPS-10 reads it. The page answers the monitor's
questions as `run.ini` does, with startup option `NO INITIA` so OPSER leaves the console alone,
logs in as [100,100], types `TTY NO CRLF` and `RUN MUD`, and leaves MUD's "By what name shall I
call you?" to the player.

`node scripts/ka10-tops10.mjs` does the same in Node, and `--cmd TEXT --wait TEXT` types more.
The page's own steps and a new persona made as a player would, which also remake the warm list
(from `packages/cabinet`, after `tsc`):

```
node scripts/ka10-tops10.mjs --rung halves --seconds 300 --startup "NO INITIA" --warm tops10/warm.json \
  --cmd "login 100,100" --wait 'OFF-LINE\r\n.' --cmd demo1 --wait Password: --cmd "tty no crlf" --wait '\n.' \
  --cmd "run mud" --wait '\n.' --cmd Frodo --wait "call you" --cmd m --wait "sex do you wish" \
  --cmd frodo --wait password --cmd look --wait Hello
```

On the halves rung TOPS-10 is up, logged in and at MUD's first room in 0.7 seconds of wall
time, 45 simulated seconds. The same with `--cmd e --wait Hello --cmd w --wait Badly-paved`
walks into Valley and back, 0.9 seconds in all; Valley's blocks are not in the warm list, and
are fetched when someone first goes east.

## MUD's abbreviations

When the page reads aloud what a player typed, it says MUD's abbreviations in full: G as "get",
DR "drop", WI "with", NE "northeast". `mud-words.json` holds them, 67 words, made by
`node scripts/mud-words.mjs > tops10/mud-words.json` from the `syn` lists of MUD's vocabulary
in the 1986 sources (TXTMTN.GET, TXTBTM.GET, TXTCSY.GET, TXTOSY.GET). MUD's parser looks words
up whole, so its abbreviations are exactly those synonyms. Synonyms that are words of their own,
such as HIT for KILL, are said as typed, and after SAY, TELL or SHOUT the rest of the line is too.
