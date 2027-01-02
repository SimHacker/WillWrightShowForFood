# HackSpace

*A plan, by Don Hopkins, 1 January 2027. The machines it draws on run in the Machine Room today;
the space and the adventure are not built yet.*

HackSpace is the CraftSpace collection about programming and hacking: the machines, networks and
programs hackers lived in, and how they got there. It sits beside [DemoSpace](../demospace/README.md)
and [CrackSpace](../crackspace/README.md), which are about what hackers made of games and demos;
HackSpace is about the places and the code.

## What is in it

- **The ARPANET map.** Every line of the ARPANET of May 1986, from the table Mike Brescia mailed
  Don from BBN ([reference/arpanet-1986](../../packages/cabinet/reference/arpanet-1986/README.md)),
  drawn as a map you can pan and zoom, each IMP and host a place, and the Machine Room's own
  machines joined to it ([ARPA-GATEWAY.md](../../packages/cabinet/ARPA-GATEWAY.md)).
- **ITS and the AI Lab, recreated.** The Incompatible Timesharing System and Zork run on the
  Machine Room's PDP-10 now ([PDP10.md](../../packages/cabinet/PDP10.md)). The aim is the AI Lab as
  it was, several machines in one room: more than one emulator, sharing memory as the AI Lab's
  machines did, through core links ([CORE-LINKS.md](../../packages/cabinet/CORE-LINKS.md)), with
  their terminals, displays and the people's programs.
- **Programming, live.** The Machine Room's machines are hookable: every instruction, device and
  word reachable while they run, tangent runs to ask what a program would do, listings tied to
  the running code ([KORZ-MACHINES.md](../../packages/cabinet/KORZ-MACHINES.md)). HackSpace is where
  that is the point, not a feature.

## The adventure: from a BBS to the AI Lab

An escape room, as interactive fiction played in emulators: you start at a terminal dialing a
bulletin board, and find your way out onto the ARPANET, into the MIT AI Lab, across to Essex
University, and on to TinyMUD and LambdaMOO.

It is Don's own story first. As a teenager in Maryland he got onto the ARPANET with a phone number
from Bruce's NorthStar BBS: a TIP asked for no password, the ITS machines gave accounts to
whoever asked nicely, and BBN mailed the manual to his house
([TINY-ARPA.md](../../packages/cabinet/TINY-ARPA.md)). The adventure lets anyone do the same, with
the real manuals, the real commands, and the machines that answered.

The stops, each a real system running in the room or joined to it:

1. **The BBS**, on an emulated micro and modem, where the number is.
2. **The TIP**, dialed through tiny-mabell, with its commands from BBN's manual.
3. **MIT-AI, on ITS**, where you ask nicely for an account, and find Zork.
4. **Essex University**, reached over the US/UK gateway, where MUD was born under TOPS-10.
5. **TinyMUD and LambdaMOO**, the MUDs that came after, where the Machine Room's MOOLLM work
   picks up the thread.

The MUDs are rooms of the escape room in their own right. TinyMUD and LambdaMOO already run on the
NeWS workstation, a SPARCstation 2, started at boot (Games, MUDs on its root menu, or the telnet
links on its home page). Each one has something planted in it to discover: a room, an object, a note
left by a wizard, the clue to the next step. TinyMUD's and the MOO's own building commands make
them, in each MUD's database, so finding one means exploring the MUD the way its players did, and
Essex MUD gets the same when two players can be in it at once.

The adventure spans many spaces (the Machine Room's machines, MachineSpace, the Reading Room's
stories), but it goes through HackSpace.

## Steps

1. HackSpace in CraftSpace, with the ARPANET map, ITS, and the machines as things.
2. The ARPANET map drawn from the 1986 table, linked to the running hosts.
3. The BBS-to-ARPANET route working end to end: BBS, TIP, ITS, as TINY-ARPA.md's acceptance test.
4. Essex MUD and the later MUDs on the route, each with a clue planted in its world.
5. The escape room's puzzles and hints, played in the emulators, recorded as journals.
6. The AI Lab with several emulators sharing memory.
