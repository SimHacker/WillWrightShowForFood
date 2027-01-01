# The cabinet's network: every machine one address, every cabinet its own

This is a design (Don, 12 December 2026). One virtual network for all the cabinet's machines and
apps, first so Multi Player SimCity for X11 can put a second player on another person's
SPARCstation, and then for whatever else wants a wire: [tiny-mabell's](TINY-ARPA.md) phone calls,
ITS and its Chaosnet, NeWS clients reaching `xnews` from outside the machine.

Two requirements shape it:

- **Find each other through hyperties.org, then talk directly**, over the LAN when both are on
  one, and through the internet otherwise, with the server carrying traffic only as a last resort.
- **Leave the machines as they are.** Every snapshot of the NeWS workstation is `tumtum`, at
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

### STUN, TURN and a WebRTC peer in Node (13 December 2026)

- **STUN** needs no package: a Binding response is about 40 lines on `node:dgram`, on UDP 3478,
  started from the SvelteKit server's `init` hook. Until then, Google's public one. The Node
  packages for it are stale: `stun` was last released in 2019, `node-turn` in 2020.
- **TURN** is [coturn](https://github.com/coturn/coturn), the standard open-source TURN and STUN
  server, in C. It is run, not hosted. GCP has no TURN service; the hosted ones (Cloudflare's,
  Twilio's, Metered's) charge per gigabyte relayed. On the VM it is the `coturn/coturn`
  container with host networking (Docker's port mapping copes badly with a relay range of
  thousands of UDP ports), `external-ip` set to the VM's public and private addresses, a GCP
  firewall rule for 3478 and the relay range, and `use-auth-secret`: the room's server hands
  each player a username and password made from the shared secret that expire on their own.
  Relayed traffic is the VM's egress, billed by GCP.
- **[werift](https://github.com/shinyoshiaki/werift-webrtc)** is WebRTC in TypeScript for
  Node, so the server can be a peer in a room: data channels, and media forwarded as RTP
  packets, not encoded or decoded. That is the shard (milestone 5, a headless Sun in Node that
  browsers' X displays reach), a recorder, or a forwarder that fans one player's video out to
  the room. Browsers send each other video without it. Not a dependency yet: nothing needs
  the server to be a peer until the shard.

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
The same bridge reaches machines with no TCP of their own: a telnet to it from the Sun joins one
of ITS's MTY terminal lines, so Don's PostScript terminal emulator on the NeWS workstation plays
Zork on the cabinet's PDP-10 (Don, 12 December 2026; [NEWS-HACKERS.md](sparcstation/NEWS-HACKERS.md#on-the-network)).

## Titan on the network: an address that is us (Don, 16 December 2026)

Serial lines are scarce: a Sun has two, and SimCityNet used ttyb for its whole channel. Both of
the guest's interpreters can use sockets instead, so the cabinet's side has an address of its own
on the network, one that guests connect to and that connects to them. That address is
tiny-titan, the realm's one host behind every machine
([TINY-TITAN.md](TINY-TITAN.md#one-titan-for-every-machine)), with a TCP stack.

- **The address [built].** To its own fleet's guests, Titan is the router, `192.168.60.1`, named
  `titan` in the guest's `/etc/hosts` (`build.sh`); xnews closes a connection from a host it
  cannot name. The adapter hands TCP for `.1` to Titan's stack (`src/net/adapter.ts`); ARP,
  ICMP, UDP and TFTP at `.1` are answered as before. **[proposed]** To the room, player *p*'s
  Titan is `10.0.`*p*`.1`, `titan.player`*p* in the hosts file, so another player's Titan or
  Sun can reach ours.
- **The stack [built].** A small TCP in TypeScript (`src/net/tcp.ts`): open and listen, in-order
  data, go-back-N retransmission with a doubling timer, a probe when the peer's window is shut,
  no congestion control and no TIME_WAIT. The wire is a switch in the browser that loses nothing
  but a full queue. `tcp.test.ts` runs it against itself, with loss, and the probe
  `probe-titan-dev.yml` runs it against SunOS 4.1.1's TCP: rsh, SimCity and NeWS.
- **One interface for every network's stack.** `src/net/stack.ts`: a `Stack` has `listen(service,
  fn)` and `connect(address, service)`, and a `Conn` has `write`, `read`, `closed`, `close` and
  its two ends. Bytes are latin1 text, the shape of simcitynet's `Port`, so `SimCityTcl` runs
  over a TCP connection as it ran over ttyb, and a psh connection is a line like any other.
  **[proposed]** The other stacks go behind the same interface: Chaosnet for the PDP-10 and the
  Lisp Machines, NCP for the ARPANET simulator, and the phone network for the Ma Bell simulator
  ([MNEMOPOLIS.md](MNEMOPOLIS.md), "Networks side by side").
- **Connecting to ourselves.** A connection from Titan to its own address is a loopback pair, with
  no packets, so the page reaches Titan's services as the guests do. **[proposed]** What Titan
  serves:
  - the machine link's JSON lines on a port, so a Tcl or PostScript program in the guest can
    drive the cabinet, its own machine and the others;
  - tiny-tip and the telnet bridge on 23;
  - time on 37, and names, which TFTP serves today;
  - the file mounts (`/tmp`, `/browser`, later `/user`), as tiny-titan's `/net` mount planned.
- **Beyond the room [proposed].** In Node (a live run, `sparc-link.mjs`), Titan's `connect` can
  reach a real host with `node:net`. In a browser it goes through a WebSocket relay on
  hyperties.org. Both reach only an operator's list of hosts, never an open relay.

What Titan talks to in the guest:

- **A root shell, for magic [built].** Nothing to add to the guest. Root's `.rhosts` says `+`
  (`build.sh`), so Titan speaks the client side of `rsh` (port 514) from a port below 1024
  (`src/net/rsh.ts`): `rsh` gives a command's output, and `run` sends a script to `/bin/sh` on
  its input (root's login shell is csh) and gives its exit status too. The probe fetches
  `simcitynet.tcl` onto the machine this way, as `uid=0(root)`, adds `titan` to `/etc/hosts` on
  older disks, and reads `netstat`. Then the cabinet works on a running machine as root without
  typing on its console: put files, restart SimCity, read logs, run a probe's checks.
  **[proposed]** `rlogin` (513), a root session on a pty, as a terminal in the page.
- **SimCity's Tcl [built].** SimCity dials Titan: `connect 192.168.60.1 7777` (`SCNDial` in
  `simcitynet.tcl`), again every 5 seconds until Titan answers, and again when the connection
  closes. It does not listen, as the other way kills it: DUX linked `tkrawtcp.c` into `res/sim`,
  and its `accept` crashes SimCity with no core, as `connect -server` with no address does. Over
  the connection go the SimCityNet protocol's lines as on ttyb (`u` requests and answers, `e`
  events, `b` files from SimCity), unbuffered (`fcntl FILE NOBUF 1`), read with `filehandler` and
  written on a `dup` of the socket. The probe asks SimCity's state, says a Talk line and hears it
  back as `e chat`, and takes a saved city, 27120 bytes, sent with `copyfile`; Titan closes, and
  SimCity dials back from a new port. A file to SimCity cannot go on the line: Tcl 6's strings
  end at a NUL. See "SimCity without serial lines" below.
- **NeWS [built].** The server listens on 2000, and every connection is a new PostScript process
  with its own dictionary stack, as psh's are: Titan's `(Titan here) == 3 4 add == flush` prints
  `(Titan here)` and `7`. Sending `executive` makes the connection a read, evaluate, print loop.
  `(%socketlPORT) (r) file` and `acceptconnection` listen on any other port.
- **The NeWS psh executive [built].** On every NeWS page, Places has a PostScript console: the
  worker's `dial` has Titan connect to 2000, the page sends
  [console.ps](sparcstation/news-workstation/hyperlook-funtime/machine-room/console.ps) (the NeWS
  package, OpenWindows' debugger from `packages/debug.ps.1.1`, and HyperLook's class with
  `PostSend` and `say` where HyperLook runs), and an executive reads the rest. A guide's
  ```` ```news ```` blocks run on it. HyperLook SimCity takes its stacks' messages from it:
  `[1] /StartScenario /SimCity PostSend`, `NIL /MakeMonster /SimCityEditor PostSend`.
  [probe-news-console-dev.yml](sparcstation/recipes/news-workstation/probe-news-console-dev.yml)
  and [probe-news-console-plain.yml](sparcstation/recipes/news-workstation/probe-news-console-plain.yml)
  check it on HyperLook SimCity and on plain OpenWindows.
- **HyperLook SimCity [open].** When WASM Micropolis replaces `sim`, the protocol adaptor is the
  client connection. What it sends runs in that connection's process, with its dictionary stack
  and userdict, so an executive in the client's context is the adaptor passing typed PostScript
  through.
- **A port into HyperLook SimCity [proposed].** (Don, 16 December 2026: connect, and have the
  SimCity client's userdict on your dictionary stack, to command the simulator as the stacks do
  and message the stacks.) Nothing listens for this yet. HyperLook keeps its C clients by their
  connection files, and a message to a client is a typed record written on that file, under a
  monitor, from whatever process sends it. So a new connection can already reach both ends.
  HyperLook objects take `Send` from any process, and a record written on `sim`'s file is `sim`
  being told something, the same as a button's message. What it lacks is the client's own
  dictionaries, because HyperLook records the program's Unix process id, not its NeWS process.
  The plan changes HyperLook's own PostScript, kept decoded as source and built into the
  runtime (encoded again, or left as plain PostScript), with no binary patched:
  - where a client connects, also keep that connection's dictionary stack (`dictstack`, which
    holds its userdict) and its NeWS process;
  - listen on a port (`acceptconnection`, a process per caller). Each caller begins `sim`'s
    saved dictionaries, gets two words, one to send `sim` a message and one to send a SimCity
    stack a message, and then gets `executive`;
  - one catch: a client procedure that writes to `currentfile` writes to the caller, not to
    `sim`, so the words write to `sim`'s file by name.

  Its port goes in `/etc/services`, and the page calls it as it calls Titan's other ports, so
  Snap! and the console drive HyperLook SimCity with the same API as SimCity for X11.

### SimCity without serial lines [partly built] (Don, 16 December 2026)

SimCity's control surface leaves ttyb for good, and ttyb goes back to being a serial line. TCP
ports take its place, and one machine can then run more than one SimCity: SimCity for X11 and
HyperLook SimCity side by side on one SPARCstation, both driven from the page, trading save files,
with WASM Micropolis running on its own as a third city behind the same API (`@micropolis/city`'s
`SimCity`).

- **One port, many callers [built].** Every SimCity dials Titan's 7777 and says first what it
  is: `h KIND HOST PID` (`h x11 tumtum 261`; the PID is TclX's `id process`, as this Tcl has no
  `pid`). `SimCityPort` (`@wwsff/simcitynet`, `calls.ts`) keeps one line and one `SimCityTcl`
  per kind, which last while SimCitys of that kind come and go; the latest to call in has the
  line. `sparc-recipe.mjs` gives each machine one, as the recipe port `simcity` and the link's
  `simcity()`.
- **A file to SimCity on its own connection [built].** For a request with a file, SimCity dials
  7777 again and says `r PID ID N`; Titan writes the N bytes and closes, and SimCity's
  `copyfile` stops at the end. Files from SimCity stay on the control connection (`b ID N`,
  then the bytes). The probe saves the city to Titan (27120 bytes) and loads it back so.
- **The protocol without the tty [built].** No parity bit to drop, no 255-character lines, no
  control characters to hide from a line discipline, no raw line, no holding the line while a
  file goes up. The parts (`-`, `+`) stay for text of several lines.
- **Multiplayer's lines move too [built].** `join` and `name` go on the control connection, and
  the page sends them all again each time SimCity calls in.
- **What went.** `SCNListen`, `SCNRaw`, the shell that read ttyb while SimCity was not running,
  `SimCityTcl`'s tty handling, and the page's "Serial port B: SimCity's console" choice: ttyb has
  a glass tty on it. The page asks its worker to `listen` on 7777, and the worker passes each
  connection to it as a call (`call`, `callData`, `callClosed` out; `callWrite`, `callClose`
  in), which the page's `SimCityPort` takes. Every SimCity probe is on `port: simcity`.
- **A SimCity hanging up [built].** When the SimCity with the line goes, or another of its kind
  calls in, what it was asked and had not answered fails at once, and its half-said line is
  dropped (`SimCityTcl.hungUp`), so the next starts clean.
- **When SimCity calls [built].** A SimCity starting dials once it has started: its start
  (`UIStartSimCity`) makes a new city, which would replace one Titan loaded before it. Sourced
  into a running game, `simcitynet.tcl` dials at once.
- **The city's name [built].** `sim CityName` answered with garbage, as `setAnyCityName` kept a
  pointer into Tcl's argument buffer; SimCity 5.0 keeps a copy, as `patch-sim.py` made 2.17's
  binary do (UPCYCLING.md). A
  restarted SimCity holds `Round Trip` as `Round_Trip` through other commands and a save, and a
  load answers with the loaded city's name (`probe-simcity-name-dev.yml`).

### A running machine's files from the Mac [partly built] (Don, 16 December 2026)

A file written into a running machine's disk image is lost or corrupts the file system: its
kernel holds the superblock, cylinder groups, inodes and directories in memory. So the files of a
running machine go through its own kernel. A stopped machine's image can be mounted on the Mac
directly ([sunos-ufs](../sunos-ufs/README.md), "Mounting an image on the Mac").

- **Get and put by rsh [built].** `get` (`cat PATH`) brings a file out and `put`
  (`cat > PATH`, then `chmod`) puts one in, 8 bits both ways, as root (`src/net/rsh.ts`). A
  recipe's `titan` events `put FILE PATH MODE` and `get PATH FILE` use them; the name probe puts
  a patched `sim` on the machine and restarts SimCity so. **[proposed]** The same as link ops,
  where the CLI names a file and gets its bytes.
- **The machine's NFS server.** SunOS 4 serves NFS version 2 over UDP (`nfsd`, `mountd`,
  `portmap`). With `/etc/exports` on the disk, the daemons started, and a UDP relay in Titan from
  a port on the Mac's localhost, the Mac mounts the running machine read-write:
  `mount -t nfs -o vers=2,udp,port=P,mountport=Q,resvport localhost:/ DIR`. Titan has no UDP yet
  beyond TFTP at `.1`. Whether macOS's `mount_nfs` still speaks version 2 is to be tried.
- **Titan's UDP [proposed] (Don, 16 December 2026).** A `Udp` beside `Tcp` in `src/net/`:
  `bind(port, fn(bytes, from))` and `send(host, port, bytes, fromPort)`, the 8-byte header and
  the checksum TCP already makes (0 from the guest is none). The adapter hands UDP at `.1` to it,
  and its TFTP server becomes the handler on 69.
- **Titan as the guest's NFS client [proposed].** On UDP, Sun RPC (XDR, AUTH_UNIX as uid 0) and
  three programs: portmap's GETPORT, mountd's MNT, NFS version 2's LOOKUP, GETATTR, READDIR,
  READ, WRITE, CREATE, REMOVE, MKDIR. Then the cabinet reads and writes any file of a running
  machine through its own kernel, with no shell and no quoting, as link ops and recipe events,
  and could serve them to the Mac as NFS version 3 from Node, as `sunos-ufs` would serve a
  stopped image. The guest needs `/etc/exports`, which makes `rc.local` start `nfsd` and
  `rpc.mountd`.
- **Fragments.** The adapter drops IP fragments, and SunOS's NFS reads and writes 8 KB at a time,
  more than a frame. As the client, Titan asks for 1 KB at a time and nothing fragments; a Mac
  mounting through a relay says `rsize=1024,wsize=1024`, or the adapter reassembles.
- **A mailbox disk, for bulk.** A SCSI target with no file system, whose blocks Titan's code
  answers (`ScsiDisk` takes any `BlockDevice`); the guest reads and writes it with `dd` on the raw
  device, which skips the buffer cache.

### Titan's web, files and printer (Don, 16 December 2026)

Titan serves what the guests' own programs ask for, in the protocols of their time: TFTP, HTTP
for the browsers on the disk, lpd for `lpr`, later NFS and WebDAV, and on other machines their own
networks (the PDP-7's Titan device, Chaosnet). Its files are its own tree, the same whichever way
they are reached.

- **TFTP both ways [built].** Besides `names` and the files the host serves, the guest puts
  files with SunOS's `tftp` (`put FILE`), and gets them back. They go in `Adapter.stored`, under
  the name given, and `received` tells whoever runs Titan; a recipe notes "received NAME N
  bytes" in Titan's text. Netascii, `tftp`'s mode unless told `binary`, is CR LF on the wire, both
  ways (`adapter.test.ts`).
- **Titan's web [built].** HTTP/1.0 on port 80 of Titan's address, `http://titan/`, for Netscape
  1.0, Mosaic 2.7b4 and Navigator 4.61 (`src/net/http.ts`, on any stack; a request line with no
  version is HTTP/0.9). No HTTPS, which none of them speak. Pages are Svelte components rendered
  on the server, compiled by `scripts/build-svelte.mjs`, into the HTML of 1994
  (`src/titan/old-html.ts`, by `www.py`'s rules): no style sheets, no scripts, no `<!-- -->`
  from Svelte, `<hr>` not `<hr/>`, ISO 8859-1 with ASCII punctuation, and no tables, which
  Netscape 1.0 lacks: columns are `<PRE>`, with a row's first cell a link.
- **Titan's dashboard [built].** `/` greets the browser by its address, says what Titan runs in,
  and links the machine's own site; then each report's few lines, its heading a link to its page,
  and every page has the reports' links at the top and bottom. A report (`src/titan/report.ts`)
  is a path, a title, a summary and blocks, with pages under its path; one Svelte component,
  `pages/Page.svelte`, draws them all, so whoever runs Titan adds a report without Svelte
  (`TitanWeb.add`). Titan's own:
  - `/network`: its addresses and the guest's, IP and Ethernet; the guest's names; the counts;
  - `/tcp`: ports listened on, with their `/etc/services` names; connections; counts;
  - `/files`: its files, linked, with sizes; `/files/NAME` gets one and PUT stores one;
  - `/web`: the browsers that have asked, by User-Agent, and the last hundred requests.

  The page's worker and the recipe add `/machines` (below). Both the worker and
  `sparc-recipe.mjs` add `/sunos` (`src/titan/sunos-report.ts`): what `ps` and `vmstat` would say,
  read from the kernel's memory through /vmunix's symbols; `/sunos/PID` for one process, with its
  parent, children and open files; `/sunos/net` for every socket, as `netstat -a`, with the
  processes that have it. The recipe adds `/simcity`, the SimCitys on Titan's 7777.
  `probe-titan-dev.yml` fetches the dashboard, `/sunos` and `/sunos/net` from the guest with
  `telnet`, and finds SimCity's own connection to Titan in the guest kernel's sockets.
- **Titan's machines [built].** (Don, 16 December 2026.) A registry of machines, each with a
  registry of screens, each screen a picture taken when asked (`src/titan/machines.ts`):
  `/machines` lists each machine's lines and its screens small; `/machines/NAME` is what the
  machine says of itself (the worker: model, clock, memory, cycles, its time and speed, pace,
  and each disk's image, size, what has been fetched and written) and its screens;
  `/machines/NAME/screens/N` is one screen whole. The pictures are `N.gif`, `N.jpg`, `N.png`
  and `N-small.gif`, a quarter the size each way, point sampled so the colors stay the
  screen's. Pages embed GIF, which every one of these browsers shows inline and which a screen
  is already: a cgthree's memory is indexes into its DAC's colors, a bwtwo's bits two colors
  (`frameBufferPicture`). GIF87a and baseline JPEG are Titan's own encoders
  (`src/titan/images.ts`), PNG the cabinet's. On a SimCity desktop of 47 colors the GIF is 61K
  in 18 ms and the same as the screen pixel for pixel; the JPEG is 323K at 33 dB, so JPEG is
  for photographs. Today a Titan has the machine it runs beside; the room's other machines
  join the registry when Titans ask each other over the switch. SunOS's `telnet` will not
  fetch a binary: an IAC DM in the data makes it discard what came before. The guests'
  browsers will.
- **HTTP from the CLI [built].** (Don, 16 December 2026.) `mx get`, `head`, `put`, `post`,
  `delete`, and `mx http METHOD` for any other (LINES.md, "mx"): the link's `http` request, a
  player's, goes to the machine's Titan, whose TCP makes the request as a browser of 1994 would
  (`httpFetch` in `src/net/http.ts`: HTTP/1.0, one request to a connection, the answer read to
  the close or its Content-Length). `titan` is Titan's own web; `tumtum`, `localhost` and the
  machine's room names are the guest, so `mx get http://tumtum/` is the NeWS workstation's
  Apache 1.3.42 over the guest's own network (`hostAddress` in `src/net/adapter.ts`). Tried live:
  Titan's pages, the guest's home page, a screen's GIF (PIL reads it), 5000 random bytes put and
  got back the same, a 404 and a PROPFIND's 405 exiting 1. Other machines in the room come when
  Titans route to each other; WebDAV's methods go now, and Titan answers them once it serves
  WebDAV.
- **Markdown as pages [proposed].** The repo's markdown, served as the pages `www.py` makes at
  build time, but on request: markdown-it, tables as definition lists for Netscape 1.0, links to
  `.md` as links to pages, PNG as GIF.
- **An admin interface [proposed].** The dashboard grows from reading into doing, for any
  browser on any machine: forms (Netscape 1.0 has them) to set the pace, kill a process, put a
  file, hang up a SimCity, and later the printer's queue. Reports gain actions the way they
  gained pages, as paths under their own.
- **WebDAV [proposed].** Titan's trees (its files, the repo's, `/tmp`, `/browser`) by WebDAV on
  the same server: `PROPFIND`, `MKCOL`, `PUT`, `DELETE`, `MOVE`, so anything that speaks it,
  the Mac's Finder included, browses Titan as a disk, and a Sun's client can too.
- **Titan as an NFS server [proposed].** On Titan's UDP, the server side of the same RPC programs
  (portmap, mountd, NFS version 2), so the guest mounts Titan's trees with its own `mount`, and
  every program on it reads and writes them as files:
  - `titan:/files`, Titan's own files, the ones TFTP and the web see;
  - `titan:/browser`, the browser's own storage for this site (the origin private file system),
    which lasts between visits, so work done on the Sun outlives its snapshot;
  - `titan:/user`, a folder of the user's own disk, when the user picks one and grants it
    (the File System Access API's directory picker, Chrome and Edge). Nothing is exported until
    then, the grant can be read-only, and the browser asks again each session. For development:
    edit on the Mac, compile and run on the Sun, the same files.

  In `/etc/fstab` as `titan:/browser /browser nfs rw,soft,rsize=1024,wsize=1024 0 0`: a kilobyte
  at a time keeps every datagram in one frame, since the adapter does not reassemble fragments.
- **Titan as a GatorBox [proposed] (Don, 1 January 2027).** The GatorBox joined AppleTalk Macs
  to Ethernet and its NFS servers. Titan does the same for the room's machines: Apple File Sharing
  (AFP over AppleTalk) for the emulated Macs, SMB for the PCs, NFS for the Suns, and the web and
  WebDAV for the browser, all onto the same trees, so a file saved by one machine opens on another.
  It is the easy way to pass files between emulators: a HyperCard stack from the Mac to HC-Web and
  back, a SimCity city between versions, a picture from a Sun to a Mac.
- **A printer for `lpr` [proposed].** Titan answers lpd (RFC 1179) on 515: a printcap entry
  `lp|titan:rm=titan:rp=pdf:sd=/var/spool/lpd/titan:` on the guest, and `lpr` sends the job,
  a control file and a data file, to Titan. Each print comes out as a PDF to download or print
  from the browser, and is listed on Titan's web. Plain text is set in Courier by Titan itself
  (a PDF writer in TypeScript). PostScript goes by one of three ways, by the queue named:
  - `pdf`: Ghostscript's `ps2pdf`, a PDF with the text and lines as they were; in Node the
    host's `gs`, in the browser Ghostscript compiled to WASM in a worker of its own, loaded at
    the first print;
  - `newsprint`, as Sun's NeWSprint did for printers with no PostScript of their own (the
    SPARCprinter): Titan connects to a Sun's NeWS server (port 2000) as a client, sends the
    job, and that NeWS renders each page on a canvas off the screen; the raster comes back
    (`writecanvas`) to be the PDF's page image. Period correct, and needs nothing but the guest.
    NeWSprint itself is not on the workstation's disks, and no copy is online; the Computer
    History Museum holds a boxed one
    ([catalog 102689471](https://www.computerhistory.org/collections/catalog/102689471)). The
    page setup it needs is small: Don's
    [newsprint.ps](https://github.com/SimHacker/PieMenus/blob/master/NeWS/newsprint.ps), the
    NeWS compatibility header for the LaserWriter, is the same idea run the other way;
  - **Sun's NeWSprint on OpenWindows 3's xnews [proposed] (Don, 26 December 2026).** NeWSprint
    is xnews run with no screen and its own PostScript: the Printer's Palette's driver script
    (`npcomm`, David Saffren, 1989) starts `$OPENWINHOME/bin/xnews` with `HOME` set to
    `$NPHOME/np/nps` and its keyboard on `/dev/null`. NeWSprint 2.5's `np/nps` (on its CD, in
    package SUNWsteNP) is 25 PostScript files, `init.ps` among them, which says "OWV3 postbeta
    compatible", sets `openwinversion 3` and loads itself with OpenWindows 3's packages
    (`/NeWSprint 2 0 findpackage`), and `bootstrap.ps`, `prolog.ps`, `dev.ps`, `prt.ps` and
    `ras_handler.ps`, which writes Sun rasters. The rest is eight small Solaris programs in
    `np/bin` (`np_filter`, the spooler's filter into the server, `ping_xnews`, `blt`, `fl`,
    `pv`, `cimghelper`, `eehelper`, `ras_handler`), which can't run on SunOS 4. So the plan is
    real NeWSprint PostScript in the xnews the person is already running, as OpenWindows 3's
    own previewer, `pageview`, renders PostScript in the running server: NeWSprint's package
    loaded once into that server, each job run in a process of its own on a canvas off the
    screen, with `np_filter`'s part done by Titan or a small script (what it sends is read from
    its strings and from the PostScript that answers it). A second xnews with no screen, as
    `npcomm` ran it, is for when nobody has OpenWindows up, or for long jobs on a print server
    of its own (below). The Printer's Palette's handlers
    (`descrip_*.ps`, `banner.ps`, `separator.ps`, `errorprint.ps`, `trailer.ps`, per printer)
    show the other end, a printer's resolution, paper and banner pages.
  - `newsprint` on a print server of its own: a second SPARCstation in the room, by default a
    copy of the workstation's own disks, or Solaris 2.x running Sun's NeWSprint 2.5 once Solaris
    boots, that only renders. In the page it runs in its own worker, as every machine does, so a
    long job (SimCity's twelve map pages) renders on another core while the workstation's
    desktop goes on; Titan passes it the job, and it sends the pages back. In Node it is a
    peer on the switch, as recipes have now;
  - `newsprint` as a shared service (Don, 26 December 2026): one print server on Don's
    server (hyperlook.org) for everyone, a machine that runs headless in Node there, so no
    browser has to run its own. Titan in the page sends the job over the room's link to the
    server and gets the pages back. It can be the SunOS NeWS renderer above or Solaris with
    NeWSprint 2.5. It is the default; the print server in a worker is the fallback when the
    service can't be reached or a page is offline. Other shared services run there the same
    way, such as a MUD everyone plays in. If traffic grows, heavy use becomes a subscription
    feature;
  - `distill`: Glenn Reid's Distillery (`still.ps`) run in NeWS first, which unrolls a program
    into the plain PostScript PDF was made from, then `pdf`
    (`repo-shows/postscript-distillery-to-pdf`).

  Where the pages go (Don, 26 December 2026), by where Titan runs:
  - **in the browser**: each job is listed on Titan's web and in the machine page's own panel,
    with its PostScript and its PDF to download, open in a tab or print from the browser;
  - **in Node** (the recipe player, a headless run): each job is written to a printer output
    directory, `DIR/printed/` beside the run's pictures (`--print-dir` for another), as
    `NNN-user-title.ps`, `.pdf` and `.txt` for plain text, so a recipe can print a stack and a
    test can compare the pages.

  The guest's queues are set up to match: `lw2`, the queue HyperLook's PrinterQueue stack and its
  Printer Command (`lpr -Plw`) expect, and `lp` for everything else, both to Titan, so
  PrinterQueue's `lpq` and Remove (`lprm`) work against Titan's queue, and Print Card in any
  stack comes out as a PDF.

  microm8's Apple II printer is the model: it reads a program's Epson ESC/P codes and draws the
  text and dots into a PDF (`core/hardware/common/escp_pdf.go`, with gopdf). Ported, the Apple's
  pages come out of the same printer.
- **Every machine's printer, one service [proposed] (Don, 26 December 2026).** The print
  server is Tiny Titan, on its own address in the room, not a spooler on any guest. The Sun runs
  no NeWSprint and no printer of its own: its printcap names Titan as the remote host, so `lpr`
  hands each job to the local lpd, which passes it straight on to Titan's port 515, and `lpq`
  and `lprm` ask Titan's queue. Titan takes jobs from every other machine by whatever channel
  that machine had, and all of them are listed, rendered and kept the same way:
  - **lpd on 515**, for the Suns and any other Unix in the room;
  - **the PDP-7's and the PDP-10s' paper consoles and line printers**: a listing as it came
    off the Teletype or the printer, either as **a continuous roll** (one long page, the way
    fanfold looked unfolded) or as **pages**, through a paging wrapper that breaks it at form
    feeds and every 66 lines and puts each page on a background: green bar, blue bar, plain
    white, or the faint pattern of the paper of the time, with a header (the machine, the job,
    the date), a footer and the page number, all chosen per queue;
  - **ITS's XGP and Dover**: XGP files from the spooler that `xgp11` prints from, and Press
    files meant for the Dover, both turned into page images
    ([PDP10-NEIGHBOURS.md](PDP10-NEIGHBOURS.md); the ITS project's
    [doc/printing.md](https://github.com/PDP-10/its/blob/master/doc/printing.md) does XGP and
    scan files to PBM or PDF);
  - **the Apple II**: the printer card's Epson output (microM8's emulated card hands it to Titan
    instead of writing its own PDF), and prints of the screen itself: hires and lores graphics as
    images, and the text screen as text, 40 or 80 columns, as [APPLE2.md](APPLE2.md) plans for
    copying;
  - **Micropolis**: the city map, the graphs, the evaluation and the newspaper, printed from the
    browser's Micropolis to the same queue, so a city printed from 2026 sits in the list beside
    one printed from SimCity on the Sun in 1992;
  - **any emulator added later**: a channel is a small adapter that hands Titan a job (a name,
    the machine, the user, a kind: text, PostScript, Epson, XGP, Press or image) and the bytes.
  - **HyperLook and SimCity**: Print Card in any stack pipes the card's drawing as PostScript
    to the printer command, and SimCity's Print City dialog prints the small map on one page or
    the large map on twelve, each page a raster written with `writecanvas` and turned into
    PostScript by `ras2ps`, then sent to its Printer Command, `lpr -Plw2`. With `lw2` going to
    Titan, a printed city comes out as a PDF of one page or twelve, which the browser can
    also show assembled into the one big map.
- **PizzaTool's fax [proposed] (Don, 26 December 2026).** PizzaTool ordered by mail: Send Order
  ran `/usr/ucb/mail -s 'Pizza Order' pizza-server@poit.eng.sun.com` (with a copy to the address
  in its Email field), and a server at Sun spooled the order's PostScript to NeWSprint and faxed
  the page to the pizza parlor's number with `sunfax`
  ([faxpizza.ps](https://github.com/SimHacker/PieMenus/blob/master/NeWS/pizzatool/faxpizza.ps),
  beside [pizzatool](https://github.com/SimHacker/PieMenus/blob/master/NeWS/pizzatool/pizzatool)).
  In the room:
  - **mail to Titan**: the guest's sendmail relays through Titan (`DS` in `sendmail.cf`), which
    answers SMTP on 25 and takes mail for `pizza-server` itself, whatever the domain; the
    copy to the Email field goes back to that user's mailbox on the guest, so `mail` shows it;
  - **the order to a page**: the order's PostScript goes through the `newsprint` queue above,
    rendered by the guest's own NeWS, as the original server did;
  - **the fax machine**: Titan's fax queue turns each page into a fax as one arrived, one bit
    deep at 204 by 196 dots an inch, with the sending station's header line across the top
    (date, time, sender, the number dialed, page 1 of 1); it comes out of a fax machine in the
    room, on curling thermal paper, and as a PDF to download or print. No phone is dialed: the
    number is printed on the page. A Pizza Parlor stack in the room can take the call, show the
    order and answer by mail when the pizza is ready.

- **A GatorBox, later [proposed].** Cayman's GatorBox put LocalTalk Macs on Ethernet and gave them
  NFS as AppleShare volumes. Titan between an emulated Mac and the Suns can do the same, AppleTalk
  on one side and NFS on the other.

### Snap! on Titan's web [hook built, Snap's page next] (Don, 23 December 2026)

Snap!'s web blocks reach the room's machines with a URL prefix, `titan://`, in place of
`http://`: `titan://titan/machines` is Titan's own web, `titan://tumtum/` the guest's web
server through Titan's TCP, the names `mx get` uses, `titan://HOST:PORT/PATH` any other port.
The `//` is needed: Snap!'s `url` block puts the page's protocol in front of a URL that lacks one
near its start, which would make `titan:/machines` into `https://titan:/machines`.

Every Snap! block that reads the web goes through `XMLHttpRequest` the same way, opened, sent,
then polled until `readyState` is 4: `url` (`Process.prototype.reportURL`, threads.js) and the
HTTP library's request and binary-data blocks (`xhr_request`, `xhr_binary`, extensions.js). So
the hook is one constructor in Snap!'s window (`apps/ties/src/lib/snap/titan-xhr.js`,
`installTitan`): the browser's own XHR for every URL but `titan://`, which it answers through
the room's network. The library's costume and sound blocks load through an image or an audio
element; `installTitan` wraps those two primitives so a `titan://` URL is fetched first and
loaded as a blob: URL, which brings a machine's screen in as a costume
(`titan://titan/machines/NAME/screens/0.png`). Snap!'s code is unchanged. Tests run the hook
alone and Snap!'s own `reportURL` against it.

For the hook to reach Snap!'s window, Snap! is served from hyperties.org, its release unchanged
with its source linked (AGPL), and framed as Sketchpad is. The machine page then makes each
request with the machine link's `http` request, or with `httpFetch` on the room's stack.

### One namespace: titan:// for every machine [page hosts built, guests proposed] (Don, 23 December 2026)

Don: running machines register with Titan's URL handlers to publish static content and services
to anyone by a `titan:` URL, so Micropolis has a direct interface, and servers or user
interfaces on the Sun (HyperLook) can orchestrate Snap!, SqueakJS, the Apple II, ITS, TOPS-10,
the PDP-7's Forth and Micropolis; then MCP and agents join in.

- **Hosts on the page [built].** Anything running on a machine page answers `titan://NAME/...`
  under a name of its own (`apps/ties/src/lib/titan-hosts.js`: `serveTitan(name, handler)`,
  `fetchTitan(req, network)`). A name the page does not serve goes on to the network, Titan and
  the guests. The page's handle is `window.titan` (`fetch`, `hosts`, `get`), for the console, the
  CLI's `tab:` link and agents.
- **Micropolis [built].** Its cabinet serves `titan://micropolis/` through the port's message
  bridge: `/ticks`, `/city.cty` (SimCity's own file), `/city.mop`, `/city.yml` (the screen, the
  view, the recent messages), and `POST /command/ID` to run any command on its bus.
- **Snap! [hook built].** Its web blocks reach every host the same way (above).
- **Guests [proposed].** A program on a guest registers a name and a port with Titan over the
  machine link's JSON lines (`register NAME PORT`), and `titan://NAME/` is HTTP to that port
  through Titan's TCP: a Tcl server in SimCity for X11, a PostScript server in NeWS, a CGI on the
  Sun's own httpd. Titan's web lists every registered name. A HyperLook stack on the Sun then
  drives the others with the same URLs, as a guest's browser already reaches `http://titan/`.
- **The other machines [proposed].** Each answers by its own carrier behind the same names: the
  PDP-10s by Chaosnet or their consoles, the PDP-7's Forth by the Titan device, the Apple II by
  its cards, SqueakJS and Caffeine by message bridges as Micropolis has.
- **One namespace [proposed].** `titan://` takes the place of `machine://` in LINES.md
  ("Generated content has a URL"): a machine's screens, transcripts and maps are paths on its
  host, `titan://player1/screen/1.png`, so one scheme names everything the room can reach.
- **MCP [proposed].** One server whose resources are `titan://` URLs, listed from the hosts and
  read through `fetchTitan`, and whose tools are each host's services (Micropolis's commands,
  a guest's `tcl` and `shell`), so an agent works the room the way a page or a Snap! script does.

### A gateway on hyperties.org: titan:// on the web [proposed] (Don, 26 December 2026)

`titan://foo/bar` is also `https://hyperties.org/titan/foo/bar`, so anything on the web (a link
in a page, a script, an agent, a program on a guest) can reach the room's machines without being
in the room.

- **Signed in**, the gateway knows whose machines to reach: the account's rooms and fleets. The
  hyperties.org server holds a connection to each of the account's open tabs (the room server,
  `apps/rooms`, already does for players), hands the request to the tab whose page serves `foo`
  or whose machines can reach it, the tab answers with `fetchTitan` as it answers its own
  `titan://` requests, and the server returns the reply. With no tab open, a 503 saying so.
- **Not signed in, read-only and safe**: a host can publish some of its paths for everyone, a
  screen as PNG, the 340's drawing, a city's file, a machine's status, marked public by the host
  that serves them. Only GET, only those paths, rate-limited and cached, so a published link
  (`https://hyperties.org/titan/player1/pdp7/340/drawing.svg`) works for anyone who follows it,
  and nothing can be written or run that way.
- **Names**: the same as in the room, with the owner first when it is not the asker's own
  (`/titan/player1/...`, `/titan/m2.player1/...`).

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
- **The world's name** is DNS-shaped, `m2.player1.magere-brug-k3x9q2mp`, for the page, the server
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

## Instance groups: an in-browser cloud [proposed] (Don, 15 December 2026)

A fleet's machines are configured as **instance groups**, as a cloud configures its servers:

- **An instance template** points at a snapshot inside a cartridge (a saved session to start
  from) and adds parameters to customize it. Templates are selfish objects, as snapshots are
  ([SAVE-FILES.md](SAVE-FILES.md)): a template inherits from another and overrides what it
  changes. A template is a level of indirection, and a place to inject values.
- **An instance group** has a template, a minimum and maximum number of instances, and its own
  values for the template's parameters. Each instance gets an **instance id**, injected into the
  parameters, as a recipe's definitions get theirs (`${instance}`): its machine number, its
  name, its host id, its disk overlay.
- **A single machine is a group of one.** Nothing is configured one way for one machine and
  another way for several.
- **Anyone can turn a group's maximum from 0 to 1, or to n**: one SPARCstation, or one for each
  player.
- **An admin interface** lets super users go into edit mode to create, delete and reconfigure
  groups and templates.

**Networks from templates and modules.** Configuring a network by hand gets complicated, so
common setups come as preconfigured templates and modules you switch on:
- add another SPARCstation as a SimCityNet client of the first;
- connect two fleets over WebRTC;
- add other people to your own network in a particular role and configuration: a player with
  their own machine, a viewer, a second operator at your console.

The unlicensed joining machine of
[PAGE-AND-GUEST.md](sparcstation/PAGE-AND-GUEST.md#the-machines-id-a-link-that-breaks-the-key)
is such a template: SimCity's head, with the instance's own host id.

**Remote devices and viewers.** Other people can drive and watch a machine from their own
browsers, over the room's channels:
- **Input:** a remote light pen on the PDP-7, and remote mice and keyboards on any machine.
  Their devices send event streams ([EVENT-STREAMS.md](EVENT-STREAMS.md)) to the machine's
  devices, as local ones do.
- **Viewers:** remote screens. The 340's remote views use tiny-titan
  ([340-WINDOWS.md](340-WINDOWS.md)); other machines use frames
  ([SCREEN-VIEWS.md](SCREEN-VIEWS.md)).
- **Roles:** a person's role in the network decides which devices they may drive and which
  screens they see.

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

### The map of goals [proposed] (Don, 16 December 2026)

Like the map in Grand Theft Auto, with its places and the goals waiting at them, and a browser
of them all: a map of the network that shows goals on particular machines, window systems and
applications. You have to get there, but the point is showing you how, so it isn't hard; you
just have to do it. The mystery room ([NEWS-WORKBENCH.md](sparcstation/NEWS-WORKBENCH.md),
item 11) hides its clues. The map is the other half: it says what there is to do, and where.

- **Places, nested.** A machine (the PDP-7, the KA10, a SPARCstation, the Apple II), then its
  system or window system (ITS, TOPS-10, SunView, NeWS 1.1, OpenWindows, X11), then the program
  (HILO, Zork, ANIMAL, MUD, SimCity, HyperLook, PSIBER). In a room, the machines are the
  players' machines by address, as the network panel already lists them.
- **A goal says where and how.** Each one names its place (the catalog entry, and the machine,
  system and program) and its steps. A step can have a "show me" that opens the place: the
  page, the outline node, the word in memory, the window. The steps tell you which login,
  which window system, which menu or pie, which panel.
- **The machine judges.** A goal is done when the machine shows it happened, read from the
  machine itself: HILO's finish and its guess count, ANIMAL's "Howdy", a window opened on
  another player's screen. Probe recipes play each goal through and are its test.
- **Kept, then shared.** Done goals are kept in the browser first; in a room, the room can
  show who did what.
- **Two views of one list.** A browser lists the goals by place, done or not. The map draws
  the network: machines as places with their systems and programs inside, and goals pinned to
  them. Both read the same registry: the catalog entries and the goals the programs declare.

Built (16 December 2026): the registry's first entry. HILO's **Mind Reader**: guess right on
the first try four games in a row, by reading `SECRET` in the Memory panel
([tapes/hilo/README.md](tapes/hilo/README.md)). `apps/ties/src/lib/challenges.svelte.js` keeps
what is done. Each challenge in `cabinet-programs.js` carries `where`, `how` with "show me"
steps, and how many wins in a row. The Play node states it, counts the streak and lists the
steps.

Candidates already in these docs:
- the 340 daisy's top petal at 1707, in the PDP-7 Forth demo;
- ANIMAL saying "Howdy" on ITS, once INQUIR knows you
  ([PDP10.md](PDP10.md#accounts-inquir-and-pword-planned));
- SimCity's windows opened on another player's screen;
- `quack.au` played on someone else's Sun;
- SoftTTY found in NeWS's pie menus;
- PSIBER's deck open on OpenWindows.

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

The levels become presets of per-person grants once rooms need a sign-in: who may join which
game, and in what role (root, screen, mayor, watcher), granted by a group's own admins
([ACCOUNTS-AND-LIBRARY.md](../../server/ACCOUNTS-AND-LIBRARY.md#groups-game-roles-and-private-servers-proposed-don-16-december-2026)).

What does need limits is what reaches the real world, all of it outside the guests:

- **The adapter's services at `.1`** reach only what the operator lists, and never relay to the
  internet at large.
- **The server**: rooms, messages and TURN bandwidth have caps per person, per room and in
  total; the advisor's LLM calls have a budget.
- **Your own speakers and screen**: the page's mute and its pointer and keyboard release are
  the player's, and nothing in a guest can take them away.

### Claude as the red team [proposed] (Don, 15 December 2026)

The fun part is letting Claude loose to test all this. It sits at a terminal on a machine in a
room, typing through the console's language-model grant ([LINES.md](LINES.md)), with the
period's tools and the room's goals. Its findings go in the repo as bugs.

- **At each trust level:** in a lab room, the meta game: pranks, a worm, windows on another
  player's screen. In a campus or production room, it tries to cross between players, which
  the switch should stop.
- **Against the boundaries outside the guests:** these are the ones that count. The switch's and
  the router's rules, the adapter's services at `.1`, the server's caps, the page's mute and its
  pointer and keyboard release. It tries to loosen each from inside a machine, and from a
  player's browser.
- **In a sealed room** first, on machines where nothing real is at stake, as the worm of 1988
  would be shown. Anything aimed at the real server is run by Don, on purpose.
- **As a player too:** it can be one of the other players in a room, to test what a stranger
  can do to you.

## For SimCity on two SPARCstations

1. The LANCE's transmit and receive connected through the worker to the page's adapter.
   Built (13 December 2026). See *The first ping*, below.
2. The adapter and the switch: two machines in one tab, `ping m1` (built, 13 December 2026;
   see *The switch, and two machines*), then two tabs as two players, `ping player1` (built,
   14 December 2026; see *Rooms: players over WebRTC*).
3. On the disk: `/etc/hosts` as above, the default route, the room's trust (above), and a way
   for the second cabinet to allow the first on its display (`xhost +player0`) and start SimCity's sound server
   (`res/sounddev`) on its display, so the second player hears their own sounds: a launcher, or
   a step the page runs on joining. Built (13 December 2026): `/etc/hosts`, the route and the
   trust by `build.sh home`, `xhost +` in `.xinitrc`, and the launcher `simcity-sound`; the page
   running it on joining is to come.
4. Add Player... `player1:0` from the first cabinet's SimCity (on the switch, by address, built
   13 December 2026; see *SimCity on two machines*). Both hear their sounds: SimCity's
   `send` to the `Sound` interpreter goes through each player's X server to that player's own
   sound server.
5. The room's WebSocket on hyperties.org, and WebRTC: two computers. The room server and its
   container are built; two browsers on one computer reach each other through it.
6. TURN, if a pair of NATs needs it.

In the page, The network node shows all of it as it happens (*The network panel*, below).

### The first ping (13 December 2026)

The adapter is [`src/net/adapter.ts`](src/net/adapter.ts), and for now it is only the router.
It answers ARP for `192.168.60.1` with its own made-up Ethernet address, `2:60:0:0:0:1`
(locally administered, so no maker's), turns an ICMP echo request to `.1` into the reply with
both checksums redone, and counts and drops everything else. `Sun4c.plug(adapter)` sends the
LANCE's frames to it; its frames come back through `Sun4c.receiveFrame`, as a device event once
they have crossed the wire at 10 Mbit/s. That is never sooner than the next event, so a reply
made inside the LANCE's transmit waits for the transmit to finish. Frames in flight are not in
a snapshot. The page's worker (`sparc-worker.js`) and the recipe player (`sparc-recipe.mjs`)
each plug one in.

[`probe-ping.yml`](sparcstation/recipes/news-workstation/probe-ping.yml) runs it on the NeWS
workstation from the console snapshot, with nothing changed on the disk (`/etc/hostname.le0`
already brings `le0` up as `192.168.60.2`):

    192.168.60.1 is alive
    PING 192.168.60.1: 56 data bytes
    64 bytes from 192.168.60.1: icmp_seq=0. time=0. ms
    ...
    3 packets transmitted, 3 packets received, 0% packet loss
    ? (192.168.60.1) at 2:60:0:0:0:1

The rings carry real traffic both ways. `netstat -i` counted 9 frames out and 5 in: the guest
also sends things nobody answers yet, which the adapter drops.

### The switch, and two machines (13 December 2026)

The adapter is now the full per-machine router and 1:1 NAT, not only the loopback to `.1`:

- **Proxy ARP** for any address the switch can reach, answered with the made-up `2:60:0:0:1`.
- **Out**, a packet for another machine has its source rewritten from the guest's `.2` to this
  machine's fleet address (`192.168.60.(10 + m)`) and is handed to the switch, stripped of its
  Ethernet header. **In**, the destination is rewritten back to `.2` and wrapped in a frame for
  the guest. The IP header checksum is recomputed and TCP's and UDP's are repaired incrementally
  (RFC 1624), so SimCity's TCP crosses, not only ICMP.

The **switch** ([`src/net/switch.ts`](src/net/switch.ts)) routes IP packets between machines by
destination address. Its routing core is pure and unit-tested with two adapters pinging each
other and a TCP segment NATed both ways; in the page it lives in a `SharedWorker`
([`apps/ties/src/lib/sparc-switch.js`](../../apps/ties/src/lib/sparc-switch.js)) shared by every
machine in the browser, this tab and others. Each machine's worker joins to get its number, m0,
m1, ..., and the membership is pushed back so the adapters can proxy-ARP for each other. Frames
cross as transferred `ArrayBuffer`s; the page bridges its dedicated worker's traffic to the
`SharedWorker` without copying it. So two SPARCstations, in one tab or two, reach each other:
with `/etc/hosts` naming `m1` as `192.168.60.11`, `ping m1` from `m0` goes out its LANCE, through
its adapter and the switch, into the other's LANCE, and the reply comes back.

Headless, the recipe player ([`scripts/sparc-recipe.mjs`](scripts/sparc-recipe.mjs)) proves this
with two real machines in one process: a recipe's `peers:` lists more machines, each resumed from
a snapshot and attached to the same switch, running in lockstep with the one being driven.
[`probe-switch-ping.yml`](sparcstation/recipes/news-workstation/probe-switch-ping.yml) boots two
NeWS workstations from the console snapshot and pings m1 from m0:

    PING 192.168.60.11: 56 data bytes
    64 bytes from 192.168.60.11: icmp_seq=0. time=1. ms
    ...
    3 packets transmitted, 3 packets received, 0% packet loss

Both guests think they are `192.168.60.2`; the switch and the adapters' NAT give each its own
address on the wire, m0 `.10` and m1 `.11`.

### SimCity on two machines (13 December 2026)

[`probe-simcitynet-addplayer.yml`](sparcstation/recipes/news-workstation/probe-simcitynet-addplayer.yml)
plays two NeWS workstations, each with its own steps. m1 starts OpenWindows with olwm and runs
`xhost +` until its X server takes it. m0 resumes SimCity for X11 at its Chooser, runs
`xdpyinfo -display 192.168.60.11:0` from the Talk line until m1 answers, then evaluates
`AddPlayer 192.168.60.11:0`. SimCity's Controls, Overall Map, Chooser and Notice come up on
m1's screen, drawn by the SimCity on m0, about 1,990 packets across the switch:

    Added a player on X11 Display "192.168.60.11:0.0".

The network was not what stopped it first. DUX's Tk opens a second X display only when the
license says Multi Player, and the no-key `sim` never said so; every display but the first
failed with "couldn't connect to display" before making a socket. Two screens of one display
share a connection, so the two-cgthree tests never met it. `patch-sim.py` patched it in 2.17;
SimCity 5.0, on the disk now, has no license check
([UPCYCLING.md](sparcstation/UPCYCLING.md#fixes-and-patches-to-the-period-software)).

Then by name, with sound (13 December 2026). `build.sh home` writes the table above into
`/etc/hosts` (`m0` to `m15`, and `player0` to `player15` with machines 0 to 3 each),
`192.168.60.1` into `/etc/defaultrouter`, which SunOS's `rc.local` makes the default route, and
`+` into root's and don's `.rhosts`; `/etc/hosts.equiv` already had `+`, root no password and
the ptys `secure`. `.xinitrc` runs `xhost +`. `simcity-sound` starts SimCity's sound server on
the display it is run on, once the display answers. It is a command and not part of every
session because the server keeps `/dev/audio` open while it runs, and a SimCity started on that
machine replaces it with its own.

The test now has m1 run `simcity-sound`, and m0 wait until `Sound` is in m1's `InterpRegistry`
(`xprop -display m1:0 -root`). Adding the player before that would lose their sound for good:
SimCity drops a head's sound server after the first `send` that fails. Then m0 evaluates
`AddPlayer m1:0` and `UIMakeSound fancy Computer`. m1's screen says
`Added a player on X11 Display "m1:0.0".`, and the report's `heard` has 21,660 samples from
each machine's speaker, m0's and m1's, and 2,120 frames crossed the switch.

In the page, each SPARCstation's **The network** node shows its name and address on the switch
(`m1`, `192.168.60.11`), the other machines on it, and on the NeWS workstation the two steps:
`simcity-sound` here, Add Player... `m1:0` there. Checked in two tabs that they name each other
`m0` and `m1`; Add Player... across two tabs is tested headless so far, not yet by hand.

Not there yet: the page running `simcity-sound` on the joining machine and Add Player... on the
host's, for two people.

Still to come here: a direct `MessageChannel` between a pair of workers on their first frame, so
same-tab traffic skips the `SharedWorker` (the optimization above).

### Rooms: players over WebRTC (13 and 14 December 2026)

**The switch, for a room.** Each player's switch knows its own player number and routes by
the address's third byte: `10.0.p.(10 + m)` is player p's machine m, and the player's own
machines are also `192.168.60.(10 + m)` to it. A packet for another player leaves on that
player's trunk already rewritten into the receiver's terms, source `10.0.<me>.(10 + m)` and
destination `192.168.60.(10 + m)`, with the checksums repaired as the adapter repairs them. A
packet that arrives on player q's trunk must come from `10.0.q.x`; anything else is dropped and
counted. The routing is in [`src/net/switch.ts`](src/net/switch.ts), unit-tested with two
switches joined by a trunk.

**Headless**, a recipe peer with `player: 1` is another player with its own switch, the trunk a
function between the two ([RECIPES.md](sparcstation/RECIPES.md)).
[`probe-room-addplayer.yml`](sparcstation/recipes/news-workstation/probe-room-addplayer.yml):
SimCity for X11 on player 0 waits until `Sound` is in `player1:0`'s registry, then
`AddPlayer player1:0` and a sound; SimCity comes up on player 1's screen and both speakers play.

**The room server** is [`apps/rooms`](../../apps/rooms): a WebSocket at `/rooms/ws` and
`/rooms/health`, standalone Node in its own container (`wwsff/rooms`, beside the others in the
compose file), with Caddy sending `/rooms/*` to it. It only introduces: a join gets the
player's number, who else is there and the ICE servers (Google's STUN for now), and it relays
the offers, answers and candidates between players. No packet of the machines passes through
it. In development the Vite server runs the same code (`apps/ties/vite.config.js`).

What it lets in ([server/SECURITY.md §6](../../server/SECURITY.md)): pages from hyperties.org
only, 64 connections from one address, and 30 joins a minute from one address, since a join
shows who is in a room; with room names of eight random characters after the bridge, that
makes a room impractical to find by trying names. With `TURN_SECRET` and `TURN_URLS` it adds
the TURN relay to each welcome, with credentials made for that player that expire after six
hours; coturn checks them with the same secret and keeps no list of users
([`deploy/turnserver.conf`](../../apps/rooms/deploy/turnserver.conf), the `turn` service in
compose, live on hyperties.org since 16 December 2026). `relay=1` in a player's link connects
that player only through the relay, so the others never see their address. Two relay-only
peers in one page, both relayed through it, open a data channel in about 270 ms with a 34 ms
round trip from Amsterdam.

**In the page**, a fleet is a browser's switch, the `SharedWorker` named by `?fleet=` (none by
default), so one browser can be two players. The room is in the fragment, `#room=<name>`, and
the page follows it changing. One tab per fleet holds the uplink, by `navigator.locks`
([`apps/ties/src/lib/room-uplink.js`](../../apps/ties/src/lib/room-uplink.js)): it talks to the
room server, makes one `RTCPeerConnection` per other player with a negotiated data channel,
`ip`, unordered and with no retransmits (IP above makes its own repairs), and carries packets
between the channel and its switch. When a tab holding the uplink closes, another takes it over.
A channel queue over 1 MB drops packets rather than grow.

Tested 14 December 2026 in one browser, two tabs as two fleets in one room: from player 0's
console, `ping player1` said `player1 is alive`, and `rsh player1 who` printed player 1's
`don` on the console. Then on hyperties.org, two tabs through the live room server: ICE
direct, 1 ms, and pings and `rsh` across the trunk. Next, two computers.

**Where the other player is.** The panel says it in words: in this browser (another tab or
window), on this computer (another browser), on this local network, across the internet
(nearby, in this region, across a continent, or long haul, by the round trip), or through a
TURN relay; with over TCP, through a VPN, over mobile data or over Wi-Fi when the local
candidate says so. Each uplink tells each player, through the room server's signals, its
browser's id (kept in `localStorage`, the same in every tab) and a device token (a hash of
the platform, screen and time zone, so two browsers on one computer share it and nothing
readable leaves the page). Whether the two share a public address comes from the
server-reflexive candidates ICE already traded. The guesses are in `placeOf`, in
`room-uplink.js`; two computers alike in platform, screen and time zone look like one.

### Mail (14 December 2026)

Every snapshot is tumtum inside, so a guest cannot tell its name in the room, and SunOS's
sendmail put `@tumtum` on every sender: a reply went back to the replier's own machine.
Only the outside knows the name, so the adapter tells it. The router at `.1` answers TFTP for
one file, `names`: the machine's names in its room, the room's name for it first (player p's
m0 is `player<p>`, their machine m `m<m>.player<p>`, and `m<m>` too to its own fleet; alone, a
fleet is player 0). `machineNames` and the TFTP server are in
[`src/net/adapter.ts`](src/net/adapter.ts), tested with the requests SunOS's `tftp` sends.

On the NeWS workstation `build.sh mail` makes `/etc/sendmail.cf.room` from Sun's subsidiary
`sendmail.cf`, which sends straight only to hosts in NIS (there is none) and the rest to
`mailhost`. Three changes: the name from the router as `$w` (before `$j`, which is made of it)
and in class `w`; the room's machines, `m0` to `m15` and `player0` to `player15`, in class
`H`; and two rules in ruleset 0 that send mail for `user@player1` and `user@m1.player1` over
TCP with the bare user, so the receiver keeps it however it names itself. `netnames`, which
`rc.local` runs every 15 seconds, fetches the names with `tftp 192.168.60.1`, and when they
change makes `/etc/sendmail.cf` from the template and starts the sendmail daemon again.
`mail don@player1` then goes out from `don@player0`, and a reply comes back.
[`probe-room-mail.yml`](sparcstation/recipes/news-workstation/probe-room-mail.yml): player 1
mails player 0, which shows its names, the mail, and player 1's Apache answering.

`talk` is not fixed by this: it puts the caller's own address in its packets, `192.168.60.2`
on every machine, so the answer goes back to the answerer's own machine.

### The web (14 December 2026)

Apache 1.3.42 (2010, the last 1.3) runs on the NeWS workstation, built on the machine by
`make-apache.sh` with gcc 2.7.2.3; its Configure knows SunOS 4. `httpd.conf` sets
`UseCanonicalName Off`, so the server names itself with the `Host` the browser asked for:
`http://player1/` from any machine in the room. The site is a tree of markdown and PNG in
[`news-workstation/www`](sparcstation/news-workstation/www), which `www.py` makes into the
HTML and GIF that Netscape 1.0, Mosaic 2.7b4 and Navigator 4.61 read (`build.sh www`). The
browsers open it when started with no address.

### The network panel (14 December 2026)

The network node in the page shows the whole network, live, from what the switch, the
adapters and the uplink report ([`NetworkPanel.svelte`](../../apps/ties/src/lib/NetworkPanel.svelte)).
A page watching asks the switch for a view each second; nobody watching, nothing is gathered.

- A picture: this fleet's machines, the switch, the room server, each player's trunk with its
  packets a second, dashed until its channel opens.
- **Machines on the switch**: name, address on the wire and in the room, what each runs (a link
  to its page), packets and bytes each way, and its adapter's counts (ARP, pings of `.1`,
  routed, dropped).
- **Players**: each player's connection and ICE state, the path ICE chose (direct on one
  network, across NATs, or a relay, with the round trip), the trunk's counts, and the channel's
  settings and messages.
- **Connections**: every TCP, UDP and ICMP conversation the switch has seen, from the end that
  sent first to the other, by name and service (`player1:shell`, `m1:x11 :0`), with packets,
  bytes and state; the last 200 are kept.
- **Streams**: the data channels, and video and audio (none yet: screens and sound cross as X
  and the sound server's connections inside `ip`).
- **Configuration**: the addresses inside a machine and on the wire, the router, the room
  server, the ICE servers, the channel's settings, and on the NeWS workstation `/etc/hosts` as
  `build.sh home` writes it, with the live lines marked.

Editing the configuration from the panel comes later.

### Joining a game (14 December 2026)

The entries tagged `multiplayer: network` (Multi Player SimCity for X11, one screen and two)
start a room as the page loads, and show its link above the screen with a Copy button.

**Every tab is a player.** The tab that started the room is player 0, and keeps that in its
session (`room-host:<room>`), over a reload. A tab opened from the room's link gets a fleet of
its own, a switch named for the tab and kept in its session, so it joins as the next player,
`player1`, then `player2`. Names are then the same for everyone: a player's machine is
`player`*n*. A tab opened on the page without the link is still another machine of the same
player, `m1`.

**The other player's page.** The game's entry names a page for players it invites
(`runs.joiner: systems/news-workstation/simcity-x11/join`), and the room's link opens that page, not the game's.
A link to someone else's room opened on the game's page goes there too. The joiner's entry
(`multiplayer: joiner`) resumes `simcitynet-x11-guest`: OpenWindows 3 and olwm on the color
screen and `simcity-sound` on the display, no SimCity. Above its screen it says whose game this
is and what happens next, and it hands out no links and starts no rooms: only the player running
the game invites anyone.

**Add Player, done for them.** The host's page sends `join player`*n*`:0` on ttyb, once for each
player who comes into the room (the worker's `ttyb` message, three bytes at a time into the
Z8530's receiver). `/dev/ttyb` is `crw-rw-rw-` and nothing else uses it; `/dev/ttya` is not
readable by `don`. In `simcitynet.tcl`, `SCNListen` starts a shell that reads ttyb and leaves
`/tmp/scn-join/player1:0`, and `SCNJoins`, every 5 seconds, pings each one's machine (a player
can be in the room before their machine is up, and an X connection to no machine holds SimCity
for a minute and a half), then `AddPlayer player1:0.0`. A display already playing is done; one
that never answers is dropped after 60 tries.

A third player who came in late was sometimes never added (Don, 16 December 2026). Every `exec`
in SimCity's Tcl lost a file descriptor (the 2007 tree's `Tcl_CreatePipeline` opened its
`mkstemp` files twice), `SCNReadNames` runs `exec cat` per name every five seconds, and a few
minutes into a game SunOS's 64 were gone: the join's `exec touch` failed with "Too many open
files" inside a `catch`
([`probe-simcitynet-late-join.yml`](sparcstation/recipes/news-workstation/probe-simcitynet-late-join.yml),
[`probe-simcity-fd-leak.yml`](sparcstation/recipes/news-workstation/probe-simcity-fd-leak.yml)).
SimCity's Tcl now uses the descriptor `mkstemp` returns, and the counts stay level.

Tested 14 December 2026 headless
([`live-room-join.yml`](sparcstation/recipes/news-workstation/live-room-join.yml), a recipe
`serial` step with `port: b`): SimCity on player 0, a guest desktop on player 1, `join
player1:0` on ttyb, and SimCity's windows opened on player 1's screen. A `join player7:0` for no
machine left SimCity answering.

**Player 0 is the host.** The room server gives 0 to the tab that started the room, which says
`host` in its join (its session keeps `room-host:<room>`), and again when it comes back after a
reload. Everyone else counts from 1. Before, the lowest free number went to whoever came next,
so a guest could become `player0` while the host's tab was away, and the page took a machine
with no SimCity for the game's. A guest whose room has no `player0` says the host is away.

**Names.** Every name has a default, so a demo needs no typing. Names are up to 24 printable
characters. The host's page has "Your name" (Foo at first, kept in the browser's `room-name`)
and "Their name" (Bar0) above the invite. The link carries both: `#room=…&from=Foo&you=Bar0`.
Each link handed out, by Copy or by opening it, moves Their name on to the next: Bar1, Bar2, or
the next number after one typed in. The count is kept in the tab. The invited page shows
"Their name" as text, from `from=` until the room says it, and "Your name" filled in from
`you=`, theirs to change. The tab keeps it as `room-name:<room>`, so a joiner tab in the host's
browser doesn't take the host's name. The fleet's switch keeps a player's name and gives it to the
tab holding the uplink, which sends it to the other players in the room's `about` message, again
whenever it changes. The uplink gives the switch the names it hears with the room, so every
tab of a fleet shows them. One machine of the host player's sends `join`:
the first whose game called in, which the switch names to every tab (`game`), whatever its number. A second
game of the same player's would add every player again. The host's page sends `name :0 Don` and `name player1:0
Alice` on ttyb before the joins. The ttyb shell leaves each in `/tmp/scn-name/`, and `SCNJoins`
reads them in. SimCity's Talk line then says `Alice: hi`. Before, it showed the bare text, from
anyone. An entry evaluated with Escape says `Alice evaluates: ...`, and the player list shows
`Alice (player1:0.0)`. A display with no name is called by its host, and this machine by
`hostname`. Tested on the live pair 14 December 2026: a line from each screen showed with its
name on both.

**A snapshot must not hold SimCity's call (16 December 2026).** Don's two tabs on the live
site joined the room over WebRTC (ICE connected, host to host, UDP), but showed "No packets
have crossed the switch yet", `m0` with ARP 0, and no SimCity windows on the joiner. The
outline's "SimCity's console" node said "waiting for SimCity" for good. The page sends `name`
and `join` only once SimCity has called Titan's 7777 (`simcityCalls`, `simcityHere()` in
`SparcMachine.svelte`), and it never called. `sparc-recipe.mjs` always answers 7777, so when
`simcitynet-x11.yml` made the snapshot, SimCity had already called the recipe's Titan
(`/tmp/sparc-recipe/simcitynet-x11/m0-simcity.txt`: `h x11 tumtum 282`), and every resume
carried that connection, with nobody on the other end. `SCNNet` was set, so SimCity never
dialed again and had nothing to say on the dead one.

The fixes:
- **The recipes.** A recipe can close the port with `titan: { simcity: false }`. The two
  recipes that save a running SimCity (`simcitynet-x11.yml`, `simcity-x11-two.yml`) do: their
  SimCity is refused and retries every 5 seconds, so once resumed it calls the page's Titan.
  `probe-simcity-calls.yml` resumes the snapshot and waits for the call.
- **`simcitynet.tcl`, at the next disk build.** `SCNAlive` sends `k alive` every 30 seconds, so
  a dead connection gets a reset and SimCity dials again. The redial after a closed connection
  spread `SCNHost`, the host and port, into one argument; that is fixed too.

**SimCity's icons at another display's sizes (16 December 2026).** Once the
game ran, the joiner's pie menu icons and the editor's palette buttons came out the wrong sizes,
clipped. On the host's own screen they were right. An X server gives a new connection its
lowest free slot, and the slot is the high bits of every resource ID the client makes. The
host's workstation and the joiner's are resumed from like snapshots with the same clients
running, so SimCity got slot `0xb00000` on both, and made the same pixmap IDs on both displays.
Tk 3's pixmap table is keyed by the ID alone (`tkpixmap.c`, `Tk_SizeOfPixmap`; Don's patch
there, "to support multiple displays", only stopped the panic when an ID came twice), so one display's icons were laid
out and drawn at the other's sizes. Two screens of one workstation never showed it: one server,
two slots.

For 2.17 the joiner's page held `p` slots on its own X server from Titan, `p` being its player
number: connections that send the X setup and nothing else (`src/net/xslot.ts`, `holdXSlot`),
so SimCity's slot on player `p`'s display was `p` further on than on the host's.

SimCity 5.0, on the disk now, fixes it in Tk: the pixmap, bitmap and cursor tables are keyed by
display and ID, and `Tk_SizeOfPixmap` and the other lookups take the display, as in Tk 4.0.
The page holds no slots. With two and three players on 5.0 and every server giving SimCity
`0xb00000` up, players 1 and 2 even the same window ID, every palette and pie is whole.
`probe-pixmap-ids.yml` adds a joiner with no slots held, starts a city, posts the Build pie
on both screens, and lists each SimCity window's display and ID.

**How many players the slots allowed.** The joiner snapshot's X server takes 43 more
connections, IDs `0xb00000` to `0x3500000`, and refuses the 44th (`probe-x-slot-limit.yml`).
With 2.17, player `p` needed `p` held slots and one more for SimCity, so the slots allowed 42
players; with 5.0 a joiner's server needs only SimCity's one. 42 is about the 64 descriptors a
SunOS 4 process has by default. The host's SimCity is one process with a
connection to every display, so it should meet the same limit at about the same count; that is
not measured yet. Each slot is six
segments with nothing waiting on either side: no retransmissions, and the X server's reply
carries the guest's ACK. The recipe gives Titan a turn only every 50 ms of wall time, about 10
emulated seconds while the guest idles, so a slot takes 15 to 30 emulated seconds there; the
page's worker gives Titan a turn every few milliseconds. The same "to support multiple
displays" change is in `tkbitmap.c` and `tkcursor.c`, and the 2.11 SunOS binary of September
1993 already lacks all three panics, so every SimCityNet release before 5.0 had the bug.

**What the console says.** Each tab logs to the browser console whenever another player
changes: comes into the room, says who they are, renames, connects or loses its channel,
changes ICE state or the chosen route, or leaves. The one-line headline gives the name, what
they said, the connection, ICE, channel, route and round trip. Under it, collapsed, is
everything known: browser and device and whether they match this tab's, both public
addresses, signaling and gathering states, the selected candidate pair, the channel's buffer,
and the ICE servers in use.

**What the room server's log says.** The room server is a container of its own, `deploy-rooms-1`,
and writes a line to its log for each join, leave and refusal, and for the few things pages
report: SimCity called in or went, a channel to a player opened (by what path) or failed, SimCity
was asked to add a player, said it had, or had not after 90 seconds
([`log.mjs`](../../apps/rooms/log.mjs)). A game that starts well is about ten lines. To read it:

```bash
source scripts/gcloud-account.sh
gcloud compute ssh ebike-safari-1 --zone=europe-west4-a --project=ebike-safari \
  --command='sudo docker logs --since 1h deploy-rooms-1'
```

A room's name lets anyone in, so the log has a tag in its place, six hex digits, which the network
panel and the browser's console show too. No addresses, players' names or typed text are written.
A page has 100 notes, everyone together 120 lines a minute, and Docker keeps 15 MB.

Where a game that won't start stopped:

| The last line | What to look at |
| --- | --- |
| no `game on` from player0 | SimCity never called Titan's 7777 |
| `game on`, no `channel open` | WebRTC: look for `failed`, and the paths of others |
| `channel open`, no `asked` | the page: `netGame` in `SparcMachine.svelte` |
| `asked`, then `waiting` with few packets | the other player's machine isn't up |
| `asked`, then `waiting` with many packets | their X server, or `SCNJoins` in `simcitynet.tcl` |
| different `build` numbers | an old tab: reload it |

## Self with several people [built] (Don, 22 December 2026)

Self 4.0 can already do what SimCity's `AddPlayer` does. One Self opens a window on each person's X
display, all onto the same world, so several people work on the same objects at once. Its factory
window has a button for it, with the display's name in a field beside it, which runs `world
alsoOpenOnDisplay: displayName`. `addWindowOnDisplay:Bounds:`, in `worldMorph.self`, opens the
window, gives it a **hand** of its own in a random color, sends that window's mouse and keyboard to
that hand, and puts edges of the same color round the window.

- **The way in** is a mailbox. Once a second Self looks for the file `/tmp/self-room/in`, runs the Self
  in it, and removes it, which is the answer. The `self-4` snapshot has it running, from
  [`room.self`](sparcstation/news-workstation/room.self). The page writes the file over rsh, through
  [`self-port.js`](../../apps/ties/src/lib/self-port.js). Self has a socket server too, on port 1275,
  but it waits for SIGIO, and in a resumed snapshot it sometimes never heard a connection, while the
  world and its timers ran on.
- **Adding a player.** Self would stop for everyone while it waited for an X server that isn't there,
  so the page first has the guest ping the player's machine and look for olwm on its display with
  `xprop`, every 5 seconds up to 60 times. An X server that answers isn't enough: it resets when its
  only client leaves, and with `xprop` as that client, Self once connected during the reset and hung.
  Then it sends `desktop w alsoOpenOnDisplay: 'player1:0'`, and counts the guest's connections to the
  player's port 6000 to see that it worked.
- **When someone leaves,** a reset is the wrong answer for Self, though it is right for SimCity (below).
  Self's X I/O error handler throws away the process that was drawing, which is the one that runs the
  whole world, in the middle of a call; in 4 of 5 runs the VM then slept in `sigpause` for good, its
  prompts too, and no signal woke it. So on Self's page the adapter is `quiet`: it acknowledges what
  Self still draws for a player who left, and throws it away. Meanwhile the page sends `desktop w
  dropDisplay: 'player1:0'`, which is `room.self`'s: it stops the world, forgets that display's window,
  buffer, hand and edges without a word to its X server, and starts the world again. 6 of 6 runs carried
  on, with Self told 25 seconds late and the pointer moving meanwhile.
- **A display that won't open** makes Self ask in its cmdtool: Try Again, Try Local Display, or Give Up.
  The mailbox waits until somebody answers, hence the checks before each player is added.
- **The guest's page** is `self-4-guest` (`runs.joiner`), on the same snapshot as SimCity's guest.
- **Tested** by `probe-self-two-machines.yml` and `probe-self-leave.yml`, and by two browser contexts on
  one computer, each with a page of its own: added about 9 seconds after both opened, dropped when the
  guest's page closed.

## Public and private networks, per account [proposed] (Don, 27 December 2026)

Two kinds of network, both configured on hyperties.org and kept there, so they outlast any page:

- **The public network.** Shared services that run on Don's server, headless in Node, for
  everyone at once: a PDP-10 running MUD that many people play together, the `newsprint` print
  server, and later more. Anyone's machines can reach them by name, through Titan.
- **Private networks.** Each account has one of its own to start, and later as many as it makes.
  Its machines are the ones its owner runs, in a browser or on the server, and the people it is
  shared with: a room ([Rooms](#rooms-players-over-webrtc-13-and-14-december-2026)) that persists
  and belongs to someone. By default nothing on it is reachable from outside it.
- **Gateways.** A private network reaches the public one only through a gateway its owner turns
  on: outward to the public services (the MUD, the printer), and inward only for what the owner
  publishes, one host and port at a time, as a router's port forwarding does.

**Kept as data.** A `networks` table: its owner, its name, its address range, and a JSONB
configuration with its hosts and their names, services, published ports, gateway rules, and who
it is shared with. Accounts make and change their networks on the Account page; admins see every
network, and run the public one.

**Live.** Every host on a network keeps a WebSocket to the room server (`/rooms/ws`), subscribed to
its network. A change on the site is pushed to every host there and applied by its adapter and
switch as it runs: a new name, a route, a gateway opened or closed, a host shared or taken away. No
machine restarts for it. A host that was offline gets the configuration when it reconnects.

**Built on what is here.** The switch already routes a room's players by address and drops what
doesn't belong on a trunk ([`src/net/switch.ts`](src/net/switch.ts)); a private network is a
room with an owner and a saved configuration, and the public network is a room whose machines
run on the server. The first step is one default network per account, saved and loaded, then the
pushed changes, then the public network's first service, the MUD.

## Inviting players: one click to invite, one link to join (Don, 12 December 2026)

The guest's address never changes, so a link has nothing to set but the room: the room's server
gives each player who joins their number, and with it their machines' addresses. A link can ask for a number
(`n=3`), for a name that should stay put. The room goes in the fragment, not the query
(`…/simcitynet-x11-join/#room=magere-brug-k3x9q2mp`), so it stays out of the server's logs and a reload keeps it.

**The host.** The SimCity page has **Invite players**. It makes a room, joins it as player 0, and
copies the link to the clipboard. That is all the host does; they keep playing.

**A player joining** opens the link, which is the joiner's page (the game's `runs.joiner`). It
resumes a second snapshot, `simcitynet-x11-guest`: the same workstation with OpenWindows and olwm up, no SimCity, the
display open to the room (the room is the boundary of trust, and it is a sandboxed machine), and
SimCity's sound server already running on it, idle until a sound comes. The page joins the room
as a player of its own. Nothing is typed on the joining machine.

**SimCity is told to open the display without the screen.** Add Player... is `AddPlayer
$display` in `simcity.tcl`. The host's page writes `join player`*n*`:0` on the machine's ttyb
when player *n* comes into the room, and SimCity adds them (built 14 December 2026, below), so
its windows open on the new player's screen, with "Added a player on X11 Display" in everyone's
Controls window. The host's pointer, keys and focus are not touched. Typing on the Talk line
would do the same, but it takes the focus and the pointer from whoever is playing, and needs the
field found on the screen; it stays for trying things by hand. A channel that talks back, a
socket SimCity's Tcl listens on (`connect -server`, `accept`, `filehandler`, the commands its
sound server uses), could let a SimCity menu item "Invite Players..." ask the page for the link.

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

**A vote per screen.** SimCity counts a player per screen, as 2.17 did: `sim Players` is the
number of screens with SimCity on them, and each votes. A person with two screens votes on
both, which keeps one workstation with two screens a two-player game, the easiest way to show
multiplayer with one emulated Sun in one browser. The local host's names (`""`, `unix`,
`localhost`, its own) are one host, so `unix:0.1` and `:0.1` are the same player.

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

## Names, links and seats (Don, 12 December 2026)

What the network gives a SimCityNet room: names for its players and machines, links that join
it, and seats that outlast a player leaving or reloading. The rooms themselves, the splash a
link on Hacker News opens, the floor of tables, the waiting room and the shards on the server,
are SimCityNet's design, in
[SIMCITYNET.md](SIMCITYNET.md#simcitynet-on-hacker-news-bridges-between-worlds-don-12-december-2026).

### Names: a room, a number, a name in the room, a name in the world

- **The room** is named when its host starts it: an Amsterdam bridge and eight random letters and digits
  (`magere-brug-k3x9q2mp`), easy to read aloud and hard to guess.
- **The player number** is given by the room's server: the host is 0, and each who joins takes
  the next free one. It is their network's address, `10.0.`*n*`.0`, with their workstation at
  `10.0.`*n*`.10`.
- **The name in the room**, `player0`, `player1`, ..., is what the guests use: `/etc/hosts` maps
  it to the address, the same in every cabinet, so it means "player 3 of the room I am in", as a
  short name in DNS means a host in the search domain. SimCity's player list and its "Added a
  player on X11 Display" say `player3:0`.
- **The name in the world** is DNS-shaped, the most specific part first:
  `player3.magere-brug-k3x9q2mp`, or for one of their machines `m2.player3.magere-brug-k3x9q2mp` (see
  *Fleets*). The page, the server, links and logs use it, and nothing in the
  guest has to know it. If guests one day need to reach another room ("bridges between
  worlds", literally a display in one room opened by a SimCity in another), the adapter at
  `.1` can answer name lookups for these names and give each foreign cabinet a local address,
  as it does for its own room. SunOS 4 looks up names in `/etc/hosts` and NIS unless its
  libc is changed to use the resolver; that has to be tried before anything depends on it.
- **A person's own name**, typed on the splash ([SIMCITYNET.md](SIMCITYNET.md#the-splash)), is the page's: the room's list of players shows
  it beside the number. SimCity could show it too, if the host's page sends it to a few lines of
  Tcl that the Talk line and the player list read.

### The links

The address bar is always the invite. Copying it and sending it to someone invites them, so
nothing secret goes in it.

| Link | Does |
|------|------|
| `/simcitynet` | the splash |
| `/simcitynet#room=magere-brug-k3x9q2mp` | join that city as the next player |
| `…#room=magere-brug-k3x9q2mp&view=maps` | join as the city's projector: a screen of maps |
| `…#room=magere-brug-k3x9q2mp&n=3` | ask for player 3, a seat that should keep its name |

Each seat has a key from the server, kept in the tab's `sessionStorage`. A reload in the same
tab claims the same seat and number again; a copied link takes a new seat.

### When someone leaves

**[built]** Closing a joiner's tab hung the host's SimCity (Don, 17 December 2026): the
switch dropped every packet for the departed player, so SimCity's X writes went unanswered, its
send buffer filled, and the game stopped for everyone until the guest's TCP gave up and Xlib's
default handler exited. Two halves now end it in a second:

- **The adapter resets.** A TCP segment from the guest for a player address (`10.0.p.h`) that
  the switch cannot reach gets a reset back, as that machine would send after a restart (RFC
  793: `RST` at the acked sequence, or `RST ACK` for a SYN). The guest's connection ends at
  once; anything else for an unreachable address is still dropped
  ([`adapter.ts`](src/net/adapter.ts), unit-tested in `adapter.test.ts`).
- **SimCity survives a lost display** (5.0, built in SimCityMachineRoom). Its X I/O error
  handler exits only for the host's own display. For a player's, it jumps back to the main
  loop, Xlib skipping that display's I/O from then on, and the Tcl's `UIDisplayLost` closes the
  player's windows, says "The player on X11 Display player2:0 has left." and counts the vote
  without them. SIGPIPE is ignored, so the write that meets the reset is an error, not a signal.
- **Tested** by a recipe event, `event: [room, leave, P]`, which takes player P's trunks down as
  a closed tab does: three players start a city, player 2 leaves, and SimCity answers with two
  heads, a year three later, and player 1's screen still drawing.
- **The city outlives a crash.** The host's page saves the city through the control port
  every few minutes (`sim SaveCityAs`, the file read back over the port) and keeps it in the
  browser. If SimCity exits, or the host reloads, the page resumes the host snapshot, loads the
  city (`sim LoadCity`) and adds back the players still in the room.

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
