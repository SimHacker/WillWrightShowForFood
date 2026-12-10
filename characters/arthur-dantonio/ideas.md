# Ideas to explore with Arthur D'Antonio III ✈️🎰

*A design session, not a puff piece. Not quotes, and not claims about what Arthur thinks until he
says it himself. Facts about SimAirport and SimCasino come from the Steam pages, lvgamedev.com and
Arthur's public Hacker News comments, as of 10 December 2026.*

## Engine-room segments

1. **Tuning advertisements without whack-a-mole.** His 2017 question to Don, still the hard
   problem: every score is relative to every other, so fixing one object breaks another, and the
   only test is a player's airport weeks later. What helps:
   - **Choose among the top few, not the top one.** The Sims picked at random among the best few
     ([how](https://github.com/SimHacker/moollm/blob/main/designs/korz/korz-prime/examples/sims-advertisements.md#find-best-n-ambiguity-as-a-feature)).
     SimAirport arrived at weighted random selection on its own and found it worked much better.
   - **A test suite of airports.** Run a fixed set of layouts headless for a few simulated days and
     count which objects get used, so a tuning change shows its effects in minutes. Alexander Benz
     does this in Goodies with
     [a simulation lab](../alexander-benz/ADVERTISEMENTS-AND-THE-EVENING-EVERYONE-STARVED.md).
   - **Make every choice explain itself.** Record which advertisement won, its score and the
     runners-up, and "nobody uses the vending machines" becomes a query instead of a mystery.
   - **Advertisements as Korz slots**, each carrying who installed it and able to say why it won
     ([life sims as Korz](https://github.com/SimHacker/moollm/blob/main/designs/korz/case-life-sims.md)).
   - **When to walk away.** Random selection opens another question he raised: when should an
     agent abandon the object it's heading for because a better one has come free?
2. **"Dumb AI" that is working perfectly.** He found that players expect robotic, obvious behavior,
   and read opportunistic agents as stupid. How do you show a player why an agent did something?
   The Sims had thought balloons; Goodies is adding thought bubbles. What would a passenger's look
   like?
3. **Advertisements or planning?** He has pointed people at GOAP, goal-oriented action planning,
   which searches a graph of actions with A* to pick what to do next
   ([2024](https://news.ycombinator.com/item?id=38836579)). The Sims never planned; objects
   advertised and the Sim took the best offer. Where does each approach win, and does a passenger
   with a flight to catch need a plan that a Sim with a full bladder doesn't?
4. **A hundred thousand agents.** Hierarchical flow fields, local A* for the last stretch,
   space-time A* for aircraft, queueing theory at the desks, and instanced rendering. By 2025 he was
   targeting 60,000 to 100,000 agents with steering behaviors, flow fields and RVO2/ORCA obstacle
   avoidance ([2025](https://news.ycombinator.com/item?id=44109080)), up from struggling past
   10,000 in 2017 ([2017](https://news.ycombinator.com/item?id=15413181)). Where did each piece
   come from, and which would he build first next time?
5. **Five pathfinders and reasoning yourself to death.** SimAirport runs about five pathfinding
   approaches, because the clean version that works on paper freezes the game, then needs threads,
   then needs map invalidation across threads, then needs units of different sizes
   ([2018](https://news.ycombinator.com/item?id=16491395)). Two of his own lessons make good
   segments:
   - **Lanes as nodes.** Making each road lane a graph node meant the pathfinder chose the lane,
     and the only way around a jam was to pathfind again
     ([2019](https://news.ycombinator.com/item?id=19589123)). What would he do instead?
   - **Never through a wall.** Agents that bump into each other on smooth paths must still never
     clip through a wall or get stuck, and every fix has to run every frame
     ([2021](https://news.ycombinator.com/item?id=28436555)).
6. **Unity at scale.** He has specific opinions from shipping two games: Unity's ECS should have
   converted existing code automatically and was left to languish
   ([2021](https://news.ycombinator.com/item?id=28451931)); Wwise was "one of the worst decisions
   we made on our debut game release" for a small team
   ([2022](https://news.ycombinator.com/item?id=30957251)); and the real cost of Linux and other
   platforms is in rendering, where the abstractions leak
   ([2022](https://news.ycombinator.com/item?id=32432988)). Don's
   [Unity and JavaScript bridge](https://github.com/SimHacker/bridge) is MIT licensed and his to
   use.

## The business of a small studio

7. **Fighting EA for a name.** What it took to answer the SIMAIRPORT opposition, what a small
   studio should know before filing, and whether the "Sim" in the name was worth it. Only what he
   wants to share. Background:
   [naming a game Sim-something](../will-wright/sources/maxis-licenses-chain-of-custody/naming-a-game-sim-something.md).
8. **Shipping too early, then three more years.** SimAirport reached Early Access in about eleven
   months and, by his account, "was a mess at that point"; about three more years of full-time
   work made it the game it is ([2023](https://news.ycombinator.com/item?id=35141955)). In 2017 he
   thought they had launched about two weeks too early and patched daily
   ([2017](https://news.ycombinator.com/item?id=13899906)). Would he launch early again?
9. **What does Steam optimize for?** He has wondered whether a store that showed players the games
   they'd play for hundreds of hours would sell fewer games
   ([2018](https://news.ycombinator.com/item?id=18595129)), and he has tracked how Steam's
   review-to-sales ratio has shifted over the years
   ([2023](https://news.ycombinator.com/item?id=35141296)).
10. **A casino with no slot-machine economics.** He calls loot boxes and in-app purchases slot
    machines with no possible payout, and says he'll only make games that don't need them
    ([2020](https://news.ycombinator.com/item?id=25413239)). Then he made SimCasino, a game about
    running the real thing, and he still plays live poker in Vegas a few times a year
    ([2022](https://news.ycombinator.com/item?id=32737017)). What did real casinos teach him about
    designing for player behavior, and what did he refuse to put in the game?

## Gags and side trips

11. **SimTapeworm and the contagion test.** Don pitched him SimTapeworm on Hacker News, the game
    Will always wanted and never got approved, plus disease spreading through Vomit Waves as in
    Theme Hospital. Arthur had already built one: a contagion test where a single infected
    passenger deplaned and within minutes hundreds were stumbling around spreading it
    ([the exchange](https://news.ycombinator.com/item?id=35141544)). Does the video still exist?
12. **The airport that can't find his reservation.** His name has an apostrophe and ends in "III".
    Airline agents have spent more than twenty minutes finding his booking, kiosks can't look it
    up, and frequent-flyer miles go missing over the name mismatch
    ([2019](https://news.ycombinator.com/item?id=21491260),
    [2019](https://news.ycombinator.com/item?id=21491958)). A handwriting generator broke on it
    reliably ([2023](https://news.ycombinator.com/item?id=34551412)). Do SimAirport passengers
    ever have apostrophes in their names, and does the check-in desk cope?
13. **SimAirport in the classroom.** Two college professors told him they used SimAirport in their
    courses, and he offered site licenses for educational use
    ([2023](https://news.ycombinator.com/item?id=35499850)). The same road SimCity took to
    classrooms, and Micropolis to One Laptop per Child.

## Pairings

- **[Alexander Benz](../alexander-benz/)**, Goodies: the same advertisement-tuning problem in a
  life sim, and a simulation lab already running.
- **Will Wright**, if he's willing: the person who started this whole family of games, asked what
  he'd do about the vending machines.
- **Amit Patel** of Red Blob Games, if he's willing. Arthur credits his articles for much of
  SimAirport's pathfinding, and Amit had planned a road trip to visit him in March 2020 before the
  pandemic cancelled it ([Amit, 2023](https://news.ycombinator.com/item?id=37717713)). The show
  could be that visit.
- **[Simon Schneegans](../simon-schneegans/)**, Kando: Arthur went looking for Don's take on Kando's
  pie menus ([2024](https://news.ycombinator.com/item?id=39208765)), which makes a short three-way
  segment on menus for builder games.

↑ [README](README.md) · [invitation](invitation.md) · [CHARACTER.yml](CHARACTER.yml)
