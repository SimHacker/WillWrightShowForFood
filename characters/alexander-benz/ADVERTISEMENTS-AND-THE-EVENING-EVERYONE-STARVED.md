# Advertisements, and the evening everyone starved

*An open topic for Alexander and Don. Written by Don, 9 December 2026. Answer here, by message, or
on the show. [All topics](README.md#topics-to-talk-about)*

## The bug

In [Game Log #1](sources/game-log-1.md), a Goodies household starved beside six cooked meals,
because the game was looking for one particular stove and one particular counter. When you bought a
new counter, the food chain stopped working. Your fix was a rule that every system has to work for
any house a player can build, and a simulation lab that runs a household for weeks with no graphics.

## How The Sims solved it

The first thing you ever asked me, in 2013, was whether I wrote the
[SimAntics page](https://web.archive.org/web/20140301160732/http://wiki.niotso.org/SimAntics) on
the Niotso wiki. SimAntics is The Sims' behavior language, and its answer to your bug is to turn it
inside out: objects advertise what they offer. The fridge advertises hunger, the shower hygiene, the
pinball machine fun. Each Sim scores every advertisement through its own needs and personality, so
any stove the player buys works. Will says it in his
[1996 talk](https://www.youtube.com/watch?v=nsxoZXaYJSk&t=4382s): "If you're hungry, eat me!" The
behavior lives in the object being used, not in the Sim.

## Choosing, not maximizing

[Game Log #4](sources/game-log-4.md) explains how a Goodie picks what to do: needs, distance and a
trait add up to a score, and the highest score wins. The Sims didn't always take the highest score.
It picked at random among the top few, which made behavior look organic, left room for the player
to teach a Sim by directing it, and kept objects that overstate their appeal from conning everyone
the same way
([the full argument](https://github.com/SimHacker/moollm/blob/main/designs/korz/korz-prime/examples/sims-advertisements.md)).

Your [thought bubbles](sources/game-log-5.md) (Build 81) are close to The Sims 1's thought balloons,
which showed what a Sim wanted. Showing why a Goodie chose something is the same idea taken further.

## Questions for Alexander

- Do Goodies' objects advertise now, or do Goodies look for objects?
- Would you try top-N choice instead of the single highest score, and see what the simulation lab
  says?
- Shall we walk through a real SimAntics object from The Sims 1 on the show?

Related: [plug-in objects compiled to Korz](PLUG-IN-OBJECTS-IN-PLAIN-LANGUAGE-COMPILED-TO-KORZ.md)

↑ [Alexander Benz](README.md) · [invitation](invitation.md) · [ideas](ideas.md)
