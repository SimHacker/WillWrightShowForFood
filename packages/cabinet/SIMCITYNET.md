# SimCityNet: where it is going, and the order of getting there

Don's plan of 12 December 2026, gathered from the designs it is spread across. Each design owns
its details; this file owns the destination, the intentions that decide between choices, and
the order of work.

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
([VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md#simcitynet-on-hacker-news-bridges-between-worlds-don-12-december-2026)),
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
  ours to modernize: the full Tcl of the released 2.17 is on the disk, loaded at start, and
  changeable while it runs. Nothing a newcomer meets should need the manual.
- **One person, one vote**, however many screens they have.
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
| [VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md) | Addresses and names, fleets, the switch in the browser, trust levels, invites, screens and votes, the Hacker News splash, the floor, the waiting room, schools, the projector, leaving, branching, reloads, shards, paying for it |
| [SCREEN-VIEWS.md](SCREEN-VIEWS.md) | Several views of one screen anywhere on a page, cropped and clipped to a window's shape; the map advisor |
| [MNEMOPOLIS.md](MNEMOPOLIS.md) | Mnemopolis, the city of memory: the server's machines, the ways in, networks side by side, the name |
| [sparcstation/NEWS-WORKBENCH.md](sparcstation/NEWS-WORKBENCH.md), [sparcstation/UPCYCLING.md](sparcstation/UPCYCLING.md) | The workstation's disks, and the fixes to SimCity for X11 on them |
| MicropolisCore's [lockstep-multiplayer.md](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/lockstep-multiplayer.md) | Micropolis engines in lockstep: determinism, the sequencer, checkpoints, rejoining, tables |
| MicropolisCore's [micropolis-role-sheets.md](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/micropolis-role-sheets.md) | Roles as sockets; characters as advisors and mayors |
| MicropolisCore's [command-timeline-git-branches.md](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/command-timeline-git-branches.md) | City history and branches in git |

## The order of work

Each step ends in something that can be shown.

1. **SimCity's Tcl, on one Sun, no network.** `res/simcitynet.tcl`, sourced at the end of
   `simcity.tcl` (`build.sh simcitynet`): votes counted by person, and **Open on My Other
   Screen** in the SimCity menu. Shown on the two-screen workstation: one person on both
   cgthrees builds a nuclear plant with no vote, and opens SimCity on the other screen without
   typing a display. *Done on the disk, 12 December 2026*
   ([UPCYCLING.md](sparcstation/UPCYCLING.md#changed-on-purpose-simcity-for-x11s-tcl-modernized)),
   tested in every rebuild by `simcitynet-x11-other-screen.yml`; the remade snapshots are not
   uploaded to the live site yet.
2. **More Tcl, still one Sun**: the control port (Tcl from `192.168.60.1` only, on a socket),
   with a resign that reports each window's geometry and a reopen that puts them back; saving
   the city to a file the port can read back; votes made optional. Roles with allowances
   (tools, abilities, a region of the map to build in, bigger maps for several subdivisions) are
   a longer-term plan, in MicropolisCore's
   [micropolis-role-sheets.md](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/micropolis-role-sheets.md#allowances-tools-abilities-and-regions-don-12-december-2026).
3. **The network in one tab**: the LANCE's rings carrying frames through the worker, the
   adapter at `.1`, the switch; two machines in one page, `ping m1`.
4. **Two players**: two tabs, then two computers; Invite players, the join snapshot, `AddPlayer
   player1:0` through the control port, both players hearing their own sounds.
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
