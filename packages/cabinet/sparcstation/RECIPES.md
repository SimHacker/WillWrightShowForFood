# Snapshot recipes

A recipe is a YAML file of steps that a SPARCstation plays, from power on or from a snapshot:
type this, click there, wait until the screen shows that, take a picture, save a snapshot. It is
how a snapshot is made, so a snapshot is remade by playing its recipe again, after a change to
the emulator, to a disk image, or to the recipe itself. Every wait that times out and every
check that fails stops the run, so playing the recipes is also a test of the machine; and each
run reports how long each part took, in emulated seconds and in wall time, so it is a benchmark
too. Plan and reasons: [NEWS-WORKBENCH.md](NEWS-WORKBENCH.md), "Snapshot recipes".

The NeWS workstation's recipes are in [recipes/news-workstation/](recipes/news-workstation/),
one for each of its snapshots in `snaps/news-workstation/` of the work directory, with
`lib.yml`, the machine and the steps they share, and `see/`, the pictures they wait for.

```sh
cd packages/cabinet && pnpm build
node scripts/sparc-recipe.mjs sparcstation/recipes/news-workstation/news-workstation-snapshotted.yml --quiet
node scripts/sparc-recipe.mjs ops sparcstation/recipes/news-workstation/self-4.yml   # the steps expanded
```

A run writes into `/tmp/sparc-recipe/<recipe>/` (`--out DIR` for another): each shot's PNG
(`name.s1.png` and `name.s2.png` when the machine has two screens), each saved snapshot's zip,
a checkpoint zip for each `mark` with `checkpoint: true` (`@label.zip`), and `report.yml`. A
failed run also writes `failed.png` of every screen and exits 1. `--from-mark LABEL` resumes
`@LABEL.zip` and plays on from the step after that mark. Installing a snapshot is a separate
step: `node scripts/sparc-snap.mjs install ZIP ID`.

`news-workstation-console` is the base: SunOS booted from power on and don logged in on the
console, no window system yet. The others start from its snapshot
(`from: { snapshot: snaps/news-workstation/news-workstation-console.zip }`) and go on to their
window system, so a recipe for another window system starts there too, 119 emulated seconds
in, without booting.

## Into the library and the cloud

```sh
node scripts/sparc-snap.mjs rebuild news-workstation-console   # it, and every recipe that starts from it
node scripts/sparc-snap.mjs rebuild --all
node scripts/sparc-snap.mjs publish latest my-snapshot --title "SPARCstation SunOS 4.1.4 …" --description "…"
node scripts/sparc-snap.mjs publish ~/Downloads/self-4.zip self-4   # a new version of an entry's snapshot
```

`rebuild ID` plays the recipe that saves ID and every recipe that starts from what it saves,
base first, installs each snapshot in the work directory's `snaps/<system disk>/`, points its
catalog entry at it, and uploads it to the live site's packs (`sparc-packs-upload.sh`, which
sends only what changed). `publish ZIP ID` does the same for a zip from anywhere, such as a
snapshot made by hand on the page and saved with Save + Download; `latest` is the newest
snapshot zip in `~/Downloads`. It first resumes the zip on the work directory's disks and
writes its screens to `/tmp/sparc-snap/ID/` (`--no-check` skips that), and refuses a zip made
on other disks or other frame buffers than the entry's. An entry already in the catalog keeps
everything but its snapshot, and the page fetches the new zip by its sha1 sidecar, with no
deploy. A new entry needs `--title` and `--description`; it copies its machine, tags and
guide from `--from ENTRY`, or from the entry the page saved the snapshot on (`entry:` in its
`SNAPSHOT.yml`), and goes in that entry's folder unless `--path` says. The site is built from
the catalog, so a new entry needs a commit and a deploy: `--deploy` does both. `--no-upload`
stops at the work directory. A snapshot made by hand has no recipe, so it cannot be rebuilt
after the disks change, only made again.

The player is `src/sparc/recipe.ts`. It knows nothing of Node: `scripts/sparc-recipe.mjs` is its
host here, and the page can be another, playing the same files.

## A recipe

```yaml
recipe: news-workstation-snapshotted     # its name, and the output directory's
about: Logged in as don, OpenWindows 3 on the color screen.
include: [lib.yml]                       # definitions, and a machine, shared with other recipes
from: boot                               # or { snapshot: snaps/news-workstation/x.zip }
within: 600                              # how long a wait may take, unless it says (emulated s)
machine:                                 # here or in an include; the recipe's own settings win
  model: ss2                             # ss1 or ss2
  ram: 64                                # MB
  nvram: nvram/sun4_75/timekpr           # in the work directory, like rom and the disks
  fb: [bwtwo, cgthree, cgthree]          # SBus slots from 1; the first is the console
  kbd: true                              # a Type 5 keyboard and a mouse
  desktop: [2, 3]                        # screens one window system spans, left to right (below)
  disks: { 3: disks/news-workstation.hd, 1: disks/news-workstation-src.hd }
  clock: now                             # or a date, so the screen's clock is the same each run
steps:
  - console-login: don                   # a definition from lib.yml
  - openwin
  - desktop-up
  - mark: openwin
  - click: [150, 30]
    note: into the top jet term          # a comment that stays with the step
  - shell: xset m 1 1; clear
  - wait: { stable: 3, screen: 2 }
  - shot: desktop
  - save: news-workstation-snapshotted
```

Times are the machine's, in emulated seconds since power on, counted in SPARCstation 1 cycles
on either model as `sparc-prom.mjs` counts them. Screens are numbered by slot from 1. Points are
screen pixels from the top left.

With `desktop`, one window system runs on those screens side by side, as OpenWindows does with
`openwin -dev /dev/cgthree0 -dev /dev/cgthree1`: the cursor goes off the right edge of one onto
the left edge of the next, the leftover motion carried across, and stops at the outer edges,
with no wrapping. A pointing step's point is then on its `screen:` (the desktop's first unless
it says; `point: found` is on the screen the `see` looked at), and `home` pushes to the top
right corner of the last screen. Without it the pointer is on one screen and `screen:` is
ignored. The recipes give it only where OpenWindows spans both cgthrees (`simcity-x11-two.yml`);
the other screen is still there in the rest, and nothing draws on it.

## Steps

| Step | What it does |
|---|---|
| `type: text` | Types on the Sun keyboard, a key each 15 ms. `\r` is Return; `{stop-a}` is L1-A; `{Name}` is the key with that KeyboardEvent code (`{F1}`, `{Escape}`). |
| `serial: text` | Sends text to ttya, the serial console. `{break}` is a BREAK. |
| `wait: S` | Waits S emulated seconds. |
| `at: S` | Waits until S emulated seconds since power on. |
| `wait: { console: text }` | Waits until ttya prints the text (after what the last such wait found). |
| `wait: { see: png }` | Waits until the picture is on the screen: `screen` (1), anywhere, or only `in: [x, y, w, h]`, or exactly `at: [x, y]`. Transparent pixels are not compared; `tolerance` (a fraction of pixels) and `channel` (how far a color may be) make it fuzzy, as in the screen angels' looks. Where it was found is `found`, its centre. |
| `wait: { gone: png }` | Waits until the picture is no longer there. |
| `wait: { stable: S }` | Waits until the screen has not changed for S seconds. |
| `home` | Sends the pointer to the top left corner (with `desktop`, the top right corner of its last screen, pushed twice: after a resume OpenWindows on two screens dropped most of the first push), and waits for the mouse to send all of it. |
| `move: [dx, dy]` | Moves the mouse, a pixel each 8 ms; `move: { by: [dx, dy], fast: true }` 4 pixels each 10 ms. |
| `point: [x, y]` | Moves the pointer there: home first, the first time, then a pixel at a time, which X does not accelerate. `point: found` goes to what the last `see` found; `offset: [dx, dy]` beside it; `point: { at: [x, y], screen: 3 }` on a desktop's screen. |
| `click: left` | Clicks a button (`left`, `middle`, `right`); `click: [x, y]` points there first; `click: { at: found, button: right, twice: true }`; `screen:` as for `point`. |
| `press: left`, `release: left` | One half of a click. |
| `drag: { from: [x, y], to: [x, y], button: left }` | Points, presses, points, releases; `screen:` as for `point`. |
| `shot: name` | Writes every screen as a PNG; `shot: { name, screen: 2, rect: [x, y, w, h] }` one screen, or a rectangle of it, a figure. |
| `check: { screen, rect, hash }` | Fails unless the rectangle's pixels have that hash. Without a hash it passes, and the run prints the hash and lists it in the report under `learned`, to paste in. |
| `mark: label` | Starts a lap of the report; `mark: { label, checkpoint: true }` also saves a snapshot there, to resume from. |
| `save: name` | Saves a snapshot of the machine. |
| `say: text` | A caption: the runner prints it; the page will show it. |
| `repeat: { times: N, steps: [...] }` | The steps N times, with `${n}` the pass, from 1. |
| `name: argument` | A definition, from the recipe's `define` or an include's. |

A definition has `params` and `steps`; `${param}` in its steps is the argument. One parameter
takes the argument as it is (`login: don`); several take a list or a map
(`later: { delay: 60, command: self }`). A string that is only `${param}` becomes the argument
itself, so a parameter can be a point.

```yaml
define:
  shell:
    about: Types a command and Return.
    params: [command]
    steps:
      - type: "${command}\r"
```

## Waiting on the screen

With a keyboard and a frame buffer the console prints on the screen, not on ttya, so a recipe
waits for what the screen shows. The pictures in `see/` are cut from a run's shots (`shot`,
then crop; the angels' `scripts/angel-cut.mjs` does it for 8-bit PNGs). Two lessons from the
first ones:

- **Not only the ink.** A template of black letters with everything else transparent matched
  the color screen while X had it all black. `jet-term.png` keeps its title bar's color.
- **Not only a still screen.** Between OpenWindows' splash and its desktop the screen is plain
  blue for 40 emulated seconds; `desktop-up` waits for a jet term's title first.

A wait looks every quarter of an emulated second, and looks for a picture only when the screen
changed since it last looked, so waiting costs little.

## The report

`report.yml`: the result, the error if it failed, the emulated and wall seconds and their ratio,
and a lap for each stretch between marks with the same three numbers. On 12 December 2026,
`news-workstation-snapshotted` reached its desktop at 206 emulated seconds in 17 s of wall time,
where its fixed times had waited to 400: power on to logged in 117 emulated s at about 12 times
real time, OpenWindows to the desktop 80 s at 12.6. Waiting on the screen also shortened the
others: `simcity-hyperlook` was done at 276 emulated s (fixed times 800) in 28 s of wall time,
`simcitynet-x11` at 547 (900) in 22 s, `self-4` at 360 (900) in 30 s, and `openboot` at 60 in 4 s.
Started from the console snapshot instead, each skips the boot: `rebuild news-workstation-console`
made the console in 10 s of wall time (119 emulated s) and the four on it in 8, 20, 18 and 11 s,
two minutes in all with the upload. Later that day, after the disk gained the second cgthree and
NeMACS's library, `rebuild --all --no-upload` remade all seven in 86 s of wall time;
`simcity-x11-two`, the slowest, took 481 emulated s and 13.6 s of wall time.
