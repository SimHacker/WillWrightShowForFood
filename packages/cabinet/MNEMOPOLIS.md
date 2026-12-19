# Mnemopolis: machines on the server, networks side by side, a life you can log in to

This is a design (Don, 12 December 2026). The browser's machines and players' fleets
([VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md)) get a city to visit: machines that run all the time
on the hyperties.org server, reached by ssh, telnet, a dialed phone number, a TIP, Chaosnet or
X11, from a real computer or from one in a browser. A PDP-10 running Zork that tourists log in
to, where they `:OS` each other's games, as Don did as a tourist on MIT-AI. And the networks
are several, side by side, as they were: MIT-AI was on the ARPANET and Chaosnet at once, and
had dial-ups.

It is a playable autobiography: Don's life's work and the places it happened (the dial-up from
Maryland, the AI Lab's ninth floor, Sun's NeWS, the Turing Institute's HyperLook, DUX's SimCity,
InterCHI '93), with the lives that cross it, as Heinz Lemke's PIXIE, Richard Bartle's MUD and
Will Wright's SimCity do, all on one live network.

## The city's machines

The cabinet's machines already run in Node as they run in the page: the KA10 boots ITS in the
tests, and `scripts/sparc-prom.mjs` runs SunOS. On the server they run headless, for days, with
nobody's browser holding them up:

- **MIT-AI, MIT-MC, MIT-DM**: ITS on the KA10, with Zork on DM after 8 PM Eastern as Bruce's
  recipe has it ([TINY-ARPA.md](TINY-ARPA.md#the-script-bruces-recipe)), `:OS` and `:PEEK` for
  watching, and the server's backplane ([PDP10.md](PDP10.md#one-its-for-everyone-the-server-and-its-backplane)).
- **Essex**: TOPS-10 and MUD, every player on their own line.
- **A Sun**: SunOS and OpenWindows on a SPARCstation with no screen anyone looks at, running X
  clients that display on players' screens, and SimCity for players who don't want to host.
  Many of them, on instances that start and stop with the rooms, are the SimCityNet shards in
  [SIMCITYNET.md](SIMCITYNET.md#tables-on-the-servers-suns-shards-don-12-december-2026).
- **The PDP-7s**: PDP-7 UNIX, and PIXIE with tiny-titan at the other end of its link.

They are long-running and shared, so what tourists do stays, until the city goes back to its
snapshot (each night, or when an operator says). ITS was open, no passwords and tourists
welcome; the city is too, inside, as the rooms are ([VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md#wide-open-on-purpose-don-12-december-2026)).

## The ways in

| From | By | Reaches |
|------|----|---------|
| a real computer | `ssh` to the city, the user name choosing the machine and line | any machine's terminal line |
| a real computer | `telnet` to a port per machine | the same, as SIMH offers its lines |
| a browser | a terminal page, or a Knight TV | a line, or ITS's TV-11 |
| a machine in a browser | its own network card, through its fleet's router | the city on the internet layer |
| a machine with a modem | tiny-mabell: dial the city's numbers | a line, a TIP, a Gandalf switch |
| a TIP | `@L 134` | MIT-AI over the ARPANET |
| a Lisp machine or an ITS | Chaosnet | SUPDUP, `FINGER`, `SEND` |

The city is a player in every room's numbering, the last one, so its machines have fixed names
in every guest's `/etc/hosts` (`mit-ai`, `mit-mc`, `essex`, `sun`) and every guest a route to them.

## Networks side by side

A network in the switch is a layer with its own addresses, its own directory and its own era.
A machine is on the networks its hardware has, as many as it has, and a gateway is a machine on
two of them:

- **inet**: TCP/IP, the rooms' and fleets' network, and the city's.
- **chaos**: Chaosnet, 16-bit addresses, a subnet and a host; ITS, Lisp machines, and the
  cabinet's machines with a CH10.
- **arpa**: the ARPANET of NCP, 8-bit host numbers (AI 134, MC 236, DM 70), IMPs and TIPs, until
  its flag day, 1 January 1983. After that day the same wires carry TCP/IP: the ARPANET's
  own IP network number was 10.
- **phone**: tiny-mabell, circuits rather than packets: numbers, area codes, ringing and busy,
  and modems at their own speeds, with a clock that keeps tourist hours.
- **titan**: Wiseman's link between PIXIE's PDP-7 and Cambridge's Titan, which tiny-titan
  speaks ([TINY-TITAN.md](TINY-TITAN.md)), and tiny-bus between the cabinet's machines.
- **Private networks**: a room's or a fleet's own, which nobody else can reach.

So MIT-AI is on chaos, on arpa, and on phone, as it was, and the paths a call took (dial a TIP,
cross to the ARPANET, log in on AI, SUPDUP over Chaosnet to MC) are paths through the switch,
each hop a machine that really did it. Each frame carries its network's name; the switch never
mixes them, and transports (in the page, between tabs, WebRTC, the server) carry them all.

## Titan as the gateway

(Don, 19 December 2026.) Titan, the host behind every machine in a realm
([TINY-TITAN.md](TINY-TITAN.md#one-titan-for-every-machine)), is on every network at once, so
it is the hub that joins them. It has one stack per network behind one interface
(`src/net/stack.ts`): a network name, `listen(service)` and `connect(address, service)`. A
service is a port, a Chaosnet contact name or a phone number. A connection is a byte stream with
its ends in its own network's notation. TCP/IP is built; Chaosnet, NCP for the ARPANET and
tiny-mabell's phone calls are to come.

- **A gateway joins connections.** Titan takes a connection on one network and opens one on
  another, then copies bytes both ways. The gateways of the period mostly worked at this level: a
  TIP, MIT's Chaosnet-to-ARPANET gateways, and the 1983 mail bridges between the ARPANET and
  MILNET.
- **Routing between IP networks.** After 1 January 1983 the ARPANET was IP network 10, and
  MILNET, split off later that year, was network 26. Between them Titan routes packets as the
  gateways did. The adapter already rewrites addresses and checksums.
- **The era's rules, or all of them joined.** In 1984 only the mail bridges joined the ARPANET
  and MILNET, and they passed only mail. A network's table says which networks may reach which,
  and through which gateways. Titan can follow the period's table or join everything. A link
  that never existed is labeled on the screen.
- **Frames carry their network's name.** The switch carries one network today, TCP/IP; each
  network is its own kind of port.

How Titan joins aap's arpanet-zoo, a running ARPANET on native simulators, with WebRTC as the
backbone and a gateway on hyperties.org: [ARPA-GATEWAY.md](ARPA-GATEWAY.md).

## The PDP-7 with modems (upcycling)

A serial interface cabinet for the PDP-7, with modems on tiny-mabell, is an upcycling: the
Cambridge PDP-7 had its Titan link and a teletype, not dial-up lines. With it:

- the PDP-7 dials the city, or another PDP-7, and logs in to UNIX across the phone network;
- **PIXIE's link over a phone line**: tiny-titan answers a number, and PIXIE's rings go to it
  and come back over a modem pair instead of Wiseman's cable, with the same `LTPX` on the PDP-7
  end, the link's bytes framed for the line;
- a PDP-1 (to build, [TODO.md](TODO.md)) answers too, and the two trade PIXIE's rings, or play
  each other across a phone line.

The cabinet says on the screen when a link is one that never existed.

## The name: Mnemopolis (Don, 12 December 2026)

**Mnemopolis**, the city of memory, a sister to Micropolis. The machines on the server were
first called EmulatorCity; Mnemopolis is the name of the whole.

A name here has to have a story that fits what it names, as Soul City's does (the planned
town of Floyd McKissick's in North Carolina, whose arrow ours runs the other way:
[soul-city-namesake.md](../../repo-shows/will-wright-premiere/soul-city-namesake.md)).
Mnemopolis has one:

- **Maurice Roche's *Compact*** (Seuil, 1966; in English from Dalkey Archive, 1988, translated
  by Mark Polizzotti) is a blind man on his deathbed, walking the cities of his own imagining:
  "Within your skull you'll haunt Mnemopolis, a lonesome and obscure city." A city of memory,
  kept before it is gone. Françoise Rojare's graphic translation of a fragment of it,
  *Mnemopolis*, appeared in *Change* no. 5 (1970), and RIAS and WDR made a radio play of it
  under that name the same year. Ours is the same city with the lights on and the doors open:
  many lives, and visitors.
- **Micropolis**, the name of SimCity's free release, which belongs to someone else, kindly.
  Mnemopolis stands beside it, clearly its own.
- **David Marusek's *The Wedding Album*** (1999), whose recorded people want a world of their
  own and call it Simopolis
  ([the-wedding-album-and-digital-souls.md](../../characters/david-marusek/the-wedding-album-and-digital-souls.md)).
  A referent, and the reason the name does not start with "Sim": we keep away from that
  prefix on purpose.
- **Mnemonics**: Gibson's *Johnny Mnemonic* (1981), who carries what isn't his in his head,
  and the mnemonics of machine language, `LTPX`, `JMP`, `:OS`, the words this city is made of.

What else was weighed, and why not:

- **Autobiographical games**, lately **memoir games** (*That Dragon, Cancer*, *Dys4ia*): they
  depict a life; this runs it.
- **A memory palace**, the method of loci (Don's career memory palace in
  `characters/don-hopkins/`): a palace is one person's, and this is a city.
- **Prosopography**, a historian's word for the collective biography of a group: accurate, and
  obscure.
- **A runnable memoir**: the plain words for what makes it different, kept as the description.
  The programs are the originals, running, not pictures of them.

## Within reach, and bigger than it looks

Things that became possible in the last few years, and that the cabinet is close to already:

- **Residents, not only visitors.** Language models can read a terminal and type, and now see
  a screen and use a mouse. The cabinet's angels already read the Apple's screen for Zork
  (`angels/text-adventures/`). In the city they can live on the machines: a guide logged in
  on ITS who shows tourists around and `:OS`es them kindly, a MUD player with a persona, a
  SimCity player who joins a city nobody else has joined, through its own X display, with the
  map advisor's eyes ([SCREEN-VIEWS.md](SCREEN-VIEWS.md)).
- **The people, using their own programs, recorded.** Heinz Lemke drawing in PIXIE, Richard
  Bartle walking new players through MUD, Will Wright in SimCityNet: their voices, and their
  inputs on the original programs in the cabinet. This one cannot wait.
- **Recordings that can be taken over.** The SPARC's lockstep check runs two machines from one
  snapshot and compares them, so a machine probably replays exactly from a snapshot and its
  inputs. A demo is then a few kilobytes of inputs, not a video, and a viewer can stop it at any
  moment and play on from there. Every talk and video of Don's could be one.
- **Real hardware on the virtual network.** WebSerial lets a page talk to a USB serial port: a
  real H19 or VT100 as a terminal on a cabinet line, a real modem on tiny-mabell. The FPGA
  KS10 in `~/GroundUp/git/KS10FPGA` could join Chaosnet as a real machine among emulated ones.
- **Rooms you can walk into.** WebXR in the browsers of today's headsets: the ninth floor with
  its Knight TVs, the 340 display, PIXIE's room in Cambridge, with the machines' real screens
  on them.
- **Citable running programs.** A snapshot is named by its sha1, so a paper or a page can cite
  a machine in a given state, and anyone can open it.
- **Archaeology by machine.** Disassembling a 1993 binary to find and patch its bug
  (`sounddev`), reading a lineprinter listing back into source (SYMELEC): what took weeks
  takes an afternoon now, and there is more of it on the shelf.

## The order of work

1. Machines on the server: ITS headless, its MTY lines over WebSockets, and a terminal page.
2. `ssh` and `telnet` into a line.
3. Networks in the switch as layers; the city as the last player in every room.
4. tiny-mabell's phone network, the city's numbers, and tiny-tip with `@L`.
5. Chaosnet between the city's ITS machines, and SUPDUP.
6. The PDP-7's serial cabinet and modems, and PIXIE's link over a phone line.
7. The nightly snapshot and the operator's reset.
