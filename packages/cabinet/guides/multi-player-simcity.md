# Multi Player SimCity: quick start

SimCity for X11 version 5.0: Multi Player SimCity for X11 (DUX Software, 1994), Will Wright's
SimCity with Don Hopkins's multi-player Tcl/Tk interface, rebuilt from source in 2026, running on
an emulated SPARCstation 2 in your browser. Everyone
builds one city. Nothing to install.

**Watch first:** [Multi Player SimCityNet for X11 on Linux](https://www.youtube.com/watch?v=_fVl4dGwUrA)
(Don Hopkins, 2016, 15 minutes): the views, the dynamic zone filter, two players voting, the pie
menus and the chalk. It is the same game on a Linux laptop.

| To | Open |
|---|---|
| Play alone, or start a game others join | [Play](https://hyperties.org/machine/systems/news-workstation/simcity-x11/play/) |
| Two players at one computer | [Play on two screens](https://hyperties.org/machine/systems/news-workstation/simcity-x11/two-screens/) |
| Join someone's game | the link they send you |

![The Play page: SimCity's windows on the SPARCstation's color screen, the invite link and Your name above it](multi-player-simcity/play-page.png)

*The Play page. SimCity Controls at the top left, the Editor in the middle, the Map beside it.
The invite link and Your name are above the screen.*

## Start

1. **Click the screen.** That turns the sound on and locks the pointer to the screen. **Escape**
   lets go of it.
2. In the **SimCity Chooser**, pick a scenario, or **New City** for a fresh map, or **Load City**.
3. Pick a **Game Level** (more money is easier: $20,000, $10,000 or $5,000) and press
   **Use This Map**.

![The SimCity Chooser: New City, Load City, and the eight scenario pictures](multi-player-simcity/chooser.png)

*The chooser. Dullsville 1900, San Francisco 1906, Hamburg 1944, Bern 1965, Tokyo 1957,
Detroit 1972, Boston 2010 and Rio de Janeiro 2047.*

## Mouse

The SPARCstation has three buttons, and your mouse's left, middle and right are its left, middle
and right. On a trackpad, a two-finger click is the right button; there is no middle, so pan with
the arrow keys.

| In the Editor | Does |
|---|---|
| Left click or drag | the current tool |
| Control + left drag | the tool in a straight line |
| Middle drag | pan the city |
| **Right button** | **pie menu** of tools: press, flick toward one, let go |
| Shift + click anything | help about it, in any window |

| In the Map | Does |
|---|---|
| Left or middle drag | move the Editor's view |
| **Zones** menu | All, Residential, Commercial, Industrial, Transportation |
| **Overlays** menu | Population Density, Rate of Growth, Land Value, Crime Rate, Pollution Density, Traffic Density, Power Grid, Fire Coverage, Police Coverage |

![The Editor's pie menu, open on the city: Road, Bulldozer, Zone, Wire, Rail, Chalk, Build and Eraser around the cursor](multi-player-simcity/pie-menu.png)

*The tool pie. Zone opens a second pie (Res, Com, Ind, Fire, Police, Query); Build opens another
(Coal, Nuclear, Stadium, Park, Seaport, Airport). The pies are laid out like the Editor's tool
palette, so each teaches the other; flick through both levels without stopping, and the palette
can go.*

**Chalk** draws on the city without building anything, for pointing things out to the other
players; **Eraser** rubs it out.

**More views:** Windows › Editor Copy and Map Copy open as many as you like, one on the power
plants, one on downtown.

**Find a place:** in the Map, Zones › Dynamic shows only the zones that pass the filters in
Windows › Frob (the Frob-O-Matic): a two-ended slider each for Population Density, Rate of Growth,
Traffic Density, Pollution Density, Crime Rate, Land Value, Police Coverage and Fire Coverage. Drag
them and the map answers as you go: low density, fast growth, no crime.

![The Frob-O-Matic's sliders beside the Map in Zones › Dynamic, most of the city filtered away](multi-player-simcity/frob.png)

*The dynamic zone filter, after Ben Shneiderman's dynamic queries: the zones left on the map are
the ones every slider lets through.*

## Keyboard

Option (Alt on a PC) is the Sun's ◆ Meta key. The page's toolbar box **Option is the Sun's ◆
Meta** turns that on and off. Command (⌘) always stays the browser's.

| Keys, in the Editor | Does |
|---|---|
| Hold ◆ + B, R, P or T | bulldozer, road, power wire or rail, while held; let go for the tool you had |
| ◆ + X, ◆ + Z | next tool, previous tool |
| Arrow keys | pan |
| Anything else you type | goes on the **Talk** line; **Return** says it to everyone |

| SimCity Controls menus | |
|---|---|
| **SimCity** | About, Save City, Save City as..., Add Player..., Open on My Other Screen, Choose City!, Quit Playing! |
| **Options** | Auto Budget, Auto Bulldoze, Disasters, Sound, Animation |
| **Disasters** | Monster, Fire, Flood, Meltdown, Air Crash, Tornado, Earthquake, Clipper (the NSA installs Clipper chips) |
| **Time** | Pause, Slow, Medium, Fast |
| **Priority** | Flat Out!, Zoom Zoom, Buzz Buzz, Putter Putter, Snore Snore: how short a pause the simulation takes between steps |
| **Windows** | Budget, Evaluation, Graph, Map, Editor, and second copies of the Map and Editor |

## Play together

### Across the network: same room, same LAN, or across the world

It is one procedure for every distance.

1. **Host:** open [Play](https://hyperties.org/machine/systems/news-workstation/simcity-x11/play/).
   **Your name** above the screen goes before what you say on the Talk line; it starts as Foo.
2. When the machine is up, the invite link appears above the screen:
   **Another SPARCstation in this game**, with **Their name** beside Your name: the name the link
   suggests for the player you invite, Bar0 at first. Press **Copy** and send it by email or
   chat. Each link you copy or open moves Their name on to Bar1, Bar2 and so on, so every
   player gets a name of their own without anyone typing.
3. **Each player** opens the link. The page shows **Their name** (the host's) and **Your name**
   filled in with the name the link suggested, which they can change. Their own SPARCstation starts in their browser. In a minute or
   two the host's SimCity adds them, and the city, map, controls and Talk line open on their screen.
4. Keep your tab open. Closing it leaves the game.

![The invite: the room link with its Copy button, Your name, and the players in the room](multi-player-simcity/invite.png)

*The invite above the host's screen. The room's name is an Amsterdam bridge and eight random
letters and digits.*

![A player's screen after joining: the host's city in SimCity's windows, with the Talk line](multi-player-simcity/joined.png)

*A player who joined. It is the host's city: what anyone builds, everyone sees.*

**On the same LAN** the browsers connect directly. **Across the internet** they connect directly
through most home routers; behind an office firewall or a phone carrier, the game goes through
hyperties.org's relay, on its own. To keep your address from the other players, add `&relay=1` to
the end of the link before you open it, so everything goes through the relay:

```text
https://hyperties.org/machine/systems/news-workstation/simcity-x11/join/#room=magere-brug-k3x9q2mf&relay=1
```

**The network** panel beside the screen says how each player is reached: directly, through the
local network, or through a TURN relay.

### Who you let in

When you share a link, you open your SPARCstation to everyone who joins. The machines in a room
trust each other the way a 1993 lab did: root has no password, any machine can `rlogin` to any
other, and any player can open windows on your screen. They can read your files, watch what you
type, play sounds, take over your city or crash your machine. That is part of the game. It is a
virtual world: the machine is an emulator in your browser tab, and it can't reach your computer
any more than another web page can. A reload brings back a fresh machine.

Five things do cross from the room to the real world:

- **Your internet address.** Players who connect directly see it. Add `&relay=1` to keep it from
  them.
- **What you type.** Another player can read every key. Don't type a real password or anything
  private into the machine.
- **What you see and hear.** Anyone in the room can put any picture, text or sound on your
  screen. Play with strangers only if you are fine with that.
- **What you take out.** A screenshot is only a picture. Text or a file copied out of the machine
  came from whoever was in the room. Don't run it on your computer.
- **The link.** Anyone who has it can join. Send it only to the people you want to play with.

### At one computer

- [Play on two screens](https://hyperties.org/machine/systems/news-workstation/simcity-x11/two-screens/):
  two players, one on each of the workstation's two color screens. The pointer goes off the
  right edge of the first screen onto the second.
- **Open on My Other Screen**, in the SimCity menu, opens SimCity on the next screen of the same
  display.
- Or open the invite link in a second tab: that tab is a second player with its own SPARCstation.

![Play on two screens: two copies of SimCity's windows side by side, one per screen](multi-player-simcity/two-screens.png)

*Two screens, two players, one city.*

### Deciding together

With more than one player, the big decisions take everyone's vote. A vote button's border is
thicker for each vote still needed, and the **Talk** line is for the negotiation.

| Decision | How it goes |
|---|---|
| The map | Anyone can try New City, Load City or a scenario; **Previous Map** and **Next Map** undo and redo each other's picks. **Use This Map** is the vote. |
| The budget | **Continue With These Figures** is the vote. Turn on Options › Auto Budget to skip it. |
| A disaster | One player asks; the others answer **I guess so.** or **No way!**, and one No way cancels it. |
| A build of $1,000 or more | Coal and nuclear power plants, stadiums, seaports, airports. The building hovers over the ground as a plan, and a green dialog asks **Veto plan.**, **Goto plan.** (takes you there to look) or **Support plan!**. The asker's support is already in. Building the same thing in the same place also supports it. Zones, roads, wires, rail, parks, police and fire stations need no vote. |
| Add Player... | No vote. |
| Quit Playing! | **I quit!** always works and the others play on; **Everyone quit!** needs everyone, and anyone can answer **Keep playing.** |

![A plan to build: the dialog with Veto plan, Goto plan and Support plan, on two players' screens](multi-player-simcity/plan-vote.png)

*A plan to build a nuclear power plant, waiting for the other player's vote.*

## The machine

SimCity runs on the NeWS workstation: SunOS 4.1.4 and OpenWindows 3 with olwm, Open Look's
window manager, on a cgthree color screen, with 64 MB. `simcity-x11` in a shell starts the game
again, from `/home/SimCity-X11`. **L1-A** aborts to the boot PROM. The game plays its sounds
through `/dev/audio`. A player's SPARCstation reaches the host's over an emulated Ethernet carried
between the browsers by WebRTC ([VIRTUAL-NETWORK.md](../VIRTUAL-NETWORK.md),
[SIMCITYNET.md](../SIMCITYNET.md)). A line of Tcl on the Talk line, ended with **Escape** instead
of Return, runs in SimCity, and every player sees the command and its result: `sim Funds 999999`
then Escape, when the city runs out of money.

## Source

- [SimHacker/micropolis](https://github.com/SimHacker/micropolis): Multi Player SimCity for X11's C and TCL/Tk code, released under the GPL as Micropolis. `micropolis-activity` is its last form, for the OLPC.
- [SimHacker/MicropolisCore](https://github.com/SimHacker/MicropolisCore): the simulator rewritten in C++, separate from any interface.
- How this machine was built: [sparcstation/news-workstation](https://github.com/SimHacker/WillWrightShowForFood/tree/main/packages/cabinet/sparcstation/news-workstation).
