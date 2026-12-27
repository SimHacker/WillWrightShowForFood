# Snap! with Micropolis

Snap!, Berkeley's block language by Jens Mönig and Brian Harvey, beside SimCity's simulator, the
GPL Micropolis engine with Don Hopkins' web interface, in one page. Snap! is on the left and the
city on the right. Drag the bar between them to give either more room, or press **Snap!** or
**Micropolis** above them to give one the whole width.

Snap! is its own release, unchanged. The page connects the two.

## How they talk

Three ways, all from ordinary Snap! blocks:

| From | To | How |
|---|---|---|
| The city | Snap! | Each message the city sends ("Fire reported!") is a broadcast. A **when I receive** hat set to the message's words runs when it comes. One set to `micropolis` runs for every message, with its words in the variable **city message**. Every command the city carries out, whoever asked, is a broadcast of `micropolis command`, its id in **city command**. |
| Snap! | The city | A broadcast named for one of the city's commands runs it. **broadcast** `disaster.monster` sends the monster. **broadcast** `tool.apply` **with data** (**list** `road` `60` `50`) builds a road at tile 60, 50, as a click on the map does. The city's answer ("done", or why not, such as "Can't build here") is in **micropolis answer**. |
| Snap! | The city, by URL | The **url** block reads `titan://micropolis/population`, `/funds`, `/year`, or `/stats` for everything as JSON, and runs commands as `titan://micropolis/do/tool.apply?tool=road&x=60&y=50`. |

And these global variables always hold the city now, updated every second: **city population**,
**city funds**, **city year**, **city month**, **city name**, **city score**.

Every command, message and variable is listed in
[../vocabulary/micropolis.md](../vocabulary/micropolis.md): 47 commands (tools, speeds, disasters,
options, the view, the tax rate, and the hidden cellular automata), the city's 57 messages, and
every route.

## Demos

Open them from **Demos** in the outline, no login needed. **Open** loads one, and **Open and run**
also presses the green flag.

| Demo | What it shows | How |
|---|---|---|
| City watcher | the population, said every second | the url block reading `titan://micropolis/0/population` |
| Fire alarm | every message the city sends, as it comes | a when I receive hat on `micropolis`, saying **city message**. Try it, then send a disaster from the city's Disasters panel. |
| Population plot | the population drawn as it grows | the pen, from the variable **city population** |
| Road turtle | the turtle wanders and the city builds road wherever it goes | the url block running `tool.apply` at the tile under the turtle |
| Arsonist | a fire set every so many seconds, 5 to 300, as its slider says (a minute to start) | a broadcast of `disaster.fire`, and a when I receive hat on `Fire reported!` |
| Build by broadcast | a row of road across the middle, then a power plant | broadcasts of `tool.apply` with the list tool, x, y as data |

## Doing more

- **React to the city.** Put a when I receive hat on a message's own words, such as
  `A Monster has been sighted!!`, and have a sprite run, or say something, or broadcast
  `disaster.flood` back. The words of all 57 are in the vocabulary.
- **Build with geometry.** Tiles run from 0 to 119 across and 0 to 99 down. A loop over x and y
  broadcasting `tool.apply` with `res`, `com` or `ind` lays out zones. Zones are 3 by 3, centered
  on the tile given.
- **Run the clock.** Broadcast `sim.speed.fast`, `sim.speed.super-fast` or `sim.toggle-pause`.
- **Play with the city's money.** `egg.money` with an amount adds to the funds; `tax.increase`
  and `tax.decrease` move the tax rate a percent.
- **Graph anything.** **city funds**, **city score** and the rest are plain variables: plot them
  with the pen, or keep them in a list and draw a chart.
- **Save both.** A snapshot from **Snapshots** holds the Snap! project and the city together.

## Where to look

- [../vocabulary/micropolis.md](../vocabulary/micropolis.md): every command with its arguments,
  every message, every variable and route.
- [../vocabulary/README.md](../vocabulary/README.md): how every program in the room talks, and how
  another joins.
- [snap.md](snap.md): Snap! in the Machine Room on its own.
- [Snap!'s manual](https://snap.berkeley.edu/snap/help/SnapManual.pdf), for the language itself.
- The city's commands in its source:
  [micropolisCommands.ts](https://github.com/SimHacker/MicropolisCore/blob/main/apps/micropolis/src/lib/micropolisCommands.ts).
