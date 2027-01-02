---
status: draft
character_id: jason-scott
public: true
---

# Networking: multiplayer emulation

*Don's notes, questions and ideas for talking with Jason Scott. Not Jason Scott.
[The agenda](talk-agenda.md).*

## What Don thinks

Most of the software worth preserving from the 1970s to the 1990s was made for more than one
person: time-sharing systems with a terminal per user, MUDs, networked workstations, X windows
opened on a colleague's screen, games that dialed up. Emulation that runs one machine for one
visitor shows the machine but loses what it was for. The Machine Room's machines are networked
now, each player's browser running their own machines, and the network between them made of the
same parts as a real one: Ethernet frames, addresses, `rlogin`, X11, sendmail.

## How it works today

- Each emulated SPARCstation has an Ethernet adapter that plugs into a switch in the page. Two
  tabs, or two screens at one computer, are already a network.
- Players in different browsers join a **room** by link. A small server introduces them; their
  machines then talk directly over WebRTC data channels, encrypted. When a direct path fails, a
  TURN relay on hyperties.org carries it (live since 16 December 2026).
- **Multi Player SimCity** (DUX, 1994) runs over it: a second player's SimCity windows open on
  their own screen as X11 clients of the first player's simulation, and expensive builds, new
  maps and disasters go to a vote. [The quick start](../../packages/cabinet/guides/multi-player-simcity.md)
  has how to play; Don's [2016 demo on Linux](https://www.youtube.com/watch?v=_fVl4dGwUrA) shows
  the game.
- The page's adapter answers DNS, mail and the web from inside the room, and nothing reaches the
  real internet.

## Questions for Jason

1. Has the Archive ever had multiplayer in an emulated item? Netplay in MAME or DOSBox, two
   visitors in one game? What stopped it?
2. Would the Archive run a room server and a TURN relay, or leave that to others?
3. Which items in the collections were multiplayer and lost the most by being single-player?
   BBS doors, MUDs, null-modem and IPX games?
4. How should a recorded session be kept? As video, as input logs that replay in the emulator, or
   both?
5. Does an audience count: people watching a game in progress without playing?

## Ideas

- **Terminals on ITS for everyone in the room**: one PDP-10, each visitor a terminal, `:WHO`,
  `:SEND`, Zork with a crowd watching.
- **MUD from the browser**: Essex MUD on TOPS-10 with players at their own terminals, the way it
  was played at Essex and over JANET. It builds and runs on the Machine Room's KA10 under TOPS-10
  6.03, with five changes for the KA10; one player can make a persona and walk into the Valley,
  and two players at once is the next thing to try
  ([PDP10.md](../../packages/cabinet/PDP10.md#mud-on-a-ka10-under-tops-10)).
- **TinyMUD and LambdaMOO, running now**: the NeWS workstation, a SPARCstation 2 running SunOS 4.1.4,
  has TinyMUD 1.5.5 and LambdaMOO 1.8.1 installed, built on the machine with its own gcc, and
  started at boot: `telnet localhost 4201` for TinyMUD, starting from the original universe's
  core, and `telnet localhost 7777` for the MOO, with LambdaCore
  ([UPCYCLING.md](../../packages/cabinet/sparcstation/UPCYCLING.md)). Another player in the room,
  on a SPARCstation of their own, reaches the same MUD over the room's network
  ([VIRTUAL-NETWORK.md](../../packages/cabinet/VIRTUAL-NETWORK.md#rooms-players-over-webrtc-13-and-14-december-2026)).
  What's next is a terminal in the page with no machine behind it, connecting through Titan's TCP,
  so visitors can join with nothing but a browser tab.
- **Apple ][ modem cards**: two Apple ][s dialing each other through the room, then a BBS.
- **Look over my shoulder**: watch a player's screen live, without running anything, for teaching
  and for audiences (OBS, a stream).
- **Lockstep or host-and-views**: two ways to share one simulation. SimCity's X11 sharing is the
  second, and it is how the original worked.
- **Sessions as items**: a recorded game, kept with the software that played it.

## Seeds

- "Most of what you've preserved was made for more than one person. What would it take for the
  Archive to show that part?"
- "Two people, two browsers, one SimCity, with votes. Want to play a round?"
- "Who should run the relay, if multiplayer emulation became a library service?"
