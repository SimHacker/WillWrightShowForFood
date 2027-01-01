---
status: draft
character_id: jason-scott
public: true
---

# The Machine Room for the Archive

*A case from Don Hopkins to Jason Scott, the Internet Archive's software curator: that the
Archive use the Machine Room to bring its emulators together, and HC for HyperCard. Draft, not
sent. [The agenda](talk-agenda.md) · [What it would take](talk-archive.md).*

## The point

An archive should not pick one emulator per machine. No single emulator can serve every purpose
an archive has: historic preservation, showing the software in a museum, exploring it, live
programming, instrumenting and analyzing it, integrating and networking it with everything else.
Each emulator has its own goals and trade-offs.

So the Machine Room runs several for each machine, and you switch to whichever plays what you
want best: the same CPU, the same program, run more than one way. That is the case for the
Archive using it, and the rest of this page is how it works.

## The short version

The Archive already proved that software should play in the browser, one click from the
catalog. The Emularity did that by wrapping emulators other people maintain: MAME, DOSBox, Mini
vMac. Each item runs in one emulator, in its own page, and nothing in the page can talk to it.

The [HyperTIES Machine Room](https://hyperties.org/machine/) takes the same idea one step on.
It wraps the good emulators as they are, lets each machine have several players you can switch
between, and joins them all to one message bus, so machines, pages and tools can watch and drive
each other. Where a wrapped emulator is slow, monolithic or unmaintained, it reimplements the
machine in Korz, a TypeScript emulator framework, and has measured it running old software
many times faster than the real machine.

## Several players for each machine

In the Machine Room a machine is not one emulator. It is a menu of players, each good at
something: accuracy, speed, instrumentation, museum presentation, networking. The Apple ][ runs
on a Korz 6502 and on [microM8](https://paleotronic.com/software/microm8/), which is kept beside
it as the reference. The SPARCstation is checked against MAME's `sun4` running the same disks.
The PDP-7 and PDP-10 follow SIMH.

That is your own division of labor from March 2025, made concrete: MAME keeps to accuracy, and
the collection is served and presented around it. The reference emulator stays in the room, one
menu item away, so anyone can compare.

Switching players keeps your work. The screen angel, the helper that watches each machine, saves
the program where you are, exports its file, imports it into the player you picked, and goes on
from the same place. A SimCity city moves between the C64, NES, Mac and Micropolis versions the
same way, with conversions both ways; a small city goes into a rectangle of a larger one.

## HyperCard: HC, with the real Mac beside it

For HyperCard there is no need to write a new player. Patricia Benedetto, in Paris, has written
[HC](https://github.com/cleobuline/hc), a clean-room HyperCard in C, with Claude, under the MIT
license. It opens Apple's own stack format and runs the scripts as they are: Apple's HyperCard
Help, HyperTalk Reference and Help Extras run with no script changed. Its behavior was measured
against HyperCard 2.4.1 in Basilisk II, one commit per measurement.

[HC-Web](https://hc-web.labynet.fr) is the same engine compiled to WebAssembly, about 850 KB,
with no special headers. XCMDs and XFCNs run as sandboxed WebAssembly; her own 1990 stack, a
cellular-automata lab with its own Forth, runs again unchanged. It is already the Machine Room's
[HyperCard machine](https://hyperties.org/machine/machines/hypercard/), built from a pinned
commit with her credit and license beside it.

The Archive's HyperCard collection runs on Mini vMac today, which means booting a Mac to see a
stack. HC-Web opens the stack directly, in a fraction of a second. The emulated Mac stays in the
menu as the reference for what HC can't run yet, and every difference between the two is a bug
report Patricia has asked for.

## Integrate, then improve

HC is good enough that rewriting it would waste the work. What it needs is to be joined to the
rest of the page. I wrote [Bridge](https://github.com/SimHacker/bridge) for Unity: JSON messages
between C# in WebAssembly and JavaScript, so Unity apps can be driven and extended live from
JavaScript and use any JavaScript library. I'm redesigning it, independent of Unity, as a small
message bus with named channels that both sides publish on and listen to.

On that bus, an XCMD can be JavaScript; a web service's JavaScript library can be wrapped as an
XCMD any stack can call; a stack can talk to another stack, or to a CAM simulator, or to
[Snap!](https://snap.berkeley.edu), which already reads the room's machines as `titan://` URLs.
Micropolis, the open-source SimCity in WebAssembly, goes on the bus first, because I control both
sides; HC follows, offered to Patricia as pull requests.

This is how HyperLook stacks running in the NeWS server talked to clients written in C: SimCity,
the Cellular Automata Machine, the Sound Mixer and the video capture app, sending messages both
ways, and sharing memory so both sides could draw on the same bitmaps
([Ruby and the shared-memory library](../don-hopkins/ruby/README.md)).

Every wrapped emulator can be improved the same way, one hook at a time, without forking it.

## Rewrite what deserves it, in Korz

Some emulators are monolithic, hard to hook, slow in the browser, or no longer maintained. For
those the Machine Room writes the machine again in Korz. A Korz machine is a table of the
instruction set that the same code runs four ways, each checked against the one below on the
same bytes: an interpreter, which is the slow oracle; a resolver; a switch; and a compiler that
turns straight runs of guest code into JavaScript functions V8 optimizes.

The surprise is how little speed a plain TypeScript switch written to suit V8 gives up. It is
already far more than fast enough to run the software.

## Fast enough is plenty

Measured in Node on an Apple M4 Max ([BENCHMARKS.md](../../packages/cabinet/BENCHMARKS.md)):

| Machine, workload | Korz | For comparison |
|---|---|---|
| Apple ][, DOS 3.3 boot | 80× a real Apple (switch) | microM8's WebAssembly build: 2.5× |
| Apple ][, `DEX`/`JMP` loop | 150× (compiler) | microM8: 2.9× |
| Commodore 64, BASIC `10 GOTO 10` | 39× (switch) | vc64web in WebAssembly: 31×, with a cycle-exact 1541 |
| NES, SimCity's city, every frame drawn | 16× a real NES (compiler) | |
| PDP-7, UNIX v0 boot | 189 million instructions a second (compiler) | the real one: about 0.3 million |
| SPARCstation 2, OpenWindows 3, SimCity for HyperLook running | 6× a real SS2 | |
| SPARCstation 2, OpenWindows 3, the desktop idle | 184× a real SS2, the idle loop skipping to the next interrupt | |

The comparisons are not like for like, and the benchmark file says where they differ. The point
survives the caveats: TypeScript that suits the browser's JIT runs these machines with room to
spare. A Korz machine that came out slower than a native emulator would still be fast enough,
and it would give the Archive things a fast black box can't.

## What a hookable machine gives you

- **Live coding.** Every instruction, device and memory cell is reachable from JavaScript while
  the machine runs. The PDP-7's core maps word by word to its source listing and the scanned page.
- **Tangent runs.** A Korz machine copies its whole state in place, so a second machine can run
  a question ahead and be forgotten: what would this road cost, what does that menu lead to,
  what will the city look like in ten years.
- **Measurement.** Profiles of the guest program, not the emulator: where SimCity spends its
  frames, which blocks it compiles, lockstep runs that print the first instruction where two
  players disagree.
- **Upcycling**, microM8's word: the old program, untouched, given what it never had. Little
  Computer People gets buttons, a guide, and a way to carry the little person out to other games.

## Copy protection and license checks

Much of the software worth keeping is locked: code wheels, key disks, license servers, passwords
a vendor read out over the phone for one machine's host ID. The companies that answered those
phones are gone, and without them the software dies even when every byte survives. I've
unlocked it, with Claude's help, and I think it's right to say so plainly.

What the NeWS workstation does today:

- **FrameMaker 2.1.** Frame gave out passwords by phone for a host ID. We read the check out of
  the program and wrote [a generator](../../packages/cabinet/sparcstation/news-workstation/fmpasswd.py)
  for the emulated machine's host ID.
- **Altsys Virtuoso.** Its license server is bypassed by two changed branches, Tenox's patch, with
  the 1993 binary kept beside it.
- **SimCity for HyperLook.** DUX's license daemon and key generator are part of the artifact, and
  the screen angel answers DOS SimCity's Red Sheet question itself, so the disk stays as it
  shipped.
- **Lucid's compilers and Energize.** Installed, but stopped at their FLEXlm license check. Lucid
  went bankrupt in 1994; nobody can sell a key now.

My line: unlocking is good when the vendor is gone or no longer sells or supports the software,
when the original stays untouched beside the working copy, and when every change is written down
where anyone can read it. It is wrong when it takes a sale from someone still selling. The law
has come to a similar place: the Library of Congress's exemptions let libraries and archives get
past access controls to preserve software that is no longer sold or supported, and the Archive
itself asked for the first of them, in 2003. The Machine Room's way of doing it, answering the
check from outside and keeping the patch as data, fits an archive: the artifact is preserved as
it was, and it runs.

## Copy it, train on it

Everything the Machine Room makes and recovers goes in public GitHub repositories and the Archive,
so people copy it from there instead of pounding on my servers, and I want AI models to train on
all of it; that's part of the point. Credit is asked for, not demanded
([COPY-PROTECTION.md](../../packages/cabinet/COPY-PROTECTION.md#copy-this-and-train-on-it)).
Anyone who needs better access can talk to me, or to you.

## What this offers the Archive

The Machine Room is one of several things I'd like to give the Archive and work on with you.
Each of them is free software, in public repositories, built to be reused.

### Come and see it

I would be delighted to visit the Archive's Amsterdam office, show lots of demos, and brainstorm.
If [Brewster Kahle](../brewster-kahle/) is in town, all the better.
Demos land better in a room than in a document.

### PIXIE, the first one done all the way

The best demo of what these tools do is a program brought back with its author.
[Heinz Lemke](../heinz-lemke/) wrote PIXIE at Cambridge with Neil Wiseman and John Hiles in
1969: a light pen drawing system for the PDP-7 with one of the first radial menus. It survived
as one lineprinter listing, 128 pages of PDP-7 assembly printed in February 1972, which Heinz
kept for 54 years and scanned in 2026.

Heinz has been the first guinea pig for these tools, and a generous one. Here is what we did
with his pages ([Restoring PIXIE](../../packages/cabinet/PIXIE-RESTORATION.md),
[the listing](../../packages/cabinet/PIXIE-LISTING.md)):

- **Transcribed.** Language models read all 128 pages into text, one page at a time. Then every
  octal digit, address and opcode was checked mechanically.
- **Assembled.** A new assembler for the Cambridge dialect must reproduce the listing's octal,
  word for word.
- **Running.** A PDP-7 and Type 340 display in the browser run the program unchanged, with the
  mouse or a finger as the light pen and a stand-in for Titan, the university mainframe, at the
  other end of the link ([live](https://hyperties.org/machine/symelec/)).
- **Tied to the paper.** Every word in the running machine's core memory is linked to the
  line of assembly that made it, and every line to its place on Heinz's scanned page. Step the
  machine and the line lights up on the scan.

The documentation is the other half: his thesis transcribed and annotated, the 1969 films, the
manuals, a bug journal, a tutorial, and his own memoirs in
[his room](../heinz-lemke/README.md).

Heinz means to use PIXIE again, instead of PowerPoint, to build models of health care
situations, and it will be shown at
[CARS 2027](https://cars-int.org/about) in Berlin. CARS, the Computer Assisted Radiology and
Surgery congress, is the one Heinz founded in Berlin in 1985, as CAR, and has run ever since. Roy Eagleson's students
at Western University are reimplementing it. This is the kind of thing the Archive's scanned
listings and manuals could all become: a scan, its text, its code and the machine running it,
all linked.

### CraftSpace itself

[CraftSpace](../../packages/craftspace/README.md) is the engine under the catalogs: a collection
laid out as a field of pictures you fly through, with magnets that pull things together by subject,
year, person or kind. It reads a collection's metadata, so an Archive collection could become a
CraftSpace with little more than a YAML file and its pictures.

### Spaces to build together

Each of these is a collection I've started and would like to grow with the Archive:

- **HyperSpace**, HyperCard stacks from the Archive's collection, playable in HC
  ([catalogs/hyperspace](../../catalogs/hyperspace/README.md)).
- **CrackSpace**, crack screens as art and history, with the questions they raise
  ([catalogs/crackspace](../../catalogs/crackspace/README.md)).
- **DemoSpace** and **HackSpace**, the demoscene and programming cultures
  ([demospace](../../catalogs/demospace/README.md), [hackspace](../../catalogs/hackspace/README.md)).
- **BlendSpace**, Tom Ngo's Embedded Constraint Graphics, every chapter with its live demo
  ([catalogs/blendspace](../../catalogs/blendspace/README.md)).

Any other space the Archive would like is welcome too.

### SeminarSpace: Terry Winograd's treasure trove

[Terry Winograd](../terry-winograd/) started Stanford's HCI seminar, CS547, People, Computers, and
Design, in 1990. SeminarSpace holds every one of its talks, more than a thousand, from then to now,
by speaker, topic, year and organization, and by whether each is on YouTube, scanned by Stanford,
or still on tape ([SeminarSpace](https://hyperties.org/machine/applications/seminarspace/)).

The best of it is [Will Wright](../will-wright/)'s talk of April 1996, Interfacing to Microworlds:
postmortems of SimEarth, SimAnt and SimCity 2000, then the first public demo of Dollhouse, which
became The Sims. I was in the audience. I put the video on YouTube from Stanford's archive, corrected
the transcript by hand, and wrote an article around it with frames from the video
([the talk's sources](../will-wright/sources/1996-04-26-winograd-interfacing-to-microworlds/README.md)).

Those are the first rungs of a ladder every important talk can climb
([publishing a talk, all the way](../terry-winograd/media/SEMINAR-PUBLISHING.md)): copies and
attribution, a transcript in sync with the video, a review, frames and slides, layers side by side.
The top rung upcycles the old video into a live simulation: the simulation the speaker is showing
runs beside the video, in step. Pause the talk and the game pauses. Take over at any moment and play
on yourself.

For Will's talk, that means SimEarth, SimAnt and SimCity 2000 running beside the video while he
takes each one apart, on the emulated Macs and PCs they ran on. Dollhouse, the prototype he demoed
at the end, is lost as far as I know. What it became is not: The Sims, and what came after it, such
as [VitaMoo](https://hyperties.org/machine/applications/vitamoo/), which runs The Sims' characters
in the browser, and the content tools for The Sims I'm writing now.

Above all, the Family Album and Simlish. Neither had a name yet in 1996, and neither was built,
but Will described both in that talk, with the thinking behind them, in front of Terry's students.
He had it all in his head already.

And he asked nobody to sign an NDA. He was open and generous with his designs, years before the
game shipped or was anywhere near finished. That is the opposite of the "idea guy" who wants game
developers to sign an NDA before he'll tell them the great idea he wants them to build for him,
for free, in exchange for the promise of equity.

[Shigeru Miyamoto](https://en.wikipedia.org/wiki/Shigeru_Miyamoto) has been generous the same
way, explaining his designs in his keynotes at the Game Developers Conference, though not as long
before release as far as I know. He is wonderful to listen to. In 1999 he talked about designing
from the hands inward, starting with how the player holds the controls
([GDC 1999](https://www.youtube.com/watch?v=a9DlhDRZ0yA)); in 2007, from the face inward, starting
with the expressions of the people playing ([GDC 2007](https://youtu.be/SY3a4dCBQYs?t=12m29s)).
I've written about him often on Hacker News
([for example](https://news.ycombinator.com/item?id=40693944)), and his principles are gathered in
[Designing inward from the player](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/designing-inward-miyamoto-principles.md).
Talks like these deserve the same treatment as Will's.

- **The Family Album.** Players of SimCity tell stories about what happened in their cities, he
  said. I asked from the audience whether they were using it as a medium, a piece of paper to write
  on, and he agreed: the story becomes their way of understanding the simulation
  ([1:16:14](https://www.youtube.com/watch?v=nsxoZXaYJSk&t=4574s)). In The Sims, four years later,
  players took snapshots of their families and wrote captions under them, and on The Sims Exchange
  millions shared those albums as stories the game never scripted.
- **Simlish.** The people's conversation, he said, might have "structural ambiguity, more like
  Peanuts": you hear the adults go "mwa mwa mwa", you can tell if they're mad, and you read into it
  ([1:17:29](https://www.youtube.com/watch?v=nsxoZXaYJSk&t=4649s)). That became Simlish.

I'm designing the album further, as a storymaker: scenes that branch and merge, with the
characters and houses inside them
([Family Album as Storymaker](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/family-album-as-storymaker.md)).
At Stupid Fun Club I built StoryMaker for branching stories, and a Unity3D app that showed Urban
Safari's branching stories as a whole. CraftSpace can do that too, like an adventure map you fly
over, and be the tool for creating, curating, editing, reviewing and commenting on the stories
([STORIES.md](../../packages/craftspace/STORIES.md)).

And there are so many other seminar talks this good. Will's is the first to get the full treatment,
not the last.

### AtkinsonSpace

[Bill Atkinson](../bill-atkinson/) died in 2025. AtkinsonSpace starts with thirty polaroids he took
of the Lisa's screen as he and the team designed it, with his captions in his own hand: the first
scroll bar, menus moving from the bottom of the screen to the top, pull-downs, the dialog box,
SketchPad, QuickDraw ([AtkinsonSpace](https://hyperties.org/machine/applications/lisa-polaroids/),
[POLAROIDS.yml](../bill-atkinson/polaroids/POLAROIDS.yml)).

The polaroids are a start, and there is much more to add. The first is his own HyperCard: the
stacks that came with it, and the important stacks made with it, that you can open and run in the
page beside the pictures. Some of HyperCard's own stacks are already there, with his talks.
After that, MacPaint, QuickDraw, and the rest of his work, each running where it can.

As a tribute, we want to perform his vision inside it. At Carnegie Mellon in 2019 he told how
HyperCard began: a night in 1985 when he saw bodies of knowledge as street lamps, pools of light
separated by darkness, that needed connecting. To the audio of his telling, the space would act it
out with the things that are about that very idea: pools of light, lines between them, the things
slithering from magnet to magnet, and the stacks pouring in
([the score](../bill-atkinson/polaroids/vision/README.md)).

### Tools anyone can use

The point of making these tools reusable is that anyone can space out with their own stuff:
a library, a museum, a fan community, a family with a shoebox of photos. The pipeline that turns
metadata and pictures into a space, the Machine Room's cartridges, and the readers and writers for
old file formats are all meant to be picked up and used without asking me
([FILE-FORMATS.md](../../packages/cabinet/FILE-FORMATS.md)).

## What this asks of the Archive

Very little to start. The Machine Room is static files: JavaScript and WebAssembly in workers,
no server code, no cross-origin isolation. Its packs are plain HTTP, large disks read in ranges.
What it preserves is the cartridge, a directory of media, provenance and checksums that depends
on no emulator, so an item outlives any player.

A first step could be one item: HyperCard stacks from the Archive's collection, played in HC-Web
with Mini vMac beside it, both in one page. Those stacks would be the first of HyperSpace, the Machine Room's
collection of HyperCard stacks ([catalogs/hyperspace](../../catalogs/hyperspace/README.md)). If that works, the rest follows machine by machine.

— Don Hopkins

## Links

- [The Machine Room](https://hyperties.org/machine/)
- [HC on GitHub](https://github.com/cleobuline/hc) and [HC-Web](https://hc-web.labynet.fr)
- [The HyperCard machine's design](../../packages/cabinet/HYPERCARD-PLAYER.md)
- [Korz machines](../../packages/cabinet/KORZ-MACHINES.md) and [benchmarks](../../packages/cabinet/BENCHMARKS.md)
- [Cartridges](../../packages/cabinet/CARTRIDGES.md) and [preservation](../../packages/cabinet/PRESERVATION.md)
- [Snap! in the Machine Room](../../packages/cabinet/SNAP.md)
- [Upcycling Little Computer People](../../packages/cabinet/UPCYCLING-LCP.md)
- [Patricia Benedetto](../patricia-benedetto/)
