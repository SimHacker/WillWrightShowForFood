# Snap! with VitaMoo

Snap!, Berkeley's block language by Jens Mönig and Brian Harvey, beside VitaMoo, The Sims'
characters dancing in production numbers, in one page. Snap! is on the left and the show on the
right. Drag the bar between them to give either more room, or press **Snap!** or **VitaMoo** above
them to give one the whole width.

Snap! is its own release, unchanged. VitaMoo is micropolisweb.com/vitamoo/'s own code, mounted in
this page. The page connects the two.

## How they talk

Every change to the show (a formation, the crowd's size, a dance, the camera, a parameter set
bouncing) is a named command, whether a pie menu, a key, a slider or a script makes it. That is
what Snap! and VitaMoo exchange.

| From | To | How |
|---|---|---|
| VitaMoo | Snap! | Every command the show carries out, whoever asked, is a broadcast of `vitamoo` with the command's id as its data, and a broadcast of the id itself (`vitamoo.setFormation`) with its arguments as data. The latest is in **vitamoo command** and **vitamoo arguments**. So a **when I receive** hat set to `vitamoo.setFormation` runs whenever anyone changes the formation. |
| Snap! | VitaMoo | A broadcast named for one of the show's commands runs it, with the broadcast's data as its arguments. **broadcast** `vitamoo.setFormation` **with data** `kaleidoscope`. **broadcast** `vitamoo.setCrowdSize` **with data** `64`. **broadcast** `vitamoo.setFormationParam` **with data** (**list** `spacing` `1.5`). The answer is in **vitamoo answer**. |
| Snap! | VitaMoo, by URL | The **url** block reads `titan://vitamoo/state` (the production, as JSON), `titan://vitamoo/value/show.people`, and runs commands as `titan://vitamoo/do/vitamoo.setCrowdSize?n=64`. |

And these global variables always hold the show now, updated every second: **vitamoo people**,
**vitamoo formation**, **vitamoo choreography**, **vitamoo bpm**, **vitamoo trails**, and
**vitamoo energy** while music plays.

Every command, value and variable is listed in
[../vocabulary/vitamoo.md](../vocabulary/vitamoo.md): 57 commands (scenes, the crowd, formations
and their parameters, dances and choreography, the beat, rigs, trails and scramble suits,
selection, each dancer's size, tempo, place and spin, driving them as turtles, the camera), the
names they take (twelve formations, five ways a parameter moves, six choreographies), and the
values a script can read and set.

## Demos

Open them from **Demos** in the outline, no login needed. **Open** loads one, and **Open and run**
also presses the green flag.

| Demo | What it shows | How |
|---|---|---|
| Show watcher | the crowd, the formation and the choreography, said every second | the variables **vitamoo people**, **vitamoo formation**, **vitamoo choreography**. Change the show in VitaMoo and watch them change. |
| Formation caller | the formations one after another, four seconds each | a broadcast of `vitamoo.setFormation` with each formation as data |
| Crowd pulse | the crowd growing and shrinking at random | a broadcast of `vitamoo.setCrowdSize` with a random number as data |
| What you do | each command VitaMoo carries out, said as it happens | a when I receive hat on `vitamoo`, saying **vitamoo command** and **vitamoo arguments**. Run it, then use VitaMoo's pies and sliders. |

## Doing more

- **Choreograph a number.** A script of broadcasts with waits between them is a routine: a
  formation, a crowd size, `vitamoo.setParamBouncing` on a parameter, `vitamoo.setTrails` on, a
  new formation on the downbeat.
- **Follow the music.** While a song plays, **vitamoo energy** rises and falls with it, and
  **vitamoo bpm** is its tempo. Make the crowd's size or a parameter follow the energy, or change
  formation every sixteen beats.
- **Answer the show.** A when I receive hat on `vitamoo.setFormation` runs whenever anyone picks a
  formation; it can set the trails, or count the changes, or call the next one.
- **Drive a Sim.** `vitamoo.turtleForward` and `vitamoo.turtleTurn` take a dancer's number and a
  distance or angle: a Snap! sprite's path can become a Sim's.
- **Record a performance.** VitaMoo's own Performance panel records every command, whoever sent
  it, so a performance a script ran plays back without the script.
- **Save both.** A snapshot from **Snapshots** holds the Snap! project and the show together.

## Where to look

- [../vocabulary/vitamoo.md](../vocabulary/vitamoo.md): every command with its arguments, the
  names they take, the values, the variables and the routes.
- [../vocabulary/README.md](../vocabulary/README.md): how every program in the room talks, and how
  another joins.
- [vitamoo.md](vitamoo.md): VitaMoo on its own: a first production number and where things are.
- [snap.md](snap.md): Snap! in the Machine Room on its own.
- The show's commands in its source:
  [vitamoo-commands.ts](https://github.com/SimHacker/MicropolisCore/blob/main/apps/vitamoospace/src/lib/vitamoo-commands.ts),
  each a method of
  [MooShowStage](https://github.com/SimHacker/MicropolisCore/blob/main/packages/mooshow/src/runtime/stage.ts).
