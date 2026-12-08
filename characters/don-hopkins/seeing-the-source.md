# Seeing the source

The first time Don saw SimCity, he wanted its source. That want is the
reason the public work has the shape it has, and it is why the work suits a
company that pays an engineer for the judgment he uses on his own code.

The code is open. The history is decades of ports, not a repository made for
an assignment. The purpose is educational: a child, and a model, should be
able to open the hood and change what is inside. The portfolio is
[landing.md](landing.md). The machines are [machine-room.md](machine-room.md).

## OLPC, and Alan Kay

The OLPC project, and Alan Kay personally, are what made him build a SimCity
whose workings a child can see and change. Kay's standing criticism is that
SimCity is compelling and opaque. The computer, in his terms, is a dynamic
medium: a person should be able to read the model, write it, run it, and
modify it. Don's record of that encouragement, and of Micropolis as the
answer, is [OLPC SimCity](../alan-kay/ideas.md) on Kay's page, under the
glass-box heading. The same criticism, written out for the current engine,
is [Collaborative microworlds](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/collaborative-microworld-lineage.md).

The public threads are on Hacker News. Inside Kay's June 2016 AMA, Don wrote
about Sugar, the XO, and the SimCity activity:
[the comment](sources/2016-06-20-hn-kay-ama-olpc-sugar.md), on
[the AMA](https://news.ycombinator.com/item?id=11939851). The June 2024
launch of the web port, including the OLPC and education stretch of that
thread, is harvested in
[micropolis-web-hn-2024](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/micropolis-web-hn-2024.md),
from [the thread](https://news.ycombinator.com/item?id=40693944). The talk
that states the aim in public is the HAR 2009 lightning talk,
[Micropolis: constructionist educational open-source SimCity](https://donhopkins.medium.com/har-2009-lightning-talk-transcript-constructionist-educational-open-source-simcity-by-don-3a9e010bf305).

The design notes that say what the opened city is for:

| Note | What it is |
|---|---|
| [OLPC Sugar notes](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/notes/legacy/OLPC-notes.txt) | Why Micropolis matches Sugar: constructionist learning, multiplayer, a journal, the interface grown with the laptop |
| [Multiplayer ideas](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/notes/MultiPlayerIdeas.txt) | Shared budget, shared map, voting, editors on the zones |
| [Collaborative microworlds](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/collaborative-microworld-lineage.md) | Engelbart, Kay, Papert, and SimCityNet as one line |
| [Multiplayer in the browser](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/multiplayer-browser-lessons.md) | What the old networked games teach the web port |
| [Platform lineage](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/platform-lineage-index.md) | NeWS, X11, OLPC, OpenLaszlo, WebAssembly |
| [How the source came out](open-sourcing-simcity-for-olpc.md) | The 2006 letter that cleared SimCity for OLPC and the GPL |
| [The XO port](olpc-micropolis-python-pygtk.md) | Sugar, then PyGTK, Cairo, and Pango |

## What followed

He met Will Wright, got the source, and ported SimCity to many platforms. He
optimized it, refactored it, and renovated it from platform-dependent C into
platform-independent C++. He built a WebAssembly module with Emscripten and
embind, then a user interface in SvelteKit and WebGPU. How the source came
out of Electronic Arts, for the OLPC laptop, is
[open-sourcing SimCity](open-sourcing-simcity-for-olpc.md). The engine is
[MicropolisCore](https://github.com/SimHacker/MicropolisCore).

## The city as a coprocessor

The city belongs in the machine room as a very high level coprocessor. The
other machines drive it, and it drives them. The wire is still to be made.
The design always included it.

The machine room's interface is Micropolis's interface. Micropolis's views
are machine room views, and a view is a device any machine in the room can
use. The tile engine, the sprite engine, the map overlays, and the direct
manipulation tools are the same kind of device as the Type 340 and the
Apple's text page. A tile engine configured one way draws SimCity's map.
Configured another way it draws some other machine's screen. They converge,
and the conversation is the point of the convergence: each one drives the
others and is driven back. The machine room is the bus, the network, the
backplane, and the container: the convergence, the confluence. Why the room
holds so many machines at once, and the lab that is the reason, is
[why so many machines](machine-room.md#why-so-many-machines). The device
notes already
name a SimCity map, drawn by
Micropolis's tile renderer, as one setting of that engine
([DEVICES.md](../../packages/cabinet/DEVICES.md)).

The simulator is also a processor. Its instructions are the simulation's
phases. Its memory is the city: the map, the census, the budget. The
WebAssembly C++ engine is the oracle, and the Korz rungs are checked against
it, the same way the PDP-7 and the Apple are checked. Don wrote that note on
27 November 2026. Nothing on that rung is built yet. The plan is
[a Micropolis CPU](../../packages/cabinet/ROADMAP.md#17-a-micropolis-cpu).

## Scripting the city from the other machines

The room is being built so a SimCity agent can be a program on one of the
other machines. The monster, the tornado, the cars on the roads, the trains
on the rails, the buildings, and the people themselves, scripted in Forth on
the Apple II or the PDP-7, in Logo on the Apple II, in Maclisp on the PDP-10
under ITS, with MACSYMA reading the census the city just took. One shared
core is what makes that a program rather than a metaphor. The machines that
would run those languages are already in the room, and described in
[the open stack](machine-room.md).

## A seed

[Toward a blend you can push](https://hyperties.org/read/ecg/toward-a-blend-you-can-push/) is one
piece of work a company can train on by itself. It is Tom Ngo's Embedded
Constraint Graphics, from Interval Research in 1996, rewritten in TypeScript
after the patent expired in 2016. Tom wants it used, and written again. The
page is the development in public: each step adds one idea, the drawing is
live, and the file that computes that idea opens beside it. The code is
[packages/ecg](../../packages/ecg/README.md). It is meant as a seed. A person,
or a model, can read it and grow another implementation.

The next piece is practical, and it can be sponsored. Integrate the
[Vitamoo](https://github.com/SimHacker/MicropolisCore/tree/main/packages/vitamoo)
character animation into ECG, then add music, and the result is a dancing
game. The code stays open. The sponsor is credited. The chat that built the
ECG page can go with the code, so the buyer gets the process as well as the
artifact. The offer is [hire-me.md](hire-me.md).

[Portfolio](landing.md) · [Open stack](machine-room.md) · [Leela](leela.md) ·
[Hire me](hire-me.md) · [Career](README.md)
