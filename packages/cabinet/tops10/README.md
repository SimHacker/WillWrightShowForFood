# TOPS-10 6.03 and Essex MUD

DEC's TOPS-10 6.03 for the KA10, with Roy Trubshaw and Richard Bartle's MUD built on its packs,
for the PDP-10 page's `mud` entry (`its/catalog.yml`, `runs: { boot: tops10, program: mud }`).
PDP10.md's "MUD on a KA10, under TOPS-10" says what MUD needed to run on a KA10 and why.

MUD's sources: "Released by Richard Bartle exclusively for not for profit use 18 May 2020 under
GNU General Public Licence version 3". `mud/` holds the four files changed for the KA10.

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
BACKUP; put `mud/`'s four files and `KASTO.BCL` over the restored ones; compile every module
with `/o/s:40/x:1`; link DBASE (`dbase,kasto,wscpa,dsk:bcplib[100,100]/search/set:.high.:502700,dbadat/g`,
then `save`) and MUD as `MUD.MIC`'s R2 step does; `run dbase`; then `run dsk:mud[100,100]`
as the maintainer, which loads the world and saves it with `ssa`. The packs in `disks/` are
then the built ones, and are copied to `out/`.

A single script that goes from the downloads to the packs is still to be written. When it is, it
should open MUD's hours too: they are compiled into the database from `TXTHRS.GET`, and Bartle
suggests changing them there. Until then the page boots on Saturday 1 December 1979 at 14:00,
and MUD stays open until 07:00 on the Monday, 41 simulated hours.

## The packs as built

| Pack | sha1 |
| --- | --- |
| `ka_dskb0.rp3` | `f9efb4aeb5b81887506b27044d8dc19df520a7be` |
| `ka_dskb1.rp3` | `2980e7b3c7680dffd9727af3d301b8174b6212a9` |
| `ka_dskb2.rp3` | `185ee08220e128d55b2df64090eff3020a14bffb` |
| `ka_dskb3.rp3` | `53fa0cfeac529419d2d3511f2d688b0570c6f7c9` |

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
logs in as [100,100], types `TTY NO CRLF` and `RUN MUD`, and makes a persona named by the entry's
login (Frodo unless the URL says otherwise), with the name as its password.

`node scripts/ka10-tops10.mjs` does the same in Node, and `--cmd TEXT --wait TEXT` types more.
The page's own steps, which also remake the warm list (from `packages/cabinet`, after `tsc`):

```
node scripts/ka10-tops10.mjs --rung halves --seconds 300 --startup "NO INITIA" --warm tops10/warm.json \
  --cmd "login 100,100" --wait 'OFF-LINE\r\n.' --cmd demo1 --wait Password: --cmd "tty no crlf" --wait '\n.' \
  --cmd "run mud" --wait '\n.' --cmd Frodo --wait "call you" --cmd m --wait "sex do you wish" \
  --cmd frodo --wait password --cmd look --wait Hello
```

On the halves rung TOPS-10 is up, logged in and at MUD's first room in 0.8 seconds of wall
time, 53 simulated seconds.
