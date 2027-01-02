# ITS on the cabinet's KA10

The PDP-10 page of the Machine Room (`/machine/systems/its/`) boots MIT's ITS on the cabinet's
KA10 (`src/ka10`, the halves rung) in a Web Worker, the way the PDP-10/its project's
`build/build.tcl` boots it on SIMH's `pdp10-ka`: DSKDMP off paper tape, `its`, Altmode G, then
`MR ITS 1652 IN OPERATION`. Its catalog entries are rooms in [machine-room/](../machine-room/); `ftp/` is a separate study of ITS's
FTP program.

## What is here

| File | What | sha1 |
| --- | --- | --- |
| `dskdmp.rim` | DSKDMP, the disk loader, on RIM paper tape | `535f0325fb815fef4abc6805c28edc9f9536b177` |
| `hhtest.rim` | MAINT;HHTEST, the build's test of the 340 "hack hack"; passes by halting at 201 | `7d08b2a8ef1980325e6fbcc3da6e0d2abb2035a7` |
| `warm.json` | The pack chunks a boot, a login and each program's start read, which the page fetches first | |

Both tapes are unmodified output of the [PDP-10/its](https://github.com/PDP-10/its) build for
`pdp10-ka`, at commit `f2d00b83d7405c647547eb82e284aa66f3e3da69` (2026-10-13). They are
licensed under the GNU General Public License, version 3 or later, as that repository's
`COPYING` says; the sources are in that repository (`src/system/dskdmp.217`, `src/maint/hhtest.1`).

## The packs

The packs are machine MR, the Machine Room's own ITS: the PDP-10/its build for `pdp10-ka` at
commit `f2d00b83d7405c647547eb82e284aa66f3e3da69`, with KA's devices and eight RP03 drives, and
the directories, mail and users that [TREASURE.md](TREASURE.md) and [USERS.yml](USERS.yml)
describe, staged by [`scripts/its-mr-stage.py`](../scripts/its-mr-stage.py) and built with
`make EMULATOR=pdp10-ka MCHN=MR out/pdp10-ka/stamp/its` on the `mr` branch of a PDP-10/its
checkout. [packs.json](packs.json) lists them in unit order, with where they are served.

Each pack is 82,534,400 bytes, 660 MB together, so they are not in git. They are licensed under
the GNU General Public License, version 3 or later, as the PDP-10/its repository's `COPYING` says.

| Pack | sha1 |
| --- | --- |
| `rp03.0` | `ae7c09c34fbbca5344233b9c69bb496306dffdb7` |
| `rp03.1` | `3cb2e7f76a658d011ee8241f392bba3050354411` |
| `rp03.2` | `62b3517245d02c3ee1118a40a535b410123f0d03` |
| `rp03.3` | `94bf8acdb6f879a2d8a3fa00cf1843e2b5faaf5e` |
| `rp03.4` | `98d4a668e877229e4bc9629f253bd0d1773b3647` |
| `rp03.5` | `61044768b909dedc24ecf3949d2979cd90ac57bb` |
| `rp03.6` | `f626f3cce4cd319008c59d04dea8af57b6e401d8` |
| `rp03.7` | `7492bdb515232dabda530dd5a9ba12ed6d2a9b27` |

On 2 January 2027 the eight packs had 15,361 blocks free (`:LISTF` prints them per pack).

On the server they live once, outside every release, in `/data/releases/hyperties/packs/its-mr/`;
`apps/ties/scripts/deploy-app.sh` links each release's `packs` to the packs directory, so Caddy
serves them at `/packs/its-mr/rp03.N` with no change to its configuration.
`scripts/its-packs-upload.sh` puts them there. In `vite dev` the app serves them from `ITS_PACKS`
(default `~/GroundUp/git/its/dl/pdp10-mr`). DSKDMP is the same file for MR as for KA.

The worker reads a pack in 32 KB chunks with HTTP Range requests: first the chunks in
`warm.json`, eight at a time, then any other chunk the moment ITS reads it. A boot, a login and
MACSYMA's first prompt read about 6.4 MB. What ITS writes stays in the tab's memory and is gone
when the page is.

`node scripts/ka10-its-warm.mjs` remakes `warm.json` after the packs or the programs change.

## Snapshots

An entry with `runs.snapshot` (`snaps/<id>.zip`) starts in an instant instead of booting: the
worker attaches the packs, fetches the zip and loads the KA10 from it (`ka10/snapshot.ts`: the
processor's state, all of core, the devices, the event queue and every block ITS had written),
and hands the paper it holds back to the page. Nothing is read off the packs until the running
program asks for a block. A snapshot is made logged in as GUEST, so the page uses it only for
that login; any other name boots ITS and logs in as before.

The zips sit beside the packs in `snaps/`, served by `vite dev` from `ITS_PACKS` and on the
server from `/data/releases/hyperties/packs/its-mr/snaps/`, put there by
`scripts/its-snaps-upload.sh`. Like the packs they are not in git. A snapshot holds only the
blocks written on top of the packs it was taken on, so it is remade after the packs change.

`scripts/ka10-its.mjs --save` makes one, after the commands have run, then loads it back into a
fresh machine and types LOOK, or `--check`, to prove it resumes (it must print the last `--wait`,
or `--expect`):

| Snapshot | Made with (on the MR packs, after `--rung halves --login guest`) |
| --- | --- |
| `its.zip` | `--check :macsym --expect '(C1)'` |
| `adventure.zip`, `haunt.zip`, `shrdlu.zip`, `animal.zip`, `zork.zip`, `logo.zip`, `macsyma.zip`, `maclisp.zip`, `emacs.zip`, `teco.zip` | one snapshot at DDT, the same file under each name: `--type-ms 30` and five `--cmd ''`, `--check ':games;animal' --expect 'Which are you?'`, and checked the same way against each program's start (`:haunt`, `:shrdlu;shrdlu`, `:zork`, `:adventure`, `:clogo`, `:macsym`, `:lisp`, `:teachemacs`, `:teco`) |
| `doctor.zip` | `--type-ms 30 --now 2026-12-29T21:30:00-05:00` and five `--cmd ''`, then `--cmd ':lisp games;doc' --wait 'PROBLEMS' --check 'I feel sad about old computers.' --expect 'COMPUTERS'`: made inside DOCTOR, after hours, since a revived ITS keeps the real time and DOCTOR turns players away from 9am to 8pm on weekdays; its paper runs from the login, so the printout shows it typed at DDT |

Every snapshot but DOCTOR's stops at DDT, and its entry says `snapshotAt: ddt`: after the load the
page waits out ITS's revival, tells ITS the console's kind, types `:who` and `:sstatus` to show it's
really ITS (printed, and read aloud if the voice is on), and then the program's start, so its opening
prints as after a boot. The five empty commands make GUEST's directory, `_MSGS_` and the INQUIR
entry ANIMAL wants, as the page's boot does for `home` programs.

Each snapshot is made on the printing
console, so the paper and glass views show it as it was; the display view gets no cursor codes from
it, since ITS was never told it is a display. On loading, ITS prints `MR ITS revived!` (and Zork
`SYSTEM has been REVIVED!`): its time of day has jumped from when the snapshot was made, as it did
on a real machine after a long halt.

## Checked in Node (`scripts/ka10-its.mjs --rung halves --login DON`)

- ITS comes up in 0.9 s of wall time; MACSYMA's `(C1)` in 2.2 s.
- MACSYMA: `diff(x^3,x);`, `factor(2^64-1);`, `integrate(1/(1+x^2),x);` (ATAN(X)), `quit();`.
- MacLisp: answer `Alloc?` with `n`; `(setq base 10. ibase 10. *nopoint t)`, then a factorial
  with `times` gives 30! as 265252859812191058636308480000000. With the fixnum `*`, 20! prints
  `220255_22`, which is not 20! modulo 2^36; not yet compared with SIMH.
- CLOGO: `MAKE "X" 7`, `PRINT PRODUCT :X :X` prints 49; `GOODBYE` logs out.
- HHTEST halts at 201 on both rungs, in 165,016 instructions.
