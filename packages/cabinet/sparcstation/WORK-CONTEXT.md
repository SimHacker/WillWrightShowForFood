# Work context: the SPARCstation, the NeWS workstation, and where it is served

A map for whoever picks up this work next, person or agent: what the pieces are, which file
holds each, how the work is done day to day, and how it reaches hyperties.org. It points into
the detailed docs rather than repeating them. As of 17 December 2026.

## The pieces and where they live

| Piece | Where | Detail |
|---|---|---|
| The Machine Room | `packages/cabinet` (`@wwsff/cabinet`), pages in `apps/ties` under `/machine/` | [../README.md](../README.md), [../MANIFESTO.md](../MANIFESTO.md) |
| A cabinet: one machine, a backplane with a CPU and devices | `packages/cabinet/src` | [../DESIGN.md](../DESIGN.md), [../DEVICES.md](../DEVICES.md) |
| The SPARCstation emulator (TypeScript, browser and Node) | `packages/cabinet/src/sparc/` | [../SPARCSTATION.md](../SPARCSTATION.md) |
| The MAME reference machine (the oracle) | `sparcstation/sunconsole.py`, `mame-*.patch` | [README.md](README.md) |
| The NeWS workstation (SunOS 4.1.4 disks) | `sparcstation/news-workstation/` | [NEWS-WORKBENCH.md](NEWS-WORKBENCH.md) |
| Lite on OpenWindows 3, the old NeWS programs | `news-workstation/Lite.ps.3.0` and launchers in `bin/` | [NEWS-HACKERS.md](NEWS-HACKERS.md) |
| Everything changed from 1994 | | [UPCYCLING.md](UPCYCLING.md) |
| Recipes, probes, snapshots | `sparcstation/recipes/`, `src/sparc/recipe.ts`, `scripts/sparc-*.mjs` | [RECIPES.md](RECIPES.md) |
| Talking and pointing between page and guest | | [PAGE-AND-GUEST.md](PAGE-AND-GUEST.md) |
| Screens, pointer lock, workstations and rooms | `apps/ties` (`SparcMachine.svelte`) | [../WORKSTATIONS.md](../WORKSTATIONS.md) |
| The virtual network and Titan | `src/net/` | [../VIRTUAL-NETWORK.md](../VIRTUAL-NETWORK.md), [../TINY-TITAN.md](../TINY-TITAN.md) |
| Multi Player SimCity for X11 | `news-workstation/simcitynet.tcl`, `packages/simcitynet` | [../SIMCITYNET.md](../SIMCITYNET.md) |
| The catalog the page lists | `sparcstation/catalog.yml`, `../catalog.yml`, `../guides/sparc-*.md` | |
| The HyperTIES site and its server | `apps/ties`, `server/`, `scripts/` | [../../../apps/ties/SERVER.md](../../../apps/ties/SERVER.md), [../../../server/README.md](../../../server/README.md) |

The big files are not in git. The work directory, `~/GroundUp/git/sparcstation` (`SPARC_WORK`),
holds the CDs, PROMs, NVRAM, disk images and snapshot zips; the scripts that fetch, build and
upload them are in the repo.

Outside this repo:

- **MicropolisCore** holds the shared SimCity API, which names the SPARCstation's two SimCitys
  as implementations: SimCity for X11 through `simcitynet.tcl` (built) and HyperLook SimCity with
  its `sim` process replaced by WASM Micropolis behind a protocol adaptor (proposed). See its
  `documentation/designs/one-simcity-api.md`. The ties build also needs MicropolisCore checked out
  beside this repo, for `@micropolis/city` (`scripts/lib/micropoliscore.sh`).
- **moollm** holds the Korz designs (`designs/korz/`), which the SPARC interpreter's Korz slots
  follow ([../SPARCSTATION.md](../SPARCSTATION.md), "Korz slots on the interpreter"), the
  history of HyperLook (`designs/webtop/HYPERLOOK.md`), and what the ties server is for
  (`designs/webtop/hyperties/THE-GOOD-PARTS.md`).
- **NeMACS**, **PieMenus** and the NeWS trees are Don's own checkouts on the Mac, which
  `build.sh` copies onto the disks.

## Two SPARCstations

- **MAME's `sun4_60`, patched**, is the reference: it installed SunOS 4.1.3 and Solaris 2.1 from
  CD and is what the TypeScript emulator was checked against. Three patches (the 82072 floppy
  controller, the cgthree's color map and vblank interrupt, the sun4c DMA interrupt enable) are
  in this directory. It runs from `sunconsole.py` with the serial console on a socket.
- **The cabinet's own emulator** (`src/sparc/`) runs the SS1 and the SS2 in Node
  (`scripts/sparc-prom.mjs`) and in the page, from the boot PROM through SunOS 4.1.3 and 4.1.4
  and Solaris 2.1, on a bwtwo and cgthrees, with a Type 5 keyboard, mouse, audio, LANCE and
  snapshots. Everything people run on hyperties.org is this one.

## The NeWS workstation

An emulated SPARCstation 2, 64 MB, a bwtwo console and two cgthrees, running SunOS 4.1.4 from
two published disks: the system disk and a public source disk on `/src`. A third, private
source disk, used only on the Mac, carries Sun's NeWS 1.1 server source and the OpenWindows 2.0
X11/NeWS source tape. **Neither of those is ever published**: the NeWS 1.1 server is built from
it on a scratch disk, only the binary reaches the public disk, and `build.sh finish` zeroes free
space so nothing deleted leaks.

Three NeWS servers are on the disk:

- **OpenWindows 3.0** (`/usr/openwin`), the main desktop, with Don's Open Window Manager
  (`owm.ps`) framing X windows in TNT tab windows, TNT pie menus, `vwm.ps` rooms and the Virtual
  Universe panner, and `rootmenu.ps` turning olwm's menu file into pies. HyperLook 1.5,
  SimCity HyperLook Edition, FrameMaker 2.1.1 for OPEN LOOK (NeWS), Virtuoso, Self 4.0,
  Multi Player SimCity for X11 5.0, the Netscapes and Mosaic run here.
- **NeWS 1.1** (`/usr/NeWS`, started by `news11`), rebuilt with a cgthree driver it never had,
  listening on port 2000 like OpenWindows. It is there to run what will not be ported (GoodNeWS)
  and to check a port against the server a program was written for. `~/.NeWS` loads pie menus,
  tab windows and PSIBER, and is growing into the rest of Don's 1989 `.NeWS` (keypad, the hosts
  allowed to connect, the mouse set one to one). The launchers (`news11`, `nemacs`, `psiber`)
  tell the two servers apart by asking the server, not by `checkOW`, since both answer on
  port 2000. `probe-news11.yml` tries all of it from the repo without a disk build.
  NeMACS (one binary and one `emacs.ps` for both servers) and PSIBER run on it, and so does
  GoodNeWS 1.2 (`goodnews`, below). Snapshots: `news11`, `news11-nemacs`, `news11-psiber`,
  `goodnews`, in the catalog's "NeWS 1.1" folder.
- **OpenWindows 2.0** (`/usr/openwin2`), installed and not started; HyperNeWS 1.4 and PdB 2.1.1
  wait for it. Don, 17 December 2026: OpenWindows 2.0 is not wanted for now; NeWS 1.1 and
  OpenWindows 3 are.

`news-workstation/build.sh` makes the disks in stages (`system`, `source`, `tools`, `apps`,
`lite`, `nemacs`, `news11`, `finish`); `machine.sh` boots the work disks to build C programs on
the machine itself (GoodNeWS, the keygen, NeMACS's driver, gcc and Self).

## Lite 3: the old programs beside TNT on OpenWindows 3

The goal is one desktop on OpenWindows 3's `xnews` holding PSIBER, NeMACS, HyperLook,
FrameMaker and SimCity together, cutting and pasting between them.

NeWS 1.1 programs fail on OpenWindows 3 in two ways: they are built on the lite toolkit, which
OpenWindows 3 dropped, and they write into `systemdict`, which it makes read-only.
[`Lite.ps.3.0`](news-workstation/Lite.ps.3.0) is an OpenWindows 3 package, `Lite 3 0`, beside
`NeWS 3 0` and `TNT 3 0`, holding OpenWindows 2's lite files (FrameMaker's copy), the half of
OpenWindows 2's `util.ps` that OpenWindows 3 lacks, `compat.ps` and `debug.ps`, and a writable
shared `LiteSystem` that is `systemdict` inside it. A program begins it only where lite is
missing:

```postscript
/LiteWindow where { pop } { /Lite 3 0 findpackage beginpackage LiteBegin } ifelse
```

The rule, from Don (12 December 2026): **patch the toolkit, not the programs.** A program we do
not control loads unchanged; what it needs from its old server comes from the package under it.
Changing OpenWindows' own services, such as TNT's event manager, is for emergencies. Every
departure from the originals goes in [UPCYCLING.md](UPCYCLING.md).

Where it stands ([NEWS-HACKERS.md](NEWS-HACKERS.md) has each fix and its cause):

- **Done:** `LiteWindow` and `DefaultMenu` on OpenWindows 3; writing into `systemdict`; NeWS
  1.1's numbers, time, `if`/`ifelse`, `self`, `clipcanvas`, undefined `//names`, `errored`;
  synchronous button interests; process-group error handling; selections joined to
  `SelectionRegistry` and through it to X11's PRIMARY and CLIPBOARD; keys and click-to-focus
  through TNT's `KeyService`; client sockets with the server's magic cookie.
- **PSIBER** runs on OpenWindows 3 with pie menus, typing into the Deck and double-click
  execution. Function keys and Meta are not tried.
- **NeMACS** runs as a NeWS client of OpenWindows 3 in its own tabbed frames, with Meta,
  function keys, pie menus and cut and paste with xterm. Small redraw leftovers remain (listed
  at the end of "NeMACS on OpenWindows 3").
- **Next:** tracking replacements for `getclick`, `getrect`, `getanimated` and `interactivemove`
  built on TNT's `track.ps`; `vwm.ps` taking any top-level canvas so lite and HyperLook windows
  join rooms and the panner; lite frames and menus as TNT tab windows and pie menus; Help,
  damage and defaults; `psh11` for NeWS 1.1 scripts that take arguments; then SoftTTY (telnet
  from the server, toward Zork on the cabinet's ITS), GoodNeWS, and the rest of the NeWS tape.
- **Not started:** HyperTIES rebuilt on SPARC, waiting on Sun Forth for SPARC or a C storyboard
  interpreter ([NEWS-WORKBENCH.md](NEWS-WORKBENCH.md#order-of-work), item 6).

## How the work is done

From [AGENTS.md](../../../AGENTS.md): building is not testing. To try a change, run the `-dev`
probe for the program being changed, which fetches the repo's files into a running snapshot in
seconds, or keep a machine up with `sparc-recipe.mjs --live` and drive it with
`sparc-live.mjs` (steps, or PostScript through `--psh`). Rebuilding disks or snapshots is not
how a change is tried.

```sh
cd packages/cabinet && pnpm build
node scripts/sparc-recipe.mjs sparcstation/recipes/news-workstation/probe-ow3-nemacs-dev.yml --quiet
node scripts/sparc-recipe.mjs sparcstation/recipes/news-workstation/live-ow3-nemacs.yml --live &
```

A snapshot runs only on the disk images it was made on (it records their sha1s), so rebuilding
the disks means remaking every snapshot: `sparc-snap.mjs rebuild ID` (or `--all`) plays the
recipes base first. Probes run only when named or with `--probes`. For the NeWS workstation,
name the IDs rather than `--all`, which also remakes the Solaris ones.

## Now and next (17 December 2026)

Don's order: **NeWS 1.1 and OpenWindows 3 only.** First the NeWS 1.1 demos made excellent,
each probed, fixed and given a snapshot; then NeMACS and PSIBER on OpenWindows 3.

1. **GoodNeWS's demos on NeWS 1.1.** All run when typed into GoodNeWS's Console: Pete's movie,
   Cheryl's picture, chess, Scrabble, the color and gray pallets, the color triangle, newsmon,
   the drawing tool with `draw/garfield` opened from its File menu, and the manual in the TeX
   Previewer. The fixes are in [NEWS-WORKBENCH.md](NEWS-WORKBENCH.md#order-of-work) and committed:
   GoodNeWS's bin first on the Console's path (`home/.cshrc`), and `gf2vfont` exiting 0
   (`make-on-machine.sh`, and the binary in `news-workstation/goodnews/`, which
   `build.sh goodnews` installs). **Still to do:** put those on the disk (`build.sh home`,
   `build.sh goodnews`, `build.sh finish`); a snapshot recipe for each demo, starting from
   `goodnews.yml`, and its catalog entry; remake the snapshots locally.
2. **NeWS 1.1's own demos**, from its root menu's Demos (`lib/NeWS/demomenu.ps`): psh scripts in
   `/usr/NeWS/demo` plus SPARC programs (go, gammon, ico, roundclock). Not yet probed. The
   Preview submenu runs `psview` on files in `/usr/NeWS/smi`, which the disk does not have.
3. **NeMACS and PSIBER on OpenWindows 3.** Don's report: NeMACS "comes up, I
   can select text and move the cursor with the mouse, but the lite window frames are broken,
   left button does not drag, right button does not pop up pie menu, system hangs." Start in
   `Lite.ps.3.0` (the lite frames' event handling under TNT) with the `-dev` probes. PSIBER on
   OpenWindows 3 also dies after a `rangecheck` in the Deck's reader; errors typed into the
   Deck should print and the Deck keep running.
4. **Uploading** the remade disks and snapshots waits for Don to say so.

Beside that work, making each program usable from a trackpad, a Windows laptop, a wheel mouse
or a phone: input profiles as data in the catalog entry and the snapshot, built in the order of
[../INPUT-PROFILES.md](../INPUT-PROFILES.md), starting with keys sent at a place on the screen
(Help, Copy, Paste) and the wheel.

Further out, in the docs that hold them: SimCity as a service and Snap! blocks over it
([../LINES.md](../LINES.md)), two players' browsers over WebRTC and the TURN relay
([../VIRTUAL-NETWORK.md](../VIRTUAL-NETWORK.md)), the stories in the machine and the
NorthStar Horizon for Bruce's BBS ([NEWS-WORKBENCH.md](NEWS-WORKBENCH.md), item 11).

## Driving a machine from the command line

Everything below runs from `packages/cabinet` after `pnpm build`.

**A recipe** ([RECIPES.md](RECIPES.md)) boots or resumes a snapshot and plays steps: `shell:`
(typed at the console with Return), `type:` (with `{Backspace}`, `{ControlLeft+KeyX}` and the
like), `click:`, `point:`, `press:`/`release:` a button, `drag:`, `wait:` seconds or
`{stable: S, screen: N, within: S}`, `shot:` and `save:`. Coordinates are the screen's own
(1152×900); the shots are scaled to 1024 wide, so a position read off a shot is multiplied by
1.125.

```sh
node scripts/sparc-recipe.mjs sparcstation/recipes/news-workstation/probe-goodnews-draw.yml > /tmp/run.log 2>&1
ls /tmp/sparc-recipe/probe-goodnews-draw/   # NAME.s1.png (bwtwo console), NAME.s2.png (first cgthree), ...
```

**Files from the repo without a disk build:** a recipe's `serve:` directory is what the router
at 192.168.60.1 hands out by TFTP, and `fetch NAME [FILE]` on the guest gets it, binary-safe
(`fetch home/.cshrc ~/.cshrc`, `fetch goodnews/gf2vfont /tmp/gfbin/gf2vfont`).

**Files off the guest:** end the recipe with `save: NAME`, then put the saved disk writes on a
copy of the disk and copy the file out:

```sh
U="node ../sunos-ufs/dist/cli.js"; D=~/GroundUp/git/sparcstation/disks
$U apply $D/news-workstation.hd /tmp/sparc-recipe/RECIPE/NAME.zip --target 3 --out /tmp/x.hd
$U get /tmp/x.hd /tmp/gf/gf2vfont sparcstation/news-workstation/goodnews/gf2vfont; rm /tmp/x.hd
```

Disk 3 is the system disk and 1 the source disk; `SNAPSHOT.yml` in the zip lists them by sha1.
The same tool reads and writes the images directly (`ls`, `cat`, `put`, `rm`, `chmod`,
`chown`, `check`); `build.sh` is made of such calls.

**Building and remaking:**

```sh
cd sparcstation/news-workstation && bash build.sh goodnews && bash build.sh finish && cd ../..
node scripts/sparc-snap.mjs rebuild news-workstation-console news-workstation-login openboot news11 goodnews --no-upload
```

**A machine kept running:** `sparc-recipe.mjs RECIPE --live &` keeps it up after the steps.
`sparc-live.mjs DIR 'YAML steps'` plays more steps on it, and `--psh 'code'` runs PostScript
in the window server. `mx` ([../LINES.md](../LINES.md), "`mx`, the machine x-ray CLI") speaks
to the same run over `DIR/link.sock`: `mx ps`, `mx net`, `mx files`, `mx truss`, `mx shot`,
`mx type`, `mx click`, `mx read`/`write`/`expect` on serial ports, `mx rsh` for a root shell
through Titan, `mx peek`, breakpoints and Korz slots. Today `mx --to` carries only `local:DIR`;
`tab:` (a machine in this Mac's browser) and `room:` (a machine in someone's page, over the
room's WebRTC data channel) are designed in LINES.md, "One API, wherever the machine runs".
WebRTC today carries the guests' Ethernet between players' browsers through the room server
(`apps/rooms`, `apps/ties/src/lib/room-uplink.js`).

**Learned while driving NeWS 1.1 and GoodNeWS:**
- NeWS 1.1 frames: the left button brings a window to the top, the middle button moves it,
  the right button is the frame's menu. A right press on the background opens Don's root pie;
  a pie left up swallows the steps after it, so a recipe ends a pie with a release or a click.
- GoodNeWS's root menu is on the right button. Releasing on an item with a submenu (») chooses
  the submenu's first item. Its keyboard focus follows the pointer: point into a dialog before
  typing. Its Console is a terminal: click it, then `type:` commands with `&`.
- GoodNeWS's drawing tool keeps the right button for sizing in its canvas; its menu (File,
  Edit, Special, Fonts, Magnification) is on the tool panel at the left.
- Messages to `/dev/console` under GoodNeWS go to its Console window, not the bwtwo.
- Animated screens never become stable: use fixed waits there, not `stable:`.

## Serving it: hyperties.org

The Machine Room is served from hyperties.org, the `apps/ties` SvelteKit app, on one GCP VM:

- **The box:** `ebike-safari-1` in project `ebike-safari`, zone `europe-west4-a`. The VM is
  cattle; the data disk `wwsff-data`, mounted on `/data`, is the pet, with the database, Caddy's
  certificates, the releases and the secrets. Bringing up a replacement is
  [server/README.md](../../../server/README.md).
- **Caddy** serves `/data/releases/hyperties/current`, a symlink to one release, as files
  (`apps/ties/deploy/hyperties.Caddyfile`). A deploy is a symlink rename, so it is atomic and a
  rollback is free. Node mode (`--mode node`, `hyperties-node.Caddyfile`) adds a container for
  `/proxy`, `/view` and `/api/auth`.
- **Deploy the site** from a laptop, which runs `server-deploy.sh` on the VM over ssh: pull
  `origin/main`, build, make live. Nothing deploys unless it is named.

  ```sh
  bash scripts/deploy-remote.sh hyperties          # or: --ref <ref> hyperties
  bash scripts/deploy-remote.sh --list
  sudo bash apps/ties/scripts/deploy-app.sh --rollback <id>   # on the VM
  ```

  The build clones and builds MicropolisCore's `@micropolis/city` beside the repo, and fetches
  `microm8.wasm` from the `wwsff-artifacts` bucket by release key, waiting up to 900 s for the
  `microM8 module` workflow if a patch changed. `gcloud-account.sh` picks a credentialed account
  that can see the VM when the active one cannot.
- **The SPARC packs are not part of a deploy.** Disks, PROMs, NVRAM and snapshots live on the
  data disk at `/data/releases/hyperties/packs/sparc/`, which every release links as `/packs/`.
  `bash packages/cabinet/scripts/sparc-packs-upload.sh [FILE...]` sends what changed, checks each
  file's sha1 and writes a `.sha1` sidecar that the page keys its cache on. A new snapshot for an
  existing catalog entry goes live with no deploy; a new entry changes the catalog, so it needs a
  commit and a site deploy (`sparc-snap.mjs publish ... --deploy` does both).
- **Locally**, `npm run dev` in `apps/ties` serves the same `/packs/sparc/` paths from
  `SPARC_WORK`.

## Docs that lag the work

Found while writing this; worth fixing when next in those files:

- [NEWS-HACKERS.md](NEWS-HACKERS.md), "On the network", says the router answers ping and nothing
  else. Titan now has a TCP stack at `192.168.60.1` with rsh, HTTP, TFTP and SimCity's calls on
  7777 ([../VIRTUAL-NETWORK.md](../VIRTUAL-NETWORK.md), "Titan on the network").
- [README.md](README.md)'s opening paragraph lists "the upload" as not yet done; its own
  "Serving" section describes `sparc-packs-upload.sh`.
- [../SPARCSTATION.md](../SPARCSTATION.md)'s status paragraph speaks of the SPARCstation 1 and
  SunOS 4.1.3; the NeWS workstation everyone runs is an SS2 on SunOS 4.1.4.
