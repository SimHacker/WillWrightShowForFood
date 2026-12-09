# Plug-in objects in plain language, compiled to Korz

*An open topic for Alexander and Don. Written by Don, 9 December 2026. Answer here, by message, or
on the show. [All topics](README.md#topics-to-talk-about)*

## The idea

Goodies objects, and the behavior of Goodies themselves, could be written as plain-language
instructions, compiled once into small JavaScript expressions, and run as slots in a Korz sea
inside the game. Anyone could add an object without touching the code of the objects already
there, which is what made custom content work in The Sims.

## How it works

**[MOOLLM](https://github.com/SimHacker/moollm)** is my microworld simulation engine, The Sims
meets LambdaMOO. Rooms, objects and characters are YAML and Markdown files, and objects advertise
what they offer the way they do in The Sims, with
[scores, guards and effects](https://github.com/SimHacker/moollm/blob/main/designs/GAME-PIECES.md).

**The adventure compiler** reads an object's behavior written as plain instructions, such as "only
if they're hungry and nobody else is cooking" or "more if they're a foodie", and an LLM compiles
each one into a small JavaScript expression that sits next to it in the file: `guard_js`,
`score_if_js`, `effect_js`. When the same kind of expression keeps turning up, it graduates into a
standard key with parameters, so over time most behavior needs no generated code at all.

**Korz** is David Ungar's language, with Harold Ossher and Doug Kimelman at IBM. David co-created
Self, whose JIT is where fast JavaScript came from. Instead of methods owned by objects, Korz has a
sea of guarded slots, and each message goes to the most specific slot that matches the context:
who's asking, where, in what mood. A sea compiles into plain JavaScript functions that the engine's
JIT optimizes, and recompiles when someone plugs in a new object. I already do this to run emulated
PDP-7 and Apple II machines in the browser
([how](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/cabinet/KORZ-DISPATCH.md)).

**Objects carry code too.** Some behavior needs real programs, so an object can include JavaScript
scripts and modules that do the heavy lifting, the way HyperCard stacks and HyperLook cards carried
their own scripts. An object then has three layers in the same sea: plain-language keys, compiled
expressions, and scripts.

The whole design, with the Zork version it grew from:
[case-life-sims.md](https://github.com/SimHacker/moollm/blob/main/designs/korz/case-life-sims.md).

## Why it fits Goodies

Each system you've added reads as a new dimension of the context a reaction has to consult:

- who started a flirt, who received it, and whether it was turned down;
- who witnessed it, and how much each Goodie knows from gossip;
- promises, which run on the clock like Zork's fuses;
- the drama setting, Off, Mild or Full, which applies to a whole scene;
- conditions such as "Worn out", added without using up a trait.

In a hand-written engine, each of those is another `if` threaded through code written before it
existed. In Korz each is a dimension, and new behavior is new slots. Your new thought bubbles are
what Korz calls `why`: the dispatcher naming the slot that answered.

## LLMs are optional

The compiler runs while an object is being written, not while anyone plays. Whether LLMs go
anywhere near Goodies is entirely your call. Hand-written JavaScript works in the same sea, and a
plain-language key can stay as documentation.

## Questions for Alexander

- How are Goodies' interactions, objects and traits defined now: C# classes, ScriptableObjects,
  data files?
- Which system would you most like modders to be able to extend first?
- Would a Korz version of one small system be a useful experiment, run against your simulation lab
  to see whether households behave the same?

Related: [the Unity bridge](THE-UNITY-BRIDGE-FREE-TO-USE-IN-GOODIES.md) ·
[behavior as data](BEHAVIOR-AS-DATA-AND-LITTLE-LANGUAGES.md) ·
[advertisements](ADVERTISEMENTS-AND-THE-EVENING-EVERYONE-STARVED.md)

↑ [Alexander Benz](README.md) · [invitation](invitation.md) · [ideas](ideas.md)
