# Micropolis's vocabulary

Every name a script can use with Micropolis in the Machine Room: the commands it runs, the messages it sends, the variables Snap! gets and the `titan://micropolis/` routes. The lists are what the running game answers (`titan://micropolis/commands` gives the commands as JSON, with their arguments); they come from its source, [micropolisCommands.ts](https://github.com/SimHacker/MicropolisCore/blob/main/apps/micropolis/src/lib/micropolisCommands.ts) and [engineMessages.ts](https://github.com/SimHacker/MicropolisCore/blob/main/apps/micropolis/src/lib/engineMessages.ts). How they reach Snap! is in [README.md](README.md); a guided tour is [../guides/snap-micropolis.md](../guides/snap-micropolis.md).

## Commands

Run one from Snap! by broadcasting its id, with its arguments as the broadcast's data: one value, or a list of them in the order below. `tool.apply` with the list `road`, `60`, `50` builds a road at tile 60, 50. The same command from the url block is `titan://micropolis/do/tool.apply?tool=road&x=60&y=50`. The answer ("done", or why not) goes in the variable **micropolis answer**.

| Command | What it does | Arguments |
|---|---|---|
| `tool.apply` | Use a tool at a tile, as a click on the map does | tool: one of `query`, `bulldoze`, `wire`, `road`, `rail`, `res`, `com`, `ind`, `park`, `police`, `fire`, `stadium`, `coal`, `nuclear`, `seaport`, `airport` — The tool<br>x (integer) — Tile column<br>y (integer) — Tile row |
| `sim.toggle-pause` | Pause / Resume | — |
| `sim.speed.super-slow` | Run the city at Super Slow: about 2 steps a second | — |
| `sim.speed.slow` | Run the city at Slow: about 3 steps a second | — |
| `sim.speed.normal` | Run the city at Normal: about 10 steps a second | — |
| `sim.speed.fast` | Run the city at Fast: about 30 steps a second | — |
| `sim.speed.faster` | Run the city at Faster: about 60 steps a second | — |
| `sim.speed.quite-fast` | Run the city at Quite Fast: about 120 steps a second | — |
| `sim.speed.super-fast` | Run the city at Super Fast: about 240 steps a second | — |
| `sim.speed.ultra-fast` | Run the city at Ultra Fast: about 600 steps a second | — |
| `sim.speed.flat-out` | Run the city at Flat Out: about 3000 steps a second | — |
| `disaster.monster` | Make a monster happen now | — |
| `disaster.fire` | Make a fire happen now | — |
| `disaster.flood` | Make a flood happen now | — |
| `disaster.meltdown` | Make a meltdown happen now | — |
| `disaster.tornado` | Make a tornado happen now | — |
| `disaster.earthquake` | Make a earthquake happen now | — |
| `options.set` | Turn one of the city's options on or off | option: one of `auto-budget`, `auto-bulldoze`, `auto-goto`, `disasters`, `sound`, `animation`, `messages`, `notices` — The option<br>on (boolean) — On or off |
| `options.level` | Easy, medium or hard | level: one of `easy`, `medium`, `hard` — The level |
| `city.generate-random` | Generate Random City | — |
| `tile-set.next` | Next Tile Set | — |
| `tile-set.previous` | Previous Tile Set | — |
| `tile-set.set` | Draw the city in one of its tile sets | set: one of `classic`, `monochrome`, `asia`, `earth`, `future`, `medieval`, `moon`, `snow`, `wild-west`, `motherboard` — The tile set |
| `tile-layer.next` | Next Tile Layer | — |
| `tile-layer.previous` | Previous Tile Layer | — |
| `egg.zap` | Run one of the hidden cellular automata on the city: melt runs it together, eco makes patterns that crawl | rule: one of `melt`, `eco` — melt or eco |
| `egg.stop` | Stop the zap and go back to simulating the city | — |
| `egg.offset` | Shift every tile number the zap works on, from 0 to 959; drawn back, so it shows only as the zap runs | offset (integer) — From 0 to 959 |
| `egg.money` | A money cheat: add to the city's funds, or take away with a negative amount | amount (integer) — Dollars to add |
| `egg.fund` | SimCity's own cheat: $10,000, and one time in four an earthquake | — |
| `egg.all-disasters` | Every disaster at once; any that cannot happen now says why | — |
| `egg.mega-quake` | Rises slowly, pounds and falls, scattering fires as it shakes, and leaves nothing solid: rubble and embers | — |
| `egg.stop-quake` | Stop the mega earthquake at once; what it broke stays broken | — |
| `egg.quake-energy` | How hard the mega earthquake shakes and how much of the city falls, from 1 to 10; at 10 nothing solid is left | energy (integer) — From 1 to 10 |
| `egg.quake-duration` | How many seconds the mega earthquake lasts, from 3 to 30 | seconds (integer) — From 3 to 30 |
| `egg.flow` | What the melt adds at every tile, every step, from -128 to 128 | flow (integer) — From -128 to 128 |
| `egg.edges` | What is beyond the map's edges, and whether each step reads the last | edges: one of `wrap`, `fixed`, `repeat`, `wrap-only`, `none` — How the edges behave |
| `egg.steps` | How many melt steps each tick, from 1 to 10 | steps (integer) — From 1 to 10 |
| `view.pan-left` | Pan Left | — |
| `view.pan-right` | Pan Right | — |
| `view.pan-up` | Pan Up | — |
| `view.pan-down` | Pan Down | — |
| `view.zoom-in` | Zoom In | — |
| `view.zoom-out` | Zoom Out | — |
| `tax.decrease` | Decrease Tax | — |
| `tax.increase` | Increase Tax | — |
| `recorder.mark` | Safe diagnostic command for testing command recording without mutating simulator state. | — |

## Messages

Each message the city sends is a broadcast of its own words (a **when I receive** hat set to `Fire reported!` runs on a fire), and `micropolis` with the words as its data; the latest is in **city message**. Every command the city carries out, whoever asked (a click, a key, a pie, a script), is a broadcast of `micropolis command` with the command's id as its data, and is in **city command**.

| Number | Words |
|---|---|
| 1 | More residential zones needed. |
| 2 | More commercial zones needed. |
| 3 | More industrial zones needed. |
| 4 | More roads required. |
| 5 | Inadequate rail system. |
| 6 | Build a Power Plant. |
| 7 | Residents demand a Stadium. |
| 8 | Industry requires a Sea Port. |
| 9 | Commerce requires an Airport. |
| 10 | Pollution very high. |
| 11 | Crime very high. |
| 12 | Frequent traffic jams reported. |
| 13 | Citizens demand a Fire Department. |
| 14 | Citizens demand a Police Department. |
| 15 | Blackouts reported. Check power map. |
| 16 | Citizens upset. The tax rate is too high. |
| 17 | Roads deteriorating, due to lack of funds. |
| 18 | Fire departments need funding. |
| 19 | Police departments need funding. |
| 20 | Fire reported! |
| 21 | A Monster has been sighted!! |
| 22 | Tornado reported!! |
| 23 | Major earthquake reported!!! |
| 24 | A plane has crashed! |
| 25 | Shipwreck reported! |
| 26 | A train crashed! |
| 27 | A helicopter crashed! |
| 28 | Unemployment rate is high. |
| 29 | YOUR CITY HAS GONE BROKE! |
| 30 | Firebombing reported! |
| 31 | Need more parks. |
| 32 | Explosion detected! |
| 33 | Insufficient funds to build that. |
| 34 | Area must be bulldozed first. |
| 35 | Population has reached 2,000. |
| 36 | Population has reached 10,000. |
| 37 | Population has reached 50,000. |
| 38 | Population has reached 100,000. |
| 39 | Population has reached 500,000. |
| 40 | Brownouts, build another Power Plant. |
| 41 | Heavy Traffic reported. |
| 42 | Flooding reported!! |
| 43 | A Nuclear Meltdown has occurred!!! |
| 44 | They're rioting in the streets!! |
| 45 | Started a New City. |
| 46 | Restored a Saved City. |
| 47 | You won the scenario. |
| 48 | You lose the scenario. |
| 49 | About Micropolis. |
| 50 | Dullsville scenario. |
| 51 | San Francisco scenario. |
| 52 | Hamburg scenario. |
| 53 | Bern scenario. |
| 54 | Tokyo scenario. |
| 55 | Detroit scenario. |
| 56 | Boston scenario. |
| 57 | Rio de Janeiro scenario. |
| 1000 | You have started playing CITY NAME. (the page's own, once when a city starts) |

## Variables

Kept in Snap!'s global variables, updated every second: **city population**, **city funds**, **city year**, **city month**, **city name**, **city score**; and as things happen, **city message**, **city command** and **micropolis answer**.

## titan://micropolis/

| Route | What comes back |
|---|---|
| `/` | this list |
| `/commands` | every command, as JSON: id, label, group, description, arguments |
| `/stats` | the city now, as JSON: name, date, funds, population, score, tax |
| `/population`, `/funds`, `/score`, `/year`, `/month`, `/name`, `/tax` | each one alone, as text |
| `/ticks` | the simulator clock |
| `/city.cty` | SimCity's own city file |
| `/city.mop` | the city with each tile's tile set |
| `/city.yml` | the screen, the view and the recent messages |
| `/do/ID?name=value&...` | runs a command, its arguments from the query; answers in words |
| `POST /command/ID` | runs a command, its context as a JSON body (`{"args":{...}}`); answers as JSON |

With several cities on a page, `titan://micropolis/1/...` is the second; without a number it is the first.
