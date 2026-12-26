# HyperLook in the machine room

The machine room is the Cabinet in Don's
[WillWrightShowForFood](https://github.com/SimHacker/WillWrightShowForFood) repository
(`packages/cabinet/`): emulators written in TypeScript for V8, checked in lockstep against
reference emulators, running at https://hyperties.org/cabinet/. The SPARCstation emulator is
planned there, not here: [SPARCSTATION.md](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/cabinet/SPARCSTATION.md)
(a SPARCstation 2, SunOS 4.1.3 and OpenWindows, one CPU, the GX and simpler frame buffers, the
LANCE Ethernet). Nothing of it is built yet. This page is what HyperLook and SimCity use it for.

## Three CPUs

The SPARCstation is one machine room CPU. Noticias and Micropolis are two more: each gets a
wrapper with `step()`, its state shown as memory and nodes, and the Cabinet's run, stop, single
step, trace and recording. The SPARCstation runs the originals, Noticias runs NeWS (one step is
one object off a process's execution stack), and Micropolis runs the city (one step is one phase
of the simulation; the Cabinet's ROADMAP §17). SimCity's front end on Noticias and its simulator
on Micropolis talk over the Cabinet's bus and share canvases through core links. See
[VISION.md](VISION.md#three-cpus-in-the-machine-room).

## The originals, running

On the emulated SPARCstation, with this repository's files on its disk:

- **SunOS 4.1.3 with OpenWindows 3.0** and `xnews`: HyperLook 1.5 runtime, SimCity with the
  real `sim` binary, HyperNeWS 1.4 on OpenWindows 2.0.
- **NeWS 1.1**, for GoodNeWS 1.2. Server binaries for SPARC and the server source are at
  https://donhopkins.com/home/code/NeWS/, and Davide's `NeWS_1.1` repository has the
  distribution.
- **PdB 2.1.1's sun4 binaries**, as the oracle for a TypeScript PdB.

## NeWS clients, served by Noticias

The emulated machine's clients can also talk to Noticias instead of `xnews`:

```
 emulated SPARCstation                      host side, same worker
 ┌───────────────────────────────┐        ┌───────────────────────────┐
 │ SunOS 4.1.3                   │        │ small TCP/IP stack        │
 │   sim, psh, hnterm, pdb ...   │  LANCE │   one virtual host        │
 │   NEWSSERVER -> virtual host  │ ─────► │   NeWS port -> Noticias   │
 │   (or xnews here, the oracle) │ frames │                           │
 └───────────────────────────────┘        └───────────────────────────┘
```

A small TCP/IP stack on the host side answers for one virtual host and hands each connection on
the NeWS port to Noticias as a byte stream. It stays in the emulator's worker, so a session is
deterministic and can be recorded and replayed.

**Oracles.** The emulator sees every byte between client and server. Record a session against
`xnews` (or NeWS 1.1): the client's bytes, the server's replies, the input events with their
times. Replay the client's bytes and the events into Noticias. Compare the replies exactly, the
PostScript state (stacks, matrices, paths, canvas geometry) exactly or within a stated
tolerance, and the pixels with Noticias drawing unantialiased at the same depth. Each recording
becomes a test in Noticias with the original's results as the expected values. The emulator
runs one CPU, so replays repeat exactly and a mismatch can be stepped through on both sides.

## A port into SimCity's client

Don, 16 December 2026: a port where a connection gets `sim`'s userdict on its dictionary stack,
can command the simulator as the stacks do, and can message the stacks. Not built. The
mechanism is in `funtime/HyperLook/src/HyperLook/client.ps`:

- `ClientDict` is keyed by each client's connection file; the value is `[program pid tag]`, the
  Unix pid. A stack's `/ObjectParent` is its client's file, so `MyClient` is that file.
- `ConnectClient` runs in the client's own process (it stores `currentfile`).
- `TellClient` (`file proc`) runs `proc` with `PrintDict`, under `ClientIOMon`, after
  `tagprint`ing the client's tag on the file, then flushes. Any process can call it.
  `clientmessage` writes type 10, the method name, the arguments as an array, and the target
  object; that is what `ClientSend` (`MyClient Send`) arrives as in `sim`, for example
  `NIL /ResumeSim ClientSend` in `SimCity.script`.
- `SimCitySim.class` is only the `Sim` object, which keeps the editor and map views and promotes
  itself into them as `/Sim`.

The plan, made in `funtime/` and built with `tools/funtime.py build`. HyperLook is changed in
its PostScript source, which loads as plain PostScript; nothing is patched or encoded again.

Don's design, 16 December 2026: the client's own connection starts the listener.

1. `ConnectClient` runs in the client's process with `currentfile` being the client's file.
   For a program with a port (by program name: `sim`, and no others yet), it pushes
   `currentfile` and `fork`s the listener. `fork` copies the operand and dictionary stacks, so
   the listener starts in the client's context with no saved dictionary stack. It defines
   `SimFile` from the operand stack first: inside the fork `currentfile` is not the client's
   file any more.
2. The listener: `(%socketlPORT) (r) file`, then `acceptconnection` in a loop, forking a
   process per caller (each inherits the same context and `SimFile`). The caller's process
   makes the socket its `currentfile` (`cvx exec` of it, or `executive` reading it), so output
   goes back to the caller. The loop ends when `SimFile status` is false.
3. `DisconnectClient` runs in the client's process too; it `killprocess`es the listener, kept by
   connection file beside `ClientDict`.
4. Writing to `sim` needs no new word. `[args] /Method SimFile Send` takes `SENDDICT`'s
   `filetype` case into `clientmessage` and `TellClient`, under `ClientIOMon`, so it never
   interleaves with HyperLook's own writes. With a file as target, `clientmessage` sends
   `Sender` as the target, null from an executive. Where `sim` needs the target, send to the
   stack: `[14] /SetWandState /SimCityEditor Send` falls through `deliverparent` to the same
   file with the stack as target.
5. In a caller's process `currentfile` is the caller, so `PrintClient`, `clienterror` and
   `DisconnectClient` aim at the caller. Words meant for `sim` name `SimFile`.

`ConnectClient` lives in `ClientUtil` in the `HyperLook` class in `shareddict`, so it can be
tried live before the source changes: a `psh` redefines it after `hyperlook &` and before
`simcity &`.

Messages to the stacks work today without the port. A `psh` connection has only `systemdict`
and `userdict`; `Send` needs `HyperLook` from `shareddict` and `?get` from OW3's `NeWS` package:
`/NeWS 3 0 findpackage beginpackage shareddict /HyperLook get begin ... end endpackage`. A
message a stack does not define goes on to its client, `sim`. No part of that path reads
`currentfile`: `deliverparent` takes the file from the stack's `/ObjectParent`, and
`clientmessage` and `TellClient` take it as an argument. From any process, the stack's file
reaches `sim`.

What does depend on the caller is the process. `Send` runs the method in the sender's process
with the target's context. A `psh` process lacks the toolkit, so `NIL /Show /SimCityEditor
Send` from one fails in `MapCanvas` with `/undefined ClassEventMgr` (16 December 2026, traced
by the `PostScriptError` stack). `Showing?` is already true by then, so every later `Show`,
`StartScenario`'s included, only brings the stack to the front, and the editor stays hidden
until `Showing?` is put back to false.

`PostSend` (`[args] /Message target`, in `funtime/HyperLook/src/HyperLook/class.ps` beside
`Send`) runs the `Send` where the target's own events run. Every mapped HyperLook canvas has a
TNT event manager (`MapCanvas`), and TNT's `/callmanager` delivers a procedure to it as a
`DoItEvent`. `PostManager` picks the manager: the stack's own; for a stack not showing, a
showing stack of the same client, because an event manager keeps the `userdict` of the process
that made it and the toolkit needs the client's (the `system` stack's manager fails in the
window menu's `ClientDict /Center get`); else the `system` stack's. It returns at once. Tried
live, loaded into the running `HyperLook` class from `psh`: Dullsville by posting the
`DullsvilleScenario` button's `Action`, speed, panning and keys.

A press on an object as the input queue would deliver it also works: a `PointButton` down and
up with `/Canvas` the stack canvas, at the middle of the object's `Path` (`NIL /SetCanvas obj
Send NIL /Path obj Send pathbbox`, then `sendevent` from that canvas). That is how
`/SimCityMap /DullsvilleScenario FindObject` was pressed. The editor's tools and pie menus read
`currentcursorlocation`, the real pointer, so for them the pointer is moved first:
`x y setcursorlocation`, then the event, sent from the same canvas with no `/Canvas`. Two
catches. `transform` gives a canvas's own coordinates, not the screen's, so a point is kept as
a canvas and x y in its default coordinates and the warp and the event are done with that
canvas current. And the tracker (`track.ps` `TrackMotion`) drops a `MouseDragged` whose
`/TimeStamp` is more than half a second old; `createevent` leaves it unset, so every synthetic
event gets `/TimeStamp currenttime`. Without it a road tool press and release lay one tile at
each end and nothing between.

`machine-room/drive.ps` is that, as words: `down`, `up`, `drag`, `click` on a point; `objcenter`
(an object's middle); `tile` (a map tile's middle, through the view's own `TileTransform`); `pie`
(a list of angles through the tool pie, marked ahead); `menuitem`; `line` and `place` (the
current tool, tile to tile); `say` (a line in the editor's `MessageField`, above the view: `[(text)]
/SetValue`, about 45 characters show); `keys`. `machine-room/simcity-demo.ps` plays the demo with
them from the scenario chooser: Dullsville, FUND, a coal plant from Build/Power, a road rim and
four slices with the road tool, then earthquake, monster, tornado and flood from the Disasters
menu. Run as `cat postsend.ps drive.ps simcity-demo.ps | psh` inside the HyperLook prelude above.
Its sleeps are guest time: the headless emulator skips idle time, so the guest clock runs about
four times faster than the wall clock there and the demo takes about 20 seconds.
`machine-room/simcity-demo.png` is the editor after the roads, as the earthquake hits.

Messages, from `SimCity.script`, `SimCityEditor.script` and `SimCityEditorView.class`:

- `[1] /StartScenario /SimCity` (1 to 8: Dullsville, San Francisco, Hamburg, Bern, Tokyo,
  Detroit, Boston, Rio). It sets speed 3, where Dullsville's 30 years end in impeachment in
  about a minute and a half on the emulator.
- To `/SimCityEditor`: `[n] /SetSpeed` (0 paused), `[n] /DoSetWandState` (sets the palette
  too; 0 query, 1 dozer, 2 road, 3 wire, 4 rail, 5 park, 6 res, 7 com, 8 ind, 9 police, 10
  fire, 11 stadium, 12 coal power, 13 seaport, 14 airport), `[x y] /PanTo` (map pixels, y up:
  tile x, y centred is 16x+8, 16(100-y)-8), `NIL /PanStop`, `[code] /KeyDown`, `/KeyUp`, and
  `NIL /MakeMonster`, `/MakeFire`, `/MakeFlood`, `/MakeAirCrash`, `/MakeTornado`,
  `/MakeEarthquake`, `/MakeMeltdown`.
- Drawing, in tiles, screen-free: the view's `TileTransform` turns the pointer into tiles and
  sends `[x y] /ToolMoveTo` (press), `[x y] /ToolDragTo` (each move) and `NIL /ToolStop`
  (release) to the editor stack, on to `sim`. Any tile works, on screen or not. `sim` fills in
  the line between points, so one press and one release draw a whole road, corners filled on
  diagonals.

With the real mouse (`mx play`, 16 December 2026): the tool pie is on `PieMenuTarget`, a
transparent `SimTNTPieCanvas` over the editor view. The right button pops it after about a
second and a half; marking ahead (press, move, release) selects without waiting. The top pie
runs clockwise from the top: (Zone), Road, Rail, Query, (Build), Park, Wire, Dozer. Releasing
on (Build) opens its pie where the pointer is, starting east and going clockwise: Power,
Airport, Seaport, Stadium, Police, Fire. Each new item under the pointer sends `MakeSound` for
its spoken label; the Audio stack was not running, so nothing played. The Disasters menu pops
with the right button on its title: Monster, Fire, Flood, Air Crash, Tornado, Earthquake,
Meltdown, 20 pixels apart; the first is 46 pixels below the title's middle. The funds cheat is
"FUND" in capitals (`[70 85 78 68]` as `KeyDown`/`KeyUp`), $10,000 each time; there is no
`SetFunds` message. The funds field only updates while the simulation runs.

Summarized in WWSFF's `packages/cabinet/VIRTUAL-NETWORK.md`, "A port into HyperLook SimCity".

## SimCity's shared canvases, across machines

`sim` makes a file in `$SIMCITY_MEM` (default `/tmp`), named
`/tmp/%s-%d.%x@%s-%dx%dx%d`, maps it, and asks the server for a canvas with `/SharedFile` naming
that path and `/RowBytes`. The server maps the same file and shows its pixels. After drawing,
`sim` sends the rectangle it changed: `x y w h /update`. On real hardware both had to be on one
machine.

The Cabinet's design for memory shared between machines,
[CORE-LINKS.md](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/cabinet/CORE-LINKS.md)
on [MAPPING.md](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/cabinet/MAPPING.md)
(after MIT-AI's Rubin 10/11 interface), joins a range in one memory domain to a range in another,
with a mode, a codec and a trigger. A shared canvas is one link:

| Part | For a SimCity canvas |
|---|---|
| from | `sim`'s address space in the emulated SunOS: its MMU context, the address `mmap` returned, the file's length |
| to | the Noticias canvas's raster |
| rendezvous | the `/SharedFile` path. The emulator watches `sim`'s `open` and `mmap` system calls; when the canvas request arrives with the path, Noticias asks for the link under that path |
| codec | byte order (SPARC bytes in the emulator's words), `RowBytes` as the stride, 8-bit indexes to colors through the color cube |
| mode | shared: reads go through the client's page map to the guest's memory |
| trigger | `/update`: Noticias redraws that rectangle from the link |

Where the two ends run decides the protocol. In one worker, a write is visible on the next
cycle. Across workers, tabs or hosts, the dirty rows of each `/update` rectangle travel with it,
stamped with the machine's cycle. And with two emulated SPARCstations, `sim` on one and `xnews`
on the other, the link joins both mappings of "the same" file, which the real systems could
never do.

↑ [README](README.md)

## Copy from Type 340 Display (planned)

Don, 26 December 2026: a "Copy from Type 340 Display" button that talks to Titan and grabs the
(default) Type 340 display's vector graphics as a green HyperLook drawing; color instructions
added to the 340, to go with the color light pens, so it can make color drawings that copy in
color to HyperLook. It waits on a SPARCstation and a PDP-7 running in the same room. They need not
be in the same browser or on the same computer: the room's network reaches every machine in it,
wherever it runs, so this is copy and paste between machines in different places.

**What the 340 already has.** The Type 340 in the cabinet (`packages/cabinet/src/plugins/type340.ts`)
does not draw pixels: it emits segments, each stroke with its kind (point, vector, increment,
character), its ends in the 340's 1024 by 1024 grid, its intensity, and where it came from (the
display file address and the cycle that drew it). That log already feeds the canvas, SVG, the
YAML capture, video and the light pen, so a drawing is one more consumer.

**The parts:**

1. **The PDP-7 serves its display.** The PDP-7's page answers `titan://pdp7/340/drawing.draw`
   (with `serveTitan`, as Micropolis and VitaMoo do), and `.svg` and `.yml` beside it: the
   segments of the last whole frame, as a HyperDraw drawing. With several 340s in the room it is
   `titan://pdp7/N/340/...`, and the default is the lowest-numbered.
2. **Guests reach names in the room.** A program on the guest asks `http://titan/` for another
   machine's name, and Titan passes the request across the room's network to whichever page
   serves that name, in this browser or another one anywhere in the room, and returns the reply
   (VIRTUAL-NETWORK.md, "Guests"). This is the one piece of plumbing not built yet: Titan's web
   runs in the SPARCstation's worker, and the page hosts on the page.
3. **The drawing.** One HyperDraw group of the segments, in the format `loaddraw.ps` reads
   (`BeginDrawing`, objects, `ME`, `EndDrawing`). A vector is a line, whose matrix puts it at
   its first end and whose size is its run:
   `MX x0 y0 dx dy true 0 1 0 false Wh w 0 LI` (stroke on, green, no fill, width w, no arrow).
   A point is a short line or a small oval. The 340's y runs up, as PostScript's does, so no
   flip is needed; the drawing is 1024 by 1024 and HyperLook scales it as any other. Intensity
   (0 to 7) becomes the green's brightness and the line's width, so the picture reads as the
   phosphor did. Characters become their strokes, as the 340 drew them.
4. **The button.** "Copy from Type 340 Display" in HyperDraw's Edit menu and as a button in the
   Warehouse. Its script opens a NeWS socket to Titan's web (`(%socketc...)` file), sends the
   GET, reads the reply, runs the drawing through the loader, and puts the group on HyperLook's
   clipboard, so Paste puts it into any drawing, button or stack.
5. **Color.** New 340 instructions to set the beam's color, an extension the real 340 never had,
   marked as the cabinet's own (as DTG, the display tag, is for the 347), alongside the light
   pens' colors (`plugins/lightpen.ts`, `PEN_COLORS`). Each segment then carries its color, the
   drawing gives each line its own stroke color, and a color picture copies to HyperLook in
   color. A display file without them is green, as the phosphor was.

**PIXIE drawings too.** Don: SYMELEC can upload PIXIE drawings to Titan, and the Sun can
download them as HyperLook drawings. Titan's drawing service, planned in the cabinet's
[TINY-TITAN.md](../../../TINY-TITAN.md#drawings-converted-for-each-consumer), already takes both levels: the
340's display list (Send display list to Titan) and SYMELEC's rings as the link sends them (Send
PIXIE drawing to Titan, or SYMELEC's own TITAN command), and converts either for whoever asks.
HyperDraw is one more conversion: the rings' geometry, by way of the display file SYMELEC's
down-compiler builds from them, becomes the same lines and points. The button's menu then offers
the 340's screen now, and the drawings saved on Titan by name.

**Later, the other way.** HyperLook drawings pasted onto the 340: a group compiled to a display
file (lines to vector mode, points to point mode) and loaded into the PDP-7's core through its
own Titan host, so a picture drawn in HyperDraw on the Sun shows on the 340 and can be pointed at
with the light pen. And a room clipboard: any machine copies, any other pastes, with the formats
each understands (HyperDraw, SVG, text). Don: the Apple II's hi-res screen copies as a PNG and its
text screens (40 columns, the //e's 80, the Videx's 80) as text, either as the whole grid or as
lines with their trailing spaces stripped ([APPLE2.md](../../../APPLE2.md#copying-the-screen-planned)),
so a HyperLook stack can paste an Apple II picture as an image or its screen as text, as it
pastes the 340's picture as a drawing.
