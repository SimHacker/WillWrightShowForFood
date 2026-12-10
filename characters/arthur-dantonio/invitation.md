---
status: draft
character_id: arthur-dantonio
public: true
consent: not_asked
channel: email
warm_contact: true
format: async_friendly
working_title: "SimAirport: tuning a crowd of opportunistic passengers"
---

# Invitation — Arthur D'Antonio III · SimAirport and SimCasino

*Draft, not sent. Arthur may edit, decline, or ignore.*
[Portrayal standards](https://github.com/SimHacker/WillWrightShowForFood/blob/main/schemas/portrayal-standards.md)

Arthur,

In October 2017 you asked me how to tune needs advertisements in a way you could measure, without
waiting weeks for noisy feedback from players' airports, and I never answered. Sorry about that.
Here's the answer, nine years late, and an invitation.

**The vending machines.** You told me you'd spend hours improving advertisements, ship a build, and
hear "no one uses the vending machines anymore!" That's the problem in one sentence: everything is
relative, so fixing one object quietly breaks another, and it turns into whack-a-mole. What I'd do
now:

- **Keep the randomness.** The Sims chose at random among the top few advertisements, not the
  single best, which keeps one object from winning everything. You found the same thing on your
  own when weighted random selection gave you much better results. ([How The Sims did it](https://github.com/SimHacker/moollm/blob/main/designs/korz/korz-prime/examples/sims-advertisements.md#find-best-n-ambiguity-as-a-feature).)
- **Build a test suite of airports.** A dozen fixed layouts, run headless for a few simulated days,
  counting which objects get used and which needs go unmet. A tuning change shows its effects in
  minutes, and the vending machines become a failing test instead of a forum thread.
- **Make every choice explain itself.** Log which advertisement won, its score, and the
  runners-up. Then "why does nobody use the vending machines?" is a query.
- **Treat advertisements as data with provenance.** I've been designing a language where each
  advertisement is a slot that records who installed it and can say why it won:
  [life sims as Korz](https://github.com/SimHacker/moollm/blob/main/designs/korz/case-life-sims.md).

Will described the idea in [his 1996 Stanford talk](https://www.youtube.com/watch?v=nsxoZXaYJSk&t=4382s):
objects say "If you're hungry, eat me!" You took it further than we ever had to, with tens of
thousands of passengers listening at once, and you were kind enough to credit me for it on Hacker
News. Thank you.

**The name.** You fought EA's opposition to SIMAIRPORT and won, then did it again for SimCasino.
People keep asking me whether they can name a game Sim-something, and your case is the clearest
answer on record, so I wrote it up:
[naming a game Sim-something](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/will-wright/sources/maxis-licenses-chain-of-custody/naming-a-game-sim-something.md).
Please correct anything I got wrong.

**SimTapeworm.** I still want to see the contagion test: one infected passenger deplanes, and
minutes later hundreds are stumbling around the terminal. Will never got SimTapeworm approved, and
you may be the closest anyone has come.

**Unity.** My [Unity and JavaScript bridge](https://github.com/SimHacker/bridge) is MIT licensed,
so it's yours to use if it ever helps.

**The show.** I'm making a Repo Show called **Will Wright Show For Food**. Will is doing the
[premiere](https://github.com/SimHacker/WillWrightShowForFood/blob/main/repo-shows/will-wright-premiere/README.md).
I'd love an episode with you, as a design session rather than a puff piece: tuning advertisements,
flow fields and queues at crowd scale, and what players read as "dumb AI" when it's working
perfectly. Maybe with [Alexander Benz](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/alexander-benz/README.md),
who is fighting the same advertisement battles in his life sim Goodies. Record whenever you like,
async is fine, and live works too.

**Your room.** This directory is a portrayal of you, built from the Steam pages, lvgamedev.com and
your public Hacker News comments. Correct it, add to it, or delete it, any time:
[your room](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/arthur-dantonio/README.md) ·
[ideas](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/arthur-dantonio/ideas.md).

No pressure, and any answer is fine.

— Don

*P.S. The repo is in quiet mode while invitations go out, so please don't share the links publicly
yet.*

↑ [README](README.md) · [ideas](ideas.md) · [CHARACTER.yml](CHARACTER.yml)
