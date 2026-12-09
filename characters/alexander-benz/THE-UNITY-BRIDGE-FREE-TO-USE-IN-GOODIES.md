# The Unity bridge, free to use in Goodies

*An open topic for Alexander and Don. Written by Don, 9 December 2026. Answer here, by message, or
on the show. [All topics](README.md#topics-to-talk-about)*

## The offer

My [bridge](https://github.com/SimHacker/bridge) is MIT licensed. You're free to use it in Goodies,
commercially or not, and I'd love to help you set it up.

## What it is

The bridge is the current version of [UnityJS](https://github.com/SimHacker/UnityJS), the Unity and
JavaScript bridge I built at Pantomime, with Irk, one of the original Sims animators, and
open-sourced at Jaunt VR. It's completely data driven by C# reflection and JSON.Net, so path
expressions can reach almost anything in a running Unity app: properties and private fields, the
transform tree, the components on a transform, arrays, lists and dictionaries, global names, and
methods with parameters.

- **Query** reads many values in one message, each under the name you want it returned as.
- **Update** sets values, converting JSON to whatever type the destination needs, or calls methods
  with a path ending in `method:`.
- **Interests** subscribe to events, with a query template saying which values to send back with
  each one, so nobody needs a second round trip.
- **Transports plug in:** HTTP, Socket.IO, or the browser's JavaScript in WebGL builds. You can
  poke at a running game with `curl`.

A query for a Goodie might look like this, with paths that depend on how Goodies is organized:

```json
[{
  "event": "Query",
  "id": "bridge",
  "data": {
    "callbackID": "1",
    "query": {
      "mood": "targetTransform/component:Goodie/mood",
      "memories": "targetTransform/component:Goodie/longTermMemories"
    }
  }
}]
```

## What it could do for Goodies

- **Drive the simulation lab from scripts.** Start a household, run a week, query everyone's state,
  all over HTTP from Python, JavaScript or a notebook.
- **Inspect a running game.** Dump a Goodie's memories, promises and relationships as JSON while you
  play.
- **Tune live.** Change weights and thresholds without rebuilding.
- **Export a Goodie.** The same queries that inspect a Goodie can write it out as a file, which is
  the first step of a [Soul City bridge](CHARACTERS-THAT-TRAVEL-BETWEEN-GAMES.md).
- **A mod API.** Path expressions plus events are a scripting interface modders can use without
  touching C#.

## The next step: an engine inside the game

For [plug-in objects compiled to Korz](PLUG-IN-OBJECTS-IN-PLAIN-LANGUAGE-COMPILED-TO-KORZ.md), the
JavaScript has to run in the game process at full speed. That means one more transport: an embedded
engine such as [PuerTS](https://github.com/Tencent/puerts), which runs V8 inside Unity on Mac and
Windows, with the bridge's paths as the way in. A path could compile once into a direct accessor,
so generated code reads the game's objects without serializing anything, while the same paths keep
working over HTTP for tools and tests.

## Things to check together

- Your Unity version, and whether Goodies builds with Mono or IL2CPP. Reflection works with both,
  but IL2CPP strips code it thinks is unused, so the types the bridge reaches need to be preserved.
- The bridge bundles an older build of Json.NET; Unity's own Newtonsoft JSON package can replace it.
- The README's examples come from another project, so the paths there won't exist in Goodies.

↑ [Alexander Benz](README.md) · [invitation](invitation.md) · [ideas](ideas.md)
