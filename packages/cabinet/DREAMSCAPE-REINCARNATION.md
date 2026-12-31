# DreamScape, reincarnated: a TODO

**Status: TODO** (Don, 31 December 2026). Recreate DreamScape, Kaleida Labs' ScriptX design
example of 1995, in full fidelity, as web-native, reusable, skinnable objects you can program while
they run, like Self, HyperLook or Etoys, that plug into each other and into the rest of the Machine
Room. And bring back the butterfly, to show the agency it has.

What DreamScape was, and why it matters: MOOLLM's
[Kaleida ScriptX DreamScape: Ancestral DNA in MOOLLM](https://github.com/SimHacker/moollm/blob/main/designs/kaleida-scriptx-dreamscape.md)
(objects that stick together, users and agents on common ground, the butterfly that hijacked the
talk, wind and ESP, the Netscape bridge, Pavlov's lab) and
[the multimedia Lisp machine](https://github.com/SimHacker/moollm/blob/main/designs/kaleida-scriptx-dreamscape-multimedia-lisp-machine.md);
the Patreon post
[An Interface to Agency, Part 2: DreamScape, 1995](https://www.patreon.com/DonHopkins/posts/interface-to-2-179792751).

## What we have

On Don's machine, in `~/GroundUp/Code/ScriptX` (81 MB, from the ScriptX 1.5 CDs, not in git):

- **DreamScape's source**, `dream/source/`, about 40 ScriptX files: `anim` and `animimp`,
  `track` and `trackimp`, `frame`, `timeline`, `puppet` and `pupimp` (the articulated puppets),
  `throwing` and `navigate` (navigation by throwing your avatar), `rule` and `actcond` (stimulus and
  response), `piemenu`, `painter`, `picklist`, `factory`, `warehous` and `product` (the plug-in
  products), `room`, `ground`, `perp`, `dir2sx` (Director to ScriptX), and the build scripts.
- **The rooms** as title containers: Lobby, Village, Bleeg, Bramp, Fleep, Glip, Glorp, Gnur and
  Snorg (`dream/rooms/*.sxt`), and the products (`dream/products/`).
- **The media**: about 200 BMPs and a dozen Director files, which DreamScape imports into its
  title containers (ScriptX's Bento storage).
- **The documentation**, in HTML, one page per source file (`dream/about/files/`).
- **The other modules**: `cell` (the cellular automata machine, the CAM module), `webserve` (the
  web server and the Netscape side), `gifexp`, the loadable modules (`qtplayer`, `web`, `trans`,
  `rle`, `huffman`, `printing`), and the GOODIES add-ons.
- **The runtime**: the Kaleida Media Player and ScriptX for Windows (`CDs/ScriptX/APPS/KMP.EXE`,
  `SCRIPTX.EXE`) and the Macintosh.

## The modules

What each source file defines, from DreamScape's own documentation (`dream/about/files/*.htm`).
Most come as an interface module and an implementation module.

| File | What it defines | To rebuild as |
|---|---|---|
| `anim`, `animimp` | the Animation interface and its implementation | frame animation for any object |
| `puppet` | PuppetPart, PuppetShape, PuppetLine, AnimationPuppetPartMedia, AnimatedProduct, AnimatedPuppetPart | articulated parts joined at attachment points, snapping together |
| `pupimp` | a Director importer that reads specially formatted "puppets" from a Director score and turns them into data ScriptX can animate | the way the articulated animations come out of the Director files |
| `track`, `trackimp` | the Tracking interface and its implementation | things that follow other things |
| `throwing` | Catcher, CatcherShape, Thrower, ThrowerShape, ThrowerCatcherShape, ThrowerSpace, ThrowerCatcherSpace, Obstacle, Magic, Portal | throwing, catching, obstacles, portals between rooms; meets CraftSpace's physics |
| `navigate` | Navigator | moving between rooms by avatar |
| `rule`, `actcond` | Rule, ActionConductor | stimulus and response, Pavlov's lab; meets MOOLLM's advertisements |
| `perp`, `action` | Perpetrator, PerpetrateAction | who did what to whom: actions with an agent, a person or the butterfly |
| `timeline` | TimeLine | a score that plays actions in time |
| `tool` | Tool, TimelineToolProtocol, DashboardToolProtocol | tools that anyone, user or agent, can wield |
| `piemenu` | PiePopup, PieButton | pie menus (ours already) |
| `painter` | PaintTool, ImageHose, WeeShroom | painting, and the image hose |
| `room`, `ground` | Room, UpdateViewProtocol, OffscreenGround, Ground, ForegroundPuppetShape | rooms, their backgrounds and foregrounds |
| `product`, `factory`, `warehous` | Product, factory utilities, Warehouse | things loaded at runtime and plugged together |
| `frame`, `titlebar`, `picklist` | WindowFrame, WindowButton, WindowFrameTracker, TitleBar, PickList | the windows and their parts |
| `sounds`, `utils` | sound utilities; brushes, unique ids and names | |
| `builder`, `dir2sx`, `!mk*.sx` | DreamBuilder: importing media and building the title containers | the importer that gets everything out |

## The plan

1. **Read it all**, source and documentation, and write down what each part does: a page per
   module, in plain words, the way the Machine Room's other systems are written up.
2. **Run the original**, as the oracle: the Kaleida Media Player on Windows 95 or a classic
   Macintosh in an emulator in the browser, with DreamScape's title containers, so every
   behavior can be checked against the real thing.
3. **Get the media out.** Where the BMPs are already there, use them; where the pictures, sounds
   and animations are only inside the title containers or the Director files, extract them.
   Everything else, rooms, products, frames, attachment points, rules, timelines, as JSON (YAML in
   git), readable and diffable.
4. **Rebuild the parts as reusable objects**, web native, each a general component, not a copy
   of DreamScape's classes:
   - **articulated frame animation with attachment points and snapping**: parts that join at
     their registration points with a click, puppets made of them, and the frames that animate
     them;
   - **tracking**: things that follow other things, the pointer, the avatar, a path;
   - **throwing**: navigation by tossing your avatar, and objects you fling;
   - **rules**: stimulus and response, Pavlov's lab, objects that react to each other;
   - **the timeline**: a score that plays actions in time;
   - **rooms, products and the warehouse**: things loaded at runtime and plugged together;
   - **pie menus**, ours already ([pie menus](https://github.com/SimHacker/MicropolisCore/tree/main/packages/pie));
   - **the web bridge**: DreamScape's Netscape module, now the page itself;
   - **the CAM module**, beside our [CAM6](https://github.com/SimHacker/CAM6).
5. **Make them skinnable and programmable while they run**, like Self, HyperLook and Etoys: flip
   any object into editing, see its parts and its script, change them, and keep going; and make
   them plug into each other and into what's already here: CraftSpace's magnets and physics, the
   screen angels, Snap!, MOOLLM's characters and advertisements.
6. **Bring back the butterfly**: the autonomous agent that shared the world and the verbs with the
   people in it, and took over the 1995 demo. Show what it can do, as an agent with the same
   interface as a person.

## Principles

- Look back for the wisdom, forward for what we want now: full fidelity to what DreamScape did,
  reusable and general in how we rebuild it.
- The original runs beside the new one, so fidelity can be checked, not claimed.
- Metadata and structure in git; media on the server's data volume, as with CraftSpace.
- Credit everyone who made it, in the code, the docs and the running page.
