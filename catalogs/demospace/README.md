# DemoSpace

*A plan, by Don Hopkins, 1 January 2027. Nothing here is built yet beyond VitaMoo.*

DemoSpace is the CraftSpace collection for demos: the demoscene's, and demos as performances,
live graphics and music played by a person, recorded, and played back. It sits beside
[CrackSpace](../crackspace/README.md), since many crackers became demoscene artists, and beside
the Machine Room, whose machines the demos run on.

What holds it together is recording and playback. A performance in DemoSpace is not a video: it
is a journal of what the performer did, played back into the program itself, so you can watch it,
pause it, rewind it, take over at any moment and play on, add notes, and link to a moment from a
page.

## VitaMoo, the first demo

[VitaMoo](../../packages/cabinet/guides/vitamoo.md), The Sims' characters dancing in the browser,
seeds DemoSpace: crowds of up to a thousand dancers in formations whose parameters bounce by
themselves, as Electropaint's sliders did, sequences of dances, trails, pie menus on everything.
It is Don's own demo, and the first to be recorded and played back as a performance.

## Don's recorded demos

Don has recorded demos on YouTube going back decades: cellular automata and video feedback, pie
menus in NeWS, X10, X11, ActiveX, JavaScript and Unity, the PSIBER Space Deck and HyperLook,
HyperTIES, SimCity on X11 and Micropolis on the web, The Sims and its tools, Stupid Fun Club's
prototypes, Kaleida's ScriptX, PIXIE on the PDP-7, and VitaMoo dancing to the Infinite Jukebox.
[VIDEOS.yml](VIDEOS.yml) lists 76 of them by subject, from
[his channel](https://www.youtube.com/channel/UC80vTE40X0QlNJLxyJawmjA), to become DemoSpace's
things: each with its thumbnail, opening in YouTube's player, and, where the machine runs here,
beside the machine itself.

## Electropaint, recreated

[Dave Tristram](../../characters/dave-tristram/)'s Electropaint, the Silicon Graphics demo he
built with his Panel Library at NASA Ames, draws a stream of triangles whose motion is set by a
bank of sliders, and each slider can move by itself, bouncing or wrapping between its own limits
at its own speed. Its source is here, under the GPL
([Panel Library and Electropaint](../../characters/dave-tristram/sources/panel-library-electropaint/README.md)).

The plan is to recreate the original, authentic Electropaint in TypeScript:

- the same picture, and the same bouncing sliders, from `animateslider` in `ep.c`, the
  multisliders and slideroids of the Panel Library;
- recording and playback, as the Panel Library's `script.c` recorded everything done to a panel,
  which is why Electropaint's screensaver moved;
- compatible with classic Electropaint event journals: a script recorded on an SGI in 1990 plays
  in the browser, and one recorded in the browser plays in the original;
- import and export between those scripts and the Machine Room's own journal format, the event
  streams every machine and app records ([EVENT-STREAMS.md](../../packages/cabinet/EVENT-STREAMS.md),
  [PLAYING-TOGETHER.md](../../packages/cabinet/PLAYING-TOGETHER.md)), so an Electropaint
  performance is a journal like any other.

## Cellular automata machines, plural

The CAMs live in DemoSpace too, because a running cellular automaton is a performance: rules,
patterns and a hand on the controls. Several machines, side by side, trading rules:

- Don's [CAM6](https://github.com/SimHacker/CAM6) in JavaScript, and its ancestor, the CAM-6 for
  HyperLook on the emulated SPARCstation, with its Lava Lamp;
- [Patricia Benedetto](../../characters/patricia-benedetto/)'s MAC•CAM Workshop (1990), in HC-Web,
  with its own Forth;
- Rudy Rucker and John Walker's [CelLab](https://www.fourmilab.ch/cellab/), from the book's rules
  to the PC;
- the Korz machines' own CAM, modular, built from the book a chapter at a time, as
  [Norman Margolus](../../characters/norman-margolus/) gave Don permission to do.

Two kinds, both wanted:

- **Single rules, standing alone**: Brian's Brain, Life, a lattice gas, each its own small page
  that runs one rule well, to link to, embed and play.
- **General, programmable CA synthesizers**: the whole machine, any rule, any neighborhood, rules
  written in Forth or JavaScript or built from parts, planes wired together, as an instrument.

Each records its performances the same way: the rule, the starting pattern, and every change the
performer made, as a journal that plays back into any machine that runs the rule.

### CelLab, preserved and reborn

John Walker and [Rudy Rucker](../../characters/rudy-rucker/)'s Cellular Automata Laboratory, CA
Lab (Autodesk, 1989), now free as [CelLab](https://www.fourmilab.ch/cellab/), brought the CAM-6's
rules to the PC. Two things to do with it:

- **Preserve it**: the original, running in the Machine Room's PC emulators, with its manual
  beside it (a copy is kept in [characters/rudy-rucker/sources](../../characters/rudy-rucker/sources/README.md)).
- **Recreate it** from its manuals, which are online and thorough: the ultimate clean-room
  reimplementation of the great CA labs, CelLab, the CAM-6 and its Forth, MAC•CAM, in TypeScript,
  on the Machine Room's modules and pie menus. One lab that runs every rule from all of them.

## The demoscene

Demos from the scene, on the machines the Machine Room emulates (the C64, the Apple ][, the PC,
and the Amiga when it comes), each with the demo running, its group and its people, and where it
was shown. Crackers, groups, parties, machines and years are the magnets, as in CrackSpace, and
the two collections link to each other where the same people made both.

## Steps

1. The DemoSpace collection in CraftSpace, starting with VitaMoo and the CAMs.
2. VitaMoo's performances recorded as journals, played back, and taken over.
3. Electropaint in TypeScript: the picture and the sliders first, then `script.c`'s journals read
   and written, then import and export to the Machine Room's journals.
4. The CAMs side by side, each recording its performances; single-rule pages, and the general
   synthesizer.
5. CelLab running in a PC emulator, then reimplemented from its manuals in TypeScript.
6. The first scene demos, on the C64.
