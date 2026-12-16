---
status: draft
character_id: jason-scott
public: true
---

# Rights: what can be published, by whom, and where the line is in practice

*Don's notes, questions and ideas for talking with Jason Scott. Not Jason Scott.
[The agenda](talk-agenda.md).*

## What Don thinks

This is preservation and study first. The point is the real thing running: the original
binaries, their copy protection included, with their documents beside them. A clean-room
stand-in is not the artifact. Don would rather publish, credit everyone, and answer a rights
holder who asks, than keep working software in a drawer until permission arrives from a company
that no longer knows it owns it. He wants to hear from someone who has run that policy at library
scale for fifteen years how it holds up, and what he would do differently.

## What runs, by status

**Open, or with the authors' permission**

- PIXIE and SYMELEC: Heinz Lemke's permission.
- PDP-7 UNIX: GPLv3, from the pdp7-unix restoration.
- Mitch Bradley's PDP-7 Forth: MIT.
- microM8, the Apple ][ reference: MIT.
- ITS, MacLisp, MACSYMA and MIT's Zork in MDL: from the PDP-10/its project's build and MIT's
  published sources.
- Essex MUD on TOPS-10: under Richard Bartle's licence.
- Self 4.0 (Sun Labs, 1995): its license allows copies that keep the notice and the author list;
  recovered from the Archive's own 1996 captures of `self.sunlabs.com`.
- Micropolis: the SimCity for X11 source, released by EA under GPLv3 in 2008 for OLPC, without the
  SimCity name.

**Owned, unclear, or abandoned**

- **SunOS 4.1.4 and OpenWindows 3** (Sun, now Oracle), and Solaris 2.1: installed from Tenox's
  SunOS image for QEMU and from Bitsavers' distribution tapes. Never released.
- **DUX Software's SimCity binaries**: Multi Player SimCity for X11 2.17 (1994) and SimCity,
  HyperLook Edition (1992). Don wrote both ports; EA owns SimCity; DUX is gone. The HyperLook
  Edition's source was never released.
- **HyperLook 1.5**'s runtime (Arthur van Hoff, the Turing Institute).
- **Applications from Tenox's SunOS image**, some with their license checks patched by Tenox.
- **TOPS-10** (DEC).
- **Commercial Apple ][ disks**: Infocom's Zork I–III, Activision's Little Computer People, Scott
  Adams's Adventures, Timothy Leary's Mind Mirror, Terrapin Logo, Apple Pascal. Little Computer
  People's image is 4am's crack, from the Archive's own collection.

## Copy protection as part of the artifact

DUX sold SimCity as a demo that was the whole game: without a key for the machine's host id, the
city melts after a few minutes, run down by the same cellular automata the game uses elsewhere,
then a monster, a tornado, an earthquake, and "Please call DUX Software and get a key". Don's
decision (16 December 2026): run DUX's original binaries, not the cracked ones. The machine that
runs the simulation gets a key made for its id; a player's machine has another id and melts if it
starts SimCity itself, unless they run the key generator on the disk. It shows how software was
unlocked before e-commerce: an 800 number, your host id read over the phone, a key read back
([PAGE-AND-GUEST.md](../../packages/cabinet/sparcstation/PAGE-AND-GUEST.md)). 4am's work keeps
protection too, as a thing worth studying, next to the cracks.

## Questions for Jason

1. What is the Archive's working rule for software whose owner exists but has never released it,
   like SunOS? And for owners who no longer exist, like DUX?
2. What do takedown requests for software actually look like, how many, from whom? Which ones
   surprised him?
3. Does it matter to a rights holder whether an item runs in the browser or is only downloadable?
4. The DMCA §1201 exemptions for software preservation: what do they let an archive put online,
   and what not? Does a game-playing page fall on the wrong side?
5. Has the Archive's posture on software changed since the Hachette ruling (2024) and the record
   labels' Great 78 suit?
6. Copy protection: keep it running, crack it, or both? What does the Archive do with cracked
   images when a clean one turns up?
7. Is there a difference, legally or in practice, between hosting a disk image and hosting a
   running snapshot of a machine that booted from it?
8. Would the Archive host an item made of the author's own ports of a commercial game, if the
   author asks and the trademark is left off?
9. Who has he found worth asking for permission, and who never answers?

## Ideas

- **Ask the people who can say yes.** EA approved Micropolis in 2008; the same people's successors
  might approve DUX's binaries for emulation, for study, with the SimCity name kept as history.
  Arthur van Hoff for HyperLook. David Crane, through Activision, for Little Computer People.
  Oracle for SunOS 4 is a long shot, but a letter costs nothing, and a refusal on file is worth
  something too.
- **Split the clean from the unclear.** The cartridges with permission go to the Archive first;
  the rest stay on hyperties.org, labeled, until there's an answer.
- **A rights line in every cartridge**: who owns it, what permission exists, where it came from,
  and who to write to.

## Seeds

- "Some of what runs is clean and some isn't. How does the Archive think about the second kind?"
- "I'm running DUX's original binaries on purpose, copy protection and all, because the melting
  city is the history. Would you keep the protection or the crack?"
- "EA said yes to Micropolis in 2008. Is it worth asking again for the binaries, or does asking
  make it worse?"
