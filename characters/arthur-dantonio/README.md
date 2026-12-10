# Arthur D'Antonio III ✈️🎰 *(SimAirport, SimCasino)*

*Portrayal of a real friend and interview candidate, written by Don, not Arthur.*
[Portrayal standards](../../schemas/portrayal-standards.md)

## Who

**Arthur D'Antonio III** co-founded [LVGameDev](https://lvgamedev.com/) in Las Vegas with his
partner Rob, as a [pivot from web development](https://news.ycombinator.com/item?id=15412746).
Their first game, [**SimAirport**](https://store.steampowered.com/app/598330/SimAirport/), reached
Steam Early Access on 6 March 2017, about eleven months after they started, while they were also
learning a new language and a game engine. It left Early Access on 28 February 2020 and runs on
Windows, macOS and Linux, and later Xbox. [**SimCasino**](https://store.steampowered.com/app/1158420/SimCasino/)
followed on 16 November 2021.

The games came from Theme Park, which he calls "the most memorable & engaging gameplay experience
I've ever had" ([2020](https://news.ycombinator.com/item?id=24377426)), and Prison Architect, a
"huge inspiration" ([2017](https://news.ycombinator.com/item?id=13899906)). More than 80,000 players have put over 20 hours into
SimAirport, and about 20,000 over 100
([his count, 2023](https://news.ycombinator.com/item?id=35141740)).

## The engine room

SimAirport is a crowd of agents deciding for themselves, at a scale The Sims never had to handle.
From Arthur's public comments:

- **Opportunistic passengers.** Agents choose by needs-based utility scoring, with "attenuated
  delta" scores for actions and objects, which he says is "largely based on prior work,
  substantial portions of which I believe can be (at least largely) attributed to Don Hopkins"
  ([2022](https://news.ycombinator.com/item?id=31798955)). Players learn to build for the
  passengers: "why are they missing X? Oh, because they're walking Z distance to the nearest
  bathroom!" ([2020](https://news.ycombinator.com/item?id=22853394))
- **Paths at scale.** Long trips use hierarchical flow fields over sectors and sub-sectors, and
  the last stretch uses local A* ([2020](https://news.ycombinator.com/item?id=22850863),
  [2024](https://news.ycombinator.com/item?id=40189261)). He credits Amit Patel's Red Blob Games
  articles: SimAirport and SimCasino "very likely wouldn't be the same" without them
  ([2023](https://news.ycombinator.com/item?id=37705036)).
- **Aircraft that don't oscillate.** Cooperative pathfinding with David Silver's WHCA* gave routes
  players found too far from optimal, so taxiing aircraft now run A* over a space-time graph, first
  come first served ([2020](https://news.ycombinator.com/item?id=24387239)).
- **Queues as the real thing.** One queue per desk, one for many desks, or anything in between,
  modeled on queueing theory ([2019](https://news.ycombinator.com/item?id=18986291)).
- **Crowds on the GPU.** Instanced sprite rendering, which he walked the developer of Academia:
  School Simulator through, up to a million sprites
  ([Coffee Brain Games, 2022](https://coffeebraingames.wordpress.com/2022/10/04/sorting-a-million-sprites/)).

## The trademark

EA opposed the SIMAIRPORT trademark in 2017. LVGameDev answered, EA withdrew, and the mark was
registered in 2018. "We fought EAs opposition to the trademark and won; we did the same for the
SimCasino trademark." ([2023](https://news.ycombinator.com/item?id=38035954)) The record, and what
it means for anyone naming a game Sim-something:
[naming a game Sim-something](../will-wright/sources/maxis-licenses-chain-of-custody/naming-a-game-sim-something.md).

## Why Arthur belongs in the show

He wrote to Don in 2017, a few weeks after Don posted The Sims design documents, with the question
every advertisement-driven sim runs into: how do you tune advertisements without playing
whack-a-mole? He has since shipped two games built on the approach The Sims started, at crowd
scale, and he knows firsthand what happens when thousands of agents all want the bathroom at once.

Show ideas: [`ideas.md`](ideas.md). Invitation: [`invitation.md`](invitation.md). He would pair
well with [Alexander Benz](../alexander-benz/), who is tuning the same kind of AI in Goodies.

## Follow LVGameDev

| Channel | Link |
|---------|------|
| **Studio** | [lvgamedev.com](https://lvgamedev.com/) |
| **SimAirport** | [Steam](https://store.steampowered.com/app/598330/SimAirport/) |
| **SimCasino** | [Steam](https://store.steampowered.com/app/1158420/SimCasino/) |
| **Community** | [r/SimAirport](https://www.reddit.com/r/SimAirport/) |

---

*Machine-readable:* [`CHARACTER.yml`](CHARACTER.yml) · [`GLANCE.yml`](GLANCE.yml)

↑ [characters](../INDEX.yml)
