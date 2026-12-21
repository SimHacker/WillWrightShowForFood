# SimCityNet: where it is going, and the order of getting there

Don's plan of 12 December 2026, gathered from the designs it is spread across. Each design owns
its details; this file owns the destination, where it comes from, the intentions that decide
between choices, the order of work, and the rooms a link on Hacker News opens: the splash, the
floor, the waiting room, schools, the projector, branching, shards and paying for it.

## The destination

A link posted on Hacker News opens a floor of tables, the InterCHI '93 Interactive Experience
("Bridges Between Worlds") and the Electric Carnival's tent at Lollapalooza '94 again: each
table a live city with its map spread out, its seats, and
the people standing around it. You walk up and sit down, and you are playing Multi Player
SimCity for X11 as it was in 1993, on a SPARCstation in your browser, with the game's own
windows, voting, talk and sounds; or you watch, chat, wait for a seat, advise or teach. A
crowded table branches into a new one, from here and now. Schools run their own floor on their
own server. The same rooms later run Micropolis engines in lockstep, for big slow cozy games, and
Soul City's characters sit in them as advisors and mayors. It is all one live emulated network,
the same one Mnemopolis's machines are on: ITS and Zork, MUD at Essex, the PDP-7 and PIXIE,
NeWS and HyperLook.

## Where it comes from: InterCHI '93 and the Electric Carnival (Don, 12 December 2026)

### InterCHI '93: Bridges Between Worlds

Don gave SimCityNet's walk-up demo at the InterCHI '93 Interactive Experience in Amsterdam,
whose theme was "Bridges Between Worlds": two networked SGI Indigos and anyone who came by. His
proposal
([SimCityNet: a Cooperative Multi User City Simulation](../../characters/will-wright/sources/1993-interchi-simcitynet-proposal/article.md))
carried the theme through: "bridges between players" (talk, sound and shared cursors),
"bridges between brands" (one game played across SPARCs, Indigos and X terminals), "bridges
between dijks" (a model of the Amsterdam neighborhood near the conference), and a video
projector showing the city's maps and graphs to the whole room.

### The Electric Carnival, Lollapalooza '94

SimCityNet's other walk-up show: Interval Research's Electric Carnival, a tent of 60 or so
kiosks that traveled with Lollapalooza through the summer of 1994, from Las Vegas on 7 July to
Los Angeles on 5 September
([electric-carnival.md](../../characters/will-wright/sources/art-net-simcity-archive/electric-carnival.md)).
Its SimCity exhibit, "SimCity Without Walls", was two kiosks that carpenters built, one for an
SGI Indigo (SGI had given Don one to port SimCity to) and one for an NCD X terminal (NCD had
given him one, for the same), two people sharing one city. Don's SPARCstation 2 stayed home.
He was there in Englewood, Colorado on 9 July, and in Mountain View on 27 and 28 August, with
David Levitt's Bounce at the MIDI Zoo beside it and, in Mountain View, Marc Canter's Media
Band. Don was at Kaleida Labs then, and the
Carnival was a step on his way to Interval, which hired him in 1996 for a year before Maxis:
first a talk there (1993), then running into David Levitt at SIGGRAPH as David moved from
Massachusetts to Palo Alto to work at Interval, then Lollapalooza (Don's recollection; the
SIGGRAPH year is not pinned down). Kids and adults played, and Interval
interviewed them, for its research into what people were doing with technology.

Interval's planning report for the tent, excerpted in *Might* and then in *Harper's*
(["Targeting the Stoned Cyberpunk"](https://harpers.org/archive/1994/12/targeting-the-stoned-cyberpunk/),
December 1994; kept in the repo as
[1994-12-harpers-targeting-the-stoned-cyberpunk.md](../../characters/don-hopkins/sources/1994-12-harpers-targeting-the-stoned-cyberpunk.md)),
expected 15,000 to 30,000 people a concert, most of them sixteen to twenty-four and, it said
frankly, "drunk, stoned, tripping, or otherwise chemically altered", and Paul Allen paid a
reported $2 million for the tent. What it says a walk-up crowd needs is the brief for the
splash and the floor
([below](#simcitynet-on-hacker-news-bridges-between-worlds-don-12-december-2026)),
sober or not: brief, self-contained experiences; interface images larger
and clearer than normal; clear signs; facilitators to help people choose; the show keeping
track of time for them; something to take home, a printout tied to a survey; no heavy-handed
crowd control ("Humor? Costumes?"); and above all, set them up for success, since they "don't
want to fail, especially in public." On the
floor, the waiting room's teachers and advisors are the facilitators, and a seat's first
minute should already be fun.

## Under the game, the whole machine (Don, 12 December 2026)

You came to play SimCity, ostensibly. Around the game is a Mnemopolis of its own: NeWS, Self,
PSIBER, HyperTIES, NeMACS, HyperLook, PizzaTool, FrameMaker and the other demos. You start
poking around and take it for a prop, the kind of fake computer a game like GTA VI puts on a
desk, and then you see how deep it goes. It is all real, you are root, and you can do
anything: reboot it, drop into the boot PROM's Forth, write a manual in FrameMaker.

What follows for the design:

- **Nothing on the desk is a picture of a program.** Every icon and menu item runs the real
  thing. Soul City draws the same line between a prop and a bridge
  ([moollm's SOUL-BRIDGES.md](https://github.com/SimHacker/moollm/blob/main/skills/soul-city/SOUL-BRIDGES.md)).
- **Root, on purpose.** Your own Sun is yours to break, and breaking it loses nothing: the
  cities live on the server and a snapshot puts the machine back. The city's Sun on a shard is
  the table's, and tightened when a room wants that.
- **Found, not toured.** The way in is SimCity, and the rest is at the edges: the root pie
  menu, `~/README.txt`, the guides, the [easter eggs](EASTER-EGGS.md). Nothing a newcomer meets
  needs any of it; whoever goes looking keeps finding more.

What is on the work disk now, and what is still missing
([sparc-workbench.md](guides/sparc-workbench.md) has the details):

| | |
|---|---|
| NeWS | OpenWindows 3's `xnews`, and NeWS 1.1 on the cgthree |
| Self | runs under owm ([sparc-self.md](guides/sparc-self.md)) |
| PSIBER | `psiber` loads it; it writes into `systemdict`, which OpenWindows 3 makes read-only, so fixes are in progress |
| HyperTIES | its PostScript, MLisp, databases and C; the Forth parts need Sun Forth for SPARC |
| Sun Forth | missing, not found yet |
| NeMACS | UniPress Emacs 2.20 with Don's NeWS driver; under OpenWindows 3 it runs as a terminal editor for now, and its NeWS windows are next ([NEWS-WORKBENCH.md](sparcstation/NEWS-WORKBENCH.md#order-of-work), item 9) |
| HyperLook | [sparc-hyperlook.md](guides/sparc-hyperlook.md) |
| PizzaTool | OpenWindows 3's demo, on the disk in `/usr/openwin/demo/pizzatool` (its man page is dated 8 March 1991) |
| FrameMaker | 2.1.1 (August 1991), the NeWS version, with passwords for the emulated machines' host ids. It runs on OpenWindows 3 (Don tested it, 12 December 2026). It is built on The NeWS Toolkit and is the toolkit's showcase, and Stan Switzer wrote most of it (Don). It brings its own copy of the toolkit, `/home/framemaker/NeWS/tnt` (`init.ps` 23.57, 11 February 1991), and its own PostScript in `.fminit2.0/newslib`, mostly as tokenized `maker*.tok` files |
| The boot PROM | Stop-A to the `ok` prompt, OpenBoot's Forth, the line that became Open Firmware ([sparc-openboot.md](guides/sparc-openboot.md)) |

## The intentions

- **Fun and easy on its face, from the first click.** The game is SimCity's own, and its Tcl is
  ours to modernize: SimCity for X11 version 5.0 carries the full Tcl of the released 2.17, on
  the disk, loaded at start, and changeable while it runs. Nothing a newcomer meets should need the manual.
- **A vote per screen**, as SimCity has always counted players, so one workstation with two
  screens is a two-player game in one browser.
- **Accessibility first**: playable with a one-button mouse, a trackpad, two buttons, a keypad or
  a finger, with the pie menus still easy, and nothing that needs pointer lock or a chord.
- **Wide open by default**, a 1993 lab where everyone trusts everyone, and tightened, when a room
  wants it, at the switch, outside every guest.
- **What matters lives outside the guests**: cities saved on the server, trust rules in the
  router, limits on what reaches the real world. A guest can be broken and nothing is lost.
- **Cities on the server's Suns** (shards) as the main way, players' browsers as X terminals;
  player-hosted tables for two friends with no server; a school's server is a shard of its own.
- **Money buys server hours, never power in a city.** Game masters run their own shards; the
  commons pays for public tables; credit is social.
- **Every city's history, eventually, in git**: a commit per save, a branch per table.

## Layers you can switch between (Don, 12 December 2026)

The whole SPARCstation in the browser is the point, and the reference: the Sun's own look,
OpenWindows' fonts and window manager, a Unix machine of your own to log in to. Beside it go
cheaper layers, each running the same game a different way, to choose between by what a
player needs or is curious about:

| Layer | What runs | What it gives up | What it gains |
|---|---|---|---|
| The workstation | SunOS, OpenWindows, SimCity's binaries, emulated | load time, the joiner's CPU | everything as it was, a machine to log in to |
| An X server in the browser | the X protocol drawn by TypeScript; SimCity on a shard's Sun | the Sun's own server and window manager, a machine of your own | a fast start, a phone |
| Noticias, a NeWS CPU | a PostScript interpreter in TypeScript compatible with NeWS and OpenWindows, running the NeWS code itself (HyperLook, PSIBER, the pie menus) | binaries we can't change | code we can read, change and upcycle directly |
| Micropolis | the C++ engine in WebAssembly, a web UI | the 1993 program | lockstep rooms, many players, Soul City |

**Side by side, in lockstep where they can be.** Two layers can be fed the same input and
compared: the same X requests to the Sun's server and to the browser's, their pixels diffed;
the same PostScript to `xnews` and to Noticias, their canvases diffed; the same `.cty` loaded
into SimCity 2.17 and into Micropolis and run side by side, their cities compared month by
month, which shows how far the two engines have drifted apart (their random numbers differ, so
this one is alignment, not lockstep). Where they agree, the
cheaper one can stand in; where they differ, the difference is a bug in one of them or a fact
about the original worth knowing, and the reference says which. A player can switch layers in
the middle of a game, since the city is the same file in all of them.

## The designs, and what each owns

[sparcstation/PAGE-AND-GUEST.md](sparcstation/PAGE-AND-GUEST.md) owns the guest talking to the
page (a serial line from Tcl and NeWS, so Open on My Other Screen can show the screen), mouse
profiles for one, two or three buttons, a keypad and touch, and the `hostid` link that shows
SimCity's melting copy protection.

| Design | Owns |
|---|---|
| [VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md) | Addresses and names, fleets, the switch in the browser, trust levels, invites, screens and votes, links, leaving and reloads |
| This file, [below](#simcitynet-on-hacker-news-bridges-between-worlds-don-12-december-2026) | The Hacker News splash, the floor, the waiting room, schools, the projector, branching and tournaments, the host leaving, shards, paying for it |
| [SCREEN-VIEWS.md](SCREEN-VIEWS.md) | Several views of one screen anywhere on a page, cropped and clipped to a window's shape; the map advisor |
| [MNEMOPOLIS.md](MNEMOPOLIS.md) | Mnemopolis, the city of memory: the server's machines, the ways in, networks side by side, the name |
| [sparcstation/NEWS-WORKBENCH.md](sparcstation/NEWS-WORKBENCH.md), [sparcstation/UPCYCLING.md](sparcstation/UPCYCLING.md) | The workstation's disks, and the fixes to SimCity for X11 on them |
| MicropolisCore's [one-simcity-api.md](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/one-simcity-api.md) | The API every SimCity supports (city files, state, map, settings, chat), SimCityNet's adaptor to it, HyperLook SimCity on WASM Micropolis, and one city carried full circle through every SimCity |
| MicropolisCore's [lockstep-multiplayer.md](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/lockstep-multiplayer.md) | Micropolis engines in lockstep: determinism, the sequencer, checkpoints, rejoining, tables |
| MicropolisCore's [micropolis-role-sheets.md](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/micropolis-role-sheets.md) | Roles as sockets; characters as advisors and mayors |
| MicropolisCore's [command-timeline-git-branches.md](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/command-timeline-git-branches.md) | City history and branches in git |

## The order of work

Each step ends in something that can be shown.

1. **SimCity's Tcl, on one Sun, no network.** `res/simcitynet.tcl`, sourced at the end of
   `simcity.tcl` (`build.sh simcity5` puts it in `res/`): **Open on My Other Screen** in the SimCity menu, and
   a quitting player's budget vote cleared. Shown on the two-screen workstation: SimCity opens
   on the other screen without typing a display, and the two screens vote as two players. *Done on the disk, 12 December 2026*
   ([UPCYCLING.md](sparcstation/UPCYCLING.md#changed-on-purpose-simcity-for-x11s-tcl-modernized)),
   tested in every rebuild by `simcitynet-x11-other-screen.yml`; the remade snapshots are not
   uploaded to the live site yet.
2. **More Tcl, still one Sun**: the control port (Tcl from `192.168.60.1` only, on a socket),
   with a resign that reports each window's geometry and a reopen that puts them back; saving
   the city to a file the port can read back; votes made optional. Roles with allowances
   (tools, abilities, a region of the map to build in, bigger maps for several subdivisions) are
   a longer-term plan, in MicropolisCore's
   [micropolis-role-sheets.md](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/micropolis-role-sheets.md#allowances-tools-abilities-and-regions-don-12-december-2026).
   The socket is already in the game: DUX linked `tkrawtcp.c` into `res/sim`, so its Tcl has
   `connect [-server] address_spec`, `accept`, `filehandler f ?mode command?` and `shutdown`.
   `connect -server` with no address crashes SimCity, and so does `accept`, so SimCity dials
   out instead: the port's other end is Titan at `192.168.60.1`, with a TCP stack of its own.
   Built (16 December 2026): SimCity dials Titan's 7777 and the ttyb protocol runs on the
   connection, requests, events and saved cities
   ([VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md#titan-on-the-network-an-address-that-is-us-don-16-december-2026)).
   ttyb has retired as SimCity's control surface: the page, the recipe runner, the link and
   the probes all take SimCity's connection. Next, one machine runs SimCity for X11 and
   HyperLook SimCity side by side
   ([VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md#simcity-without-serial-lines-partly-built-don-16-december-2026)).
3. **The network in one tab**: the LANCE's rings carrying frames through the worker, the
   adapter at `.1`, the switch; two machines, `ping m1`. Built (13 December 2026,
   VIRTUAL-NETWORK.md): the switch is a SharedWorker, so the two machines can be in one tab or
   two. SimCity on m0 opens a second player on m1's display over it, `AddPlayer m1:0` by name,
   and each player's sounds play from their own machine's speaker, through the sound server
   `simcity-sound` starts there (13 December 2026,
   VIRTUAL-NETWORK.md#simcity-on-two-machines-13-december-2026), tested in every rebuild by
   `probe-simcitynet-addplayer.yml`.
4. **Two players**: two tabs, then two computers; Invite players, the join snapshot, `AddPlayer
   player1:0` through the control port, both players hearing their own sounds. Built for two
   tabs (14 December 2026, VIRTUAL-NETWORK.md#joining-a-game-14-december-2026): the page starts
   a room and shows its link; a tab from the link is player 1 and resumes
   `simcitynet-x11-guest`, a desktop with no SimCity; the host's page writes `join player1:0`
   on SimCity's connection to Titan, and `simcitynet.tcl` adds the player. The connection
   carries joins and names to SimCity, sent again each time it calls in, and both ways
   SimCity's console, requests and their answers, and SimCity's messages to the page. The page
   reads the city through it ([LINES.md](LINES.md#simcity-as-a-service-built)).
5. **A shard**: a headless Sun in Node running SimCity, two browsers' X displays reaching it
   over WebSockets; measured for tables per Sun, Suns per instance, and play over real
   distances.
6. **Seats that last**: a reload keeps the seat; the city saved on the server; a table that
   branches.
7. **The splash, the floor and the waiting room**, with the projector, views of the maps and
   the advisor; then Amsterdam, a city of the neighborhood around InterCHI '93, as the 1993
   proposal's "bridges between dijks" had.
8. **Lockstep Micropolis rooms**, and Soul City's characters in them.
9. **Mnemopolis**: the long-running machines and their networks.

The cheaper layers grow beside these, each checked against the workstation: an X server in the
browser after step 5 (it needs a shard to connect to), and Noticias as it learns NeWS.

## SimCityNet on Hacker News: Bridges Between Worlds (Don, 12 December 2026)

A design for a link Don can post, built for crowds walking up as they did at InterCHI '93 and
the Electric Carnival (above). The network under it, the players' names, the links that join a
room and the seats that outlast a reload, is in
[VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md#names-links-and-seats-don-12-december-2026).

### What the link does

The posted link is the splash, not a room. Most of the people who click it start a city of
their own and become its host; the post never puts a hundred people in one SimCity. Each city
is a room, its host invites whom they like, and the server carries only the meeting (or, on
shards, the cities themselves; see *Tables on the server's Suns*, below). The load
grows with the number of cities, which costs the server almost nothing, not with the size of
any one of them, which is where SimCity runs out (see *How it grows* in
[VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md#inviting-players-one-click-to-invite-one-link-to-join-don-12-december-2026)).

### The splash

One page, quick to read, that starts something with one click:

- **SimCityNet, 1993: Bridges Between Worlds.** Multi Player SimCity for X11, which Don wrote
  for DUX Software and showed at InterCHI '93, running on an emulated SPARCstation 2 with
  SunOS 4.1.3 and OpenWindows in your browser, one workstation each, the city running on the
  host's and drawn over X11 on everyone's, over a virtual Ethernet between browsers.
- A paragraph of the 1993 proposal, and the screenshots of it on a Sun, an SGI and an X terminal.
- Three doors, as at the conference:
  - **Build a city**: a name for yourself, a city (a new one, one of the 23 that come with it,
    or Amsterdam), and you are the host, with your invite link copied.
  - **Walk up to a city**: the floor (below), cities whose hosts want strangers.
  - **Watch the projector**: the floor's busiest city's maps, without running a workstation.
- Live counts: cities, players, projectors.
- What to expect: the workstation loads as a 7 MB snapshot, then the disk in 64 KB pieces as it
  is read; a desktop computer and a recent browser; headphones for the sound; and the mouse and
  keyboard captured while you play, until you let go of them the browser's usual way.

**Amsterdam** is a city to make: the 1993 proposal's model of the neighborhood near the
conference, laid out on the page, saved through the control port, and offered on the splash.

### The floor: walking up to a stranger's city

The floor is drawn as a room of tables, as the Interactive Experience was: each table with its
city's map spread out on it, live, and chairs around it with the players' names, empty chairs
to sit in, and the people watching standing around. Four chairs is the default, not a rule: a
host can set a bigger round table, or a long one, at whatever size the city can carry. A table's
map is its projector's picture for SimCityNet 1993, and the city itself, drawn by the engine in
the watcher's browser, for lockstep Micropolis.

**Slower is roomier.** What limits a 1993 table is the host's SimCity drawing everyone's
windows. A slower city (the Time menu: Pause, Slow, Medium, Fast) and fewer animations (the
Options menu's Animation, `DoAnimation`) mean fewer drawings each second for each player, so more chairs at the table,
and a city that waits while people talk, vote and bargain. Cozy is the point, not a compromise.

A host can mark their city open. The floor lists open cities: the name, the host's name, the
players and the seats free, the population and the year, and a small picture of the map that
the host's page sends every minute. **Walk up** joins as the next player. A host sets the seats
(four by default, plus a projector), and a full city offers its projector instead.

SimCityNet's own design already answers strangers: big decisions go to a vote, every player
sees every cursor, and the Talk line is shared. The host can also send a player away, as their
"I quit!" does: the host's page has SimCity resign that player's windows and the room drops
them.

### The waiting room: tourists on DM (Don, 12 December 2026)

DM let two people play Zork at once. Everyone else logged in anyway, chatted, waited, and
watched the players with `:OS`. A shared link can be that: a **waiting room** of any size, and
in it any number of **tables**, each a SimCityNet game with four seats.

- **The waiting room needs no workstation.** It is a page: the chat, the tables with their
  seats and who is in them, each table's projector picture and population, and a queue per
  table. Thousands can sit in it; it costs the server a WebSocket each.
- **Spying.** Pick a player at a table and watch their screen: their page sends a picture of
  its screen every second or two, as the projector does, to the server, and watchers load the
  latest. It is `:OS` for a SPARCstation, and like `:OS` it is open: everyone can be watched.
  Their Talk line and SimCity's messages scroll beside the picture.
- **One conversation.** A table's waiting room is the game's own room, and its chat is the
  game's Talk line: bridged through the control port (`DoSendMessage` to the players, with the
  speaker's name; SimCity's messages back out), so what the people waiting say scrolls in the
  players' Controls windows, and what the players say reaches everyone. The waiting take part
  before they ever sit down. When the gallery is large, the players can see it as a digest, or
  only what is addressed to them, so a crowd does not bury the game.
- **Seeing the city without a workstation.** The people waiting have the city on the web
  page: the date, population, funds, budget and the evaluation, the graphs, and the map
  overlays, from the same YAML and the same map pictures as the map advisor
  ([SCREEN-VIEWS.md](SCREEN-VIEWS.md)). They can follow everything and argue about it with
  nothing loaded but a page.
- **Roles that are not seats.** Someone in the room can stay out of the seats on purpose and
  be an advisor, a coordinator, a reporter writing the city's newspaper, or the teacher: the
  cast of SimCityNet's governance, which MicropolisCore's role sheets name (mayor, treasurer,
  planner, builder, reporter;
  [micropolis-role-sheets.md](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/micropolis-role-sheets.md)).
  A role is a name beside a person in the room's list, and whatever the table lets it do.
- **Taking a seat**, by the table's rule: the queue in order; a draw among those who want to
  play; the host or the teacher choosing; or turns, a seat changing hands every city year or
  every so many minutes. The one chosen says yes, the join snapshot resumes, and the table's
  SimCity opens on their screen. Someone who walks away from a seat for a while is asked whether
  they are still playing, and resigned if not.
- **Tables on the city's Sun.** A table's SimCity can run on a player's workstation, or on
  [Mnemopolis's](MNEMOPOLIS.md) headless SPARCstation on the server, as DM ran Zork for
  whoever was logged in. Then no player's tab holds the game, seats change hands without
  handing the city on, and a table's city lives as long as the server keeps it.
- **Bigger, slower tables.** Four is SimCityNet 1993's comfortable size, one SimCity drawing
  every player's screens. Cozy games of eight or sixteen, slower, with more talk, votes and
  negotiation, are what the other kind of table is for: Micropolis in WebAssembly, an engine in
  every browser and one stream of commands between them, where the watchers run the city too
  ([lockstep-multiplayer.md in MicropolisCore](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/lockstep-multiplayer.md)).
  One waiting room holds both kinds.

### In a school: its own server (Don, 12 December 2026)

This is the setup SimCity was always wanted for in classrooms, and the one Don's 1990s demos
and the OLPC Micropolis aimed at: constructionist learning, Papert's, where children learn by
building something shared and arguing about it. A class is a waiting room. Four at the
workstations, the rest watching the city on the page, advising, coordinating, reporting, voting,
and taking turns at the seats, with the teacher in the room, not over the shoulder.

A school runs it on its own server, with nothing outside:

- **Everything self-hosted**: the page, the emulators' files and snapshots, the room server,
  and TURN if the school's network needs it, in one container on a machine the school owns.
  The hyperties container is already that shape.
- **No accounts**: a name typed on the splash, a seat key in the tab, nothing kept about a child
  but what the class chooses to save (a city, its newspaper).
- **On the school's network only**: WebRTC connects browsers on one LAN directly, so a room on a
  school server never needs the internet. A server that is not on the internet cannot leak to
  it.
- **The advisors are optional**: the LLM advisor is off, or a model the school runs itself, or
  a service the school chooses; nothing is sent anywhere by default.
- **The teacher's controls**: who sits, for how long, pausing the city, quieting the gallery,
  saving the city and the class's chat as the day's work.

The lockstep Micropolis suits a whole class at the seats at once, slower and with more
negotiation; SimCityNet 1993 suits a few at the workstations and the rest around them, as at
InterCHI.

### The projector: watching without a workstation

The proposal's projector was a screen the whole room could see, showing maps and graphs so the
players did not spend their own screen on them. Here it is a seat with `view=maps`: a
workstation whose screen is the city's maps with their overlays, its graphs and the evaluation.
To many people at once it is sent as pictures, not as X: the projector's page sends its
screen to the server every few seconds and watchers load the latest picture, a webcam on the
projector, as the coffee pots of the early web were watched. A picture every few seconds can be
cached and served to any number of people. Players in the room can see it live as a WebRTC video
track of the canvas; that goes from the projector's browser to each watcher, so it suits a
handful. Its maps can also be cropped one by one into a page, as the map advisor does
([SCREEN-VIEWS.md](SCREEN-VIEWS.md)).

### A new table from here and now (Don, 12 December 2026)

When a table is full and the room is crowded, anyone in it can **open a new table from here**:
the city as it is this moment, branched, like a grocery store opening another checkout line.
Whoever opened it and the next in the queue take its seats, and anyone can walk over to watch.

- **One person says "branch"**, and a branch invite goes out on the room's chat: "Don branched
  Magere Brug at January 1923. Follow?" The first to click take the new table's seats; later
  clicks join its line. Nobody votes, and nobody has to follow.
- **Watchers hop freely** between the two rooms, since watching is a web page and costs no
  emulator; the two chats can show each other's lines, marked with their table.
- **Seeing the timelines diverge**: the two maps side by side, and the graphs of both cities
  drawn on one chart from the month they split, population and funds and crime in two colors.
  A seated player who hops gives up the seat, the same as leaving.

- **For SimCityNet 1993**, the branch is a save: the host's page saves the city through the
  control port (`sim SaveCityAs`, as the autosave does), and the new table's SimCity starts from
  it, on the first new player's workstation or on the city's Sun. The two cities share their
  past and go their own ways from that month.
- **For lockstep Micropolis** it costs nothing: a checkpoint at a tick and a new stream from it,
  and a branch can start from any earlier checkpoint as easily as from now.
- **Each table knows where it came from**: its parent table, the city date it branched at, and
  the save's sha1, kept by the room's server. On the floor a new table stands beside its
  parent, with a line between them, so the room shows its family tree of cities.

Storing every city's history and branches in a git repository, a commit per save and a branch
per table, has been the plan all along (MicropolisCore's
[command-timeline-git-branches.md](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/command-timeline-git-branches.md));
the lineage the server keeps is the first step toward it.

**Tournaments** are many branches at once: a bunch of tables branched from one save point,
competing on a goal, a rubric or a scenario (a scenario's own win rule, weighted measures from
the evaluation, or judges who are people or Soul City characters). For SimCityNet 1993 each
table loads the same save, and the judge reads every city's measures through the control port
at the deadline. On lockstep Micropolis every entry is a command log from the shared
checkpoint, so the server scores a replay, and the winner can start the next round. The design
is in MicropolisCore's
[lockstep-multiplayer.md](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/lockstep-multiplayer.md#tournaments-don-12-december-2026).

### When the host leaves

The city runs in the host's SPARCstation, so a host who leaves takes it with them, unless they
hand it on. A city file is small, and every player's workstation has SimCity on its disk, so
**Hand the city to...** sends the latest save to another player, whose page starts SimCity on
their own workstation, loads it, and adds everyone back. The new host keeps its number, and the
displays are open to the whole room, so nobody else has to do anything. A host who closes the
tab without handing on gets the same, done for them, by the player who joined first. The
host's tab has to stay open while the city runs; a tab in the background is slowed by the
browser, and so is the city.

### Tables on the server's Suns: shards (Don, 12 December 2026)

Simpler, and it scales: **the cities run on headless Suns on the server, and the players' pages
run only OpenWindows.** Each player's SPARCstation in the browser is an X terminal with a sound
server, which is what SimCityNet needed of a player's machine in 1993 anyway; SimCity runs on a
Sun in the server's machine room and opens its windows on their displays.

- **A shard** is a server instance running some number of headless SPARCstations (the emulator
  in Node, as the recipe runner already runs it, with no screen to draw), each running the
  SimCity of one or more tables. How many tables a Sun carries and how many Suns an instance
  carries have to be measured; in 1993 one workstation ran SimCityNet for all its players.
- **A star, not a mesh**: each player's page has one connection, a WebSocket to the shard, and
  the shard's router is the room's router. No WebRTC, no TURN, no NATs to get through. The
  table's Sun takes number 0, so `player0` is the city's machine and people are `player1` and
  up; traffic between players (`rsh player2`) goes through the star, and the room's trust
  level is enforced at that one router.
- **Nobody holds the city**: no host's tab to keep open, no handing the city on, no slowed
  background tab. A reload is only ever a player's: hold the seat, resign, add the display back.
  The city saves to the server on its own schedule.
- **It grows with the rooms**: when a room's chat fills, or someone branches, the new table goes
  on a running instance with room for it, or a new instance starts. Empty tables save and stop;
  empty instances shut down.
- **Distance**: X between the shard and a browser crosses the real internet, so shards go in a
  few regions and a table goes where its players are. SimCity was written for the networks of
  1993, so a hundred milliseconds should play; that has to be tried.
- **Animation is X traffic**: SimCity for X11 draws every tile that changes, blinking and
  turning ones included, as X requests to every display, so the animation can't be left to the
  player's side as the 2009 Flash client did (it is sliced at a different layer: the server sent
  map changes, with animated tiles folded into their groups, and the client animated them).
  Turning off Animation in the Options menu is the shard's way to cut it, at a cost to the look.

Another shape for a shard, or for a host's tab, is one Sun with a screen for each player, sent to
their browsers as pictures instead of X
([PLAYING-TOGETHER.md](PLAYING-TOGETHER.md#one-machine-many-screens-proposed-don-21-december-2026)).

Player-hosted tables, as in [VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md#inviting-players-one-click-to-invite-one-link-to-join-don-12-december-2026), stay for two friends with no server, and a
school's own server is a shard of its own.

### Paying for it: game masters and the commons (Don, 12 December 2026)

A shard costs real money by the hour, so the project can be paid for the way it is played:

- **Donate and run your own**: a donation becomes credits, hours of a four-seat shard that the
  donor runs as **game master**: picking the city, the speed and the trust level, who sits and
  who waits, whether branching is allowed, and when to save.
- **Or donate to the commons**: hours for public tables, open to anyone and under all their
  players' control, as any table on the floor.
- **Credit is social, not power**: a table can show whose beer money keeps it running, if the
  donor wants their name on it. Players see who bought the next round of servers, and like to
  play with them. Money buys server hours and nothing inside a city: no votes, no funds, no
  seats in someone else's game.
- **A fuel gauge**: once a table-hour's cost is measured, the floor shows it, and how many hours
  the commons have left, so the donations and what they buy are in plain sight.

### What it costs on hyperties.org

- **Files**: each visitor fetches the emulator, a 7 MB snapshot and the parts of the disk they
  read, once, then from their browser's cache. These are fixed files with sha1 names that can
  be cached anywhere.
- **The meeting**: a WebSocket per person while they are in a room, a few small messages a
  minute.
- **Relayed traffic**: only for the pairs whose NATs need TURN. TURN needs a cap per room and
  in total, so that it fails as "this pair can't connect", not as the server's bandwidth.
- **Projector pictures**: one upload every few seconds per projector, served from the cache.
- **Shards**: the instances running the cities, by the hour, and the X traffic to every player;
  paid for by game masters and the commons (above).

### The order of work, after the network

1. The control port in `simcity.tcl`, and **Invite players** and the join snapshot. Open on My
   Other Screen through the port.
2. Leaving: the two-tab test, then the resign, the sink or the restart.
3. Saving the city through the port; starting again from the save; handing the city on.
4. The splash, with **Build a city**.
5. The projector, and its pictures.
6. The floor, with open cities, seats and **Walk up**.
7. Amsterdam.
8. Shards: a headless Sun in Node with SimCity and two browsers' X displays over WebSockets,
   measured for tables per Sun and Suns per instance; then starting and stopping instances,
   and credits.
