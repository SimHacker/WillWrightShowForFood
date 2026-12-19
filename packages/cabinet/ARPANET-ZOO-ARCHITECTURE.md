# arpanet-zoo's architecture

How aap's [arpanet-zoo](https://github.com/aap/arpanet-zoo) is built, layer by layer, read from
its source at `934065a` (5 December 2026) and from SIMH's H316 code. It is written so that the
cabinet can join it ([ARPA-GATEWAY.md](ARPA-GATEWAY.md)); what it is and who works on it is in
[ARPANET-ZOO.md](ARPANET-ZOO.md). File and function names are arpanet-zoo's.

It is about 20,000 lines, all Python and plain JavaScript with no dependencies outside the
standard library, plus patches to five simulators. It runs on Linux only: process liveness is read
from `/proc`, disks are copied with `cp --reflink`, and child processes use `prctl`.

## The layers

| Layer | What | Where |
|---|---|---|
| Description | one JSON file of IMPs, lines and hosts; overlays; profiles | `network.json`, `profiles.json`, `networks/`, `examples/` |
| Orchestration | the `arpa` command: generate, build, install, start, stop, judge | `arpa`, `lib/arpazoo.py` |
| Cages | one wrapper per kind of system: how to build, install, run, halt and judge it | `cages/*/cage.py` |
| Simulators | Open SIMH's H316 and PDP-11, aap's KA10/KL10 fork, DPS8M, linux-ncp | built from `sources` into `run/ext/` |
| Wire | SIMH's UDP datagrams between every IMP and its lines and hosts | `h316_udp.c` and the patches |
| Links | bridges that carry a line through NAT; the rendezvous server | `lib/arpalink.py`, `tools/rendezvous.py` |
| Segments | several machines as one network (mode A); other people's networks (mode B) | `lib/arparemote.py`, `arpa export` |
| Shared view | each segment's description passed along the lines | `lib/arpaview.py` |
| Images | prebuilt disks as release assets, packed reproducibly | `lib/arpaimages.py`, `images.json` |
| Control room | a local web server and a page | `lib/arpaweb.py`, `web/` |

The rest of this file takes them in that order.

## 1. The description

**`network.json`** is the one source; nothing derived from it is stored.

- **`imps`**: `{number, site, pos: [x, y], state, machine, note}`. The node's id is `impN`.
- **`lines`**: `{imps: [a, b], state, via, note}`. Each IMP numbers its modem lines 1 to 5 in the
  order the list gives them, so appending a line moves no port. A sixth line on one IMP is an
  error. `via` sends the line through a NAT bridge.
- **`hosts`**: `{name, nicknames, imp, host (0–3), cage, system, type, server, user, table, state,
  os, hardware, machine, imp_options, note}`. The host number is `64·host + imp`, kept in decimal
  and octal. The id is the lower-cased name.
- **`sources`**: `{git, ref, am, apply, make, makeargs, mirror}` for each simulator and tool.
  `fetch_source()` clones into `run/ext/NAME`, applies the patches, makes, and records a hash of
  the recipe in `.arpa-recipe`, so an unchanged recipe is not rebuilt.
- Optional: `settings` (paths to the user's own media, simulator options), `cages`, `machines`,
  `foreign`, `live`, `history`, `inherit`, `portoffset`, `runtime`.
- **States in the file**: active (the default), planned, offline, foreign, historical.

**Overlays** (`merge()`): `network.json`, then `network.local.json` (gitignored), then a profile's
files, or `ARPA_NETWORK=a:b`. Scalars replace; `sources`, `settings`, `cages`, `machines` and
`foreign` merge per key; IMPs merge by number, hosts by name, lines by their pair of IMPs. Each
entry remembers which file set it, and paths resolve relative to that file.

**Profiles** (`profiles.json`): named lists of overlays, switched with `arpa use NAME`. The switch
is refused while a running node would change (its machine, cage, system, environment, or an
IMP's generated configuration); `--down` halts exactly those first. The profiles include
`single` (the default), `two-machines`, `segment-mit`, `mit-foreign`, and the 1973 and 1975
historical networks with their `-all` and `-every-imp` variants.

**Ports** (`PORTS`, `Net.port`) are computed: `base + 100·k + n + offset`, n the IMP, k the host
interface (0–3) or modem line (1–5).

| Class | Base | Proto | What |
|---|---|---|---|
| modem | 11000 | UDP | IMP n's end of its line k |
| tty | 12000 | TCP | terminal lines of the host at (n, k) |
| console | 13000 | TCP | a host simulator's console |
| imp-console | 14000 | TCP | an IMP's console |
| bridge | 15000 | UDP | a line bridge's end toward the IMP, on loopback |
| link | 16000 | UDP | the bridge's outward socket |
| web | 18000 | TCP | the control room |
| imp-host | 20000 | UDP | the IMP's end of host interface k |
| host-imp | 21000 | UDP | the host's end |

The classes are 1000 apart, so two networks on one machine need offsets that differ by at least
1000 and not by about 1000–1600.

**The runtime directory** `run/`: `ext/` (sources and builds), `gen/` (generated: the three host
table formats, `impN.simh`, the resolved description), `nodes/ID/` (each node's environment,
pid, console logs, installed table and image, media), `machines/` (mirrors of remote nodes'
logs), `images/`, `view/`, `ssh/`, `tmux.sock`, `profile`, `web.pid`.

## 2. Orchestration: the `arpa` command

One script dispatching through a table of commands:

- **Describe**: `list`, `status`, `graph` (text or Graphviz), `gen`, `profiles`, `use`.
- **Build and install**: `build [SOURCE|CAGE]`, `install NODE`, `hosts`, `images list|fetch|pack|unpack`.
- **Run**: `up` and `down`, each taking a node, `all`, or `@MACHINE`.
- **Get on**: `console NODE` (attach to its tmux window), `tty NODE` (telnet to a terminal line),
  `telnet HOST` and `ftp HOST` (linux-ncp's clients, across the ARPANET), `log [-f]`.
- **Test**: `test`, with `--web`, `--multi`, `--link`, `--view`, `--historical`, `--images`.
- **Several machines and segments**: `machines`, `deploy`, `probe`, `remote`, `export`, `peers`,
  `ping`, `link new|add|show|test`, `rendezvous`, `web`.
- **Hidden helpers** called by itself: `_stamp`, `_follow`, `_agent`, `_bridge`, `_screen`,
  `_keys`, `_console`, `_udp`, `_view`.

**`arpa up`** (`c_up`, `start_node`): regenerate everything, start the IMPs, then the hosts, each
spread over machines through ssh agents. For each node:

1. Open a window in arpa's own tmux server (session `arpa`, 132×40, `remain-on-exit`), whose
   command waits for a `.go` file, sets the node's environment, and execs the cage's command.
2. Pipe the pane through `_stamp` into `console.raw` and a time-stamped `console.log`.
3. Write the pid file, create `.go`, start a `_follow` for each of the cage's other logs, start
   the IMP's line bridges, and call the cage's `after_start`.

IMPs start half a second apart. **`arpa down`** stops hosts, then IMPs, in parallel: the cage's
`stop` types the system's own shutdown on its console, then arpa waits up to 60 s for the
process. `--force` sends SIGTERM to the process tree after a failed stop; nothing sends SIGKILL.
A node is alive when `/proc/PID/stat` exists, is not a zombie, and its cwd is the recorded one.

**Status** (`network_status`) is judged from evidence, never remembered. Local nodes are asked
in threads, remote machines over ssh, foreign IMPs from our IMPs' routing tables. A node with no
live process is `down`; otherwise its cage decides from its console log and files. A host also
gets `imp_sees_ready` from its IMP's status file. A line is `up` when both ends' receive counters
grew between two samples, `half` when one did, `down` when neither did. A bridged line is up only
if its bridges say direct or relayed. `arpa status --json` gives
`{network, time, machines, imps: [...], hosts: [...], lines: [...], view, host_tables}`.

## 3. Cages

A cage is a class (`CageBase`) or a shell script, found by name in `cages/`. It declares what it
needs and does each step for its kind of system:

- **Declarations**: `sources`, `tables` (which host table formats it reads), `wru` (SIMH's break
  character), `simulator`, `workdir`, `env`.
- **Steps**: `build`, `install`, `installed`, `command` (required), `after_start`, `stop`,
  `status` (returns `{state, net, evidence}` and, for IMPs, lines, interfaces and routes),
  `oplogs`, `tty`, `update_hosts`, `imp_options`.
- **Images and deploys**: `image_pack`, `image_install`, `image_needs`, `deploy_files`, and others.
- **Consoles**: `Console` reads `console.raw` and types with `tmux send-keys -H`, with `wait(regex)`,
  `quiet`, `send` and `simh_prompt`. `PtyConsole` boots a simulator privately on a pty, with no
  network, for steps of an install.

Every host gets `ARPA_IMPLINK = hostport:imphost:impport`, its end of the 1822 link.

| Cage | Simulator | Boots | Up when | Halts by | Host table |
|---|---|---|---|---|---|
| imp | Open SIMH `h316` | `run/gen/impN.simh` | its status file is fresh | `^E`, `q` | none |
| tenex | `pdp10-ka` (`pdp10-ki` for SUMEX), in tenex-zoo | `./run.sh net` | "TENEX IN OPERATION" | OPERATOR, `QUIT`, `H.`, HALT TENEX, `q` | DUMPER tape, then restart |
| tops-20 | `pdp10-kl` with the AN20 | `./run.sh net` | "SYSTEM IN OPERATION" | `^ECEASE` over a terminal line, "Shutdown complete" | typed in with `COPY TTY:` |
| its | `pdp10-ka`, `set cpu its`, MIT IMP interface | Oscar's `mini-run`, rewritten as a do-file | "ITS nnnn IN OPERATION" | `:LOCK`, `5KILL`, up to 15 min for SHUTDOWN COMPLETE | on its disks |
| waits | `pdp10-ka`, `set cpu waits`, WAITS interface | `load -d SYSTEM.DMP.K17`, `go 200` | "DDT STARTS AT" | `KJOB`, then the packs quiet for 10 s | assembled into its programs |
| elf | Open SIMH `pdp11` with the ISI interface | `elf.ini`, `load build/elf.lda` | "ISI VOICE ELF SYSTEM" | `^E`, `q` | assembled in (MACRO-11) |
| multics | DPS8M | `run.sh`: ncpd, `fep.py`, `dps8` | "Answering Service" and the front end's greeting | `logout * * *`, `shut`, `die` | none |
| linux | none: linux-ncp's `ncpd` | `ncpd`, then a mail server | its socket exists | — | none |

Details that matter:

- **The IMP's configuration** (`imp_config()`): the IMP program 3050 (`impcode.simh`), its
  number, three deposits (the modem/host split, status reports to the lowest live IMP's host 0,
  and a NOP that stops priority messages stalling), `attach -u` for each line and host interface,
  `set hiN convert` for ITS's 32-bit leaders, then idling (`set cpu idle=03360`, 15 million
  instructions a second on the wall clock) or a 15% throttle. `H316_STATUS` names the status
  file, and `H316_STATUS_MEM=165:64` dumps the routing table into it.
- **Line state from the IMP**: the status file has each interface's counters and ready bit and the
  routing table (RUT: the low five bits are the line, bit `100000` means unreachable). The cage
  compares two samples, waiting up to 12 s for a new one.
- **ITS's TELNET**: `install` boots ITS privately, loads `SYS;TS TELNET` into DDT, checks two
  words, patches the NCP input limit, and dumps it again, so `:NCPTN` works.
- **WAITS**: it cannot idle (the 3330 always rotates), so it runs at `set throttle 1000/1`, about
  3% of a core. Its network is only up if its IMP started before it; otherwise WAITS must be
  rebooted. The cage types `SYSTAT` once per boot to see that LOGGER runs. Its network programs
  are restored from SAILDART onto `[NET,SYS]` with WAITS's own DART, from a tape built with Lars
  Brinkhoff's `cat36` and `dart`.
- **Multics**: the public MR12.8 QuickStart, set up by its own `site_setup.sh`, then accounts made
  in a private boot (a Guest project, the public passwords replaced). `run.sh` starts three
  processes and records each one's pid and start time, so cleanup stops exactly those.
  `fep.py` is the front end (section 9).

## 4. Host tables

`gen()` writes every format each time, from the hosts that are active, planned, foreign or
historical, sorted by number then name, so every segment makes the same table:

- **TENEX**: `OCTAL,NAME,SERVER,USER,TYPE,NEW` lines with CR LF, one more line per nickname.
  Types are limited to TENEX's list; TOPS-20 is written as DEC. Every entry has NEW, or an IMP
  reset declares it dead.
- **TOPS-20**: the same, with LF and TOPS20 allowed.
- **ELF**: MACRO-11 source with `$DFH` and `$DFDIR` entries; names of at most 12 characters.

Each install records the table's hash and a copy. `arpa status` lists systems whose table is
stale, with the hosts new or gone, and the command that loads it: `arpa hosts` for TENEX and
TOPS-20, `arpa install` for ELF. ITS, WAITS, Multics and Linux have no table to load here.

## 5. The simulators and their patches

| Source | Used for | Patches |
|---|---|---|
| Open SIMH (`87eb7d5`) | `h316`, `pdp11` | `h316-udp` (lost packets do not detach a link; ready repeated each second), `h316-ready` (that period really 1 s), `h316-eom` (end of message with the last word, except a 2-word leader), `h316-status` (the status file and memory dump), `h316-idle` (sleep in the background loop), `pdp11-ii` (the ISI IMP interface for ELF) |
| aap's `ka10-simh`, branch `fable/imp` | `pdp10-ka`, `-ki`, `-kl` | the IMP device's NCP mode over SIMH's UDP, with MIT, BBN and WAITS interfaces; `0001`–`0003` (KL10 fixes for TOPS-20 V4), `0004` (the AN20 device, `SET AN OLDIMP`), `0005` (in NCP mode only unit 0 takes messages), `0006` (the WAITS interface as IMPSER drives it), `0007` (WAITS repeats host-ready each second) |
| linux-ncp (`f76665b`) | the LINUX host, Multics's NCP | `linux-ncp` (aap's TENEX work: separate buffers, simplex connections, socket and link allocation, an FTP client, a mail server), `-ready` (the ready bit from every datagram), `-stale` (close connections whose programs died; drop a stale connection when the far end reuses its link) |
| tenex-zoo | TENEX's packs and scripts | ports and paths from the environment |
| DPS8M R3.1.0 | Multics | none |
| macro11, ELF sources | ELF | none |

Upstream SIMH's KA10 IMP device (`kx10_imp.c`) has only an Ethernet and TCP/IP mode. The NCP mode
over UDP that ITS, TENEX and WAITS use here is in aap's fork only.

## 6. The wire

Every link between simulators is a pair of SIMH UDP sockets, each bound locally and
`connect()`ed to one peer address and port, so it hears only that peer.

**SIMH's datagram** (`h316_udp.c`): big-endian `magic` = `H316`, `sequence` (32 bits), `count`
(16 bits), then `count` 16-bit words; at most 16384 words. The receiver drops a datagram that is
short, has the wrong magic, or whose length is not `10 + 2·count`. On sequence:

- 0, when it expected more: the sender restarted; accepted.
- lower than expected: dropped, as a duplicate or out of order.
- higher: accepted; the gap is tolerated.

So a sender that restarts and does not begin at 0 is ignored until its numbers catch up. A
relay in the middle must renumber, as the line bridge does (`Bridge.renumber`).

**Modem lines** (`h316_mi.c`): the payload is the IMP's packet as it was in memory. The send goes
out at once, but the transmit-done interrupt waits as long as the packet would take at 56 kbps,
timed by the IMP's real-time clock. The IMP program measures its lines' speed by that clock and
marks a line down if the speed varies, so the timing comes from the clock, not from the network.
A datagram that arrives with no read pending is lost, as on a real modem. There is no checksum.

**Host interfaces** (`h316_hi.c`): word 0 is a flag word (`FINAL` 1 marks the last datagram of a
message, `READY` 2 is the ready line), then the 1822 message. One message may take several
datagrams. The IMP sends `{FINAL}` or `{FINAL|READY}` to set its ready line and, with the patch,
repeats it each second. With `convert`, 96-bit leaders (six words, from `0x0F00`) are turned into
the old 32-bit ones (two words) for ITS. linux-ncp reads the same format: a 10-byte header, a
flag word, the message.

**The host protocol** above that is inside the 1822 messages: NCP's control link (RTS, STR, CLS,
ALL, GVB, RET, INR, INS, ECO, ERP, ERR, RST, RRP, and RAR, RAS, RAP, NXR, NXS that TENEX sends),
ICP for opening connections, and TELNET (old on socket 1, new on 23), FTP (RFC 354 and 542 on
socket 3) and FTP mail on top.

**Timing, as measured**: the first lines come up about 10 s after start and full routing takes
about 29 s for eight IMPs. A cut line shows `no route` 13 s later and returns 15 s after it is
mended. The AN20 declares its IMP down after 60 s of silence (5 s made TOPS-20 flap). Nothing in
the code or documents gives a latency limit for lines across the internet; three-segment runs over
the internet and through NAT work.

## 7. Links through NAT

A line between segments can be plain UDP between two addresses, or go `via` a **line bridge**
(`arpa _bridge`, `arpalink.Bridge`), one process per end of the line, started with its IMP.

- **Sockets**: the IMP's modem line attaches to the bridge on loopback (15000 class). The bridge
  has one IPv4 and one IPv6 socket outward, on the same port (16000 class, or `via.listen`).
- **Modes**: `rendezvous` through a server, or `listen` and `connect` between two ends with no
  server; the listening end follows wherever authenticated datagrams come from.
- **Datagrams**: all begin `AZ`, version 1, then a type. Integers are big-endian; the MAC is
  HMAC-SHA256 cut to 16 bytes.

  | Type | Carries |
  |---|---|
  | 1 REG | registration with the server: rendezvous id, side, flags, session, times, candidate addresses, MAC, cookie |
  | 2 COOKIE | the server's answer to a first REG, smaller than it |
  | 3 INFO | the server's news: your address as seen, the peer's address and signed blob, relay and conflict flags |
  | 4 PROBE, 5 SEEN | NAT tests |
  | 6 PEER | end to end, 62 bytes: side, session, times, sequence, "I hear you directly / through the relay / I take descriptions", the session heard |
  | 7 DATA | side, session, sequence, the IMP's SIMH datagram, MAC: 37 bytes of overhead |
  | 8 RELAY, 9 RELAYED | a PEER, DATA or DESC wrapped for the server to forward |
  | 10 DESC | descriptions for the shared view: OFFER, WANT, FRAG (up to 1024 bytes), HAVE |

  The IMP datagram may be at most 1436 bytes, to stay under 1500.
- **Keys**: a line's secret is 32 random bytes (`arpa link new`). The rendezvous id is
  `HMAC(secret, "arpanet-zoo rendezvous id " + id)` cut to 16 bytes, which is all the server
  sees; the line key is `HMAC(secret, "arpanet-zoo line key " + id)`.
- **Acceptance**: a valid MAC, the other side's (not our own, reflected), a time within 5 minutes,
  a new session only with a later start, and a sequence number not seen among the last 128.
  Everything else is counted (`bad_mac`, `stranger`, `replay`, `stale`) and dropped.
- **Finding the way**: candidates are ranked IPv6, then the LAN, then public IPv4. A punching
  round starts on both ends at once when the server says both are registered: 2 s of packets
  with a TTL of 3 every 0.25 s, then normal packets every 0.5 s until 15 s, then quiet until 50 s,
  then again. Once through: PEER every 2 s, registration every 10 s. 15 s with no authenticated
  datagram starts over. After 12 s of failed punching, the server's relay is used if both ends
  and the server allow it, and punching goes on underneath.
- **States**: waiting for peer, punching, direct, relayed, dead, conflict, no common family,
  written once a second to `bridge-miK.status`.

**The rendezvous server** (`tools/rendezvous.py`) is one standard-library file. A first REG gets a
cookie keyed to the sender's address and the minute; only a REG with a valid cookie is stored.
When a registration changes, both sides are told at once, which keeps their punching rounds in
step. Registrations expire after 60 s. Limits: 20,000 registrations, 64 per IPv4 address or IPv6
/64, 60 datagrams a second per source (burst 120). The relay (`--relay`) forwards only for
registered ends that asked for it: 500 datagrams and 256 KB a second per end, 2 MB a second in all.
It sees addresses, and when relaying, all traffic.

**Threat model**: authentication without encryption. The path and a relay see everything,
TELNET passwords included, and can drop or delay datagrams, but cannot inject or replay them.
Clocks must agree within 5 minutes. Over IPv6 the peer and server see the machine's real
address. Secrets live in `links.local.json` and bridge configurations, both mode 600, and pass
between people as an `azlink1:` token over a channel they trust.

## 8. Segments, machines and the shared view

**Mode A, one network over several machines** (`arparemote.py`): `machines` names each machine's
address and ssh, with exactly one `control`; each node says which machine it runs on. Lines and
host links between machines are plain UDP to the other machine's address, with no bridge and no
authentication, and no NAT between them. The control runs everything over ssh:
`arpa _agent BASE64JSON` carries the description files and the command, and the agent writes them
and execs `arpa` there. Remote consoles are long-polled (`_screen`, `_keys`), logs are mirrored by
rsync, and a machine that does not answer makes its nodes `unreachable`. `arpa deploy` copies the
checkout, built binaries and missing disks; `arpa probe` sends test datagrams both ways.

**Mode B, other people's networks**: `arpa export` writes a segment's IMPs, hosts, lines and
border (the joining lines, with their address and port or their `via`, never the secret). The
other side imports it with `foreign`, where placeholder IMPs held its numbers. Each side numbers
its own end of a joining line. Clashing IMP numbers, host names, addresses or ports stop `arpa`.
Admin actions on another segment's nodes are refused, from the command line and the web.

**The shared view** (`arpaview.py`): each segment sends a bundle of what it knows (its own export
and what it learned, minus what came over the same line, anything whose path contains the
receiver, and anything past 4 hops) as DESC datagrams on its lines. Each bundle is compressed
JSON, offered every 5 s until the peer has it and every 60 s after, and pulled in fragments.
Imports refuse our own segment, claims on our IMPs, names or addresses, segments on a refuse
list, and too many hops. The shortest path wins per origin, then the newest. Two segments that
claim the same thing both lose it. Passed-on entries are not signed by their origin. The view
only names hosts and never creates lines, and host tables are not reloaded by themselves.
Foreign IMPs' states come from our IMPs' routing tables: seen, reachable, silent, no route.

## 9. Hosts that are not simulators

**linux-ncp** (Lars Brinkhoff's, with aap's patches; its source is cloned by `arpa build`, so
this section is from the patches and its callers):

- **`ncpd`** is the NCP, a daemon speaking 1822 over SIMH's UDP to its IMP's host interface. It
  learns the IMP's ready line from every datagram and sends NOPs when the IMP comes up.
- **Its NCP**: the control link and ICP. A client open takes a group of sockets (U, U+2 and U+3
  for the connection, U+4 and U+5 for FTP data); a listener answers RTS with STR at 32 bits and
  the new socket. Flow control by ALL; sends cut at 960 octets; byte sizes other than 8 packed
  as a bit stream (36-bit words as 9 octets per 2). Timeouts: 30 s for RFC, 10 s for CLS, 20 s for
  RRP and ERP, 60 s for ALL.
- **Its client API**: a Unix-domain **datagram** socket named by `$NCP`. Each client binds
  `client.PID` beside it. Requests are a type byte and fields; the reply's type is one more:
  LISTEN 5, READ 7, WRITE 9, INTERRUPT 11, CLOSE 13, SIMPLEX 15, SOCKETS 17. One request at a time
  per client socket.
- **Programs**: `ncp-telnet` (old with `-o`, binary with `-b`, `^]` quits), `ncp-ftp` (a user FTP
  driven by commands on stdin), `ncp-mailsrv` (FTP mail into one mbox per user), `ncp-echo`,
  `ncp-finger`, `ncp-ping`.

**Multics's front end** (`cages/multics/fep.py`): Multics here speaks no NCP, so `fep.py` speaks
ncpd's datagram protocol itself. It waits until Multics greets on a terminal line, then listens
on NCP sockets 1 and 23. Each visitor gets a TCP connection to one of DPS8M's HSLA lines (at most
six; "all lines busy" otherwise; idle hang-up after 30 minutes). It translates TELNET both ways:
line ends to CR, DEL and backspace to `#`, interrupt to a Multics QUIT, echo negotiated for new
TELNET and NOECHO for old. When either side goes, the other is hung up. Keystrokes are never
logged.

## 10. Images

`images.json` (release `images-2026-12-04`, from GitHub release assets) has one entry per host
with disks: BBN-TENEX, SRI-AI, MIT-AI, MIT-DMS, MIT-ML, MIT-MULTICS, SU-AI, UTAH-20.

- **Fetch** (`arpaimages.fetch`): refuses a running node, downloads with resume (HTTP Range, 6
  tries), checks size and SHA-256, unpacks with every path checked and zero blocks left sparse,
  then the cage's `image_install` (Multics changes the image's throw-away passwords to the
  owner's).
- **Pack**: a stopped, installed node, through the cage's `image_pack`, into a reproducible tar
  (xz, sorted, uid 0, fixed times and modes), with a manifest and SHA256SUMS.
- Each image carries the host table it was packed with, so `arpa status` says when it differs.

## 11. The control room

**The server** (`arpaweb.py`) is a threaded HTTP server with no async code, and background
threads: a status poller every 2 s, a log tail every second, a terminal reaper, an IMP sampler,
remote log mirrors, and one thread per job and per key sender.

- **Safety**: it binds to 127.0.0.1. The Host header must be the loopback name (against DNS
  rebinding). A random token goes into the page; every POST needs it and a matching Origin, as do
  the screens, logs and FTP. The page has a strict content security policy. Node names are checked
  and nothing goes through a shell.
- **Jobs**: each action runs `arpa` as a child, its output kept; one job per node at a time.
- **Terminals**: consoles are the tmux windows; web sessions (TELNET, FTP, terminal lines) are
  new tmux windows running `arpa telnet` and so on. A screen is a tmux capture with its colours,
  long-polled every 0.12 s until its hash changes. Keys are typed one byte at a time with
  `send-keys -H`, 25 ms apart on consoles. The simulator's break character is taken out unless
  confirmed. Remote consoles go through `arpa _screen` and `_keys` over ssh.
- **IMP panels**: from each IMP's status file: four host interfaces (ready, messages in and out)
  and five modem lines (peer, receiving, words in and out), as rates.
- **FTP panel**: a script for `ncp-ftp` built from checked fields, one operation at a time,
  uploads up to 512 KB.
- **Command bar**: `up`, `down`, `console`, `tty`, `telnet`, `ftp`, `select`, `test`, `status`.

**The page** (`web/app.js`, `web/fullnet.js`, no libraries) polls `/api/state` every 2.5 s (1.2 s
while jobs run), the selected IMP every second, and long-polls the log and the terminal. Views:

- **The graph**: IMPs ordered along their lines in up to three snaking rows, hosts above and
  below, a session's route lit, zoom, pan and drag, positions remembered.
- **The logical map**, for the 42- and 60-IMP historical networks: placed by `pos`, labels placed
  greedily by zoom level, hovering dims what is not attached.
- **The lamp panel**: a row of lamps per IMP and an alarm line, as the NCC had.
- **Console tiles**: the last lines of each terminal in view, every 3 s.
- **Terminals**: colours from SGR as classes, 80 to 132 columns, keys mapped (Enter to CR,
  Backspace to DEL, arrows to ANSI), pasted newlines as CR.
- **Log, jobs, FTP, profiles, resizable panels.**

Accessibility: the map, terminal and split handles take the keyboard; states are a colour and a
word; a test fails text under 2.5:1 contrast. The terminal has no live region for screen readers.

## 12. Tests

- **`arpa test`** (`nettest.py`): waits until every IMP's routing table reaches every other (up to
  180 s), then TELNET, FTP and mail between TENEX, TOPS-20, ITS, WAITS, Multics, ELF and Linux,
  typed on consoles and terminal lines.
- **`--link`** (`link.py`): the bridges and server on loopback with fake IMPs: direct, relay,
  strangers, bad MACs, restarts of each part, IPv6, conflicts, descriptions.
- **`natlink.py`**: network namespaces with cone and symmetric NATs and stateful IPv6 firewalls,
  optionally with real IMPs: which combinations punch and which need the relay.
- **`--multi`** (`multi.py`): several machines, an unplugged one, foreign status, the view,
  TELNET and FTP across.
- **`--web`**, `webshot.py`: the API's refusals and schema, sessions, and the page in headless
  Chromium with real input.

## What this means for the cabinet

- **One seam.** Every machine meets the others through SIMH's UDP datagram. Anything that
  sends and receives that datagram at the right address is a peer to them: a gateway relaying
  WebRTC, a browser IMP, a browser KA10's IMP interface, Titan's NCP.
- **Renumber in the middle.** A relay must give the receiver a sequence it accepts, as their
  bridge does.
- **The IMP program measures time with its own clock.** Lines across a browser and the internet
  hold, as their segments over NAT show. A tab must not stall the IMP's clock, so IMPs that must
  stay up run on the server.
- **ncpd's datagram API** is the easiest way for Titan to use the ARPANET before it has its own
  NCP: one process on the server, driven as `fep.py` drives it.
- **Host tables are on disks.** Our hosts must be in the description before their systems
  install.
- **Their control room is for one operator**, on loopback. Our pages read its JSON through the
  gateway and never expose it.
- **No license yet.** Reading it is fine; reusing its code waits for one.
