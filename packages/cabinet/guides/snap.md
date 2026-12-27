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

The url block can also run anything the city's menus can, with `do`:
`titan://micropolis/0/do/sim.speed.fast` speeds the city up,
`titan://micropolis/0/do/disaster.monster` sends the monster, and
`titan://micropolis/0/do/tool.apply?tool=road&x=60&y=50` builds a road at a tile. What comes back is
the city's answer ("done", or why not, such as "Can't build here").

## Hearing the city

Snap! also hears the city without asking. Every message the city sends ("Fire reported!",
"Population has reached 2,000") is a broadcast: a **when I receive** hat set to the message's own
words runs when it comes, and one set to **micropolis** runs for every message, with its words in
the variable **city message**. And these variables in Variables always hold the city now, updated
every second: **city population**, **city funds**, **city year**, **city month**, **city name**,
**city score**.

## Demos

Open them from **Demos**, no login needed:

- **City watcher** says the population every second, with the url block.
- **Fire alarm** says every message the city sends, as it comes. Try it, then send a disaster
  from Micropolis's Disasters panel.
- **Population plot** draws the population as it grows, with the pen.
- **Road turtle** wanders, and the city builds road wherever it goes.

## A first script

1. Drag a **say** block into the scripting area.
2. Drop a **url** block into it, and type `titan://micropolis/0/population`.
3. Click the script. The sprite says how many people live in the city.
4. Put it in a **forever** loop with a **wait 1 secs** block, and watch the city grow as you build
   in Micropolis.

## With a program beside it

[Snap! with Micropolis](snap-micropolis.md) and [Snap! with VitaMoo](snap-vitamoo.md) put a program
beside Snap! in the same page, talking both ways by Snap!'s own broadcasts. Every name each one
understands is in [../vocabulary/](../vocabulary/README.md).

## The other machines

The Apple II, the SPARCstation, the PDP-7 and the PDP-10 open from **The other machines**, each in
a tab of its own.
