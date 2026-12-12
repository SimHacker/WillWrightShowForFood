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

- **From Tcl.** SimCity for X11's Tk has `filehandler`, which its chat and its `ListenTo` port
  already use (`filehandler $sock r HearFrom`): it calls a proc when a file is readable, so a
  reply arrives as an event, and the game doesn't wait for it. Opening the port is
  `open /dev/ttyb r+` and an `exec stty` on it for raw mode, to try on Tcl 6.
- **From NeWS**, `(/dev/ttyb) (r) file` and the like, so HyperLook stacks and PSIBER can use the
  same channel; and from a shell script with `echo` and `read`.
- **The carrier.** The emulator holds ttyb's DCD on, so an open never waits for a modem.
- **The lines** are words, a request number first, so replies can be matched and events told
  apart: `7 screen-show 1` is answered `7 ok`, or `7 error nobody-there`, and the page can send
  `- watching 1 Bob` unasked. Tcl splits these with `lindex`, and the page with a split on
  spaces, with braces for a word that has spaces.
- **One owner.** Only one program can hold the port. SimCity can hold it at first. Later a
  small relay on the guest holds it and takes connections on a local TCP port, which
  SimCity's Tk (`connect`) and NeWS can both open; when the LANCE carries traffic, the relay's
  far end moves from ttyb to the network ([VIRTUAL-NETWORK.md](../VIRTUAL-NETWORK.md)) and no
  client changes.

What it is for:

- **Open on My Other Screen**, done properly. SimCity tells the page which screen it opened a
  head on, and the page shows that screen: beside the first, in a tab of its own, or in the
  browser of the player it is for. The page can also say which screens are being watched and
  by whom, so the menu offers "Open on Bob's screen" rather than probing.
- **The city for the floor**: its name, date, funds and population a few times a minute, for
  the table's card on the floor ([VIRTUAL-NETWORK.md](../VIRTUAL-NETWORK.md)); and saving a city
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
In 2.17 for X11 it is all on the disk, in DUX's `sim.dux` and its Tcl:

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
