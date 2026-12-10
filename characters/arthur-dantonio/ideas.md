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
3. **A hundred thousand agents.** Hierarchical flow fields, local A* for the last stretch,
   space-time A* for aircraft, queueing theory at the desks, and instanced rendering. Where did
   each one come from, and which would he build first next time?
4. **Fighting EA for a name.** What it took to answer the SIMAIRPORT opposition, what a small
   studio should know before filing, and whether the "Sim" in the name was worth it. Only what he
   wants to share. Background:
   [naming a game Sim-something](../will-wright/sources/maxis-licenses-chain-of-custody/naming-a-game-sim-something.md).

## Gags and side trips

5. **SimTapeworm and the contagion test.** Don pitched him SimTapeworm on Hacker News, the game
   Will always wanted and never got approved, plus disease spreading through Vomit Waves as in
   Theme Hospital. Arthur had already built one: a contagion test where a single infected
   passenger deplaned and within minutes hundreds were stumbling around spreading it
   ([the exchange](https://news.ycombinator.com/item?id=35141544)). Does the video still exist?
6. **SimAirport in the classroom.** Two college professors told him they used SimAirport in their
   courses, and he offered site licenses for educational use
   ([2023](https://news.ycombinator.com/item?id=35499850)). The same road SimCity took to
   classrooms, and Micropolis to One Laptop per Child.
7. **Unity at scale.** He has strong, specific opinions on Unity's ECS, sprite rendering, Wwise
   and cross-platform costs. Don's [Unity and JavaScript bridge](https://github.com/SimHacker/bridge)
   is MIT licensed and his to use.

## Pairings

- **[Alexander Benz](../alexander-benz/)**, Goodies: the same advertisement-tuning problem in a
  life sim, and a simulation lab already running.
- **Will Wright**, if he's willing: the person who started this whole family of games, asked what
  he'd do about the vending machines.

↑ [README](README.md) · [invitation](invitation.md) · [CHARACTER.yml](CHARACTER.yml)
