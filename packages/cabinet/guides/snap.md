# Snap! in the Machine Room

Snap! is a programming language of blocks you snap together, by Jens Mönig and Brian Harvey at the
University of California, Berkeley, after MIT's Scratch. It is simple enough for a child's first
program and deep enough for a university course: lists, functions as data, recursion, and blocks
you make yourself.

The Snap! on this page is its own release, unchanged, served from this site. What the Machine Room
adds is a way for Snap!'s web blocks to reach the room's machines.

## Reaching the machines

Snap!'s **url** block (in Sensing) reads a web page. Here it also reads the room: a URL that
starts with `titan://` goes to a machine in the room instead of the internet.

With Micropolis beside Snap!, try these in the url block:

| URL | What comes back |
|---|---|
| `titan://micropolis/` | what the city answers |
| `titan://micropolis/0/population` | how many people live there |
| `titan://micropolis/0/funds` | how much money the city has |
| `titan://micropolis/0/year` | the year |
| `titan://micropolis/0/stats` | all of it, as JSON |

The `0` is which city: when several run at once they are numbered from 0, and without a number
it is the first, so `titan://micropolis/population` works too.

The **HTTP** library (File menu, Libraries) can also send commands, to run anything the city's
menus can: a POST to `titan://micropolis/command/sim.speed.fast` speeds the city up, and
`titan://micropolis/command/disaster.monster` sends the monster.

## A first script

1. Drag a **say** block into the scripting area.
2. Drop a **url** block into it, and type `titan://micropolis/0/population`.
3. Click the script. The sprite says how many people live in the city.
4. Put it in a **forever** loop with a **wait 1 secs** block, and watch the city grow as you build
   in Micropolis.

## The other machines

The Apple II, the SPARCstation, the PDP-7 and the PDP-10 open from **The other machines**, each in
a tab of its own.
