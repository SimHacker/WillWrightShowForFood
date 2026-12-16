# Multi Player SimCity: quick start

Multi Player SimCity for X11 2.17 (DUX Software, 1994), Will Wright's SimCity with Don Hopkins's
multi-player Tcl/Tk interface, running on an emulated SPARCstation 2 in your browser. Everyone
builds one city. Nothing to install.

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
(Coal, Nuclear, Stadium, Park, Seaport, Airport). Flick through both without stopping.*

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
   Type **Your name** above the screen; it goes before what you say on the Talk line.
2. When the machine is up, the invite link appears above the screen:
   **Another SPARCstation in this game**. Press **Copy** and send it by email or chat.
3. **Each player** opens the link. Their own SPARCstation starts in their browser. In a minute or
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

With more than one player, anything costing $1,000 or more (coal and nuclear power plants,
stadiums, seaports, airports) becomes a plan. A green dialog asks everyone **Veto plan.**,
**Goto plan.** or **Support plan!**, and it is built when every player supports it. Choosing the
map and the budget are votes too. The vote button's border shows how many votes are still needed.

![A plan to build: the dialog with Veto plan, Goto plan and Support plan, on two players' screens](multi-player-simcity/plan-vote.png)

*A plan to build a nuclear power plant, waiting for the other player's vote.*

**Quit Playing!** asks whether you quit (the others play on) or everyone quits.

## The machine

SimCity runs on the NeWS workstation: SunOS 4.1.4 and OpenWindows 3 with olwm, Open Look's
window manager, on a cgthree color screen, with 64 MB. `simcity-x11` in a shell starts the game
again, from `/home/SimCity-X11`. **L1-A** aborts to the boot PROM. The game plays its sounds
through `/dev/audio`. A player's SPARCstation reaches the host's over an emulated Ethernet carried
between the browsers by WebRTC ([VIRTUAL-NETWORK.md](../VIRTUAL-NETWORK.md),
[SIMCITYNET.md](../SIMCITYNET.md)). A line of Tcl on the Talk line, ended with **Escape** instead
of Return, runs in SimCity, and every player sees the command and its result.
