# Whole computers, kept as files

**Author:** Don Hopkins
**Date:** December 2026
**Part of:** [Files, souls and machines](https://github.com/SimHacker/moollm/blob/main/designs/DIGITAL-TOPOLOGY-REPLY.md), a reply to Orion Reed's ["Digital Topology & Economic Power"](https://www.orionreed.com/posts/app-file-topology/)

The Machine Room's rule: the machine, its disks, its saved state and its source are all files you can copy.

## The Machine Room: the same rule for old software

The Machine Room is a room of emulated computers that run in a web page: a PDP-10 running
MIT's ITS (with Zork, Adventure, Haunt, MACSYMA and MacLisp), a SPARCstation running SunOS
with NeWS, HyperLook and the Self language, an Apple II, a PDP-7 running the first Unix and
[PIXIE](PIXIE-RESTORATION.md)
(Heinz Lemke's 1969 interactive graphical editor from Cambridge, restored from its 128-page
listing), and more. It's in the Will Wright Show For Food repository under
[packages/cabinet](.)
and runs at [hyperties.org/machine](https://hyperties.org/machine/).

Its attitude is **upcycling**, a word from April and Melody Ayres-Griffiths's Apple ][
emulator, [microM8](https://paleotronic.com/software/microm8/)
([Upcycling with microM8](https://www.youtube.com/watch?v=DSnVe0xvkos), KansasFest 2018):
run the old machine faithfully, with its original software unchanged, and then give it what it
never had. In microM8 that means 3D graphics, live rewind and a debugger that runs time
backwards. In the Machine Room it means fast emulators, screen angels, pie menus, guides, and
bridges that carry characters out to other games. Little Computer People is the first program
upcycled all the way
([Upcycling Little Computer People](UPCYCLING-LCP.md)),
and the Machine Room's
[manifesto](MANIFESTO.md#a-federation-of-emulators-after-microm8)
says what it takes from microM8.

It follows the rule in three ways:

- Disk images and machine snapshots are plain files anyone can download, served from our own
  server and cloud storage. Nothing ties them to one host; they could as well live on the
  Internet Archive, though it is slower to serve from, and we haven't yet asked the Archive's
  people whether they'd want that.
- Every program's page links its source, pinned to the exact version that runs
  ([the Machine Room guide](guides/machine-room.md)).
- The emulators are TypeScript that runs the same in a browser and in Node, so no server
  holds the only copy of a running machine. The ARPANET we're building to connect them
  follows suit: pages talk peer to peer, and only a gateway touches the outside network
  ([ARPA-GATEWAY.md](ARPA-GATEWAY.md)).

One detail from that work makes the case for plain text better than I can. In 1986 Mike Brescia
at BBN sent me a plain text table of every ARPANET line and IMP. I used it for visualizations
in NeWS, then ScriptX, then the web. This month, forty years on, a forty-line script turned it
into a network our emulators can run
([the 1986 map](reference/arpanet-1986/README.md)).
It still parsed because it was text that had been emailed around, not a record in somebody's
database. The 1986 government host table, HOSTS.TXT, survived the same way.
