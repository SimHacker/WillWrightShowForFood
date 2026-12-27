# Snap! in the Machine Room

Snap! (Jens Mönig and Brian Harvey, Berkeley, AGPL) is the room's scripting language for
everyone: blocks a child can snap together and a programmer can take apart. The aim is
effortless integration with no change to Snap!. Everything the room runs, every simulator and
every view, is a `titan://` URL Snap!'s own blocks already know how to read, and every event is a
Snap! broadcast its own hat blocks already know how to hear.

Built so far: the `titan://` hook for Snap!'s web blocks (`apps/ties/src/lib/snap/titan-xhr.js`,
VIRTUAL-NETWORK.md "Snap! on Titan's web"), hosts on the page (`titan-hosts.js`), and Micropolis
as the first host (`titan://micropolis/`: its clock, its city files, any command). The rest of
this file is the plan.

## What Snap! already has to work with

Read from Snap!'s source (github.com/jmoenig/Snap):

- **Web blocks**, all through `XMLHttpRequest`: `url` (`reportURL`, threads.js), the HTTP
  library's request and binary-data blocks (`xhr_request`, `xhr_binary`, extensions.js), and its
  costume and sound loaders (`cst_load`, `snd_load`). Hooked for `titan://`.
- **The embedding API** (src/api.js, API.md): from the page, `ide.broadcast(message)`,
  `addMessageListener(message, fn)` and `addMessageListenerForAll(fn)`, `getVar` and `setVar` on
  global variables, `getProjectXML` and `loadProjectXML`, `getSpriteScriptsXML`, and ways to
  flash a script or show a balloon at a block. This is how the room talks to Snap! without
  touching its code.
- **Libraries** that already speak to the world: WebSockets (`connect to`, `send`, `when I
  receive`), MQTT (connect, subscribe, publish), serial, MicroBlocks, the Hummingbird, Signada,
  mobile sensors, and Pixels (costumes as pixel lists, the camera, filters).
- **Extensions** (extensions.js) by prefix: `txt_`, `lst_`, `dta_` data science, `map_` world
  maps, `tts_` speech both ways, `geo_`, `db_` local storage, `cst_` costumes, `snd_` sounds,
  `var_`, `ide_`, `clr_` colours, `srl_` serial, `src_` loading scripts.

## Plan

### Read everything: titan:// for every simulator and view

Tiny Titan's web is the one place every machine publishes, by name (VIRTUAL-NETWORK.md, "One
namespace"). Each simulator or view adds routes as a plug-in; Snap!'s `url` block reads them.

- **Screens as costumes.** `titan://NAME/screen.png` for any machine's screen now, and
  `?rect=` for part of it; `load costume from url` makes it a sprite's costume, and Pixels turns
  it into a list of pixels to compute on.
- **The 340 as SVG.** `titan://pdp7/340.svg`: the Type 340's last frame as its own strokes
  (`media.ts` `toSvg`), so a Snap! costume of DUEL or SYMELEC is sharp at any size, and the
  strokes as a list (`/340.json`) for Snap! to redraw with its pen.
- **Paper and consoles.** `titan://its/console.txt` and `?since=MARK` for what is new: a
  teletype's paper as text, for Snap! to read and answer.
- **Cities.** Micropolis's `/city.cty`, and next its maps as tables: `/map.json`, the
  population, traffic, pollution, crime and land-value maps (`getDataMap`), the budget, the
  evaluation, the census history. Snap!'s tables and bar charts draw them.
- **Streams.** A `titan://` WebSocket (the same hook, on `WebSocket`) for anything that flows:
  a console's characters, a city's messages as they happen, a screen as frames.

### Hear everything: events as broadcasts [built for Micropolis]

The page turns the room's events into Snap! broadcasts with `ide.broadcast`, so a hat block
`when I receive [micropolis monster]` runs when the monster appears. Micropolis's messages
(`micropolis fire`, `micropolis earthquake`, `micropolis population`), a console's new line, a
machine booting, a snapshot saved. Global variables mirror live values with `setVar`:
`micropolis funds`, `micropolis date`, `pdp10 load`.

### Do everything: commands as blocks

Every command on a program's bus is a `POST titan://NAME/command/ID`, which a block library
wraps by name, so a Snap! script runs the same verbs a person's pie menu does (an interface to
agency: no verb only Snap! has).

- **Micropolis.** Build with any tool at a tile; run, configure and time the disasters
  (`egg.quake-energy`, `egg.mega-quake`, `egg.zap` with its flow); and, with tile access
  (`GET`/`POST /tile`, `GET /map`), write new ones: a fire that spreads along roads, a flood that
  follows the land, a monster that walks a path drawn with the pen.
- **The PDP-7 and its 340.** Snap!'s turtle draws on the 340: its pen strokes sent as display
  list instructions, so a Snap! drawing shows on a 1965 vector display, and DUEL's ships can be
  steered by a script.
- **The PDP-10s.** Type into ITS or TOPS-10 and read the answer: a Snap! front end for MACSYMA,
  or a script that plays Zork.
- **The Apple II.** Keys, the joystick, and the screen as a costume.
- **The SPARCstation.** SimCity for X11's Tcl and NeWS's PostScript over Titan's TCP: Snap!
  drives a 1992 SimCity and a HyperLook stack, and a HyperLook stack on the Sun drives Snap!
  back through the same URLs.

### Snap! as a host

Snap! publishes too: a Snap! project registers a name and answers `titan://NAME/...` from a hat
block (`when titan asks [path]`), so a script can be a service another machine's program calls:
a dice server, a chat bot, a referee for a game across two machines.

### The base cartridge and its plug-ins [built]

`applications/snap` is the base: Snap! alone, with `titan://` on. A cartridge plugs things into it
with `runs.with` (`applications/snap-micropolis` is `runs: { machine: snap, with: [micropolis] }`):
each plug-in mounts beside Snap! in the page and registers on `titan://` under its own name, so
Snap! talks to all of them the same way. Hosts are numbered from 0 (`titan://micropolis/0/`,
`titan://micropolis/1/`, ...), so many of one kind can run at once; the bare name is the first.
The plug-ins are a table in `SnapMachine.svelte` (`PLUGINS`); Micropolis is the first. The catalog
lists one Snap!, the one with Micropolis (Don, 27 December 2026), so there is one place to go; its
Both, Snap! and Micropolis buttons show Snap! alone too. The base stays at its address, unlisted.

**The Snap! Cloud** (27 December 2026). Snap! here saves to hyperties.org's own Snap! Cloud,
not Berkeley's: snap.berkeley.edu accepts logins only from its own site. The cloud is the API
Snap!'s editor calls (`cloud.js`), answered from the site's Postgres
([`apps/ties/src/lib/server/snapcloud.js`](../../apps/ties/src/lib/server/snapcloud.js)), with
answers that follow Berkeley's server, [snapCloud](https://github.com/snap-cloud/snapCloud), field
for field. Snap!'s `snap-cloud-domain` setting points it at `/api/snapcloud`, on the same site, so
the site's session is its login.

- **Accounts are the site's.** Snap!'s user is a hyperties.org user, its name, email and date in
  the `users` table; what only Snap! needs is in `users.metadata.snap`: `loginHash`, a bcrypt of
  the SHA-512 of the password, which is what Snap!'s login dialog sends, kept whenever the site
  sees the password. Signed in to the site, Snap! is signed in; logging out of Snap! signs out.
- **Projects** are the `snap_projects` table, with snapCloud's columns (`projectname`, `notes`,
  `ispublic`, `ispublished`, `created`, `lastupdated`, `lastshared`, `firstpublished`, `xml`,
  `media`, `thumbnail`, `remixed_from`, and `deleted`, which keeps a deleted project as snapCloud
  does): save, open, list, share, publish, rename, delete, and others' shared and published ones.
- **Not here**: sign-up (accounts come by invitation), password resets and changes (the Account
  page), collections, flags and followers. Those answer that they aren't on this cloud.

### Projects as cartridges

A Snap! project is saved in the Machine Room's snapshots like any machine's state
(`getProjectXML`, `loadProjectXML`), so a cartridge can ship a city, a Snap! script that plays
with it, and the pictures of both (CARTRIDGES.md, `shot:`).

**The Snap! Cloud bridge [built, opt-in].** For people who want their own cloud projects here,
hyperties.org carries the connection (`/api/snapcloud/`, `lib/server/snapcloud.js`), with the
person's informed consent (`lib/snap/SnapCloud.svelte`): the panel says plainly that their Snap!
name, password and projects pass through hyperties.org's server, that the bridge keeps none of
it but they cannot check that, that it is not Berkeley's or endorsed by them, what they get, and
how to stay out of it. It is off until they tick that they understand and trust it, and it
serves only people signed in to hyperties.org. It forwards Snap!'s cloud API (`api/v1/...`)
and nothing else, passes Snap!'s cookies renamed and kept to its own path, and never sends
hyperties.org's session upstream. Every visit first checks whether snap.berkeley.edu answers
hyperties.org directly; the day it does, Snap! goes to it directly and the bridge is not used,
with nothing to change here. Demos work without any of it: `static/snap-demos/` (City watcher
reads `titan://micropolis/0/population` every second), opened from the Demos panel.

**Not in Snap!'s cloud, but pointing to it.** A Snap! served from hyperties.org cannot log in to or
save to snap.berkeley.edu: the cloud answers the browser's preflight but sends no
`Access-Control-Allow-Origin` for another site (checked 23 December 2026). So the snapshot holds
the project's XML itself, which works offline and is versioned with the cartridge; and it can
keep a pointer to the same project published on snap.berkeley.edu (`snap: { user, project }`),
for credit, for a link that opens it there, and to fetch a newer version through the room's
proxy when asked.

### Agents

The same URLs and commands are what an MCP server offers an agent: it reads `titan://`
resources and calls the commands, and what it does shows the way a person's actions show.

## Where Snap! comes from

Served from hyperties.org: Snap!'s release unchanged, its source and licence linked (AGPL), framed
by a machine page as Sketchpad is, so the page can install the hooks in its window before its
projects run.
