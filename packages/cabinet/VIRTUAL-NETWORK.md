# The cabinet's network: every machine one address, every cabinet its own

This is a design (Don, 12 December 2026). One virtual network for all the cabinet's machines and
apps, first so Multi Player SimCity for X11 can put a second player on another person's
SPARCstation, and then for whatever else wants a wire: [tiny-mabell's](TINY-ARPA.md) phone calls,
ITS and its Chaosnet, NeWS clients reaching `xnews` from outside the machine.

Two requirements shape it:

- **Find each other through hyperties.org, then talk directly**, over the LAN when both are on
  one, and through the internet otherwise, with the server carrying traffic only as a last resort.
- **Leave the machines as they are.** Every snapshot of the NeWS workstation is `bongo`, at
  `192.168.60.2`, with Ethernet `8:0:20:0:0:1`. Resumed in two cabinets they are identical, and
  a snapshot cannot be given a new address without being made again. So the guests keep their
  one address, and the cabinet around each makes it unique on the wire, as NAT does.

## The transport: WebRTC, met through the server

RTSP is for streaming media; the modern way for two browsers to talk directly is **WebRTC data
channels**. The browsers meet through a server ("signaling"): each sends the other an offer and
answer and its ICE candidates, the ways it might be reached. ICE then tries them all and keeps
the best that works:

- **On the same LAN**, the host candidates connect directly. (Browsers hide local addresses
  behind mDNS `.local` names, which still resolve on a LAN.)
- **Across the internet**, a STUN server tells each browser its public address, and most home
  NATs let the two connect directly.
- **Through NATs that will not**, a TURN server relays. That is the only case where traffic goes
  through hyperties.org.

What goes over the server is only the meeting: a room name, who is in it, and the offers and
candidates. That is a WebSocket in the hyperties container, beside `/api`: join a room, get a
number, hear who joins and leaves, and pass messages to one peer. STUN can be a public one at
first; TURN is coturn on the VM, with its ports opened in the firewall, when someone needs it.

The data channel for a network is **unordered and unreliable**, as Ethernet is: a lost or late
frame is the guests' TCP's business, and waiting for a retransmission in the browser would only
add delay. A serial line or a phone call (tiny-mabell) takes a reliable, ordered channel.

WebRTC is only for what leaves the browser. Machines in one browser, in one tab or many, talk
through a **switch** there, and never touch the network or the server. Where a machine is
decides how its frames go; its address only says who it is (see *Fleets*, below).

## The adapter: a router and 1:1 NAT in each cabinet

Each cabinet's network card (for the SPARCstation, the emulated LANCE) is not plugged into a
shared Ethernet. It is plugged into the cabinet's **adapter**, outside the guest, which is a
small router:

- **Inside, nothing changes.** The guest is always `192.168.60.2`. Its `/24` is its owner's own
  network, their **fleet**: their machine *m* is `192.168.60.(10 + m)`. Everyone else's machines
  are on other networks, through the router at `192.168.60.1`: player *p*'s machine *m* is
  `10.0.`*p*`.(10 + m)`. The host part is the same on both, as an office's machines keep theirs
  behind its NAT.
- **Outgoing**, the adapter takes the IP packet out of the Ethernet frame and rewrites the source
  address from `.2` to its own: `192.168.60.(10 + m)` to its fleet, `10.0.`*p*`.(10 + m)` to the
  room. Then it hands the packet to the switch, for the machine whose address is the
  destination.
- **Incoming**, it rewrites the destination back to `.2` and hands the guest a frame addressed
  to its own Ethernet address.
- **ARP**: when the guest asks who has `.12`, or the router `.1`, the adapter answers with a
  made-up Ethernet address for it (proxy ARP). The guests never see each other's Ethernet
  addresses, so that every one is `8:0:20:0:0:1` does not matter. Only IP crosses the wire; it
  is a routed network, not a bridged one. The guest needs a default route to `.1`
  (`route add default 192.168.60.1 1` in `/etc/rc.local`) for the room's addresses.
- **Checksums**: the IP header's, and TCP's and UDP's (their pseudo-header includes the
  addresses), are updated for the rewritten address (RFC 1624, incremental).
- **Addresses in the payload**: X11, telnet, rlogin, rsh and NeWS carry none. FTP's `PORT` and
  `talk` do; they get a rewrite when someone needs them.

Because every cabinet numbers the others the same way, one `/etc/hosts` serves all of them, on
the disk once:

| Name | Address | Is |
|------|---------|----|
| `m0`, `m1`, ... | `192.168.60.10`, `.11`, ... | my own machines |
| `player1` | `10.0.1.10` | player 1's first machine, their workstation |
| `m2.player1` | `10.0.1.12` | player 1's machine 2 |

There is no limit of two, and no snapshot per player or per machine: any number of cabinets
resume the same snapshot, and each is `m`*m* to its owner's other machines and
`m`*m*`.player`*p* to everyone else. SimCity's Add Player... takes `player1:0`.

The adapter is also the network's router, `192.168.60.1`, to services that are not machines:
a time server, tiny-tip, a telnet bridge to an operator's list of real hosts. Never an open relay.

## Fleets, and the switch in the browser (Don, 12 December 2026)

A player can run several machines: a SPARCstation for SimCity, another for NeWS, ITS on a
PDP-10, all in one browser, in one tab or several. These are their **fleet**, their own
network. One scheme names them all, with a relative form for a player's own, as `localhost`
and a host's own name reach the same machine:

- **Who a machine is** is its owner and its number: the player number is the room's, and the
  machine number the fleet's, given by the switch as machines start. Machine 0 is the first,
  the workstation; `player1` is short for `m0.player1`.
- **My own machines** are `m`*m* on my own network, whether or not I am in a room, and keep
  their addresses when I join one, leave it, or take another number. Connections inside a fleet
  never break because of the room.
- **The world's name** is DNS-shaped, `m2.player1.magere-brug-k3x9`, for the page, the server
  and links, as for players.

**How a frame goes** depends only on where the destination is, and the guests cannot tell:

- **In this browser**, in this tab or another: the **switch**, a `SharedWorker` for the
  origin. Each machine's worker registers its owner and number with it. On a machine's first
  frame to another, the switch gives the two workers a `MessageChannel`, and after that their
  frames go from worker to worker as transferred `ArrayBuffer`s, batched per slice of
  emulation, through no page and no server. A frame to my own address from my other machine
  (`player1` from player 1's `m2`) turns around in the switch.
- **In another browser**: the switch hands it to the **uplink**, the one tab of the browser
  that holds its WebRTC connections, chosen among the open tabs with `navigator.locks` (a
  worker cannot hold an `RTCPeerConnection`). However many machines a player runs, their
  browser has one connection to each other player's browser.
- **Elsewhere on the LAN, or the internet**: WebRTC, as above, LAN first.

**Two players in one browser**, as when one person tries a game in two windows, are two
fleets that happen to share a switch: still `player0` and `player1` to each other, with the
frames turned around locally. Ownership comes from the page (`fleet=new` in a link starts
another), not from where the machines run.

**A fleet across computers**, a player's desktop and laptop, is one player in two browsers:
the room's server introduces their uplinks as it introduces players, and their machines keep
their numbers.

**Other networks** fit the same numbers. Chaosnet's addresses are a subnet and a host, eight
bits each: a player's subnet and their machine, as MIT's machines had theirs.

## Wide open, on purpose (Don, 12 December 2026)

Inside a room, every machine trusts every other, as a 1993 lab did: `+` in `/etc/hosts.equiv`
and `/.rhosts`, root with no password, the ptys marked `secure` in `/etc/ttytab`, and `xhost +`.
Anyone in the room can `rlogin player1`, open windows on their screen, or play them a sound:

```sh
rsh player1 "cat /home/SimCity-X11/res/quack.au > /dev/audio"
```

That is the fun part, and it stays: it is all a simulation. What a player can break is a
machine in someone's browser, and everything that matters lives outside the guest. A reload
brings back the snapshot, and the host's city is saved in the page, not only on the guest's
disk. Firewalls and passwords can come later, as a room setting, if open rooms on the floor
need them.

### The meta game

A room of trusting machines is a game of its own, a distributed Core War (Dewdney's, in
Scientific American, May 1984) played with the real tools of the time: `rsh`, `xhost`,
`/dev/audio`, windows opened on someone else's screen. It is also the network as it was. A TIP
asked nobody for a password until the TACs got logins in the 1980s; Americans came across the
ARPANET to play MUD at Essex; ITS let tourists log in and watch the hackers work. A room can be
set in that time on purpose, with its etiquette and its pranks, and its history: the worm of
November 1988 went through exactly this kind of trust between Suns and VAXen, and a sealed room
could show how, on machines where nothing real is at stake.

### Tightening it, for production work

A room's trust is a setting the host picks at the door, and the floor shows it on the table:

- **Lab, 1993**: wide open, as above. The default for play.
- **Campus**: each player's machines trust only their own fleet. Root has a password,
  `/etc/hosts.equiv` and `/.rhosts` are empty, and `xhost` lists only the room's host, so
  SimCity can open its windows and nothing else can.
- **Production**: as campus, and the switch passes only what the room needs between players:
  X from the host to each player's display, and the sound server's connections. Logins and
  everything else across players are dropped.

The rules that count live in the switch and the room's router, which are the page's and the
server's and outside every guest, so nothing a player does inside a machine can loosen them. The
settings in the guests (passwords, `hosts.equiv`, `xhost`) are a build step for each level, and
they make a tight room behave correctly, rather than make it safe.

What does need limits is what reaches the real world, all of it outside the guests:

- **The adapter's services at `.1`** reach only what the operator lists, and never relay to the
  internet at large.
- **The server**: rooms, messages and TURN bandwidth have caps per person, per room and in
  total; the advisor's LLM calls have a budget.
- **Your own speakers and screen**: the page's mute and its pointer and keyboard release are
  the player's, and nothing in a guest can take them away.

## For SimCity on two SPARCstations

1. The LANCE's transmit and receive connected through the worker to the page's adapter. Its
   rings have not carried real traffic yet; the first `ping` tests them.
2. The adapter and the switch: two machines in one tab, `ping m1`, then two tabs as two
   players, `ping player1`.
3. On the disk: `/etc/hosts` as above, the default route, the room's trust (above), and a way
   for the second cabinet to allow the first on its display (`xhost +player0`) and start SimCity's sound server
   (`res/sounddev`) on its display, so the second player hears their own sounds: a launcher, or
   a step the page runs on joining.
4. Add Player... `player1:0` from the first cabinet's SimCity. Both hear their sounds: SimCity's
   `send` to the `Sound` interpreter goes through each player's X server to that player's own
   sound server.
5. The room's WebSocket on hyperties.org, and WebRTC: two computers.
6. TURN, if a pair of NATs needs it.

In the page, a Network node: join a room by name or link, who is in it, each cabinet's number and
address, and what is crossing.

## Inviting players: one click to invite, one link to join (Don, 12 December 2026)

The guest's address never changes, so a link has nothing to set but the room: the room's server
gives each player who joins their number, and with it their machines' addresses. A link can ask for a number
(`n=3`), for a name that should stay put. The room goes in the fragment, not the query
(`…/simcitynet-x11-join/#room=k3x9q`), so it stays out of the server's logs and a reload keeps it.

**The host.** The SimCity page has **Invite players**. It makes a room, joins it as player 0, and
copies the link to the clipboard. That is all the host does; they keep playing.

**A player joining** opens the link. The page resumes a second snapshot, `simcitynet-x11-join`:
the same workstation with OpenWindows and olwm up, no SimCity, the display open to the room
(`xhost +`; the room is the boundary of trust, and it is a sandboxed machine), and SimCity's
sound server already running on it, idle until a sound comes. The page joins the room and tells
the host its display is up. Nothing is typed on the joining machine.

**SimCity is told to open the display without the screen.** Add Player... is `AddPlayer
$display` in `simcity.tcl`, and SimCity's Tcl has the socket commands its sound server uses
(`connect -server`, `accept`, `filehandler`). So a few lines in `simcity.tcl` listen on a port
for Tcl from the adapter, `192.168.60.1`, and nobody else. When a player's display is up, the
host's page sends `AddPlayer player`*n*`:0` there, and SimCity's windows open on the new
player's screen, with "Added a player on X11 Display" in everyone's Controls window. The host's
pointer, keys and focus are not touched. Typing on the Talk line would do the same, but it takes
the focus and the pointer from whoever is playing, and needs the field found on the screen; it
stays for trying things by hand. The port can talk back, too: a SimCity menu item "Invite
Players..." could ask the page for the link.

**A display for watching.** A link with `view=maps` joins as a screen of map windows: after
`AddPlayer`, the host sends the Tcl that opens more Overall Map windows on that display, each
with its own overlay (population, traffic, pollution, crime), and tiles them, as Don's 1990s
screenshots of it on a Sun, an SGI and an X terminal had one display of nothing but maps.

**More than one screen.** A workstation with two framebuffers is one X display with two
screens, so a player's screens are `player1:0.0` and `player1:0.1` (`player1:1` would be a
second X server). Joining opens SimCity on screen 0. Add Player... asks for no vote: anyone can
type any display into it, and `DoNewPlayer` calls `AddPlayer` at once. But it takes the
dialog, typing the right name, and knowing it. The shortcut, in `whead.tcl` and
`simcity.tcl`:

- **Open on My Other Screen**, under Add Player... in the SimCity menu, takes this window's
  display from `winfo screen`, keeps the host and display (`player1:0`), and calls `AddPlayer` on
  the first of its screens with no SimCity on it yet. If there is none, it says so on the Talk
  log. **Open Maps on My Other Screen** does the same and then fills that screen with maps, as a
  projector does.
- The same proc is what the page calls through the control port, so a player's page can offer
  it under their screens, and `view=maps` on a second screen is a one-player projector.
- It only reaches the player's own display. Opening SimCity on someone else's screen is the
  room's business, an invite, though Add Player... and the Talk line still let anyone do it
  by hand.

**Votes are by person, not by window.** SimCity counts a player per set of windows:
`UpdatePlayers` gives `sim Players` the length of `HeadWindows`, `NeededVotes` is that less
`FreeVotes`, and `DoVote` records the voting head. With two screens a player would have to
vote twice, and a quit needs every head. The fix: `UpdatePlayers` counts the distinct hosts in
the heads' displays (the part before the colon, with `""`, `unix` and the host's own name
all meaning `player0`), `DoVote` and `IsVotingFor` record and check a head's host, and a vote
cast on one screen lights the button on all of that player's screens. "I quit!" still closes
the windows on one screen, and the player is gone when their last one is.

**How it grows.** Players only need the host, so the network is a star: each joiner has one
WebRTC connection, to the host, and the host one to each. Two is the usual game and a few more
are fine. A link posted to Hacker News would find these limits, roughly in this order:

- **SimCity's file descriptors.** Each display is a connection, and SunOS 4 gives a process 64
  descriptors (the sound server's trace showed `getdtablesize () = 64`); SimCity's own files and
  sockets take some, so about 55 players. `limit descriptors 256` in the launcher raises it to
  SunOS's most.
- **The host's emulated SPARCstation.** One SimCity draws every player's views on one SS2's
  CPU and sends them over one emulated 10 Mbit Ethernet; it slows as players join, as it did on
  real networks.
- **The host's browser**, with a WebRTC connection per player, and the TURN relay for players
  behind NATs that need it.
- **Addresses**: 256 players in a room (`10.0.0` to `10.0.255`), 245 machines each.

Every joiner runs a whole SPARCstation in their own browser to be an X terminal. That costs them,
not the host or the server.

## SimCityNet on Hacker News: Bridges Between Worlds (Don, 12 December 2026)

A design for a link Don can post, built around the walk-up demo he gave at the InterCHI '93
Interactive Experience in Amsterdam, whose theme was "Bridges Between Worlds": two networked
SGI Indigos and anyone who came by. His proposal
([SimCityNet: a Cooperative Multi User City Simulation](../../characters/will-wright/sources/1993-interchi-simcitynet-proposal/article.md))
carried the theme through: "bridges between players" (talk, sound and shared cursors),
"bridges between brands" (one game played across SPARCs, Indigos and X terminals), "bridges
between dijks" (a model of the Amsterdam neighborhood near the conference), and a video
projector showing the city's maps and graphs to the whole room.

### The Electric Carnival, Lollapalooza '94 (Don, 12 December 2026)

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
splash and the floor, sober or not: brief, self-contained experiences; interface images larger
and clearer than normal; clear signs; facilitators to help people choose; the show keeping
track of time for them; something to take home, a printout tied to a survey; no heavy-handed
crowd control ("Humor? Costumes?"); and above all, set them up for success, since they "don't
want to fail, especially in public." On the
floor, the waiting room's teachers and advisors are the facilitators, and a seat's first
minute should already be fun.

### What the link does

The posted link is the splash, not a room. Most of the people who click it start a city of
their own and become its host; the post never puts a hundred people in one SimCity. Each city
is a room, its host invites whom they like, and the server carries only the meeting (or, on
shards, the cities themselves; see *Tables on the server's Suns*, below). The load
grows with the number of cities, which costs the server almost nothing, not with the size of
any one of them, which is where SimCity runs out (see *How it grows*, above).

### Names: a room, a number, a name in the room, a name in the world

- **The room** is named when its host starts it: an Amsterdam bridge and a few random letters
  (`magere-brug-k3x9`), easy to read aloud and hard to guess.
- **The player number** is given by the room's server: the host is 0, and each who joins takes
  the next free one. It is their network's address, `10.0.`*n*`.0`, with their workstation at
  `10.0.`*n*`.10`.
- **The name in the room**, `player0`, `player1`, ..., is what the guests use: `/etc/hosts` maps
  it to the address, the same in every cabinet, so it means "player 3 of the room I am in", as a
  short name in DNS means a host in the search domain. SimCity's player list and its "Added a
  player on X11 Display" say `player3:0`.
- **The name in the world** is DNS-shaped, the most specific part first:
  `player3.magere-brug-k3x9`, or for one of their machines `m2.player3.magere-brug-k3x9` (see
  *Fleets*). The page, the server, links and logs use it, and nothing in the
  guest has to know it. If guests one day need to reach another room ("bridges between
  worlds", literally a display in one room opened by a SimCity in another), the adapter at
  `.1` can answer name lookups for these names and give each foreign cabinet a local address,
  as it does for its own room. SunOS 4 looks up names in `/etc/hosts` and NIS unless its
  libc is changed to use the resolver; that has to be tried before anything depends on it.
- **A person's own name**, typed on the splash, is the page's: the room's list of players shows
  it beside the number. SimCity could show it too, if the host's page sends it to a few lines of
  Tcl that the Talk line and the player list read.

### The links

The address bar is always the invite. Copying it and sending it to someone invites them, so
nothing secret goes in it.

| Link | Does |
|------|------|
| `/simcitynet` | the splash |
| `/simcitynet#room=magere-brug-k3x9` | join that city as the next player |
| `…#room=magere-brug-k3x9&view=maps` | join as the city's projector: a screen of maps |
| `…#room=magere-brug-k3x9&n=3` | ask for player 3, a seat that should keep its name |

Each seat has a key from the server, kept in the tab's `sessionStorage`. A reload in the same
tab claims the same seat and number again; a copied link takes a new seat.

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

### When someone leaves

Tk 3 cannot close an X display (SimCity's `CloseDisplay` is empty), and Xlib's default on a
broken connection is to print "XIO: fatal IO error" and exit, which would end the game for
everyone. So leaving has to be handled before the connection breaks:

- **Closing the tab or Quit.** The page tells the room as it goes (`pagehide`), and the host's
  page has SimCity resign that player's windows (`DoIResign`, as "I quit!" does). The display's
  connection is left open with nothing drawn on it. The adapter never sends a reset for the
  departed address; its packets are dropped.
- **A crash or a lost network.** The room hears of it when the peer's connection closes. Until
  SimCity resigns the player it may be writing to a display that will never answer, and a full
  socket buffer would stop SimCity, control port and all. The adapter can prevent that: it
  sees every packet, so for a departed address it can answer as a TCP sink, acknowledging
  what SimCity sends so its writes never block. Requests that wait for a reply would still
  wait. Testing on two tabs comes first: close a joiner's tab during a game and see what
  SimCity does, then decide between the sink and letting SimCity exit and starting it again.
- **The city outlives a crash.** The host's page saves the city through the control port
  every few minutes (`sim SaveCityAs`, the file read back over the port) and keeps it in the
  browser. If SimCity exits, or the host reloads, the page resumes the host snapshot, loads the
  city (`sim LoadCity`) and adds back the players still in the room.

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

### A reload keeps your seat (Don, 12 December 2026)

Could packets wait for a reloaded page, as TCP waits out a network that drops for a moment? For
a dropout, yes; for a reload, no, and the difference decides where resilience goes.

- **A dropout** (Wi-Fi gone for ten seconds, WebRTC reconnecting) leaves both machines running.
  The guests' TCP does what it did on any 1993 network: what was lost is sent again, the
  connection carries on, and nothing above it notices. SimCity stalls while it waits to write
  to that display, for everyone, as it did on real networks. A dropout of seconds needs nothing
  but WebRTC reconnecting to the same peer. (If the stall ever matters, the host's adapter
  could take over delivery for the gap, acknowledging SimCity's data and passing it on when the
  player is back, as satellite links' TCP proxies do. Not soon.)
- **A reload** ends the page, and with it the player's whole SPARCstation: its kernel's TCP
  connections and its X server's windows. There is nothing left for queued packets to reach.
  Resuming the machine from an earlier snapshot would not help either: its TCP and X state would
  be behind SimCity's, and the connection would be reset.

So resilience lives at the seat, not the packet. A reload is leaving and coming straight back:

1. The room sees the player's connection go and holds their seat, their number and their
   address for a while (a couple of minutes), as the seat key in the tab's `sessionStorage`
   will claim them back.
2. The host's page has SimCity resign the seat's windows (`DoIResign`), after the control port
   has asked where they were: each window's kind, screen and `wm geometry`.
3. The page reloads, the join snapshot resumes, the seat key claims the seat, and the host's
   page adds the display again (`AddPlayer player`*n*`:0`) and reopens the same windows in the
   same places.

The city never left the host, so a reload costs the player a few seconds and their scroll
position, not the game. A reload of the host's page is different: the city is in that
SPARCstation. The page offers the browser's own "leave this page?" only for the host, and the
city's save and restart (*When someone leaves*, above) covers the rest, or the table runs on
the city's Sun on the server and no player's page holds it. For lockstep Micropolis a reload is
nothing: the room's stream of commands is the queue, and the page takes the checkpoint and the
commands since and is back.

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

Player-hosted tables, as in the sections above, stay for two friends with no server, and a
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
   Other Screen, and votes by person.
2. Leaving: the two-tab test, then the resign, the sink or the restart.
3. Saving the city through the port; starting again from the save; handing the city on.
4. The splash, with **Build a city**.
5. The projector, and its pictures.
6. The floor, with open cities, seats and **Walk up**.
7. Amsterdam.
8. Shards: a headless Sun in Node with SimCity and two browsers' X displays over WebSockets,
   measured for tables per Sun and Suns per instance; then starting and stopping instances,
   and credits.
