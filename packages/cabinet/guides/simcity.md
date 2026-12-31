# Every SimCity in the Machine Room

Will Wright's SimCity, on each machine it was made for, running in the browser. The rooms go
from the Commodore 64 he began it on, through the IBM PC and the NeWS and X11 versions Don
Hopkins made at DUX Software, to Micropolis, the open source simulator, in the browser itself.

- [SimCity for the Commodore 64](https://hyperties.org/machine/machines/commodore-64/simcity-c64/)
  (Maxis, 1989), on VirtualC64.
- [SimCity for DOS 1.07](https://hyperties.org/machine/machines/ibm-pc/simcity-dos/) (Maxis,
  1990), on PCjs's IBM PC AT.
- [SimCity for the NES](https://hyperties.org/machine/machines/nes/simcity-nes/) (Nintendo,
  unreleased prototype, 1990), on the Korz NES.
- [SimCity, HyperLook Edition, on HyperLook Funtime](https://hyperties.org/machine/systems/news-workstation/simcity-funtime/)
  (DUX Software, 1992), on NeWS on a SPARCstation, open to HyperLook's stack editor, and
  [playing Detroit 1972](https://hyperties.org/machine/systems/news-workstation/simcity-funtime/detroit/).
- [Multi Player SimCity for X11](https://hyperties.org/machine/systems/news-workstation/simcity-x11/play/)
  (DUX Software, 1994), rebuilt from source, for several players on several screens.
- [Micropolis](https://hyperties.org/machine/applications/micropolis-mounted/), SimCity's own
  simulator under the GPL, with pie menus, and
  [with Snap!](https://hyperties.org/machine/applications/snap-micropolis/), whose scripts read
  the city and run its commands.

## The Commodore 64, where it began

Will Wright began SimCity on the Commodore 64. It grew out of the terrain editor he wrote for his
first game, Raid on Bungeling Bay (1984): he found building the islands more fun than bombing
them. Maxis shipped the Macintosh and Amiga versions first, in 1989, and the C64 version later
that year.

The C64 version is the smallest SimCity: no police or fire stations, no stadiums, no meltdowns.
The Machine Room's disk is the original, SIMCITY1.1, with all eight scenarios. It loads from a
1541 drive on Dirk W. Hoffmann's VirtualC64, in mithrendal's browser port, at full speed until
SimCity is up: about five seconds.

To play it, click the screen so the keys go to the C64. Tab switches the arrow keys between the
joystick in port 2, with Space as its fire button, and the C64's cursor keys. On the edit screen
the joystick moves the white box over the map, and a tap of fire zooms into the map screen there;
held, fire acts again and comes back out. The cursor keys choose among the icons along the bottom,
and Return zooms in as well. On the map screen the joystick scrolls the city.

## The NES, the one Nintendo never released

Nintendo made a SimCity for the NES alongside its Super NES version, redesigned with Will Wright and
Shigeru Miyamoto, showed it once at the Winter CES in January 1991, and never released it. The Video
Game History Foundation recovered the prototype of 20 December 1990, and it runs on the Machine
Room's own NES, the Korz NES
([NES SimCity](https://hyperties.org/machine/machines/nes/simcity-nes/)).

Its screen angel types the city's name and your favorite word for you, from a text field or a pie
of names and words, presses any button you click, and gives the city screen a pie menu of tools.
CaH4e3's commented disassembly of the game comes with it.

## The IBM PC, and the Red Sheet

SimCity for DOS 1.07 runs in EGA color on an IBM PC AT, on Jeff Parsons's PCjs, with a Microsoft
mouse. Its disk was built from the program's files, and installed by its own installer.

Now and then SimCity asks a copy protection question: the name or population of the city at a
page, row and column of its Red Sheet, a dark red card printed so it couldn't be photocopied. A
wrong answer brings disasters. The page's screen angel answers for you. It reads the question
from the screen, looks the city up, types the answer and presses Continue, saying what it does.

## NeWS, HyperLook and X11

In 1992 Don Hopkins ported SimCity to NeWS for DUX Software, with its interface built of HyperLook
stacks, Arthur van Hoff's hypermedia system written in PostScript. On HyperLook Funtime the same
game is plain PostScript again, and every window is open to the stack editor: buttons, pictures
and maps can be moved, changed and scripted while the city runs.

Multi Player SimCity for X11 (1994) is the Tcl/Tk SimCity that grew into SimCityNet. Its Add
Player menu puts another player's windows on another X display, so several people build one city.
The Machine Room runs it on one screen, on two, and for a player invited by link.

## Micropolis

When SimCity's source was released under the GPL in 2008, as Micropolis, its simulator became
anyone's to build on. Don's web edition runs the engine in the browser, with a new interface of
pie menus, panels and speech. In the Snap! room the same city is read and driven by blocks.

## Next: the Time Capsule

The versions share Maxis's city file format, or something close to it, so one city can travel
between them. The plan is a city that goes forward through every version, played and edited a
while on each, and back again to 1989: the SimCity Time Capsule. The Machine Room's own
TypeScript tools read the same files, so the city can be mapped and edited outside the game too.
