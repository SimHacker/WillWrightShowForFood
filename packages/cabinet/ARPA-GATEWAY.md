# The ARPANET gateway: our machines and arpanet-zoo's on one network

This is a design (Don, 19 December 2026). It joins the cabinet's machines to aap's
[arpanet-zoo](ARPANET-ZOO.md), a running ARPANET of 1972–75 built on SIMH and other native
simulators, so that both run side by side and talk to each other. The two projects stay as they
are. WebRTC is the backbone between browsers, and a gateway on hyperties.org joins that backbone to
arpanet-zoo's lines. Titan, the host behind every machine in a realm
([TINY-TITAN.md](TINY-TITAN.md#one-titan-for-every-machine)), is on every network and joins them
([MNEMOPOLIS.md](MNEMOPOLIS.md#titan-as-the-gateway)).

The aim is that any terminal reaches any host by any route it could have taken, plus some it
could not, labeled as such. An example: Don's Apple ][ H19 terminal, his Forth of 1986, dials a
TIP. It logs in on MIT-AI in arpanet-zoo, or reaches Essex MUD on our browser PDP-10 under
TOPS-10, or goes through both.

## What arpanet-zoo runs

Every emulator in it is native. None runs in a browser. It runs on Linux under tmux, managed by
the `arpa` command.

| Part | Emulator | Machine | System |
|---|---|---|---|
| IMPs (8 by default) | Open SIMH `h316`, patched (UDP errors, end of message, status, idle) | Honeywell 316 | BBN's IMP program 3050, no TIP terminal handler |
| BBN-TENEX, SRI-AI | aap's `ka10-simh` (`pdp10-ka`), BBN pager | KA10 | TENEX 1.34, 1.33 (from tenex-zoo) |
| UTAH-20 | the same tree's `pdp10-kl`, AN20 | KL10 | TOPS-20AN Release 4 |
| MIT-DMS, MIT-AI, MIT-ML | `pdp10-ka`, `set cpu its`, the MIT IMP interface | KA10 | ITS 1652 (Oscar Vermeulen's packs) |
| SU-AI | `pdp10-ka`, the WAITS IMP interface | KA10 | WAITS 6.17/K |
| ELF | Open SIMH `pdp11`, the ISI IMP interface | PDP-11/45 | ELF-I |
| MIT-MULTICS | DPS8M R3.1.0, behind linux-ncp's `ncpd` | DPS-8/M | Multics MR12.8 |
| LINUX | no emulator: Lars Brinkhoff's linux-ncp | the host itself | NCP and its tools |

Our own: the KA10 in TypeScript (`src/ka10`, SIMH's `kx10` ported and checked against it). It runs
ITS and TOPS-10 6.03 with Essex MUD in the browser ([PDP10.md](PDP10.md)). Our other machines are
the PDP-7s, the Apple ][ (microM8) and the SPARCstation. The PDP-11s of the GT40 and the Knight
TV are planned; no PDP-11 is built yet.

## The protocols on their wires

Everything between their simulators is a UDP datagram, or a TCP stream for a terminal. That is
why WebRTC can carry all of it.

- **IMP to IMP, the modem lines.** SIMH's H316 UDP wrapper (`h316_udp.c`): a magic number,
  the bytes `H316`, then a sequence number, a count, and that many 16-bit words in network order.
  One datagram is one IMP-to-IMP packet. The port is `11000 + 100·line + IMP + offset`.
- **IMP to host, the 1822 interface.** The same wrapper, on ports `20000` (the IMP's end) and
  `21000` (the host's end). It carries the host's messages, leaders and all, in BBN Report
  1822's format: what a host interface card put on the cable. The KA10's IMP devices, the
  PDP-11's ISI interface and linux-ncp all speak it.
- **Above the IMPs, between hosts**: NCP, the Host-Host protocol (RFC 107 era). That covers ICP,
  the control link's RTS, STR, CLS and ALL, and 8-bit connections. On top run old and new
  TELNET and FTP. These are inside the 1822 messages; only the hosts read them.
- **Segment to segment**: arpanet-zoo's line bridges. Each IMP datagram is wrapped in an `AZ`
  datagram (version 1, type DATA, side, session, sequence). It carries a 16-byte HMAC-SHA256
  under a key from the line's shared secret, and the receiver keeps a replay window of 128. PEER
  datagrams punch through NAT and DESC datagrams send each side's network description for the
  shared view. A small rendezvous server, with an optional relay, introduces the two ends. The
  layouts are in `tools/rendezvous.py`.
- **Terminals**: TCP. Each host's terminal lines are on `12000 + …` (telnet to a SIMH
  multiplexer line), and consoles on `13000` and `14000`.
- **The control room**: HTTP and JSON on `18000 + offset` (`/api/status`, `/api/topology`,
  `/api/imp/N`, `/api/term/ID/screen`, `/keys`), behind a per-session token, with no other
  authentication.

## The backbone: datagrams over WebRTC

Our network already carries frames over unordered, unreliable WebRTC data channels, and between
machines in one browser through the switch ([VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md)). An
arpanet-zoo line is the same kind of thing: a pair of endpoints exchanging datagrams that may be
lost. So the switch gets a new kind of port. No browser ever sends real UDP.

- **The `arpa` network in the switch.** Its frames are SIMH's datagrams, unchanged: magic,
  sequence, count, words. A port is named by what it is, not by a UDP number:
  `imp/6/line/2` (IMP 6's modem line 2) or `imp/6/host/1` (IMP 6's host interface 1, and its
  host's end). A link joins two port names. The switch delivers within a browser, the uplink
  sends over WebRTC between browsers, and the gateway sends to real UDP.
- **Unreliable, like the wire.** The IMPs retransmit and declare a line down after missed
  hellos, as they did on real modem lines. SIMH's receiver drops any datagram numbered below
  the one it expects, so whatever sits in the middle renumbers on the way in, as arpanet-zoo's
  line bridge does (`Bridge.renumber`); otherwise a restarted far end is ignored until its
  numbers catch up. 1822 host links expect no loss; on loopback and in a browser they get none,
  and over WebRTC very little. The IMP times its lines by its own clock, not by delivery
  ([ARPANET-ZOO-ARCHITECTURE.md](ARPANET-ZOO-ARCHITECTURE.md#6-the-wire)).
- **The gateway on hyperties.org** is a Node process (werift, as planned for the shard), one
  peer in each room that wants the ARPANET. For each link it joins a WebRTC data channel to:
  - **a local UDP port**, when an arpanet-zoo segment runs on the VM. That is SIMH's own
    datagram, on loopback, to a port its `network.json` names.
  - **an `AZ` line bridge**, when the segment is someone else's (aap's, Oscar's). The gateway
    speaks their bridge protocol in TypeScript, ported from `rendezvous.py`'s bridge side, with
    the line's secret. To them it is an ordinary remote end of a `via` line, so nothing in
    arpanet-zoo changes. The secret stays on the gateway and never reaches a browser.
- **Hidden tabs.** A browser throttles timers in a hidden tab. An IMP there would miss its hellos
  and its lines would flap. Machines run in workers, which are throttled less. An IMP in a page
  keeps arpanet-zoo's idle rule: it sleeps when it has nothing to do and runs on the wall clock.
  An IMP that must stay up runs on the gateway, not in a tab.

## Where each piece runs

Each of these can run natively next to arpanet-zoo, in Node on the server, or in a browser. Each
step works without the next.

1. **Our segment on the VM.** arpanet-zoo itself, unchanged, on the hyperties.org VM, as a
   segment with an IMP number of our own. It is joined to aap's or Oscar's segment by an `AZ`
   line. Its control room stays on loopback. The gateway reads its JSON API and our pages draw
   their own views from it: the map, the IMP panels and the lamps, read-only to the public.
2. **Titan as an ARPANET host.** An NCP stack in TypeScript (`src/net/ncp.ts`), the `arpa` stack
   behind the `Stack` interface. It handles 1822 leaders, the Host-Host control link and ICP, and
   TELNET. It attaches to an IMP's host interface by port name, as LINUX (host 261) attaches
   with linux-ncp. linux-ncp is the reference and the test oracle. Titan is then a host in every
   system's table, permanently, at a fixed address. Until `ncp.ts` exists, Titan can use
   linux-ncp's `ncpd` on the server through its Unix datagram API (LISTEN, READ, WRITE, CLOSE),
   as arpanet-zoo's Multics front end does.
3. **A TIP for the network.** The IMP program arpanet-zoo runs has no TIP terminal handler, so
   tiny-tip supplies one ([TINY-ARPA.md](TINY-ARPA.md#tiny-tip-the-terminal-imp)). It is a
   tiny-mabell phone number, answered by tiny-tip, which uses Titan's NCP stack for `@L 134`.
   It follows the BBN manual's commands.
4. **Browser hosts.** Our KA10 gets an IMP interface, ported as the rest of `kx10` was, from
   aap's `ka10-simh` fork (branch `fable/imp`): upstream SIMH's IMP device has only its Ethernet
   and TCP/IP mode, and the NCP mode over SIMH's UDP, with the MIT, BBN and WAITS interfaces, is
   in the fork. Its 1822 datagrams go into the switch at `imp/N/host/K`. A browser ITS is then
   a real ARPANET host, MIT-AI's twin in a tab. Its host number is fixed, assembled into ITS
   (`IMPUS`), so the browser hosts are lent from a pool of preassigned addresses, one per instance
   ([VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md#instance-groups-an-in-browser-cloud-proposed)).
5. **Browser IMPs.** An H316 in TypeScript, on the Korz kit like the PDP-7. It is small: a
   16-bit word, 32K of core and the IMP program, plus the modem and host interfaces, checked
   against SIMH's `h316` as the KA10 was. A tab can then be an IMP on the network, with its panel
   lamps drawn by our page.

Host tables limit what can join at run time. In arpanet-zoo every system's table is on its disks
and is reloaded only by restarting the system. So the IMPs and hosts of ours that historical
systems must name are fixed entries in our segment's `network.json`: Titan, a pool of browser
hosts, and the TIP. Visitors who only use terminals need no entry. They come in through a TIP or
Titan's TELNET.

## Every terminal to every host

Titan is on each network (inet, arpa, chaos, phone), so a route is a chain of hops, each made
by something that really did it, or a gateway labeled as one that never existed.

| From | Through | To |
|---|---|---|
| The Apple ][ H19 terminal, its serial card on a tiny-mabell modem | tiny-tip (`@L 134`), Titan's NCP | MIT-AI, MIT-ML, SU-AI, BBN-TENEX, UTAH-20, MIT-MULTICS in arpanet-zoo |
| The same terminal | another number, answered by our browser PDP-10's terminal line | Essex MUD under TOPS-10, or ITS |
| Any ARPANET host's user TELNET | Titan, host on arpa, splicing to its inet or phone side | MUD on our TOPS-10, a NeWS workstation's shell, the SPARC's SimCity |
| A NeWS workstation's terminal | `telnet titan`, then the TIP's `@` commands | the whole ARPANET |
| A browser ITS host | arpa, through our IMP and the gateway | the other ITS hosts, by NCP, as AI reached ML |

Essex MUD was never on the ARPANET. Players reached it over JANET and PSS, and ARPANET users
came in through UCL's gateway. Titan's splice to it is labeled that way on the screen.

**TOPS-10 needs terminal lines.** Our browser KA10's TOPS-10 has only the CTY today. A DC10 on
device 240 ([PDP10.md](PDP10.md)) gives it lines, and each line can be the far end of a phone call
or a Titan connection, so several players meet in MUD.

## The user interface

arpanet-zoo's control room is for its operator. Ours is for visitors, and comes from the same data:

- **The network as a frame** in the Machine Room outline, with a peek pie: lines up, hosts up,
  messages per second. The map is drawn from `/api/topology` and our own segment's state, in
  BBN's logical-map style. Each host is a link with a pie of dispositions: TELNET to it, open its
  console read-only, show it on the map, open its page.
- **The 1986 map.** Mike Brescia's line table of May 1986
  ([reference/arpanet-1986/](reference/arpanet-1986/README.md)) is the map Don drew in PSIBER
  and later on the web, with a page per IMP. It also loads in arpanet-zoo as `arpanet-1986.json`:
  47 IMPs and 63 lines on the IMP 3050 program, 16 of the IMPs renumbered. On the map, each IMP
  is a node with its 1986 name. Each line is labelled with its 1986 number and speed, and drawn
  lit when the running network has it up. PSIBER's views of the same network of objects are a
  second way to look at it.
- **IMP panels** drawn from `/api/imp/N` and our browser IMPs' own registers: the H316's lights
  and switches, and each line's counts.
- **Terminals** are the cabinet's own: the Teletype, the H19 on the Apple, the Datapoint and
  ADM-3A styles. arpanet-zoo's are screens of text from its API. A visitor never types into
  their control room; they type into a TELNET session that Titan opens.

## What stays off

- **No open relays.** Titan connects out of the simulation only to an operator's list.
- **arpanet-zoo's control room is never exposed.** The gateway reads its API on loopback and
  sends only what the public pages show. Their API can halt every machine.
- **Line secrets stay on the gateway.** Rooms are joined by WebRTC with TURN credentials that
  expire, as now.
- **Rate limits** on lines a browser joins: per room, as the room server already does, and per
  line, as arpanet-zoo's relay does (60 datagrams a second per address).

## Order of work

1. The `arpa` network in the switch: port names, links, SIMH's datagram as the frame, tests on
   loopback with a native `h316`.
2. The gateway's UDP side for a segment on the VM, and arpanet-zoo running there as our segment.
3. `ncp.ts`, tested against linux-ncp, then Titan as a host. TELNET from MIT-AI to Titan, and to
   MUD through it.
4. tiny-tip on tiny-mabell, and the Apple's H19 dialing it.
5. The `AZ` bridge in TypeScript, to join aap's and Oscar's segments.
6. The KA10's IMP interface, a browser ITS as an ARPANET host.
7. The DC10 for TOPS-10's lines.
8. The H316 in TypeScript: browser IMPs.

Before step 5, ask aap for a license (the repository has none) and for an IMP number for our
segment. Ask Oscar about joining his MIT segment, and Lars about linux-ncp as the oracle
([ARPANET-ZOO.md](ARPANET-ZOO.md#to-ask-first)).
