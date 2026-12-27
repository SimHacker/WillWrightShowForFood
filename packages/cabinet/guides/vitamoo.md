# VitaMoo

VitaMoo plays The Sims' characters in the browser: their skeletons, skins and animations, as The
Sims' own animation system, VitaBoy, played them, on WebGPU or WebGL. It descends from SimShow, the
tool Maxis shipped so players could look at their characters and the animations, and Don Hopkins
wrote it. Here it stages production numbers: crowds of dancing Sims in patterns, in the line of Busby
Berkeley's kaleidoscope numbers, with Dave Tristram's Electropaint as the instrument.

The show here is the page at [micropolisweb.com/vitamoo](https://micropolisweb.com/vitamoo/), its own code mounted in this page.
What the Machine Room adds is its shelf, snapshots of the whole show saved in this browser, the
Screens node, and `titan://vitamoo/` for scripts.

## A first production number

1. **Choose a scene.** Under Playing scene, step with ‹ › to Stadium: 256 Sims in a sunflower spiral.
2. **Change the crowd.** Under Production number, slide People up and down. Fewer hides the newest;
   more brings them back at once.
3. **Change the pattern.** Step Formation with ‹ › (or press G): rings, block, chorus line, wave,
   kaleidoscope, scatter.
4. **Let it move.** Press B, or the ⟲ beside a parameter, and the parameters bounce by themselves.
   Press a parameter's name for its pie: bounce, wrap, smooth, drift, faster, slower, its limits,
   and its graph.
5. **Paint.** Press T for trails.
6. **Dance with the pies.** Press the right button on the stage for its pie, or on a Sim for that
   Sim's: dances to sweep across, size, spin, eyes to look out of, Slide.
7. **Record it.** Under Performance, Record, play with it, Stop, then Play it back.

## Where things are

| To | Do this |
|---|---|
| The stage's pie, a Sim's pie | the right button on the stage, or on a Sim |
| Select some Sims | Shift- or Ctrl-click them, or All, None, Invert, Every 2nd under Person |
| Drive a Sim like a turtle | Y, then the arrows; Shift+↓ moonwalks |
| Look out of a Sim's eyes, follow it | V, F; Esc to come back |
| Scramble suits | H |
| Every key | the Help tab in VitaMoo's sidebar |
| Put the stage on another screen | Screens in this page's outline, or ⧉ at the top right of the stage |

## Two screens

Open the stage on another screen from the Screens node, drag that window to the other display, and
make it full screen (⛶ at its top right). It shows the show alone, with the pie menus on the dancers;
☰ pulls its panels in when you want them. Both windows stay in step: whatever is done in either is
done in the other, so one can be the stage and the other the control room, recording and taking over.

## From a script

`titan://vitamoo/` answers on this page: `/state` for the production now, `/commands` for every
command, and `/do/ID` to run one with the query values as its arguments, such as
`titan://vitamoo/do/vitamoo.setCrowdSize?n=64` or `titan://vitamoo/do/vitamoo.setFormation?id=kaleidoscope`.
[Snap! with VitaMoo](snap-vitamoo.md) scripts the show in blocks, by broadcasts both ways; every command and value is in [../vocabulary/vitamoo.md](../vocabulary/vitamoo.md).

## Read more

- [VitaMoo production numbers](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/vitamoo-production-numbers.md): the design.
- [Panel Library and Electropaint](../../../characters/dave-tristram/sources/panel-library-electropaint/README.md): Dave Tristram's source, where the moving sliders come from.
