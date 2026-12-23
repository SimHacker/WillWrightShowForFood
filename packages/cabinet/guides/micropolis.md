# Micropolis

Micropolis is SimCity's own simulator. Will Wright designed SimCity at Maxis in 1989; its source
was released in 2008 under the GPL as Micropolis, for the One Laptop per Child project. The
simulator on this page is that code, compiled to run in the browser. Don Hopkins wrote its
interface: pie menus, panels beside the map, a heads-up display, and speech.

The game here is the page at [micropolisweb.com](https://micropolisweb.com/), framed. It plays the
same here as there. What the Machine Room adds is its shelf: snapshots of the city, saved in this
browser beside the other machines' snapshots.

## A first city

1. **Look around.** The city is Haight. Hold Shift and drag the map to move it; the wheel zooms.
2. **Open the tool pie.** Press the right button on the map, or the 🥧 before **Tools**. Point at
   a tool and let go. Once you know where a tool is, flick toward it without waiting for the menu.
3. **Build.** Choose **Residential** and click on empty land. Join it to the roads with **Road**,
   and to power with **Wire**.
4. **Watch.** The panels on the right show the city: the map with its overlays, the graphs, the
   demand for homes, shops and factories. The 🥧 before the panel buttons opens a pie of them all.
5. **Take a snapshot.** Open **Snapshots** in this page's outline and save the city. Come back to
   it later, or after a disaster.

## Where things are

| To | Do this |
|---|---|
| Move the map | hold Shift and drag, or drag with the middle button |
| Zoom | the wheel, or a pinch |
| Choose a tool | the right button on the map: the tool pie |
| Draw straight | hold Ctrl while drawing a road, rail or wire |
| Pause, or set the speed | the space bar; 1 to 9 |
| See every key | press `?` |

## The source

The simulator and the interface are in
[MicropolisCore](https://github.com/SimHacker/MicropolisCore): the engine in C++ under the GPL,
and everything else, the interface included, under the MIT licence.
