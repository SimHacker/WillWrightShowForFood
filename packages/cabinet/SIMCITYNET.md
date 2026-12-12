# SimCityNet: where it is going, and the order of getting there

Don's plan of 12 December 2026, gathered from the designs it is spread across. Each design owns
its details; this file owns the destination, the intentions that decide between choices, and
the order of work.

## The destination

A link posted on Hacker News opens a floor of tables, the InterCHI '93 Interactive Experience
again ("Bridges Between Worlds"): each table a live city with its map spread out, its seats, and
the people standing around it. You walk up and sit down, and you are playing Multi Player
SimCity for X11 as it was in 1993, on a SPARCstation in your browser, with the game's own
windows, voting, talk and sounds; or you watch, chat, wait for a seat, advise or teach. A
crowded table branches into a new one, from here and now. Schools run their own floor on their
own server. The same rooms later run Micropolis engines in lockstep, for big slow cozy games, and
Soul City's characters sit in them as advisors and mayors. It is all one live emulated network,
the same one Mnemopolis's machines are on: ITS and Zork, MUD at Essex, the PDP-7 and PIXIE,
NeWS and HyperLook.

## The intentions

- **Fun and easy on its face, from the first click.** The game is SimCity's own, and its Tcl is
  ours to modernize: the full Tcl of the released 2.17 is on the disk, loaded at start, and
  changeable while it runs. Nothing a newcomer meets should need the manual.
- **One person, one vote**, however many screens they have.
- **Wide open by default**, a 1993 lab where everyone trusts everyone, and tightened, when a room
  wants it, at the switch, outside every guest.
- **What matters lives outside the guests**: cities saved on the server, trust rules in the
  router, limits on what reaches the real world. A guest can be broken and nothing is lost.
- **Cities on the server's Suns** (shards) as the main way, players' browsers as X terminals;
  player-hosted tables for two friends with no server; a school's server is a shard of its own.
- **Money buys server hours, never power in a city.** Game masters run their own shards; the
  commons pays for public tables; credit is social.
- **Every city's history, eventually, in git**: a commit per save, a branch per table.

## The designs, and what each owns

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
   typing a display. *In progress.*
2. **More Tcl, still one Sun**: the control port (Tcl from `192.168.60.1` only, on a socket),
   with a resign that reports each window's geometry and a reopen that puts them back; saving
   the city to a file the port can read back; votes made optional and tools given to roles, from
   the OLPC designs.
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
