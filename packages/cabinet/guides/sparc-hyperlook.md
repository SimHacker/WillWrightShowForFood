# SimCity, HyperLook Edition

Unix SimCity, HyperLook Edition 1.0, DUX Software, 1992, on the NeWS workstation under OpenWindows 3 and the Open Window Manager. It is installed under `/home/SimCity`, with the HyperLook 1.5 runtime beside it, and `simcity &` in a shell starts it. It is for one player. The page opens with it running: the Welcome window and the scenario chooser. HyperLook was started first, by itself (`hyperlook &`, then Done on its licence window), so its own window is open at the top right, with Tools, Draw, Open and Exit, and its status window at the bottom right. HyperLook as it shipped opened its window at the bottom left, where SimCity's scenario chooser covers it; the runtime on this disk opens it at the top right (`build.sh hyperlook`), for every user.

Click the screen first. The first click opens the speaker. The game writes its sound to `/dev/audio`, and the page plays it.

## The license

`Resources/sim` is patched to need no key, so the game is not in demo mode and can save a city. DUX's own binary is `Resources/sim.dux`. `simcity-keygen` on the same machine makes the keys DUX's later Unix versions read (the workstation's guide has how).

## The pointer

The Sun cursor goes where yours is over the screen. **Pointer lock** under the screen keeps the pointer in it, and Escape lets go; with "A click locks the pointer" checked, a click on the screen locks it. HyperLook is Open Look, and it sets the cursor position. When it does, the **Pointer lock** button lights up for a few seconds and your next move brings the cursor back. With the lock on, the pointer stays in the screen and the jump stays.

**L1-A** aborts to the boot PROM.

## Keys and buttons on your computer

HyperLook was made for a Sun keyboard and a three-button mouse. How to reach its Meta key, Help,
Props, Copy and Paste, and its middle button, from [a Mac](sparc-hyperlook/mac.md),
[Windows](sparc-hyperlook/windows.md) or [Linux](sparc-hyperlook/linux.md).

## Talking to SimCity in PostScript

**NeWS psh executive** in Places opens a PostScript console on the NeWS server: Titan connects to
its port 2000, and the connection is a process of its own, as a `psh`'s is. Press **Connect to
NeWS**. The page sends a prelude first
([console.ps](../sparcstation/news-workstation/hyperlook-funtime/machine-room/console.ps)) that
begins the NeWS package, the debugger and HyperLook, so HyperLook's own words work at the console,
and `PostSend` delivers a message to a stack the way its own events arrive. The messages are
HyperLook SimCity's own, from its stacks' scripts. The blocks below run there; each answer shows on
the console.

Start a scenario: 1 Dullsville, 2 San Francisco, 3 Hamburg, 4 Bern, 5 Tokyo, 6 Detroit, 7 Boston,
8 Rio.

```news
[${scenario=1}] /StartScenario /SimCity PostSend
```

Say something in the message field above the editor's view:

```news
(${text=Hello from the NeWS psh executive}) say
```

Change the speed (0 paused, 1 slow, 2 medium, 3 fast):

```news
[${speed=0}] /SetSpeed /SimCityEditor PostSend
```

Pick a tool, as the palette would: 1 bulldozer, 2 road, 3 wire, 4 rail, 5 park, 6 residential, 7
commercial, 8 industrial, 9 police, 10 fire, 11 stadium, 12 coal power, 13 seaport, 14 airport.

```news
[${tool=12}] /DoSetWandState /SimCityEditor PostSend
```

A disaster: `MakeMonster`, `MakeFire`, `MakeFlood`, `MakeAirCrash`, `MakeTornado`,
`MakeEarthquake` or `MakeMeltdown`.

```news
NIL /${disaster=MakeMonster} /SimCityEditor PostSend
```

How the messages were found, and what else they do, is in
[MACHINE-ROOM.md](../sparcstation/news-workstation/hyperlook-funtime/MACHINE-ROOM.md), "A port
into SimCity's client".

## Source

- [SimHacker/micropolis](https://github.com/SimHacker/micropolis): SimCity's simulator, the C code this edition shares with SimCity for X11, released under the GPL as Micropolis. HyperLook's own source and this edition's PostScript interface are not public.
- [SimHacker/PieMenus, NeWS](https://github.com/SimHacker/PieMenus/tree/master/NeWS): Don's NeWS code, from the same years.
