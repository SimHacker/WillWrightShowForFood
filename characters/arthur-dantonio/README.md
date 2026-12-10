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
- **Five pathfinders, not one.** SimAirport runs about five distinct approaches: windowed,
  hierarchical and JPS at several levels, vanilla A*, and cooperative. His advice from building
  them: "sometimes you can 'reason yourself to death' and it's often better to form a high-level
  plan and then give it a try" ([2018](https://news.ycombinator.com/item?id=16491395)).
- **Who may walk where.** Paths carry scopes: is this agent past security, flying first class, a
  staff member with a badge? Moving walkways need their own heuristics
  ([2017](https://news.ycombinator.com/item?id=16038226)).
- **Never through a wall.** After almost ten years of building almost nothing but AI and NPC
  agents, his rule is that agents may bump into each other on smooth paths but must never go
  through a wall or get stuck: "It's a massive can of worms"
  ([2021](https://news.ycombinator.com/item?id=28436555)).
- **The traffic lesson.** Road lanes were modeled as graph nodes instead of capacity on a node, so
  the pathfinder picks the lane, and getting around a jam means pathfinding all over again
  ([2019](https://news.ycombinator.com/item?id=19589123)).
- **Crowds on the GPU.** Everything is rendered as if it were full 3D, skipping the engine's 2D
  features, because "finding fun mechanics that add to CPU load is awfully easy"
  ([2019](https://news.ycombinator.com/item?id=19874655)). With instanced drawing he gets more than
  100,000 moving sprites at over 100 frames a second
  ([2022](https://news.ycombinator.com/item?id=31255762)), and he walked the developer of Academia:
  School Simulator through the same technique, up to a million sprites
  ([Coffee Brain Games, 2022](https://coffeebraingames.wordpress.com/2022/10/04/sorting-a-million-sprites/)).

## Early Access, honestly

SimAirport reached Early Access in about eleven months, roughly twenty person-months, while he and
Rob learned a new language and what a game engine really was. "SimAirport was really not very good
when we initially released it -- definitely rushed to release, far too early." About three more
years of full-time development made it a much better game. "I wish I could work on SimAirport
forever." ([2023](https://news.ycombinator.com/item?id=35141955)) In October 2017, clean-slate tests
struggled past about 10,000 agents in motion, and players on fast machines could run about 3,000
passengers before the frame rate dropped
([2017](https://news.ycombinator.com/item?id=15413181)). They read their way forward: "We've read more research the last year or two than we did through all of school
and the first ~10-15 years of our careers combined!"
([2017](https://news.ycombinator.com/item?id=14527698))

## A casino game from a slot-machine critic

In 2020 he called mobile in-app purchases "slot machines with no monetary reward possible", and said
he would only make games if he could do it "without resorting to slot machine monetization tactics"
([2020](https://news.ycombinator.com/item?id=25413239)). A year later he shipped SimCasino, a game
about running a casino, sold once for a fixed price. His favorite thing to tell people about making
games is the reviews: players who paid under $30 and got hundreds of hours out of it, and the flip
side, a negative review from someone with hundreds of hours who also paid under $30
([2023](https://news.ycombinator.com/item?id=37268017)).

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
When Simon Schneegans's Kando pie menus came up on Hacker News, Arthur came to the thread hoping
Don "had seen it & commented already"
([2024](https://news.ycombinator.com/item?id=39208765)); see [Simon's room](../simon-schneegans/).

Show ideas: [`ideas.md`](ideas.md). Invitation: [`invitation.md`](invitation.md). He would pair
well with [Alexander Benz](../alexander-benz/), who is tuning the same kind of AI in Goodies.

## Outside the games

He's an aviation fan who in 2014 followed AVHerald and LiveATC and hoped to finish his private
pilot's license ([2014](https://news.ycombinator.com/item?id=7370446)). He builds things at home and
writes them up: [the buttons](https://dantonio.info/projects/the-buttons/), a Stream Deck that lets
his kids take turns choosing the music
([2022](https://news.ycombinator.com/item?id=31554565)), and a
[ten-minute Corsi-Rosenthal box](https://dantonio.info/projects/10-minute-corsirosenthal-box/)
air purifier, sealed with hot glue instead of tape
([2023](https://news.ycombinator.com/item?id=36235322)).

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
