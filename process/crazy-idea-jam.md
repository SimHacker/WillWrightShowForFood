# Crazy Idea Jam

The rule for everything on this page: AI can propose, and the player decides. Within that rule,
the ideas can be as strange as we like.

This is where the show keeps the ideas most likely to interest Will. Some are serious enough to
spend a decade on. Some started as jokes and turned out to matter. Most are both. Every one is
real, taken from Don's design notes and from the show ideas already in this repository.

Ideas come from everyone: the audience, Will especially, Don, people known for promising more
than a game could deliver, like Peter Molyneux, and you. Anyone can propose an idea; the player
decides what happens.

House rules: be kind, be truthful, and be as strange as you like. Even the strangest idea here
should be something that could run one day.

Machine-readable version: [`crazy-idea-jam.yml`](crazy-idea-jam.yml) · Reading path: [stupid-fun-forward](trails/stupid-fun-forward.md) · The serious long-term plan: [vision-and-ambition.md](vision-and-ambition.md) ([short version](vision-and-ambition.md#vision-and-ambition) · [`long-now-and-later`](vision-and-ambition.md#long-now-and-later) · [YAML version](vision-and-ambition.yml))

---

<a id="the-crown-jewel"></a>
<a id="data-portability-crown-jewel"></a>

## The main goal: data portability

This is the goal Will named at Stanford in 1996, which still hasn't shipped. The project calls it
the crown jewel. Everything else on this page relates to it.

### Data portability between games

Characters, homes, cities and memories moving between games and game worlds. Will said it out
loud in 1996, and nobody has shipped it. Every bridge we build (a tool that reads and writes two
games' save files so something can cross between them) does part of it, which is why the bridges
are worth building.

<a id="character-endosymbiosis"></a>

### Character endosymbiosis

The model for a character that travels between games is endosymbiosis, Lynn Margulis's theory
that cells gained parts such as mitochondria by absorbing other organisms, which kept their own
DNA. The character is the cell. Each game she visits becomes an organelle: a part of her kept in
that game's own format. Her abilities from each game build up side by side. Her soul file (the
file that holds who she is) is the master copy, and each game's running copy of her can be
thrown away and rebuilt.

<a id="identity-threads-through"></a>

### Identity carries across games

Stats cross between worlds too, but what matters most is identity: the same person in very
different forms, with her story connecting the stats. For example, bring a Stardew Valley life
into The Sims as a photo album you put on the shelf, read on the couch and leave out for guests.

---

## The player stays in control

This is the basic rule: a person stays in the middle of every transformation, and the machine
never gets the last word.

<a id="player-in-the-middle"></a>

### Player-in-the-Middle (PITM)

Syncing between games is itself a game, never silent and never automatic. You are the customs
officer at every crossing between games: the AI proposes, and you decide. Examples of deciding
what gets through as a game: Maxwell's demon (the thought experiment in which a being at a door
sorts fast molecules from slow ones), and *Papers, Please*, the game about checking documents at
a border. The checks go both ways, on what comes in and on what goes out.

<a id="import-the-virtue-filter-the-vice"></a>

### Import the virtue, filter the vice

Learn from someone talented but problematic by bringing them in as a filtered persona, an
organelle that holds only the parts of their character you choose: keep the virtues, and keep
the "bullshit and exploitation" shut out. The first test subject: MrBeast's persistence, without
the hype.

<a id="sync-config-is-gameplay"></a>

### Sync-config is gameplay

Turn the dull part, setting up the bridges between games, into small casual games: patches you
build and swap, in the style of Maxis's Widget Workshop (a 1995 game about building
contraptions). The Wedding Album takes a couple through Sims 1, 2, 3 and 4 and back, with each
game's version kept separately as its own organelle.

<a id="interface-to-agency"></a>

### An interface to agency

Anything an agent can do, a person should be able to do through an interface, and no
capability should be reachable only by asking the agent. The agent may bring more attention,
memory and bandwidth; it may not have a different set of verbs. People are agents too, and the
interface shouldn't care who is holding the pen.

The Sims already worked this way: objects advertise what they can do, and the pie menu the
player picks from and the list autonomy scores are the same list, feeding one visible,
cancellable action queue. Programming by demonstration runs both ways: you show the agent, and
the agent shows you. On the PDP-7, tiny-its gives an LLM exactly the commands a person has, and
any of them can be set to wait for a human to approve.

[MOOLLM: An interface to agency](https://github.com/SimHacker/moollm/blob/main/designs/INTERFACE-TO-AGENCY.md) ·
[tiny-its](../packages/cabinet/TINY-ITS.md#an-interface-to-agency-with-the-player-at-the-gate)

---

## Stupid Fun Club ideas

The Stupid Fun Club (SFC) is Will Wright's think tank and studio, where Don worked with him. These are the irreverent ideas. Every one has been prototyped, proposed, or seriously
threatened.

<a id="robo-resurrection"></a>

### RoboResurrection

Bring Slats back. Slats was a robot from SFC's robot work; revive his old control code on air.
Slats calls in with his own face and voice, gets interviewed, gets reprogrammed, and gets
interviewed again, and the difference between the two interviews is the story. Air it on Easter
Sunday, and start a cult around it. "It seemed to be the thing to do at the time."

<a id="phoneloper"></a>

### Phoneloper

Drag diphones around, bend the pitch track, and "phonescope" synthetic speech over a real
voice. Hold the spacebar while dragging the pitch envelope and it sings, which makes it an
accidental granular synthesizer. Don's 2003 SFC expressive-speech toy, written in Python on
Flite.

It wasn't the Slats voice, which used ViaVoice, then SAPI, then Cepstral. The synthesizers
descend from one another in the order Festival, Flite, Cepstral.
[Demo](https://www.youtube.com/watch?v=qy5cqV8ypIs); the source can be released soon.

<a id="rhetoric-organ-semantic-modulator-keyboard"></a>

### The Rhetoric Organ

A chorded keyboard of rhetorical figures (EPIZEUXIS, DIACOPE, POLYSYNDETON, ALLITERATION) with
faders for mood, register and persona, playing a streaming LLM in real time, the way organ stops
change an organ's sound. Chords are combinations of figures: DIACOPE plus EPANALEPSIS is the
DRILL BABY DRILL preset. Velocity is intensity: press hard on ALLITERATION locked to S and you
get Lem's Electronic Bard from *The Cyberiad* (*"Seduced, shaggy Samson snored…"*, where the
translator, Michael Kandel, translated the constraint rather than the words).

It completes the Slats robot-poetry loop by adding the missing instrument on the text side:
speech recognizer, organ console, Phoneloper, distorter, room, and back to the start. Keys are
K-lines (Marvin Minsky's term for a memory that reactivates a set of ideas), and a chord is a
Korz context vector ([Korz′](../characters/david-ungar/korz/design.md)).

Ancestors: the 1939 Bell Labs Voder (its operators chorded speech sounds; we chord meanings),
Brian Eno's Oblique Strategies cards (a deck of K-lines; ours is chorded and continuous), Oulipo,
Alvin Lucier, and the Homeric bards. Invite David Levitt: his thesis was on machine
improvisation in musical styles, and his visual programming language Hookup can connect the
pieces live on stage. [Full write-up](../characters/don-hopkins/rhetoric-organ-semantic-modulator-keyboard.md)

<a id="amsterdam-coffeeshops-app"></a>

### Amsterdam Coffeeshops app

Don's 2009 iPhone app listing every coffeeshop in Amsterdam, written at the Bluebird coffeeshop
on the way home from his day job at TomTom, on his own time. It taught him iPhone and web server
programming before he rejoined SFC. It was never released, and could be revived. A spreadsheet
of every shop drove it. [Demo (ASMR)](https://www.youtube.com/watch?v=nG90XG3STz8)

<a id="bongo-bingo"></a>

### Bongo Bingo

A Foursquare web game using the same coffeeshop database, also built on Don's own time while he
worked at TomTom. You get a bingo card of random shops and cycle across town to check in at
each one, verified by GPS, saying what you tried, which went back into the spreadsheet. It is
the direct ancestor of StoryMaker, Bar Karma and Urban Safari.

<a id="iloci-memory-palace"></a>

### iLoci (Memory Palace)

An iPhone app for the Method of Loci, the memory technique of placing things to remember in
imagined rooms. You drag rooms together until they touch to link or unlink them, which makes it
a pie-menu network editor as well. Don built it on his own time in 2008, mostly at the Bluebird,
and gave a talk about it at Mobile Dev Camp Amsterdam.
[Talk (recorded)](https://www.youtube.com/watch?v=03ddG3jWF98)

With Coffeeshops and Bongo Bingo, it matched what Will was working on at the time (CurrentTV,
storytelling by a community using GPS). Don showed them at an Amsterdam meetup, which Will
missed, then sent him the videos. Will's answer: "I'm leaving EA. Want to work together again?"

<a id="creationtv-storymaker"></a>

### CreationTV → StoryMaker

An iPhone prototype for Will at SFC that became StoryMaker, the branching collaborative
storytelling system behind CurrentTV's [Bar Karma](https://en.wikipedia.org/wiki/Bar_Karma):
the first TV series developed by an online community, voted on and built by its audience, and
broadcast on real television. MediaWiki, Python, Flash, iPad, Facebook and Unity3D. It is the
direct ancestor of the show's ideas of the audience as cast and questions as pull requests.
[Demo](https://www.youtube.com/watch?v=Nb_-J1lv-B8)

<a id="mediagraph"></a>

### MediaGraph

SFC, Unity, July 2015: songs connected by roads. Each song is a pie, with a radius and a
cellular-automata biome. You drag songs together until they touch to
link or unlink them, flick a song to fly to it the way the cannons launch you in Mario games, and
the terrain has level-of-detail rendering.
[YouTube](https://www.youtube.com/watch?v=2KfeHNIXYUc) · [Medium](https://donhopkins.medium.com/mediagraph-demo-a7534add63e5)

<a id="urban-safari-gps-storytelling"></a>

### Urban Safari (GPS storytelling)

The location-based branch of StoryMaker: capture scene cards in the field and follow other
people's paths through a shared graph. Layar augmented reality, a round trip through Facebook
albums, and playtests with Bar Karma's audience.
[2011 demo](https://www.youtube.com/watch?v=Db8KGNoeKHE). In 2026 it comes back, live, with an
eBike layer.

<a id="ebike-safari"></a>

### eBike Safari

Singing while cycling. Voystick is the main way to navigate: vary your pitch along the arc of a
pie menu's slice to move between places and cards, and switch freely between that and plain
spoken commands. Its ancestors: Logo Adventure, DreamScape, MediaFlow (Lisp and QuickTime),
iLoci, MediaGraph and Urban Safari.

<a id="voystick-homomorphic-vocal-joystick"></a>

### Voystick (homomorphic vocal joystick)

Pitch is Y and vowel is X: a channel of vocal gestures underneath speech recognition. It runs
beside ordinary spoken commands, questions and tool selection (SpeechAnalyzer), and the rider
switches between the two or combines them (saying "Invader" while varying the pitch along the
slice). It is Don's best gestural interface, built for Urban Safari's card graphs.
[CMU lecture](https://scs.hosted.panopto.com/Panopto/Pages/Viewer.aspx?id=f0600d9d-282e-4b83-a6f4-a9f2003ad407) · [show](../repo-shows/voystick-pink-trombone/README.md)

<a id="dreamscape-scriptx"></a>

### DreamScape (ScriptX)

An early ancestor of much of this: Don's 1995 WWDC demo for Kaleida. Rooms and objects, icons
you bump together to connect them, and a Netscape bridge that published the live world as web
pages. Its design goal, "link globally, interact locally," runs through much of Don's work since.
It was demonstrated live without crashing, and it is where the phrase "a nurturing environment,
not a killer app" comes from. [WWDC demo](https://www.youtube.com/watch?v=5NytloOy7WM)

<a id="soul-bridge-afterlife"></a>

### Afterlife soul bridge

A two-way record of souls passing between LucasArts' *Afterlife* and The Sims. Heaven and hell
supply souls to other games, and running the bridge is the game.

<a id="hell-is-full-zombie-sims"></a>

### Hell is full → ZombieSims

"Hell is full." Take damned souls out of the ledger by religion, spawn matching waves of zombies
in SimFreaks and SimSlice skins, scale up toward the hordes of *They Are Billions*, then send the
results back to the hell ledger. A comedy segment: interview the suppliers about the zombies as
if they were food. Are they artisanal? Farm-grown? "Soil to spike"?

<a id="yoot-boot-and-seaman"></a>

### Yoot Boot & Seaman

A clean-room successor to Yoot Tower, named together with its designer, Yoot Saito, on air. The working title
is YOOT BOOT, because "boot" is Dutch for "boat". It follows Seaman, Yoot's 1999 creature game:
a creature that remembers you, judges you, and insults you between life lessons. Seaman was ahead
of its time in treating the player as someone worth being rude to.

He designs it with us and we write the code for him: a tower, boat, cruise liner, spaceship,
submarine or anything else. It's also time to bring Seaman back with an LLM. (Yoot Tower itself
is held up by licensing: abstract only, no pressure.)

<a id="cellular-automata-as-drm"></a>

### Cellular automata as DRM

The 1991 free-but-not-free demo: play for five minutes, and if you haven't bought a licence the
cellular automata start up and melt your city. The same rules later became the "Space Inventory"
animations, which are good to watch:
[SimCity Micropolis Tile Sets — Space Inventory Cellular Automata to Jerry Martin's "Chill Resolve"](https://www.youtube.com/watch?v=319i7slXcbI)
and [Micropolis Web Space Inventory Cellular Automata Music 1](https://www.youtube.com/watch?v=BBVyCpmVQew).
You can watch them for hours. The same engine produced the punishment and the animations.

<a id="pie-menus-put-out-fires"></a>

### Pie menus put out fires

Don Norman watched Don play SimCity very fast with pie menus, at Ted Selker's workshop at IBM
Almaden ([video](https://www.youtube.com/watch?v=5GCPQxJttf0)), and called them "a brilliant
solution to the wrong problems": easy to put out the fires, but why were there fires? Don:
*"Linear menus caused the meltdown. But the round menus put the fires out."* Norman: *"Don't you
think a major cause of the meltdown was having a nuclear power plant in the middle of the city?"*
Don: *"The good thing about the pie menus is that they make it really easy to build a city really
fast without thinking about it. Don't laugh! I've been living in Northern Virginia!"* Norman:
*"Isn't the whole point of SimCity how you think?"*

It is a real argument about whether making things easy helps or hurts learning. An answer to
build: [the author's speedrun](../packages/cabinet/microm8/TRANSPARENCY.md#the-authors-run), played
fast, then again slowly with the reasons.

---

## PDP-7 fun list

Things to do with the emulated PDP-7 that PIXIE ran on, now that it has a Forth. (PIXIE is Heinz
Lemke's interactive graphics system from the early 1970s, and a pixie is one of its ring data
structures.) The list covers new languages for it, many machines sharing pixies, and tiny-its to
run them all. The designs are in the cabinet docs:
[DESIGN](../packages/cabinet/DESIGN.md), [TINY-TITAN](../packages/cabinet/TINY-TITAN.md) and
[TINY-ITS](../packages/cabinet/TINY-ITS.md). Background:
[Mitch Bradley's PDP-7 Forth](../packages/cabinet/reference/PDP7-FORTH.md).

<a id="xct-threading-writeup"></a>

### Name Mitch's threading

Mitch's PDP-7 Forth runs every thread cell with one `XCT` instruction. Each cell is a PDP-7
instruction, and its opcode is its type. It may be a new kind of threading. Write it up with
Mitch and check it with Anton Ertl: "XCT threading" for the paper, and "indirectly direct
threading" as the joke name.

<a id="pdp7-lisp"></a>

### A Lisp for the PDP-7

None we know of survives. Deutsch's 1964 PDP-1 Lisp does, but the two machines aren't
compatible. Port it, or build one on Mitch's Forth with PIXIE's ring cells as the heap (NIL is
the `JMS` opcode).

<a id="cheney-on-the-pdp7"></a>

### Cheney on the PDP-7

A continuation-passing Scheme done Henry Baker's way ("Cheney on the M.T.A."): compile to CPS,
let the stack grow, and clear it out with Cheney's copying collector. C. J. Cheney published
that collector from Cambridge in 1970, and Heinz's thesis thanks him for PIXIE's new garbage
collector, so his work is already on this machine.

<a id="many-pdp7s-one-ring-heap"></a>

### Many PDP-7s, one ring heap

Run several PDP-7s side by side and let them share memory holding pixies (PIXIE's ring
structures). A pixie's pointers are plain addresses, so the shared window sits at the same
address in every machine.

The approach is to leave PIXIE unchanged and share the memory where it already keeps its data,
the top of its 8K. PIXIE draws and edits; Forth or Lisp on the other machines read the same
rings live. The emulator does the locking: the other machines run only while PIXIE is in its idle
loop, where nothing is half-built. Our own programs can lock with the PDP-7's `ISZ`.

Details, with addresses: [DESIGN.md](../packages/cabinet/DESIGN.md#the-application-layer-packagespixie-separate-module),
"Sharing PIXIE's own window".

<a id="two-tubes-one-heap"></a>

### Two tubes, one heap

Two round 340 display tubes side by side. PIXIE edits a circuit on the left. On the right, Forth
reads the same rings and draws them however it likes: another zoom, the netlist as a graph, or a
PSIBER view after Don's 1989
[PSIBER Space Deck](https://medium.com/@donhopkins/the-shape-of-psiber-space-october-1989-19e2dfa4d91e),
with rings drawn as rings and the free list getting shorter as the collector sweeps.

It works both ways. Point the light pen at Forth's tube and Forth can edit the ring it hit.
PIXIE's tube catches up when PIXIE recompiles its picture, which the emulator can trigger by
pressing PIXIE's own buttons, the way the demo scripts already do. (We still have to find which
button that is.)

<a id="vm-messages"></a>

### VMs send each other messages

PIXIE already has two inputs, and neither needs a change. One is its teletype: connect another
machine's teletype output to PIXIE's keyboard and it can type PIXIE's commands. The other is the
link to Titan: type `TITAN` to PIXIE and answer as Titan, and you can give PIXIE a whole new
drawing through its 1972 code. That makes tiny-titan a switchboard.

Between our own machines we can add a proper mailbox. A message can be a single pointer into
shared memory rather than a copy. ITS did this with core links, which could interrupt the
receiving job; that's how `:SEND` put a line on your screen. tiny-titan can interrupt the
machines that ask for it, and carry `SEND` and `EVAL`.

<a id="tiny-its"></a>

### tiny-its

A command line for a room full of emulated machines, named after MIT's Incompatible
Timesharing System. It isn't a timesharing system itself: the machines run in parallel, and
tiny-its is how you and your scripts reach all of them over a plain teletype line.

What you do with it:

- Walk and edit pixies. Point and mark as in Emacs; rooms and exits as in a MUD, which is
  MOOLLM's world view with rings in place of directories.
- Debug and control. Every machine is a job, as under ITS's HACTRN: list, boot, stop,
  continue, examine, deposit, assemble, disassemble, dump, load. It can debug itself, like
  PSIBER, from anywhere tiny-titan reaches.
- Manage the room. Map shared memory, set locks, mount devices on running machines, link
  teletypes into pipes. A deployment is a docker-compose file with a command line.
- Script it. A script is a turtle walking a graph, written by hand or recorded by doing it
  once, with Emacs's `SAVE-EXCURSION` to go elsewhere and come back.

It should be easy to learn: TOPS-20's `?` help and completion, by way of Mitch's own
TENEX-style completion in Open Firmware, and the whole thing written in Forth. An LLM can type
at it too, with exactly the commands a person has and no others, and any command can be set to
wait for a human to approve it.

Design: [TINY-ITS.md](../packages/cabinet/TINY-ITS.md) and
[TINY-TITAN.md](../packages/cabinet/TINY-TITAN.md#what-it-could-do).

<a id="unix-on-the-cabinet"></a>

### Unix on the cabinet

The 1969–70 PDP-7 Unix, restored by Warren Toomey and the pdp7-unix team from Norman Wilson's
scans, running next to PIXIE on the same kind of machine. It needs one device we don't have
yet, the RB09 disk, which we can port from SIMH. It brings `as`, `ed`, `roff`, `sh`, `db`, and
B, which compiles to threaded code like Mitch's Forth. Then Unix is one more machine on the
switchboard. [cabinet README, Next](../packages/cabinet/README.md#next)

<a id="display-list-protocol"></a>

### The display list is the protocol

Run any number of PDP-7s on a server and make the browser tab a terminal. The 340's display
list comes down, as the segment rows the emulator already writes, and light pen, teletype and
switch events go up. The light pen stays in the machine, so hits land in machine time while the
tab draws its own pointer. Later, send the 340 its program instead of its output, the way NeWS
sent PostScript. [DESIGN.md](../packages/cabinet/DESIGN.md#local-mode-and-remote-mode)

<a id="teletype-pipes"></a>

### Teletype pipes

Connect one machine's teletype output to another's input: `PIPE FORTH | PIXIE | LOG`. The
emulator holds back the sender until the receiver has read, so nothing is lost and no program
changes. Files can stand in for the paper tape punch and reader, and a person or an LLM can sit
at either end. PDP-7 Unix never had pipes; now its machines do.
[TINY-ITS.md](../packages/cabinet/TINY-ITS.md#teletype-links-and-pipes)

<a id="hilbert-heat-map"></a>

### Memory heat map on a space-filling curve

Count every read and write, then draw all of memory on a Hilbert curve (8K words as two 64×64
squares end to end), so neighbouring addresses stay neighbours on screen. Watch PIXIE's free
list change and its garbage collector sweep.
[DESIGN.md](../packages/cabinet/DESIGN.md#the-application-layer-packagespixie-separate-module)

<a id="pixie-space"></a>

### Pixie space

NeWS had magic dictionaries and Linux has `/proc`. Give each machine a magic segment: memory
the emulator fills with live pixies describing that machine, its devices, locks and symbols.
Read them to look, change them to act, and follow a link to go into another machine. Then build
Linda's tuple space with pixies instead of tuples, so live pixies can move between machines.
[TINY-ITS.md](../packages/cabinet/TINY-ITS.md#magic-segments-and-pixie-space)

<a id="pixie-rings-are-pie-menus"></a>

### Pixie rings are pie menus

A pixie ring (also called a fairy ring) is a ring of mushrooms around a centre, connected
underground by fungus that nobody sees. PIXIE's RSP rings have the same shape, and an RSP ring
drawn around its centre is a pie menu: you are in the middle, the rings that pass through you
are the slices, you flick to go, and every slice is a way back, because rings return to where
they started.

PIXIE's lightbuttons already sat in a ring around the tracking cross in 1972, and PSIBER's
Pseudo-Scientific Visualizer is, in Don's words, a recursive pixie ring projector.

The folklore about pixie rings matches how the menus behave:

- step in and you dance until someone outside pulls you out;
- run round nine times, never ten;
- whoever cleans the ring "an easy death shall dee."

[TINY-ITS.md](../packages/cabinet/TINY-ITS.md#pixie-rings-are-pie-menus)

<a id="apple-ii-in-the-mix"></a>

### An Apple ][ in the mix

Later: a 6502 next to the PDP-7s, run by the same tiny-its. It trades messages and events
rather than rings, since it has 8-bit bytes, and Apple Logo's turtle can race Mitch's.
[cabinet README, Next](../packages/cabinet/README.md#next)

<a id="turtles-all-the-way-up"></a>

### The whole stack of interpreters

The whole stack, each layer an interpreter or compiler for the one above:

- native CPU, itself decoding x86 or ARM into micro-ops;
- JIT, V8 or JavaScriptCore or SpiderMonkey;
- JavaScript;
- TypeScript, which exists only at build time: `tsc` erases it, so it plays the part of
  tiny-titan in the stack;
- PDP-7, the [cabinet](../packages/cabinet/README.md), running SYMELEC and DUEL today;
- Forth, Mitch's, running on SIMH, waiting for a loader in the cabinet;
- Lisp, in Forth, to do;
- RSP, the ring library PIXIE is built on, as Lisp words, to do;
- Type 340 display, a computer of its own, with its own instructions and program counter,
  its vectors drawn on a canvas by a GPU, so the oldest part of the stack is drawn by the newest
  hardware;
- turtle, Logo drawing into pixie rings you can pick up with the light pen, to do.

That's seven program counters stacked, and in the end the JIT turns a PDP-7 `XCT` into x86 or
ARM. A realistic memory budget: 8K words is tight (Forth takes 2.8K, and SYMELEC alone was 5K),
so give the cabinet 16K.

---

## Forward-thinking foundations

The serious ideas. They get less attention, but they change how everything else works.

<a id="github-as-mmorpg-multiverse"></a>

### GitHub as MMORPG multiverse

Branches are parallel universes, pull requests merge timelines, issues are the tavern where
people meet, and every viewer gets a space to play in. Take the word "repo" back from car
repossession: titles like Repo Man, Repo Woman and Repo Bot, quest levels that teach children to
contribute through pull requests in GitHub's web editor, and badges awarded by GitHub Actions.

<a id="self-times-moollm"></a>

### Self × MOOLLM

Prototype-based objects for the LLM era: directories as prototypes, the Stage Magic Principle
as the semantic pyramid, Idea Scavenging as persistent characters. Built live with David Ungar,
co-creator of the Self language; programming by hand, carefully, set against deliberate use of
AI.

<a id="simulator-effect"></a>

### The Simulator Effect

Games run on two computers: the simple one on the desk and the much more complex one in the
player's head. The method is to move as much of the simulation as possible into the player's
imagination. Rule of thumb: never simulate more than one layer below what the player can see.

<a id="full-nutrient-cycle"></a>

### Full nutrient cycle

Land, seed, crop, food, body, mind, shit, land. As people who build cellular automata, we cover
the whole loop. In this cycle, donations are the water and tokens are the fertilizer. A
nurturing environment, not a killer app: Don (credited in The Sims as its User Interface Flower
Child) wants to nurture, and the buyout extracts.

<a id="educational-data-literacy"></a>

### Educational data & GitHub literacy

Make the simulation export its internal data. Prof. Upmanu Lall at Columbia wanted SimCity to
produce spreadsheets, so students from any department could learn science through a game they
relate to. The modern version streams Micropolis and Yoot Tower telemetry into d3 and Grafana.
Don's OPTIMUS proposal of about 2002 only became possible after SimCity was released as open
source.

GitHub literacy is central to all of this: working together on GitHub is an essential skill for
children and adults, and it applies to everything.

<a id="scriptable-simulators"></a>

### Scriptable simulators

Push the user interface out of the engine and let players reprogram the rest. Emscripten and
embind let you subclass the C++ engine in JavaScript, with zones, agents and robots as plug-ins.
Put Snap! or Blockly on top so children can live-code the simulation. PacBot follows the roads
eating traffic, and the Church of Pacmania worships and feeds it. It carries on the visual
programming of SimAntics, The Sims' behavior language, and makes it easy.

<a id="towers-in-micropolis"></a>

### Towers in Micropolis

Put several Yoot Towers inside your Micropolis city. They come from the same Maxis era and use
the same WASM, embind and SvelteKit stack, so a tower becomes a building in a city. It is a
visible example of data portability.

<a id="engelbart-keyset-3d-replica"></a>

### Engelbart keyset, available to everyone

3D-scan an original Engelbart mouse and five-key chord keyset, and publish a free printable
model. It could range from a plastic toy that rolls and clicks up to a working Bluetooth
replica with real wheels and the right weight, for any Mac or PC. The Computer History
Museum's shop sells kits and assembled sets; the files stay free forever. Preserving it by
making many copies puts a tool built to augment human intellect back in everyone's hands.
(Preservation framing only.)

---

## How an idea graduates

An idea leaves this page when it becomes something that runs: a [show seed](../repo-shows/README.md),
a [schema](../schemas/README.md), a [skill](../skills/README.md) added to the skills collection,
or a [trail node](cross-links.yml). Until then it stays here.
