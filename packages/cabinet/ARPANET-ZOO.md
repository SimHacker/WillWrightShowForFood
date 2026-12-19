# arpanet-zoo: a working 1970s ARPANET, and how the Machine Room could join it

[aap/arpanet-zoo](https://github.com/aap/arpanet-zoo) (local clone: `~/GroundUp/git/arpanet-zoo`),
read 19 December 2026. This page says what it is, who works on it, and the ways the Machine Room
and it could work together. Nothing here is agreed with anyone yet.

## What it is

A small ARPANET of 1972-75 under emulation, described in one file (`network.json`) and run with
one command (`arpa`). Eight IMPs run the original IMP program on simulated Honeywell 316s, on
the backbone of the 1972-73 map (SRI, LBL, Utah, Illinois, MIT, CCA, BBN, and Ames and Stanford),
and carry hosts of six kinds:

- BBN-TENEX and SRI-AI (TENEX, from aap's [tenex-zoo](https://github.com/aap/tenex-zoo));
- UTAH-20 (TOPS-20AN Release 4);
- ELF (ELF-I on a PDP-11/45);
- MIT-DMS, MIT-AI and MIT-ML (ITS, from Oscar Vermeulen's ARPANET reconstruction);
- MIT-MULTICS (Multics MR12.8 on DPS8M, behind an NCP front end);
- SU-AI (SAIL's WAITS, with `[NET,SYS]` from SAILDART);
- LINUX, the computer it runs on, through linux-ncp, which gives TELNET and FTP over NCP.

`networks/arpanet-1973.json` and `arpanet-1975.json` describe the whole historical networks,
with the IMPs that have no running hosts kept dark.

It runs on **Linux**: Python 3, a C compiler, tmux, the simulators built from source, and about
300 MB of ready disk images from its releases (`arpa images fetch`). Each family of systems is a
*cage* that builds, installs, runs and halts itself.

## Is it browser based, and is it friendly?

The network runs on Linux, under tmux, from the command line. On top of that is **a control room
in the browser** (`arpa web`, `lib/arpaweb.py` and `web/`): one page, no frameworks, served by a
small Python server on localhost. It is a good page for someone who knows what an IMP is:

- the network as a graph, or BBN's logical map of 1973 or 1975, live;
- for the selected host, its address, hardware, system and state, with Boot, Halt, Console,
  Terminal line, Telnet and FTP;
- an IMP panel: each host interface's messages and each modem line's words, live, and the IMP's
  routing table;
- consoles and TELNET sessions as tabs, typed into in the page;
- the NCC's lamp panel, console tiles, an operator log, a host list, an FTP file panel, and a
  command bar with the CLI's verbs.

It is not for the public. The server binds to 127.0.0.1 and protects its API with a per-start
token. Bound to any other address, anyone who reaches it can type on every console and halt
every machine: there is no password, and its own docs say to use an SSH tunnel.

The JSON API (`/api/topology`, `/api/status`, `/api/imp/N` for a front panel, terminal screens
and keys) is exactly what a page of ours would need.

## Who works on it

- **aap** (Berlin; squoze.net, pdp-6.net) wrote all 87 commits, in one week, 29 November to
  5 December 2026. He also wrote [pdp6](https://github.com/aap/pdp6), which our KA10 already uses
  as its oracle ([PDP10.md](PDP10.md)). The repository has **no license file** yet.
- **Oscar Vermeulen** (obsolescence), whose [ARPANET reconstruction](https://github.com/obsolescence/arpanet)
  provides the ITS and WAITS systems, has an open pull request adding the Multics cage
  (1 December). He can also run MIT as his own segment (`doc/for-oscar.md`).
- **ausil** has an open pull request (17 December) to package it to FHS paths, run by systemd.
- **statespacedev** has a fork, pushed 4 December.
- linux-ncp, the NCP for Linux it relies on, is Lars Brinkhoff's.

## How segments join, which is how we would

Its IMPs talk over modem lines that are pairs of UDP sockets. Several computers can make one
network:

- **Mode A**: one control drives nodes on several machines over ssh.
- **Mode B**: each person runs their own segment and joins it to another's by agreed modem lines.
  Each side exchanges a description of what it has; the other side's nodes are marked "not ours"
  and can't be booted or halted from here.
- **Through NAT**: a small line bridge beside each IMP, and a rendezvous server on any public
  machine (`tools/rendezvous.py`, standalone) that introduces the ends for UDP hole punching,
  with an optional relay. Every datagram carries an HMAC made with the line's secret.
- **The shared view**: over bridged lines, segments send their descriptions to each other by
  themselves and pass on what they learned, so everyone sees the whole network.

## Ways to work together

How it is built, layer by layer: [ARPANET-ZOO-ARCHITECTURE.md](ARPANET-ZOO-ARCHITECTURE.md). The design for the first three, with WebRTC as the backbone and a gateway on hyperties.org, is
[ARPA-GATEWAY.md](ARPA-GATEWAY.md).

1. **A Machine Room segment on the server.** Mnemopolis's server ([MNEMOPOLIS.md](MNEMOPOLIS.md),
   "Networks side by side") runs an arpanet-zoo segment of its own, joined by a line to aap's or
   Oscar's (mode B, through the rendezvous server), and its hosts appear on the Machine Room
   pages: the IMP panel and lamps as a front panel ("For a front panel" in `doc/web.md`), the
   consoles as read-only tiles, and TELNET for visitors to guest accounts only. The API stays
   behind our server, which hands out read-only views and per-visitor sessions; nobody reaches
   the control room itself.
2. **A browser tab as a node.** Browsers can't send UDP, so a tab reaches the net through our
   server: WebRTC or a WebSocket from the tab to the server, and the server's line bridge, with
   the line's secret, to an IMP. What sits in the tab:
   - our KA10 running ITS, with the MIT IMP interface added (the part [PDP10.md](PDP10.md)
     calls the largest and left for last), as a host on a real IMP;
   - or the IMP itself: the IMP program on a Honeywell 316 emulator written for the page, so a
     tab is an IMP on the network with its hosts behind it.
3. **tiny-tip and tiny-mabell meet real hosts.** [TINY-ARPA.md](TINY-ARPA.md) plans a Terminal
   IMP and a phone network for Don's Apple ][ terminal to dial ITS again. With arpanet-zoo, the
   far end is real: tiny-tip opens TELNET through linux-ncp to MIT-AI, MIT-ML or SU-AI on a
   running ARPANET.
4. **Their control room, our webtop.** Their page and ours solve the same problems (a map,
   consoles as tabs, a front panel, a log). Our outline, Places and pie menus could host their
   panels, and their logical map and lamp panel are things our pages lack.
5. **The ARPANET of 1986.** arpanet-zoo has the networks of 1973 and 1975. Mike Brescia's line
   table of May 1986, which Don has kept since then, describes a third
   ([reference/arpanet-1986/](reference/arpanet-1986/README.md)). It comes as a network file in
   their format, with 47 IMPs and 63 lines, ready to offer aap for `networks/`.

## To ask first

- aap: a license for arpanet-zoo, and whether he would welcome a segment of ours on the
  shared view, a bridge for browser nodes, and changes to the API for read-only public views.
- Oscar: joining his MIT segment, and whether his ITS packs may be served to browsers.
- Lars: linux-ncp from our server, and NCP in the browser.
