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

Two other transports carry the same messages:

- **Tabs in one browser**: a `BroadcastChannel`, no server at all. This is the first to build:
  two cabinets in two windows, one person.
- **Machines in one page**: a function call.

## The adapter: a router and 1:1 NAT in each cabinet

Each cabinet's network card (for the SPARCstation, the emulated LANCE) is not plugged into a
shared Ethernet. It is plugged into the cabinet's **adapter**, outside the guest, which is a
small router:

- **Inside, nothing changes.** The guest is always `192.168.60.2`. Every other machine in the
  room is at its own address in the same `/24`: cabinet *n* is `192.168.60.(10 + n)`, so the
  first players are `.11`, `.12`, `.13`. The room's server gives each cabinet its *n* when it joins.
- **Outgoing**, the adapter takes the IP packet out of the Ethernet frame and rewrites the source
  address from `.2` to its own `.(10 + n)`, then sends it to the cabinet whose address is the
  destination.
- **Incoming**, it rewrites the destination from `.(10 + n)` back to `.2` and hands the guest a
  frame addressed to its own Ethernet address.
- **ARP**: when the guest asks who has `.12`, the adapter answers with a made-up Ethernet address
  for that cabinet (proxy ARP). The guests never see each other's Ethernet addresses, so that
  every one is `8:0:20:0:0:1` does not matter. Only IP crosses the wire; it is a routed network,
  not a bridged one.
- **Checksums**: the IP header's, and TCP's and UDP's (their pseudo-header includes the
  addresses), are updated for the rewritten address (RFC 1624, incremental).
- **Addresses in the payload**: X11, telnet, rlogin, rsh and NeWS carry none. FTP's `PORT` and
  `talk` do; they get a rewrite when someone needs them.

Because every cabinet numbers the others the same way, one `/etc/hosts` serves all of them:
`player1` is `.11`, `player2` is `.12`, and so on, on the disk once. There is no limit of two,
and no snapshot per player: any number of cabinets resume the same snapshot, and each is
`player`*n* to the others. SimCity's Add Player... takes `player2:0`.

The adapter can also be the network's router, `192.168.60.1`, to services that are not machines:
a time server, tiny-tip, a telnet bridge to an operator's list of real hosts. Never an open relay.

## For SimCity on two SPARCstations

1. The LANCE's transmit and receive connected through the worker to the page's adapter. Its
   rings have not carried real traffic yet; the first `ping` tests them.
2. The adapter, and the `BroadcastChannel` transport: two tabs, `ping player2`.
3. On the disk: `/etc/hosts` with `player1` to `player9`, and a way for the second cabinet to
   allow the first on its display (`xhost +player1`) and start SimCity's sound server
   (`res/sounddev`) on its display, so the second player hears their own sounds: a launcher, or
   a step the page runs on joining.
4. Add Player... `player2:0` from the first cabinet's SimCity. Both hear their sounds: SimCity's
   `send` to the `Sound` interpreter goes through each player's X server to that player's own
   sound server.
5. The room's WebSocket on hyperties.org, and WebRTC: two computers.
6. TURN, if a pair of NATs needs it.

In the page, a Network node: join a room by name or link, who is in it, each cabinet's number and
address, and what is crossing.
