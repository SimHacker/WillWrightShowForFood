# A whirlwind tour of the Machine Room, for Jason Scott

A script for one screen recording, about twelve minutes, for YouTube. The machines from oldest to
newest, then the SPARCstation's window systems from oldest to newest, ending with Multi Player
SimCity played across the network, and how anyone can play it. Every stop is a page on
[hyperties.org/machine](https://hyperties.org/machine/) that resumes a snapshot, so nothing waits
on a boot.

Music and speech start off; press DANCE where the tour says to.

## Before recording

- One browser for the host. A second computer on the same LAN, and a third person somewhere else
  on the internet, for the network part.
- Try the long-haul join with that person first. The room server offers STUN only, no TURN relay
  yet: most home routers connect directly, but an office network or a phone carrier's NAT may
  not. Deploy TURN first ([VIRTUAL-NETWORK.md](../../packages/cabinet/VIRTUAL-NETWORK.md#stun-turn-and-a-webrtc-peer-in-node-13-december-2026)),
  or say on camera which kinds of network work today.
- Open each page once before recording, so the packs are in the browser's cache.

## 0:00 The Machine Room

[hyperties.org/machine](https://hyperties.org/machine/). Every machine runs in the page, emulated in
TypeScript, nothing to install. The catalog is by machine, decade, person and kind; each entry is
a snapshot that resumes where it was taken.

## Machines, oldest to newest

### 0:30 PDP-7 and Type 340 (DEC, 1965)

- [PIXIE running SYMELEC](https://hyperties.org/machine/applications/pixie-symelec/): Heinz Lemke,
  Neil Wiseman and John Hiles's light pen system at Cambridge, 1969, and its 1972 circuit editor,
  assembled from the printed listing. The ring of symbols around the pen is a radial menu two
  decades before pie menus. Draw a few symbols. Press DANCE for a few seconds: the bus as music.
- [DUEL](https://hyperties.org/machine/games/duel/): Spacewar for two, from paper tape.
- [PDP-7 UNIX](https://hyperties.org/machine/systems/pdp-7-unix/): Thompson and Ritchie's, off an
  emulated RB09 disk. Log in as `ken`, `ls`.

### 2:30 PDP-10 KA10 (DEC, 1967)

- [Zork on ITS](https://hyperties.org/machine/games/zork/): MIT's MDL Zork of 1977, West of House.
  `open mailbox`, `read leaflet`.
- [MACSYMA](https://hyperties.org/machine/languages/macsyma/): `diff(x^3*sin(x),x);` at `(C1)`.
- [Essex MUD on TOPS-10](https://hyperties.org/machine/games/mud/): Trubshaw and Bartle's 1978
  Multi-User Dungeon. The first multiplayer game on this tour: players on the terminals of one
  machine.

### 4:30 Apple ][+ (1977)

- [Infocom Zork](https://hyperties.org/machine/games/infocom/zork/): the trilogy Infocom cut from the
  MIT Zork just shown.
- [Little Computer People](https://hyperties.org/machine/games/little-computer-people/): a little
  person moves into the disk. The screen angel below the screen reads the game and answers.
  Press DANCE.
- [Don's ProDOS Forth](https://hyperties.org/machine/languages/don-hopkins-prodos-forth/): on the
  Videx 80-column card.

### 6:00 SPARCstation 2 (Sun, 1990)

- [OpenBoot](https://hyperties.org/machine/systems/news-workstation/openboot/): the boot PROM's
  Forth prompt, `ok`. Mitch Bradley's Open Firmware's ancestor.

## Window systems, oldest to newest, on the SPARCstation

### 6:30 SunView: Mark Weiser's SDI (1987 to 1988)

[SDI](https://hyperties.org/machine/systems/news-workstation/sdi/): Mark Weiser's missile defense
game, with his pie menus. Fire a few interceptors and a nuke.

### 7:15 NeWS: the NeWS workstation

[The desktop](https://hyperties.org/machine/systems/news-workstation/desktop/): OpenWindows 3, X11
and NeWS in one server, with the pie menus. Right-click the background for the pie menu of things
to run.

### 8:00 HyperLook SimCity (DUX Software, 1992)

[SimCity, HyperLook Edition](https://hyperties.org/machine/systems/news-workstation/simcity-hyperlook/):
SimCity on NeWS, its interface built of HyperLook stacks. Then
[Detroit 1972](https://hyperties.org/machine/systems/news-workstation/simcity-hyperlook/detroit/):
the right button over the map pops up the editor's pie menu of tools.

### 9:00 X11: Multi Player SimCity (DUX Software, 1994)

[Play on two screens](https://hyperties.org/machine/systems/news-workstation/simcity-x11/two-screens/):
one workstation, one X server on two color screens, a player on each, both voting. This is
multiplayer in one browser.

## 9:45 Multi Player SimCity across the network

Each player runs a whole SPARCstation in their own browser. The emulated Ethernets of all the
players' machines are joined over WebRTC into one network, so the host's SimCity opens its windows
on the other players' X displays, as it did between workstations in 1994.

**To host a game:**

1. Open [Play: start a game here](https://hyperties.org/machine/systems/news-workstation/simcity-x11/play/).
2. Type your name under **Your name**. The other players see it, and the Talk line puts it before
   what you say.
3. When the machine is up, a link appears above the screen: "Another SPARCstation in this game".
   Press **Copy** and send the link to the other players. Keep playing.

**To join a game:**

1. Open the link you were sent. It opens the joining page, a SPARCstation of your own with
   OpenWindows up and no SimCity.
2. Type your name.
3. Wait a minute or two. The host's SimCity adds you, and its windows open on your screen: the
   city, the map, the controls and the Talk line. It is one city: what anyone builds, everyone
   sees.

**On a LAN**, the browsers find each other and connect directly. **Over the internet**, they
connect directly through most home routers. A network that blocks that needs the TURN relay
(see Before recording). The room server only introduces the players; the game's traffic goes
browser to browser.

On camera: the host on one computer, a player on the second computer on the LAN, and the
remote player over the internet. Say hello on the Talk line from each, build something on
one screen and watch it appear on the others, and vote.

## 11:30 Close

Inside a room the machines trust each other as a 1993 lab did: `xhost +`, `rlogin`, root with
no password. The rules that matter are outside the guests, in the page's switch and the
server ([VIRTUAL-NETWORK.md](../../packages/cabinet/VIRTUAL-NETWORK.md#wide-open-on-purpose-don-12-december-2026)).
That, and how these machines could load their software from the Internet Archive's items, are
what to talk about next.

## YouTube description

Chapters, to paste under the video once the times are known:

```text
0:00 The Machine Room
0:30 PDP-7 and Type 340: PIXIE, DUEL, PDP-7 UNIX
2:30 PDP-10: Zork, MACSYMA, Essex MUD
4:30 Apple ][+: Zork, Little Computer People, ProDOS Forth
6:00 SPARCstation 2: OpenBoot
6:30 SunView: Mark Weiser's SDI
7:15 NeWS: OpenWindows 3 and pie menus
8:00 HyperLook SimCity
9:00 Multi Player SimCity for X11, two screens
9:45 Multi Player SimCity across the network: how to play
11:30 Close
```

↑ [Jason Scott](README.md)
