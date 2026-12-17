# The page and the guest: talking, pointing, and the machine's id

Designs of 12 December 2026 (Don), none built yet. The emulator, the page and the Tcl of SimCity
for X11 are all ours to change, so the guest's programs and the page can work together: a
program in the guest can ask the page for something and hear back, the mouse can be adapted
to whatever the player has, and a link can give the machine a different id.

## Talking: a serial line between the guest and the page

The simplest channel that works today is **ttyb**, the second serial port, which nothing on
the disk uses (ttya carries the console and the window servers' logs). A program in the guest
opens `/dev/ttyb` and writes a line; the emulator collects the bytes the SCC transmits into
lines and posts each to the page. The page's answer goes back into ttyb's receiver, and the
program reads it as a line. No driver, no network, nothing patched: SunOS's own `zs` driver
carries it.

**No new protocol: each line speaks the guest's own language** (Don). The guest already has
interpreters that read commands and print answers, so the page talks to them in their language,
and what they print comes back to the page. A port carries one language, and the page has a
**driver** for each: it knows what to send, and how to read what comes back.

- **NeWS: a psh session.** `psh` reads PostScript from its standard input and sends it to the
  NeWS server, and whatever the server prints comes back on its output. Started with ttyb as
  both (`psh < /dev/ttyb > /dev/ttyb`, from `.xinitrc` once the server is up), the line is a
  live PostScript connection: the page sends PostScript, and gets what it prints. A canvas's
  picture comes back the same way, with `writecanvas` to the connection's file, as a Sun
  raster image that the driver turns into a picture. HyperLook stacks, PSIBER and the window
  manager are all reachable from it, with no code in the guest at all.
- **SimCity: Tcl.** `simcitynet.tcl` opens the port (`open /dev/ttyb r+`, and an `exec stty` on
  it for raw mode, to try on Tcl 6) and watches it with `filehandler`, which SimCity's Tk
  already has and its chat uses (`filehandler $sock r HearFrom`), so a command arrives as an
  event and the game never waits. What the page sends is Tcl, evaluated in the game, and the
  result goes back as a line. What the game sends unasked is Tcl too, calls the page's driver
  understands: `UIOpenedHead 1`, `UICity {Magere Brug} 1923 15000 4200`.
- **A shell**, for anything else: a `sh` on the port, so the page can run a command and read
  its output. Recipes do this already, typing into the console.
- **The carrier.** The emulator holds the port's DCD on, so an open never waits for a modem.

**More than one port.** A Sun has two, and ttya carries the console messages and the servers'
logs, so one language at a time fits on ttyb. More ports come from emulating an SBus serial
card (which one SunOS 4.1.4 drives is to check), or from a relay on the guest that holds ttyb
and carries several channels over it, one language each. When the LANCE carries traffic, the
channels can be TCP connections instead ([VIRTUAL-NETWORK.md](../VIRTUAL-NETWORK.md)): the NeWS
server's own port, and SimCity's `ListenTo` port, which 2.17 already has. The drivers on the
page don't change.

**The page on the network (Don, 12 December 2026).** Then the page gets an address of its own
on the guests' network and runs services there, and a guest reaches them with its own way of
opening a connection. In NeWS that is the `file` operator: `(%socketcPORT.HOST) (rw) file`
connects, and `(%socketlPORT) (r) file` listens (the NeWS 2.1 Programmer's Guide). Don's
programs already did it. `telterm.ps`, his SoftTTY terminal emulator made into a telnet client
([PieMenus/NeWS/telterm.ps](https://github.com/SimHacker/PieMenus/blob/main/NeWS/telterm.ps)),
opens `(%socketc23.)` with the host's name appended and hands the file to the terminal; it was
last left pointing at port 25, SMTP. PSIBER's `distill.ps` sends its output to
`(%socketc2000.tumtum.cs.umd.edu)`, or to `/dev/ttyb`, and `speak.ps` writes to a speech
server at `(%socketc8000.localhost)`. So a
NeWS program can `run` PostScript served by the page, read the page's replies, or listen for
the page to connect, with nothing typed in. That ends typing files into the console through a
heredoc, which a SunOS terminal line limits to 256 characters. The probes do it that way
today (`probe-ow3-lite.yml` types `lite-ow3.ps` in). SimCity's Tcl has `connect` for the same,
and a shell has `rsh` and `ftp`.

**The same on the Apple II.** Its BASIC and Forth talk to cards in slots: `PR#4` sends `PRINT`
to slot 4 and `IN#4` reads from it, as DOS 3.3 takes commands after `CHR$(4)`. The Forth disk
already runs its terminal on a 2651 serial card in slot 4, which the page reaches with
`serialSend` and `serialTake` ([APPLE2.md](../APPLE2.md#dons-forth)). Two more serial cards
(microM8 has the Super Serial Card and a virtual modem, [microm8/MODULE-MAP.md](../microm8/MODULE-MAP.md))
give each machine a **modem**, which dials the other machines on the cabinet's network, and a
**console for the angel**, a port just for talking to the page: a BASIC program prints a
request to it and inputs the answer, and Forth reads and writes it with words of its own. The
angel's driver speaks BASIC lines or Forth text, whichever is on the other end.

What it is for:

- **Open on My Other Screen**, done properly. SimCity tells the page which screen it opened a
  head on, and the page shows that screen: beside the first, in a tab of its own, or in the
  browser of the player it is for. The page can also say which screens are being watched and
  by whom, so the menu offers "Open on Bob's screen" rather than probing.
- **The city for the floor**: its name, date, funds and population a few times a minute, for
  the table's card on the floor ([SIMCITYNET.md](../SIMCITYNET.md#the-floor-walking-up-to-a-strangers-city)); and saving a city
  to the server.
- **Sound for the second player**, whose X display is `unix:0.1`: SimCity says which head a
  sound is for, and the page plays it in that player's browser.
- **Window outlines** for clipped views, from the `reshapecanvas` wrapper
  ([SCREEN-VIEWS.md](../SCREEN-VIEWS.md)), without waiting for the network.
- **Which program is under the pointer**, so the page uses that program's mouse profile
  (below): SimCity can say where its editors and maps are.
- **Settings from the link**: the page tells the guest what the URL asked for (a city to load,
  a role, the as-sold SimCity of the last section).

## Pointing: one button, two, three, a keypad, a finger

A Sun mouse has three buttons and the programs on the disk use all three. Many players have a
Mac's one-button mouse or a trackpad, or a two-button mouse, or no mouse at all. SimCity has to
be playable with each, with the pie menus still easy, and accessibility comes first: nothing
may need pointer lock, a chord, or a quick hand.

**What SimCity 2.17 uses** (`BindEditorButtons` and `InitPie` in its `simcity.tcl`):

| In the editor | Does |
|---|---|
| Left, drag | the tool, drawing as it goes |
| Control-left | the tool constrained to a straight line |
| Middle, drag | pans the editor (Control-middle constrained) |
| Right | the tool pie menu |
| Arrow keys | pan by 16 pixels |
| Tab | applies the tool once where the pointer is |
| other keys | go to the editor's `KeyDown`, the tool keys |

In the map window any button drags the editor's rectangle. Tk 3's own widgets use Shift-left
to adjust a selection and middle-drag to scroll, and its menus take any button. Micropolis
already added Shift-left for the pie menu, for the OLPC laptop's one button (`InitPie` in the
GPL `micropolis.tcl`); 2.17 has the right button only.

**Where the browser gets in the way.** On a Mac, Control-click is the secondary click, so the
constrained tool (Control-left) arrives as a right click. A trackpad has no middle button, so
there is no pan. Command and Option belong to the browser and the system for some clicks, and
the page already gives Option to the Sun's Meta.

**Profiles, as options.** The page translates what the player does into Sun buttons and keys,
by a profile: a named set of options, each one on or off and each with its parameters, kept as
data. A profile can belong to one program or be shared: one for OPEN LOOK's three buttons
(select, adjust, menu), which OpenWindows, NeWS, TNT, HyperLook and the X programs all use, and
one for SimCity on top of it. NeWS programs then share what SimCity needs. Options to start
with:

- **Pie menu on Shift-click** and on a press held still (a dwell, its time a parameter). A pie
  menu stays a press, a flick and a release; mouse-ahead still works, since the dwell only
  matters when you wait.
- **Pan with Space-drag** and with the wheel or two fingers: the page sends a middle-button
  drag. Space-drag is how drawing programs in browsers pan.
- **Constrain with a key that isn't Control**: Shift-Option, or a key held down, with
  `simcitynet.tcl` binding the same proc to it, so the Tcl and the page agree.
- **Right button as the Sun's right**, on a two-button mouse, with middle by a modifier or a
  chord (off at first).
- **Keypad pie menus.** Don's pies have eight items, and the numeric keypad has eight
  directions round 5: with a pie up, 8 picks the item at the top, 3 the one at lower right, 5
  the center. Arrow keys work the same on a keyboard with no keypad.
- **The pointer from the keys**, as Mouse Keys does it: the keypad or the arrows move the Sun's
  pointer, Space or Return clicks, and a key holds a button down for a drag. With SimCity's own
  arrow-key pan and Tab, the whole game can be played from the keyboard.
- **Touch**: a tap clicks, a hold brings the pie, two fingers pan.
- **Sticky modifiers**, as the Type 5 panel already does: Shift or Control pressed and let go
  applies to the next click, so no click needs two hands.

The options, the profiles as data and the order of work, for every program on the machine and
not only SimCity, are in [INPUT-PROFILES.md](../INPUT-PROFILES.md).

The work is split three ways: the page turns events into Sun mouse and keyboard packets by the
profile (the smart mouse driver); the emulator carries them as a Sun mouse would; and
`simcitynet.tcl` adds the bindings that need the program's help, such as a constrain key, the
keypad on a pie, and telling the page what is under the pointer.

**Capture and full screen.** Pointer lock stays optional, and everything works without it (the
absolute pointer of [UPCYCLING.md](UPCYCLING.md#the-page)). Escape, which ends a lock and can't
be taken from the browser, is already sent on to the Sun. Full screen hides the page's own
controls, so every option that matters needs a key there too, and a way out that the page shows
when you get there.

## The machine's id: a link that breaks the key

`hostid` prints the machine's id, from the IDPROM: `55000001` on the emulated SPARCstation 2.
Licensed programs of the time were locked to it. A **`hostid` parameter** on the page's URL
gives the machine another one, and makes a link to show how SimCity's copy protection worked:
with the wrong id, the key no longer fits, and a few minutes later SimCity melts the city.

This is how the SimCity sold by DUX (from 1992) enforced its license: the demo was the whole
game, and when the time was up the city was destroyed in front of you by the same cellular
automata the game used elsewhere, an event worth watching rather than a nag screen
([hyperlook-news-postscript-simcity.md](../../../characters/don-hopkins/hyperlook-news-postscript-simcity.md#the-demo-that-melts-your-city-drm-as-entertainment)).
In 2.17 for X11 it is all in DUX's `sim` (`sim.dux` below) and its Tcl, in
`/src/simcity/x11/2.17/SimCity` on the source disk:

- `sim.dux` looks for a key for `[sim HostID]` in `res/keys/` (or `$SIMCITY_KEYDIR`): node locked
  for one player or for several, or floating from a license server. Without one it says
  "SimCity can't find a Node Locked or Floating license: running in DEMO MODE!".
- When the demo runs out, the C code calls the Tcl proc `Kaboom`: `UIMacrowave`, which turns
  on the heat automaton over the city's map (`sim HeatSteps 1`), with `melt`'s rule (flow -7,
  rule 0) or `eco`'s (flow 19, rule 1) at random; a monster; a tornado; an earthquake; then the
  "END OF DEMO!" picture ("Please call DUX Software and get a key, to keep your city from
  melting all the time!"), the Get Key dialog, and the Sorry sound.
- The disk's `sim` is Tenox's patched binary that needs no key, and `sim.dux` is the original
  ([UPCYCLING.md](UPCYCLING.md)). A demonstration runs `sim.dux`.

Don, 16 December 2026: run DUX's original binaries, not Tenox's. The machine that runs the
simulator gets a key made for its id and put in place; the players' machines have other ids,
so SimCity started on one of them runs in demo mode and melts, unless you run the key
generator on the disk and install a key yourself. The point is to show how software was
unlocked before e-commerce: the demo melts your city, the Get Key window gives DUX's 800
number, you call, read them your host id, pay by credit card over the phone, and type in the
key they read back. Only node locked keys: Elan's network license manager (`SimCity_elmd`,
`elmadmin`, floating licenses) stays on the disk as it came and is not used.

What the disks hold:

- **Two key schemes, maybe three.** The HyperLook Edition (1992) reads node keys from
  `/home/SimCity/Resources/Passwords`, ten characters a line, each after a `# Key for host
  NAME id HEX on DATE.` comment, which `GetKey` appends. 2.17 for X11 (1994) appends to
  `res/passwrds` (its `instkey`, type 0) and looks in `res/keys/` too. A file holds keys for
  any number of hosts; Don: it takes the best one that works (Multi Player over Single Player in
  2.17; to be seen in the code). `SimCityKeyGen/keygen.c` (type, host, name and email hashed
  to ten of `ABCEFHJKMNPRTUVWXY34789`) is for the later Unix SimCity; that alphabet is in
  neither binary. It is made for reading a key over the phone (Don): no `0 O D Q`, `1 I L`,
  `2 Z`, `5 S` or `6 G`, which are mistaken for each other said aloud or written down.
- **2.17's `sim.dux` kept its symbols**: `_UpdateLicense`, `_GotLicense`, `_Passwords`,
  `_SimCmdHostID`, `_HandleInstallKey`, `_DemoMode`, `_DoEndOfDemo`, `_DoMeltdown`, with Elan's
  client library linked in (`elm_hostcode`, `elm_code`, `elm_checksum`, `elm_rad36`,
  `elm_salt`). The HyperLook Edition's is stripped and carries the same library's version
  strings (`elm_client.c` 4.27 10/22/91, `elm_code.c` 4.7 8/28/91). The node check is worked
  out from 2.17 first, then looked for in the HyperLook Edition, as `fmpasswd.py` was for
  FrameMaker.
- **Tenox's patches are small.** 2.17: five bytes, branches at 0x2b08, 0x3208, 0x321c,
  0x12308 and 0x12480; the rest of `sim.tenox` is `sim.dux`, so `patch-sim.py`'s city name fix
  applies to `sim.dux` at the same addresses. With a Multi Player key DUX's license makes
  `_MultiEnabled` equal `_YesYes`, so its `GetScreen` patch should not be needed (to be tried).
  The HyperLook Edition: four branches made `nop`, at 0x48f8, 0x4938, 0x4958 and 0x49ac.

To build it:

1. **The parameter.** SunOS reads the IDPROM when it boots, and the machines here start from
   snapshots of a running SunOS, so writing the IDPROM is not enough. The emulator can answer
   the system call itself: `gethostid` is trap 0 with `%g1` 142 (found in FrameMaker,
   [NEWS-WORKBENCH.md](NEWS-WORKBENCH.md#applications-from-tenoxs-image)), and an override
   there ([SPARCSTATION.md](../SPARCSTATION.md#overrides-at-an-address)) returns the
   parameter's id to every program at once. FrameMaker's passwords stop fitting too, which is
   the same lesson twice.
2. **A key that fits the usual id**, so the plain link shows "Found a valid Node Locked Multi
   Player license" and the changed one melts. No generator for 2.17's keys is known; the check
   is in `sim.dux`, which kept its symbols, and can be worked out as `fmpasswd.py` worked out
   FrameMaker's.
3. **The link**: `hostid=` with any other id, and the as-sold SimCity chosen through the serial
   line, so the guest starts `sim.dux`. How long 2.17's demo lasts is to be measured; the
   HyperLook Edition's is five minutes.
4. **The other players' machines are unlicensed** (Don, 15 December 2026). The snapshot a
   joining player gets is SimCity's head, its windows put there by the host's Add Player, and
   it doesn't run the simulation. It gets an id of its own, so starting SimCity on it runs
   `sim.dux` in DEMO MODE, and a few minutes later the city melts and shocks you. Only the
   starting machine's id has a key. The key generator's source and the built command are on
   the disk, so you can make a key for your own machine. It's a joke wall, easy to knock down,
   and one of the mystery house's puzzles
   ([NEWS-WORKBENCH.md](NEWS-WORKBENCH.md), "Unlock SimCity on a host it doesn't know"). It
   needs:
   - the `hostid` override per machine: the host keeps `55000001`, and each joiner gets
     another id (one for each player, so keys made for it stay good);
   - DUX's originals running: 2.17's `sim.dux` with `patch-sim.py`'s city name fix in place of
     SimCity for X11 5.0, which has no key check, and the HyperLook Edition's `sim.dux`; a key
     for 55000001 in each password file;
   - a generator for each version's node keys, worked out from the binaries as in item 2: a
     Python one for `build.sh`, and a C one built on the machine next to `simcity-keygen`, so
     the player who calls the 800 number can be their own DUX operator.
