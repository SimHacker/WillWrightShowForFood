# tiny-titan: the hub every emulated machine in the Machine Room connects to

tiny-titan is a small program in the Machine Room that every emulated machine can talk to. It
started as a stand-in for one particular computer at the other end of one particular cable,
and grew into the hub for all of them. This section tells that story; the rest of the file
says what tiny-titan does now and what it is planned to do.

**The cable.** In the late 1960s, Cambridge University's Computer Laboratory had two
computers side by side:
- **Titan**, a room-sized mainframe that ran the university's computing (more under
  [The name](#the-name));
- a **DEC PDP-7** minicomputer with a **Type 340** vector display and a light pen, used for
  interactive graphics.

[Neil Wiseman](../../characters/neil-wiseman/README.md), who led the lab's graphics group,
designed a high-speed data link between the two machines. His Cambridge obituary called it
"probably the world's first distributed system." The PDP-7 did the drawing and the
interaction; Titan, much bigger, stored the files.

**PIXIE.** [PIXIE](../../characters/heinz-lemke/README.md) was the drawing system Heinz Lemke,
Neil Wiseman and John Hiles built on that PDP-7 in 1969. It is the earliest known program with
radial (pie) menus. Its 1972 version saved its drawings to Titan over Wiseman's link and loaded
them back. The program listing of that version survives on paper, and the Machine Room runs it
on an emulated PDP-7. The part of the listing that saves a drawing is a routine called `LTPX`,
in SYMELEC, PIXIE's program for drawing electronic circuits.

**Why it matters.** Titan was switched off in 1973, and nobody has written an emulator of it.
So when the emulated PIXIE saves a drawing, something has to answer at Titan's end of the
cable, or the save never finishes. tiny-titan is that something: [one TypeScript
file](src/plugins/tiny-titan.ts) that speaks the link's protocol well enough that the original
1972 code, unchanged, sends its drawings to it. It implements only what `LTPX` asks for.

That made tiny-titan the first thing an emulated machine in the Machine Room talked to. It
became the place where all the emulated machines meet: networks, files, drawings, messages,
copy and paste (below).

## The name

[Titan](https://en.wikipedia.org/wiki/Titan_(1963_computer)) was the prototype of the Atlas 2,
designed by Ferranti and the University of Cambridge Mathematical Laboratory from 1963 and in
service from 1964 to October 1973. It had 128K words of 48-bit core and ran the Titan
Supervisor, written by David Barron, David Hartley, Roger Needham and Barry Landy of the
Mathematical Laboratory with a Ferranti team. The Titan Supervisor was arguably the first
time-sharing system ever sold; CTSS and PLATO were one-of-a-kind research systems. Neil
Wiseman's link joined the PDP-7 to it, and the Machine Room's first emulated PDP-7 talked to
Titan before it talked to anything else. So Titan is the name of the room's hub.

The name also fits the Greek myth. The Titans were the elder gods, displaced by the younger
Olympians. The machines in the room are elder gods too, and Titan is the place where they meet.

"tiny-titan" is a diminutive in the line of Mini-Me and TinyMUD: a room-sized mainframe that
ran a university, now one small TypeScript file, and the hub of every machine in the room.
The "tiny" is its size, not its power, as the "micro" in microcomputer is.

## What it is, and isn't

tiny-titan does not emulate or simulate Titan itself. It has none of the Atlas 2's machinery:
no 48-bit words, no instruction set, no operating system, no disks. By the Machine Room's definitions
([README](README.md#simulation-vs-emulation): emulation reproduces an interface so the original
program runs; simulation models a process), it is two things:

- **An emulator of the PDP-7's side of the link.** The PDP-7 drove the link with special
  input/output instructions: send a word, read a word, and skip the next instruction if the
  link has something ready (`LSF`, "skip on link flag"). tiny-titan answers those
  instructions, so PIXIE's unchanged `LTPX` runs against it. That is the Machine Room's test
  of an emulator: the original program runs.
- **A stand-in for the program at Titan's end.** `BlockletHost` answers a save from PIXIE the
  way the programs on Titan did. The PIXIE listing was assembled by Titan user HL1470, so this
  plays that user's programs. It follows the rules of the Cambridge lab's Planning Document 10
  ([PD10, 1965](reference/cambridge-supervisor/pd10-titan-pdp7-link.md)), which made Titan the
  master of the link: the PDP-7 asks, and Titan's reply says which way the data goes. It is the
  real protocol, with no Titan behind it.

It comes in stages:

- **Stub**: nothing is connected, and the link always reports that it is ready, so a program
  waiting on it never hangs. The PDP-7 page in the browser runs this.
- **Loopback** (`EchoPort`): whatever the PDP-7 sends comes straight back, for testing.
- **Listener** (`BlockletHost`): it records the drawings PIXIE saves.

The next stages send saved drawings back to PIXIE, and keep them as files. If someone writes an
emulator of the Atlas 2, it plugs in at tiny-titan's far end (`TitanPort`), and tiny-titan
becomes just the link between the two emulated machines.

## What it does now

Three layers, each portable on its own.

**`TinyTitan`** is the link as a device on the emulated PDP-7, at device codes 22–23. Its
instructions (on the PDP-7, IOTs: input/output transfers) come from the
[SYMELEC listing](../../characters/heinz-lemke/sources/pixie-assembler-listing-1972/symelec-listing.txt).
No DEC manual documents them, because the hardware was Wiseman's Cambridge interface, not a
catalog item:

- `LSF`: skip on link flag. `LCF`: clear it.
- `LRB18` / `LRB18!LLAM`: read an 18-bit word. `LLB18!LLAM`: write one.
- `LSA` / `LKD`: status and disconnect, on the exit paths.
- `LLB6` / `LKE!LLB6`: 6-bit control bytes.

The link ran with interrupts off. The `WAITLK` loop polls the flag while it services the display
and keyboard by hand, so the device raises no IRQ. With no port attached it is the robust-first
stub: `LSF` always skips, and a `TITAN` command typed at an empty socket returns an error note
instead of wedging the machine.

**`TitanPort`** is the seam: five calls a transport can carry anywhere, `control / send / recv /
ready / disconnect`. The PDP-7 polls `LSF`, so the 1969 wait loop does the waiting, and no
callbacks are needed. An in-process port answers at once. A remote port buffers arriving frames
behind `ready()`, and the same 1972 software works unmodified over a WebSocket.

**`BlockletHost`** is the session state machine from the `/LTPIX` routine (listing pages 21–24),
decoded in [TITAN-LINK-PROTOCOL.md](reference/TITAN-LINK-PROTOCOL.md). It:

- serves the 4-word, redundantly checked headers. Word 2 is word 1 complemented, and the PDP
  requires `(w1^w2)+(w3^w4)` to be all ones;
- sets the count per blocklet. A blocklet carries exactly `count` words. The end-of-transfer
  test's `ISZ BSZ` pre-increments the complemented count, an off-by-one the acceptance test
  caught live;
- accumulates the same running 18-bit checksum as the PDP's `RW` routine, and answers with it so
  `SAD CKS` matches;
- ends the session with a zero-count header.

The acceptance test (`type TITAN and SYMELEC phones tiny-titan` in
[cabinet.test.ts](src/cabinet.test.ts)) boots SYMELEC, types `TITAN` on the emulated KSR-33, and
records the transfer. `MESIN` hashes the first three characters to `271424` and dispatches to
`LTPX`. The first word on the wire is `PXID`, `767676`, PIXIE's magic stream heading. Then come
`DSBEG`, `DSEND`, `SAVINS`, and the live ring words from core, then the checksum, which
matches, and the disconnect. The five-command teletype language that gets you there (`LABEL`, `UNLABEL`,
`TITAN`, `GRID`, `START`) is in [DESIGN.md](DESIGN.md#tiny-titan).

Two wire details:

- The CPU strips bit `010` from every IOT as clear-AC, so the device sees `LRB18` (702252) as
  pulse 42, not 52.
- The NAK instruction is spelled `LLB6 10`. It reaches the device as control 0 with the
  accumulator pre-cleared, because the `010` is the clear-AC bit.

### Files by name: device 24

[titan-files.ts](src/plugins/titan-files.ts) gives every PDP-7 program files by path, without
the blocklet handshake. It is a cabinet extension on device 24, beside the 1972 link on 22 and
23:

| IOT | Name | Does |
|---|---|---|
| 702401 | FSF | skip if the last request has finished |
| 702412 | FRS | read the last result |
| 702404 | FGO | start the request whose block is at AC (15 bits) |
| 702444 | FCF | clear the flag |

The program fills a seven-word request block (operation, path address, offset, length, data
address, result, path length) and hands it over. The host moves the words by DMA, as a disc
controller would, and raises the flag. Operations: READ, WRITE, SIZE, DELETE, LIST. A file is
18-bit words, and offsets and lengths count words. Data addresses are 15 bits, so a file goes
straight to and from any bank of a 32K machine ([FORTH-HIGH-MEMORY.md](FORTH-HIGH-MEMORY.md)).
The PDP-7 waits with FSF, which suits a host that answers asynchronously.

Paths are folded to lower case (the teletype has none) and mounted by prefix, longest first.
`..` is refused.

| Mount | What | Kind |
|---|---|---|
| `/tmp` | memory, gone on reload | `MemoryMount` |
| `/browser` | the browser's localStorage, three bytes a word, base64 | `StorageMount` |
| `/proc` | made on demand from the cabinet's state, read-only | `ProcMount` |
| `/user` | planned: the person's own files, a folder picked with the File System Access API, or a synced store | |
| `/net` | planned: a TitanPort over WebSocket, tiny-titan as a real server, at its own address on the cabinet's network ([VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md#titan-on-the-network-an-address-that-is-us-don-16-december-2026)) | |

A name ending `.gz` is stored gzipped and unzipped on read (CompressionStream). Other suffixes
could pick other codecs the same way.

From Forth, [files.fs](tapes/pdp7forth/files.fs) after code.fs:

    S" /browser/pose" POSE 63 0 WRITE-WORDS   ( -- n )
    S" /browser/pose" POSE 63 0 READ-WORDS    ( -- n )
    S" /browser/pose" FILE-SIZE               ( -- n )
    S" /browser/pose" DELETE-FILE             ( -- r )
    S" /browser" BUF 200 LIST-FILES BUF SWAP TYPE-WORDS

A result is the words moved, or -1 no file, -2 bad path, -3 bad operation, -4 read-only, -6
failed. Tested in [titan-files.test.ts](src/titan-files.test.ts). Still to do: mount it in the
applet (the device is in the package, not yet on the menu's machines), `/user`, `/net`, and SAVE
and LOAD of a whole core image as files, which gives every program save and restore.

## What it could do

Every stage below is the same `BlockletHost` with more behind it. The device and the 1972
software never change.

### One Titan for every machine

The name now covers more than Cambridge's Titan. tiny-titan is one small file, and the host behind every
machine in the room: the PDP-7s, the Apple ][, the PDP-10 and the PDP-11. There is one per realm
(a browser tab, a node process), reachable as a global, so any device gets to it directly
instead of through a CPU:

    import { titan } from "./titan.js";        // the realm's one Titan, made on first use
    titan.call("drawing.send", args, source);  // the 340 panel's Send button, a link card, a test

This is the one exception to the backplane rule that plugins never see each other. Devices
still don't see each other: they see Titan, and anything between them goes through it. Titan
holds what is shared: the file mounts, the memory map (domains and links,
[CORE-LINKS.md](CORE-LINKS.md)), the drawing store, the service registry, the machines' clocks,
and the realm's end of tiny-bus. Because every machine connects to it, Titan manages time and
memory across machines. Each machine's cycle count runs at its own speed and can be kept in step or replayed
(`clock`, tiny-tape). Each machine's memory can be mapped into another's.

Each machine reaches Titan through a door in its own idiom. Behind every door is the same CALL
(below), with the request block in the machine's own word size. Titan's codecs convert widths,
character sets and number formats ([CORE-LINKS.md](CORE-LINKS.md#codecs-what-the-words-mean-on-each-side)),
so numbers arrive native: 18 bits from a PDP-7, 36 from a PDP-10, 16 from a PDP-11, 8 and 16
from an Apple ][.

| machine | door |
|---|---|
| PDP-7 | device 24 CALL; the 1972 link on 22–23 |
| Apple ][ | an expansion card: soft switches at `$C0n0` take the block address and start the call, a status switch is the flag |
| PDP-10 | a device on the KA10 I/O bus ([PDP10.md](PDP10.md#the-ka10s-io-bus)): `DATAO` the block address, `CONO` to start, `CONSO` on the done flag |
| PDP-11 | a Unibus device: a block-address register and a CSR with GO and READY bits, an interrupt on READY if enabled |
| microM8, other programs | no card: the hub reaches them over MCP, HTTP or WebSocket ([below](#the-hub-for-every-emulator)) |

Serial lines, modems and network interfaces stay ordinary devices on their own machines, with
their own registers, so period software drives them unchanged. Titan can be what is on the
other end of one: a serial line's far end can be a Titan port.

There is one Titan per realm, and realms can be joined. Two tabs or a tab and a server are two Titans joined over
tiny-bus, each the host for its own machines. A test makes its own with `new Titan()`, so tests
don't share state. Following the cabinet's robust-first rule (a missing part must never hang the machine), as the stub does now: with no Titan, every door answers "not
here" and no machine wedges.

### One call for the host: CALL on device 24

Every interface the emulator offers a PDP-7 program goes through one operation on device 24,
not a device each. tiny-titan stands in for the emulator, the way Titan stood in for a
filestore. The program names a command in a string and passes numbers as raw 18-bit words, so
nothing is converted to text and back. Both parents of tiny-its did this:

- **ITS symbolic system calls.** `SYSCAL CORBLK,[%CLIMM,,%CBNDR ? %CLIMM,,%JSELF ? ...]` names
  the call and flags each argument: `%CLIMM` immediate, `%CLOUT` written back.
- **Open Firmware's client interface.** One entry point, and an array that holds the service
  name, the argument count, the return count, the arguments and the returns.

CALL is operation 6 in the device 24 request block. Words 0–6 keep their meaning, and two words
are added for a text reply:

| word | CALL |
|---|---|
| 0 | 6 |
| 1, 6 | the command string's address and length, one character per word |
| 2 | number of numeric arguments, *n* |
| 3 | room for numeric returns, *m* |
| 4 | the vector's address: *n* arguments in, returns written over it |
| 5 | result: the number of returns, or a negative error |
| 7, 8 | reply buffer address and room; the host writes the reply's length back into 8 |

The string may carry its arguments as text, `map rings forth 12000 ro`, or only the command
name, with the numbers in the vector. Both forms reach the same handler. The host parses text
numbers in octal unless marked, as tiny-its does. Names in the string (segments, VMs, drawings)
resolve to the same handles a numeric call returns.

On the host, a CALL is a `TinyCommand`. Its id is the command name, its source is the calling
VM, and its risk comes from the handler. So it rides tiny-bus ([below](#tiny-bus-the-backplane-between-machines))
with the same policy as a pie item or an LLM: a destructive call from a visitor's VM waits for
a person. Discovery is a call too: `services` returns the command names, one per line, in the
reply buffer.

The Forth side is three words, in `host.fs` after `files.fs`:

    HOST    ( n1 .. nk k addr u -- r1 .. rm m )   command string from the stack
    HOST"   ( n1 .. nk k "cmd" -- r1 .. rm m )    command string parsed from the source
    REPLY   ( -- addr u )                         the last call's text reply

tiny-its in Forth defines its memory mapping words on these, one line each:

    : MAP     ( seg vm at access -- r 1 )  4 S" map" HOST ;
    : UNMAP   ( seg vm -- r 1 )            2 S" unmap" HOST ;
    HOST" map rings forth 12000 ro"   \ the same call, typed

The command set, by the same big-endian ids as tiny-bus:

- **`map.*`**: segments (`map.segment.create`, `resize`, `delete`, `snapshot`, `copy`), `map`,
  `unmap` and `map.list` ([TINY-ITS.md](TINY-ITS.md#what-it-manages)). The host's memory map
  is the per-VM sharing config in
  [DESIGN.md](DESIGN.md#the-application-layer-packagespixie-separate-module). The YAML is the
  saved form, and these calls edit it live.
- **`lock.*`**, **`vm.*`** (list, boot, stop, continue, reset), **`sym.*`** (export and look up
  symbol tables): the rest of what tiny-its manages.
- **`file.*`**: operations 1–5, also reachable by name.
- **`drawing.*`**: the drawing service ([below](#drawings-converted-for-each-consumer)).

One new device would have meant new IOTs and a new emulator class for each interface. This way
it costs one handler and one Forth line.

### Drawings, converted for each consumer

The 340 panel gets two commands, **Send display list to Titan** and **Send PIXIE drawing to
Titan**, and a PDP-7 program can do the same with CALL. Either level goes to a drawing service
on Titan that saves it, loads it, and converts it for whoever asks.

- **Display list:** what the 340 drew, not the instructions that drew it. It is a frame of
  `Segment`s, the stream the 340 emulator already emits: each stroke's endpoints on the
  1024-point grid with y up, its kind, intensity and scale, annotated with the DJS subroutine
  call it ran in, the return address, the block, the DTG tag, the POINT words that placed it,
  and the display-file address and cycle that drew it. The canvas renderer draws this stream
  today, and the WebGPU phosphor simulator will. The 340 editor traces the same annotations back
  to the words in memory, so direct manipulation with constraints edits the instructions
  ([DESIGN.md](DESIGN.md#a-universal-340-editor), [DRAWING-CONSTRAINTS.md](DRAWING-CONSTRAINTS.md)).
  A Forth program such as the hand or the turtle computes in fixed point (`SIN` and `COS`
  scaled by 16384). By the time its words have run on the 340, what is left is grid coordinates.
- **PIXIE drawing:** SYMELEC's rings as the link sends them (`PXID`, `DSBEG`, `DSEND`,
  `SAVINS`), plus the display list its compiled display file draws.

**HyperLook is one of the consumers** (Don, 26 December 2026): the SPARCstation's HyperLook asks
the service for either level as a HyperDraw drawing, and pastes it as a group of lines and
points, green, or in each stroke's color once the 340 has color instructions. SYMELEC uploads a
PIXIE drawing to Titan; the Sun downloads it as a HyperLook drawing. The design of the HyperLook
side, the button and the format, is in the Funtime's
[MACHINE-ROOM.md](sparcstation/news-workstation/hyperlook-funtime/MACHINE-ROOM.md#copy-from-type-340-display-planned).

Send takes the 340's last completed frame. For a display file that isn't on the tube, the host
runs it through `preview340`, the throwaway 340 that draws one pass without running the CPU, and
gets the same annotated segments.

A PIXIE drawing needs no new capture code. The cartridge already names its ring area by symbol
(`rings: { beg, end, roots }`, [CARTRIDGES.md](CARTRIDGES.md)). The applet's `captureRings`
snapshots it out of core, and the RINGS viewer exports that snapshot as PXID wire format, JSON
or YAML. Send uses the same snapshot. Geometry from the rings comes in two steps, both planned:

1. **Let 1972 SYMELEC do it.** `implant` already puts a ring image into a running machine's
   ring area. Implant the drawing into a scratch SYMELEC, let its own down-compiler build the
   permanent display file, and read that with `preview340`. This needs no knowledge of what the
   blocks mean, and it is correct by construction.
2. **Port the walk.** Read the down-compiler in the
   [listing](../../characters/heinz-lemke/sources/pixie-assembler-listing-1972/symelec-listing.txt)
   and write the same walk in TypeScript over a `RingImage`: element blocks to strokes, with
   subpicture names and hierarchy kept. The acceptance test is step 1: for every drawing, the
   TypeScript walk and the scratch SYMELEC give the same strokes. The port adds what the display
   file has lost: names, so the Logo output can be one procedure per subpicture (`TO SQUARE`)
   instead of one flat list of moves.

Until step 1, a PIXIE drawing's geometry comes from the display file SYMELEC compiled before it
was sent, and the rings travel as rings, JSON or YAML.

Formats out:

| format | what the consumer gets |
|---|---|
| `logo` | a procedure that draws it: `SETPOS` moves, or turtle moves (`SETH`, `FD`, `RT`), floats in the consumer's turtle coordinates |
| `json`, `yaml` | strokes with floats in the consumer's frame, groups by subpicture and tag |
| `svg` | `toSvg`, DJS subpictures as `<g>`, provenance as `data-` attributes |
| `png` | rasterized at the size asked, with the cabinet's PNG encoder |
| `segments` | the display list as captured, every annotation kept, for another renderer or editor |
| `pxid`, `rings` | the original ring words, for another PIXIE |

A consumer names a format and a frame: origin (center, bottom left, top left), y up or down,
scale, and precision. The fixed point stays on the PDP-7. The consumer gets floats in its own
units, so microM8's Logo gets turtle steps around the screen's center, and a browser gets SVG
with y down. Consumers can subscribe: each new drawing is converted and delivered to every
subscriber in its own format. The PDP-7 can read conversions back through the file path
(`/titan/hand.logo`, `/titan/hand.json`), as text, one character per word.

On the PDP-7:

    0 S" drawing.send display hand" HOST    \ the 340's last frame, as the display list
    0 S" drawing.send pixie hand" HOST      \ the rings SYMELEC holds now

This is the first demo below, generalized: the turtle translator becomes one of the drawing
service's formats.

### Serve structures back

Direction bit `200000` in the header turns the queue around. Titan streams, the PDP reads,
relocates pointers by `RELCON`, and displays the received drawing. This is the test-model
pipeline in [DESIGN.md](DESIGN.md#the-application-layer-packagespixie-separate-module): build a
drawing as a TS object graph, encode it to ring words, hand it to 1969 PIXIE over the link, and
watch the tube. The codec's format truth is the wire envelope in
[TITAN-LINK-PROTOCOL.md](reference/TITAN-LINK-PROTOCOL.md): atoms with the top 5 bits zero, NIL
spelled as the `JMS` opcode value, block headers of `20000` plus a 13-bit length.

This stage was prototyped, and the code was lost. `packages/pixie/dist/pixie.test.js` (compiled 25 Sep) calls a
`BlockletHost.serving(encodeTransfer(photo))` that is not in the source. It served a photograph
of the boot workspace back and asserted that the checksums matched. Its note says SYMELEC's
name-list rebuild halts on an empty `SAVINS`, so the payload must be a well-formed drawing. Two
things to fix when it is rebuilt:

- Its no-NAK check looks for control `010`, but the NAK arrives as control `0`.
- `RW`'s read path follows every `LRB18` with an unskipped `LLB18!LLAM`. A serving host must not
  mistake that for data from the PDP.

### Filestore through the link

Named slots for ring files: `localStorage` or OPFS in the browser, the filesystem on node. This
was Titan's actual job: storing PIXIE's drawings. Save a drawing by typing `TITAN`, reload
the page, type `TITAN` again, and the drawing comes back through the same handshake it used in
1972. Device 24 ([above](#files-by-name-device-24)) already has the mounts to store it in.

### A real server

The `TitanPort` seam behind a WebSocket makes tiny-titan a remote machine again: one host
process serving many emulated PDP-7s. Two browser tabs sharing one filestore are two PDP-7s on
one Titan, so two people can work on the same drawings.

Remote control of the cabinet needs no console protocol. The Cabinet is a TS object, and step,
examine and deposit ride the same socket in a dozen lines. The link carries drawings, and the
bench's socket carries control of the machine.

### 340-Windows: remote views of memory

The link and its services can carry views of a machine's memory as well as drawings. A client
maps segments of a server machine's core into its own, named by the server program's symbols,
and runs them on its own Type 340; the program being watched is unchanged. The client's view can
carry Forth code to handle the pen locally, write edits back with `poke`, capture what it shows,
and share one screen with views of other machines. A cabinet with only memory, a 340 and this
link is a display server. The design is [340-WINDOWS.md: views of a machine's memory, drawn by
your own 340](340-WINDOWS.md).

### tiny-bus: the backplane between machines

tiny-titan grows into tiny-bus: the bus that every command, event, source and sink in the bench
rides, within a tab, to a central server, and across networks. Like every tiny piece, it is
small enough to read in one sitting and complete enough to use everywhere
([TINY.md](TINY.md)).

- **`TinyCommand`**: `{ id, args, source, risk }`, with big-endian ids (`cabinet.pen.tap`,
  `cabinet.tape.load`). Pie items, buttons, keys, scripts, tiny-its, MCP and LLMs all dispatch
  it.
- **`TinyEvent`**: `{ id, at, node, vm, data }`. `at` is the machine cycle, so a log replays
  exactly (`cabinet.pen.hit`, `cabinet.teletype.printed`).
- **Sources** put events on the bus: the 340, pens, the teletype, the console, the Titan link, a
  remote watcher, a recording.
- **Sinks** take them off: the applet, the recorder, the definition window, a screen reader
  announcer, `waitFor`, another node.
- **Three scopes, one message format.** Intra-tab (direct calls), intra-node (a `BroadcastChannel`
  between tabs), inter-node (the WebSocket server, and tiny-its forwarding between servers). The
  same command or event crosses all three unchanged.
- **Policy** travels with the command, `reversible` or `destructive`, so an LLM proposes and a
  person approves, wherever it was sent from.

Built, 23 December 2026, as two packages shared with Micropolis, in MicropolisCore (MIT):
`@hyperties/commands` (commands with ids, typed arguments, policy and approval, proposals,
preview, undo, aliases, an MCP surface) and `@hyperties/stream` (the event stream, dialects and
tape, moved there from `src/stream`). A command is recorded on a machine's tape as
`[t, "command", "do", id, args, source, actor]` and replayed by dispatching it again. Neither the
ids, the wire formats nor the packages carry the simulator's name: the reusable packages are
`@hyperties/*`, living in MicropolisCore until they move to a public HyperTIES repository of their
own (MicropolisCore `documentation/designs/micropolis-machine-room/EVENTS.md`).

### Messages as well as drawings

The link has three session verbs and no application verbs: the data and its destination
determine what to do. Keep that rule and add a second stream type beside `PXID`. A message is a ring whose
head names its handler (a printname atom), carried in the same blocklets with the same checksums
and relocation. PIXIE only ever receives `PXID` drawings, since it rejects anything else ("not
PIXIE data"). Our own VMs accept both.

The PDP always opens the session and Titan's header sets the direction, so a VM collects its
mail by asking. It sends control 4, and Titan either reads the VM's outgoing message or serves
the next one queued for it. Our own VMs can have new IOTs, so an attention flag lets Titan ring
first. Between VMs that share a memory window, a message can be one name, a pointer, instead of
a copy ([CORE-LINKS.md](CORE-LINKS.md)).

### Interrupting messages

ITS jobs talked through core links, a device you opened like a file
([ITS CLO](https://github.com/PDP-10/its/blob/master/doc/sysdoc/clo.100)). Two jobs that opened
`CLO:FOO;BAR BAZ`, one for input and one for output, were joined by a one-way stream with a
buffer of about 100 words. `CLU` was the same but would not create a link. The interrupting
pair was `CLI` and `CLA`. A sender opened `CLI:<uname> <jname>`, which gave that job the
`%PICLI` interrupt, and the receiver opened `CLA:` to read the message and learn who sent it.
That is how `:SEND` put a line on someone's screen: DDT opens `CLI:<user> HACTRN`, and the
receiving HACTRN prints it. Core links are also how one Lisp could evaluate something in another. The
tiny-titan device can do the same for VMs that ask for it: a
new IOT enables a link interrupt, and an arriving message raises the PDP-7's program interrupt,
so the handler runs without polling. It is per-VM configuration and off by default. PIXIE
services the link with interrupts off, and its interrupt routine at location 1 knows nothing of
it. Two kinds of message ride it:

- **send:** a message to a VM's handler, or a line to a person's teletype, as `:SEND` did;
- **eval:** a request whose reply comes back to the sender: a Forth word run in another Forth, a
  Lisp form in another Lisp, a tiny-its command on another node.

Addresses are node, VM, handler: `CAMBRIDGE:FORTH:ON-DRAW`, as `CLI:` addressed a job by
UNAME and JNAME.

### Device events are messages too

The applet already records everything that reaches a machine from outside as [session
events](src/session.ts), stamped in machine cycles: `sw` (AC switches), `pen` (x, y, down,
aperture), `tty` (keys), `poke` (a deposit). Its comment already expects tiny-titan messages as
another kind. Make that vocabulary the wire format for device events, and add the rest of the
console: `reset`, `start addr`, `stop`, `continue`, `examine`, `readin` (paper tape), the address
switches, and `program` (the applet's program selector: boot SYMELEC, DUEL, LANDER …).

The emulator handles these, not the program. A pen event moves the cabinet's pen, a switch event
sets the switch register, a reset presses the key. The running program sees what it saw in 1969
and needs no change. So one VM can steer another's pen, type at its teletype, flip its switches
or reboot it into another program, and a recorded session is a message log, replayable at any
speed.

### Services

Titan can answer and send messages itself. The host offers a few services, each a named
endpoint:

- `services`: what is offered, discovery included.
- `who`: the PDP-7s on the bus, what each is running, its PC, running or halted, the windows it
  maps, who is watching it.
- `peek`: read another machine's core, for the live ring view from elsewhere.
- `send`: deliver a message or a device event to a machine or a handler.
- `filestore`: named ring files (above).
- `lock`, `unlock`, `barrier`: the host handles one request at a time, so it also serves as
  a lock manager.
- `clock`: the cycle count, for runs kept in step.
- `build`: the cabinet's toolchain, run on the host for any machine on the bus. Assemble in any
  dialect (`as7`, DEC, Cambridge), translate Cambridge to as7, disassemble, link several files
  into one image with one symbol table, compile Forth on a scratch machine. It returns the image,
  symbols, listing and source maps. The 1972 PDP-7 never assembled anything itself either: Titan
  cross-assembled SYMELEC (the listing says `ASSEMBLED ... BY HL1470` on Titan).
- `type`: deliver a file to a machine by typing it into its teletype, as fast as the machine
  reads. Forth already reads source a line at a time from the keyboard, so a Forth file typed in
  compiles exactly as if someone typed it, with no file system and no new words. The teletype's
  speed is a cabinet setting, so tiny-titan types thousands of characters a second instead of
  ten. It waits for each line's ` ok` before the next, as Mitch's `prelude.py` does with the tape
  reader. Errors come back as the line Forth didn't accept. Any program that reads its keyboard
  can be fed this way: HILO's talk tapes, UNIX at its shell.

**tiny-its** is the command line over these services, named after MIT's Incompatible Timesharing
System (its name is a pun on MIT's earlier Compatible Time-Sharing System, CTSS, as tiny-titan's is on Titan). tiny-titan is the link card and
the session. tiny-its is the job manager, debugger and memory mapper behind it, for machines that
were never timeshared. Its language and what it manages are designed in
[TINY-ITS.md](TINY-ITS.md#what-it-manages).

ITS was famously open: no passwords, tourists welcome, `:PEEK` at anyone's job
([reference/GUIDE.md](reference/GUIDE.md)). That suits a public exhibit, with one limit on a real
server. Visitors get `who` and `peek`. Anything that writes (`poke`, device events, `reset`,
`program`) is scoped to machines the sender owns or was invited to.

### Rings instead of JSON

Tiny Titan's storage and services use PIXIE rings rather than JSON. A ring is the PDP-7's own data
structure, so the minicomputer reads what the mainframe stores without a parser. The same
structure serves every layer:

- **Discovery:** a `services` ring. Each member is a block naming a service, with a child ring
  for its operations.
- **Schemas:** rings too. A schema is a ring of field rings, each with a printname and a kind,
  so the schema travels in the format it describes.
- **Services:** a message is a ring whose head names its handler. The reply is a ring.
- **Pipelines:** a ring of stages. Each stage takes a ring and gives one back, so stages chain
  and splice like list cells.

The host side lives in [`@wwsff/pixie`](../pixie/src/index.ts). `readRings` loads a ring image
from YAML, JSON (a graph, a word list or a ring image) or the binary transfer stream (three
bytes a word, starting with `PXID`). `packWords` writes that stream. `ringToScene` lays any image
out in 3D, and `ringsPlugin` draws it beside the characters as a holodeck layer, so a character
giving a talk can hold up a data structure and turn it. The cabinet's RINGS panel shows the live
ring structure in a running SYMELEC's core, or in a file, with changed cells lit as they change.

### The ring outliner

A first cut is built: the PIXIE rings panel lists every ring area a program names (SYMELEC's
picture structure, Forth's ring space), each with counts, its 3D view and a Tree. The Tree is
not yet the overlay described below. Don, 10 December 2026: "To complement the pixie ring viewer we need a pixie ring
outliner that lets you inspect them and understands pixie ring applications like drawings. just
like a json or yaml editor would understand specific json and yaml applications or schemas."
Heinz put the same idea in his October demo: "the same way that SVG is an application of XML,
PIXIE drawings are an application of these PIXIE rings"
([transcript](../../characters/heinz-lemke/media/video-2026-10-09-pixie-forth-cabinet/transcript.md)).

The RINGS viewer ([`RingView.svelte`](../../apps/ties/src/lib/RingView.svelte)) shows the
structure's shape in 3D. The outliner shows its meaning, as nodes in the page's outline
([OUTLINE-AND-TOOLBAR.md](../../apps/ties/OUTLINE-AND-TOOLBAR.md)), from the same capture, live
or from a file. It works in layers, the way a JSON editor shows any document and a schema-aware
one shows a particular kind:

- **Any ring.** Every cell as a node: its address, its word, and its kind as
  [`words.ts`](../pixie/src/words.ts) classifies it (atom, block header, NIL, pointer). Car and
  cdr open as children, blocks show their words, and printnames read as text. A ring that
  closes on itself, or structure shared by two parents, shows as a link back rather than
  opening forever.
- **PIXIE drawings.** A drawing as SYMELEC means it: subpictures with their names and hierarchy,
  their elements, the lines and points in each. Each node carries a small picture of what it
  draws. Selecting a node lights its strokes on the 340 and its cells in the RINGS viewer, and
  pointing at a stroke on the screen opens its node. This needs the walk from rings to strokes
  (step 2 above); until then, the scratch SYMELEC of step 1 supplies the strokes.
- **Forth's figures.** The turtle's moves and turns, and messages such as the hello world.
- **Tiny Titan's rings.** Services, messages and pipelines. A schema is a ring of field rings,
  so the outliner reads the schema to name and type a message's fields, as a JSON Schema
  drives an editor.

**Choosing the view is dispatch.** A ring's application is recognized by its head's printname,
by a schema, or by where it hangs (SYMELEC's `SAVINS` is a drawing). Each view is a slot guarded
on the application, the most specific one answers, and the generic view is the fallback. It's
the same rule as the SPARC's process browser recognizing `xnews` as a NeWS interpreter
([reading NeWS from the inside](SPARCSTATION.md#reading-news-from-the-inside)).

**The view is an overlay, and the overlay is the person's work.** Rings are graphs with cycles,
not trees. A ring goes round: Forth's `RNEXT` follows car words until it is back at the head
([`pixie.fs`](tapes/pdp7forth/pixie.fs)). A printname's first word names its atname back. An
element heads one ring and sits in another. So the outline is not a tree built from the data. It
is a sparse tree of the paths the person has opened, laid over the graph, as PSIBER lays its
views over PostScript objects. Don, 10 December 2026: "the data might disappear or change from
under the viewer's overlay so that should deal with it by staying around and reappearing if a
disappeared path reappears … the sparse view overlay is precious user created content that we
should not destroy. we should be robust first."

- **Unfold lazily, along opened paths only.** A cycle is not a problem when nothing unfolds
  until it is opened. The same ring can be opened again inside itself. The row says it is an
  ancestor ("↻ the ring 3 levels up") rather than refusing.
- **A path, not an address.** A step is a role: the ring's head, element 3 of the ring, the
  printname of this element. It is not "cell 012345". The garbage collector reuses addresses,
  and `implant` moves the whole structure, so an address alone would reopen a stranger. Each
  step keeps what it last resolved to: its index, the printname it bore, and the address. It
  resolves by printname first, then by index, then by address, and says which it used.
- **A missing path stays in the overlay.** A step that no longer resolves stays in the overlay,
  dimmed, with what it last showed and when. Its opened children stay under it. When the path
  resolves again, it comes back live, opened as it was. Only the person deletes a ghost.
- **Many views of one structure.** Any node can open a new view rooted there, PSIBER-style, and
  each view is an overlay of its own. A view can follow a path (whatever sits in that role) or
  pin an object (this element, wherever it goes).
- **Kept outside the component.** Overlays are saved per program and ring area, as the outline
  keeps its open nodes. They are not held in the Tree's component state, which closing the Tree
  node or switching programs destroys. They export as YAML, so a view can be committed like
  any other work.
- **Read defensively.** Pointers out of the area, a chain that loops without closing, a ring
  that is half-linked mid-insert, and a ring thousands long, paged rather than all drawn. Each
  shows as what it is. None of them is an error that blanks the view.

**Read as RSPPIX reads.** The first walk, `ringToScene`, read rings as two-word cons cells, the
way `RingBuilder` builds them. RSPPIX does not. In the 1972 code (`RCDR`, `RCAR` and the garbage
collector's mark phase, `RGNTR` to `RGBRTN`), a name is a cursor on a word: CAR follows that
word's pointer, CDR moves to the next word, nonitems forward, NIL ends the run, and block data
ends it too. A ring is a cycle of CAR pointers whose head has RINGSTART (040000), set by
`RNULLR`. An element's atname is RINGSTART without JMS, pointing to its printname list, whose
first word points back. Under the cons reading, a drawn SYMELEC house came out as 223 lists and
0 rings. [`rsp.ts`](../pixie/src/rsp.ts) reads it the RSPPIX way. Its tests run on a ring area
Forth's RSPPIX built ([`fixtures/forth-rings.json`](../pixie/fixtures/forth-rings.json)), where
the ring reads HEX TRIANGLE SQUARE HELLO WORLD, as `RSAVINS .RING` prints it. Files built with
`RingBuilder` are in the cons format, which neither SYMELEC nor Forth would build.

**Built, December 2026.** The 3D view and the counts use `rspScene`. The Tree is the overlay
above ([`outline.ts`](../pixie/src/outline.ts), [`RingTree.svelte`](../../apps/ties/src/lib/RingTree.svelte)):
- It starts all open, each structure where it is first met. A pointer back up the path, or to
  something shown above, starts closed and says so.
- Your opens and closes are kept by path in this browser, per program and ring area. A path that
  goes away stays as a ghost until you forget it.
- Elements are named by their printnames, and runs of characters read as text.
- An inspector under the rows explains the picked word bit by bit.
- The keyboard works as a treeview: arrows, Home, End, Page Up and Down, Space, Enter, Delete.
- One word is picked across the 3D view, the Tree and memory, and one is pointed at. A click in
  any of them picks it in the others; memory follows a pointer into the ring area.

- Controls sit above the Tree and the 3D view and work on the same picked word
  ([`RingControls.svelte`](../../apps/ties/src/lib/RingControls.svelte), sharing
  [`ring-outline.svelte.js`](../../apps/ties/src/lib/ring-outline.svelte.js) with the Tree), in
  four sub-panels of the outline, each kept open or closed: Navigate, Views, Import and export
  (files, the clipboard and Titan), and Edit. In Navigate, a compass moves as an adventure game does: Up and Down along a level, Left out, Right in, Top,
  Bottom, Back and Forward, each dim where there is nowhere to go, arrow keys on it too.
- The outline goes out as YAML that reads as the Tree does
  ([`outline-yaml.ts`](../pixie/src/outline-yaml.ts)): rows nested as indented, each word as
  `address word` in octal with the row's title and note as its comment, then `rest:` (the words
  not shown) and `views:`, zero or more named views, each tagged `kind: tree` or `kind: 3d`, the
  one of each kind on show marked `shown: true`. Importing it gives back exactly the area and
  every view; a view with the name of one already here replaces it. One row and what is
  under it goes out the same way; pasted back, its words go to their addresses, so a person can
  edit words in a text editor. Words YAML, JSON and PIX too.
- Views: each ring area keeps a list of them in the browser, of two kinds, and the Tree and the
  3D view each show one of theirs. A tree view is the rows opened and closed and the row picked.
  A 3D view is its camera (turned, tilted, zoomed, panned), whether it spins, and the word picked.
  Each keeps itself as you go: a tree view as you open, close and move, a 3D view when a drag,
  zoom, double-click home or SPIN ends, and its pick whenever a word is picked anywhere. Controls
  has a row for each kind: pick the one shown, New, Copy, Rename, Delete. With none, each is as
  it starts; the first change makes one, "Tree" or "3D". A reload comes back to the same rows,
  camera and pick.
- The roots are RSPPIX's own: the front door (SAVINS, RSAVINS) first, then every permanent name
  on its name list, the cells INIT pushed from the word BOT holds up to the word TOP+1 holds,
  which the garbage collector starts from. Both machines INIT the same eleven: SAVINS, EL, EL1,
  NM, SAVSUB, POINT, LINE, SBPI, INST, PBDM, SYMB (R before each in Forth), and Forth's `RINIT`
  adds more. They are where the program last had its finger: after the house, SAVSUB is the
  sub-picture, INST the last instance, EL and LINE the last element and line, each "above"
  where SAVINS already reached it. A name with nothing yet holds its own empty item. CONFIG
  turns the names off per area (`names: true` in the cartridge).
- Send to Titan keeps the area's PIX stream by name on tiny-titan's `/browser` mount
  (`rings/<program>/<ring>/<name>.pix`), where device 24 will find it; Load from Titan implants
  it back. The server is [below](#a-real-server).

Not yet:
- An editor for the picked word, in the Tree and the 3D view.
- Device 24 mounted in the browser pages, so Forth reads the same Titan files.
- Views rooted at other nodes than the area's roots, and two views side by side.
- Pinning an object rather than a path.
- The SYMELEC drawing layer.

**Editing comes second.** Read-only first. Then edits as ring operations: rename a printname,
insert or delete an element, move a subpicture to another parent. An edit goes into the running
machine through `implant`, or into a file, and shows at once in the RINGS viewer, on the 340 and
in the outline, as one of the many editors of
[ROADMAP §18](ROADMAP.md#18-neopsiber-the-outline-grows-into-psiber). A node dragged out of the
outline becomes a file in any of the formats in the table above, SVG, Logo, YAML or PXID, or goes
to another machine over the link.

### Titan as the gateway between every network

Don, 23 December 2026. Titan is on every network at once, and is the gateway and interface
processor between them: machines reach it by serial line (the Apple ]['s serial card, a
SPARCstation's ttyb) or by TCP on the virtual networks, and the hyperties.org server proxies it to
authenticated connections on the real Internet.

- **An HTTP server for every era.** Titan runs a real web server (SvelteKit in a configuration
  that serves old HTML to old browsers), reads each request's headers to decide which HTML to
  write and which image formats to send, and so is browsable by people from any machine's
  browser, as well as callable by programs.
- **Services registered by machines.** An emulator, or a simulation like Micropolis, registers
  handlers to expose its API: plain HTTP endpoints, the machine link's JSON lines, MCP. Its
  commands (`@hyperties/commands`) are what it registers, so `tool.apply` or `disk.ls` on one
  machine is a call another machine can make.
- **Published down to the oldest machines.** The same services reach a SPARCstation over TCP, or
  an Apple ][ over a hard-wired serial line in a protocol simple enough for AppleSoft or Forth.
- **Every kind of network.** Each network the room emulates connects to Titan, and Titan carries
  traffic between them:
  - TCP/IP on the virtual networks ([VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md));
  - Chaosnet for the PDP-10s and the Lisp machines;
  - ARPANET IMPs ([ARPANET-ZOO.md](ARPANET-ZOO.md), [TINY-ARPA.md](TINY-ARPA.md));
  - serial lines;
  - dial-up modems on a simulated phone system. Dialing a number reaches a modem on another
    machine, or a Titan service that answers the call.

  A program on one network reaches a service on another by Titan's address on its own network.
  For example, a 1980 terminal program dials a number and gets the same city a Snap! script
  reads with `titan://micropolis/`.
- **`titan://` wherever there are URLs.** Programs that understand URLs (Snap!, the pages,
  agents, a guest's browser) name everything by `titan://HOST/PATH`
  ([VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md#one-namespace-titan-for-every-machine-page-hosts-built-guests-proposed-don-23-december-2026)),
  and hyperties.org publishes the same names, authenticated, at `/titan/`
  ([the gateway](VIRTUAL-NETWORK.md#a-gateway-on-hypertiesorg-titan-on-the-web-proposed-don-26-december-2026)).
- **A converter, like C-3PO.** Between protocols, languages and formats: PIXIE rings served in their
  wire format and read off over HTTP on another network; rings to JSON, YAML and XML and back;
  one dialect of events to another (the patchbay).

### Clips between every machine, with their sources kept [designed]

Don, 28 December 2026. Titan holds the room's clipboard. Anything copied on one machine can be
pasted on any other machine, operating system, window system or program, and Titan converts it
on the way.

- **Many forms of one clip.** A clip keeps every form its source can give. For a PIXIE drawing
  that is its rings, the 340 display list its display file draws, SVG and PNG. For an Apple ][
  screen it is the hires picture or the text screen, as PNG and as text. A paste asks for the
  form it can take, and Titan converts from the nearest form it has. The converters are the
  drawing service's ([above](#drawings-converted-for-each-consumer)): PIXIE drawings to SVG and
  to HyperTIES's own drawings ([DOS-HYPERTIES.md](DOS-HYPERTIES.md)), and display lists through
  the phosphor simulator to PNGs or video.
- **Devices export as well as programs.** The Type 340 exports the display list it drew, with
  the annotations that tie each stroke back to the words that drew it. The Apple ]['s video
  exports its hires and text screens. A copy can come from the hardware with no help from the
  program running on it.
- **Where clips go.** The browser's own clipboard; X11 selections on the SPARCstation; NeWS and
  HyperLook's clipboard (the stack editor's Copy and Paste already go through it); Squeak and
  Snap!; the PDP-7 by CALL on device 24; the Apple ][ by its Titan card. A guest takes a paste
  by its own idiom: typed in, as a file, or through the toolkit's selection.
- **A clip remembers where it came from.** Ted Nelson's objection to cut and paste is that the
  pasted copy loses its connection to the original. A Titan clip carries its source as a link:
  the machine, the program, the address or object, the time, and the snapshot it was taken in.
  So a paste can show where it came from and follow it back, and where the receiving side can
  hold a link instead of a copy, the paste is a transclusion
  ([DESIGN.md](DESIGN.md#source-maps-as-transclusion-layers-spans-links)).

### Screens and clips as resources [designed]

Don, 2 January 2027. Any `titan://` service can serve pictures of itself: a snapshot of its screen
now, or a video clip, as resources with parameters, such as
`titan://electropaint/screen.png?clip=0,0,640,480` or
`titan://vitamoo/clip.mp4?from=now&seconds=10&fps=30`. The parameters set the clipping rectangle,
the size, the duration, the frame rate and the format.

A service can also answer with a pointer instead of the bytes: a link to a resource it makes lazily,
on first asking, and then keeps as a static, persistent file, named by what made it. So a script or
a page can ask for "this view of this machine at this moment", get a name for it at once, and the
picture or clip is made when someone first reads it, and stays, like a snapshot in the Machine Room's
shelf ([clips](#clips-between-every-machine-with-their-sources-kept-designed) carry their source the same way).

This maps directly onto the [Model Context Protocol](https://modelcontextprotocol.io/): a Titan tree
is an MCP server. Its resources are MCP resources, named by URI, and a parameterized one like the
screen above is a resource template; its services are MCP tools; and a service that answers with a
pointer to a lazily made resource returns a resource link, which the client reads when it wants the
bytes. So an agent reaches `titan://electropaint/` or `titan://vitamoo/` the same way a Snap! script
or another machine does, through one namespace.

### The hub for every emulator

The seam that carries Wiseman's link can carry other protocols too. tiny-titan becomes the switchboard
for a federation of emulators ([MANIFESTO](MANIFESTO.md#a-federation-of-emulators-after-microm8)):

- **Registration.** Each emulator instance, the cabinet's own or another program's, announces
  itself with a `services` ring: its machine, its operating system, and what it can be asked to
  do.
- **Peers outside the page.** A peer is reached over whatever protocol it supports. For microM8 that is its
  MCP server (stdio or SSE) or its HTTP API. For a FujiNet-style device, its network protocol.
  For another browser, a WebSocket.
- **Translation.** Rings are the hub's own form. A translator per peer turns a ring into the
  peer's language and its reply back into a ring. Generic translators turn rings into JSON, YAML
  and XML and back. The schema is a ring too, so a translator can be written from it.
- **Fairness.** Machines run at their own speeds. Messages queue at the hub, and the PDP-7 polls
  for them with `LSF` as it always has.

### First demo: PIXIE rings to microM8's 3D turtle

1. A Forth word on the PDP-7 builds a ring for a figure: a list of moves and turns, or a PIXIE
   picture's lines.
2. It sends the ring over the link. `BlockletHost` receives it as it receives a drawing today.
3. A turtle translator walks the ring and writes Logo: `PENDOWN`, `FORWARD`, `RIGHT`, and the 3D
   turns microM8's Logo adds.
4. The translator calls microM8's MCP server: `type_text` at its Logo prompt, or
   `write_interpreter_code` for a whole procedure, then `screenshot` to bring the picture back.
5. The result returns to the PDP-7 as a ring: done, or the error microM8 reported.

Nothing in it is new on microM8's side. Its MCP tools already do each step. turtleSpaces has a
remote protocol of its own: its `api` primitive opens a socket on port 1967 that takes Logo, one
worker per connection ([reference](https://turtlespaces.org/reference/environment/#cmd-api)). So
the same translator can send the figure to turtleSpaces instead, through tiny-titan's host side.
Details in [MICROM8.md](MICROM8.md). Ask them first:
[April Ayres-Griffiths](../../characters/april-ayres-griffiths/README.md) and
[Melody Ayres-Griffiths](../../characters/melody-ayres-griffiths/README.md).

## Where things are

| What | Where |
|---|---|
| the module | [`src/plugins/tiny-titan.ts`](src/plugins/tiny-titan.ts) |
| files by name, device 24 | [`src/plugins/titan-files.ts`](src/plugins/titan-files.ts) |
| protocol decode | [`TITAN-LINK-PROTOCOL.md`](reference/TITAN-LINK-PROTOCOL.md) |
| primary source | [`symelec-listing.txt`](../../characters/heinz-lemke/sources/pixie-assembler-listing-1972/symelec-listing.txt), `/LTPIX` at 1701 |
| device + command language | [DESIGN.md](DESIGN.md#tiny-titan) |
| tiny-its, its language and what it manages | [TINY-ITS.md](TINY-ITS.md) |
| the tiny pieces and why they are small | [TINY.md](TINY.md) |
| tests | [`src/cabinet.test.ts`](src/cabinet.test.ts) (echo unit test and the `TITAN` acceptance test), [`src/titan-files.test.ts`](src/titan-files.test.ts) |

↑ [README](README.md) · [DESIGN](DESIGN.md) · [TRACKING](TRACKING.md) · [PORTRAIT](PORTRAIT.md) · [OFF-BY-ONE](OFF-BY-ONE.md)
