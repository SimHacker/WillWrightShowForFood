# What to take from Cursor Camp (Don, 15 December 2026)

[Cursor Camp](https://neal.fun/cursor-camp/) by Neal Agarwal, with its Rive animation by
[Ashley Best](https://ashleybest.co.uk/cursor-camp-interactive-multi-player-hangout), is a
shared world where your cursor is your body and up to 1,000 other cursors walk around with
you. It captures the mouse with pointer lock. It was on
[Hacker News](https://news.ycombinator.com/item?id=47949939) with 1,215 points.

Its source is not on GitHub. What follows comes from the client the page loads (Nuxt 2,
`/_nuxt/e09ff7b.js`, 310 KB), read 15 December 2026. The server is not public, so its side is
inferred from the messages.

## How it works

**Stack.**
- A Nuxt 2 page with one canvas, plus a second canvas for the cursor over overlays.
- Socket.io over WebSocket only, to a server on DigitalOcean's App Platform.
- Rive 2.47.1 (WebGL2 runtime) for the animated places, one `.riv` file each: campfire,
  fountain, river, ocean, seesaw, stage and others. The animations take live values through
  Rive's ViewModel data binding and Luau scripts.
- The map is tiled, with a manifest for each map.
- `/api/cursor-camp/schedule` gives the times of movies and concerts, and the page shows a
  premiere when one is on.

**Movement: the server decides, the client predicts.**
- Pointer lock gives `movementX` and `movementY`. They add to a pending delta, clamped to
  `maxDelta`, which is 45 pixels on land, 22 in water and 13 in the ocean, and 1.25 times
  that after coffee or Gatorade. Movement also slows toward the horizon.
- Every 1/60 s a non-zero delta goes out as `input {seq, dx, dy}`. The client keeps it, with
  where it predicted the cursor to be.
- The server ticks 30 times a second. Its `state` message gives each player's position and
  `sq`, the last input it applied.
- `reconcile` drops the inputs the server has applied and replays the rest on the server's
  position. While the cursor coasts, it eases halfway to the result. When it is still, it
  snaps there only if the difference is over 5 pixels.
- The server can take the cursor away: `animation-start` (a waterslide, a cannonball, the
  river) clears the pending inputs, and `animation-end` puts the cursor down at the server's
  position.

**Other players.**
- Each other cursor keeps a buffer of `{x, y, t}` covering one second. It is drawn 100 ms in
  the past, between the two samples on either side of that moment, so it never extrapolates.
- State is sent in short keys, and a field only when it changes: `m` map, `eq` item held,
  `ht` hat, `gl` glasses, `sh` shorts, `ct` country, `el` elevation, `iw` in water, `sk`
  shocked, `wo` woozy.
- `player-joined`, `player-left` and `player-map-change` keep the roster.

**Only what you can see.** `set-view-radius` asks for 1 to 4 squares of 250 pixels around
you, worked out from the window's size, and sent again on a resize.

**Objects are controllers.**
- A map is a list of elements. Each element's `type` picks a controller module from a
  registry. A controller has `load`, `createState`, `update`, `onEvent`, `collectItems` (what to
  draw, for depth order), `render`, `hitTest`, `onLocalClick`, `getClickData`, `getForce` and
  `destroy`.
- `getForce` lets fans, rivers and turbulence push the cursor.
- Object IDs are made from map, type and index, so the client and the server name the same
  thing without sending a table.
- A click hit-tests the controllers and sends `object-click` with the controller's click data.
  `onLocalClick` answers at once, before the server confirms.
- There are about 40 kinds: doors, trapdoors, chairs, piano, drum, gong, bell, cauldron,
  candle, cake, chandelier, lever, fan, seashells, a metal detector, hats.

**Rooms are maps, joined by doors.**
- Entering a door closes an iris on the cursor and sends `enter-door {seq, doorId}`. The client
  then loads the next map at the door's landing point.
- `map-changed` confirms the move, `door-rejected` refuses it, and the iris opens again.

**Settings and terrain shared with the server.** `GAME_CONFIG` (tick rate, speed limits, the
reconcile threshold, the horizon) and `isPointInWater` and `isPointInDoor` sit in a CommonJS
module the server can load too. Water is a mask from a PNG in which black pixels are water.

**The pie menu.**
- Holding the right button opens an eight-slice emote wheel centred on the cursor.
- The slice comes from the direction of the smoothed pointer-lock motion (each new delta weighs
  0.25), once it moves more than a pixel. There is no target to reach.
- Releasing the button picks the slice. Slice 2 takes a postcard.

**A software cursor for the HTML.** While an overlay is open (shop, badges, postcard), the
mouse stays captured. The page moves its own cursor over the overlay, and a click goes to
`document.elementFromPoint(x, y).click()`. Pointer lock is never given up to use a panel.

**The rest.**
- `F` toggles capture, and losing it shows Paused.
- `kicked` turns off reconnection.
- On touch screens narrower than 800 pixels there is a joystick and a Tap button.
- A postcard is the canvas around the cursor at 1024 by 1024, stamped with the date.

## What to adopt, and where

1. **The software cursor over HTML, with the mouse captured.** The SPARCstation page leaves
   pointer lock to use its panels. With this pattern it doesn't have to, which matters for
   OPEN LOOK's warping and for the mouse profiles
   ([PAGE-AND-GUEST.md](sparcstation/PAGE-AND-GUEST.md)).
2. **Pie menus driven by direction under pointer lock.** This is the mouse-ahead pie with no
   screen edge to hit. Take its smoothing and threshold for the pie mouse profile, and for
   pies on the PDP-7 and in the page. A slice that takes a postcard is a `shot` resource
   ([LINES.md](LINES.md)). The pies get a `selectBy: angle | direction | both` policy in
   MicropolisCore's `VirtualPointerController` design
   ([§4.5](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/virtual-pointer-and-pie-cursors.md)),
   and what goes over the network and into recordings is the slice, not the motion
   ([EVENT-STREAMS.md](EVENT-STREAMS.md#the-mapping-happens-at-the-persons-page-don-15-december-2026)).
3. **Prediction and reconciliation for shared pointers** in rooms
   ([VIRTUAL-NETWORK.md](VIRTUAL-NETWORK.md)): remote light pens, remote mice, SimCityNet's
   shared cursors. The guest machines run in lockstep, but the cursors drawn over them don't
   have to.
   - Use the input sequence numbers, the 100 ms interpolation buffer, and the
     snap-over-a-threshold.
   - The stream format already has the timestamps ([EVENT-STREAMS.md](EVENT-STREAMS.md)). A
     remote pen is a live source through the patchbay, with this buffer in front of it.
4. **Interest by view radius** for rooms with many viewers: 340 remote views and screen
   viewers ask only for the part they show.
5. **Fields only when they change, under short keys**, for the room's presence messages.
6. **Controllers by element type, and deterministic IDs.** This fits a mystery house, the MOO
   rooms drawn as maps, and the HyperTIES pages. A place's objects are data, each type's
   behavior is a module, and a click is answered locally, then confirmed.
7. **Forces and forced motion.** Rivers, fans and slides take the cursor away for a while.
   This is how a mystery house can carry you somewhere, and how a recording plays with
   take-over and resume ([EVENT-STREAMS.md](EVENT-STREAMS.md)).
8. **Settings and geometry in one module shared by the page and the server**, as the switch
   rules and the rooms limits should be.
9. **Regions painted in a PNG mask** (water, doors, no-go areas) instead of polygons typed by
   hand.
10. **Doors with an iris and a confirmation** for moving between rooms, MOO rooms, and
    machines in a fleet.
11. **Scheduled events in the world** (`/schedule`): a show, a SimCity tournament, a demo.
12. **Rive for interactive animation driven by data.** The runtime is open source (MIT,
    [rive-app](https://github.com/rive-app)); the editor is not. Worth a try for the
    animated parts of the page that are not emulated machines.

Related open source to take from directly:
- Steve Ruiz's [perfect-cursors](https://github.com/steveruizok/perfect-cursors) (MIT),
  spline interpolation for remote cursors.
- PartyKit's [cursor-party](https://github.com/partykit/cursor-party) (MIT), cursors and chat
  on any page with one script tag.
- Liveblocks' [How to animate multiplayer cursors](https://liveblocks.io/blog/how-to-animate-multiplayer-cursors)
  ([HN](https://news.ycombinator.com/item?id=31987713)).
- The game design of [cursors.io](https://news.ycombinator.com/item?id=8477124) (2014): gates
  that open only while someone else holds a button, so the group has to leave people behind.
  Its source is not public.

↑ [cabinet](README.md)
