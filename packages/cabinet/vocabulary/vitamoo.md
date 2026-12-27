# VitaMoo's vocabulary

Every name a script can use with VitaMoo in the Machine Room: the commands it runs, what it tells as it runs them, the values a script can read and set, the variables Snap! gets and the `titan://vitamoo/` routes. The commands are what the running show answers (`titan://vitamoo/commands`); each is a method of the stage, `MooShowStage` in [stage.ts](https://github.com/SimHacker/MicropolisCore/blob/main/packages/mooshow/src/runtime/stage.ts), listed in [vitamoo-commands.ts](https://github.com/SimHacker/MicropolisCore/blob/main/apps/vitamoospace/src/lib/vitamoo-commands.ts). How they reach Snap! is in [README.md](README.md); a guided tour is [../guides/snap-vitamoo.md](../guides/snap-vitamoo.md).

## Commands

Run one from Snap! by broadcasting its id, with its arguments as the broadcast's data: one value, or a list of them in the order below. `vitamoo.setCrowdSize` with `64` makes the crowd 64; `vitamoo.setFormationParam` with the list `spacing`, `1.5` sets a parameter. The same from the url block is `titan://vitamoo/do/vitamoo.setCrowdSize?n=64` (the query's values in order). The answer goes in the variable **vitamoo answer**.

Arguments marked *object* take a JSON object, not a list: send those as `POST titan://vitamoo/command/ID` with the body `{"args":{"a":[...]}}`, from the Web services library's request block.

| Command | What it does | Arguments |
|---|---|---|
| `vitamoo.setScene` | Choose a scene (Scene) | sceneIndex (number) |
| `vitamoo.setCharacterSolo` | Show one character (Scene) | charIndex (number) |
| `vitamoo.setCrowdSize` | Number of people (Production) | n (number) |
| `vitamoo.setFormation` | Formation (Production) | id (a formation below, or nothing for none) |
| `vitamoo.stepFormation` | Next formation (Production) | dir (number) |
| `vitamoo.setFormationParam` | Set a formation parameter (Parameters) | key (string), value (number) |
| `vitamoo.setParamMotion` | How a parameter moves (Parameters) | key (string), motion (one of the motions below) |
| `vitamoo.setParamRange` | A parameter's limits (Parameters) | key (string), lo (number), hi (number) |
| `vitamoo.setParamRate` | A parameter's speed (Parameters) | key (string), rate (number) |
| `vitamoo.setParamBeat` | A parameter's speed from a tapped beat (Parameters) | key (string), beatSeconds (number), downbeat = true |
| `vitamoo.setParamBouncing` | Bounce a parameter (Parameters) | key (string), on (boolean) |
| `vitamoo.resetParam` | Reset a parameter (Parameters) | key (string) |
| `vitamoo.toggleBounceAll` | Bounce every parameter (Parameters) | — |
| `vitamoo.focusParam` | Choose the parameter to play (Parameters) | dir (number) |
| `vitamoo.nudgeParam` | Turn the chosen parameter (Parameters) | steps (number) |
| `vitamoo.setGlide` | Glide time (Production) | seconds (number) |
| `vitamoo.setRipple` | Ripple (Production) | fraction (number) |
| `vitamoo.setChoreography` | Choreography (Dance) | id (one of the choreographies below) |
| `vitamoo.stepChoreography` | Next choreography (Dance) | dir (number) |
| `vitamoo.setSequence` | Sequence of dances (Dance) | s *object*: `{"dances":[...],"rule":"arms","count":4,"offset":0}`, any of them |
| `vitamoo.stepEveryoneDance` | Everyone to the next dance (Dance) | dir (number) |
| `vitamoo.crossfadeAnimation` | Change a dance (Dance) | animName (string), actor (number), ms = 400 |
| `vitamoo.setDances` | Change many dances at once (Dance) | dances (list of dance names, one a dancer; empty leaves that one), ms = 300 (the crossfade) |
| `vitamoo.setAnimation` | Set a skill (Dance) | animName (string), actorIndex (number or list of numbers, optional) |
| `vitamoo.replaceActorCharacter` | Change a Sim's template (Dancers) | actorIndex (number), charIndex (number) |
| `vitamoo.setBeat` | The show's beat (Beat) | bpm (number) |
| `vitamoo.setBeatLock` | Lock moving parameters to the beat (Beat) | on (boolean) |
| `vitamoo.setValue` | Set any value by its path (Values) | path (string), v (number) |
| `vitamoo.setRigWeight` | Fade a rig in or out (Rigs) | id (string), weight (number) |
| `vitamoo.defineRig` | Define a rig (Rigs) | rig *object* |
| `vitamoo.crossfadeRigs` | Crossfade to a set of rig weights (Rigs) | weights *object* (`{"rigId":1}`), seconds = 2, exclusive = true |
| `vitamoo.nudgeConcept` | A step through conceptual space (Rigs) | id (string), steps = 1 |
| `vitamoo.setTrails` | Trails (Picture) | on (boolean), fade (number, optional) |
| `vitamoo.setScramble` | Scramble suits (Picture) | on (boolean), every (number, optional) |
| `vitamoo.selectActor` | Select a Sim (Selection) | idx (number) |
| `vitamoo.toggleSelected` | Add or remove a Sim from the selection (Selection) | i (number) |
| `vitamoo.selectAll` | Select everyone (Selection) | — |
| `vitamoo.selectNone` | Select nobody (Selection) | — |
| `vitamoo.invertSelection` | Invert the selection (Selection) | — |
| `vitamoo.selectEvery` | Select every nth (Selection) | every (number), from = 0 |
| `vitamoo.setActorScale` | Size (Dancers) | actor (number), scale (number) |
| `vitamoo.setActorTempo` | Tempo (Dancers) | actor (number), tempo (number) |
| `vitamoo.setActorPhase` | Phase (Dancers) | actor (number), phase (number) |
| `vitamoo.setActorDirection` | Facing (Dancers) | actor (number), degrees (number) |
| `vitamoo.setActorPosition` | Place (Dancers) | actor (number), x (number), z (number) |
| `vitamoo.setActorSpin` | Spin speed (Dancers) | actor (number), degreesPerFrame (number) |
| `vitamoo.kickSpin` | Spin like a top (Dancers) | actor (number), degreesPerFrame (number) |
| `vitamoo.startSlide` | Pick up a Sim to slide (Dancers) | actor (number), clientX (number, optional), clientY (number, optional) |
| `vitamoo.turtleForward` | Forward, as a Logo turtle (Driving) | actor (number), distance (number) |
| `vitamoo.turtleTurn` | Turn right, as a Logo turtle (Driving) | actor (number), degrees (number) |
| `vitamoo.setDrive` | Keep moving: speed and turn (Driving) | actor (number), speed (number), turn (number) |
| `vitamoo.moonwalk` | Moonwalk (Driving) | actor (number), on (boolean), speed = 1.4 |
| `vitamoo.setDriveMode` | Drive mode: arrows drive the Sims (Driving) | on (boolean) |
| `vitamoo.setCameraMode` | Camera: stage, eyes or follow (Camera) | mode *object* (see Camera modes), eyeLean (number, optional) |
| `vitamoo.lookAtActor` | Look at a Sim (Camera) | actor (number) |
| `vitamoo.setCameraOrbit` | Camera orbit (Camera) | o *object*: `{"rotY":30,"rotX":15,"zoom":160}`, any of them |
| `vitamoo.togglePause` | Pause (Camera) | — |

### Names the commands take

**Formations** (`vitamoo.setFormation`): `sunflower` (Sunflower spiral), `rings` (Rings), `block` (Block), `chorus` (Chorus line), `wave` (Wave), `kaleidoscope` (Kaleidoscope), `couples` (Couples), `contra` (Contra lines), `square` (Square dance), `circle-couples` (Circle of couples), `soul-train` (Soul Train line), `scatter` (Scatter).

**How a parameter moves** (`vitamoo.setParamMotion`): `still` (Stays where you put it), `bounce` (Back and forth between its limits, turning sharply at each), `wrap` (Up to the top limit, then straight back to the bottom, and on), `smooth` (Back and forth, slowing into each limit like a pendulum), `drift` (Wanders at random between its limits).

**Choreographies** (`vitamoo.setChoreography`): `keep` (As they are), `unison` (In unison), `groups` (By group), `alternate` (Alternating), `shuffle` (Shuffled), `sequence` (Sequence).

**Sequence rules** (`vitamoo.setSequence`): `arms`, `runs`, `bands`.

**Camera modes** (`vitamoo.setCameraMode`): an object, `{"kind":"orbit"}`, `{"kind":"eyes","actor":3}` or `{"kind":"follow","actor":3}`.

A formation's own parameters (spacing, angle, spin, facing and the rest) are named in the show's state: `titan://vitamoo/state` lists them under `params`, each with its key, range and value.

## Values

Read one with `titan://vitamoo/value/PATH`, set one with the command `vitamoo.setValue` and the list `PATH`, number. `titan://vitamoo/values` lists them all with their ranges. While music plays there are also `music.*` values (its energy and the rest).

| Path | What | Range |
|---|---|---|
| `concept.exciting` | More exciting | -2 to 2 |
| `concept.funky` | Funkier | -2 to 2 |
| `concept.ringy` | Ringier | -2 to 2 |
| `show.speed` | Dance speed | 0 to 3 |
| `show.glide` | Glide | 0 to 5 |
| `show.trails.fade` | Trails fade | 0 to 0.5 |
| `show.people` | People | 1 to 1024 |
| `camera.zoom` | Camera distance | 4 to 2500 |
| `camera.rotY` | Camera around | 0 to 360 |
| `camera.rotX` | Camera tilt | -89 to 89 |

## What it tells

Every command the show carries out, whoever asked (a pie, a key, a slider, a playback, a script), is a broadcast of `vitamoo` with the command's id as its data, and, unless Snap! asked for it, a broadcast of the id itself with its arguments as JSON in the data. The latest is in **vitamoo command** and **vitamoo arguments**. So a **when I receive** hat set to `vitamoo.setFormation` runs whenever anyone changes the formation.

## Variables

Kept in Snap!'s global variables, updated every second: **vitamoo people**, **vitamoo formation**, **vitamoo choreography**, **vitamoo bpm**, **vitamoo trails**, **vitamoo energy** (0 when nothing plays); and as things happen, **vitamoo command**, **vitamoo arguments** and **vitamoo answer**.

## titan://vitamoo/

| Route | What comes back |
|---|---|
| `/` | this list |
| `/state` | the production now, as JSON: people, formation and its parameters, choreography, trails, beat, rigs |
| `/commands` | every command, as JSON: id, label, group |
| `/values` | every value by its path, with its range |
| `/value/PATH` | one value, as text |
| `/show.json` | the whole show, as a snapshot holds it |
| `/do/ID?a=1&b=x` | runs a command, its arguments the query's values in order; answers in words |
| `POST /command/ID` | runs a command, its context as a JSON body (`{"args":{"a":[...]}}`); answers as JSON |
