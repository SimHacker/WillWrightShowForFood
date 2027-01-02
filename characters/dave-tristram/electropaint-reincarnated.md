---
status: draft
character_id: dave-tristram
public: true
---

# Dave: bringing Electropaint back, exactly as it was

Dave, this is a proposal, and a map of what's grown up around your code since you sent it to me
after Monterey in 1989. Everything here is in a public GitHub repository, and every link goes to it
or to the running site. You can edit any of it, or tell me to take anything down.

## The proposal

Recreate Electropaint exactly as it was, in TypeScript, running in a web browser: the same stream
of triangles, the same bank of sliders that move by themselves, bouncing or wrapping between their
own limits at their own speeds, the same smear. Not a tribute or a remix, but your program, ported
from `ep.c` and the Panel Library line by line, so it looks and behaves the way it did on an Iris.

Your source is already here, from the IGL archive you allowed it into, under the GPL as its headers
say ([Panel Library and Electropaint](sources/panel-library-electropaint/README.md)). So is the
story of how we met and what you did with it after, with Raster Masters
([raster-masters-panel-library.md](raster-masters-panel-library.md)).

## Where it would live

In DemoSpace, the Machine Room's collection of demos: the demoscene, cellular automata machines,
VitaMoo, and Electropaint itself ([catalogs/demospace](../../catalogs/demospace/README.md#electropaint-recreated)).
The Machine Room is the site where old machines and programs run in the browser beside the people
and documents behind them ([hyperties.org/machine](https://hyperties.org/machine/)).

VitaMoo is why this matters to me now. It plays The Sims' characters in the browser, and stages
crowds of dancing Sims in patterns, with your modulated slider as the instrument: every formation
parameter has its lower and upper limits, a speed, and bounce or wrap, and trails that stop erasing
the picture ([the VitaMoo guide](../../packages/cabinet/guides/vitamoo.md),
[production numbers](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/vitamoo-production-numbers.md)).
With Electropaint running beside it, VitaMoo can point straight at what inspired it, and anyone can
play the original.

## Compatible files

The port should read and write Electropaint's own files. The Panel Library's `script.c` records
everything done to a panel and plays it back, which is why the screensaver moved. The notes in the
archive say later SGI versions had a default script that could be dumped and read back as ASCII
text, while this version writes binary ([electropaint.txt](sources/panel-library-electropaint/docs/electropaint.txt)).

So the aim is both: a script recorded on an SGI plays in the browser, and one recorded in the
browser plays on an SGI. And each converts to and from the Machine Room's own journals, the event
streams every machine and app here records, so an Electropaint performance is a journal like any
other ([EVENT-STREAMS.md](../../packages/cabinet/EVENT-STREAMS.md)).

## Questions for you

- Did the Electropaint that shipped in SGI's demos only play its script, or was there a way, an
  Easter egg maybe, to open the control panel and record your own?
- Do you have, or remember, the ASCII script format of the later versions? Any scripts you still
  have would be wonderful to run again.
- Were there versions after the one in the IGL archive, such as the IRIS GT one with its extra
  color panel, or what you ran with Raster Masters, whose source you'd like preserved with it?

## Electropaint as a service

Every program in the Machine Room gets a tree of names under `titan://`, a namespace for its
resources and services that scripts and other programs can read and call
([TINY-TITAN.md](../../packages/cabinet/TINY-TITAN.md), [VIRTUAL-NETWORK.md](../../packages/cabinet/VIRTUAL-NETWORK.md)).
VitaMoo already has `titan://vitamoo/`. Electropaint would get `titan://electropaint/`: each slider's
value, limits, speed and mode; the script to record and play; the picture. Like any Titan service,
it can serve snapshots of its screen and video clips, with parameters for the clipping, size, duration
and frame rate, or a link to one it makes on first asking and then keeps
([screens and clips as resources](../../packages/cabinet/TINY-TITAN.md#screens-and-clips-as-resources-designed)).

That means you could drive the original Electropaint from [Snap!](https://snap.berkeley.edu/) blocks,
Jens Mönig and Brian Harvey's visual programming language, which runs in the Machine Room with its
web blocks reading `titan://` ([SNAP.md](../../packages/cabinet/SNAP.md)). A Snap! script could sweep
the sliders to music, or trade them with VitaMoo's dancers.

## The message bus, and WebRTC

Underneath, one message bus crosses all of it: every command from a pie menu, the keyboard, a phone,
Snap! or an agent is one message, so it can be recorded, played back, and sent to someone else, or
just used to say hello ([CraftSpace's event bus](../../packages/craftspace/README.md#what-the-lineage-teaches-craftspace)).
Between browsers, it goes over WebRTC, meeting through hyperties.org and then talking directly
([VIRTUAL-NETWORK.md](../../packages/cabinet/VIRTUAL-NETWORK.md#the-transport-webrtc-met-through-the-server)).
So two people could play one Electropaint together, from two places.

## What else is new, that you might like

- **Blending performances.** Tom Ngo's Embedded Constraint Graphics, from Interval Research, lets you
  push a picture toward examples you've drawn; I'm using it to blend whole setups of a space, to music,
  and to scrub recorded performances like a DJ scrubs records
  ([BLENDING.md](../../packages/craftspace/BLENDING.md), [BlendSpace](https://hyperties.org/machine/applications/blendspace/)).
- **Sound bites.** Things in any space that play like sound board buttons, overlapping at random speeds and pitches, steered by the
  pointer, sending commands to what's on screen ([SOUNDBOARD.md](../../packages/craftspace/SOUNDBOARD.md)).
- **Trips.** A dozen performances through blended spaces, from a line to every dimension at once, with
  light as an instrument ([TRIPS.md](../../packages/craftspace/TRIPS.md), [LIGHT.md](../../packages/craftspace/LIGHT.md)).
- **Cellular automata machines**, Toffoli and Margolus's CAM-6 among them, planned for DemoSpace
  beside Electropaint ([DemoSpace](../../catalogs/demospace/README.md)).

## A Repo Show

And the Repo Show I've wanted to do with you: reading `ep.c` and the Panel Library together, playing
the recreated Electropaint live, and talking about what a slider that moves by itself does for a
performer ([the invitation](invitation.md), [the show's seed](../../repo-shows/dave-tristram/README.md)).

— Don
