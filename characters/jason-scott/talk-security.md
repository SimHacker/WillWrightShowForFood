---
status: draft
character_id: jason-scott
public: true
---

# Security: emulated machines on a network, inside a web page

*Don's notes, questions and ideas for talking with Jason Scott. Not Jason Scott.
[The agenda](talk-agenda.md).*

## What Don thinks

The boundary that matters is between the guest and the host. A SunOS machine in a tab is
JavaScript and WebAssembly in a worker; the worst a hostile disk, snapshot or other player can do
to the person running it is hang or crash the tab. So the work is at the edges: the server, the
files people bring, and what crosses the network
([server/SECURITY.md](../../server/SECURITY.md)).

Inside a room the machines trust each other the way a 1993 lab did: `+` in `hosts.equiv`, root with
no password, `xhost +`. Anyone in the room can `rlogin` to anyone else's machine or play a sound on
it. That stays, on purpose: it is a simulation, a reload brings the snapshot back, and a room of
trusting machines is a game of its own, a distributed Core War played with the real tools of the
time ([VIRTUAL-NETWORK.md](../../packages/cabinet/VIRTUAL-NETWORK.md#wide-open-on-purpose-don-12-december-2026)).
The limits that count are outside the guests, in the page's switch and the server, where nothing a
player does inside a machine can loosen them. Tighter rooms (campus, production) are a setting the
host picks.

## What is in place

- The room server only introduces players; machine traffic goes browser to browser, encrypted by
  WebRTC (DTLS). It takes pages from hyperties.org only, and caps connections (64) and joins
  (30 a minute) per address.
- Room names are an Amsterdam bridge and eight random letters and digits, about 40 bits, and
  joins are rate-limited, so a room can't practically be found by guessing.
- The TURN relay (since 16 December 2026) gives each player credentials that expire, refuses to
  relay into private networks or the cloud metadata server, and caps bandwidth per person.
  `relay=1` in a player's link sends everything through it, so the others never learn that
  player's address.
- The switch drops packets from a player claiming another player's addresses.
- Guests never reach the internet: the adapter's services answer only what is listed. A guest
  that could would be an open SunOS 4 machine, sendmail and all, on our address.

## What is not

- Uploads, sign-in and sharing are designed but not built: the checks on uploaded disks and
  snapshots, a notice-and-takedown process with a DMCA agent, the EU's Digital Services Act
  notice and action.
- Snapshots and disks aren't size-checked before loading.
- Rooms with strangers have no invite codes yet; the link is the key.

## Questions for Jason

1. What is the Archive's threat model for emulation in archive.org pages? Iframes, sandboxing,
   a separate origin for running software?
2. The Malware Museum runs real viruses in DOSBox in the browser. What did it take to make that
   acceptable, and has anything escaped or been abused?
3. Has anyone used uploaded software items to attack visitors, and how is that caught?
4. Would the Archive allow an emulator in its pages to open network connections, WebRTC to other
   visitors, or is that a line?
5. Should a guest ever reach the internet? If so, through what: a default-deny gateway, a
   Wayback-only proxy, Memento for a machine that browses its own era?
6. What does he worry about that we haven't thought of?

## Ideas

- **The 1988 worm in a sealed room.** It went through exactly this kind of trust between Suns and
  VAXen. A room of SunOS 4 machines could show how, where nothing real is at stake: a teaching
  exhibit the Malware Museum's visitors would understand.
- **Guests that browse the Wayback Machine.** NCSA Mosaic or Netscape on the SPARCstation, its
  only network the Archive's captures from the browser's own year.
- **Trust levels on the label.** Lab, campus, production, shown on the room's table before you
  join.

## Seeds

- "Inside a room, the machines are a 1993 lab, rlogin and xhost plus. Outside them, the page and
  the server hold the line. Does that division hold up for the Archive?"
- "How did you get comfortable running real malware for the public?"
- "Would you let an emulator on archive.org talk to another visitor's emulator?"
