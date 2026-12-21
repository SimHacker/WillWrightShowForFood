# Spore Rethinks Multiplayer, Time, and Ownership

*Will Wright's Spore changed three things we usually treat as fixed: what "multiplayer" means,
what time means, and what ownership means. In each case a single global thing becomes many local
things. That change is the conceptual foundation for moving content between games through
[Soul City](character-endosymbiosis.md), and for the many-worlds model of git that the
[artifactory](artifactory.yml) runs on.*

Related reading: [`character-endosymbiosis.md`](character-endosymbiosis.md) (the biology of moving content) ·
[`../characters/david-rosenthal/slots-all-the-way-down.md`](../characters/david-rosenthal/slots-all-the-way-down.md)
(the object-model half) · [`../characters/mark-weiser/pkd-lem-ai-sf.md`](../characters/mark-weiser/pkd-lem-ai-sf.md)
(the half about many realities in Philip K. Dick's "Faith of Our Fathers")

---

## The idea in brief

Spore didn't synchronize players in real time. It synchronized content. Your creatures,
buildings, vehicles and spaceships were uploaded to the Sporepedia, and through
"Pollination" other players' creations flowed asynchronously into your private galaxy to
populate it. Maxis called it "massively single-player." There was no shared clock and no shared
session, only a shared ecology of artifacts. That one design choice changes three concepts.

## 1. Multiplayer: a content commons, not co-presence

"Multiplayer" almost always means co-presence: one live session, one shared clock, avatars in
the same room at the same time. Spore dropped that. Other people's creations arrive as autonomous
artifacts and live in your world, acting on their own, long after their author logged off.
Players are together in what they made, not at the same time.

This is how [Soul City](character-endosymbiosis.md) works: a Sim doesn't need Stardew's
author online to move into Stardew. Content crosses the membrane (the boundary between two games'
formats; see the endosymbiosis page) and takes up residence. It is also how git works: you never
share a live session, you exchange immutable objects. Collaboration here means a shared ecology of
artifacts, not a shared "now."

## 2. Time: local and causal, not a global now

If content flows asynchronously between worlds, there is no global clock, and that is useful.
A creature authored in 2008 is fresh the moment it lands in your 2026 game. "When it was made" is
provenance metadata; "when you experience it" is local.

Git states this precisely: order is the causal parent graph (a partial order), not a wall clock.
Two worlds can each be fully self-consistent and never agree on "when." Time can pass at different
rates in different places and nothing breaks, because correctness depends on the causal graph, not
on a shared present. This resembles relativity: there is no absolute simultaneity, only local
histories and the events that connect them. (David Ungar's "Everything You Know (About Parallel
Programming) Is Wrong" argues the same from the other side: give up perfect synchronization in
order to scale. See [`slots-all-the-way-down.md`](../characters/david-rosenthal/slots-all-the-way-down.md).)

The drift is useful. A branch can be a separate universe, such as one named
`MicropolisCity_HaightAshbury` (a branch of the Micropolis city project), that runs on its own
lifecycle and merges back when it is ready, or never.

## 3. Ownership: authorship and fork lineage, not exclusive control

This is the largest change. Once you share a Spore creature, copies fork into other players'
universes and mutate there: they are remixed, mashed up and evolved past you. So ownership splits
in two:

- You keep authorship and provenance: the signed id, the attribution, your creation's lineage.
- You do not own the descendants or their fate. Each fork stewards its own copy.

Copying is the medium here, not theft. This combines selfish inheritance (own your local slots,
delegate the parent) with David Rosenthal's LOCKSS (identity by replication, not by lock). Content
addressing makes it literal: an object's hash is its identity, so a copy isn't a rival to the
original, it is the same object in many places. (This is in tension with
[`auto-art-theft-grand.yml`](auto-art-theft-grand.yml): when is a fork homage, and when is it
theft? The answer depends on provenance, not on locks.)

## Why this is foundational

[Character Endosymbiosis](character-endosymbiosis.md) explains how content moves between games:
membranes, diffusion, selective transport and honest exchange rates. This document explains what
that movement does to our concepts, and why a model built on asynchronous content instead of
clocks is the right one. They are two halves of the same foundation:

| Question | Answered by |
|----------|-------------|
| How does content cross between games? | Endosymbiosis: membranes, diffusion, currency exchange |
| What does asynchronous content sharing do to multiplayer, time and ownership? | This document: the three changes |
| On what substrate does it all persist and branch? | [Artifactory](artifactory.yml): git as an editor for many parallel universes |

With these three changes in place the architecture follows: copy freely, keep local time, and
attribute instead of controlling. The commons grows because nobody has to hold still, agree on a
clock, or ask permission to fork a world.

## The Philip K. Dick connection

In Philip K. Dick's "Faith of Our Fathers," a single reality is the drug and plural reality is the
hidden, frightening truth. Spore and git reverse the ethics: plural reality is the real one, and
it is editable, navigable and safe. Most people run a many-worlds machine (git) every day without
noticing. Pointing that out (you already live in parallel timelines, and here is the editor) is a
small calm-technology gain, in Mark Weiser's sense. (Full thread:
[`pkd-lem-ai-sf.md`](../characters/mark-weiser/pkd-lem-ai-sf.md).)

---

## People connected to this

- **Will Wright** built Spore and the "massively single-player" model. [`../characters/will-wright/`](../characters/will-wright/)
- **David Rosenthal** worked on LOCKSS (replication as identity) and the object-model equivalences. [`../characters/david-rosenthal/`](../characters/david-rosenthal/)
- **Dan Ingalls and Dave Ungar** worked on live, malleable objects and relativistic parallelism (via `slots-all-the-way-down.md`).

## Sources

- **Spore** (Maxis / Will Wright, 2008): Sporepedia, Pollination, "massively single-player" asynchronous content sharing
- Related here: [`character-endosymbiosis.md`](character-endosymbiosis.md) · [`artifactory.yml`](artifactory.yml) · MOOLLM `artifactory` skill (*cosmology* / *spore_rethinks*) · [`../repo-shows/INDEX.yml`](../repo-shows/INDEX.yml) (the Soul City bridges)
