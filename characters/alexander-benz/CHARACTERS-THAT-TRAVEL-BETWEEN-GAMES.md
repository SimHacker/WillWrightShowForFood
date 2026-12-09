# Characters that travel between games

*An open topic for Alexander and Don. Written by Don, 9 December 2026. Answer here, by message, or
on the show. [All topics](README.md#topics-to-talk-about)*

## The idea

In his [1996 Stanford talk](https://www.youtube.com/watch?v=nsxoZXaYJSk&t=4195s), asked what he was
working on next, Will said: "I want the games to actually be able to have persistent data that can
move from one game to another." Then he showed the first public preview of the game that became The
Sims. That's what [Soul City](../../catalogs/soul-city/) is for: a waystation where a character's
soul lays over between games, and each game re-renders it in its own style.
[Soul Angel](../../catalogs/soul-city/soul-angel.md) carries it across, with a Soul Bridge per game
that reads and writes the game's own saves.

## You've already covered one

In December 2011, on [The Sims Journal episode 9](https://www.youtube.com/watch?v=yClH2XncTcM&t=123s),
you covered SimPort in The Sims 3 Showtime: a friend hosts your Sim on tour, and your Sim performs in
their game. EA's [walkthrough](https://www.youtube.com/watch?v=4F950DHFsZc) fills in the protocol:

- custom content is swapped for standard items before the Sim leaves, so nothing harmful travels;
- the owner gets reports on how the host's game treats the Sim;
- the Sim comes home with money, a stamp and career experience;
- if nobody hosts, the owner is told the Sim never made it to the show.

That is a working crossing with a return report. What did it get right, and what would you change?

## The games on the bridge

- **The Sims 1**, read by [VitaMoo](https://github.com/SimHacker/MicropolisCore/tree/main/packages/vitamoo),
  my TypeScript rewrite of the content tools. [The first Soul Bridge](../../catalogs/soul-city/sims1-soul-bridge.md).
- **The Sims 2**, through [OpenTS2](https://github.com/LazyDuchess/OpenTS2), LazyDuchess's
  open-source reimplementation in Unity. LazyDuchess already volunteers on Goodies.
- **Tiny Life**, [Ell](../ellpeck/)'s indie life sim, with C# mods and household export.
- **Goodies.** Five traits and a star sign, wants and fears, memories, promises, gossip and
  journals: the things that should travel with a character.

A first [facet map across the four](ideas.md#the-bridge-sims-1--soul-city--goodies) is in the ideas.
The [Soul Bridge SDK](https://github.com/SimHacker/MicropolisCore/blob/main/apps/screen-angel/modules/soul-angel/SOUL-BRIDGE-SDK.yml)
is how a game gets a bridge.

## What crosses, and what doesn't

Traits map between games fairly well. A Goodies promise has nowhere to go in The Sims 1, so it would
travel as a memory and a line in the journal, for whatever can read it. In Korz terms, a dimension
the far game lacks degrades to prose
([case-life-sims.md](https://github.com/SimHacker/moollm/blob/main/designs/korz/case-life-sims.md#crossing-between-games)).

## Questions for Alexander

- How does Goodies save a household now, and could a single Goodie be written out as a file?
- What should never cross, for players' privacy or because of custom content?
- Would you want a Sims 1 family moving into Goodhaven as an early test?

↑ [Alexander Benz](README.md) · [invitation](invitation.md) · [ideas](ideas.md)
